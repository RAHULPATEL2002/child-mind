"""
Core models for ChildMind application.
"""
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone
from django.utils.text import slugify
from django.core.validators import MinValueValidator, MaxValueValidator
from django.core.exceptions import ValidationError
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

    def get_full_name(self):
        full_name = f"{self.first_name} {self.last_name}".strip()
        return full_name or self.email

    def get_short_name(self):
        return self.first_name or self.email.split('@')[0]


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
    
    class EnergyLevel(models.TextChoices):
        VERY_LOW = 'very_low', 'Very Low'
        LOW = 'low', 'Low'
        OKAY = 'okay', 'Okay'
        HIGH = 'high', 'High'
        VERY_HIGH = 'very_high', 'Very High'
    
    class SocialFeeling(models.TextChoices):
        LIKED_OTHERS = 'liked_others', 'Liked being with others'
        OKAY = 'okay', 'It was okay'
        DIDNT_MATTER = 'didnt_matter', "Didn't matter"
        WANTED_ALONE = 'wanted_alone', 'Wanted to be alone'
    
    class DayType(models.TextChoices):
        SCHOOL_DAY = 'school_day', 'School day'
        HOME_DAY = 'home_day', 'Home day'
        PLAY_DAY = 'play_day', 'Play day'
        SPECIAL_DAY = 'special_day', 'Special day'
    
    class BodyState(models.TextChoices):
        GOOD = 'good', 'Good'
        OKAY = 'okay', 'Okay'
        TIRED = 'tired', 'Tired'
        NOT_WELL = 'not_well', 'Not well'
    
    class DayHighlight(models.TextChoices):
        SOMETHING_GOOD = 'something_good', 'Yes, something good'
        SOMETHING_HARD = 'something_hard', 'Yes, something hard'
        NORMAL_DAY = 'normal_day', 'No, normal day'
    
    class QuickCheckIn(models.TextChoices):
        OKAY = 'okay', 'Okay'
        NOT_SURE = 'not_sure', 'Not Sure'
        NOT_GREAT = 'not_great', 'Not Great'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='emotion_entries')
    emotion = models.CharField(max_length=20, choices=EmotionType.choices, null=True, blank=True)
    intensity = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(10)], default=5, null=True, blank=True)
    time_of_day = models.CharField(max_length=20, choices=TimeOfDay.choices, null=True, blank=True)
    notes = models.TextField(blank=True)
    context = models.CharField(max_length=200, blank=True)  # e.g., "at school", "at home"
    
    # Quick-track optional fields (emoji-based contextual data)
    energy_level = models.CharField(max_length=50, choices=EnergyLevel.choices, null=True, blank=True)
    social_feeling = models.CharField(max_length=50, choices=SocialFeeling.choices, null=True, blank=True)
    day_type = models.CharField(max_length=50, choices=DayType.choices, null=True, blank=True)
    body_state = models.CharField(max_length=50, choices=BodyState.choices, null=True, blank=True)
    day_highlight = models.CharField(max_length=50, choices=DayHighlight.choices, null=True, blank=True)
    
    # Lightweight micro check-in (optional, does not require full emotion entry)
    quick_check_in = models.CharField(max_length=20, choices=QuickCheckIn.choices, null=True, blank=True)
    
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


