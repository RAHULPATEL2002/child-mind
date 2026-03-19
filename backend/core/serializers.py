"""
Serializers for core models.
"""
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.utils.text import slugify
from .models import (
    User, Child, ProfessionalProfile, EmotionEntry, Assessment,
    Alert, Recommendation, ExpertArticle, Consultation,
    ForumPost, ForumComment, MoodStatus, WeeklyMoodSummary,
    ParentChildAccess, MoodStreak, Challenge, ChallengeCompletion,
    ChildReward, ArticleComment, ArticleBookmark, ArticleTag,
    ParentProfessionalConnection, UserProfile
)


SAFETY_BANNED_TERMS = [
    'diagnosis',
    'medical treatment',
    'medication',
    'prescription',
    'disorder diagnosis',
    'clinical disorder',
    'mental illness',
    'therapy advice',
    'prescribe',
]

TOXICITY_BLOCKLIST = [
    'stupid',
    'idiot',
    'hate you',
    'kill yourself',
    'worthless',
]


def _validate_safe_language(text, field_name='content'):
    content_lower = (text or '').lower()
    for term in SAFETY_BANNED_TERMS:
        if term in content_lower:
            raise serializers.ValidationError(
                f"{field_name} cannot contain '{term}'. Use supportive, non-diagnostic language."
            )
    for term in TOXICITY_BLOCKLIST:
        if term in content_lower:
            raise serializers.ValidationError(
                f"{field_name} contains restricted language. Please keep communication respectful."
            )


class TagListField(serializers.Field):
    """Accept tags as CSV string or list and return list of tag names."""

    default_error_messages = {
        'invalid': 'Tags must be a comma-separated string or a list of strings.',
    }

    def to_representation(self, value):
        # value is a RelatedManager in model serializer representation.
        if hasattr(value, 'all'):
            return [tag.name for tag in value.all()]
        return []

    def to_internal_value(self, data):
        if data is None:
            return []
        if isinstance(data, str):
            names = [item.strip() for item in data.split(',') if item.strip()]
            return names
        if isinstance(data, list):
            names = [str(item).strip() for item in data if str(item).strip()]
            return names
        self.fail('invalid')


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model."""
    otp = serializers.CharField(write_only=True, required=False, allow_blank=True)
    # Explicit image field to ensure correct upload handling and URL rendering
    profile_picture = serializers.ImageField(required=False, allow_null=True, use_url=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'phone',
            'profile_picture', 'avatar', 'dark_mode', 'email_notifications',
            'favorite_color', 'favorite_game', 'gender', 'date_of_birth', 'bio',
            'qualification', 'specialization', 'license_number',
            'language_preference', 'timezone', 'date_joined', 'consent_given', 'consent_date', 'is_verified', 'otp'
        ]
        read_only_fields = ['id', 'date_joined', 'is_verified']

class UpdateProfileSerializer(serializers.ModelSerializer):
    """Serializer used for updating profile fields."""
    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'phone', 'profile_picture', 'avatar', 'dark_mode',
            'email_notifications', 'favorite_color', 'favorite_game', 'gender', 'date_of_birth',
            'bio'
        ]


from rest_framework.validators import UniqueValidator


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration with strong validation and safe defaults."""
    email = serializers.EmailField(
        validators=[UniqueValidator(queryset=User.objects.all())]
    )
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.PARENT, required=False)
    phone = serializers.CharField(required=False, allow_blank=True)
    language_preference = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['email', 'password', 'password_confirm', 'first_name', 
                  'last_name', 'role', 'phone', 'language_preference']

    def validate(self, attrs):
        if attrs.get('password') != attrs.get('password_confirm'):
            raise serializers.ValidationError({"password": "Passwords don't match."})
        return attrs

    def create(self, validated_data):
        # Remove confirmation before creating user
        validated_data.pop('password_confirm', None)
        password = validated_data.pop('password')
        # Ensure role default if omitted
        role = validated_data.get('role', User.Role.PARENT)
        validated_data['role'] = role
        user = User.objects.create_user(password=password, **validated_data)
        return user


