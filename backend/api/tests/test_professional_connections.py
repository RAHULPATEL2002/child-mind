from datetime import date

from django.utils import timezone
from rest_framework.test import APITestCase, APIClient

from core.models import Child, EmotionEntry, ProfessionalProfile, User


class ProfessionalConnectionFlowTests(APITestCase):
    def setUp(self):
        self.client = APIClient()

        self.parent = User.objects.create_user(
            email='parent_conn@example.com',
            password='pass',
            first_name='Parent',
            last_name='Conn',
            role=User.Role.PARENT,
            is_verified=True,
        )
        self.child_user = User.objects.create_user(
            email='child_conn@example.com',
            password='pass',
            first_name='Child',
            last_name='Conn',
            role=User.Role.CHILD,
            is_verified=True,
        )
        self.child = Child.objects.create(
            user=self.child_user,
            parent=self.parent,
            date_of_birth=date(2015, 4, 3),
            parental_consent=True,
            consent_date=timezone.now(),
            consent_signed_by=self.parent,
        )

        self.prof_user = User.objects.create_user(
            email='pro_conn@example.com',
            password='pass',
            first_name='Pro',
            last_name='Conn',
            role=User.Role.PROFESSIONAL,
            is_verified=True,
        )
        self.profile = ProfessionalProfile.objects.create(
            user=self.prof_user,
            credential_type=ProfessionalProfile.CredentialType.THERAPIST,
            license_state='CA',
            specialization='Child support',
            bio='Supportive professional bio.',
            qualification='LMFT',
            license_number='LIC-CONN-1',
            organization='ChildMind',
            years_of_experience=5,
            verification_status=ProfessionalProfile.VerificationStatus.APPROVED,
            is_active=True,
        )

        EmotionEntry.objects.create(
            child=self.child,
            emotion='calm',
            intensity=6,
            time_of_day='morning',
            notes='Routine day.',
        )

    def test_parent_can_request_connection_and_professional_can_accept(self):
        self.client.force_authenticate(user=self.parent)
        request_resp = self.client.post(
            '/api/professional/connect/',
            {
                'action': 'request',
                'child_id': str(self.child.id),
                'professional_id': str(self.profile.id),
            },
            format='json',
        )
        self.assertIn(request_resp.status_code, [200, 201])
        self.assertEqual(request_resp.data.get('status'), 'requested')
        connection_id = request_resp.data.get('id')
        self.assertIsNotNone(connection_id)

        self.client.force_authenticate(user=self.prof_user)
        accept_resp = self.client.post(
            '/api/professional/connect/',
            {
                'action': 'accept',
                'connection_id': connection_id,
            },
            format='json',
        )
        self.assertEqual(accept_resp.status_code, 200)
        self.assertEqual(accept_resp.data.get('status'), 'accepted')

        mine_resp = self.client.get('/api/professional/my-children/')
        self.assertEqual(mine_resp.status_code, 200)
        self.assertTrue(len(mine_resp.data) >= 1)

    def test_professional_analytics_requires_accepted_connection(self):
        self.client.force_authenticate(user=self.prof_user)
        denied = self.client.get(f'/api/dashboard/analytics/?child_id={self.child.id}')
        self.assertEqual(denied.status_code, 403)

        self.client.force_authenticate(user=self.parent)
        req = self.client.post(
            '/api/professional/connect/',
            {'action': 'request', 'child_id': str(self.child.id), 'professional_id': str(self.profile.id)},
            format='json',
        )

        self.client.force_authenticate(user=self.prof_user)
        self.client.post(
            '/api/professional/connect/',
            {'action': 'accept', 'connection_id': req.data.get('id')},
            format='json',
        )
        allowed = self.client.get(f'/api/dashboard/analytics/?child_id={self.child.id}')
        self.assertEqual(allowed.status_code, 200)

    def test_parent_reports_endpoints_available(self):
        self.client.force_authenticate(user=self.parent)
        dashboard = self.client.get(f'/api/parent/dashboard/?child_id={self.child.id}')
        weekly = self.client.get(f'/api/parent/weekly-report/?child_id={self.child.id}')
        monthly = self.client.get(f'/api/parent/monthly-report/?child_id={self.child.id}')
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(weekly.status_code, 200)
        self.assertEqual(monthly.status_code, 200)
