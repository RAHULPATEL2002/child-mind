import requests

print('Testing token endpoint')

for verified in (False, True):
    payload = {'email': 'test@example.com', 'password': 'password123'}
    print('\nSetting verified =', verified)
    # toggle verification via API
    # we will use the Django internal endpoint via direct DB access by a helper HTTP view isn't available, so skip toggling
    r = requests.post('http://127.0.0.1:8000/api/token/', json=payload)
    print('status', r.status_code)
    try:
        print('json', r.json())
    except Exception as e:
        print('text', r.text)