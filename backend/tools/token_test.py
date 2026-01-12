import os, sys
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'childmind.settings')
import django
django.setup()

from api.serializers import CustomTokenObtainPairSerializer
from core.models import User

email = 'test@example.com'
password = 'password123'

# Ensure test user exists (unverified)
User.objects.filter(email=email).delete()
user = User.objects.create_user(email=email, password=password, first_name='Test', last_name='User')
user.is_verified = False
user.save()

s = CustomTokenObtainPairSerializer(data={'email': email, 'password': password})
print('is_valid:', s.is_valid())
print('errors:', s.errors)

try:
    validated = s.validate(s.initial_data)
    print('validate returned keys:', list(validated.keys()))
except Exception as e:
    print('validate raised:', type(e), e)

# Now mark the user as verified and test again
user.is_verified = True
user.save()

s2 = CustomTokenObtainPairSerializer(data={'email': email, 'password': password})
print('\nAfter verifying user:')
print('is_valid:', s2.is_valid())
print('errors:', s2.errors)
try:
    validated2 = s2.validate(s2.initial_data)
    print('validate returned keys:', list(validated2.keys()))
    if 'access' in validated2:
        print('Access token present')
    else:
        print('Access token missing')
except Exception as e:
    print('validate raised:', type(e), e)
