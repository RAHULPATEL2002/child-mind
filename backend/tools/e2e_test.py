import json
import uuid
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE='http://127.0.0.1:8000'

email=f"e2e+{uuid.uuid4().hex[:6]}@example.com"
password='StrongPass123'
print('Using', email)

headers = {'Content-Type': 'application/json'}

# helper
def post(path, payload):
    req = Request(BASE+path, data=json.dumps(payload).encode('utf-8'), headers=headers, method='POST')
    try:
        res = urlopen(req)
        return res.getcode(), res.read().decode('utf-8')
    except HTTPError as e:
        return e.code, e.read().decode('utf-8')

def get(path, headers_in=None):
    h = headers.copy()
    if headers_in:
        h.update(headers_in)
    req = Request(BASE+path, headers=h, method='GET')
    try:
        res = urlopen(req)
        return res.getcode(), res.read().decode('utf-8')
    except HTTPError as e:
        return e.code, e.read().decode('utf-8')

# Register
status, body = post('/api/users/register/', {
    'email': email,
    'password': password,
    'password_confirm': password,
    'first_name': 'E2E',
    'last_name': 'Test',
    'role': 'parent'
})
print('register:', status, body[:200])
if status not in (200,201):
    raise SystemExit('Register failed')

# Login
status, body = post('/api/token/', {'email': email, 'password': password})
print('token:', status, body[:200])
if status != 200:
    raise SystemExit('Token obtain failed')

access = json.loads(body).get('access')
status, body = get('/api/me/', headers_in={'Authorization': f'Bearer {access}'})
print('me:', status, body[:200])
if status != 200:
    raise SystemExit('Me fetch failed')

print('E2E success: registered, logged in, profile fetched')