class ArticleTag(models.Model):
    """Canonical tag entity used for expert articles (M2M)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=70, unique=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'article_tags'
        verbose_name = 'Article Tag'
        verbose_name_plural = 'Article Tags'
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:70]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ExpertArticle(models.Model):
    """Expert articles and resources."""

    class AuthorRole(models.TextChoices):
        PROFESSIONAL = 'professional', 'Professional'
        PARENT = 'parent', 'Parent'

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        PENDING_REVIEW = 'pending_review', 'Pending Review'
        PUBLISHED = 'published', 'Published'
        REJECTED = 'rejected', 'Rejected'
        ARCHIVED = 'archived', 'Archived'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='articles')
    
    # Article content
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True, max_length=255)
    content = models.TextField()
    summary = models.TextField(blank=True)
    # Required M2M tags model (canonical), plus legacy CSV kept for non-breaking compatibility.
    tags = models.ManyToManyField(ArticleTag, related_name='articles', blank=True)
    legacy_tags = models.CharField(
        max_length=500,
        blank=True,
        help_text='Comma-separated tags'
    )
    
    # Author metadata (for display if account deleted)
    author_role = models.CharField(
        max_length=20,
        choices=AuthorRole.choices,
        default=AuthorRole.PARENT,
        help_text='Role of author at time of creation'
    )
    author_name = models.CharField(
        max_length=255,
        help_text='Display name of author (snapshot for safety)'
    )
    professional_profile = models.ForeignKey(
        'ProfessionalProfile',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='authored_articles'
    )
    is_verified_author = models.BooleanField(default=False)
    verification_badge = models.CharField(
        max_length=100,
        blank=True,
        default='Verified Professional',
        help_text='Display badge for verified professional authors'
    )
    
    # Publication
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True
    )
    is_published = models.BooleanField(default=False)
    read_count = models.IntegerField(default=0)
    views_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'expert_articles'
        verbose_name = 'Expert Article'
        verbose_name_plural = 'Expert Articles'
        ordering = ['-published_at', '-created_at']
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['status', '-created_at']),
            models.Index(fields=['is_published', '-published_at']),
        ]
    
    def save(self, *args, **kwargs):
        """Override save to capture author metadata."""
        if not self.slug:
            self.slug = slugify(self.title)[:255]
        if not self.author_name:
            self.author_name = self.author.get_full_name()
        if not self.author_role or self.author_role not in dict(self.AuthorRole.choices):
            self.author_role = (
                self.AuthorRole.PROFESSIONAL
                if self.author.role == User.Role.PROFESSIONAL
                else self.AuthorRole.PARENT
            )

        profile = getattr(self.author, 'professional_profile', None)
        if profile and not self.professional_profile:
            self.professional_profile = profile

        if self.author_role == self.AuthorRole.PROFESSIONAL and self.professional_profile:
            self.is_verified_author = self.professional_profile.is_approved
        else:
            self.is_verified_author = False

        # Keep legacy bool field synchronized for backwards compatibility.
        self.is_published = self.status == self.Status.PUBLISHED
        # Keep read_count and views_count synchronized for API compatibility.
        if self.views_count != self.read_count:
            self.read_count = self.views_count
        if self.status == self.Status.PUBLISHED and not self.published_at:
            self.published_at = timezone.now()
        if self.status != self.Status.PUBLISHED:
            self.published_at = None

        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.title} by {self.author_name}"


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
    
    class Category(models.TextChoices):
        PARENTING = 'parenting', 'Parenting'
        EMOTIONS = 'emotions', 'Emotions'
        SCHOOL_STRESS = 'school_stress', 'School & Stress'
        PROFESSIONAL_ADVICE = 'professional_advice', 'Professional Advice'

    class Status(models.TextChoices):
        ACTIVE = 'active', 'Active'
        LOCKED = 'locked', 'Locked'

    class PostType(models.TextChoices):
        DISCUSSION = 'discussion', 'Discussion'
        QUESTION = 'question', 'Question'
        SUPPORT = 'support', 'Support'
        RESOURCE = 'resource', 'Resource'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='forum_posts')
    author_role = models.CharField(max_length=20, choices=User.Role.choices, default=User.Role.PARENT)
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=30, choices=Category.choices, default=Category.PARENTING)
    content = models.TextField()
    post_type = models.CharField(max_length=20, choices=PostType.choices, default=PostType.DISCUSSION)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    is_guidance = models.BooleanField(default=False, help_text='Professional guidance marker')
    moderation_flag = models.BooleanField(default=False, help_text='Flagged for admin review')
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
        indexes = [
            models.Index(fields=['category', 'status', '-created_at']),
            models.Index(fields=['author', '-created_at']),
        ]

    @property
    def body(self):
        """Alias for API compatibility with requested naming."""
        return self.content

    @body.setter
    def body(self, value):
        self.content = value
    
    def __str__(self):
        return self.title


class ForumComment(models.Model):
    """Comments on forum posts."""
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    post = models.ForeignKey(ForumPost, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='forum_comments')
    author_role = models.CharField(max_length=20, choices=User.Role.choices, default=User.Role.PARENT)
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies')
    content = models.TextField()
    is_guidance = models.BooleanField(default=False, help_text='Professional guidance marker')
    moderation_flag = models.BooleanField(default=False, help_text='Flagged for admin review')
    is_moderated = models.BooleanField(default=False)
    likes_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'forum_comments'
        verbose_name = 'Forum Comment'
        verbose_name_plural = 'Forum Comments'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['post', 'parent', 'created_at']),
            models.Index(fields=['moderation_flag', 'is_moderated']),
        ]

    def clean(self):
        if self.parent and self.parent.parent_id:
            raise ValidationError('Only one level of nested replies is allowed.')
        if self.post_id and self.post.status == ForumPost.Status.LOCKED:
            raise ValidationError('This discussion is locked and cannot receive new replies.')

    def save(self, *args, **kwargs):
        if not self.author_role:
            self.author_role = self.author.role
        self.full_clean()
        super().save(*args, **kwargs)
    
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


class MoodStatus(models.Model):
    """
    Tracks daily check-in limits and cooldowns per child.
    Used to enforce: max 10 entries/day, 1-hour cooldown, multi-device sync.
    Single source of truth for mood tracking state.
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.OneToOneField(Child, on_delete=models.CASCADE, related_name='mood_status')
    
    # Daily limit tracking (resets at midnight user's timezone)
    today_count = models.IntegerField(default=0, help_text="Number of mood entries saved today")
    last_mood_saved_at = models.DateTimeField(null=True, blank=True, help_text="Timestamp of last mood entry")
    
    # Streak tracking (does NOT count missed days)
    current_streak = models.IntegerField(default=0, help_text="Number of consecutive days with ≥1 emotion entry")
    last_entry_date = models.DateField(null=True, blank=True, help_text="Date of last mood entry (for streak calc)")
    longest_streak = models.IntegerField(default=0, help_text="Historical longest streak")
    
    # Metadata
    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'mood_status'
        verbose_name = 'Mood Status'
        verbose_name_plural = 'Mood Statuses'
    
    def __str__(self):
        return f"MoodStatus: {self.child.user.first_name} ({self.current_streak} day streak)"


