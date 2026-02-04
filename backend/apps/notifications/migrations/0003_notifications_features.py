# Generated manually for notifications feature expansion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0002_chatmessage_is_read"),
    ]

    operations = [
        migrations.AddField(
            model_name="notification",
            name="pinned",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="notification",
            name="is_system",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="notification",
            name="target_department_id",
            field=models.IntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="notification",
            name="target_role_id",
            field=models.IntegerField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name="NotificationLike",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("notification", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="likes", to="notifications.notification")),
                ("user", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="notification_likes", to="accounts.user")),
            ],
            options={"unique_together": {("notification", "user")}},
        ),
        migrations.CreateModel(
            name="NotificationComment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("message", models.TextField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("notification", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="comments", to="notifications.notification")),
                ("user", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="notification_comments", to="accounts.user")),
            ],
        ),
        migrations.CreateModel(
            name="NotificationTemplate",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                ("subject", models.CharField(max_length=255)),
                ("body", models.TextField()),
                ("version", models.IntegerField(default=1)),
                ("is_active", models.BooleanField(default=True)),
                ("is_approved", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("created_by", models.ForeignKey(null=True, on_delete=models.deletion.SET_NULL, related_name="created_templates", to="accounts.user")),
                ("parent", models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, related_name="versions", to="notifications.notificationtemplate")),
            ],
        ),
        migrations.CreateModel(
            name="ScheduledNotification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("scope", models.CharField(default="selected", max_length=20)),
                ("title", models.CharField(max_length=255)),
                ("message", models.TextField()),
                ("notif_type", models.CharField(choices=[("email", "Email"), ("feed", "Feed")], max_length=10)),
                ("scheduled_at", models.DateTimeField()),
                ("status", models.CharField(choices=[("pending", "Pending"), ("sent", "Sent")], default="pending", max_length=10)),
                ("department_id", models.IntegerField(blank=True, null=True)),
                ("role_id", models.IntegerField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("recipients", models.ManyToManyField(blank=True, related_name="scheduled_notifications_received", to="accounts.user")),
                ("sender", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="scheduled_notifications_sent", to="accounts.user")),
                ("template", models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, to="notifications.notificationtemplate")),
            ],
        ),
        migrations.CreateModel(
            name="SystemEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("key", models.CharField(max_length=120, unique=True)),
                ("name", models.CharField(max_length=120)),
                ("description", models.TextField(blank=True)),
                ("is_enabled", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
        ),
        migrations.CreateModel(
            name="ReminderDefinition",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120)),
                ("event_type", models.CharField(choices=[("birthday", "Birthday"), ("anniversary", "Work Anniversary"), ("custom", "Custom Event")], max_length=20)),
                ("offset_days", models.IntegerField(default=0)),
                ("notify_employee", models.BooleanField(default=True)),
                ("notify_manager", models.BooleanField(default=False)),
                ("notify_tenant_admin", models.BooleanField(default=False)),
                ("is_enabled", models.BooleanField(default=True)),
                ("tenant_id", models.IntegerField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("created_by", models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, to="accounts.user")),
                ("template", models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, to="notifications.notificationtemplate")),
            ],
        ),
        migrations.CreateModel(
            name="CustomEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("tenant_id", models.IntegerField(blank=True, null=True)),
                ("name", models.CharField(max_length=120)),
                ("event_date", models.DateField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("created_by", models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, related_name="created_events", to="accounts.user")),
                ("user", models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="custom_events", to="accounts.user")),
            ],
        ),
    ]
