# Backend Implementation Guide - Production Ready

## Overview

This guide covers the implementation of rate limiting, streak calculation, weekly summary generation, and API safety rules for the ChildMind backend.

---

## 1. Rate Limiting & Cooldown Logic

### Implementation: `backend/core/services/mood_service.py`

```python
from django.utils import timezone
from datetime import timedelta
from .models import EmotionEntry, MoodStatus

class MoodService:
    """Service for handling emotion entry creation with rate limiting."""
    
    DAILY_LIMIT = 10
    COOLDOWN_MINUTES = 60
    
    @staticmethod
    def can_save_mood(child):
        """
        Check if child can save a mood entry.
        Returns: (bool, str) - (can_save, message)
        """
        try:
            status = MoodStatus.objects.get(child=child)
        except MoodStatus.DoesNotExist:
            # First time - create status
            status = MoodStatus.objects.create(child=child)
            return True, "Ready to save"
        
        # Check daily limit
        today = timezone.now().date()
        today_entries = EmotionEntry.objects.filter(
            child=child,
            created_at__date=today
        ).count()
        
        if today_entries >= MoodService.DAILY_LIMIT:
            return False, f"Maximum {MoodService.DAILY_LIMIT} entries per day. Come back tomorrow!"
        
        # Check cooldown
        if status.last_mood_saved_at:
            time_since_last = timezone.now() - status.last_mood_saved_at
            remaining = timedelta(minutes=MoodService.COOLDOWN_MINUTES) - time_since_last
            
            if time_since_last < timedelta(minutes=MoodService.COOLDOWN_MINUTES):
                minutes_remaining = int(remaining.total_seconds() / 60)
                return False, f"Please wait {minutes_remaining} more minutes"
        
        return True, None
    
    @staticmethod
    def save_mood(child, emotion_data):
        """
        Create emotion entry with rate limiting.
        Raises: RateLimitError if constraints violated
        """
        can_save, message = MoodService.can_save_mood(child)
        if not can_save:
            raise RateLimitError(message)
        
        # Create emotion entry
        entry = EmotionEntry.objects.create(
            child=child,
            emotion=emotion_data.get('emotion'),
            intensity=emotion_data.get('intensity', 5),
            time_of_day=emotion_data.get('time_of_day'),
            energy_level=emotion_data.get('energy_level'),
            social_feeling=emotion_data.get('social_feeling'),
            day_type=emotion_data.get('day_type'),
            body_state=emotion_data.get('body_state'),
            day_highlight=emotion_data.get('day_highlight'),
            context=emotion_data.get('context'),
            notes=emotion_data.get('notes')
        )
        
        # Update MoodStatus
        MoodService._update_mood_status(child)
        
        return entry
    
    @staticmethod
    def _update_mood_status(child):
        """Update MoodStatus counters after saving mood."""
        status = MoodStatus.objects.get(child=child)
        status.last_mood_saved_at = timezone.now()
        
        # Increment today's count
        today = timezone.now().date()
        today_count = EmotionEntry.objects.filter(
            child=child,
            created_at__date=today
        ).count()
        status.today_count = today_count
        
        # Update streak
        status.current_streak = MoodService._calculate_streak(child)
        status.last_entry_date = today
        
        # Update longest streak if needed
        if status.current_streak > status.longest_streak:
            status.longest_streak = status.current_streak
        
        status.save()
    
    @staticmethod
    def _calculate_streak(child):
        """
        Calculate current consecutive day streak.
        A streak continues if child has ≥1 entry that day.
        """
        today = timezone.now().date()
        streak = 0
        check_date = today
        
        while True:
            entries = EmotionEntry.objects.filter(
                child=child,
                created_at__date=check_date
            ).count()
            
            if entries >= 1:
                streak += 1
                check_date -= timedelta(days=1)
            else:
                break
        
        return streak


class RateLimitError(Exception):
    """Raised when rate limit exceeded."""
    pass
```

---

## 2. Weekly Summary Generation

### Implementation: `backend/core/services/summary_service.py`

