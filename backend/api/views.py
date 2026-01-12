"""
API views for ChildMind application.
"""
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db import transaction
import logging
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_decode
from django.utils import timezone
from datetime import timedelta, datetime
from django.db.models import Q, Count, Avg
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
import random
from django.core.mail import send_mail
from django.conf import settings

from core.models import (
    User, Child, ProfessionalProfile, EmotionEntry, Assessment,
    Alert, Recommendation, ExpertArticle, Consultation,
    ForumPost, ForumComment, ActivityLog, GameSession, Reward, AIEmotionLog
)
from core.serializers import (
    UserSerializer, UserRegistrationSerializer, ChildSerializer,
    ProfessionalProfileSerializer, EmotionEntrySerializer, AssessmentSerializer,
    AlertSerializer, RecommendationSerializer, ExpertArticleSerializer,
    ConsultationSerializer, ForumPostSerializer, ForumCommentSerializer, GameSessionSerializer, RewardSerializer, AIEmotionLogSerializer
)
from api.permissions import IsChildOwner, IsParentOrChild, IsProfessional, IsEducator
from ai_engine.analyzer import PatternDetector

from rest_framework.exceptions import PermissionDenied




class MeView(generics.RetrieveUpdateAPIView):
    """
    Protected endpoint to get or update current logged-in user details.
    PATCH/PUT allowed. Requires JWT authentication.
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        """Return the current authenticated user."""
        return self.request.user

    def put(self, request, *args, **kwargs):
        """Allow full updates to the current user. Accepts profile and preferences fields."""
        user = request.user
        data = request.data.copy()

        # Map incoming fields: accept dob or date_of_birth
        if 'date_of_birth' in data and 'dob' not in data:
            data['dob'] = data.pop('date_of_birth')

        # Apply serializer updates for known user fields
        serializer = self.get_serializer(user, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        # Persist some preferences into JSONField if present (backwards compatibility)
        prefs = user.data_sharing_preferences or {}
        changed = False
        for p in ['email_notifications', 'occupation', 'relationship_to_child', 'child_count', 'dark_mode', 'favorite_color', 'favorite_game', 'avatar']:
            if p in request.data:
                prefs[p] = request.data.get(p)
                changed = True

        if changed:
            user.data_sharing_preferences = prefs
            user.save()

        return Response({'success': True, 'user': serializer.data})

    def patch(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)


class VerifyEmailView(APIView):
    """Verifies an email based on either a signed token or a base64 uid token."""
    permission_classes = [AllowAny]

    def get(self, request, token, *args, **kwargs):
        from django.core import signing
        from django.utils.http import urlsafe_base64_decode
        from django.utils.encoding import force_str

        # Try signed token first (older implementation)
        try:
            data = signing.loads(token, salt='email-verification', max_age=60*60*24*7)  # 7 days
            user_id = data.get('user_id')
            user = User.objects.filter(id=user_id).first()
            if not user:
                return Response({'success': False, 'message': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)
            user.is_verified = True
            user.save()
            return Response({'success': True, 'message': 'Email verified successfully'})
        except signing.BadSignature:
            # Not a signed token, fallthrough to try uid decode
            pass
        except Exception:
            # Any unexpected error during signing.loads: fallthrough
            pass

        # Try base64-encoded uid token (common frontend flow)
        try:
            uid = urlsafe_base64_decode(token).decode()
            user = User.objects.filter(id=uid).first()
            if not user:
                return Response({'success': False, 'message': 'Invalid token'}, status=status.HTTP_400_BAD_REQUEST)
            user.is_verified = True
            user.save()
            return Response({'success': True, 'message': 'Email verified successfully'})
        except Exception:
            return Response({'success': False, 'message': 'Invalid or expired token'}, status=status.HTTP_400_BAD_REQUEST)


class ProfileImageUploadView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        user = request.user
        try:
            serializer = UserSerializer(user, data=request.data.copy(), partial=True, context={'request': request})
            serializer.is_valid(raise_exception=True)
            with transaction.atomic():
                serializer.save()
            return Response({"success": True, "user": serializer.data})
        except Exception as exc:
            logging.getLogger(__name__).exception('Profile image upload failed')
            # Return a concise error to client without leaking internals
            return Response({'success': False, 'errors': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class ProfileUpdateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def put(self, request, *args, **kwargs):
        user = request.user
        data = request.data.copy()

        # Accept date_of_birth or dob for compatibility
        if 'date_of_birth' in data and 'dob' not in data:
            data['dob'] = data.pop('date_of_birth')

        try:
            serializer = UserSerializer(user, data=data, partial=True, context={'request': request})
            serializer.is_valid(raise_exception=True)
            with transaction.atomic():
                serializer.save()
            return Response({'success': True, 'user': serializer.data})
        except Exception as exc:
            logging.getLogger(__name__).exception('Profile update failed')
            return Response({'success': False, 'errors': serializer.errors if 'serializer' in locals() else str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class SendOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        import random
        from django.core.mail import send_mail
        from django.conf import settings

        # Prefer logged-in user's email when available, otherwise accept email from payload
        email = None
        if getattr(request, 'user', None) and request.user.is_authenticated and request.user.email:
            email = request.user.email
        else:
            email = request.data.get('email')

        if not email:
            return Response({'error': 'Email required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        otp = str(random.randint(100000, 999999))
        user.otp = otp
        user.otp_created_at = timezone.now()
        user.save()

        try:
            # Ensure we always send to the user's email address
            send_mail(
                subject="ChildMind Email Verification",
                message=f"Your verification code is: {otp}\n\nThis code expires in 10 minutes.",
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as e:
            # Log and return error so caller can react to email delivery issues
            return Response({'error': 'Failed to send OTP email', 'details': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({'message': 'OTP sent'})


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        from datetime import timedelta

        email = request.data.get('email')
        otp = request.data.get('otp')

        if not email or not otp:
            return Response({'error': 'Email and OTP required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        # Check OTP expiration (10 minutes)
        if user.otp_created_at:
            elapsed = timezone.now() - user.otp_created_at
            if elapsed > timedelta(minutes=10):
                return Response({'error': 'OTP expired'}, status=status.HTTP_400_BAD_REQUEST)

        if user.otp and str(user.otp) == str(otp):
            user.is_verified = True
            user.otp = None
            user.otp_created_at = None
            user.save()
            return Response({'message': 'Verified'})

        return Response({'error': 'Invalid OTP'}, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(APIView):
    """Register new user and send OTP."""
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        import random
        from django.core.mail import send_mail
        from django.conf import settings

        serializer = UserRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        user.is_verified = False
        user.save()

        otp = str(random.randint(100000, 999999))
        user.otp = otp
        user.otp_created_at = timezone.now()
        user.save()

        try:
            send_mail(
                subject="ChildMind Email Verification",
                message=f"Your verification code is: {otp}\n\nThis code expires in 10 minutes.",
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as e:
            return Response({'error': 'Failed to send OTP email', 'details': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"message": "OTP sent to email"}, status=status.HTTP_201_CREATED)


class UserViewSet(viewsets.ModelViewSet):
    """ViewSet for User model."""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['email', 'first_name', 'last_name']
    ordering_fields = ['date_joined', 'last_name']
    
    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return User.objects.all()
        return User.objects.filter(id=user.id)
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """Get current user profile."""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
    
    @action(detail=False, methods=['post'], permission_classes=[AllowAny], renderer_classes=[JSONRenderer])
    def register(self, request):
        """User registration that returns JSON only and sends verification email."""
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            ActivityLog.objects.create(
                user=user,
                action_type=ActivityLog.ActionType.CREATE,
                resource_type='User',
                resource_id=user.id,
                description=f'User registered: {user.email}',
                ip_address=self.get_client_ip(request)
            )

            # send verification email (frontend directed uid token)
            try:
                from django.core.mail import send_mail
                from django.conf import settings
                from django.utils.http import urlsafe_base64_encode
                from django.utils.encoding import force_bytes

                uid = urlsafe_base64_encode(force_bytes(user.pk))
                verify_link = f"http://127.0.0.1:3000/verify-email/{uid}"

                send_mail(
                    "Verify your ChildMind account",
                    f"Click to verify your account: {verify_link}",
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                    fail_silently=False
                )
            except Exception:
                # don't block registration on email failures but surface during development
                pass

            return Response({
                'success': True,
                'user': UserSerializer(user, context={'request': request}).data
            }, status=status.HTTP_201_CREATED)
        return Response({
            'success': False,
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class ChildViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Child model with full CRUD operations.
    
    List: GET /api/children/
    Create: POST /api/children/
    Retrieve: GET /api/children/{id}/
    Update: PUT /api/children/{id}/
    Partial Update: PATCH /api/children/{id}/
    Delete: DELETE /api/children/{id}/
    """
    queryset = Child.objects.all()
    serializer_class = ChildSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['parent', 'gender', 'grade_level', 'parental_consent']
    search_fields = ['user__first_name', 'user__last_name', 'user__email', 'school_name', 'grade_level']
    ordering_fields = ['created_at', 'updated_at', 'date_of_birth']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter queryset based on user role."""
        user = self.request.user
        if user.role == User.Role.PARENT:
            return Child.objects.filter(parent=user).select_related('user', 'parent')
        elif user.role == User.Role.CHILD:
            return Child.objects.filter(user=user).select_related('user', 'parent')
        elif user.is_staff:
            return Child.objects.all().select_related('user', 'parent')
        return Child.objects.none()
    
    def perform_create(self, serializer):
        """Automatically set parent for new children."""
        if self.request.user.role == User.Role.PARENT:
            serializer.save(parent=self.request.user)
        else:
            serializer.save()


class EmotionEntryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for EmotionEntry model with full CRUD operations.
    
    List: GET /api/emotion-entries/
    Create: POST /api/emotion-entries/
    Retrieve: GET /api/emotion-entries/{id}/
    Update: PUT /api/emotion-entries/{id}/
    Partial Update: PATCH /api/emotion-entries/{id}/
    Delete: DELETE /api/emotion-entries/{id}/
    """
    queryset = EmotionEntry.objects.all()
    serializer_class = EmotionEntrySerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['emotion', 'time_of_day', 'child', 'intensity']
    search_fields = ['notes', 'context', 'child__user__first_name', 'child__user__last_name']
    ordering_fields = ['created_at', 'updated_at', 'intensity', 'emotion']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter queryset based on user role."""
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                return EmotionEntry.objects.filter(child=child).select_related('child', 'child__user')
        elif user.role == User.Role.PARENT:
            return EmotionEntry.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return EmotionEntry.objects.all().select_related('child', 'child__user')
        return EmotionEntry.objects.none()
    
    @action(detail=False, methods=['get'])
    def trends(self, request):
        """Get emotion trends for a child."""
        child_id = request.query_params.get('child_id')
        days = int(request.query_params.get('days', 30))
        
        try:
            child = Child.objects.get(id=child_id)
            if not self.has_permission(request, child):
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            
            analyzer = PatternDetector()
            analysis = analyzer.analyze_child(child)
            return Response(analysis['trends'])
        except Child.DoesNotExist:
            return Response({'error': 'Child not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['get'])
    def weekly_summary(self, request):
        """Get weekly emotion summary."""
        child_id = request.query_params.get('child_id')
        try:
            child = Child.objects.get(id=child_id)
            if not self.has_permission(request, child):
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            
            end_date = timezone.now()
            start_date = end_date - timedelta(days=7)
            
            entries = EmotionEntry.objects.filter(
                child=child,
                created_at__gte=start_date,
                created_at__lte=end_date
            )
            
            emotion_counts = entries.values('emotion').annotate(count=Count('emotion'))
            avg_intensity = entries.aggregate(avg=Avg('intensity'))['avg'] or 0
            
            return Response({
                'period': 'weekly',
                'start_date': start_date.isoformat(),
                'end_date': end_date.isoformat(),
                'total_entries': entries.count(),
                'emotion_distribution': list(emotion_counts),
                'average_intensity': round(avg_intensity, 2)
            })
        except Child.DoesNotExist:
            return Response({'error': 'Child not found'}, status=status.HTTP_404_NOT_FOUND)
    
    def has_permission(self, request, child):
        """Check if user has permission to access child data."""
        user = request.user
        if user.is_staff:
            return True
        if user.role == User.Role.CHILD and child.user == user:
            return True
        if user.role == User.Role.PARENT and child.parent == user:
            return True
        return False


class AssessmentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Assessment model with full CRUD operations.
    
    List: GET /api/assessments/
    Create: POST /api/assessments/
    Retrieve: GET /api/assessments/{id}/
    Update: PUT /api/assessments/{id}/
    Partial Update: PATCH /api/assessments/{id}/
    Delete: DELETE /api/assessments/{id}/
    """
    queryset = Assessment.objects.all()
    serializer_class = AssessmentSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['assessment_type', 'completed', 'child']
    search_fields = ['title', 'child__user__first_name', 'child__user__last_name']
    ordering_fields = ['created_at', 'completed_at', 'score']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter queryset based on user role."""
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                return Assessment.objects.filter(child=child).select_related('child', 'child__user')
        elif user.role == User.Role.PARENT:
            return Assessment.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return Assessment.objects.all().select_related('child', 'child__user')
        return Assessment.objects.none()
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark assessment as completed."""
        assessment = self.get_object()
        assessment.completed = True
        assessment.completed_at = timezone.now()
        assessment.score = request.data.get('score')
        assessment.responses = request.data.get('responses', {})
        assessment.duration_seconds = request.data.get('duration_seconds')
        assessment.save()
        return Response(AssessmentSerializer(assessment).data)


class AlertViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Alert model with full CRUD operations.
    
    List: GET /api/alerts/
    Create: POST /api/alerts/
    Retrieve: GET /api/alerts/{id}/
    Update: PUT /api/alerts/{id}/
    Partial Update: PATCH /api/alerts/{id}/
    Delete: DELETE /api/alerts/{id}/
    """
    queryset = Alert.objects.all()
    serializer_class = AlertSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['alert_type', 'severity', 'is_read', 'child']
    search_fields = ['title', 'message', 'child__user__first_name', 'child__user__last_name']
    ordering_fields = ['created_at', 'read_at', 'severity']
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Filter queryset based on user role."""
        user = self.request.user
        if user.role == User.Role.PARENT:
            return Alert.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return Alert.objects.all().select_related('child', 'child__user')
        return Alert.objects.none()
    
    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        """Mark alert as read."""
        alert = self.get_object()
        alert.is_read = True
        alert.read_at = timezone.now()
        alert.save()
        return Response(AlertSerializer(alert).data)


class RecommendationViewSet(viewsets.ModelViewSet):
    """ViewSet for Recommendation model."""
    queryset = Recommendation.objects.all()
    serializer_class = RecommendationSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['category', 'is_applied', 'child']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.PARENT:
            return Recommendation.objects.filter(child__parent=user)
        elif user.is_staff:
            return Recommendation.objects.all()
        return Recommendation.objects.none()
    
    @action(detail=True, methods=['post'])
    def apply(self, request, pk=None):
        """Mark recommendation as applied."""
        recommendation = self.get_object()
        recommendation.is_applied = True
        recommendation.applied_at = timezone.now()
        recommendation.save()
        return Response(RecommendationSerializer(recommendation).data)


