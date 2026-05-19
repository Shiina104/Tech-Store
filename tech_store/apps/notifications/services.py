from apps.notifications.models import Notification


def send_notification(user, title: str, message: str, notification_type: str, metadata: dict = None, link: str = None):
    """
    Tạo một notification cho user.
    notification_type: 'order' | 'queue' | 'repair' | 'warranty' | 'system'
    """
    Notification.objects.create(
        user=user,
        title=title,
        message=message,
        notification_type=notification_type,
        metadata=metadata,
        link=link,
    )
