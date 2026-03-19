# Generated migration for production database schema phase 2
# Adds models: MoodStatus, WeeklyMoodSummary, ParentChildAccess, MoodStreak, Challenge, ChallengeCompletion, ChildReward

from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0012_add_quick_checkin'),
    ]

    operations = [
        # =====================================================================
        # MoodStatus - Tracks daily check-in limits and cooldowns
        # =====================================================================
        migrations.CreateModel(
            name='MoodStatus',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('today_count', models.IntegerField(default=0, help_text='Number of mood entries saved today')),
                ('last_mood_saved_at', models.DateTimeField(blank=True, help_text='Timestamp of last mood entry', null=True)),
                ('current_streak', models.IntegerField(default=0, help_text='Number of consecutive days with ≥1 emotion entry')),
                ('last_entry_date', models.DateField(blank=True, help_text='Date of last mood entry (for streak calc)', null=True)),
                ('longest_streak', models.IntegerField(default=0, help_text='Historical longest streak')),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('child', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='mood_status', to='core.child')),
            ],
            options={
                'verbose_name': 'Mood Status',
                'verbose_name_plural': 'Mood Statuses',
                'db_table': 'mood_status',
            },
        ),

        # =====================================================================
        # WeeklyMoodSummary - Psychology-safe cached summaries
        # =====================================================================
        migrations.CreateModel(
            name='WeeklyMoodSummary',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('week_start_date', models.DateField(help_text='Monday of the week')),
                ('week_end_date', models.DateField(help_text='Sunday of the week')),
                ('total_entries', models.IntegerField(default=0, help_text='Total emotion entries this week')),
                ('engagement_level', models.CharField(choices=[('low', 'Low (0-2 entries)'), ('medium', 'Medium (3-4 entries)'), ('good', 'Good (5-7 entries)')], help_text='Engagement level (low/medium/good)', max_length=20)),
                ('dominant_emotions', models.JSONField(blank=True, default=list, help_text='List of emotions logged this week (for emoji cloud only, non-clinical)')),
                ('summary_text', models.TextField(blank=True, help_text='Safe, normalizing summary for parents (no clinical terminology)')),
                ('is_shared_with_parent', models.BooleanField(default=True)),
                ('is_shared_with_professional', models.BooleanField(default=False)),
                ('generated_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='weekly_summaries', to='core.child')),
            ],
            options={
                'verbose_name': 'Weekly Mood Summary',
                'verbose_name_plural': 'Weekly Mood Summaries',
                'db_table': 'weekly_mood_summaries',
                'ordering': ['-week_start_date'],
                'unique_together': {('child', 'week_start_date')},
            },
        ),

        # =====================================================================
        # ParentChildAccess - Ethics-based permission control
        # =====================================================================
        migrations.CreateModel(
            name='ParentChildAccess',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('can_view_summaries', models.BooleanField(default=True, help_text='Can view weekly mood summaries')),
                ('can_view_emoji_patterns', models.BooleanField(default=True, help_text='Can view emoji cloud (no quantification)')),
                ('can_view_consistency', models.BooleanField(default=True, help_text='Can view X out of 7 days engaged')),
                ('can_view_child_notes', models.BooleanField(default=False, help_text="Can view child's notes (if child shared)")),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='parent_accesses', to='core.child')),
                ('parent', models.ForeignKey(limit_choices_to={'role': 'parent'}, on_delete=django.db.models.deletion.CASCADE, related_name='parent_child_accesses', to='core.user')),
            ],
            options={
                'verbose_name': 'Parent Child Access',
                'verbose_name_plural': 'Parent Child Accesses',
                'db_table': 'parent_child_accesses',
                'unique_together': {('parent', 'child')},
            },
        ),

        # =====================================================================
        # MoodStreak - Streak history for analytics
        # =====================================================================
        migrations.CreateModel(
            name='MoodStreak',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('streak_type', models.CharField(choices=[('daily', 'Daily Check-in Streak'), ('weekly', 'Weekly Consistency Streak')], help_text='Type of streak', max_length=20)),
                ('streak_count', models.IntegerField(help_text='Length of streak (e.g., 5 consecutive days)')),
                ('started_at', models.DateField(help_text='Date streak started')),
                ('ended_at', models.DateField(help_text='Date streak ended (today if ongoing)')),
                ('is_current', models.BooleanField(default=False, help_text='Is this the current active streak?')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='mood_streaks', to='core.child')),
            ],
            options={
                'verbose_name': 'Mood Streak',
                'verbose_name_plural': 'Mood Streaks',
                'db_table': 'mood_streaks',
                'ordering': ['-created_at'],
            },
        ),

        # =====================================================================
        # Challenge - Participation-based daily/weekly challenges
        # =====================================================================
        migrations.CreateModel(
            name='Challenge',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('title', models.CharField(max_length=200)),
                ('description', models.TextField()),
                ('challenge_type', models.CharField(choices=[('daily', 'Daily Challenge'), ('weekly', 'Weekly Challenge'), ('monthly', 'Monthly Challenge')], max_length=20)),
                ('prompt', models.TextField()),
                ('instructions', models.TextField(blank=True)),
                ('image_url', models.URLField(blank=True)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Challenge',
                'verbose_name_plural': 'Challenges',
                'db_table': 'challenges',
                'ordering': ['-created_at'],
            },
        ),

        # =====================================================================
        # ChallengeCompletion - Records challenge completions
        # =====================================================================
        migrations.CreateModel(
            name='ChallengeCompletion',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('response', models.TextField(blank=True, help_text="Child's response to challenge")),
                ('response_data', models.JSONField(blank=True, default=dict)),
                ('completed_at', models.DateTimeField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('challenge', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='completions', to='core.challenge')),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='challenge_completions', to='core.child')),
            ],
            options={
                'verbose_name': 'Challenge Completion',
                'verbose_name_plural': 'Challenge Completions',
                'db_table': 'challenge_completions',
                'ordering': ['-completed_at'],
                'unique_together': {('child', 'challenge', 'completed_at')},
            },
        ),

        # =====================================================================
        # ChildReward - Participation-based rewards (not emotion-based)
        # =====================================================================
        migrations.CreateModel(
            name='ChildReward',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('title', models.CharField(max_length=200)),
                ('description', models.TextField()),
                ('category', models.CharField(choices=[('participation', 'Participation Reward'), ('consistency', 'Consistency Reward'), ('exploration', 'Exploration Reward')], max_length=20)),
                ('badge_emoji', models.CharField(blank=True, help_text='Badge emoji', max_length=10)),
                ('badge_image_url', models.URLField(blank=True)),
                ('required_count', models.IntegerField(help_text="E.g., 5 for '5 challenges completed'")),
                ('earned_at', models.DateTimeField(blank=True, null=True)),
                ('is_earned', models.BooleanField(default=False)),
                ('is_claimed', models.BooleanField(default=False)),
                ('claimed_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('child', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='child_rewards', to='core.child')),
            ],
            options={
                'verbose_name': 'Child Reward',
                'verbose_name_plural': 'Child Rewards',
                'db_table': 'child_rewards',
                'ordering': ['-earned_at'],
            },
        ),

        # =====================================================================
        # Database Indexes for Performance
        # =====================================================================
        migrations.AddIndex(
            model_name='weeklymoodsummary',
            index=models.Index(fields=['child', 'week_start_date'], name='weekly_mood_child_week_idx'),
        ),
        migrations.AddIndex(
            model_name='moodstreak',
            index=models.Index(fields=['child', 'created_at'], name='mood_streak_child_created_idx'),
        ),
        migrations.AddIndex(
            model_name='challengecompletion',
            index=models.Index(fields=['child', 'completed_at'], name='challenge_comp_child_completed_idx'),
        ),
    ]
