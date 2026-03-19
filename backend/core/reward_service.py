"""
Reward evaluation and management service.
Handles badge criteria checking and reward state transitions.
"""
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Q
from core.models import Reward, EmotionEntry, GameSession, Child


class RewardService:
    """Service for evaluating and managing rewards."""
    
    # Reward definitions with criteria
    REWARD_DEFINITIONS = {
        'first_mood_check': {
            'title': 'First Mood Check',
            'description': 'Logged your first mood entry',
            'icon': '😊',
            'type': 'badge',
        },
        'streak_3_days': {
            'title': '3-Day Streak',
            'description': 'Logged moods for 3 days in a row',
            'icon': '🔥',
            'type': 'badge',
        },
        'calm_master': {
            'title': 'Calm Master',
            'description': 'Logged 5 calm moods',
            'icon': '🧘',
            'type': 'badge',
        },
        'game_explorer': {
            'title': 'Game Explorer',
            'description': 'Played 4 unique games',
            'icon': '🎮',
            'type': 'badge',
        },
        'streak_7_days': {
            'title': '7-Day Champion',
            'description': 'Logged moods for 7 days straight',
            'icon': '👑',
            'type': 'badge',
        },
        'breathing_master': {
            'title': 'Breathing Master',
            'description': 'Completed 10 breathing exercises',
            'icon': '💨',
            'type': 'badge',
        },
    }
    
    @staticmethod
    def evaluate_rewards_for_child(child: Child):
        """Evaluate all possible rewards for a child and update their reward status."""
        
        for reward_key, reward_def in RewardService.REWARD_DEFINITIONS.items():
            # Check if reward already exists for this child
            reward, created = Reward.objects.get_or_create(
                child=child,
                key=reward_key,
                reward_type=Reward.RewardType.BADGE,
                defaults={'metadata': reward_def}
            )
            
            # Update metadata if reward already exists
            if not created:
                reward.metadata = reward_def
                reward.save()
            
            # Only evaluate unclaimed rewards
            if not reward.claimed_at:
                # Check if reward criteria are met
                is_eligible = RewardService._check_reward_eligibility(child, reward_key)
                
                # If already earned, keep as is
                # If becomes eligible and not yet marked, system will return in "earned" state
        
        return child.rewards.all()
    
    @staticmethod
    def _check_reward_eligibility(child: Child, reward_key: str) -> bool:
        """Check if child is eligible for a specific reward."""
        
        if reward_key == 'first_mood_check':
            return EmotionEntry.objects.filter(child=child).exists()
        
        elif reward_key == 'streak_3_days':
            return RewardService._check_consecutive_days(child, 3)
        
        elif reward_key == 'streak_7_days':
            return RewardService._check_consecutive_days(child, 7)
        
        elif reward_key == 'calm_master':
            calm_count = EmotionEntry.objects.filter(
                child=child,
                emotion__in=['calm', 'neutral']
            ).count()
            return calm_count >= 5
        
        elif reward_key == 'game_explorer':
            unique_games = GameSession.objects.filter(
                child=child
            ).values('game_key').distinct().count()
            return unique_games >= 4
        
        elif reward_key == 'breathing_master':
            breathing_sessions = GameSession.objects.filter(
                child=child,
                game_key='breathing_game'
            ).count()
            return breathing_sessions >= 10
        
        return False
    
    @staticmethod
    def _check_consecutive_days(child: Child, num_days: int) -> bool:
        """Check if child has logged moods for consecutive days."""
        today = timezone.now().date()
        
        # Get unique dates with mood entries (last num_days + 1 for buffer)
        dates_with_entries = set(
            EmotionEntry.objects
            .filter(child=child, created_at__gte=today - timedelta(days=num_days + 1))
            .dates('created_at', 'day')
        )
        
        if len(dates_with_entries) < num_days:
            return False
        
        # Check for consecutive days
        sorted_dates = sorted(dates_with_entries, reverse=True)
        
        for i in range(len(sorted_dates) - num_days + 1):
            consecutive = True
            for j in range(num_days):
                expected_date = today - timedelta(days=j)
                if sorted_dates[i + j] != expected_date:
                    consecutive = False
                    break
            if consecutive:
                return True
        
        return False
    
    @staticmethod
    def get_reward_status(reward: Reward) -> str:
        """Determine reward status: locked, earned, or claimed."""
        if reward.claimed_at:
            return 'claimed'
        
        # Check eligibility
        is_eligible = RewardService._check_reward_eligibility(reward.child, reward.key)
        if is_eligible:
            return 'earned'
        
        return 'locked'
    
    @staticmethod
    def claim_reward(reward: Reward) -> bool:
        """Claim a reward if it's eligible."""
        status = RewardService.get_reward_status(reward)
        
        if status != 'earned':
            return False
        
        # Mark as claimed
        reward.claimed_at = timezone.now()
        reward.save(update_fields=['claimed_at'])
        return True
