import os

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "chess_site.settings")

django_application = get_asgi_application()

from chess_app.routing import websocket_urlpatterns
from chess_app.ws_auth import JWTWebSocketMiddleware

application = ProtocolTypeRouter(
    {
        "http": django_application,
        "websocket": AllowedHostsOriginValidator(
            AuthMiddlewareStack(
                JWTWebSocketMiddleware(URLRouter(websocket_urlpatterns))
            )
        ),
    }
)
