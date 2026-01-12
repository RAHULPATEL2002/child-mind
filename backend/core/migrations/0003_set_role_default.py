# Generated migration to set default for role field
from django.db import migrations, models


def set_default_role(apps, schema_editor):
    User = apps.get_model('core', 'User')
    for u in User.objects.all():
        if not u.role:
            u.role = 'parent'
            u.save(update_fields=['role'])

class Migration(migrations.Migration):

    dependencies = [
        ('core', '0002_add_game_reward_ai'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='role',
            field=models.CharField(choices=[('child', 'Child'), ('parent', 'Parent'), ('educator', 'Educator'), ('professional', 'Mental Health Professional'), ('admin', 'Administrator')], default='parent', max_length=20),
        ),
        migrations.RunPython(set_default_role, reverse_code=migrations.RunPython.noop),
    ]
