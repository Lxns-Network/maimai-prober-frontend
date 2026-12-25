import * as Sentry from "@sentry/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatCaptchaErrorMessage, solveCaptcha } from "@/utils/captcha.ts";

vi.mock("@sentry/react", () => ({
  captureException: vi.fn(),
}));

type ErrorHandler = (event: {
  stopPropagation: () => void;
  detail?: { isCap?: boolean; code?: string; message?: string };
}) => void;

function createFakeCap(
  solveImpl: (dispatchError: (code: string, message: string) => void) => Promise<{ token: string }>,
) {
  const remove = vi.fn();
  const stopPropagation = vi.fn();

  class FakeCap {
    widget = { remove };
    private errorListeners: ErrorHandler[] = [];

    addEventListener(type: string, listener: ErrorHandler) {
      if (type === "error") {
        this.errorListeners.push(listener);
      }
    }

    solve() {
      return solveImpl((code, message) => {
        for (const listener of this.errorListeners) {
          listener({
            stopPropagation,
            detail: { isCap: true, code, message },
          });
        }
      });
    }
  }

  return { FakeCap, remove, stopPropagation };
}

beforeEach(() => {
  vi.stubGlobal("window", {
    location: new URL("https://maimai.lxns.net/login"),
  });
  vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("solveCaptcha", () => {
  it("returns token on success, removes widget, and restores CAP_CUSTOM_FETCH", async () => {
    const previousFetch = vi.fn();
    window.CAP_CUSTOM_FETCH = previousFetch;

    const { FakeCap, remove } = createFakeCap(async () => ({ token: "cap-token-123" }));
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).resolves.toBe("cap-token-123");
    expect(remove).toHaveBeenCalledTimes(1);
    expect(window.CAP_CUSTOM_FETCH).toBe(previousFetch);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("keeps the token when the widget reports invalid_expires after a successful redeem", async () => {
    const { FakeCap, remove, stopPropagation } = createFakeCap(async (dispatchError) => {
      dispatchError("invalid_expires", "Invalid expiration time");
      return { token: "cap-token-123" };
    });
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).resolves.toBe("cap-token-123");
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("treats network_error as a rejected challenge rather than a connection failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Rate limited" }), {
          status: 429,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const { FakeCap } = createFakeCap(async (dispatchError) => {
      await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/challenge", {
        method: "POST",
      });
      dispatchError("network_error", "Rate limited");
      throw Object.assign(new Error("Rate limited"), { code: "network_error" });
    });
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).rejects.toThrow("人机验证服务响应异常，请稍后重试");

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    const [, context] = vi.mocked(Sentry.captureException).mock.calls[0];
    expect(context).toMatchObject({
      fingerprint: ["captcha", "network_error"],
      tags: { captcha_code: "network_error", http_status: "429" },
    });
  });

  it("reports HTTP 522 HTML redeem response to Sentry and throws a friendly Chinese error", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ token: "challenge-token" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        )
        .mockResolvedValueOnce(
          new Response("<html>522 Connection timed out</html>", {
            status: 522,
            headers: { "content-type": "text/html; charset=UTF-8" },
          }),
        ),
    );

    const { FakeCap, remove, stopPropagation } = createFakeCap(async (dispatchError) => {
      await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/challenge", {
        method: "POST",
      });
      await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/redeem", {
        method: "POST",
      });
      dispatchError("redeem_failed", "Failed to parse server response");
      throw Object.assign(new Error("Failed to parse server response"), { code: "redeem_failed" });
    });
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).rejects.toThrow("人机验证服务响应异常，请稍后重试");

    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(window.CAP_CUSTOM_FETCH).toBeUndefined();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);

    const [capturedError, context] = vi.mocked(Sentry.captureException).mock.calls[0];
    expect(capturedError).toBeInstanceOf(Error);
    expect((capturedError as Error).message).toBe("Failed to parse server response");
    expect(context).toEqual({
      fingerprint: ["captcha", "redeem_failed"],
      tags: {
        component: "captcha",
        captcha_code: "redeem_failed",
        http_status: "522",
      },
      extra: {
        captchaCode: "redeem_failed",
        captchaMessage: "Failed to parse server response",
        response: {
          url: "https://cap.lxns.net/338a981468/redeem",
          status: 522,
          contentType: "text/html; charset=UTF-8",
        },
      },
    });
  });

  it("tags http_status when a 200 HTML response causes a redeem parse error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html>Captive Portal</html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
      ),
    );

    const { FakeCap } = createFakeCap(async (dispatchError) => {
      await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/redeem", {
        method: "POST",
      });
      dispatchError("solve_failed", "Failed to parse server response");
      throw new Error("Failed to parse server response");
    });
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).rejects.toThrow("人机验证服务响应异常，请稍后重试");

    const [, context] = vi.mocked(Sentry.captureException).mock.calls[0];
    expect(context).toMatchObject({
      tags: {
        component: "captcha",
        captcha_code: "solve_failed",
        http_status: "200",
      },
      extra: {
        response: {
          status: 200,
          contentType: "text/html",
        },
      },
    });
  });

  it("does not carry over stale challenge status on subsequent network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ token: "challenge-token" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        )
        .mockRejectedValueOnce(new TypeError("Load failed")),
    );

    const { FakeCap } = createFakeCap(async (dispatchError) => {
      await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/challenge", {
        method: "POST",
      });
      try {
        await window.CAP_CUSTOM_FETCH!("https://cap.lxns.net/338a981468/redeem", {
          method: "POST",
        });
      } catch {
        dispatchError("solve_failed", "Load failed (cap.lxns.net)");
      }
      throw new Error("Load failed (cap.lxns.net)");
    });
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    await expect(solveCaptcha()).rejects.toThrow("人机验证网络连接失败，请检查网络后重试");

    const [, context] = vi.mocked(Sentry.captureException).mock.calls[0];
    expect(context).toEqual({
      fingerprint: ["captcha", "solve_failed"],
      tags: {
        component: "captcha",
        captcha_code: "solve_failed",
      },
      extra: {
        captchaCode: "solve_failed",
        captchaMessage: "Load failed (cap.lxns.net)",
      },
    });
  });

  it("reports timeout errors and cleans up widget", async () => {
    vi.useFakeTimers();
    const { FakeCap, remove } = createFakeCap(() => new Promise(() => {}));
    (window as unknown as { Cap: unknown }).Cap = FakeCap;

    const pending = solveCaptcha();
    const assertion = expect(pending).rejects.toThrow("人机验证超时，请检查网络连接后重试");
    await vi.advanceTimersByTimeAsync(60000);
    await assertion;

    expect(remove).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ code: "timeout" }),
      expect.objectContaining({
        tags: {
          component: "captcha",
          captcha_code: "timeout",
        },
      }),
    );
  });

  it("reports script load failure and allows retry", async () => {
    const createdScripts: Array<{ src?: string; onload?: () => void; onerror?: () => void }> = [];
    vi.stubGlobal("document", {
      createElement: () => {
        const script: { src?: string; onload?: () => void; onerror?: () => void } = {};
        createdScripts.push(script);
        return script;
      },
      head: {
        appendChild: (script: { onerror?: () => void }) => {
          queueMicrotask(() => script.onerror?.());
        },
      },
    });

    await expect(solveCaptcha()).rejects.toThrow("人机验证资源加载失败，请检查网络连接后重试");
    expect(createdScripts).toHaveLength(1);

    await expect(solveCaptcha()).rejects.toThrow("人机验证资源加载失败，请检查网络连接后重试");
    expect(createdScripts).toHaveLength(2);
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ code: "script_load_failed" }),
      expect.objectContaining({
        tags: {
          component: "captcha",
          captcha_code: "script_load_failed",
        },
      }),
    );
  });
});

describe("formatCaptchaErrorMessage", () => {
  it("maps Cap error codes to user-friendly Chinese copy", () => {
    expect(formatCaptchaErrorMessage("invalid_solution", "Invalid solution")).toBe(
      "人机验证未通过，请重试",
    );
    expect(formatCaptchaErrorMessage("instr_blocked", "blocked")).toBe(
      "人机验证环境检查未通过，请关闭拦截插件或刷新页面后重试",
    );
    expect(formatCaptchaErrorMessage("worker_spawn_failed", "worker failed")).toBe(
      "当前浏览器环境不支持人机验证，请刷新页面或更换浏览器后重试",
    );
    expect(formatCaptchaErrorMessage("unknown", "unexpected")).toBe(
      "人机验证失败，请刷新页面后重试",
    );
  });
});
