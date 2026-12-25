import type { Cap as CapType, CapErrorCode } from "@cap.js/widget";
import * as Sentry from "@sentry/react";
import pakoInflateUrl from "pako/dist/pako_inflate.min.js?url";
import { CAPTCHA_ENDPOINT } from "@/main";

const CAP_WIDGET_URL = "https://cap.lxns.net/assets/widget.js?v=0.1.65";
const CAP_WASM_URL = "https://cap.lxns.net/assets/cap_wasm_bg.wasm";
const CAP_HASHWX_URL = "https://cap.lxns.net/assets/hashwx.wasm";
const CAP_SOLVE_TIMEOUT = 60000;

type CaptchaErrorCode = CapErrorCode | "script_load_failed" | "timeout";

interface CaptchaResponseContext {
  url: string;
  status: number;
  contentType: string | null;
}

interface RawCaptchaError extends Error {
  code: CaptchaErrorCode;
}

let scriptPromise: Promise<void> | null = null;

function createRawCaptchaError(code: CaptchaErrorCode, message: string): RawCaptchaError {
  return Object.assign(new Error(message), { code });
}

function normalizeCaptchaError(error: unknown): RawCaptchaError {
  if (error instanceof Error) {
    const maybeCode = (error as { code?: unknown }).code;
    const code: CaptchaErrorCode =
      typeof maybeCode === "string" && maybeCode.length > 0
        ? (maybeCode as CaptchaErrorCode)
        : "unknown";
    return Object.assign(error, { code });
  }
  return createRawCaptchaError("unknown", String(error));
}

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

export function formatCaptchaErrorMessage(code: CaptchaErrorCode, rawMessage: string): string {
  switch (code) {
    case "script_load_failed":
      return "人机验证资源加载失败，请检查网络连接后重试";
    case "timeout":
      return "人机验证超时，请检查网络连接后重试";
    case "redeem_failed":
    case "challenge_parse_error":
    case "network_error":
      return "人机验证服务响应异常，请稍后重试";
    case "wasm_load_failed":
      return "人机验证网络连接失败，请检查网络后重试";
    case "invalid_solution":
      return "人机验证未通过，请重试";
    case "instr_timeout":
    case "instr_blocked":
    case "instr_csp_blocked":
    case "instr_natives_tampered":
    case "instr_env_failed":
    case "instr_script_failed":
      return "人机验证环境检查未通过，请关闭拦截插件或刷新页面后重试";
    case "worker_spawn_failed":
    case "challenge_unsupported":
      return "当前浏览器环境不支持人机验证，请刷新页面或更换浏览器后重试";
    default:
      if (/failed to fetch|load failed|network/i.test(rawMessage)) {
        return "人机验证网络连接失败，请检查网络后重试";
      }
      if (/failed to parse/i.test(rawMessage)) {
        return "人机验证服务响应异常，请稍后重试";
      }
      return "人机验证失败，请刷新页面后重试";
  }
}

function reportCaptchaError(
  rawError: RawCaptchaError,
  lastResponse: CaptchaResponseContext | null,
): void {
  const shouldTagHttpStatus =
    lastResponse !== null &&
    (lastResponse.status >= 400 ||
      rawError.code === "redeem_failed" ||
      rawError.code === "challenge_parse_error" ||
      rawError.code === "network_error" ||
      rawError.code === "invalid_solution" ||
      /failed to parse/i.test(rawError.message));

  Sentry.captureException(rawError, {
    fingerprint: ["captcha", rawError.code],
    tags: {
      component: "captcha",
      captcha_code: rawError.code,
      ...(shouldTagHttpStatus ? { http_status: String(lastResponse.status) } : {}),
    },
    extra: {
      captchaCode: rawError.code,
      captchaMessage: rawError.message,
      ...(lastResponse ? { response: lastResponse } : {}),
    },
  });
}

function loadCapScript(): Promise<void> {
  if (window.Cap) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    // The widget prefetches its wasm as soon as it runs and otherwise defaults to jsDelivr.
    window.CAP_CUSTOM_WASM_URL = CAP_WASM_URL;
    window.CAP_CUSTOM_HASHWX_URL = CAP_HASHWX_URL;
    window.CAP_PAKO_URL = new URL(pakoInflateUrl, window.location.origin).href;
    const script = document.createElement("script");
    script.src = CAP_WIDGET_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(createRawCaptchaError("script_load_failed", `Failed to load ${CAP_WIDGET_URL}`));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * 执行一次无感 Cap 人机验证并返回校验 token。
 * 失败时会把原始错误及最近一次验证接口响应上报到 Sentry，并抛出面向用户的中文提示错误。
 */
export async function solveCaptcha(): Promise<string> {
  const previousCustomFetch = window.CAP_CUSTOM_FETCH;
  let lastResponse: CaptchaResponseContext | null = null;
  let cap: CapType | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    await loadCapScript();
    const baseFetch = previousCustomFetch ?? globalThis.fetch.bind(globalThis);
    window.CAP_CUSTOM_FETCH = async (input, init) => {
      lastResponse = null;
      const response = await baseFetch(input, init);
      lastResponse = {
        url: getRequestUrl(input),
        status: response.status,
        contentType: response.headers.get("content-type"),
      };
      return response;
    };

    const Cap = window.Cap as typeof CapType;
    const instance = new Cap({
      apiEndpoint: CAPTCHA_ENDPOINT,
      ...(!navigator.hardwareConcurrency && { "data-cap-worker-count": "4" }),
    });
    cap = instance;

    const errorPromise = new Promise<never>((_, reject) => {
      instance.addEventListener("error", (event) => {
        event.stopPropagation();
        // The widget checks expiry against the local clock and still resolves with a valid token.
        if (event.detail?.code === "invalid_expires") return;
        reject(
          createRawCaptchaError(
            event.detail?.code || "unknown",
            event.detail?.message || "Unknown Cap error",
          ),
        );
      });
    });

    const solvePromise = instance.solve();
    solvePromise.catch(() => {});

    const result = await Promise.race([
      errorPromise,
      solvePromise,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () =>
            reject(
              createRawCaptchaError("timeout", `Cap solve timed out after ${CAP_SOLVE_TIMEOUT}ms`),
            ),
          CAP_SOLVE_TIMEOUT,
        );
      }),
    ]);
    return result.token;
  } catch (error) {
    const rawError = normalizeCaptchaError(error);
    reportCaptchaError(rawError, lastResponse);
    throw new Error(formatCaptchaErrorMessage(rawError.code, rawError.message));
  } finally {
    clearTimeout(timeoutId);
    window.CAP_CUSTOM_FETCH = previousCustomFetch;
    try {
      cap?.widget?.remove?.();
    } catch (removeError) {
      console.error("Failed to remove cap widget:", removeError);
    }
  }
}
