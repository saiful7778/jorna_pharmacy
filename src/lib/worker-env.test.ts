import { describe, expect, it } from "vitest";

import { getWorkerEnv, runWithWorkerEnv } from "./worker-env";

describe("worker env context", () => {
  it("is only visible inside the active handler", () => {
    const workerEnv = {} as Env;

    expect(getWorkerEnv()).toBeUndefined();
    runWithWorkerEnv(workerEnv, () => {
      expect(getWorkerEnv()).toBe(workerEnv);
    });
    expect(getWorkerEnv()).toBeUndefined();
  });
});
