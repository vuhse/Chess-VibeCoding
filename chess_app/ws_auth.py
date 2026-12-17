from http.cookies import CookieError, SimpleCookie

from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken


@database_sync_to_async
def user_from_access_token(raw_token):
    try:
        token = AccessToken(raw_token)
        user = get_user_model().objects.get(pk=token["user_id"], is_active=True)
    except (TokenError, get_user_model().DoesNotExist, KeyError):
        return None
    return user


class JWTWebSocketMiddleware:
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if not scope.get("user") or not scope["user"].is_authenticated:
            cookie_header = next(
                (value.decode("latin1") for key, value in scope.get("headers", []) if key == b"cookie"),
                "",
            )
            cookies = SimpleCookie()
            try:
                cookies.load(cookie_header)
            except CookieError:
                cookies = SimpleCookie()
            access_cookie = cookies.get("chess_access")
            if access_cookie:
                user = await user_from_access_token(access_cookie.value)
                if user:
                    scope = {**scope, "user": user}
                else:
                    scope = {**scope, "user": AnonymousUser()}
        return await self.inner(scope, receive, send)