class WeeklyMoodSummary(models.Model):
    """
    Cached, psychology-safe weekly summaries for parent viewing.
    NEVER stores diagnosis, risk scores, or clinical judgments.
    Only stores: patterns, engagement level, normalizing text.
    """
    
    class EngagementLevel(models.TextChoices):
        LOW = 'low', 'Low (0-2 entries)'
        MEDIUM = 'medium', 'Medium (3-4 entries)'
        GOOD = 'good', 'Good (5-7 entries)'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='weekly_summaries')
    
    # Week boundaries
    week_start_date = models.DateField(help_text="Monday of the week")
    week_end_date = models.DateField(help_text="Sunday of the week")
    
    # Safe aggregates (NO individual mood details stored here)
    total_entries = models.IntegerField(default=0, help_text="Total emotion entries this week")
    engagement_level = models.CharField(max_length=20, choices=EngagementLevel.choices, help_text="Engagement level (low/medium/good)")
    
    # Dominant emotions (only stored as JSON summary, NOT for clinical use)
    dominant_emotions = models.JSONField(
        default=list, 
        blank=True,
        help_text="List of emotions logged this week (for emoji cloud only, non-clinical)"
    )
    
    # Psychology-safe summary text (generated with safe language standards)
    summary_text = models.TextField(
        blank=True,
        help_text="Safe, normalizing summary for parents (no clinical terminology)"
    )
    
    # Parent permission fields
    is_shared_with_parent = models.BooleanField(default=True)
    is_shared_with_professional = models.BooleanField(default=False)
    
    # Metadata
    generated_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'weekly_mood_summaries'
        verbose_name = 'Weekly Mood Summary'
        verbose_name_plural = 'Weekly Mood Summaries'
        ordering = ['-week_start_date']
        indexes = [
            models.Index(fields=['child', 'week_start_date']),
        ]
        unique_together = [('child', 'week_start_date')]
    
    def __str__(self):
        return f"WeeklyMoodSummary: {self.child.user.first_name} (Week of {self.week_start_date})"


