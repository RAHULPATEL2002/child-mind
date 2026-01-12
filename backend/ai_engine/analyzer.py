"""
AI-powered analysis engine for emotional and behavioral pattern detection.
"""
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from collections import Counter
from django.utils import timezone
from core.models import Child, EmotionEntry, Alert, Recommendation


class EmotionAnalyzer:
    """Analyzes emotional patterns and generates insights."""
    
    EMOTION_WEIGHTS = {
        'happy': 1.0,
        'excited': 0.9,
        'proud': 0.8,
        'calm': 0.7,
        'confused': -0.3,
        'worried': -0.5,
        'tired': -0.4,
        'frustrated': -0.6,
        'sad': -0.8,
        'anxious': -0.7,
        'angry': -0.9,
        'lonely': -0.8,
    }
    
    def __init__(self, child: Child):
        self.child = child
    
    def analyze_emotion_trends(self, days: int = 30) -> Dict:
        """Analyze emotion trends over specified days."""
        end_date = timezone.now()
        start_date = end_date - timedelta(days=days)
        
        entries = EmotionEntry.objects.filter(
            child=self.child,
            created_at__gte=start_date,
            created_at__lte=end_date
        ).order_by('created_at')
        
        if not entries.exists():
            return {
                'status': 'insufficient_data',
                'message': 'Not enough data for analysis'
            }
        
        # Convert to DataFrame
        data = []
        for entry in entries:
            data.append({
                'date': entry.created_at.date(),
                'emotion': entry.emotion,
                'intensity': entry.intensity,
                'time_of_day': entry.time_of_day,
                'weighted_score': self.EMOTION_WEIGHTS.get(entry.emotion, 0) * entry.intensity
            })
        
        df = pd.DataFrame(data)
        
        # Calculate trends
        emotion_counts = df['emotion'].value_counts().to_dict()
        avg_intensity = df['intensity'].mean()
        avg_weighted_score = df['weighted_score'].mean()
        
        # Daily trends
        daily_scores = df.groupby('date')['weighted_score'].mean()
        trend_direction = 'stable'
        if len(daily_scores) > 1:
            recent_avg = daily_scores.tail(7).mean() if len(daily_scores) >= 7 else daily_scores.tail(len(daily_scores)).mean()
            earlier_avg = daily_scores.head(7).mean() if len(daily_scores) >= 7 else daily_scores.head(len(daily_scores)).mean()
            if recent_avg > earlier_avg + 0.5:
                trend_direction = 'improving'
            elif recent_avg < earlier_avg - 0.5:
                trend_direction = 'declining'
        
        # Time of day patterns
        time_patterns = df.groupby('time_of_day')['weighted_score'].mean().to_dict()
        
        # Most common emotions
        dominant_emotion = emotion_counts.most_common(1)[0][0] if emotion_counts else None
        
        return {
            'status': 'success',
            'period_days': days,
            'total_entries': len(df),
            'emotion_distribution': emotion_counts,
            'average_intensity': round(avg_intensity, 2),
            'average_wellbeing_score': round(avg_weighted_score, 2),
            'trend_direction': trend_direction,
            'time_of_day_patterns': time_patterns,
            'dominant_emotion': dominant_emotion,
            'analysis_date': timezone.now().isoformat()
        }
    
    def detect_patterns(self) -> List[Dict]:
        """Detect concerning patterns and generate alerts."""
        patterns = []
        end_date = timezone.now()
        start_date = end_date - timedelta(days=14)
        
        entries = EmotionEntry.objects.filter(
            child=self.child,
            created_at__gte=start_date
        ).order_by('created_at')
        
        if entries.count() < 5:
            return patterns
        
        # Pattern 1: Consistent negative emotions
        recent_entries = entries.filter(created_at__gte=start_date)
        negative_emotions = ['sad', 'anxious', 'angry', 'lonely', 'frustrated']
        negative_count = recent_entries.filter(emotion__in=negative_emotions).count()
        total_count = recent_entries.count()
        
        if total_count > 0 and (negative_count / total_count) > 0.7:
            patterns.append({
                'type': 'emotional_pattern',
                'severity': 'high',
                'title': 'High Frequency of Negative Emotions',
                'description': f'Over 70% of recent entries show negative emotions. This pattern may indicate the child needs additional support.',
                'recommendation': 'Consider discussing these patterns with a mental health professional or educator.'
            })
        
        # Pattern 2: Intensity spikes
        intensities = [e.intensity for e in recent_entries]
        if len(intensities) > 3:
            avg_intensity = np.mean(intensities)
            std_intensity = np.std(intensities)
            high_intensity_entries = [e for e in recent_entries if e.intensity > avg_intensity + 2 * std_intensity]
            
            if len(high_intensity_entries) > 2:
                patterns.append({
                    'type': 'intensity_spike',
                    'severity': 'medium',
                    'title': 'Unusual Emotional Intensity',
                    'description': 'Several entries show unusually high emotional intensity.',
                    'recommendation': 'Monitor these patterns and provide additional support during high-intensity moments.'
                })
        
        # Pattern 3: Missing entries
        expected_entries = 14 * 3  # 3 entries per day for 14 days
        if total_count < expected_entries * 0.5:  # Less than 50% of expected
            patterns.append({
                'type': 'missing_entries',
                'severity': 'low',
                'title': 'Incomplete Emotion Tracking',
                'description': 'Fewer emotion entries than expected. Regular tracking helps identify patterns.',
                'recommendation': 'Encourage more frequent emotion check-ins.'
            })
        
        # Pattern 4: Time-of-day patterns
        morning_entries = recent_entries.filter(time_of_day='morning')
        if morning_entries.exists():
            morning_negative = morning_entries.filter(emotion__in=negative_emotions).count()
            if morning_negative / morning_entries.count() > 0.6:
                patterns.append({
                    'type': 'behavioral_change',
                    'severity': 'medium',
                    'title': 'Morning Emotional Patterns',
                    'description': 'Negative emotions are more common in the morning.',
                    'recommendation': 'Consider morning routines or activities that might help improve mood.'
                })
        
        return patterns
    
    def generate_recommendations(self, analysis_data: Dict) -> List[Dict]:
        """Generate evidence-based recommendations based on analysis."""
        recommendations = []
        
        if analysis_data.get('status') != 'success':
            return recommendations
        
        trend = analysis_data.get('trend_direction')
        dominant_emotion = analysis_data.get('dominant_emotion')
        avg_score = analysis_data.get('average_wellbeing_score', 0)
        
        # Trend-based recommendations
        if trend == 'declining':
            recommendations.append({
                'title': 'Support During Difficult Period',
                'description': 'Emotional patterns show a declining trend. Consider increasing support and checking in more frequently.',
                'category': 'support',
                'evidence_based': True,
                'source': 'ChildMind AI Analysis'
            })
        
        # Emotion-specific recommendations
        if dominant_emotion in ['anxious', 'worried']:
            recommendations.append({
                'title': 'Anxiety Management Strategies',
                'description': 'Try deep breathing exercises, mindfulness activities, or creating a worry box where children can write down concerns.',
                'category': 'coping_strategy',
                'evidence_based': True,
                'source': 'Evidence-based anxiety interventions for children'
            })
        
        if dominant_emotion in ['sad', 'lonely']:
            recommendations.append({
                'title': 'Social Connection Activities',
                'description': 'Encourage social activities, playdates, or joining clubs that match the child\'s interests.',
                'category': 'activity',
                'evidence_based': True,
                'source': 'Social connection research'
            })
        
        if dominant_emotion == 'angry':
            recommendations.append({
                'title': 'Anger Management Techniques',
                'description': 'Practice identifying triggers, use "time-in" instead of time-out, and teach emotional regulation skills.',
                'category': 'coping_strategy',
                'evidence_based': True,
                'source': 'Anger management for children'
            })
        
        # General wellbeing recommendations
        if avg_score < -2:
            recommendations.append({
                'title': 'Professional Support Consideration',
                'description': 'Consider consulting with a mental health professional for additional support and guidance.',
                'category': 'resource',
                'evidence_based': True,
                'source': 'ChildMind Professional Network'
            })
        
        return recommendations


