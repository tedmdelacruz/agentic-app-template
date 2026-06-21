import asyncio
import json
from typing import Any, AsyncGenerator

from celery.result import AsyncResult
from django.contrib.auth import authenticate as django_authenticate
from django.http import StreamingHttpResponse
from ninja import NinjaAPI, Schema
from ninja.errors import HttpError

from apps.core.auth import (
    JWTAuth,
    JWTQueryAuth,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from apps.core.models import Job
from apps.core.tasks import run_long_job

api = NinjaAPI(title="App API")



class TokenIn(Schema):
    username: str
    password: str


class TokenOut(Schema):
    access: str
    refresh: str


class RefreshIn(Schema):
    refresh: str


class RefreshOut(Schema):
    access: str


class UserOut(Schema):
    id: int
    username: str
    email: str


class JobOut(Schema):
    task_id: str


class StatusOut(Schema):
    task_id: str
    state: str
    meta: dict[str, Any] | None = None



@api.post("/token/pair", response=TokenOut, tags=["auth"])
def obtain_token_pair(request: Any, data: TokenIn) -> dict[str, str]:
    user = django_authenticate(request, username=data.username, password=data.password)
    if not user:
        raise HttpError(401, "Invalid credentials")
    return {
        "access": create_access_token(user.id),
        "refresh": create_refresh_token(user.id),
    }


@api.post("/token/refresh", response=RefreshOut, tags=["auth"])
def refresh_token(request: Any, data: RefreshIn) -> dict[str, str]:
    try:
        payload = decode_token(data.refresh)
        if payload.get("type") != "refresh":
            raise HttpError(401, "Invalid token type")
        return {"access": create_access_token(payload["user_id"])}
    except HttpError:
        raise
    except Exception:
        raise HttpError(401, "Invalid or expired refresh token")


@api.get("/me", auth=JWTAuth(), response=UserOut, tags=["auth"])
def get_me(request: Any) -> Any:
    return request.auth



@api.post("/jobs", auth=JWTAuth(), response=JobOut, tags=["jobs"])
def enqueue_job(request: Any) -> dict[str, str]:
    result = run_long_job.delay()
    Job.objects.create(task_id=result.id)
    return {"task_id": result.id}


@api.get("/jobs/{task_id}", auth=JWTAuth(), response=StatusOut, tags=["jobs"])
def job_status(request: Any, task_id: str) -> dict[str, Any]:
    result = AsyncResult(task_id)
    meta = None
    if result.state in ("PROGRESS", "SUCCESS"):
        meta = result.info if isinstance(result.info, dict) else None
    return {"task_id": task_id, "state": result.state, "meta": meta}


async def _sse_stream(task_id: str) -> AsyncGenerator[str, None]:
    while True:
        result = AsyncResult(task_id)
        state = result.state
        info: dict[str, Any] | None = (
            result.info if isinstance(result.info, dict) and state in ("PROGRESS", "SUCCESS") else None
        )
        payload = json.dumps({"task_id": task_id, "state": state, "meta": info})
        yield f"data: {payload}\n\n"
        if state in ("SUCCESS", "FAILURE", "REVOKED"):
            break
        await asyncio.sleep(0.5)


@api.get("/jobs/{task_id}/stream", auth=JWTQueryAuth(), tags=["jobs"])
def job_stream(request: Any, task_id: str) -> StreamingHttpResponse:
    response = StreamingHttpResponse(
        _sse_stream(task_id),
        content_type="text/event-stream",
    )
    response["Cache-Control"] = "no-cache"
    response["X-Accel-Buffering"] = "no"
    return response