class ParentChildAccess(models.Model):
    """
    Defines what parent can view for each child.
    ETHICS GUARDRAIL: Enforces view-only permissions, no edit access.
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='parent_child_accesses', limit_choices_to={'role': User.Role.PARENT})
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='parent_accesses')
    
    # Viewing permissions
    can_view_summaries = models.BooleanField(default=True, help_text="Can view weekly mood summaries")
    can_view_emoji_patterns = models.BooleanField(default=True, help_text="Can view emoji cloud (no quantification)")
    can_view_consistency = models.BooleanField(default=True, help_text="Can view X out of 7 days engaged")
    can_view_child_notes = models.BooleanField(default=False, help_text="Can view child's notes (if child shared)")
    
    # NEVER allow these (ethics guardrails)
    # Note: These permissions intentionally NOT in the model
    # Parents should NEVER: edit moods, delete entries, view raw individual entries, force tracking
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'parent_child_accesses'
        verbose_name = 'Parent Child Access'
        verbose_name_plural = 'Parent Child Accesses'
        unique_together = [('parent', 'child')]
    
    def __str__(self):
        return f"{self.parent.first_name} {self.parent.last_name} → {self.child.user.first_name}"


class MoodStreak(models.Model):
    """
    Tracks streak history for analytics and motivation (without pressure).
    Records each streak independently for future analysis.
    """
    
    class StreakType(models.TextChoices):
        DAILY = 'daily', 'Daily Check-in Streak'
        WEEKLY = 'weekly', 'Weekly Consistency Streak'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='mood_streaks')
    
    streak_type = models.CharField(max_length=20, choices=StreakType.choices, help_text="Type of streak")
    streak_count = models.IntegerField(help_text="Length of streak (e.g., 5 consecutive days)")
    
    # When streak occurred
    started_at = models.DateField(help_text="Date streak started")
    ended_at = models.DateField(help_text="Date streak ended (today if ongoing)")
    is_current = models.BooleanField(default=False, help_text="Is this the current active streak?")
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'mood_streaks'
        verbose_name = 'Mood Streak'
        verbose_name_plural = 'Mood Streaks'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['child', 'created_at']),
        ]
    
    def __str__(self):
        return f"Streak: {self.child.user.first_name} - {self.streak_count} days ({self.streak_type})"


class Challenge(models.Model):
    """
    Challenges/daily prompts for participation-based engagement (NOT emotion-based rewards).
    """
    
    class ChallengeType(models.TextChoices):
        DAILY = 'daily', 'Daily Challenge'
        WEEKLY = 'weekly', 'Weekly Challenge'
        MONTHLY = 'monthly', 'Monthly Challenge'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    challenge_type = models.CharField(max_length=20, choices=ChallengeType.choices)
    
    # Challenge content
    prompt = models.TextField()
    instructions = models.TextField(blank=True)
    image_url = models.URLField(blank=True)
    
    # Participation-based (not emotion-based)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'challenges'
        verbose_name = 'Challenge'
        verbose_name_plural = 'Challenges'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} ({self.challenge_type})"


class ChallengeCompletion(models.Model):
    """
    Records when a child completes a challenge.
    Rewards are for PARTICIPATION, never for specific emotion types.
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='challenge_completions')
    challenge = models.ForeignKey(Challenge, on_delete=models.CASCADE, related_name='completions')
    
    # Completion data
    response = models.TextField(blank=True, help_text="Child's response to challenge")
    response_data = models.JSONField(default=dict, blank=True)
    completed_at = models.DateTimeField()
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'challenge_completions'
        verbose_name = 'Challenge Completion'
        verbose_name_plural = 'Challenge Completions'
        ordering = ['-completed_at']
        unique_together = [('child', 'challenge', 'completed_at')]
        indexes = [
            models.Index(fields=['child', 'completed_at']),
        ]
    
    def __str__(self):
        return f"{self.child.user.first_name} completed {self.challenge.title}"


class ChildReward(models.Model):
    """
    Rewards earned by children for PARTICIPATION (not emotion types).
    Examples: "Completed 5 challenges", "Had 7-day check-in streak" (not pressure-based)
    """
    
    class RewardCategory(models.TextChoices):
        PARTICIPATION = 'participation', 'Participation Reward'
        CONSISTENCY = 'consistency', 'Consistency Reward'
        EXPLORATION = 'exploration', 'Exploration Reward'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='child_rewards')
    
    # Reward details
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=RewardCategory.choices)
    
    # Visual representation
    badge_emoji = models.CharField(max_length=10, blank=True, help_text="Badge emoji")
    badge_image_url = models.URLField(blank=True)
    
    # Reward thresholds
    required_count = models.IntegerField(help_text="E.g., 5 for '5 challenges completed'")
    
    # Status
    earned_at = models.DateTimeField(null=True, blank=True)
    is_earned = models.BooleanField(default=False)
    is_claimed = models.BooleanField(default=False)
    claimed_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'child_rewards'
        verbose_name = 'Child Reward'
        verbose_name_plural = 'Child Rewards'
        ordering = ['-earned_at']
    
    def __str__(self):
        return f"{self.title} ({self.category})"


