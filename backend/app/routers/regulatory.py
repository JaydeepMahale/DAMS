from fastapi import APIRouter, Query

from app.integrations.regulatory import (
    fetch_irdai_insurers,
    fetch_naic_guidelines,
    fetch_oecd_health_stats,
    validate_claim_against_regulatory,
)

router = APIRouter(prefix="/regulatory", tags=["regulatory"])


@router.get("/irdai/insurers")
async def irdai_insurers():
    return {"source": "IRDAI", "data": await fetch_irdai_insurers()}


@router.get("/oecd/health")
async def oecd_health(country: str = Query(default="IND")):
    return {"source": "OECD", "country": country, "data": await fetch_oecd_health_stats(country)}


@router.get("/naic/guidelines")
async def naic_guidelines():
    return {"source": "NAIC", "data": await fetch_naic_guidelines()}


@router.post("/validate-claim")
async def validate_claim(amount: float, insurer_code: str | None = None):
    return validate_claim_against_regulatory(amount, insurer_code)
