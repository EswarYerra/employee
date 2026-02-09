# backend/apps/notifications/serializers.py
from rest_framework import serializers
from django.db.models import Count
from .models import (
    Notification,
    ChatMessage,
    NotificationLike,
    NotificationComment,
    NotificationTemplate,
    ScheduledNotification,
    SystemEvent,
    ReminderDefinition,
    CustomEvent,
    NotificationRead,
    NotificationReaction,
    ChatGroup,
    ChatGroupMessage,
)

class NotificationSerializer(serializers.ModelSerializer):
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    user_liked = serializers.SerializerMethodField()
    unread = serializers.SerializerMethodField()
    reactions = serializers.SerializerMethodField()
    user_reactions = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = "__all__"

    def get_likes_count(self, obj):
        return getattr(obj, "likes_count", None) or obj.likes.count()

    def get_comments_count(self, obj):
        return getattr(obj, "comments_count", None) or obj.comments.count()

    def get_user_liked(self, obj):
        user = self.context.get("user")
        if not user or not user.is_authenticated:
            return False
        return obj.likes.filter(user=user).exists()

    def get_unread(self, obj):
        user = self.context.get("user")
        if not user or not user.is_authenticated:
            return False
        return not NotificationRead.objects.filter(notification=obj, user=user).exists()

    def get_reactions(self, obj):
        qs = NotificationReaction.objects.filter(notification=obj)
        counts = {}
        for row in qs.values("emoji").annotate(c=Count("id")):
            counts[row["emoji"]] = row["c"]
        return counts

    def get_user_reactions(self, obj):
        user = self.context.get("user")
        if not user or not user.is_authenticated:
            return []
        return list(
            NotificationReaction.objects.filter(notification=obj, user=user).values_list("emoji", flat=True)
        )

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.username', read_only=True)

    class Meta:
        model = ChatMessage
        fields = "__all__"


class ChatGroupSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)
    members = serializers.SerializerMethodField()

    class Meta:
        model = ChatGroup
        fields = "__all__"

    def get_members(self, obj):
        return [
            {
                "id": u.id,
                "username": u.username,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "is_tenant_admin": bool(getattr(u, "is_tenant_admin", False)),
            }
            for u in obj.members.all()
        ]


class ChatGroupMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.username", read_only=True)

    class Meta:
        model = ChatGroupMessage
        fields = "__all__"


class NotificationCommentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = NotificationComment
        fields = "__all__"


class NotificationTemplateSerializer(serializers.ModelSerializer):
    creator_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = NotificationTemplate
        fields = "__all__"


class ScheduledNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScheduledNotification
        fields = "__all__"


class SystemEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemEvent
        fields = "__all__"


class ReminderDefinitionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReminderDefinition
        fields = "__all__"


class CustomEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomEvent
        fields = "__all__"
