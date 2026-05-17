from celery import Celery

from app.config import settings

celery_app = Celery(
    "dams",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)


@celery_app.task(name="dams.send_notification")
def send_notification_task(user_id: int, title: str, body: str) -> dict:
    # Placeholder for email/SMS/push integrations
    return {"user_id": user_id, "title": title, "body": body, "delivered": True}


@celery_app.task(name="dams.appointment_reminder")
def appointment_reminder_task(appointment_id: int, user_id: int) -> dict:
    return {
        "appointment_id": appointment_id,
        "user_id": user_id,
        "reminder": "Your appointment is coming up soon.",
    }
