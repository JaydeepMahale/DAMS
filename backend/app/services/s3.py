import os
import uuid
from pathlib import Path
from typing import BinaryIO

from app.config import settings

LOCAL_DIR = Path(settings.LOCAL_UPLOAD_DIR)


def _use_local() -> bool:
    return settings.USE_LOCAL_FILE_STORAGE or not settings.S3_ENDPOINT_URL


def ensure_bucket_exists():
    if _use_local():
        LOCAL_DIR.mkdir(parents=True, exist_ok=True)
        return
    import boto3
    from botocore.client import Config

    kwargs = {
        "aws_access_key_id": settings.AWS_ACCESS_KEY_ID,
        "aws_secret_access_key": settings.AWS_SECRET_ACCESS_KEY,
        "region_name": settings.AWS_REGION,
        "config": Config(signature_version="s3v4"),
    }
    if settings.S3_ENDPOINT_URL:
        kwargs["endpoint_url"] = settings.S3_ENDPOINT_URL
    client = boto3.client("s3", **kwargs)
    try:
        client.head_bucket(Bucket=settings.S3_BUCKET)
    except Exception:
        try:
            client.create_bucket(Bucket=settings.S3_BUCKET)
        except Exception:
            pass


def upload_claim_document(file_obj: BinaryIO, file_name: str, content_type: str, claim_id: int) -> str:
    ensure_bucket_exists()
    key = f"claims/{claim_id}/{uuid.uuid4().hex}_{file_name}"

    if _use_local():
        dest = LOCAL_DIR / key
        dest.parent.mkdir(parents=True, exist_ok=True)
        file_obj.seek(0)
        dest.write_bytes(file_obj.read())
        return key

    import boto3
    from botocore.client import Config

    kwargs = {
        "aws_access_key_id": settings.AWS_ACCESS_KEY_ID,
        "aws_secret_access_key": settings.AWS_SECRET_ACCESS_KEY,
        "region_name": settings.AWS_REGION,
        "config": Config(signature_version="s3v4"),
    }
    if settings.S3_ENDPOINT_URL:
        kwargs["endpoint_url"] = settings.S3_ENDPOINT_URL
    client = boto3.client("s3", **kwargs)
    file_obj.seek(0)
    client.upload_fileobj(
        file_obj,
        settings.S3_BUCKET,
        key,
        ExtraArgs={"ContentType": content_type},
    )
    return key


def get_presigned_url(s3_key: str, expires_in: int = 3600) -> str:
    if _use_local():
        path = LOCAL_DIR / s3_key
        if path.exists():
            return f"/api/v1/files/{s3_key}"
        return ""

    import boto3
    from botocore.client import Config

    kwargs = {
        "aws_access_key_id": settings.AWS_ACCESS_KEY_ID,
        "aws_secret_access_key": settings.AWS_SECRET_ACCESS_KEY,
        "region_name": settings.AWS_REGION,
        "config": Config(signature_version="s3v4"),
    }
    if settings.S3_ENDPOINT_URL:
        kwargs["endpoint_url"] = settings.S3_ENDPOINT_URL
    client = boto3.client("s3", **kwargs)
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.S3_BUCKET, "Key": s3_key},
        ExpiresIn=expires_in,
    )
