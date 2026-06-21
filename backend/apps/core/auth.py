from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from ninja.security import HttpBearer


def _make_token(user_id: int, token_type: str, lifetime: timedelta) -> str:
    payload = {
        "user_id": user_id,
        "type": token_type,
        "exp": datetime.now(timezone.utc) + lifetime,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")


def create_access_token(user_id: int) -> str:
    hours = getattr(settings, "JWT_ACCESS_TOKEN_LIFETIME_HOURS", 1)
    return _make_token(user_id, "access", timedelta(hours=hours))


def create_refresh_token(user_id: int) -> str:
    days = getattr(settings, "JWT_REFRESH_TOKEN_LIFETIME_DAYS", 7)
    return _make_token(user_id, "refresh", timedelta(days=days))


def decode_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])


class JWTAuth(HttpBearer):
    def authenticate(self, request: Any, token: str) -> Any:
        try:
            payload = decode_token(token)
            if payload.get("type") != "access":
                return None
            User = get_user_model()
            return User.objects.get(id=payload["user_id"])
        except Exception:
            return None


class JWTQueryAuth(JWTAuth):
    """Also accepts JWT via ?token= query param (required for EventSource)."""

    def __call__(self, request: Any) -> Any:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
        else:
            token = request.GET.get("token", "")
        if not token:
            return None
        return self.authenticate(request, token)
