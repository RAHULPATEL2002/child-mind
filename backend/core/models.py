"""
Core models for ChildMind application.
"""
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator
import uuid


class UserManager(BaseUserManager):
    """Custom user manager."""
    
    def create_user(self, email, password=None, **extra_fields):
        """Create and save a regular user."""
        if not email:
            raise ValueError('The Email field must be set')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        """Create and save a superuser."""
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Custom user model with role-based access."""
    
    class Role(models.TextChoices):
        CHILD = 'child', 'Child'
        PARENT = 'parent', 'Parent'
        EDUCATOR = 'educator', 'Educator'
        PROFESSIONAL = 'professional', 'Mental Health Professional'
        ADMIN = 'admin', 'Administrator'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.PARENT)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    profile_picture = models.ImageField(
        upload_to='profiles/',
        null=True,
        blank=True,
        max_length=255,
        help_text='User profile image stored under MEDIA_ROOT/profiles/'
    )
    language_preference = models.CharField(max_length=10, default='en')
    timezone = models.CharField(max_length=50, default='UTC')

    # New profile and preference fields
    avatar = models.CharField(max_length=10, blank=True)
    dark_mode = models.BooleanField(default=False)
    email_notifications = models.BooleanField(default=True)
    favorite_color = models.CharField(max_length=50, blank=True, null=True, help_text='Optional: UI color preference')
    favorite_game = models.CharField(max_length=100, blank=True, null=True)
    gender = models.CharField(max_length=20, blank=True, null=True, help_text='Optional: gender')
    # store in the existing DB column 'dob' for compatibility
    date_of_birth = models.DateField(null=True, blank=True, db_column='dob')
    bio = models.TextField(max_length=500, blank=True, null=True, help_text='Short, child-safe bio')
    qualification = models.CharField(max_length=100, blank=True)
    specialization = models.CharField(max_length=100, blank=True)
    license_number = models.CharField(max_length=50, blank=True)

    # Privacy and consent
    consent_given = models.BooleanField(default=False)
    consent_date = models.DateTimeField(null=True, blank=True)
    data_sharing_preferences = models.JSONField(default=dict, blank=True)

    # Email verification
    is_verified = models.BooleanField(default=False)
    otp = models.CharField(max_length=6, blank=True, null=True)
    otp_created_at = models.DateTimeField(null=True, blank=True)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']
    
    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
    
    def __str__(self):
        return f"{self.email} ({self.role})"


class Child(models.Model):
    """Child profile linked to parent/guardian."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='child_profile')
    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='children', limit_choices_to={'role': User.Role.PARENT})
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=20, blank=True)
    grade_level = models.CharField(max_length=50, blank=True)
    school_name = models.CharField(max_length=200, blank=True)
    special_needs = models.TextField(blank=True)
    emergency_contact = models.CharField(max_length=200, blank=True)
    emergency_phone = models.CharField(max_length=20, blank=True)
    
    # Parental consent
    parental_consent = models.BooleanField(default=False)
    consent_date = models.DateTimeField(null=True, blank=True)
    consent_signed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='consents_given')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'children'
        verbose_name = 'Child'
        verbose_name_plural = 'Children'
    
    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name}"


class ProfessionalProfile(models.Model):
    """Mental health professional profile."""
    
    class CredentialType(models.TextChoices):
        PSYCHOLOGIST = 'psychologist', 'Psychologist'
        PSYCHIATRIST = 'psychiatrist', 'Psychiatrist'
        COUNSELOR = 'counselor', 'Counselor'
        SOCIAL_WORKER = 'social_worker', 'Social Worker'
        THERAPIST = 'therapist', 'Therapist'
        OTHER = 'other', 'Other'
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='professional_profile')
    credential_type = models.CharField(max_length=50, choices=CredentialType.choices)
    license_number = models.CharField(max_length=100)
    license_state = models.CharField(max_length=100)
    years_of_experience = models.IntegerField(validators=[MinValueValidator(0)])
    specialization = models.CharField(max_length=200)
    bio = models.TextField()
    website = models.URLField(blank=True)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)
    languages_spoken = models.JSONField(default=list, blank=True)
    availability = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'professional_profiles'
        verbose_name = 'Professional Profile'
        verbose_name_plural = 'Professional Profiles'
    
    def __str__(self):
        return f"{self.user.first_name} {self.user.last_name} - {self.credential_type}"