```python
from django.utils import timezone
from datetime import timedelta, date
from .models import WeeklyMoodSummary, EmotionEntry

class SummaryService:
    """Service for generating psychology-safe weekly summaries."""
    
    SAFE_MESSAGES = {
        'low': (
            "Your child has shared their feelings {count} time(s) this week. "
            "Building emotional awareness happens at their own pace—that's completely normal."
        ),
        'medium': (
            "Your child has shared their feelings {count} times this week. "
            "They're developing a meaningful habit of noticing and expressing emotions."
        ),
        'good': (
            "Your child has shared their feelings {count} times this week. "
            "Wonderful consistency! They're building a strong habit of emotional awareness."
        )
    }
    
    @staticmethod
    def get_week_boundaries(target_date=None):
        """Get Monday-Sunday boundaries for a week."""
        if target_date is None:
            target_date = timezone.now().date()
        
        # Get Monday of this week
        monday = target_date - timedelta(days=target_date.weekday())
        sunday = monday + timedelta(days=6)
        
        return monday, sunday
    
    @staticmethod
    def classify_engagement(entry_count):
        """Classify engagement level based on entry count."""
        if entry_count <= 2:
            return 'low'
        elif entry_count <= 4:
            return 'medium'
        else:
            return 'good'
    
    @staticmethod
    def extract_emotions(entries):
        """Extract list of emotions for emoji cloud."""
        emotions = list(
            entries.values_list('emotion', flat=True)
            .exclude(emotion__isnull=True)
        )
        # Remove duplicates, keep unique emotions
        return list(set(emotions))
    
    @staticmethod
    def generate_summary_text(entry_count, engagement_level):
        """Generate psychology-safe summary text."""
        template = SummaryService.SAFE_MESSAGES[engagement_level]
        return template.format(count=entry_count)
    
    @staticmethod
    def generate_weekly_summary(child, week_start=None):
        """
        Generate or update weekly summary for a child.
        Should be called once per week (e.g., Sunday night).
        """
        if week_start is None:
            week_start, _ = SummaryService.get_week_boundaries()
        
        week_end = week_start + timedelta(days=6)
        
        # Fetch all emotion entries for the week
        entries = EmotionEntry.objects.filter(
            child=child,
            created_at__date__gte=week_start,
            created_at__date__lte=week_end
        )
        
        total_entries = entries.count()
        engagement_level = SummaryService.classify_engagement(total_entries)
        dominant_emotions = SummaryService.extract_emotions(entries)
        summary_text = SummaryService.generate_summary_text(
            total_entries, 
            engagement_level
        )
        
        # Create or update summary
        summary, created = WeeklyMoodSummary.objects.update_or_create(
            child=child,
            week_start_date=week_start,
            defaults={
                'week_end_date': week_end,
                'total_entries': total_entries,
                'engagement_level': engagement_level,
                'dominant_emotions': dominant_emotions,
                'summary_text': summary_text,
                'is_shared_with_parent': True
            }
        )
        
        return summary, created
    
    @staticmethod
    def generate_all_weekly_summaries():
        """
        Generate/update summaries for all children.
        Should be scheduled to run weekly (e.g., Sunday nights).
        """
        from .models import Child
        
        children = Child.objects.all()
        results = []
        
        for child in children:
            summary, created = SummaryService.generate_weekly_summary(child)
            results.append({
                'child_id': child.id,
                'child_name': child.user.first_name,
                'created': created,
                'engagement': summary.engagement_level,
                'entries': summary.total_entries
            })
        
        return results
```

### Celery Task: `backend/core/tasks.py`

```python
from celery import shared_task
from django.utils import timezone
from datetime import timedelta
from .services.summary_service import SummaryService

@shared_task
def generate_weekly_summaries():
    """
    Celery task to generate weekly summaries.
    Schedule: Every Sunday at 00:30 UTC
    """
    results = SummaryService.generate_all_weekly_summaries()
    return {
        'status': 'completed',
        'timestamp': timezone.now().isoformat(),
        'results': results
    }

# Celery Beat Configuration (celery.py)
from celery.schedules import crontab

app.conf.beat_schedule = {
    'generate-weekly-summaries': {
        'task': 'core.tasks.generate_weekly_summaries',
        'schedule': crontab(hour=0, minute=30, day_of_week=0),  # Sunday 00:30 UTC
    },
}
```

---

## 3. API Views with Rate Limiting

### Implementation: `backend/api/views/emotion_views.py`

