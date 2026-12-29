import type { DatabaseType } from "#/db/clients/drizzle-client";
import type { LoggerType } from "#/logger/logger";

import { MailQueueProcessor } from "./consumer/mailQueue.consumer";
import type { MailQueueBatchLike } from "./consumer/mailQueue.consumer";
import { createMailTransport } from "./transport/mailTransport.factory";
import type { MailTransportConfig } from "./transport/mailTransport.factory";

export interface MailQueueBinding {
  handleBatch: (batch: MailQueueBatchLike) => Promise<void>;
}

export function bindMailQueue({
  db,
  logger,
  mailTransportConfig,
}: {
  db: DatabaseType;
  logger: LoggerType;
  mailTransportConfig: MailTransportConfig;
}): MailQueueBinding {
  return new MailQueueProcessor(
    db,
    createMailTransport(mailTransportConfig),
    logger
  );
}
