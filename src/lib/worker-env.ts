import { AsyncLocalStorage } from "node:async_hooks";

const workerEnvContext = new AsyncLocalStorage<Env>();

export function getWorkerEnv(): Env | undefined {
  return workerEnvContext.getStore();
}

export function runWithWorkerEnv<T>(workerEnv: Env, fn: () => T): T {
  return workerEnvContext.run(workerEnv, fn);
}
