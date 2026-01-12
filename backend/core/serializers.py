"""
Serializers for core models.
"""
from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import (
    User, Child, ProfessionalProfile, EmotionEntry, Assessment,
    Alert, Recommendation, ExpertArticle, Consultation,
    ForumPost, ForumComment
)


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


class ProfessionalProfileSerializer(serializers.ModelSerializer):
    """Serializer for ProfessionalProfile model."""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = ProfessionalProfile
        fields = ['id', 'user', 'credential_type', 'license_number', 
                  'license_state', 'years_of_experience', 'specialization',
                  'bio', 'website', 'consultation_fee', 'is_verified',
                  'languages_spoken', 'availability', 'created_at', 'updated_at']
        read_only_fields = ['id', 'is_verified', 'verified_at', 'created_at', 'updated_at']


class EmotionEntrySerializer(serializers.ModelSerializer):
    """Serializer for EmotionEntry model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)
    
    class Meta:
        model = EmotionEntry
        fields = ['id', 'child', 'child_name', 'emotion', 'intensity', 
                  'time_of_day', 'notes', 'context', 'created_at', 'updated_at']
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


class ExpertArticleSerializer(serializers.ModelSerializer):
    """Serializer for ExpertArticle model."""
    author_name = serializers.CharField(source='author.first_name', read_only=True)
    
    class Meta:
        model = ExpertArticle
        fields = ['id', 'author', 'author_name', 'title', 'content', 'summary',
                  'tags', 'is_published', 'views_count', 'created_at',
                  'updated_at', 'published_at']
        read_only_fields = ['id', 'views_count', 'created_at', 'updated_at']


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
    author_name = serializers.CharField(source='author.first_name', read_only=True)
    comments_count = serializers.IntegerField(source='comments.count', read_only=True)
    
    class Meta:
        model = ForumPost
        fields = ['id', 'author', 'author_name', 'title', 'content', 'post_type',
                  'is_moderated', 'is_pinned', 'views_count', 'likes_count',
                  'comments_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'views_count', 'likes_count', 'created_at', 'updated_at']


class ForumCommentSerializer(serializers.ModelSerializer):
    """Serializer for ForumComment model."""
    author_name = serializers.CharField(source='author.first_name', read_only=True)
    
    class Meta:
        model = ForumComment
        fields = ['id', 'post', 'author', 'author_name', 'content',
                  'is_moderated', 'likes_count', 'created_at', 'updated_at']
        read_only_fields = ['id', 'likes_count', 'created_at', 'updated_at']


class GameSessionSerializer(serializers.ModelSerializer):
    """Serializer for GameSession model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)

    class Meta:
        model = None  # set dynamically to avoid circular import issues
        fields = ['id', 'child', 'child_name', 'game_key', 'score', 'duration_seconds', 'metadata', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class RewardSerializer(serializers.ModelSerializer):
    """Serializer for Reward model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)

    class Meta:
        model = None
        fields = ['id', 'child', 'child_name', 'reward_type', 'key', 'metadata', 'claimed_at', 'created_at']
        read_only_fields = ['id', 'created_at']


class AIEmotionLogSerializer(serializers.ModelSerializer):
    """Serializer for AIEmotionLog model."""
    child_name = serializers.CharField(source='child.user.first_name', read_only=True)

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