class EmotionEntry(models.Model):
    """Daily emotion tracking entries."""
    
    class EmotionType(models.TextChoices):
        HAPPY = 'happy', 'Happy'
        SAD = 'sad', 'Sad'
        ANXIOUS = 'anxious', 'Anxious'
        ANGRY = 'angry', 'Angry'
        CALM = 'calm', 'Calm'
        EXCITED = 'excited', 'Excited'
        WORRIED = 'worried', 'Worried'
        FRUSTRATED = 'frustrated', 'Frustrated'
        PROUD = 'proud', 'Proud'
        LONELY = 'lonely', 'Lonely'
        CONFUSED = 'confused', 'Confused'
        TIRED = 'tired', 'Tired'
    
    class TimeOfDay(models.TextChoices):
        MORNING = 'morning', 'Morning'
        AFTERNOON = 'afternoon', 'Afternoon'
        NIGHT = 'night', 'Night'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='emotion_entries')
    emotion = models.CharField(max_length=20, choices=EmotionType.choices)
    intensity = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(10)], default=5)
    time_of_day = models.CharField(max_length=20, choices=TimeOfDay.choices)
    notes = models.TextField(blank=True)
    context = models.CharField(max_length=200, blank=True)  # e.g., "at school", "at home"
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'emotion_entries'
        verbose_name = 'Emotion Entry'
        verbose_name_plural = 'Emotion Entries'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['child', 'created_at']),
            models.Index(fields=['emotion', 'created_at']),
        ]
    
    def __str__(self):
        return f"{self.child.user.first_name} - {self.emotion} ({self.time_of_day})"


class Assessment(models.Model):
    """Gamified assessments and puzzles."""
    
    class AssessmentType(models.TextChoices):
        PUZZLE = 'puzzle', 'Puzzle'
        GAME = 'game', 'Game'
        QUIZ = 'quiz', 'Quiz'
        DRAWING = 'drawing', 'Drawing'
        STORY = 'story', 'Story'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='assessments')
    assessment_type = models.CharField(max_length=20, choices=AssessmentType.choices)
    title = models.CharField(max_length=200)
    completed = models.BooleanField(default=False)
    score = models.IntegerField(null=True, blank=True)
    responses = models.JSONField(default=dict, blank=True)
    duration_seconds = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'assessments'
        verbose_name = 'Assessment'
        verbose_name_plural = 'Assessments'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.child.user.first_name} - {self.title}"


class Alert(models.Model):
    """Alerts for concerning patterns."""
    
    class AlertType(models.TextChoices):
        EMOTIONAL_PATTERN = 'emotional_pattern', 'Emotional Pattern'
        BEHAVIORAL_CHANGE = 'behavioral_change', 'Behavioral Change'
        MISSING_ENTRIES = 'missing_entries', 'Missing Entries'
        INTENSITY_SPIKE = 'intensity_spike', 'Intensity Spike'
        CUSTOM = 'custom', 'Custom'
    
    class Severity(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        CRITICAL = 'critical', 'Critical'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='alerts')
    alert_type = models.CharField(max_length=30, choices=AlertType.choices)
    severity = models.CharField(max_length=20, choices=Severity.choices)
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'alerts'
        verbose_name = 'Alert'
        verbose_name_plural = 'Alerts'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Alert for {self.child.user.first_name}: {self.title}"


class Recommendation(models.Model):
    """AI-generated recommendations and coping strategies."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='recommendations')
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=100)  # e.g., "coping_strategy", "activity", "resource"
    evidence_based = models.BooleanField(default=True)
    source = models.CharField(max_length=200, blank=True)
    is_applied = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    applied_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'recommendations'
        verbose_name = 'Recommendation'
        verbose_name_plural = 'Recommendations'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Recommendation for {self.child.user.first_name}: {self.title}"


class ExpertArticle(models.Model):
    """Expert articles and resources."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='articles', limit_choices_to={'role': User.Role.PROFESSIONAL})
    title = models.CharField(max_length=200)
    content = models.TextField()
    summary = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    is_published = models.BooleanField(default=False)
    views_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'expert_articles'
        verbose_name = 'Expert Article'
        verbose_name_plural = 'Expert Articles'
        ordering = ['-published_at', '-created_at']
    
    def __str__(self):
        return self.title


class Consultation(models.Model):
    """Consultation booking with professionals."""
    
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        CONFIRMED = 'confirmed', 'Confirmed'
        COMPLETED = 'completed', 'Completed'
        CANCELLED = 'cancelled', 'Cancelled'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='consultations')
    professional = models.ForeignKey(User, on_delete=models.CASCADE, related_name='consultations', limit_choices_to={'role': User.Role.PROFESSIONAL})
    scheduled_at = models.DateTimeField()
    duration_minutes = models.IntegerField(default=60)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    notes = models.TextField(blank=True)
    parent_notes = models.TextField(blank=True)
    professional_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'consultations'
        verbose_name = 'Consultation'
        verbose_name_plural = 'Consultations'
        ordering = ['-scheduled_at']
    
    def __str__(self):
        return f"Consultation: {self.child.user.first_name} with {self.professional.first_name} {self.professional.last_name}"