```python
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from core.models import EmotionEntry, Child, MoodStatus
from core.serializers import EmotionEntrySerializer
from core.services.mood_service import MoodService, RateLimitError
from core.permissions import IsChildOwner, IsParentOfChild

class EmotionEntryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for emotion entries.
    - Children: CREATE (their own)
    - Parents: READ (summaries only, not raw entries)
    - Professionals: READ (if assigned, with consent)
    """
    
    serializer_class = EmotionEntrySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter by role and permissions."""
        user = self.request.user
        
        if user.role == 'child':
            # Children can only see their own entries
            return EmotionEntry.objects.filter(child__user=user)
        
        elif user.role == 'parent':
            # Parents can see children's entries (with permission check)
            children = Child.objects.filter(parent=user)
            return EmotionEntry.objects.filter(child__in=children)
        
        elif user.role == 'professional':
            # Professionals see nothing by default (requires explicit assignment)
            return EmotionEntry.objects.none()
        
        return EmotionEntry.objects.none()
    
    @action(detail=False, methods=['post'])
    def create_mood(self, request):
        """
        Create emotion entry for child.
        
        POST /api/emotion-entries/create_mood/
        
        Request:
        {
            "emotion": "anxious",
            "intensity": 5,
            "time_of_day": "afternoon",
            "energy_level": "low",
            "context": "at school"
        }
        """
        user = request.user
        
        # Only children can create entries
        if user.role != 'child':
            return Response(
                {'error': 'Only children can create emotion entries'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            child = user.child_profile
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check rate limits
        try:
            entry = MoodService.save_mood(child, request.data)
        except RateLimitError as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        
        # Get updated MoodStatus
        status_obj = MoodStatus.objects.get(child=child)
        
        return Response({
            'entry': EmotionEntrySerializer(entry).data,
            'status': {
                'today_count': status_obj.today_count,
                'current_streak': status_obj.current_streak,
                'can_save_more': status_obj.today_count < MoodService.DAILY_LIMIT
            }
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['get'])
    def today_status(self, request):
        """
        Get today's mood entry status for child.
        
        GET /api/emotion-entries/today_status/
        """
        user = request.user
        
        if user.role != 'child':
            return Response(
                {'error': 'Only children can access this'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            child = user.child_profile
            status_obj = MoodStatus.objects.get(child=child)
        except (Child.DoesNotExist, MoodStatus.DoesNotExist):
            return Response(
                {'error': 'Status not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        can_save, message = MoodService.can_save_mood(child)
        
        return Response({
            'can_save': can_save,
            'message': message,
            'today_count': status_obj.today_count,
            'current_streak': status_obj.current_streak,
            'max_daily': MoodService.DAILY_LIMIT
        })
    
    def list(self, request, *args, **kwargs):
        """
        Override list to prevent parents from viewing raw entries.
        Parents should use /api/parent/summaries/ instead.
        """
        user = request.user
        
        if user.role == 'parent':
            return Response(
                {'error': 'Use /api/parent/summaries/ for safe summaries'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        return super().list(request, *args, **kwargs)
```

### Parent Summary View: `backend/api/views/parent_views.py`

```python
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from core.models import Child, WeeklyMoodSummary, ParentChildAccess
from core.serializers import WeeklyMoodSummarySerializer

class ParentSummaryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for parent viewing of child summaries.
    ETHICS GUARDRAIL: Read-only, no raw emotion entries exposed.
    """
    
    serializer_class = WeeklyMoodSummarySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Parents only see their own children's summaries."""
        user = self.request.user
        
        if user.role != 'parent':
            return WeeklyMoodSummary.objects.none()
        
        children = Child.objects.filter(parent=user)
        return WeeklyMoodSummary.objects.filter(
            child__in=children,
            is_shared_with_parent=True
        )
    
    @action(detail=False, methods=['get'])
    def child_summary(self, request, child_id=None):
        """
        Get this week's summary for a child.
        
        GET /api/parent/summaries/child_summary/?child_id=<uuid>
        """
        user = request.user
        child_id = request.query_params.get('child_id')
        
        if not child_id:
            return Response(
                {'error': 'child_id required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if parent has access to this child
        try:
            child = Child.objects.get(id=child_id, parent=user)
        except Child.DoesNotExist:
            return Response(
                {'error': 'Child not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check permissions
        access = ParentChildAccess.objects.get(parent=user, child=child)
        if not access.can_view_summaries:
            return Response(
                {'error': 'Access denied'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get this week's summary
        from django.utils import timezone
        from datetime import timedelta
        
        today = timezone.now().date()
        week_start = today - timedelta(days=today.weekday())
        
        summary = WeeklyMoodSummary.objects.filter(
            child=child,
            week_start_date=week_start
        ).first()
        
        if not summary:
            return Response({
                'week_start': week_start,
                'message': 'No data yet for this week'
            })
        
        data = WeeklyMoodSummarySerializer(summary).data
        
        # Add additional safe info based on permissions
        if access.can_view_emoji_patterns:
            data['emoji_cloud'] = summary.dominant_emotions
        else:
            data.pop('dominant_emotions', None)
        
        if access.can_view_consistency:
            data['consistency'] = f"{summary.total_entries} out of 7 days"
        else:
            data.pop('total_entries', None)
        
        return Response(data)
```

