from rest_framework.test import APITestCase, APIClient
from django.urls import reverse
from core.models import User


class AuthEndpointsTests(APITestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='user@example.com', password='pass', first_name='Test', last_name='User', role=User.Role.PARENT, is_verified=True
        )

    def test_token_endpoint_returns_json(self):
        url = reverse('token')
        response = self.client.post(url, {'email': 'user@example.com', 'password': 'pass'}, format='json')
        self.assertEqual(response.status_code, 200)
        content_type = response['Content-Type']
        self.assertTrue(content_type.startswith('application/json'))
        # should have access/refresh tokens
        self.assertIn('access', response.json())

    def test_register_returns_success_wrapper(self):
        url = reverse('user-register')
        payload = {
            'email': 'new@example.com',
            'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
            'first_name': 'New',
            'last_name': 'User',
            'role': User.Role.PARENT,
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        content_type = response['Content-Type']
        self.assertTrue(content_type.startswith('application/json'))
        data = response.json()
        self.assertTrue(data.get('success'))
        self.assertEqual(data.get('user', {}).get('email'), 'new@example.com')

    def test_register_duplicate_email_returns_error(self):
        url = reverse('user-register')
        payload = {
            'email': 'user@example.com',
            'password': 'AnotherPass1!',
            'password_confirm': 'AnotherPass1!',
            'first_name': 'Dup',
            'last_name': 'User',
            'role': User.Role.PARENT,
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, 400)
        data = response.json()
        self.assertFalse(data.get('success'))
        self.assertIn('email', data.get('errors', {}))

    def test_register_defaults_role_when_missing(self):
        url = reverse('user-register')
        payload = {
            'email': 'roleless@example.com',
            'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
            'first_name': 'Roleless',
            'last_name': 'User',
            # role omitted intentionally
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertTrue(data.get('success'))
        self.assertEqual(data.get('user', {}).get('role'), User.Role.PARENT)
