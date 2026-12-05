import { strict as assert } from "assert";
import { retryWithBackoff } from "../src/misc";

describe("retryWithBackoff", () => {
  it("retries when HTTP 429 status is embedded in error message", async () => {
    let calls = 0;
    const res = await retryWithBackoff(
      async () => {
        calls++;
        if (calls < 3) {
          throw new Error("Request failed, status 429");
        }
        return "ok";
      },
      { baseDelay: 5, maxDelay: 20, maxRetries: 4 }
    );
    assert.equal(res, "ok");
    assert.equal(calls, 3);
  });

  it("retries transient network errors like Failed to fetch", async () => {
    let calls = 0;
    const res = await retryWithBackoff(
      async () => {
        calls++;
        if (calls < 2) {
          throw new TypeError("Failed to fetch");
        }
        return "recovered";
      },
      { baseDelay: 5, maxDelay: 20, maxRetries: 3 }
    );
    assert.equal(res, "recovered");
    assert.equal(calls, 2);
  });

  it("does not retry non-retryable 404 errors", async () => {
    let calls = 0;
    await assert.rejects(
      async () =>
        retryWithBackoff(
          async () => {
            calls++;
            const err: any = new Error("Not Found");
            err.status = 404;
            throw err;
          },
          { baseDelay: 5, maxDelay: 20, maxRetries: 3 }
        ),
      /Not Found/
    );
    assert.equal(calls, 1);
  });
});