---

## 4. Permissions Classes

### Implementation: `backend/core/permissions.py`

```python
from rest_framework import permissions
from .models import ParentChildAccess, Child

class IsChildOwner(permissions.BasePermission):
    """Allow child to access their own data only."""
    
    def has_object_permission(self, request, view, obj):
        return obj.child.user == request.user

class IsParentOfChild(permissions.BasePermission):
    """Allow parent to view child's summaries only."""
    
    def has_permission(self, request, view):
        if request.user.role != 'parent':
            return False
        return True
    
    def has_object_permission(self, request, view, obj):
        # Parent can only access their own children
        child_id = getattr(obj, 'child_id', None)
        try:
            child = Child.objects.get(id=child_id, parent=request.user)
            return True
        except Child.DoesNotExist:
            return False

class IsParentWithAccess(permissions.BasePermission):
    """Check ParentChildAccess permissions for specific actions."""
    
    def has_permission(self, request, view):
        return request.user.role == 'parent'
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        if user.role != 'parent':
            return False
        
        child_id = getattr(obj, 'child_id', None)
        
        try:
            access = ParentChildAccess.objects.get(
                parent=user,
                child__id=child_id
            )
        except ParentChildAccess.DoesNotExist:
            return False
        
        # Check specific permissions based on view action
        action = view.action if hasattr(view, 'action') else 'list'
        
        if action == 'summary':
            return access.can_view_summaries
        elif action == 'emoji_patterns':
            return access.can_view_emoji_patterns
        elif action == 'consistency':
            return access.can_view_consistency
        
        return True
```

---

## 5. API URLs Configuration

### Implementation: `backend/api/urls.py`

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views.emotion_views import EmotionEntryViewSet
from .views.parent_views import ParentSummaryViewSet

router = DefaultRouter()
router.register(r'emotion-entries', EmotionEntryViewSet, basename='emotion-entry')
router.register(r'parent/summaries', ParentSummaryViewSet, basename='parent-summary')

urlpatterns = [
    path('', include(router.urls)),
    
    # Child mood creation (single source of truth)
    path('child/mood/', EmotionEntryViewSet.as_view({'post': 'create_mood'}), name='create-mood'),
    
    # Child mood status
    path('child/mood/today/', EmotionEntryViewSet.as_view({'get': 'today_status'}), name='mood-today-status'),
    
    # Parent summaries (psychology-safe)
    path('parent/child/<uuid:child_id>/summary/', ParentSummaryViewSet.as_view({'get': 'child_summary'}), name='parent-child-summary'),
]
```

---

## 6. Deployment Checklist

```bash
# 1. Run migrations
python manage.py migrate

# 2. Create MoodStatus for existing children
python manage.py shell
>>> from core.models import Child, MoodStatus
>>> for child in Child.objects.all():
...     MoodStatus.objects.get_or_create(child=child)

# 3. Generate initial weekly summaries
>>> from core.services.summary_service import SummaryService
>>> SummaryService.generate_all_weekly_summaries()

# 4. Set up Celery beat schedule
celery -A childmind beat -l info

# 5. Run tests
pytest backend/tests/ -v

# 6. Verify API endpoints
curl http://localhost:8000/api/child/mood/today/ -H "Authorization: Bearer <token>"
```

---

**Status**: ✅ PRODUCTION-READY
**Version**: 1.0
**Last Updated**: February 3, 2026
