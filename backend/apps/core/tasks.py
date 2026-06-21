import time
from typing import Any

from celery import shared_task
from celery.utils.log import get_task_logger

logger = get_task_logger(__name__)

STEPS = 5


@shared_task(bind=True)  # type: ignore[untyped-decorator]
def run_long_job(self: Any, steps: int = STEPS) -> dict[str, Any]:
    for i in range(1, steps + 1):
        time.sleep(1)
        self.update_state(
            state="PROGRESS",
            meta={"current": i, "total": steps},
        )
        logger.info("step %d/%d", i, steps)
    return {"current": steps, "total": steps, "status": "done"}
