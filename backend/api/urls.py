"""
URL configuration for API endpoints.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    UserViewSet, ChildViewSet, EmotionEntryViewSet, AssessmentViewSet,
    AlertViewSet, RecommendationViewSet, DashboardViewSet,
    ProfessionalProfileViewSet, ExpertArticleViewSet, ConsultationViewSet,
    ForumPostViewSet, ForumCommentViewSet, GameSessionViewSet, RewardViewSet, AIEmotionLogViewSet,
    ArticleCommentViewSet, ArticleCommentNestedViewSet, ArticleBookmarkViewSet, ProfessionalVerificationViewSet,
    CustomTokenObtainPairView, MeView, ProfileImageUploadView, RegisterView, VerifyEmailView,
    ProfileUpdateView, SendOTPView, VerifyOTPView, ProfessionalApplyView,
    ProfessionalConnectView, ProfessionalMyChildrenView, ParentDashboardView,
    ParentWeeklyReportView, ParentMonthlyReportView, UserProfileViewSet
)


router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'children', ChildViewSet, basename='child')
router.register(r'emotion-entries', EmotionEntryViewSet, basename='emotion-entry')
router.register(r'assessments', AssessmentViewSet, basename='assessment')
router.register(r'alerts', AlertViewSet, basename='alert')
router.register(r'recommendations', RecommendationViewSet, basename='recommendation')
router.register(r'dashboard', DashboardViewSet, basename='dashboard')
router.register(r'professionals', ProfessionalProfileViewSet, basename='professional')
router.register(r'articles', ExpertArticleViewSet, basename='article')
router.register(r'articles/comments', ArticleCommentViewSet, basename='article-comment')
router.register(r'bookmarks', ArticleBookmarkViewSet, basename='bookmark')
router.register(r'verification', ProfessionalVerificationViewSet, basename='verification')
router.register(r'user-profiles', UserProfileViewSet, basename='user-profile')
router.register(r'consultations', ConsultationViewSet, basename='consultation')
router.register(r'forum/posts', ForumPostViewSet, basename='forum-post')
router.register(r'forum/comments', ForumCommentViewSet, basename='forum-comment')
router.register(r'game-sessions', GameSessionViewSet, basename='game-session')
router.register(r'rewards', RewardViewSet, basename='reward')
router.register(r'ai-logs', AIEmotionLogViewSet, basename='ai-emotion-log')

urlpatterns = [
    # JWT Authentication endpoints
    path('token/', CustomTokenObtainPairView.as_view(), name='token'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Protected user endpoint
    path('me/', MeView.as_view(), name='me'),
    path('profile/upload/', ProfileImageUploadView.as_view(), name='profile-upload'),
    path('profile/update/', ProfileUpdateView.as_view(), name='profile-update'),
    path('verify-email/<str:token>/', VerifyEmailView.as_view(), name='verify-email'),
    path('register/', RegisterView.as_view(), name='register'),
    path('send-otp/', SendOTPView.as_view(), name='send-otp'),
    path('verify-otp/', VerifyOTPView.as_view(), name='verify-otp'),
    path('professional/apply/', ProfessionalApplyView.as_view(), name='professional-apply'),
    path('professional/connect/', ProfessionalConnectView.as_view(), name='professional-connect'),
    path('professional/my-children/', ProfessionalMyChildrenView.as_view(), name='professional-my-children'),
    path('parent/dashboard/', ParentDashboardView.as_view(), name='parent-dashboard'),
    path('parent/weekly-report/', ParentWeeklyReportView.as_view(), name='parent-weekly-report'),
    path('parent/monthly-report/', ParentMonthlyReportView.as_view(), name='parent-monthly-report'),

    # Nested article comments routes (non-breaking additions)
    path(
        'articles/<str:article_id>/comments/',
        ArticleCommentNestedViewSet.as_view({'get': 'list', 'post': 'create'}),
        name='article-comments'
    ),
    path(
        'articles/<str:article_id>/comments/<uuid:pk>/',
        ArticleCommentNestedViewSet.as_view({'get': 'retrieve', 'delete': 'destroy'}),
        name='article-comment-detail'
    ),
    
    # Router endpoints (all require authentication)
    path('', include(router.urls)),
]
