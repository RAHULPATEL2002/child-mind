# Generated migration to add GameSession, Reward, and AIEmotionLog models
from django.db import migrations, models
import uuid
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='GameSession',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('game_key', models.CharField(max_length=100)),
                ('score', models.IntegerField(blank=True, null=True)),
                ('duration_seconds', models.IntegerField(blank=True, null=True)),
                ('metadata', models.JSONField(blank=True, default=dict)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='game_sessions', to='core.child')),
            ],
            options={'db_table': 'game_sessions', 'ordering': ['-created_at']},
        ),
        migrations.CreateModel(
            name='Reward',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('reward_type', models.CharField(choices=[('badge', 'Badge'), ('avatar', 'Avatar')], max_length=20)),
                ('key', models.CharField(max_length=100)),
                ('metadata', models.JSONField(blank=True, default=dict)),
                ('claimed_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='rewards', to='core.child')),
            ],
            options={'db_table': 'rewards', 'ordering': ['-created_at']},
        ),
        migrations.AddConstraint(
            model_name='reward',
            constraint=models.UniqueConstraint(fields=('child', 'key', 'reward_type'), name='unique_reward_per_child'),
        ),
        migrations.CreateModel(
            name='AIEmotionLog',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('detected_emotion', models.CharField(max_length=50)),
                ('confidence', models.FloatField(default=0.0)),
                ('input_text', models.TextField(blank=True)),
                ('matches', models.JSONField(blank=True, default=list)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='ai_emotion_logs', to='core.child')),
            ],
            options={'db_table': 'ai_emotion_logs', 'ordering': ['-created_at']},
        ),
    ]