class ArticleComment(models.Model):
    """
    Safe, moderated comments on expert articles.
    
    Moderation Rules:
    - Children: CANNOT comment (blocked at API level)
    - Parents: Comments moderated (is_approved=False by default)
    - Professionals: Auto-approved (is_approved=True)
    - Admins: Can approve/reject any comment
    """
    
    class ApprovalStatus(models.TextChoices):
        PENDING = 'pending', 'Pending Approval'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    article = models.ForeignKey(ExpertArticle, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='article_comments')
    
    # Author metadata (snapshot for safety)
    user_role = models.CharField(
        max_length=20,
        choices=User.Role.choices,
        help_text='User role at time of comment'
    )
    user_display_name = models.CharField(
        max_length=100,
        help_text='Display name (never child name, just role)'
    )
    
    # Content
    content = models.TextField(max_length=1000, help_text='Max 1000 characters')
    
    # Moderation
    approval_status = models.CharField(
        max_length=20,
        choices=ApprovalStatus.choices,
        default=ApprovalStatus.PENDING,
        help_text='PARENT comments pending, PROFESSIONAL auto-approved'
    )
    is_approved = models.BooleanField(
        default=False,
        help_text='Deprecated: use approval_status. For backwards compatibility.'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'article_comments'
        verbose_name = 'Article Comment'
        verbose_name_plural = 'Article Comments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['article', '-created_at']),
            models.Index(fields=['approval_status', 'article']),
        ]
    
    def save(self, *args, **kwargs):
        """Capture user metadata at save time."""
        if not self.user_display_name:
            # Safety: Never display child names, only role
            if self.user_role == User.Role.CHILD:
                self.user_display_name = 'Child'
            else:
                self.user_display_name = f"{self.user.first_name} {self.user.last_name}".strip()
        
        # Auto-approve professionals
        if self.user_role == User.Role.PROFESSIONAL and self.approval_status == self.ApprovalStatus.PENDING:
            self.approval_status = self.ApprovalStatus.APPROVED
        
        # Keep is_approved in sync (for backwards compatibility)
        self.is_approved = (self.approval_status == self.ApprovalStatus.APPROVED)
        if self.is_approved and not self.approved_at:
            self.approved_at = timezone.now()
        if not self.is_approved:
            self.approved_at = None
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"Comment by {self.user_display_name} on {self.article.title}"


class ArticleBookmark(models.Model):
    """
    Bookmarks for parent users to save articles for later reading.
    
    Rules:
    - PARENT only (no children or professionals)
    - One bookmark per article per parent (unique constraint)
    """
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='article_bookmarks',
        limit_choices_to={'role': User.Role.PARENT}
    )
    article = models.ForeignKey(ExpertArticle, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'article_bookmarks'
        verbose_name = 'Article Bookmark'
        verbose_name_plural = 'Article Bookmarks'
        unique_together = ('user', 'article')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at']),
        ]
        constraints = [
            models.UniqueConstraint(fields=['user', 'article'], name='article_bookmarks_user_article_uniq'),
        ]
    
    def __str__(self):
        return f"{self.user.email} bookmarked {self.article.title}"


