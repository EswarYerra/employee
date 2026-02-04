# Generated manually for ReminderDefinition.last_run_date
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("notifications", "0004_systemevent_tenant"),
    ]

    operations = [
        migrations.AddField(
            model_name="reminderdefinition",
            name="last_run_date",
            field=models.DateField(blank=True, null=True),
        ),
    ]