class PatternDetector:
    """Detects behavioral and emotional patterns."""
    
    @staticmethod
    def analyze_child(child: Child) -> Dict:
        """Comprehensive analysis for a child."""
        analyzer = EmotionAnalyzer(child)
        
        # Get trend analysis
        trends = analyzer.analyze_emotion_trends(days=30)
        
        # Detect patterns
        patterns = analyzer.detect_patterns()
        
        # Generate recommendations
        recommendations = analyzer.generate_recommendations(trends)
        
        return {
            'child_id': str(child.id),
            'analysis_date': timezone.now().isoformat(),
            'trends': trends,
            'patterns': patterns,
            'recommendations': recommendations
        }
    
    @staticmethod
    def create_alerts_from_patterns(child: Child, patterns: List[Dict]):
        """Create Alert objects from detected patterns."""
        alerts_created = []
        
        for pattern in patterns:
            # Check if similar alert already exists
            existing = Alert.objects.filter(
                child=child,
                alert_type=pattern['type'],
                is_read=False,
                created_at__gte=timezone.now() - timedelta(days=7)
            ).exists()
            
            if not existing:
                alert = Alert.objects.create(
                    child=child,
                    alert_type=pattern['type'],
                    severity=pattern['severity'],
                    title=pattern['title'],
                    message=pattern['description']
                )
                alerts_created.append(alert)
        
        return alerts_created
    
    @staticmethod
    def create_recommendations_from_analysis(child: Child, recommendations: List[Dict]):
        """Create Recommendation objects from analysis."""
        recs_created = []
        
        for rec_data in recommendations:
            # Check if similar recommendation already exists
            existing = Recommendation.objects.filter(
                child=child,
                title=rec_data['title'],
                is_applied=False,
                created_at__gte=timezone.now() - timedelta(days=30)
            ).exists()
            
            if not existing:
                rec = Recommendation.objects.create(
                    child=child,
                    title=rec_data['title'],
                    description=rec_data['description'],
                    category=rec_data['category'],
                    evidence_based=rec_data.get('evidence_based', True),
                    source=rec_data.get('source', '')
                )
                recs_created.append(rec)
        
        return recs_created






