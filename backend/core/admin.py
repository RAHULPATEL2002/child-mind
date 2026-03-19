"""
Admin configuration for core models.
"""
from django.contrib import admin
from django.utils import timezone

from .models import (
    User,
    Child,
    ProfessionalProfile,
    ParentProfessionalConnection,
    UserProfile,
    ExpertArticle,
    ArticleTag,
    ArticleComment,
    ArticleBookmark,
    ForumPost,
    ForumComment,
    ActivityLog,
)


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("email", "first_name", "last_name", "role", "is_active", "is_staff", "is_verified")
    list_filter = ("role", "is_active", "is_staff", "is_verified")
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)


@admin.register(Child)
class ChildAdmin(admin.ModelAdmin):
    list_display = ("user", "parent", "parental_consent", "consent_date", "created_at")
    list_filter = ("parental_consent", "gender")
    search_fields = ("user__email", "user__first_name", "user__last_name", "school_name")
    autocomplete_fields = ("user", "parent")


@admin.register(ArticleTag)
class ArticleTagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name", "slug")
    ordering = ("name",)


@admin.register(ExpertArticle)
class ExpertArticleAdmin(admin.ModelAdmin):
    list_display = ("title", "author_name", "author_role", "status", "is_verified_author", "read_count", "created_at")
    list_filter = ("status", "author_role", "is_verified_author")
    search_fields = ("title", "summary", "content", "legacy_tags", "author_name")
    ordering = ("-created_at",)
    autocomplete_fields = ("author", "professional_profile")
    filter_horizontal = ("tags",)

    actions = ("publish_articles", "archive_articles")

    @admin.action(description="Publish selected articles")
    def publish_articles(self, request, queryset):
        for article in queryset:
            article.status = ExpertArticle.Status.PUBLISHED
            article.save()

    @admin.action(description="Archive selected articles")
    def archive_articles(self, request, queryset):
        for article in queryset:
            article.status = ExpertArticle.Status.ARCHIVED
            article.save()


@admin.register(ArticleComment)
class ArticleCommentAdmin(admin.ModelAdmin):
    list_display = ("article", "user_display_name", "user_role", "approval_status", "created_at")
    list_filter = ("approval_status", "user_role")
    search_fields = ("content", "user_display_name", "article__title")
    ordering = ("-created_at",)
    autocomplete_fields = ("article", "user")

    actions = ("approve_comments", "reject_comments")

    @admin.action(description="Approve selected comments")
    def approve_comments(self, request, queryset):
        for comment in queryset:
            comment.approval_status = ArticleComment.ApprovalStatus.APPROVED
            comment.approved_at = timezone.now()
            comment.save()

    @admin.action(description="Reject selected comments")
    def reject_comments(self, request, queryset):
        for comment in queryset:
            comment.approval_status = ArticleComment.ApprovalStatus.REJECTED
            comment.approved_at = None
            comment.save()


@admin.register(ArticleBookmark)
class ArticleBookmarkAdmin(admin.ModelAdmin):
    list_display = ("user", "article", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__email", "article__title")
    ordering = ("-created_at",)
    autocomplete_fields = ("user", "article")


@admin.register(ProfessionalProfile)
class ProfessionalProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "verification_status", "is_active", "submitted_at", "verified_at")
    list_filter = ("verification_status", "is_active")
    search_fields = ("user__email", "qualification", "organization", "license_number")
    ordering = ("-submitted_at",)
    autocomplete_fields = ("user",)

    actions = ("approve_profiles", "reject_profiles")

    @admin.action(description="Approve selected professionals")
    def approve_profiles(self, request, queryset):
        for profile in queryset:
            profile.verification_status = ProfessionalProfile.VerificationStatus.APPROVED
            profile.rejection_reason = ""
            profile.verified_at = timezone.now()
            profile.save()

    @admin.action(description="Reject selected professionals")
    def reject_profiles(self, request, queryset):
        for profile in queryset:
            profile.verification_status = ProfessionalProfile.VerificationStatus.REJECTED
            if not profile.rejection_reason:
                profile.rejection_reason = "Please update and resubmit credentials."
            profile.verified_at = None
            profile.save()


@admin.register(ParentProfessionalConnection)
class ParentProfessionalConnectionAdmin(admin.ModelAdmin):
    list_display = ("parent", "child", "professional", "status", "created_at", "accepted_at")
    list_filter = ("status", "created_at")
    search_fields = ("parent__email", "child__user__email", "professional__user__email")
    autocomplete_fields = ("parent", "child", "professional")


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "location", "phone", "updated_at")
    search_fields = ("user__email", "location", "phone")
    autocomplete_fields = ("user",)


@admin.register(ForumPost)
class ForumPostAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "author_role", "category", "status", "is_moderated", "moderation_flag", "created_at")
    list_filter = ("category", "status", "is_moderated", "moderation_flag", "author_role")
    search_fields = ("title", "content", "author__email")
    ordering = ("-created_at",)
    autocomplete_fields = ("author",)


@admin.register(ForumComment)
class ForumCommentAdmin(admin.ModelAdmin):
    list_display = ("post", "author", "author_role", "parent", "is_moderated", "moderation_flag", "created_at")
    list_filter = ("is_moderated", "moderation_flag", "author_role")
    search_fields = ("content", "post__title", "author__email")
    ordering = ("-created_at",)
    autocomplete_fields = ("post", "author", "parent")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ("user", "action_type", "resource_type", "resource_id", "created_at")
    list_filter = ("action_type", "resource_type")
    search_fields = ("user__email", "description", "resource_type")
    ordering = ("-created_at",)
    readonly_fields = ("user", "action_type", "resource_type", "resource_id", "description", "ip_address", "user_agent", "created_at")
