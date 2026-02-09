# backend/apps/notifications/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q
from django.utils import timezone
from datetime import datetime
from django.contrib.auth import get_user_model
from .models import (
    Notification,
    ChatMessage,
    ChatGroup,
    ChatGroupMessage,
    NotificationLike,
    NotificationRead,
    NotificationReaction,
    NotificationComment,
    NotificationTemplate,
    ScheduledNotification,
    SystemEvent,
    ReminderDefinition,
    CustomEvent,
)
from .serializers import (
    NotificationSerializer,
    ChatMessageSerializer,
    ChatGroupSerializer,
    ChatGroupMessageSerializer,
    NotificationCommentSerializer,
    NotificationTemplateSerializer,
    ScheduledNotificationSerializer,
    SystemEventSerializer,
    ReminderDefinitionSerializer,
    CustomEventSerializer,
)
from .email_utils import send_smtp_email

User = get_user_model()


def _render_template(text, user=None, event_name=None, event_date=None):
    if not text:
        return text
    mapping = {
        "{{name}}": getattr(user, "first_name", "") or getattr(user, "username", ""),
        "{{username}}": getattr(user, "username", ""),
        "{{email}}": getattr(user, "email", ""),
        "{{date}}": timezone.now().date().isoformat(),
        "{{event}}": event_name or "",
        "{{event_date}}": event_date.isoformat() if event_date else "",
    }
    for key, val in mapping.items():
        text = text.replace(key, str(val))
    return text


def _base_users_for_sender(sender):
    qs = User.objects.all()
    if not sender.is_superadmin:
        qs = qs.filter(tenant=sender.tenant)
    return qs


def _resolve_recipients(sender, scope, recipient_ids, department_id, role_id):
    base = _base_users_for_sender(sender)
    if scope == "all":
        return base
    if scope == "tenant_admins":
        return base.filter(is_tenant_admin=True)
    if scope == "department" and department_id:
        return base.filter(department_id=department_id)
    if scope == "role" and role_id:
        return base.filter(role_id=role_id)
    return base.filter(id__in=recipient_ids)


def _send_notification(sender, title, message, notif_type, users, is_system=False, pinned=False, department_id=None, role_id=None):
    if "{{" in (title or "") or "{{" in (message or ""):
        for u in users:
            t = _render_template(title, u)
            m = _render_template(message, u)
            notif = Notification.objects.create(
                title=t,
                message=m,
                sender=sender,
                notif_type=notif_type,
                is_system=is_system,
                pinned=pinned,
                target_department_id=department_id,
                target_role_id=role_id,
            )
            notif.recipients.set([u])
            if notif_type == "email" and u.email:
                send_smtp_email(t, m, [u.email])
        return None

    notif = Notification.objects.create(
        title=title,
        message=message,
        sender=sender,
        notif_type=notif_type,
        is_system=is_system,
        pinned=pinned,
        target_department_id=department_id,
        target_role_id=role_id,
    )
    notif.recipients.set(users)
    if notif_type == "email":
        emails = [u.email for u in users if u.email]
        if emails:
            send_smtp_email(title, message, emails)
    return notif


def dispatch_due_scheduled(sender):
    now = timezone.now()
    qs = ScheduledNotification.objects.filter(status="pending", scheduled_at__lte=now)
    if not sender.is_superadmin:
        qs = qs.filter(sender__tenant=sender.tenant)
    for sched in qs:
        users = _resolve_recipients(
            sched.sender,
            sched.scope,
            list(sched.recipients.values_list("id", flat=True)),
            sched.department_id,
            sched.role_id,
        )
        title = sched.title
        message = sched.message
        notif = _send_notification(
            sched.sender,
            title,
            message,
            sched.notif_type,
            users,
            department_id=sched.department_id,
            role_id=sched.role_id,
        )
        sched.status = "sent"
        sched.save()


