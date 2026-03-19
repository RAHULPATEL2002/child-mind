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
import uuid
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
    ForumPost, ForumComment, ActivityLog, GameSession, Reward, AIEmotionLog,
    ArticleComment, ArticleBookmark, ParentProfessionalConnection, UserProfile
)
from core.serializers import (
    UserSerializer, UserRegistrationSerializer, ChildSerializer,
    ProfessionalProfileSerializer, EmotionEntrySerializer, AssessmentSerializer,
    AlertSerializer, RecommendationSerializer, ExpertArticleSerializer,
    ConsultationSerializer, ForumPostSerializer, ForumCommentSerializer, GameSessionSerializer, RewardSerializer, AIEmotionLogSerializer,
    ArticleCommentSerializer, ArticleBookmarkSerializer, ParentProfessionalConnectionSerializer, UserProfileSerializer
)
from api.permissions import IsChildOwner, IsParentOrChild, IsProfessional, IsEducator
from ai_engine.analyzer import PatternDetector

from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError

# Mood tracking limits
DAILY_LIMIT = 10
COOLDOWN_DURATION = 3600  # 1 hour in seconds


def _client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0]
    return request.META.get('REMOTE_ADDR')


def _log_professional_activity(request, action_type, resource_type, resource_id, description):
    """Create audit logs for professional edits without failing request flow."""
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return
    if user.role != User.Role.PROFESSIONAL and not user.is_staff:
        return
    try:
        ActivityLog.objects.create(
            user=user,
            action_type=action_type,
            resource_type=resource_type,
            resource_id=resource_id,
            description=description,
            ip_address=_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')[:500],
        )
    except Exception:
        logging.getLogger(__name__).exception("Failed to write professional activity log")


def _professional_can_mark_guidance(user):
    """Guidance badges are restricted to approved professionals (or admin)."""
    if not user or not user.is_authenticated:
        return False
    if user.is_staff:
        return True
    if user.role != User.Role.PROFESSIONAL:
        return False
    profile = ProfessionalProfile.objects.filter(user=user).first()
    return bool(profile and profile.is_approved)


def _professional_has_child_access(user, child):
    if not user or not user.is_authenticated:
        return False
    if user.is_staff:
        return True
    if user.role != User.Role.PROFESSIONAL:
        return False
    if not child.parental_consent:
        return False
    profile = ProfessionalProfile.objects.filter(user=user).first()
    if not profile or not profile.is_approved or not profile.is_active:
        return False
    return ParentProfessionalConnection.objects.filter(
        professional=profile,
        child=child,
        status=ParentProfessionalConnection.Status.ACCEPTED
    ).exists()


