from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from django.urls import reverse
from core.models import User


VALID_GIF_1PX = (
    b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff!"
    b"\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00"
    b"\x00\x02\x02L\x01\x00;"
)


class ProfileEndpointTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email='test@example.com', password='testpass')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_update_profile_put(self):
        url = '/api/me/'
        payload = {'first_name': 'John', 'bio': 'A short bio'}
        resp = self.client.put(url, payload, format='json')
        self.assertEqual(resp.status_code, 200)
        self.assertIn('user', resp.data)
        self.assertEqual(resp.data['user']['first_name'], 'John')
        self.assertEqual(resp.data['user']['bio'], 'A short bio')

    def test_update_optional_profile_fields(self):
        url = '/api/me/'
        payload = {
            'gender': 'nonbinary',
            'date_of_birth': '2005-05-02',
            'favorite_color': 'Blue',
            'bio': 'Persistent bio'
        }
        resp = self.client.put(url, payload, format='json')
        self.assertEqual(resp.status_code, 200)
        self.assertIn('user', resp.data)
        u = resp.data['user']
        self.assertEqual(u.get('gender'), 'nonbinary')
        self.assertEqual(u.get('date_of_birth'), '2005-05-02')
        self.assertEqual(u.get('favorite_color'), 'Blue')
        self.assertEqual(u.get('bio'), 'Persistent bio')
        # ensure db persisted
        self.user.refresh_from_db()
        self.assertEqual(self.user.gender, 'nonbinary')
        self.assertEqual(str(self.user.date_of_birth), '2005-05-02')
        self.assertEqual(self.user.favorite_color, 'Blue')
        self.assertEqual(self.user.bio, 'Persistent bio')

    def test_profile_image_upload_returns_user(self):
        url = '/api/profile/upload/'
        image = SimpleUploadedFile('avatar.gif', VALID_GIF_1PX, content_type='image/gif')
        resp = self.client.post(url, {'profile_picture': image}, format='multipart')
        self.assertEqual(resp.status_code, 200)
        # Endpoint returns {"success": True, "user": <serialized_user>}
        self.assertIn('user', resp.data)
        user_data = resp.data['user']
        # User serializer should include profile_picture field (can be '' or URL)
        self.assertIn('profile_picture', user_data)
        # Refresh user from db and ensure profile_picture is set
        self.user.refresh_from_db()
        self.assertTrue(bool(self.user.profile_picture))

    def test_partial_profile_update_with_multipart(self):
        url = '/api/me/'
        image = SimpleUploadedFile('photo.gif', VALID_GIF_1PX, content_type='image/gif')
        resp = self.client.patch(url, {'profile_picture': image, 'bio': 'Multipart bio'}, format='multipart')
        self.assertEqual(resp.status_code, 200)
        u = resp.data
        self.assertEqual(u.get('bio'), 'Multipart bio')
        # Refresh and ensure saved
        self.user.refresh_from_db()
        self.assertTrue(bool(self.user.profile_picture))
        self.assertEqual(self.user.bio, 'Multipart bio')

    def test_profile_update_put_updates_fields(self):
        url = '/api/profile/update/'
        payload = {
            'gender': 'female',
            'favorite_color': 'Green',
            'bio': 'Updated bio',
            'date_of_birth': '1995-01-01'
        }
        resp = self.client.put(url, payload, format='json')
        self.assertEqual(resp.status_code, 200)
        self.assertIn('user', resp.data)
        u = resp.data['user']
        self.assertEqual(u.get('gender'), 'female')
        self.assertEqual(u.get('favorite_color'), 'Green')
        self.assertEqual(u.get('bio'), 'Updated bio')
        # Refresh and ensure saved
        self.user.refresh_from_db()
        self.assertEqual(self.user.gender, 'female')
        self.assertEqual(self.user.favorite_color, 'Green')
        self.assertEqual(self.user.bio, 'Updated bio')
        self.assertEqual(str(self.user.date_of_birth), '1995-01-01')
