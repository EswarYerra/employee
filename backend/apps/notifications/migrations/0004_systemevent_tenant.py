# Generated manually for SystemEvent tenant_id
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0003_notifications_features"),
    ]

    operations = [
        migrations.AddField(
            model_name="systemevent",
            name="tenant_id",
            field=models.IntegerField(blank=True, null=True),
        ),
    ]