class ChildSerializer(serializers.ModelSerializer):
    """Serializer for Child model."""
    user = UserSerializer(read_only=True)
    parent_email = serializers.EmailField(write_only=True, required=False)
    
    class Meta:
        model = Child
        fields = ['id', 'user', 'parent', 'parent_email', 'date_of_birth', 
                  'gender', 'grade_level', 'school_name', 'special_needs',
                  'emergency_contact', 'emergency_phone', 'parental_consent',
                  'consent_date', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class EmotionEntrySerializer(serializers.ModelSerializer):
    """Serializer for EmotionEntry model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    child = serializers.PrimaryKeyRelatedField(queryset=Child.objects.all(), required=False)
    
    class Meta:
        model = EmotionEntry
        fields = ['id', 'child', 'child_name', 'emotion', 'intensity', 
                  'time_of_day', 'notes', 'context', 
                  'energy_level', 'social_feeling', 'day_type', 'body_state', 'day_highlight',
                  'quick_check_in',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class AssessmentSerializer(serializers.ModelSerializer):
    """Serializer for Assessment model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = Assessment
        fields = ['id', 'child', 'child_name', 'assessment_type', 'title',
                  'completed', 'score', 'responses', 'duration_seconds',
                  'created_at', 'completed_at']
        read_only_fields = ['id', 'created_at']


class AlertSerializer(serializers.ModelSerializer):
    """Serializer for Alert model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = Alert
        fields = ['id', 'child', 'child_name', 'alert_type', 'severity',
                  'title', 'message', 'is_read', 'created_at', 'read_at']
        read_only_fields = ['id', 'created_at']


class RecommendationSerializer(serializers.ModelSerializer):
    """Serializer for Recommendation model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = Recommendation
        fields = ['id', 'child', 'child_name', 'title', 'description',
                  'category', 'evidence_based', 'source', 'is_applied',
                  'created_at', 'applied_at']
        read_only_fields = ['id', 'created_at']


class ConsultationSerializer(serializers.ModelSerializer):
    """Serializer for Consultation model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    professional_name = serializers.CharField(source='professional.first_name', read_only=True)
    
    class Meta:
        model = Consultation
        fields = ['id', 'child', 'child_name', 'professional', 'professional_name',
                  'scheduled_at', 'duration_minutes', 'status', 'notes',
                  'parent_notes', 'professional_notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class ForumPostSerializer(serializers.ModelSerializer):
    """Serializer for ForumPost model."""
    author_name = serializers.CharField(source='author.get_full_name', read_only=True)
    author_role = serializers.CharField(read_only=True)
    content = serializers.CharField(required=False, allow_blank=True)
    body = serializers.SerializerMethodField()
    comments_count = serializers.IntegerField(source='comments.count', read_only=True)
    comments = serializers.SerializerMethodField()
    
    class Meta:
        model = ForumPost
        fields = [
            'id', 'author', 'author_name', 'author_role',
            'title', 'content', 'body',
            'category', 'post_type', 'status',
            'is_guidance', 'moderation_flag',
            'is_moderated', 'is_pinned', 'views_count', 'likes_count',
            'comments_count', 'comments', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'author', 'author_name', 'author_role',
            'views_count', 'likes_count', 'created_at', 'updated_at'
        ]

    def get_body(self, obj):
        return obj.content

    def get_comments(self, obj):
        request = self.context.get('request')
        qs = obj.comments.filter(parent__isnull=True).select_related('author').order_by('created_at')
        if not (request and request.user and request.user.is_staff):
            qs = qs.filter(is_moderated=True)
        return ForumCommentSerializer(qs, many=True, context=self.context).data

    def validate(self, attrs):
        content = attrs.get('content') or self.initial_data.get('body')
        if not content:
            raise serializers.ValidationError({'body': 'Body is required.'})
        if len(content.strip()) < 10:
            raise serializers.ValidationError({'body': 'Body must be at least 10 characters.'})
        attrs['content'] = content
        _validate_safe_language(content, field_name='body')
        return attrs


class ForumCommentSerializer(serializers.ModelSerializer):
    """Serializer for ForumComment model with 1-level nested replies."""
    author_name = serializers.CharField(source='author.get_full_name', read_only=True)
    author_role = serializers.CharField(read_only=True)
    content = serializers.CharField(required=False, allow_blank=True)
    body = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = ForumComment
        fields = [
            'id', 'post', 'author', 'author_name', 'author_role',
            'parent', 'content', 'body', 'replies',
            'is_guidance', 'moderation_flag', 'is_moderated',
            'likes_count', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'author', 'author_name', 'author_role',
            'likes_count', 'created_at', 'updated_at'
        ]

    def get_body(self, obj):
        return obj.content

    def get_replies(self, obj):
        if obj.parent_id:
            return []
        qs = obj.replies.filter(is_moderated=True).select_related('author').order_by('created_at')
        return [
            {
                'id': str(reply.id),
                'author_name': reply.author.get_full_name(),
                'author_role': reply.author_role,
                'body': reply.content,
                'created_at': reply.created_at.isoformat(),
                'is_guidance': reply.is_guidance,
            }
            for reply in qs
        ]

    def validate(self, attrs):
        content = attrs.get('content') or self.initial_data.get('body')
        if not content:
            raise serializers.ValidationError({'body': 'Reply text is required.'})
        if len(content.strip()) < 3:
            raise serializers.ValidationError({'body': 'Reply must be at least 3 characters.'})
        attrs['content'] = content
        _validate_safe_language(content, field_name='reply')

        parent = attrs.get('parent')
        if parent and parent.parent_id:
            raise serializers.ValidationError({'parent': 'Only one level of nested replies is allowed.'})
        return attrs


class GameSessionSerializer(serializers.ModelSerializer):
    """Serializer for GameSession model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    child = serializers.PrimaryKeyRelatedField(queryset=Child.objects.all(), required=False)

    class Meta:
        model = None  # set dynamically to avoid circular import issues
        fields = ['id', 'child', 'child_name', 'game_key', 'score', 'duration_seconds', 'metadata', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class RewardSerializer(serializers.ModelSerializer):
    """Serializer for Reward model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    child = serializers.PrimaryKeyRelatedField(queryset=Child.objects.all(), required=False)

    class Meta:
        model = None
        fields = ['id', 'child', 'child_name', 'reward_type', 'key', 'metadata', 'claimed_at', 'created_at']
        read_only_fields = ['id', 'created_at']
        # Child is auto-assigned for child users in RewardViewSet.perform_create.
        # Disable auto unique_together validator that otherwise forces child in request payload.
        validators = []

    def validate(self, attrs):
        child = attrs.get('child')
        key = attrs.get('key')
        reward_type = attrs.get('reward_type')
        model_cls = getattr(self.Meta, 'model', None)
        if child and key and reward_type and model_cls:
            if model_cls.objects.filter(child=child, key=key, reward_type=reward_type).exists():
                raise serializers.ValidationError({'non_field_errors': ['Reward already exists for this child.']})
        return attrs


class AIEmotionLogSerializer(serializers.ModelSerializer):
    """Serializer for AIEmotionLog model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    child = serializers.PrimaryKeyRelatedField(queryset=Child.objects.all(), required=False)

    class Meta:
        model = None
        fields = ['id', 'child', 'child_name', 'detected_emotion', 'confidence', 'input_text', 'matches', 'created_at']
        read_only_fields = ['id', 'created_at']


# Assign models here to avoid circular import issues within Django app loading.
from .models import GameSession, Reward, AIEmotionLog  # import after classes defined

# Attach actual model classes to the dynamic Meta.model references
GameSessionSerializer.Meta.model = GameSession
RewardSerializer.Meta.model = Reward
AIEmotionLogSerializer.Meta.model = AIEmotionLog


# ============================================================================
# NEW PRODUCTION DATABASE MODELS - BACKEND SCHEMA PHASE 2
# ============================================================================

class MoodStatusSerializer(serializers.ModelSerializer):
    """
    Serializer for MoodStatus model.
    Tracks daily mood check-in limits, cooldowns, and streaks.
    SINGLE SOURCE OF TRUTH for mood tracking state.
    """
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = MoodStatus
        fields = [
            'id', 'child', 'child_name',
            'today_count', 'last_mood_saved_at',
            'current_streak', 'last_entry_date', 'longest_streak',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class WeeklyMoodSummarySerializer(serializers.ModelSerializer):
    """
    Serializer for WeeklyMoodSummary model.
    Psychology-safe summaries for parent viewing.
    NEVER includes diagnosis, risk scores, or clinical judgments.
    """
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = WeeklyMoodSummary
        fields = [
            'id', 'child', 'child_name',
            'week_start_date', 'week_end_date',
            'total_entries', 'engagement_level',
            'dominant_emotions', 'summary_text',
            'is_shared_with_parent', 'is_shared_with_professional',
            'generated_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'generated_at', 'updated_at',
            'dominant_emotions', 'summary_text'
        ]


class ParentChildAccessSerializer(serializers.ModelSerializer):
    """
    Serializer for ParentChildAccess model.
    Defines parent viewing permissions for each child.
    ETHICS GUARDRAIL: View-only permissions, no edit access.
    """
    parent_name = serializers.CharField(source='parent.first_name', read_only=True)
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = ParentChildAccess
        fields = [
            'id', 'parent', 'parent_name', 'child', 'child_name',
            'can_view_summaries', 'can_view_emoji_patterns',
            'can_view_consistency', 'can_view_child_notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class MoodStreakSerializer(serializers.ModelSerializer):
    """
    Serializer for MoodStreak model.
    Tracks streak history for analytics (without pressure).
    """
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = MoodStreak
        fields = [
            'id', 'child', 'child_name',
            'streak_type', 'streak_count',
            'started_at', 'ended_at', 'is_current',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ChallengeSerializer(serializers.ModelSerializer):
    """
    Serializer for Challenge model.
    Daily/weekly challenges for participation-based engagement.
    RULE: Rewards for participation, NOT emotion type.
    """
    
    class Meta:
        model = Challenge
        fields = [
            'id', 'title', 'description', 'challenge_type',
            'prompt', 'instructions', 'image_url',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ChallengeCompletionSerializer(serializers.ModelSerializer):
    """
    Serializer for ChallengeCompletion model.
    Records when child completes a challenge.
    """
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    challenge_title = serializers.CharField(source='challenge.title', read_only=True)
    
    class Meta:
        model = ChallengeCompletion
        fields = [
            'id', 'child', 'child_name',
            'challenge', 'challenge_title',
            'response', 'response_data',
            'completed_at', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ChildRewardSerializer(serializers.ModelSerializer):
    """
    Serializer for ChildReward model.
    Rewards earned for PARTICIPATION (not emotion types).
    """
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = ChildReward
        fields = [
            'id', 'child', 'child_name',
            'title', 'description', 'category',
            'badge_emoji', 'badge_image_url',
            'required_count',
            'earned_at', 'is_earned', 'is_claimed', 'claimed_at',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ExpertArticleSerializer(serializers.ModelSerializer):
    """
    Serializer for ExpertArticle model.
    Psychology-safe educational articles from professionals and verified parents.
    """
    author_full_name = serializers.CharField(
        source='author.get_full_name',
        read_only=True
    )
    slug = serializers.CharField(required=False, allow_blank=True)
    tags = TagListField(required=False)
    tags_list = serializers.SerializerMethodField()
    tags_csv = serializers.SerializerMethodField()
    is_verified_author = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = ExpertArticle
        fields = [
            'id', 'title', 'slug', 'summary', 'content',
            'author', 'author_name', 'author_full_name', 'author_role',
            'professional_profile', 'is_verified_author', 'verification_badge',
            'tags', 'tags_list', 'tags_csv',
            'status', 'is_published', 'views_count', 'read_count',
            'created_at', 'updated_at', 'published_at'
        ]
        read_only_fields = [
            'id', 'author', 'author_role',
            'created_at', 'updated_at', 'views_count', 'read_count', 'author_name',
            'professional_profile', 'is_verified_author'
        ]
    
    def get_tags_list(self, obj):
        return [tag.name for tag in obj.tags.all()]

    def get_tags_csv(self, obj):
        return ', '.join([tag.name for tag in obj.tags.all()])

    def validate_slug(self, value):
        fallback = self.initial_data.get('title') if hasattr(self, 'initial_data') else ''
        slug = slugify(value or fallback or '')[:255]
        if not slug:
            raise serializers.ValidationError("Slug is required.")
        return slug

    def validate_title(self, value):
        if not value or len(value.strip()) < 5:
            raise serializers.ValidationError("Title must be at least 5 characters.")
        return value.strip()

    def validate_summary(self, value):
        if not value or len(value.strip()) < 20:
            raise serializers.ValidationError("Summary must be at least 20 characters.")
        _validate_safe_language(value, field_name='summary')
        return value.strip()
    
    def validate_content(self, value):
        """Validate article content for safety."""
        if not value or len(value.strip()) < 50:
            raise serializers.ValidationError("Content must be at least 50 characters.")
        _validate_safe_language(value, field_name='content')
        return value

    def create(self, validated_data):
        tag_names = validated_data.pop('tags', [])
        article = super().create(validated_data)
        self._set_article_tags(article, tag_names)
        return article

    def update(self, instance, validated_data):
        tag_names = validated_data.pop('tags', None)
        article = super().update(instance, validated_data)
        if tag_names is not None:
            self._set_article_tags(article, tag_names)
        return article

    @staticmethod
    def _set_article_tags(article, tag_names):
        cleaned = []
        for raw_name in tag_names or []:
            name = raw_name.strip().lower()
            if name and name not in cleaned:
                cleaned.append(name[:60])

        tags = []
        for name in cleaned:
            tag, _ = ArticleTag.objects.get_or_create(name=name, defaults={'slug': slugify(name)[:70]})
            tags.append(tag)

        article.tags.set(tags)
        article.legacy_tags = ', '.join(cleaned)
        article.save(update_fields=['legacy_tags'])


class ArticleCommentSerializer(serializers.ModelSerializer):
    """
    Serializer for ArticleComment model.
    Safe, moderated comments on expert articles.
    """
    user_display_name = serializers.CharField(read_only=True)
    user_role = serializers.CharField(read_only=True)
    approval_status = serializers.CharField(read_only=True)
    article = serializers.PrimaryKeyRelatedField(read_only=True)
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    
    class Meta:
        model = ArticleComment
        fields = [
            'id', 'article', 'user', 'content',
            'user_role', 'user_display_name',
            'approval_status', 'is_approved', 'created_at', 'approved_at'
        ]
        read_only_fields = [
            'id', 'article', 'user',
            'user_role', 'user_display_name',
            'approval_status', 'is_approved', 'created_at', 'approved_at'
        ]
    
    def validate_content(self, value):
        """Validate comment content for safety."""
        if not value or len(value.strip()) < 5:
            raise serializers.ValidationError("Comment must be at least 5 characters.")
        _validate_safe_language(value, field_name='comment')
        return value


class ArticleBookmarkSerializer(serializers.ModelSerializer):
    """
    Serializer for ArticleBookmark model.
    Parent bookmarks for saving articles.
    """
    article_title = serializers.CharField(source='article.title', read_only=True)
    article_slug = serializers.CharField(source='article.slug', read_only=True)
    article_summary = serializers.CharField(source='article.summary', read_only=True)
    article = ExpertArticleSerializer(read_only=True)
    article_id = serializers.PrimaryKeyRelatedField(
        source='article',
        queryset=ExpertArticle.objects.all(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = ArticleBookmark
        fields = [
            'id', 'article', 'article_id',
            'article_title', 'article_slug', 'article_summary',
            'created_at'
        ]
        read_only_fields = ['id', 'article_title', 'article_slug', 'article_summary', 'created_at']


class ProfessionalProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for ProfessionalProfile model.
    Professional verification for article publishing.
    """
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_email = serializers.CharField(source='user.email', read_only=True)
    is_approved = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = ProfessionalProfile
        fields = [
            'id', 'user_name', 'user_email',
            'qualification', 'license_number', 'license_document',
            'organization', 'years_of_experience', 'specialization', 'specialization_tags', 'bio',
            'verification_status', 'is_approved', 'rejection_reason',
            'submitted_at', 'verified_at', 'is_active'
        ]
        read_only_fields = ['id', 'user_name', 'user_email', 'submitted_at', 'verified_at']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        # Children can browse professionals but should not see sensitive licensing identifiers.
        if user and getattr(user, 'role', None) == User.Role.CHILD:
            data.pop('user_email', None)
            data.pop('license_number', None)
            data.pop('license_document', None)
        return data


class ParentProfessionalConnectionSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source='parent.get_full_name', read_only=True)
    child_name = serializers.CharField(source='child.user.get_full_name', read_only=True)
    professional_name = serializers.CharField(source='professional.user.get_full_name', read_only=True)

    class Meta:
        model = ParentProfessionalConnection
        fields = [
            'id', 'parent', 'parent_name', 'child', 'child_name',
            'professional', 'professional_name', 'status',
            'created_at', 'accepted_at'
        ]
        read_only_fields = ['id', 'created_at', 'accepted_at']


class UserProfileSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            'id', 'user', 'user_email', 'profile_picture', 'bio',
            'location', 'phone', 'emergency_contact',
            'notification_preferences', 'updated_at'
        ]
        read_only_fields = ['id', 'user_email', 'updated_at']




