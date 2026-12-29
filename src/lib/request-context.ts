import { AsyncLocalStorage } from "node:async_hooks";

interface RequestContext {
  requestId: string;
}

const requestContext = new AsyncLocalStorage<RequestContext>();

export function getRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

export function runWithRequestId<T>(requestId: string, fn: () => T): T {
  return requestContext.run({ requestId }, fn);
}

export function runWithOptionalRequestId<T>(
  requestId: string | undefined,
  fn: () => T
): T {
  return requestId ? runWithRequestId(requestId, fn) : fn();
}
