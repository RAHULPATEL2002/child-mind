# Generated migration for EmotionEntry quick-check-in field
# Adds lightweight micro check-in support

from django.db import migrations, models
import django.core.validators


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0011_emotionentry_quick_track_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='emotionentry',
            name='quick_check_in',
            field=models.CharField(
                blank=True,
                choices=[('okay', 'Okay'), ('not_sure', 'Not Sure'), ('not_great', 'Not Great')],
                max_length=20,
                null=True,
            ),
        ),
        migrations.AlterField(
            model_name='emotionentry',
            name='emotion',
            field=models.CharField(
                blank=True,
                choices=[
                    ('happy', 'Happy'),
                    ('sad', 'Sad'),
                    ('anxious', 'Anxious'),
                    ('angry', 'Angry'),
                    ('calm', 'Calm'),
                    ('excited', 'Excited'),
                    ('worried', 'Worried'),
                    ('frustrated', 'Frustrated'),
                    ('proud', 'Proud'),
                    ('lonely', 'Lonely'),
                    ('confused', 'Confused'),
                    ('tired', 'Tired'),
                ],
                max_length=20,
                null=True,
            ),
        ),
        migrations.AlterField(
            model_name='emotionentry',
            name='intensity',
            field=models.IntegerField(blank=True, null=True, default=5, validators=[django.core.validators.MinValueValidator(1), django.core.validators.MaxValueValidator(10)]),
        ),
        migrations.AlterField(
            model_name='emotionentry',
            name='time_of_day',
            field=models.CharField(
                blank=True,
                choices=[('morning', 'Morning'), ('afternoon', 'Afternoon'), ('night', 'Night')],
                max_length=20,
                null=True,
            ),
        ),
    ]
