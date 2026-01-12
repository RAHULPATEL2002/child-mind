from rest_framework.test import APITestCase, APIClient
from django.urls import reverse
from core.models import User, Child, GameSession, Reward, AIEmotionLog
from django.utils import timezone


class GameEndpointsTests(APITestCase):
    def setUp(self):
        self.client = APIClient()
        # Create parent
        self.parent = User.objects.create_user(email='parent@example.com', password='pass', first_name='Parent', last_name='One', role=User.Role.PARENT)
        # Create child user and profile
        self.child_user = User.objects.create_user(email='child@example.com', password='pass', first_name='Child', last_name='One', role=User.Role.CHILD)
        self.child = Child.objects.create(user=self.child_user, parent=self.parent, date_of_birth='2012-01-01')

    def test_create_game_session_as_child(self):
        self.client.force_authenticate(user=self.child_user)
        url = reverse('game-session-list')
        data = {'game_key': 'memory_match', 'score': 150, 'duration_seconds': 60}
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(GameSession.objects.count(), 1)
        session = GameSession.objects.first()
        self.assertEqual(session.child, self.child)
        self.assertEqual(session.game_key, 'memory_match')
        self.assertEqual(session.score, 150)

    def test_claim_reward(self):
        # Create a reward for the child (unclaimed)
        reward = Reward.objects.create(child=self.child, reward_type=Reward.RewardType.BADGE, key='streak_7_days')
        self.client.force_authenticate(user=self.child_user)
        url = reverse('reward-claim', kwargs={'pk': str(reward.id)})
        response = self.client.post(url, format='json')
        self.assertEqual(response.status_code, 200)
        reward.refresh_from_db()
        self.assertIsNotNone(reward.claimed_at)

    def test_create_reward_as_child(self):
        self.client.force_authenticate(user=self.child_user)
        url = reverse('reward-list')
        data = {'reward_type': Reward.RewardType.BADGE, 'key': 'first_mood'}
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Reward.objects.filter(child=self.child, key='first_mood').count(), 1)

    def test_create_ai_emotion_log(self):
        self.client.force_authenticate(user=self.child_user)
        url = reverse('ai-emotion-log-list')
        data = {'detected_emotion': 'happy', 'confidence': 0.92, 'input_text': 'I had a good day', 'matches': ['good', 'happy']}
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(AIEmotionLog.objects.count(), 1)
        log = AIEmotionLog.objects.first()
        self.assertEqual(log.detected_emotion, 'happy')
        self.assertAlmostEqual(log.confidence, 0.92, places=2)