def dispatch_greetings(sender):
    today = timezone.now().date()
    reminders = ReminderDefinition.objects.filter(is_enabled=True)
    if not sender.is_superadmin:
        reminders = reminders.filter(tenant_id=sender.tenant_id)

    for rem in reminders:
        # For custom events, allow multiple runs per day so new events show up
        # (deduped per recipient by existing notifications).
        if rem.event_type != "custom" and rem.last_run_date == today:
            continue
        offset_days = int(rem.offset_days or 0)
        target_date = today

        if rem.event_type == "birthday":
            if not User.objects.filter(date_of_birth__isnull=False).exists():
                continue
            users = []
            for u in _base_users_for_sender(sender).filter(date_of_birth__isnull=False):
                try:
                    event_date = u.date_of_birth.replace(year=today.year)
                except ValueError:
                    # Handle Feb 29 on non-leap years by skipping
                    continue
                if event_date + timezone.timedelta(days=offset_days) == target_date:
                    users.append(u)
        elif rem.event_type == "anniversary":
            users = []
            for u in _base_users_for_sender(sender):
                try:
                    event_date = u.date_joined.date().replace(year=today.year)
                except ValueError:
                    continue
                if event_date + timezone.timedelta(days=offset_days) == target_date:
                    users.append(u)
        else:
            # Manual-only for custom events: do not auto-dispatch
            continue
            events_today = []
            ev_qs = CustomEvent.objects.all()
            if not sender.is_superadmin:
                ev_qs = ev_qs.filter(tenant_id=sender.tenant_id)
            for ev in ev_qs:
                if ev.event_date + timezone.timedelta(days=offset_days) == target_date:
                    user = ev.user
                    if user and (sender.is_superadmin or user.tenant_id == sender.tenant_id):
                        events_today.append(ev)

        sent_any = False
        if rem.event_type == "custom":
            for ev in events_today:
                u = ev.user
                if not u:
                    continue
                recipients = []
                if rem.notify_employee:
                    recipients.append(u)
                if rem.notify_manager and getattr(u, "manager_id", None):
                    recipients.append(u.manager)
                if rem.notify_tenant_admin:
                    recipients += list(_base_users_for_sender(sender).filter(is_tenant_admin=True))

                if not recipients:
                    continue

                event_name = ev.name
                event_date = ev.event_date
                subject = rem.template.subject if rem.template else rem.name
                body = rem.template.body if rem.template else rem.name
                if not rem.template:
                    subject = event_name or rem.name
                    body = event_name or rem.name
                subject = _render_template(subject, u, event_name=event_name, event_date=event_date)
                body = _render_template(body, u, event_name=event_name, event_date=event_date)

                for r in recipients:
                    already = Notification.objects.filter(
                        recipients=r,
                        is_system=True,
                        title=subject,
                        message=body,
                        created_at__date=today,
                    ).exists()
                    if already:
                        continue
                    _send_notification(
                        sender,
                        subject,
                        body,
                        "feed",
                        [r],
                        is_system=True,
                    )
                    sent_any = True
        else:
            for u in users:
                recipients = []
                if rem.notify_employee:
                    recipients.append(u)
                if rem.notify_manager and getattr(u, "manager_id", None):
                    recipients.append(u.manager)
                if rem.notify_tenant_admin:
                    recipients += list(_base_users_for_sender(sender).filter(is_tenant_admin=True))

                if not recipients:
                    continue

                subject = rem.template.subject if rem.template else rem.name
                body = rem.template.body if rem.template else rem.name
                subject = _render_template(subject, u)
                body = _render_template(body, u)

                for r in recipients:
                    already = Notification.objects.filter(
                        recipients=r,
                        is_system=True,
                        title=subject,
                        message=body,
                        created_at__date=today,
                    ).exists()
                    if already:
                        continue
                    _send_notification(
                        sender,
                        subject,
                        body,
                        "feed",
                        [r],
                        is_system=True,
                    )
                    sent_any = True
        if sent_any:
            rem.last_run_date = today
            rem.save(update_fields=["last_run_date"])


class SendNotificationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = request.data
        scope = data.get("scope", "selected")
        recipient_ids = data.get("recipients", [])
        department_id = data.get("department_id")
        role_id = data.get("role_id")
        scheduled_at = data.get("scheduled_at")
        mode = data.get("mode", "send")  # send | preview | test
        template_id = data.get("template_id")

        title = data.get("title", "")
        message = data.get("message", "")

        if template_id:
            tpl = NotificationTemplate.objects.filter(id=template_id).first()
            if tpl:
                title = tpl.subject
                message = tpl.body

        users = _resolve_recipients(
            request.user,
            scope,
            recipient_ids,
            department_id,
            role_id,
        )

        if scope in ["selected", "single"] and not users.exists():
            return Response({"success": False, "detail": "No recipients selected."}, status=400)

        # Preview mode
        if mode == "preview":
            sample_user = users.first() if users.exists() else request.user
            return Response({
                "title": _render_template(title, sample_user),
                "message": _render_template(message, sample_user),
            })

        # Test email (send to requester only)
        if mode == "test":
            if not request.user.email:
                return Response({"success": False, "detail": "User email not set."}, status=400)
            send_smtp_email(title, message, [request.user.email])
            return Response({"success": True, "detail": "Test email sent."})

        attachment_url = data.get("attachment_url")

        # Scheduled
        if scheduled_at:
            if isinstance(scheduled_at, str):
                try:
                    scheduled_at = datetime.fromisoformat(scheduled_at)
                    if timezone.is_naive(scheduled_at):
                        scheduled_at = timezone.make_aware(scheduled_at)
                except ValueError:
                    return Response({"success": False, "detail": "Invalid scheduled_at"}, status=400)
            sched = ScheduledNotification.objects.create(
                scope=scope,
                title=title,
                message=message,
                notif_type=data.get("notif_type", "feed"),
                sender=request.user,
                scheduled_at=scheduled_at,
                department_id=department_id,
                role_id=role_id,
                template_id=template_id,
            )
            if scope in ["selected", "single"]:
                sched.recipients.set(users)
            return Response({"success": True, "scheduled_id": sched.id})

        # Immediate send
        notif = _send_notification(
            request.user,
            title,
            message,
            data.get("notif_type", "feed"),
            users,
            department_id=department_id,
            role_id=role_id,
        )
        if attachment_url and notif:
            notif.attachment_url = attachment_url
            notif.save(update_fields=["attachment_url"])
        return Response({"success": True})


class FeedView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            dispatch_due_scheduled(request.user)
            dispatch_greetings(request.user)
        except Exception as exc:
            # Avoid breaking feed if reminder dispatch fails
            print("Feed dispatch error:", exc)

        qs = (
            Notification.objects
            .filter(recipients=request.user)
            .distinct()
            .order_by("-pinned", "-created_at")
        )
        return Response(NotificationSerializer(qs, many=True, context={"user": request.user}).data)


class NotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notif_id):
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        NotificationRead.objects.get_or_create(notification=notif, user=request.user)
        return Response({"success": True})


class NotificationReadAllView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        qs = Notification.objects.filter(recipients=request.user)
        existing = set(
            NotificationRead.objects.filter(user=request.user).values_list("notification_id", flat=True)
        )
        to_create = [
            NotificationRead(notification_id=n.id, user=request.user)
            for n in qs
            if n.id not in existing
        ]
        if to_create:
            NotificationRead.objects.bulk_create(to_create, ignore_conflicts=True)
        return Response({"success": True})


class NotificationReactionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notif_id):
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        emoji = (request.data.get("emoji") or "").strip()
        if not emoji:
            return Response({"detail": "emoji required"}, status=400)
        existing = NotificationReaction.objects.filter(
            notification=notif, user=request.user, emoji=emoji
        ).first()
        if existing:
            existing.delete()
            reacted = False
        else:
            NotificationReaction.objects.create(
                notification=notif, user=request.user, emoji=emoji
            )
            reacted = True
        counts = {}
        for row in NotificationReaction.objects.filter(notification=notif).values("emoji").annotate(c=Count("id")):
            counts[row["emoji"]] = row["c"]
        user_reactions = list(
            NotificationReaction.objects.filter(notification=notif, user=request.user)
            .values_list("emoji", flat=True)
        )
        return Response({"success": True, "reacted": reacted, "counts": counts, "user_reactions": user_reactions})


class NotificationEditView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, notif_id):
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        if not (request.user.is_superadmin or request.user.is_tenant_admin or notif.sender_id == request.user.id):
            return Response({"detail": "Not allowed"}, status=403)
        title = (request.data.get("title") or "").strip()
        message = (request.data.get("message") or "").strip()
        attachment_url = request.data.get("attachment_url")
        if title:
            notif.title = title
        if message:
            notif.message = message
        notif.attachment_url = attachment_url or None
        notif.save()
        return Response({"success": True})


