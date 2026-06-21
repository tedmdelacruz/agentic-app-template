import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createJobStream, startJob, type JobStatus } from "../../api/client";

export const Route = createFileRoute("/_authenticated/app")({
  component: AppPage,
});

const STATE_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "secondary",
  STARTED: "outline",
  PROGRESS: "outline",
  SUCCESS: "default",
  FAILURE: "destructive",
};

function AppPage() {
  const [status, setStatus] = useState<JobStatus | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const { mutate: enqueue, isPending } = useMutation({
    mutationFn: startJob,
    onSuccess: ({ task_id }) => {
      setStatus(null);
      esRef.current?.close();
      const es = createJobStream(task_id);
      esRef.current = es;
      es.onmessage = (e: MessageEvent<string>) => {
        const data = JSON.parse(e.data) as JobStatus;
        setStatus(data);
        if (data.state === "SUCCESS" || data.state === "FAILURE") {
          es.close();
        }
      };
      es.onerror = () => es.close();
    },
  });

  useEffect(() => () => esRef.current?.close(), []);

  const progress = status?.meta
    ? Math.round((status.meta.current / status.meta.total) * 100)
    : status?.state === "SUCCESS"
      ? 100
      : 0;

  const isRunning = !!status && !["SUCCESS", "FAILURE", "REVOKED"].includes(status.state);
  const isDone = status?.state === "SUCCESS" || status?.state === "FAILURE";

  return (
    <div className="flex flex-1 items-start justify-center px-6 py-16">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Job runner</CardTitle>
          <CardDescription>
            Start a background job and watch it stream progress in real time.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {status && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Status</span>
                <Badge variant={STATE_VARIANT[status.state] ?? "outline"}>
                  {status.state}
                </Badge>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progress</span>
                  {status.meta && (
                    <span>
                      {status.meta.current} / {status.meta.total}
                    </span>
                  )}
                </div>
                <Progress value={progress} />
              </div>
            </>
          )}
        </CardContent>

        <CardFooter>
          <Button
            onClick={() => enqueue()}
            disabled={isPending || isRunning}
            className="w-full"
          >
            {isPending || isRunning ? "Running…" : isDone ? "Run again" : "Start job"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
