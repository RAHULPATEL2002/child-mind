# Generated migration to make profile fields nullable and production-ready
from django.db import migrations, models

class Migration(migrations.Migration):

    dependencies = [
        ('core', '0008_alter_user_dob_rename_dob_user_date_of_birth_and_more'),
    ]

    operations = [
        migrations.AlterField(
            model_name='user',
            name='favorite_color',
            field=models.CharField(max_length=50, null=True, blank=True, help_text='Optional: UI color preference'),
        ),
        migrations.AlterField(
            model_name='user',
            name='favorite_game',
            field=models.CharField(max_length=100, null=True, blank=True),
        ),
        migrations.AlterField(
            model_name='user',
            name='gender',
            field=models.CharField(max_length=20, null=True, blank=True, help_text='Optional: gender'),
        ),
        migrations.AlterField(
            model_name='user',
            name='bio',
            field=models.TextField(max_length=500, null=True, blank=True, help_text='Short, child-safe bio'),
        ),
    ]