class ChatView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        # tenant safety (superadmin can chat across tenants)
        if not request.user.is_superadmin:
            if not User.objects.filter(
                Q(id=user_id, tenant=request.user.tenant) | Q(id=user_id, is_superadmin=True)
            ).exists():
                return Response({"detail": "User not found."}, status=404)

        qs = ChatMessage.objects.filter(
            sender_id__in=[request.user.id, user_id],
            receiver_id__in=[request.user.id, user_id],
        )

        # mark messages as read where current user is receiver
        qs.filter(receiver=request.user, sender_id=user_id, is_read=False).update(is_read=True)
        return Response(ChatMessageSerializer(qs, many=True).data)

    def post(self, request, user_id):
        # tenant safety (superadmin can chat across tenants)
        if not request.user.is_superadmin:
            if not User.objects.filter(
                Q(id=user_id, tenant=request.user.tenant) | Q(id=user_id, is_superadmin=True)
            ).exists():
                return Response({"detail": "User not found."}, status=404)

        msg = ChatMessage.objects.create(
            sender=request.user,
            receiver_id=user_id,
            message=request.data['message']
        )
        return Response(ChatMessageSerializer(msg).data)


class ChatUsersView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = User.objects.exclude(id=request.user.id)
        if not request.user.is_superadmin:
            qs = qs.filter(Q(tenant=request.user.tenant) | Q(is_superadmin=True))

        data = [
            {
                "id": u.id,
                "username": u.username,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "is_tenant_admin": bool(getattr(u, "is_tenant_admin", False)),
                "tenant_id": u.tenant_id,
                "tenant_name": u.tenant.name if u.tenant else None,
            }
            for u in qs.order_by("first_name", "last_name", "username")
        ]
        return Response(data)


class ChatUnreadView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = ChatMessage.objects.filter(receiver=request.user, is_read=False)
        counts = qs.values("sender_id").annotate(unread=Count("id"))
        return Response(list(counts))


class ChatGroupListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = ChatGroup.objects.filter(members=request.user).distinct()
        return Response(ChatGroupSerializer(qs, many=True).data)

    def post(self, request):
        name = (request.data.get("name") or "").strip()
        members = request.data.get("members") or []
        if not name:
            return Response({"detail": "Group name is required"}, status=400)
        if not isinstance(members, list) or not members:
            return Response({"detail": "Select at least one member"}, status=400)

        members_qs = User.objects.filter(id__in=members)
        if not request.user.is_superadmin:
            members_qs = members_qs.filter(
                Q(tenant=request.user.tenant) | Q(is_superadmin=True)
            )
        if not members_qs.exists():
            return Response({"detail": "No valid members selected"}, status=400)

        group = ChatGroup.objects.create(
            name=name,
            created_by=request.user,
            tenant_id=None if request.user.is_superadmin else request.user.tenant_id,
        )
        group.members.add(request.user)
        group.members.add(*list(members_qs))
        return Response(ChatGroupSerializer(group).data)


class ChatGroupMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def get_group(self, group_id, user):
        try:
            group = ChatGroup.objects.get(id=group_id)
        except ChatGroup.DoesNotExist:
            return None
        if not group.members.filter(id=user.id).exists():
            return None
        return group

    def get(self, request, group_id):
        group = self.get_group(group_id, request.user)
        if not group:
            return Response({"detail": "Group not found"}, status=404)
        qs = ChatGroupMessage.objects.filter(group=group)
        return Response(ChatGroupMessageSerializer(qs, many=True).data)

    def post(self, request, group_id):
        group = self.get_group(group_id, request.user)
        if not group:
            return Response({"detail": "Group not found"}, status=404)
        msg_text = (request.data.get("message") or "").strip()
        if not msg_text:
            return Response({"detail": "Message required"}, status=400)
        msg = ChatGroupMessage.objects.create(
            group=group,
            sender=request.user,
            message=msg_text,
        )
        return Response(ChatGroupMessageSerializer(msg).data)


class NotificationLikeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notif_id):
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        like, created = NotificationLike.objects.get_or_create(notification=notif, user=request.user)
        if not created:
            like.delete()
        return Response({"success": True, "liked": created})


class NotificationCommentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, notif_id):
        qs = NotificationComment.objects.filter(notification_id=notif_id).order_by("-created_at")
        return Response(NotificationCommentSerializer(qs, many=True).data)

    def post(self, request, notif_id):
        msg = request.data.get("message", "").strip()
        if not msg:
            return Response({"detail": "Message required"}, status=400)
        comment = NotificationComment.objects.create(
            notification_id=notif_id,
            user=request.user,
            message=msg,
        )
        return Response(NotificationCommentSerializer(comment).data)


class NotificationPinView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notif_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        notif.pinned = not notif.pinned
        notif.save()
        return Response({"success": True, "pinned": notif.pinned})


class NotificationDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, notif_id):
        notif = Notification.objects.filter(id=notif_id).first()
        if not notif:
            return Response({"detail": "Not found"}, status=404)
        if not (request.user.is_superadmin or request.user.is_tenant_admin or notif.sender_id == request.user.id):
            return Response({"detail": "Not allowed"}, status=403)
        notif.delete()
        return Response({"success": True})


class NotificationTemplateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = NotificationTemplate.objects.filter(is_active=True).order_by("-created_at")
        return Response(NotificationTemplateSerializer(qs, many=True).data)

    def post(self, request):
        tpl = NotificationTemplate.objects.create(
            name=request.data.get("name", "Template"),
            subject=request.data.get("subject", ""),
            body=request.data.get("body", ""),
            created_by=request.user,
            is_approved=bool(request.user.is_tenant_admin or request.user.is_superadmin),
        )
        return Response(NotificationTemplateSerializer(tpl).data)

    def delete(self, request, template_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        tpl = NotificationTemplate.objects.filter(id=template_id, is_active=True).first()
        if not tpl:
            return Response({"detail": "Not found"}, status=404)
        tpl.is_active = False
        tpl.save(update_fields=["is_active"])
        return Response({"success": True})


class NotificationTemplateVersionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, template_id):
        parent = NotificationTemplate.objects.filter(id=template_id).first()
        if not parent:
            return Response({"detail": "Not found"}, status=404)
        tpl = NotificationTemplate.objects.create(
            name=parent.name,
            subject=request.data.get("subject", parent.subject),
            body=request.data.get("body", parent.body),
            created_by=request.user,
            parent=parent,
            version=parent.version + 1,
            is_approved=False,
            is_active=True,
        )
        return Response(NotificationTemplateSerializer(tpl).data)


class NotificationTemplateApproveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, template_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        tpl = NotificationTemplate.objects.filter(id=template_id).first()
        if not tpl:
            return Response({"detail": "Not found"}, status=404)
        tpl.is_approved = True
        tpl.save()
        return Response(NotificationTemplateSerializer(tpl).data)


class ScheduledNotificationView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = ScheduledNotification.objects.filter(sender=request.user).order_by("-created_at")
        return Response(ScheduledNotificationSerializer(qs, many=True).data)


class ScheduledNotificationActionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, scheduled_id):
        action = request.data.get("action")
        sched = ScheduledNotification.objects.filter(id=scheduled_id, sender=request.user).first()
        if not sched:
            return Response({"detail": "Not found"}, status=404)
        if action == "cancel":
            sched.status = "canceled"
            sched.save(update_fields=["status"])
            return Response({"success": True})
        if action == "send_now":
            users = _resolve_recipients(
                sched.sender,
                sched.scope,
                list(sched.recipients.values_list("id", flat=True)),
                sched.department_id,
                sched.role_id,
            )
            _send_notification(
                sched.sender,
                sched.title,
                sched.message,
                sched.notif_type,
                users,
                department_id=sched.department_id,
                role_id=sched.role_id,
            )
            sched.status = "sent"
            sched.save(update_fields=["status"])
            return Response({"success": True})
        return Response({"detail": "invalid action"}, status=400)


class SystemEventView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = SystemEvent.objects.all()
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)

        if qs.count() == 0:
            defaults = [
                "Joining",
                "Probation End",
                "Confirmation",
                "Role Change",
                "Department Change",
                "Promotion",
                "Transfer",
                "Exit Initiated",
                "Exit Completed",
                "Policy Update",
                "Holiday Announcement",
                "Payroll Processed",
                "Salary Revision",
                "Performance Review",
                "Training Assigned",
                "Training Completed",
                "Certification Expiry",
                "Leave Approved",
                "Leave Rejected",
                "Asset Assigned",
            ]
            bulk = []
            for name in defaults:
                key = name.lower().replace(" ", "_")
                bulk.append(SystemEvent(
                    key=key,
                    name=name,
                    description=f"System event: {name}",
                    is_enabled=True,
                    tenant_id=request.user.tenant_id if not request.user.is_superadmin else None,
                ))
            # add generic events to reach 100+
            for i in range(1, 81):
                name = f"Lifecycle Event {i}"
                key = f"lifecycle_{i}"
                bulk.append(SystemEvent(
                    key=key,
                    name=name,
                    description="System lifecycle event",
                    is_enabled=True,
                    tenant_id=request.user.tenant_id if not request.user.is_superadmin else None,
                ))
            SystemEvent.objects.bulk_create(bulk, ignore_conflicts=True)
            qs = SystemEvent.objects.all()
            if not request.user.is_superadmin:
                qs = qs.filter(tenant_id=request.user.tenant_id)

        qs = qs.order_by("name")
        return Response(SystemEventSerializer(qs, many=True).data)

    def post(self, request):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        ev = SystemEvent.objects.create(
            key=request.data.get("key"),
            name=request.data.get("name"),
            description=request.data.get("description", ""),
            is_enabled=request.data.get("is_enabled", True),
            tenant_id=request.user.tenant_id if not request.user.is_superadmin else None,
        )
        return Response(SystemEventSerializer(ev).data)


class SystemEventToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, event_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        qs = SystemEvent.objects.filter(id=event_id)
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        ev = qs.first()
        if not ev:
            return Response({"detail": "Not found"}, status=404)
        ev.is_enabled = not ev.is_enabled
        ev.save()
        return Response(SystemEventSerializer(ev).data)


class SystemEventBroadcastView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, event_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        qs = SystemEvent.objects.filter(id=event_id, is_enabled=True)
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        ev = qs.first()
        if not ev:
            return Response({"detail": "Not found"}, status=404)
        users = _resolve_recipients(request.user, "all", [], None, None)
        _send_notification(
            request.user,
            ev.name,
            ev.description or ev.name,
            "feed",
            users,
            is_system=True,
        )
        return Response({"success": True})


class ReminderDefinitionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = ReminderDefinition.objects.all()
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        return Response(ReminderDefinitionSerializer(qs, many=True).data)

    def post(self, request):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        rem = ReminderDefinition.objects.create(
            name=request.data.get("name", ""),
            event_type=request.data.get("event_type", "custom"),
            offset_days=request.data.get("offset_days", 0),
            notify_employee=request.data.get("notify_employee", True),
            notify_manager=request.data.get("notify_manager", False),
            notify_tenant_admin=request.data.get("notify_tenant_admin", False),
            template_id=request.data.get("template_id"),
            tenant_id=request.user.tenant_id,
            created_by=request.user,
        )
        # If this reminder is due today (e.g., custom events), dispatch once now
        try:
            dispatch_greetings(request.user)
        except Exception as exc:
            print("Reminder dispatch error:", exc)
        return Response(ReminderDefinitionSerializer(rem).data)

    def delete(self, request, reminder_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        qs = ReminderDefinition.objects.filter(id=reminder_id)
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        rem = qs.first()
        if not rem:
            return Response({"detail": "Not found"}, status=404)
        rem.delete()
        return Response({"success": True})


class CustomEventView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = CustomEvent.objects.all()
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        return Response(CustomEventSerializer(qs, many=True).data)

    def post(self, request):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        event_date = request.data.get("event_date")
        if isinstance(event_date, str):
            try:
                event_date = datetime.fromisoformat(event_date).date()
            except ValueError:
                return Response({"detail": "Invalid event_date"}, status=400)
        ev = CustomEvent.objects.create(
            tenant_id=request.user.tenant_id,
            user_id=request.data.get("user_id"),
            name=request.data.get("name", ""),
            event_date=event_date,
            created_by=request.user,
        )
        # Attempt immediate dispatch if a reminder is due today
        try:
            dispatch_greetings(request.user)
        except Exception as exc:
            print("Custom event dispatch error:", exc)
        return Response(CustomEventSerializer(ev).data)

    def delete(self, request, event_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        qs = CustomEvent.objects.filter(id=event_id)
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        ev = qs.first()
        if not ev:
            return Response({"detail": "Not found"}, status=404)
        ev.delete()
        return Response({"success": True})


class CustomEventSendView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, event_id):
        if not request.user.is_tenant_admin and not request.user.is_superadmin:
            return Response({"detail": "Not allowed"}, status=403)
        qs = CustomEvent.objects.filter(id=event_id)
        if not request.user.is_superadmin:
            qs = qs.filter(tenant_id=request.user.tenant_id)
        ev = qs.first()
        if not ev:
            return Response({"detail": "Not found"}, status=404)
        if not ev.user:
            return Response({"detail": "Event user not found"}, status=400)
        title = ev.name
        message = f"{ev.name} — {ev.event_date}"
        _send_notification(
            request.user,
            title,
            message,
            "feed",
            [ev.user],
            is_system=True,
        )
        return Response({"success": True})