def _safe_parent_summary(entries):
    total = entries.count()
    mood_counts = entries.values('emotion').annotate(count=Count('emotion'))
    dominant = [row['emotion'] for row in mood_counts.order_by('-count')[:3] if row['emotion']]
    calm_count = sum(row['count'] for row in mood_counts if row['emotion'] in ['calm', 'happy'])
    challenging_count = sum(row['count'] for row in mood_counts if row['emotion'] in ['sad', 'angry', 'anxious', 'worried', 'frustrated'])

    if total == 0:
        summary_text = "No mood check-ins were recorded this period. Gentle reminders can help build consistency."
    elif calm_count >= challenging_count:
        summary_text = "Your child showed more calm moments this period. Consistent support helps keep that balance."
    else:
        summary_text = "Some days were more challenging - support helps. Short check-ins and routine encouragement can be beneficial."

    return {
        'total_entries': total,
        'dominant_emotions': dominant,
        'summary_text': summary_text,
        'calm_moments': calm_count,
        'challenging_moments': challenging_count,
    }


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

        try:
            serializer = UserSerializer(user, data=data, partial=True, context={'request': request})
            serializer.is_valid(raise_exception=True)
            with transaction.atomic():
                serializer.save()
            return Response({'success': True, 'user': serializer.data})
        except Exception as exc:
            logging.getLogger(__name__).exception('Profile update failed')
            return Response({'success': False, 'errors': serializer.errors if 'serializer' in locals() else str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class UserProfileViewSet(viewsets.ModelViewSet):
    """
    Dedicated user profile endpoint for additional metadata and image storage.
    """

    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        if self.request.user.is_staff:
            return UserProfile.objects.select_related('user')
        return UserProfile.objects.filter(user=self.request.user).select_related('user')

    def perform_create(self, serializer):
        if not self.request.user.is_staff and UserProfile.objects.filter(user=self.request.user).exists():
            raise ValidationError('Profile already exists for this user.')
        if self.request.user.is_staff and serializer.validated_data.get('user'):
            serializer.save()
            return
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        profile = self.get_object()
        if profile.user != self.request.user and not self.request.user.is_staff:
            raise PermissionDenied('You can only update your own profile.')
        serializer.save()

    @action(detail=False, methods=['get', 'patch', 'put'])
    def me(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        if request.method in ['PATCH', 'PUT']:
            serializer = self.get_serializer(profile, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        serializer = self.get_serializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)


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

    def perform_create(self, serializer):
        """Auto-bind child profile when a child account submits mood data."""
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if not child:
                raise PermissionDenied('Child profile not found')
            serializer.save(child=child)
            return
        serializer.save()
    
    def create(self, request, *args, **kwargs):
        """
        Override create to enforce daily limit of 10 mood entries.
        Returns HTTP 429 if limit exceeded.
        """
        user = request.user

        if user.role != User.Role.CHILD:
            return Response(
                {'error': 'Mood check-ins can only be submitted from child accounts.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get child for this user
        try:
            child = Child.objects.get(user=user)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # COPPA-aware guardrail: parental consent required before data collection.
        if not child.parental_consent:
            return Response(
                {
                    'error': 'Parental consent required',
                    'message': 'A parent or guardian must provide consent before mood entries can be saved.'
                },
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Count entries created today (server timezone)
        today = timezone.now().date()
        today_count = EmotionEntry.objects.filter(
            child=child,
            created_at__date=today
        ).count()
        
        # Check if daily limit reached
        if today_count >= DAILY_LIMIT:
            return Response(
                {
                    'error': 'Daily mood limit reached',
                    'limit': DAILY_LIMIT,
                    'message': 'You have reached your daily mood check-in limit. Come back tomorrow!'
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        
        # Allow the creation to proceed
        return super().create(request, *args, **kwargs)
    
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
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """
        Get mood streak and summary for authenticated child.
        Returns: streak_count, last_mood_date, total_entries
        """
        user = request.user
        if user.role != User.Role.CHILD:
            return Response(
                {'error': 'Only children can access this endpoint'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            child = Child.objects.get(user=user)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get all entries for this child, ordered by date
        entries = EmotionEntry.objects.filter(child=child).order_by('-created_at')
        
        if not entries.exists():
            return Response({
                'streak_count': 0,
                'last_mood_date': None,
                'total_entries': 0,
                'today_logged': False
            })
        
        # Check if mood logged today
        today = timezone.now().date()
        today_logged = entries.filter(created_at__date=today).exists()
        last_mood_date = entries.first().created_at
        
        # Calculate streak: consecutive days with at least one entry
        streak = 0
        current_date = today if today_logged else today - timedelta(days=1)
        
        for entry in entries:
            entry_date = entry.created_at.date()
            if entry_date == current_date:
                streak = max(streak, 1)
                # Move to previous day and check for continuous entries
                continue
            elif entry_date < current_date:
                if entry_date == current_date - timedelta(days=1):
                    streak += 1
                    current_date = entry_date
                else:
                    break
        
        # Simpler streak calculation: count consecutive days backwards from today
        streak_count = 0
        check_date = today if today_logged else today - timedelta(days=1)
        checked_dates = set()
        
        for entry in entries:
            entry_date = entry.created_at.date()
            if entry_date not in checked_dates:
                if entry_date == check_date:
                    streak_count += 1
                    check_date -= timedelta(days=1)
                    checked_dates.add(entry_date)
                elif entry_date < check_date:
                    break
        
        return Response({
            'streak_count': streak_count,
            'last_mood_date': last_mood_date.isoformat(),
            'total_entries': entries.count(),
            'today_logged': today_logged
        })
    
    @action(detail=False, methods=['get'])
    def status(self, request):
        """
        Get current mood submission status for authenticated child.
        Returns: can_submit, remaining_seconds (cooldown), daily_remaining
        """
        user = request.user
        if user.role != User.Role.CHILD:
            return Response(
                {'error': 'Only children can access this endpoint'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            child = Child.objects.get(user=user)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        now = timezone.now()
        today = now.date()
        
        # Count today's entries
        today_entries = EmotionEntry.objects.filter(
            child=child,
            created_at__date=today
        ).order_by('-created_at')
        
        today_count = today_entries.count()
        daily_remaining = DAILY_LIMIT - today_count
        
        # Check cooldown: get last entry timestamp
        last_entry = today_entries.first()
        remaining_seconds = 0
        can_submit = True
        
        if last_entry:
            # Calculate time since last entry
            time_since_last = (now - last_entry.created_at).total_seconds()
            
            if time_since_last < COOLDOWN_DURATION:
                can_submit = False
                remaining_seconds = int(COOLDOWN_DURATION - time_since_last)
        
        # If daily limit reached, cannot submit
        if today_count >= DAILY_LIMIT:
            can_submit = False
            remaining_seconds = 0  # Reset will happen at midnight
        
        return Response({
            'can_submit': can_submit,
            'remaining_seconds': remaining_seconds,
            'daily_remaining': daily_remaining,
            'daily_limit': DAILY_LIMIT,
            'cooldown_duration': COOLDOWN_DURATION
        })
    
    @action(detail=False, methods=['get'])
    def compliance(self, request):
        """
        Get mood compliance for a child (parent/therapist endpoint).
        Query params: child_id
        Returns: days_tracked_this_week, expected_days, compliance_percentage, current_streak, last_mood_date
        """
        user = request.user
        child_id = request.query_params.get('child_id')
        
        if not child_id:
            return Response(
                {'error': 'child_id parameter required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            child = Child.objects.get(id=child_id)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Permission check: parent or therapist can view
        if user.role == User.Role.PARENT:
            if child.parent != user:
                return Response(
                    {'error': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
        elif user.role == User.Role.PROFESSIONAL:
            if not _professional_has_child_access(user, child):
                return Response(
                    {'error': 'Permission denied'},
                    status=status.HTTP_403_FORBIDDEN
                )
        elif not user.is_staff:
            return Response(
                {'error': 'Permission denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Calculate this week's tracking
        today = timezone.now().date()
        week_start = today - timedelta(days=today.weekday())  # Monday
        week_end = week_start + timedelta(days=6)  # Sunday
        
        # Count unique days with at least one entry
        entries_this_week = EmotionEntry.objects.filter(
            child=child,
            created_at__date__gte=week_start,
            created_at__date__lte=week_end
        )
        
        unique_days = entries_this_week.values_list('created_at__date').distinct().count()
        expected_days = 7
        compliance_percentage = round((unique_days / expected_days) * 100, 1)
        
        # Get current streak (same logic as summary)
        all_entries = EmotionEntry.objects.filter(child=child).order_by('-created_at')
        streak_count = 0
        check_date = today
        checked_dates = set()
        
        for entry in all_entries:
            entry_date = entry.created_at.date()
            if entry_date not in checked_dates:
                if entry_date == check_date:
                    streak_count += 1
                    check_date -= timedelta(days=1)
                    checked_dates.add(entry_date)
                elif entry_date < check_date:
                    break
        
        last_mood = all_entries.first()
        last_mood_date = last_mood.created_at.isoformat() if last_mood else None
        
        return Response({
            'days_tracked_this_week': unique_days,
            'expected_days': expected_days,
            'compliance_percentage': compliance_percentage,
            'current_streak': streak_count,
            'last_mood_date': last_mood_date
        })
    
    @action(detail=False, methods=['get'])
    def weekly_mood_summary(self, request):
        """
        Get weekly mood summary for child popup.
        Returns: most_common_emotion, mood_balance, entry_count
        """
        user = request.user
        if user.role != User.Role.CHILD:
            return Response(
                {'error': 'Only children can access this endpoint'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            child = Child.objects.get(user=user)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get entries from past 7 days
        end_date = timezone.now()
        start_date = end_date - timedelta(days=7)
        
        entries = EmotionEntry.objects.filter(
            child=child,
            created_at__gte=start_date,
            created_at__lte=end_date
        )
        
        if entries.count() < 3:
            return Response({
                'entry_count': entries.count(),
                'show_popup': False,
                'message': 'Not enough entries to show summary'
            })
        
        # Get most common emotion
        emotion_counts = entries.values('emotion').annotate(count=Count('emotion')).order_by('-count')
        most_common = emotion_counts.first()['emotion'] if emotion_counts.exists() else None
        
        # Determine mood balance
        avg_intensity = entries.aggregate(avg=Avg('intensity'))['avg'] or 5
        if avg_intensity >= 7:
            mood_balance = 'mostly_calm'
        elif avg_intensity >= 5:
            mood_balance = 'mixed'
        else:
            mood_balance = 'tough_week'
        
        return Response({
            'entry_count': entries.count(),
            'most_common_emotion': most_common,
            'mood_balance': mood_balance,
            'show_popup': entries.count() >= 3
        })
    
    def has_permission(self, request, child):
        """Check if user has permission to access child data."""
        user = request.user
        if user.is_staff:
            return True
        if user.role == User.Role.CHILD and child.user == user:
            return True
        if user.role == User.Role.PARENT and child.parent == user:
            return True
        if user.role == User.Role.PROFESSIONAL and _professional_has_child_access(user, child):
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
    permission_classes = [IsAuthenticated]
    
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
            if user.role == User.Role.PROFESSIONAL and not _professional_has_child_access(user, child):
                return Response({'error': 'Permission denied'}, status=status.HTTP_403_FORBIDDEN)
            if user.role not in [User.Role.CHILD, User.Role.PARENT, User.Role.PROFESSIONAL] and not user.is_staff:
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
    queryset = ProfessionalProfile.objects.all()
    serializer_class = ProfessionalProfileSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['verification_status', 'years_of_experience']
    search_fields = ['qualification', 'organization', 'user__first_name', 'user__last_name']
    
    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return ProfessionalProfile.objects.all()
        if user.role == User.Role.PROFESSIONAL:
            return ProfessionalProfile.objects.filter(user=self.request.user)
        return ProfessionalProfile.objects.filter(
            is_active=True,
            verification_status__in=[
                ProfessionalProfile.VerificationStatus.APPROVED,
                ProfessionalProfile.VerificationStatus.VERIFIED,
            ]
        )


class ProfessionalApplyView(APIView):
    """
    Alias endpoint for professionals to submit verification profile.
    POST /api/professional/apply/
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, *args, **kwargs):
        user = request.user
        if user.role != User.Role.PROFESSIONAL:
            raise PermissionDenied('Only professionals can apply for verification.')

        existing = ProfessionalProfile.objects.filter(user=user).first()
        payload = request.data.copy()
        if existing:
            serializer = ProfessionalProfileSerializer(existing, data=payload, partial=True, context={'request': request})
            serializer.is_valid(raise_exception=True)
            profile = serializer.save(verification_status=ProfessionalProfile.VerificationStatus.PENDING, rejection_reason='')
            return Response(ProfessionalProfileSerializer(profile, context={'request': request}).data, status=status.HTTP_200_OK)

        serializer = ProfessionalProfileSerializer(data=payload, context={'request': request})
        serializer.is_valid(raise_exception=True)
        profile = serializer.save(user=user, verification_status=ProfessionalProfile.VerificationStatus.PENDING)
        return Response(ProfessionalProfileSerializer(profile, context={'request': request}).data, status=status.HTTP_201_CREATED)


class ProfessionalConnectView(APIView):
    """
    Parent-professional connection workflow endpoint.
    POST /api/professional/connect/
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        user = request.user
        action_name = (request.data.get('action') or 'request').lower().strip()

        if user.role == User.Role.PARENT:
            if action_name != 'request':
                return Response({'detail': 'Parents can only create connection requests.'}, status=status.HTTP_400_BAD_REQUEST)

            child_id = request.data.get('child_id')
            professional_id = request.data.get('professional_id')
            if not child_id or not professional_id:
                return Response({'detail': 'child_id and professional_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

            child = Child.objects.filter(id=child_id, parent=user).first()
            if not child:
                return Response({'detail': 'Child not found for this parent.'}, status=status.HTTP_404_NOT_FOUND)
            if not child.parental_consent:
                return Response({'detail': 'Parental consent is required before sharing child data.'}, status=status.HTTP_403_FORBIDDEN)

            professional = ProfessionalProfile.objects.filter(id=professional_id).first()
            if not professional:
                return Response({'detail': 'Professional not found.'}, status=status.HTTP_404_NOT_FOUND)
            if not professional.is_approved or not professional.is_active:
                return Response({'detail': 'Professional is not currently approved for connections.'}, status=status.HTTP_400_BAD_REQUEST)

            connection, created = ParentProfessionalConnection.objects.get_or_create(
                parent=user,
                child=child,
                professional=professional,
                defaults={'status': ParentProfessionalConnection.Status.REQUESTED}
            )
            if not created:
                connection.status = ParentProfessionalConnection.Status.REQUESTED
                connection.accepted_at = None
                connection.save(update_fields=['status', 'accepted_at'])

            return Response(
                ParentProfessionalConnectionSerializer(connection).data,
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
            )

        if user.role == User.Role.PROFESSIONAL:
            profile = ProfessionalProfile.objects.filter(user=user).first()
            if not profile:
                return Response({'detail': 'Professional profile not found.'}, status=status.HTTP_404_NOT_FOUND)

            connection_id = request.data.get('connection_id')
            if not connection_id:
                return Response({'detail': 'connection_id is required for professional actions.'}, status=status.HTTP_400_BAD_REQUEST)

            connection = ParentProfessionalConnection.objects.filter(id=connection_id, professional=profile).first()
            if not connection:
                return Response({'detail': 'Connection request not found.'}, status=status.HTTP_404_NOT_FOUND)

            if action_name == 'accept':
                if not connection.child.parental_consent:
                    return Response({'detail': 'Parental consent is required before accepting.'}, status=status.HTTP_403_FORBIDDEN)
                connection.status = ParentProfessionalConnection.Status.ACCEPTED
                connection.accepted_at = timezone.now()
                connection.save(update_fields=['status', 'accepted_at'])
            elif action_name == 'reject':
                connection.status = ParentProfessionalConnection.Status.REJECTED
                connection.accepted_at = None
                connection.save(update_fields=['status', 'accepted_at'])
            else:
                return Response({'detail': 'Unsupported action. Use accept or reject.'}, status=status.HTTP_400_BAD_REQUEST)

            return Response(ParentProfessionalConnectionSerializer(connection).data, status=status.HTTP_200_OK)

        raise PermissionDenied('Only parents and professionals can use this endpoint.')


class ProfessionalMyChildrenView(APIView):
    """
    List accepted child connections for professionals.
    GET /api/professional/my-children/
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        if user.role != User.Role.PROFESSIONAL and not user.is_staff:
            raise PermissionDenied('Only professionals can access connected children.')

        if user.is_staff:
            connections = ParentProfessionalConnection.objects.filter(
                status=ParentProfessionalConnection.Status.ACCEPTED
            ).select_related('child', 'child__user', 'parent', 'professional', 'professional__user')
        else:
            profile = ProfessionalProfile.objects.filter(user=user).first()
            if not profile:
                return Response([], status=status.HTTP_200_OK)
            connections = ParentProfessionalConnection.objects.filter(
                professional=profile,
                status=ParentProfessionalConnection.Status.ACCEPTED
            ).select_related('child', 'child__user', 'parent', 'professional', 'professional__user')

        payload = []
        for connection in connections:
            last_entry = EmotionEntry.objects.filter(child=connection.child).order_by('-created_at').first()
            payload.append({
                'connection': ParentProfessionalConnectionSerializer(connection).data,
                'child': {
                    'id': str(connection.child.id),
                    'name': connection.child.user.get_full_name(),
                    'last_check_in_at': last_entry.created_at.isoformat() if last_entry else None,
                    'parent_id': str(connection.parent.id),
                    'parent_name': connection.parent.get_full_name(),
                }
            })
        return Response(payload, status=status.HTTP_200_OK)


class ParentDashboardView(APIView):
    """
    Parent dashboard aggregate endpoint.
    GET /api/parent/dashboard/
    """
    permission_classes = [IsAuthenticated]

    def _resolve_child(self, request):
        if request.user.role != User.Role.PARENT:
            raise PermissionDenied('Parent account required.')
        child_id = request.query_params.get('child_id')
        qs = Child.objects.filter(parent=request.user).order_by('created_at')
        if child_id:
            return qs.filter(id=child_id).first()
        return qs.first()

    def get(self, request, *args, **kwargs):
        child = self._resolve_child(request)
        if not child:
            return Response({'detail': 'No child profile found for this parent.'}, status=status.HTTP_404_NOT_FOUND)

        now = timezone.now()
        week_start = now.date() - timedelta(days=now.weekday())
        week_end = week_start + timedelta(days=6)
        week_entries = EmotionEntry.objects.filter(
            child=child,
            created_at__date__gte=week_start,
            created_at__date__lte=week_end
        )
        summary = _safe_parent_summary(week_entries)

        streak_count = 0
        entry_days = set(week_entries.values_list('created_at__date', flat=True))
        cursor = now.date()
        while cursor in entry_days:
            streak_count += 1
            cursor = cursor - timedelta(days=1)

        connections = ParentProfessionalConnection.objects.filter(
            parent=request.user,
            child=child
        ).select_related('professional', 'professional__user')

        recommended = ExpertArticle.objects.filter(status=ExpertArticle.Status.PUBLISHED).order_by('-published_at', '-created_at')[:5]
        recommended_payload = [
            {
                'id': str(article.id),
                'title': article.title,
                'slug': article.slug,
                'summary': article.summary,
                'is_verified_author': article.is_verified_author,
            }
            for article in recommended
        ]

        severe_count = week_entries.filter(emotion__in=['sad', 'angry', 'anxious', 'worried'], intensity__gte=8).count()
        crisis_banner = None
        if severe_count >= 3:
            crisis_banner = {
                'show': True,
                'message': 'Your child has had several challenging moments recently. Consider reaching out to a licensed professional for support.',
            }

        return Response({
            'child': {
                'id': str(child.id),
                'name': child.user.get_full_name(),
            },
            'weekly_summary': summary,
            'mood_checkins_completed': summary['total_entries'],
            'streaks': {
                'current_streak': streak_count,
            },
            'professional_connection_status': [
                {
                    'id': str(conn.id),
                    'status': conn.status,
                    'professional_name': conn.professional.user.get_full_name(),
                }
                for conn in connections
            ],
            'article_recommendations': recommended_payload,
            'crisis_banner': crisis_banner,
            'disclaimer': 'This app does not replace professional care.',
        }, status=status.HTTP_200_OK)


class ParentWeeklyReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        if request.user.role != User.Role.PARENT:
            raise PermissionDenied('Parent account required.')
        child_id = request.query_params.get('child_id')
        child = Child.objects.filter(parent=request.user, id=child_id).first() if child_id else Child.objects.filter(parent=request.user).first()
        if not child:
            return Response({'detail': 'No child profile found for this parent.'}, status=status.HTTP_404_NOT_FOUND)

        today = timezone.now().date()
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
        entries = EmotionEntry.objects.filter(child=child, created_at__date__gte=start, created_at__date__lte=end)
        return Response({
            'child_id': str(child.id),
            'week_start': start.isoformat(),
            'week_end': end.isoformat(),
            'report': _safe_parent_summary(entries),
            'disclaimer': 'This app does not replace professional care.',
        }, status=status.HTTP_200_OK)


class ParentMonthlyReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        if request.user.role != User.Role.PARENT:
            raise PermissionDenied('Parent account required.')
        child_id = request.query_params.get('child_id')
        child = Child.objects.filter(parent=request.user, id=child_id).first() if child_id else Child.objects.filter(parent=request.user).first()
        if not child:
            return Response({'detail': 'No child profile found for this parent.'}, status=status.HTTP_404_NOT_FOUND)

        end = timezone.now().date()
        start = end - timedelta(days=29)
        entries = EmotionEntry.objects.filter(child=child, created_at__date__gte=start, created_at__date__lte=end)

        by_day = entries.values('created_at__date').annotate(total=Count('id')).order_by('created_at__date')
        return Response({
            'child_id': str(child.id),
            'month_start': start.isoformat(),
            'month_end': end.isoformat(),
            'trend_by_day': [
                {'date': row['created_at__date'].isoformat(), 'entries': row['total']}
                for row in by_day
            ],
            'report': _safe_parent_summary(entries),
            'disclaimer': 'This app does not replace professional care.',
        }, status=status.HTTP_200_OK)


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
    """ViewSet for moderated forum posts."""
    queryset = ForumPost.objects.all()
    serializer_class = ForumPostSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['post_type', 'is_moderated', 'is_pinned', 'category', 'status', 'is_guidance']
    search_fields = ['title', 'content']
    ordering_fields = ['created_at', 'likes_count', 'views_count']
    ordering = ['-is_pinned', '-created_at']

    def get_queryset(self):
        user = self.request.user
        base = ForumPost.objects.select_related('author')
        if user.is_staff:
            return base
        if user.role == User.Role.CHILD:
            return base.filter(is_moderated=True, status=ForumPost.Status.ACTIVE)
        # Parents/professionals can see moderated posts + their own pending posts.
        return base.filter(Q(is_moderated=True, status=ForumPost.Status.ACTIVE) | Q(author=user))
    
    def perform_create(self, serializer):
        user = self.request.user
        if user.role not in [User.Role.PARENT, User.Role.PROFESSIONAL]:
            raise PermissionDenied('Children can view forum discussions but cannot create posts.')

        requested_guidance = bool(self.request.data.get('is_guidance', False))
        is_guidance = requested_guidance and _professional_can_mark_guidance(user)
        post = serializer.save(
            author=user,
            author_role=user.role,
            is_guidance=is_guidance,
            is_moderated=(user.is_staff or user.role == User.Role.PROFESSIONAL),
            status=ForumPost.Status.ACTIVE,
        )
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.CREATE,
            'ForumPost',
            post.id,
            f'Created forum post: {post.title}'
        )

    def perform_update(self, serializer):
        post = self.get_object()
        user = self.request.user
        if post.author != user and not user.is_staff:
            raise PermissionDenied('Only the author or admin can edit this post.')
        if post.status == ForumPost.Status.LOCKED and not user.is_staff:
            raise PermissionDenied('This post is locked and cannot be edited.')

        requested_guidance = bool(self.request.data.get('is_guidance', post.is_guidance))
        is_guidance = requested_guidance and _professional_can_mark_guidance(user)
        updated_post = serializer.save(is_guidance=is_guidance)
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.UPDATE,
            'ForumPost',
            updated_post.id,
            f'Updated forum post: {updated_post.title}'
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if instance.author != user and not user.is_staff:
            raise PermissionDenied('Only the author or admin can delete this post.')
        post_id = instance.id
        title = instance.title
        instance.delete()
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.DELETE,
            'ForumPost',
            post_id,
            f'Deleted forum post: {title}'
        )
    
    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        """Like a forum post."""
        post = self.get_object()
        post.likes_count += 1
        post.save()
        return Response({'likes_count': post.likes_count})

    @action(detail=True, methods=['post'])
    def lock(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can lock discussions.')
        post = self.get_object()
        post.status = ForumPost.Status.LOCKED
        post.save(update_fields=['status'])
        return Response({'status': post.status})

    @action(detail=True, methods=['post'])
    def unlock(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can unlock discussions.')
        post = self.get_object()
        post.status = ForumPost.Status.ACTIVE
        post.save(update_fields=['status'])
        return Response({'status': post.status})

    @action(detail=True, methods=['post'])
    def moderate(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can moderate posts.')
        post = self.get_object()
        post.is_moderated = bool(request.data.get('is_moderated', True))
        post.moderation_flag = bool(request.data.get('moderation_flag', False))
        post.save(update_fields=['is_moderated', 'moderation_flag'])
        return Response(ForumPostSerializer(post).data)

    @action(detail=True, methods=['post'])
    def report(self, request, pk=None):
        post = self.get_object()
        post.moderation_flag = True
        post.save(update_fields=['moderation_flag'])
        return Response({'reported': True, 'post_id': str(post.id)}, status=status.HTTP_200_OK)


class ForumCommentViewSet(viewsets.ModelViewSet):
    """ViewSet for forum replies/comments with one-level nesting."""
    queryset = ForumComment.objects.all()
    serializer_class = ForumCommentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['post', 'is_moderated', 'parent', 'moderation_flag']
    ordering_fields = ['created_at']
    ordering = ['created_at']

    def get_queryset(self):
        user = self.request.user
        base = ForumComment.objects.select_related('author', 'post', 'parent')
        if user.is_staff:
            return base
        if user.role == User.Role.CHILD:
            return base.filter(is_moderated=True)
        return base.filter(Q(is_moderated=True) | Q(author=user))
    
    def perform_create(self, serializer):
        user = self.request.user
        if user.role not in [User.Role.PARENT, User.Role.PROFESSIONAL]:
            raise PermissionDenied('Children can view forum replies but cannot post.')

        post = serializer.validated_data.get('post')
        if post.status == ForumPost.Status.LOCKED:
            raise PermissionDenied('This discussion is locked.')

        requested_guidance = bool(self.request.data.get('is_guidance', False))
        is_guidance = requested_guidance and _professional_can_mark_guidance(user)
        comment = serializer.save(
            author=user,
            author_role=user.role,
            is_guidance=is_guidance,
            is_moderated=(user.is_staff or user.role == User.Role.PROFESSIONAL),
        )
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.CREATE,
            'ForumComment',
            comment.id,
            f'Created forum reply on post {post.id}'
        )

    def perform_update(self, serializer):
        comment = self.get_object()
        user = self.request.user
        if comment.author != user and not user.is_staff:
            raise PermissionDenied('Only the author or admin can edit this reply.')
        requested_guidance = bool(self.request.data.get('is_guidance', comment.is_guidance))
        is_guidance = requested_guidance and _professional_can_mark_guidance(user)
        updated = serializer.save(is_guidance=is_guidance)
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.UPDATE,
            'ForumComment',
            updated.id,
            f'Updated forum reply on post {updated.post.id}'
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if instance.author != user and not user.is_staff:
            raise PermissionDenied('Only the author or admin can delete this reply.')
        cid = instance.id
        post_id = instance.post_id
        instance.delete()
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.DELETE,
            'ForumComment',
            cid,
            f'Deleted forum reply on post {post_id}'
        )
    
    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        """Like a forum comment."""
        comment = self.get_object()
        comment.likes_count += 1
        comment.save()
        return Response({'likes_count': comment.likes_count})

    @action(detail=True, methods=['post'])
    def moderate(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can moderate replies.')
        comment = self.get_object()
        comment.is_moderated = bool(request.data.get('is_moderated', True))
        comment.moderation_flag = bool(request.data.get('moderation_flag', False))
        comment.save(update_fields=['is_moderated', 'moderation_flag'])
        return Response(ForumCommentSerializer(comment).data)

    @action(detail=True, methods=['post'])
    def report(self, request, pk=None):
        comment = self.get_object()
        comment.moderation_flag = True
        comment.save(update_fields=['moderation_flag'])
        return Response({'reported': True, 'comment_id': str(comment.id)}, status=status.HTTP_200_OK)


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

    def perform_create(self, serializer):
        user = self.request.user
        if user.role == User.Role.CHILD:
            child = Child.objects.filter(user=user).first()
            if not child:
                raise PermissionDenied('Child profile not found')
            key = serializer.validated_data.get('key')
            reward_type = serializer.validated_data.get('reward_type')
            if Reward.objects.filter(child=child, key=key, reward_type=reward_type).exists():
                raise ValidationError({'non_field_errors': ['Reward already exists for this child.']})
            serializer.save(child=child)
            return
        serializer.save()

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


class ExpertArticleViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ExpertArticle model.
    Psychology-safe educational articles from professionals and verified parents.
    
    Permissions:
    - GET /articles/ → Listed only if is_published=True (all roles)
    - GET /articles/{slug}/ → Detail view if published (all roles)
    - POST /articles/ → Create draft if role is PROFESSIONAL or PARENT (authenticated)
    - PATCH /articles/{id}/ → Edit if author or admin (authenticated)
    - DELETE /articles/{id}/ → Delete if author or admin (authenticated)
    """
    queryset = ExpertArticle.objects.all().select_related('author', 'professional_profile').prefetch_related('tags')
    serializer_class = ExpertArticleSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['author_role', 'status', 'is_published', 'author']
    search_fields = ['title', 'summary', 'content', 'tags__name', 'legacy_tags']
    ordering_fields = ['created_at', 'published_at', 'views_count', 'updated_at']
    ordering = ['-published_at', '-created_at']

    def get_queryset(self):
        user = self.request.user
        base = ExpertArticle.objects.select_related('author', 'professional_profile').prefetch_related('tags')
        if self.action in ['list', 'retrieve', 'increment_views']:
            if user.is_staff or user.role == User.Role.ADMIN:
                return base
            if user.role in [User.Role.PROFESSIONAL, User.Role.PARENT]:
                return base.filter(
                    Q(status=ExpertArticle.Status.PUBLISHED) | Q(author=user)
                )
            return base.filter(status=ExpertArticle.Status.PUBLISHED)

        if user.is_staff or user.role == User.Role.ADMIN:
            return base
        return base.filter(author=user)

    def get_object(self):
        # Backward compatible: accept either UUID id or slug at /api/articles/{lookup}/
        lookup_value = self.kwargs.get(self.lookup_field, self.kwargs.get('pk'))
        queryset = self.filter_queryset(self.get_queryset())
        try:
            uuid.UUID(str(lookup_value))
            return queryset.get(id=lookup_value)
        except (ValueError, TypeError):
            return queryset.get(slug=lookup_value)
        except ExpertArticle.DoesNotExist:
            raise NotFound('Article not found.')

    def _resolve_publish_status(self, user, requested_status):
        requested = requested_status or ExpertArticle.Status.DRAFT
        if user.is_staff or user.role == User.Role.ADMIN:
            return requested
        if user.role == User.Role.PARENT:
            return ExpertArticle.Status.PENDING_REVIEW
        if user.role != User.Role.PROFESSIONAL:
            raise PermissionDenied('Only parents, professionals, or admins can create articles.')

        profile = ProfessionalProfile.objects.filter(user=user).first()
        is_verified = bool(profile and profile.is_approved)
        if is_verified and requested in [ExpertArticle.Status.DRAFT, ExpertArticle.Status.PENDING_REVIEW]:
            return ExpertArticle.Status.PUBLISHED
        if requested == ExpertArticle.Status.PUBLISHED and not is_verified:
            return ExpertArticle.Status.PENDING_REVIEW
        if requested == ExpertArticle.Status.REJECTED and not user.is_staff:
            return ExpertArticle.Status.PENDING_REVIEW
        return requested

    def perform_create(self, serializer):
        user = self.request.user
        requested_status = serializer.validated_data.get('status', ExpertArticle.Status.DRAFT)
        final_status = self._resolve_publish_status(user, requested_status)
        profile = ProfessionalProfile.objects.filter(user=user).first() if user.role == User.Role.PROFESSIONAL else None

        article = serializer.save(
            author=user,
            author_role=(
                ExpertArticle.AuthorRole.PROFESSIONAL
                if user.role == User.Role.PROFESSIONAL
                else ExpertArticle.AuthorRole.PARENT
            ),
            professional_profile=profile,
            is_verified_author=bool(profile and profile.is_approved),
            status=final_status,
        )
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.CREATE,
            'ExpertArticle',
            article.id,
            f'Created article: {article.title}'
        )

    def perform_update(self, serializer):
        user = self.request.user
        article = self.get_object()
        if article.author != user and not user.is_staff:
            raise PermissionDenied('You can only edit your own articles.')

        requested_status = serializer.validated_data.get('status', article.status)
        final_status = self._resolve_publish_status(user, requested_status)
        updated = serializer.save(status=final_status)
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.UPDATE,
            'ExpertArticle',
            updated.id,
            f'Updated article: {updated.title}'
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if user != instance.author and not user.is_staff:
            raise PermissionDenied('You can only delete your own articles.')
        article_id = instance.id
        title = instance.title
        instance.delete()
        _log_professional_activity(
            self.request,
            ActivityLog.ActionType.DELETE,
            'ExpertArticle',
            article_id,
            f'Deleted article: {title}'
        )

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        article = self.get_object()
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can publish articles.')
        article.status = ExpertArticle.Status.PUBLISHED
        article.save()
        return Response(ExpertArticleSerializer(article).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def unpublish(self, request, pk=None):
        article = self.get_object()
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can unpublish articles.')
        article.status = ExpertArticle.Status.DRAFT
        article.save()
        return Response(ExpertArticleSerializer(article).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        article = self.get_object()
        if not request.user.is_staff and request.user != article.author:
            raise PermissionDenied('Only author or admin can archive.')
        article.status = ExpertArticle.Status.ARCHIVED
        article.save()
        return Response(ExpertArticleSerializer(article).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def increment_views(self, request, pk=None):
        article = self.get_object()
        if article.status != ExpertArticle.Status.PUBLISHED:
            raise PermissionDenied('Cannot increment views on unpublished articles.')
        article.views_count += 1
        article.read_count = article.views_count
        article.save(update_fields=['views_count', 'read_count'])
        return Response({'views_count': article.views_count, 'read_count': article.read_count}, status=status.HTTP_200_OK)


class ArticleCommentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ArticleComment model.
    Safe, moderated comments on expert articles.
    
    Permissions:
    - GET → All approved comments (no auth needed)
    - POST → Parent (moderated) and Professional (auto-approved) only
    - DELETE → Author or admin only
    
    Child users CANNOT comment (blocked at permission level).
    """
    queryset = ArticleComment.objects.all()
    serializer_class = ArticleCommentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = ['article', 'approval_status', 'user_role']
    ordering_fields = ['created_at']
    ordering = ['-created_at']
    
    def get_queryset(self):
        user = self.request.user
        qs = ArticleComment.objects.select_related('article', 'user')
        article_id = self.request.query_params.get('article_id')
        if article_id:
            qs = qs.filter(article_id=article_id)

        if user.is_staff:
            return qs

        if self.action in ['list', 'retrieve']:
            return qs.filter(
                Q(approval_status=ArticleComment.ApprovalStatus.APPROVED) | Q(user=user)
            )
        return qs.filter(user=user)
    
    def perform_create(self, serializer):
        user = self.request.user
        article_id = self.request.data.get('article_id') or self.request.query_params.get('article_id')
        if not article_id:
            raise PermissionDenied('article_id is required.')
        article = ExpertArticle.objects.filter(id=article_id).first()
        if not article:
            raise PermissionDenied('Article not found.')
        if article.status != ExpertArticle.Status.PUBLISHED and not user.is_staff:
            raise PermissionDenied('Comments can only be added to published articles.')

        if user.role == User.Role.CHILD:
            raise PermissionDenied('Children cannot post comments.')
        if user.role not in [User.Role.PARENT, User.Role.PROFESSIONAL]:
            raise PermissionDenied('Only parents and professionals can comment on articles.')

        profile = ProfessionalProfile.objects.filter(user=user).first() if user.role == User.Role.PROFESSIONAL else None
        approved_status = (
            ArticleComment.ApprovalStatus.APPROVED
            if user.role == User.Role.PROFESSIONAL and profile and profile.is_approved
            else ArticleComment.ApprovalStatus.PENDING
        )

        serializer.save(
            user=user,
            article=article,
            user_role=user.role,
            user_display_name=self._get_display_name(user),
            approval_status=approved_status
        )
    
    def perform_destroy(self, instance):
        """Only author or admin can delete."""
        user = self.request.user
        if user != instance.user and not user.is_staff:
            raise PermissionDenied('You can only delete your own comments.')
        instance.delete()
    
    @staticmethod
    def _get_display_name(user):
        """Get safe display name for comment author."""
        if user.role == User.Role.CHILD:
            return 'Child'
        else:
            return f"{user.first_name} {user.last_name}".strip() or 'User'

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can approve comments.')
        comment = self.get_object()
        comment.approval_status = ArticleComment.ApprovalStatus.APPROVED
        comment.approved_at = timezone.now()
        comment.save(update_fields=['approval_status', 'approved_at', 'is_approved'])
        return Response(ArticleCommentSerializer(comment).data)

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can reject comments.')
        comment = self.get_object()
        comment.approval_status = ArticleComment.ApprovalStatus.REJECTED
        comment.approved_at = None
        comment.save(update_fields=['approval_status', 'approved_at', 'is_approved'])
        return Response(ArticleCommentSerializer(comment).data)


class ArticleCommentNestedViewSet(viewsets.ModelViewSet):
    """
    Nested viewset for article comments.
    Accessible at: /api/articles/{article_id}/comments/
    """
    serializer_class = ArticleCommentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get comments for specific article."""
        article_id = self.kwargs.get('article_id')
        user = self.request.user
        qs = ArticleComment.objects.filter(article_id=article_id).select_related('user', 'article')
        if user.is_staff:
            return qs
        return qs.filter(
            Q(approval_status=ArticleComment.ApprovalStatus.APPROVED) | Q(user=user)
        )
    
    def perform_create(self, serializer):
        """Create comment for article."""
        user = self.request.user
        article_id = self.kwargs.get('article_id')
        
        # Block children
        if user.role == User.Role.CHILD:
            raise PermissionDenied('Children cannot post comments.')
        
        # Only parents and professionals
        if user.role not in [User.Role.PARENT, User.Role.PROFESSIONAL]:
            raise PermissionDenied('Only parents and professionals can comment.')
        
        article = ExpertArticle.objects.filter(id=article_id).first()
        if not article:
            raise PermissionDenied('Article not found.')
        if article.status != ExpertArticle.Status.PUBLISHED and not user.is_staff:
            raise PermissionDenied('Comments can only be added to published articles.')

        profile = ProfessionalProfile.objects.filter(user=user).first() if user.role == User.Role.PROFESSIONAL else None
        approved_status = (
            ArticleComment.ApprovalStatus.APPROVED
            if user.role == User.Role.PROFESSIONAL and profile and profile.is_approved
            else ArticleComment.ApprovalStatus.PENDING
        )

        serializer.save(
            user=user,
            article=article,
            user_role=user.role,
            user_display_name=self._get_display_name(user),
            approval_status=approved_status
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if user != instance.user and not user.is_staff:
            raise PermissionDenied('You can only delete your own comments.')
        instance.delete()
    
    @staticmethod
    def _get_display_name(user):
        """Get safe display name."""
        if user.role == User.Role.CHILD:
            return 'Child'
        else:
            return f"{user.first_name} {user.last_name}".strip() or 'User'


class ArticleBookmarkViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ArticleBookmark model.
    Parent bookmarks for saving articles.
    
    Permissions:
    - Parent only
    - One bookmark per article per parent
    """
    serializer_class = ArticleBookmarkSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get bookmarks for current user."""
        user = self.request.user
        if user.role == User.Role.PARENT:
            return ArticleBookmark.objects.filter(user=user).select_related('article', 'article__author')
        elif user.is_staff:
            return ArticleBookmark.objects.all().select_related('article', 'article__author')
        else:
            return ArticleBookmark.objects.none()
    
    def perform_create(self, serializer):
        """Create bookmark for parent."""
        user = self.request.user
        
        if user.role != User.Role.PARENT:
            raise PermissionDenied('Only parents can bookmark articles.')

        article = serializer.validated_data.get('article')
        if not article:
            article_id = self.request.data.get('article_id')
            article = ExpertArticle.objects.filter(id=article_id).first() if article_id else None
        if not article:
            raise PermissionDenied('A valid article is required.')
        if article.status != ExpertArticle.Status.PUBLISHED:
            raise PermissionDenied('Only published articles can be bookmarked.')

        serializer.save(user=user, article=article)
    
    @action(detail=False, methods=['post'])
    def toggle(self, request):
        """
        Toggle bookmark on/off.
        POST /api/bookmarks/toggle/
        Body: {"article_id": "uuid"}
        """
        user = request.user
        
        if user.role != User.Role.PARENT:
            raise PermissionDenied('Only parents can bookmark articles.')
        
        article_id = request.data.get('article_id')
        if not article_id:
            return Response(
                {'detail': 'article_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            bookmark = ArticleBookmark.objects.get(user=user, article_id=article_id)
            bookmark.delete()
            return Response(
                {'bookmarked': False},
                status=status.HTTP_200_OK
            )
        except ArticleBookmark.DoesNotExist:
            try:
                article = ExpertArticle.objects.get(id=article_id)
                if article.status != ExpertArticle.Status.PUBLISHED:
                    return Response(
                        {'detail': 'Only published articles can be bookmarked'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                ArticleBookmark.objects.create(user=user, article=article)
                return Response(
                    {'bookmarked': True},
                    status=status.HTTP_201_CREATED
                )
            except ExpertArticle.DoesNotExist:
                return Response(
                    {'detail': 'Article not found'},
                    status=status.HTTP_404_NOT_FOUND
                )


class ProfessionalVerificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ProfessionalProfile verification.
    
    Workflow:
    - Professional submits credentials
    - Admin reviews and verifies
    - Only verified professionals can publish articles
    
    Permissions:
    - Own profile: Can view and submit
    - Admin: Can approve/reject
    """
    serializer_class = ProfessionalProfileSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Get professional profiles."""
        user = self.request.user
        if user.is_staff:
            return ProfessionalProfile.objects.all()
        elif user.role == User.Role.PROFESSIONAL:
            return ProfessionalProfile.objects.filter(user=user)
        else:
            return ProfessionalProfile.objects.none()
    
    def perform_create(self, serializer):
        """Create verification profile."""
        user = self.request.user
        
        if user.role != User.Role.PROFESSIONAL:
            raise PermissionDenied('Only professionals can submit verification.')
        
        # Check if profile already exists
        if ProfessionalProfile.objects.filter(user=user).exists():
            raise PermissionDenied('Verification profile already exists. Please update existing.')
        
        serializer.save(user=user, verification_status=ProfessionalProfile.VerificationStatus.PENDING)

    def perform_update(self, serializer):
        profile = self.get_object()
        user = self.request.user
        if not user.is_staff and profile.user != user:
            raise PermissionDenied('You can only update your own verification profile.')

        # Non-admin users cannot self-approve or self-reject.
        if not user.is_staff:
            serializer.validated_data.pop('verification_status', None)
            serializer.validated_data.pop('rejection_reason', None)
        serializer.save()
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Admin endpoint: Approve professional verification."""
        profile = self.get_object()
        
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can approve professionals.')
        
        profile.verification_status = ProfessionalProfile.VerificationStatus.APPROVED
        profile.verified_at = timezone.now()
        profile.rejection_reason = ''
        profile.save()
        
        return Response(
            ProfessionalProfileSerializer(profile).data,
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'])
    def verify(self, request, pk=None):
        """
        Backward-compatible alias for older clients.
        Behaves the same as `approve`.
        """
        return self.approve(request, pk=pk)
    
    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        """Admin endpoint: Reject professional verification."""
        profile = self.get_object()
        
        if not request.user.is_staff:
            raise PermissionDenied('Only admins can reject verifications.')
        
        reason = request.data.get('reason', 'Credentials do not meet requirements.')
        
        profile.verification_status = ProfessionalProfile.VerificationStatus.REJECTED
        profile.verified_at = None
        profile.rejection_reason = reason
        profile.save()
        
        return Response(
            ProfessionalProfileSerializer(profile).data,
            status=status.HTTP_200_OK
        )
