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
    CustomTokenObtainPairView, MeView, ProfileImageUploadView, RegisterView, VerifyEmailView,
    ProfileUpdateView, SendOTPView, VerifyOTPView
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
    
    # Router endpoints (all require authentication)
    path('', include(router.urls)),
]

