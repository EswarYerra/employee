# backend/apps/notifications/models.py
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Notification(models.Model):
    NOTIF_TYPES = (
        ('email', 'Email'),
        ('feed', 'Feed'),
    )

    title = models.CharField(max_length=255)
    message = models.TextField()
    attachment_url = models.URLField(null=True, blank=True)
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_notifications')
    recipients = models.ManyToManyField(User, related_name='notifications')
    notif_type = models.CharField(max_length=10, choices=NOTIF_TYPES)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    pinned = models.BooleanField(default=False)
    is_system = models.BooleanField(default=False)
    target_department_id = models.IntegerField(null=True, blank=True)
    target_role_id = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class ChatMessage(models.Model):
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_sent')
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_received')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class ChatGroup(models.Model):
    name = models.CharField(max_length=120)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="created_chat_groups")
    tenant_id = models.IntegerField(null=True, blank=True)
    members = models.ManyToManyField(User, related_name="chat_groups", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class ChatGroupMessage(models.Model):
    group = models.ForeignKey(ChatGroup, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="group_messages")
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class NotificationRead(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name="reads")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notification_reads")
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("notification", "user")


class NotificationReaction(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name="reactions")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notification_reactions")
    emoji = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("notification", "user", "emoji")


class NotificationLike(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name="likes")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notification_likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("notification", "user")


class NotificationComment(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name="comments")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notification_comments")
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class NotificationTemplate(models.Model):
    name = models.CharField(max_length=120)
    subject = models.CharField(max_length=255)
    body = models.TextField()
    version = models.IntegerField(default=1)
    is_active = models.BooleanField(default=True)
    is_approved = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="created_templates")
    created_at = models.DateTimeField(auto_now_add=True)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="versions")


class ScheduledNotification(models.Model):
    STATUS = (
        ("pending", "Pending"),
        ("sent", "Sent"),
        ("canceled", "Canceled"),
    )
    scope = models.CharField(max_length=20, default="selected")
    title = models.CharField(max_length=255)
    message = models.TextField()
    notif_type = models.CharField(max_length=10, choices=Notification.NOTIF_TYPES)
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="scheduled_notifications_sent",
    )
    recipients = models.ManyToManyField(
        User,
        blank=True,
        related_name="scheduled_notifications_received",
    )
    scheduled_at = models.DateTimeField()
    status = models.CharField(max_length=10, choices=STATUS, default="pending")
    department_id = models.IntegerField(null=True, blank=True)
    role_id = models.IntegerField(null=True, blank=True)
    template = models.ForeignKey(NotificationTemplate, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)


class SystemEvent(models.Model):
    key = models.CharField(max_length=120, unique=True)
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    is_enabled = models.BooleanField(default=True)
    tenant_id = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class ReminderDefinition(models.Model):
    EVENT_TYPES = (
        ("birthday", "Birthday"),
        ("anniversary", "Work Anniversary"),
        ("custom", "Custom Event"),
    )
    name = models.CharField(max_length=120)
    event_type = models.CharField(max_length=20, choices=EVENT_TYPES)
    offset_days = models.IntegerField(default=0)  # negative = before
    notify_employee = models.BooleanField(default=True)
    notify_manager = models.BooleanField(default=False)
    notify_tenant_admin = models.BooleanField(default=False)
    template = models.ForeignKey(NotificationTemplate, null=True, blank=True, on_delete=models.SET_NULL)
    is_enabled = models.BooleanField(default=True)
    tenant_id = models.IntegerField(null=True, blank=True)
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    last_run_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class CustomEvent(models.Model):
    tenant_id = models.IntegerField(null=True, blank=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="custom_events")
    name = models.CharField(max_length=120)
    event_date = models.DateField()
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_events")
    created_at = models.DateTimeField(auto_now_add=True)
