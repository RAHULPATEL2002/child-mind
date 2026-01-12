# Auto migration: make profile_picture have explicit options (max_length/help_text)
from django.db import migrations, models

class Migration(migrations.Migration):

    dependencies = [
        ('core', '0009_make_profile_fields_nullable'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='profile_picture',
            field=models.ImageField(blank=True, help_text='User profile image stored under MEDIA_ROOT/profiles/', max_length=255, null=True, upload_to='profiles/'),
        ),
    ]
