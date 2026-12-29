import * as Sentry from "@sentry/cloudflare";
import { wrapFetchWithSentry } from "@sentry/tanstackstart-react";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { isRateLimited } from "#/lib/rate-limit";
import { withSecurityHeaders } from "#/lib/security-headers";

import { getDb } from "./lib/db.server";
import { env } from "./lib/env";
import { log, queueLog } from "./lib/logger.server";
import { runWithRequestId } from "./lib/request-context";
import { sentryDataCollection } from "./lib/sentry-config";
import { runWithWorkerEnv } from "./lib/worker-env";
import { bindMailQueue } from "./mail";

const serverEntry = createServerEntry({
  async fetch(req) {
    if (await isRateLimited(req)) {
      return withSecurityHeaders(
        new Response("Too many requests\n", {
          status: 429,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Retry-After": "60",
          },
        })
      );
    }

    const response = await handler.fetch(req);
    return withSecurityHeaders(response);
  },
});

const QUEUES = new Set(["mail-queue", "mail-queue-staging"]);

const worker = {
  fetch(request, workerEnv) {
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();
    const path = new URL(request.url).pathname;

    return runWithRequestId(requestId, () =>
      runWithWorkerEnv(workerEnv, async () => {
        try {
          const response = await serverEntry.fetch(request);
          log.info("request.completed", {
            method: request.method,
            path,
            status: response.status,
            durationMs: Date.now() - startedAt,
          });
          return response;
        } catch (error) {
          log.error("request.failed", {
            method: request.method,
            path,
            durationMs: Date.now() - startedAt,
            error,
          });
          throw error;
        }
      })
    );
  },
  async queue(batch, workerEnv): Promise<void> {
    await runWithWorkerEnv(workerEnv, async () => {
      if (!QUEUES.has(batch.queue)) {
        queueLog.warn("queue.unknown", { queue: batch.queue });
        return;
      }

      await bindMailQueue({
        db: getDb(),
        logger: queueLog,
        mailTransportConfig: {
          user: env.MAIL_USER,
          pass: env.MAIL_PASS,
        },
      }).handleBatch(batch);
    });
  },
} satisfies ExportedHandler<Env>;

wrapFetchWithSentry(
  worker as unknown as Parameters<typeof wrapFetchWithSentry>[0]
);

export default Sentry.withSentry((workerEnv) => {
  if (!workerEnv.SENTRY_DSN) return undefined;

  return {
    dsn: workerEnv.SENTRY_DSN,
    tracesSampleRate: 0.1,
    dataCollection: sentryDataCollection,
  };
}, worker);
