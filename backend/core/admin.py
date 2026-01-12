"""
Admin configuration for core models.
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, Child, ProfessionalProfile, EmotionEntry, Assessment,
    Alert, Recommendation, ExpertArticle, Consultation,
    ForumPost, ForumComment, ActivityLog
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Custom admin for User model."""
    list_display = ['email', 'get_full_name', 'role', 'is_active', 'is_staff', 'date_joined']
    list_filter = ['role', 'is_active', 'is_staff', 'date_joined', 'consent_given']
    search_fields = ['email', 'first_name', 'last_name', 'phone']
    ordering = ['-date_joined']
    list_per_page = 25
    date_hierarchy = 'date_joined'
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Additional Info', {'fields': ('role', 'phone', 'profile_picture', 'language_preference', 'timezone')}),
        ('Privacy & Consent', {'fields': ('consent_given', 'consent_date', 'data_sharing_preferences')}),
    )
    
    def get_full_name(self, obj):
        """Display user's full name."""
        return f"{obj.first_name} {obj.last_name}"
    get_full_name.short_description = 'Full Name'
    get_full_name.admin_order_field = 'first_name'


@admin.register(Child)
class ChildAdmin(admin.ModelAdmin):
    """Admin for Child model."""
    list_display = ['get_child_name', 'parent', 'date_of_birth', 'grade_level', 'parental_consent', 'created_at']
    list_filter = ['parental_consent', 'gender', 'grade_level', 'created_at']
    search_fields = ['user__first_name', 'user__last_name', 'user__email', 'parent__email', 'school_name']
    readonly_fields = ['created_at', 'updated_at']
    list_per_page = 25
    date_hierarchy = 'created_at'
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.user.first_name} {obj.user.last_name}"
    get_child_name.short_description = 'Child Name'
    get_child_name.admin_order_field = 'user__first_name'


@admin.register(ProfessionalProfile)
class ProfessionalProfileAdmin(admin.ModelAdmin):
    """Admin for ProfessionalProfile model."""
    list_display = ['user', 'credential_type', 'is_verified', 'years_of_experience']
    list_filter = ['credential_type', 'is_verified']
    search_fields = ['user__first_name', 'user__last_name', 'license_number']


@admin.register(EmotionEntry)
class EmotionEntryAdmin(admin.ModelAdmin):
    """Admin for EmotionEntry model."""
    list_display = ['get_child_name', 'emotion', 'intensity', 'time_of_day', 'context', 'created_at']
    list_filter = ['emotion', 'time_of_day', 'created_at', 'intensity']
    search_fields = ['child__user__first_name', 'child__user__last_name', 'notes', 'context']
    readonly_fields = ['created_at', 'updated_at']
    list_per_page = 50
    date_hierarchy = 'created_at'
    list_select_related = ['child', 'child__user']
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.child.user.first_name} {obj.child.user.last_name}"
    get_child_name.short_description = 'Child'
    get_child_name.admin_order_field = 'child__user__first_name'


@admin.register(Assessment)
class AssessmentAdmin(admin.ModelAdmin):
    """Admin for Assessment model."""
    list_display = ['get_child_name', 'assessment_type', 'title', 'completed', 'score', 'created_at']
    list_filter = ['assessment_type', 'completed', 'created_at']
    search_fields = ['child__user__first_name', 'child__user__last_name', 'title']
    readonly_fields = ['created_at']
    list_per_page = 25
    date_hierarchy = 'created_at'
    list_select_related = ['child', 'child__user']
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.child.user.first_name} {obj.child.user.last_name}"
    get_child_name.short_description = 'Child'
    get_child_name.admin_order_field = 'child__user__first_name'


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    """Admin for Alert model."""
    list_display = ['get_child_name', 'alert_type', 'severity', 'title', 'is_read', 'created_at']
    list_filter = ['alert_type', 'severity', 'is_read', 'created_at']
    search_fields = ['child__user__first_name', 'child__user__last_name', 'title', 'message']
    readonly_fields = ['created_at']
    list_per_page = 25
    date_hierarchy = 'created_at'
    list_select_related = ['child', 'child__user']
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.child.user.first_name} {obj.child.user.last_name}"
    get_child_name.short_description = 'Child'
    get_child_name.admin_order_field = 'child__user__first_name'


@admin.register(Recommendation)
class RecommendationAdmin(admin.ModelAdmin):
    """Admin for Recommendation model."""
    list_display = ['get_child_name', 'title', 'category', 'evidence_based', 'is_applied', 'created_at']
    list_filter = ['category', 'evidence_based', 'is_applied', 'created_at']
    search_fields = ['child__user__first_name', 'child__user__last_name', 'title', 'description']
    readonly_fields = ['created_at']
    list_per_page = 25
    date_hierarchy = 'created_at'
    list_select_related = ['child', 'child__user']
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.child.user.first_name} {obj.child.user.last_name}"
    get_child_name.short_description = 'Child'
    get_child_name.admin_order_field = 'child__user__first_name'


@admin.register(ExpertArticle)
class ExpertArticleAdmin(admin.ModelAdmin):
    """Admin for ExpertArticle model."""
    list_display = ['title', 'author', 'is_published', 'views_count', 'created_at']
    list_filter = ['is_published', 'created_at']
    search_fields = ['title', 'content', 'author__first_name']


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    """Admin for Consultation model."""
    list_display = ['get_child_name', 'get_professional_name', 'scheduled_at', 'status', 'duration_minutes', 'created_at']
    list_filter = ['status', 'scheduled_at', 'created_at']
    search_fields = ['child__user__first_name', 'child__user__last_name', 'professional__first_name', 'professional__last_name']
    readonly_fields = ['created_at', 'updated_at']
    list_per_page = 25
    date_hierarchy = 'scheduled_at'
    list_select_related = ['child', 'child__user', 'professional']
    
    def get_child_name(self, obj):
        """Display child's full name."""
        return f"{obj.child.user.first_name} {obj.child.user.last_name}"
    get_child_name.short_description = 'Child'
    get_child_name.admin_order_field = 'child__user__first_name'
    
    def get_professional_name(self, obj):
        """Display professional's full name."""
        return f"{obj.professional.first_name} {obj.professional.last_name}"
    get_professional_name.short_description = 'Professional'
    get_professional_name.admin_order_field = 'professional__first_name'


@admin.register(ForumPost)
class ForumPostAdmin(admin.ModelAdmin):
    """Admin for ForumPost model."""
    list_display = ['title', 'author', 'post_type', 'is_moderated', 'is_pinned', 'created_at']
    list_filter = ['post_type', 'is_moderated', 'is_pinned', 'created_at']
    search_fields = ['title', 'content', 'author__first_name']


@admin.register(ForumComment)
class ForumCommentAdmin(admin.ModelAdmin):
    """Admin for ForumComment model."""
    list_display = ['post', 'author', 'is_moderated', 'created_at']
    list_filter = ['is_moderated', 'created_at']
    search_fields = ['content', 'author__first_name']


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    """Admin for ActivityLog model."""
    list_display = ['user', 'action_type', 'resource_type', 'created_at']
    list_filter = ['action_type', 'resource_type', 'created_at']
    search_fields = ['user__email', 'description']
    readonly_fields = ['created_at']

