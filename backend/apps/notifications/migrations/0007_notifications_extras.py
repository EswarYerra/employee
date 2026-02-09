# Generated manually for notification extras
from django.db import migrations, models
import django.db.models.deletion
from django.conf import settings


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0006_chat_groups"),
    ]

    operations = [
        migrations.AddField(
            model_name="notification",
            name="attachment_url",
            field=models.URLField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name="NotificationRead",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("read_at", models.DateTimeField(auto_now_add=True)),
                ("notification", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="reads", to="notifications.notification")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="notification_reads", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "unique_together": {("notification", "user")},
            },
        ),
        migrations.CreateModel(
            name="NotificationReaction",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("emoji", models.CharField(max_length=10)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("notification", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="reactions", to="notifications.notification")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="notification_reactions", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "unique_together": {("notification", "user", "emoji")},
            },
        ),
        migrations.AlterField(
            model_name="schedulednotification",
            name="status",
            field=models.CharField(choices=[("pending", "Pending"), ("sent", "Sent"), ("canceled", "Canceled")], default="pending", max_length=10),
        ),
    ]