class DashboardViewSet(viewsets.ViewSet):
    """ViewSet for dashboard data."""
    permission_classes = [IsAuthenticated, IsParentOrChild]
    
    @action(detail=False, methods=['get'])
    def overview(self, request):
        """Get dashboard overview for parent."""
        user = request.user
        
        if user.role == User.Role.PARENT:
            children = Child.objects.filter(parent=user)
            children_data = []
            
            for child in children:
                # Recent emotion entries
                recent_entries = EmotionEntry.objects.filter(
                    child=child,
                    created_at__gte=timezone.now() - timedelta(days=7)
                ).count()
                
                # Unread alerts
                unread_alerts = Alert.objects.filter(
                    child=child,
                    is_read=False
                ).count()
                
                # Recent recommendations
                recent_recommendations = Recommendation.objects.filter(
                    child=child,
                    created_at__gte=timezone.now() - timedelta(days=30)
                ).count()
                
                children_data.append({
                    'child_id': str(child.id),
                    'child_name': f"{child.user.first_name} {child.user.last_name}",
                    'recent_entries': recent_entries,
                    'unread_alerts': unread_alerts,
                    'recent_recommendations': recent_recommendations
                })
            
            return Response({
                'user_role': user.role,
                'children': children_data,
                'total_children': children.count()
            })
        
        elif user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if not child:
                return Response({'error': 'Child profile not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Today's entries
            today_entries = EmotionEntry.objects.filter(
                child=child,
                created_at__date=timezone.now().date()
            ).count()
            
            # Recent assessments
            recent_assessments = Assessment.objects.filter(
                child=child,
                created_at__gte=timezone.now() - timedelta(days=7)
            ).count()
            
            return Response({
                'user_role': user.role,
                'child_name': f"{child.user.first_name} {child.user.last_name}",
                'today_entries': today_entries,
                'recent_assessments': recent_assessments
            })
        
        return Response({'error': 'Invalid role'}, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'])
    def analytics(self, request):
        """Get analytics data."""
        child_id = request.query_params.get('child_id')
        if not child_id:
            return Response({'error': 'child_id required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            child = Child.objects.get(id=child_id)
            user = request.user
            
            # Permission check
            if user.role == User.Role.CHILD and child.user != user:
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            if user.role == User.Role.PARENT and child.parent != user:
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            
            # Run AI analysis
            detector = PatternDetector()
            analysis = detector.analyze_child(child)
            
            # Create alerts and recommendations
            PatternDetector.create_alerts_from_patterns(child, analysis['patterns'])
            PatternDetector.create_recommendations_from_analysis(child, analysis['recommendations'])
            
            return Response(analysis)
        except Child.DoesNotExist:
            return Response({'error': 'Child not found'}, status=status.HTTP_404_NOT_FOUND)


class ProfessionalProfileViewSet(viewsets.ModelViewSet):
    """ViewSet for ProfessionalProfile model."""
    queryset = ProfessionalProfile.objects.filter(is_verified=True)
    serializer_class = ProfessionalProfileSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['credential_type', 'is_verified']
    search_fields = ['specialization', 'user__first_name', 'user__last_name']
    
    def get_queryset(self):
        if self.request.user.role == User.Role.PROFESSIONAL:
            return ProfessionalProfile.objects.filter(user=self.request.user)
        return ProfessionalProfile.objects.filter(is_verified=True)


class ExpertArticleViewSet(viewsets.ModelViewSet):
    """ViewSet for ExpertArticle model."""
    queryset = ExpertArticle.objects.filter(is_published=True)
    serializer_class = ExpertArticleSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['is_published', 'author']
    search_fields = ['title', 'content', 'tags']
    ordering_fields = ['created_at', 'views_count']
    ordering = ['-published_at', '-created_at']
    
    def get_queryset(self):
        if self.request.user.role == User.Role.PROFESSIONAL:
            return ExpertArticle.objects.filter(author=self.request.user)
        return ExpertArticle.objects.filter(is_published=True)
    
    @action(detail=True, methods=['post'])
    def increment_views(self, request, pk=None):
        """Increment article views."""
        article = self.get_object()
        article.views_count += 1
        article.save()
        return Response({'views_count': article.views_count})


class ConsultationViewSet(viewsets.ModelViewSet):
    """ViewSet for Consultation model."""
    queryset = Consultation.objects.all()
    serializer_class = ConsultationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['status', 'child', 'professional']
    ordering_fields = ['scheduled_at']
    ordering = ['-scheduled_at']
    
    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.PARENT:
            return Consultation.objects.filter(child__parent=user)
        elif user.role == User.Role.PROFESSIONAL:
            return Consultation.objects.filter(professional=user)
        elif user.is_staff:
            return Consultation.objects.all()
        return Consultation.objects.none()


class ForumPostViewSet(viewsets.ModelViewSet):
    """ViewSet for ForumPost model."""
    queryset = ForumPost.objects.filter(is_moderated=True)
    serializer_class = ForumPostSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['post_type', 'is_moderated', 'is_pinned']
    search_fields = ['title', 'content']
    ordering_fields = ['created_at', 'likes_count', 'views_count']
    ordering = ['-is_pinned', '-created_at']
    
    def perform_create(self, serializer):
        serializer.save(author=self.request.user, is_moderated=False)
    
    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        """Like a forum post."""
        post = self.get_object()
        post.likes_count += 1
        post.save()
        return Response({'likes_count': post.likes_count})


class ForumCommentViewSet(viewsets.ModelViewSet):
    """ViewSet for ForumComment model."""
    queryset = ForumComment.objects.filter(is_moderated=True)
    serializer_class = ForumCommentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['post', 'is_moderated']
    ordering_fields = ['created_at']
    ordering = ['created_at']
    
    def perform_create(self, serializer):
        serializer.save(author=self.request.user, is_moderated=False)
    
    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        """Like a forum comment."""
        comment = self.get_object()
        comment.likes_count += 1
        comment.save()
        return Response({'likes_count': comment.likes_count})


class GameSessionViewSet(viewsets.ModelViewSet):
    """ViewSet for GameSession model (gameplay analytics)."""
    queryset = GameSession.objects.all()
    serializer_class = GameSessionSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['child', 'game_key']
    search_fields = ['game_key']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                return GameSession.objects.filter(child=child).select_related('child', 'child__user')
        elif user.role == User.Role.PARENT:
            return GameSession.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return GameSession.objects.all().select_related('child', 'child__user')
        return GameSession.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                serializer.save(child=child)
            else:
                raise PermissionDenied('Child profile not found')
        else:
            # Allow parents/staff to create with explicit child id
            serializer.save()


class RewardViewSet(viewsets.ModelViewSet):
    """ViewSet for Reward model (badges, avatars)."""
    queryset = Reward.objects.all()
    serializer_class = RewardSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['child', 'reward_type', 'key']
    search_fields = ['key']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                return Reward.objects.filter(child=child).select_related('child', 'child__user')
        elif user.role == User.Role.PARENT:
            return Reward.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return Reward.objects.all().select_related('child', 'child__user')
        return Reward.objects.none()

    @action(detail=True, methods=['post'])
    def claim(self, request, pk=None):
        reward = self.get_object()
        if reward.claimed_at:
            return Response({'detail': 'Already claimed'}, status=status.HTTP_400_BAD_REQUEST)
        reward.claimed_at = timezone.now()
        reward.save()
        return Response(RewardSerializer(reward).data)


class AIEmotionLogViewSet(viewsets.ModelViewSet):
    """ViewSet for AIEmotionLog (logs of classifier outputs)."""
    queryset = AIEmotionLog.objects.all()
    serializer_class = AIEmotionLogSerializer
    permission_classes = [IsAuthenticated, IsChildOwner]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['child', 'detected_emotion']
    search_fields = ['detected_emotion', 'input_text']
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                return AIEmotionLog.objects.filter(child=child).select_related('child', 'child__user')
        elif user.role == User.Role.PARENT:
            return AIEmotionLog.objects.filter(child__parent=user).select_related('child', 'child__user')
        elif user.is_staff:
            return AIEmotionLog.objects.all().select_related('child', 'child__user')
        return AIEmotionLog.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if child:
                serializer.save(child=child)
            else:
                raise PermissionDenied('Child profile not found')
        else:
            serializer.save()


# Custom token view using email-based serializer
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer

class CustomTokenObtainPairView(TokenObtainPairView):
    """Token view that uses email for authentication and returns JSON."""
    serializer_class = CustomTokenObtainPairSerializer
    renderer_classes = [JSONRenderer]


