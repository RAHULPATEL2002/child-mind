# Generated migration for EmotionEntry quick-track fields
# This migration adds optional quick-track fields to the EmotionEntry model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0010_profile_picture_opts'),  # Adjust this to match your latest migration
    ]

    operations = [
        migrations.AddField(
            model_name='emotionentry',
            name='energy_level',
            field=models.CharField(blank=True, choices=[('very_low', 'Very Low'), ('low', 'Low'), ('okay', 'Okay'), ('high', 'High'), ('very_high', 'Very High')], max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='emotionentry',
            name='social_feeling',
            field=models.CharField(blank=True, choices=[('liked_others', 'Liked being with others'), ('okay', 'It was okay'), ('didnt_matter', "Didn't matter"), ('wanted_alone', 'Wanted to be alone')], max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='emotionentry',
            name='day_type',
            field=models.CharField(blank=True, choices=[('school_day', 'School day'), ('home_day', 'Home day'), ('play_day', 'Play day'), ('special_day', 'Special day')], max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='emotionentry',
            name='body_state',
            field=models.CharField(blank=True, choices=[('good', 'Good'), ('okay', 'Okay'), ('tired', 'Tired'), ('not_well', 'Not well')], max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='emotionentry',
            name='day_highlight',
            field=models.CharField(blank=True, choices=[('something_good', 'Yes, something good'), ('something_hard', 'Yes, something hard'), ('normal_day', 'No, normal day')], max_length=50, null=True),
        ),
    ]