class ProfessionalProfile(models.Model):
    """
    Verification profile for mental health professionals.
    
    Verification Flow:
    - Professional submits credentials
    - Status: pending → verified or rejected
    - Only verified professionals can publish articles
    - Unverified professionals can only create drafts
    
    Rules:
    - One profile per user
    - Credentials are sensitive (not displayed publicly)
    """
    
    class VerificationStatus(models.TextChoices):
        PENDING = 'pending', 'Pending Review'
        APPROVED = 'approved', 'Approved'
        VERIFIED = 'verified', 'Verified'
        REJECTED = 'rejected', 'Rejected'
        NEEDS_UPDATE = 'needs_update', 'Update Required'

    class CredentialType(models.TextChoices):
        PSYCHOLOGIST = 'psychologist', 'Psychologist'
        PSYCHIATRIST = 'psychiatrist', 'Psychiatrist'
        COUNSELOR = 'counselor', 'Counselor'
        SOCIAL_WORKER = 'social_worker', 'Social Worker'
        THERAPIST = 'therapist', 'Therapist'
        OTHER = 'other', 'Other'
    
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='professional_profile',
        limit_choices_to={'role': User.Role.PROFESSIONAL}
    )

    # Legacy profile fields retained for backwards compatibility and existing DB rows.
    credential_type = models.CharField(max_length=50, choices=CredentialType.choices)
    license_state = models.CharField(max_length=100)
    specialization = models.CharField(max_length=200)
    bio = models.TextField()
    website = models.URLField(blank=True)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    languages_spoken = models.JSONField(blank=True, default=list)
    availability = models.JSONField(blank=True, default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Credentials (not public)
    qualification = models.CharField(
        max_length=500,
        blank=True,
        default='',
        help_text='e.g., LMFT, PhD in Psychology, MSW'
    )
    license_number = models.CharField(max_length=100)
    license_document = models.FileField(
        upload_to='professional_licenses/',
        null=True,
        blank=True
    )
    organization = models.CharField(
        max_length=255,
        blank=True,
        default='',
        help_text='Current affiliated organization or practice'
    )
    years_of_experience = models.IntegerField(validators=[MinValueValidator(0)])
    specialization_tags = models.JSONField(
        default=list,
        blank=True,
        help_text='Tag-based specializations for search/filtering'
    )
    
    # Verification
    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING
    )
    
    # For rejected/needs update status
    rejection_reason = models.TextField(
        blank=True,
        default='',
        help_text='Reason for rejection or update request'
    )
    
    # Timestamps
    submitted_at = models.DateTimeField(null=True, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'professional_profiles'
        verbose_name = 'Professional Profile'
        verbose_name_plural = 'Professional Profiles'
    
    def save(self, *args, **kwargs):
        """Capture verified_at timestamp."""
        if not self.credential_type:
            self.credential_type = self.CredentialType.OTHER
        if self.license_state is None:
            self.license_state = ''
        if self.specialization is None:
            self.specialization = ''
        if self.bio is None:
            self.bio = ''
        if not self.submitted_at:
            self.submitted_at = timezone.now()
        if self.verification_status in [self.VerificationStatus.APPROVED, self.VerificationStatus.VERIFIED] and not self.verified_at:
            self.verified_at = timezone.now()
        self.is_verified = self.verification_status in [self.VerificationStatus.APPROVED, self.VerificationStatus.VERIFIED]
        super().save(*args, **kwargs)

    @property
    def is_approved(self):
        return self.verification_status in [self.VerificationStatus.APPROVED, self.VerificationStatus.VERIFIED]
    
    def __str__(self):
        status_label = 'approved' if self.is_approved else 'pending'
        return f"{status_label}: {self.user.get_full_name()} ({self.qualification})"


class ParentProfessionalConnection(models.Model):
    """
    Parent-child-professional connection workflow.
    Parent requests, professional accepts/rejects.
    """

    class Status(models.TextChoices):
        REQUESTED = 'requested', 'Requested'
        ACCEPTED = 'accepted', 'Accepted'
        REJECTED = 'rejected', 'Rejected'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    parent = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='professional_connections',
        limit_choices_to={'role': User.Role.PARENT}
    )
    child = models.ForeignKey(Child, on_delete=models.CASCADE, related_name='professional_connections')
    professional = models.ForeignKey(ProfessionalProfile, on_delete=models.CASCADE, related_name='parent_connections')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.REQUESTED)
    created_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'parent_professional_connections'
        verbose_name = 'Parent Professional Connection'
        verbose_name_plural = 'Parent Professional Connections'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['parent', 'child', 'professional'],
                name='parent_professional_connection_unique'
            )
        ]

    def clean(self):
        if self.child_id and self.parent_id and self.child.parent_id != self.parent_id:
            raise ValidationError('Parent must match the selected child.')
        if self.status in [self.Status.REQUESTED, self.Status.ACCEPTED] and self.child_id and not self.child.parental_consent:
            raise ValidationError('Parental consent is required before sharing child data.')

    def save(self, *args, **kwargs):
        self.full_clean()
        if self.status == self.Status.ACCEPTED and not self.accepted_at:
            self.accepted_at = timezone.now()
        if self.status != self.Status.ACCEPTED:
            self.accepted_at = None
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.parent.email} -> {self.professional.user.email} ({self.status})"


class UserProfile(models.Model):
    """
    Extended profile metadata for user-level preferences and contacts.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    profile_picture = models.ImageField(upload_to='profiles/', null=True, blank=True, max_length=255)
    bio = models.TextField(blank=True, default='')
    location = models.CharField(max_length=200, blank=True, default='')
    phone = models.CharField(max_length=20, blank=True, default='')
    emergency_contact = models.CharField(max_length=200, blank=True, default='')
    notification_preferences = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'user_profiles'
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'

    def __str__(self):
        return f"Profile: {self.user.email}"