class ForumPost(models.Model):
    """Community forum posts."""
    
    class PostType(models.TextChoices):
        DISCUSSION = 'discussion', 'Discussion'
        QUESTION = 'question', 'Question'
        SUPPORT = 'support', 'Support'
        RESOURCE = 'resource', 'Resource'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='forum_posts')
    title = models.CharField(max_length=200)
    content = models.TextField()
    post_type = models.CharField(max_length=20, choices=PostType.choices, default=PostType.DISCUSSION)
    is_moderated = models.BooleanField(default=False)
    is_pinned = models.BooleanField(default=False)
    views_count = models.IntegerField(default=0)
    likes_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'forum_posts'
        verbose_name = 'Forum Post'
        verbose_name_plural = 'Forum Posts'
        ordering = ['-is_pinned', '-created_at']
    
    def __str__(self):
        return self.title


class ForumComment(models.Model):
    """Comments on forum posts."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    post = models.ForeignKey(ForumPost, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='forum_comments')
    content = models.TextField()
    is_moderated = models.BooleanField(default=False)
    likes_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'forum_comments'
        verbose_name = 'Forum Comment'
        verbose_name_plural = 'Forum Comments'
        ordering = ['created_at']
    
    def __str__(self):
        return f"Comment on {self.post.title}"


class ActivityLog(models.Model):
    """Audit log for security and compliance."""
    
    class ActionType(models.TextChoices):
        LOGIN = 'login', 'Login'
        LOGOUT = 'logout', 'Logout'
        CREATE = 'create', 'Create'
        UPDATE = 'update', 'Update'
        DELETE = 'delete', 'Delete'
        VIEW = 'view', 'View'
        EXPORT = 'export', 'Export'
        CONSENT = 'consent', 'Consent'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='activity_logs')
    action_type = models.CharField(max_length=20, choices=ActionType.choices)
    resource_type = models.CharField(max_length=50)
    resource_id = models.UUIDField(null=True, blank=True)
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'activity_logs'
        verbose_name = 'Activity Log'
        verbose_name_plural = 'Activity Logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['action_type', 'created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.email if self.user else 'System'} - {self.action_type}"


class GameSession(models.Model):
    """Records gameplay sessions for analytics and progress tracking."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='game_sessions')
    game_key = models.CharField(max_length=100)  # e.g., 'memory_match', 'breathing_game'
    score = models.IntegerField(null=True, blank=True)
    duration_seconds = models.IntegerField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'game_sessions'
        verbose_name = 'Game Session'
        verbose_name_plural = 'Game Sessions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['child', 'created_at']),
            models.Index(fields=['game_key', 'created_at']),
        ]

    def __str__(self):
        return f"{self.child.user.first_name} - {self.game_key} ({self.created_at.isoformat()})"


class Reward(models.Model):
    """Rewards such as badges and avatars that can be claimed by the child."""

    class RewardType(models.TextChoices):
        BADGE = 'badge', 'Badge'
        AVATAR = 'avatar', 'Avatar'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='rewards')
    reward_type = models.CharField(max_length=20, choices=RewardType.choices)
    key = models.CharField(max_length=100)  # e.g., 'streak_7_days', 'dinosaur_avatar'
    metadata = models.JSONField(default=dict, blank=True)
    claimed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'rewards'
        verbose_name = 'Reward'
        verbose_name_plural = 'Rewards'
        ordering = ['-created_at']
        unique_together = [('child', 'key', 'reward_type')]

    def __str__(self):
        return f"Reward: {self.key} for {self.child.user.first_name}"


class AIEmotionLog(models.Model):
    """Log of AI-detected emotions from free text inputs."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='ai_emotion_logs')
    detected_emotion = models.CharField(max_length=50)
    confidence = models.FloatField(default=0.0)
    input_text = models.TextField(blank=True)
    matches = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_emotion_logs'
        verbose_name = 'AI Emotion Log'
        verbose_name_plural = 'AI Emotion Logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['child', 'created_at']),
            models.Index(fields=['detected_emotion', 'created_at']),
        ]

    def __str__(self):
        return f"AIEmotionLog: {self.detected_emotion} ({self.confidence}) for {self.child.user.first_name}"






