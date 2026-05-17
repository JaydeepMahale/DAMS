from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.notification import Notification


async def create_notification(
    db: AsyncSession,
    user_id: int,
    title: str,
    body: str,
    async_delivery: bool = True,
) -> Notification:
    notification = Notification(user_id=user_id, title=title, body=body)
    db.add(notification)
    await db.flush()
    if async_delivery and settings.CELERY_ENABLED:
        try:
            from app.tasks.celery_app import send_notification_task

            send_notification_task.delay(user_id, title, body)
        except Exception:
            pass
    return notification
