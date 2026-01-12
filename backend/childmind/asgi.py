"""
ASGI config for ChildMind project.
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'childmind.settings')

application = get_asgi_application()






