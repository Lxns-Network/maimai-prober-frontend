import type { Cap as CapType } from "@cap.js/widget";
import pakoInflateUrl from "pako/dist/pako_inflate.min.js?url";
import { CAPTCHA_ENDPOINT } from "@/main";

const CAP_WIDGET_URL = "https://cap.lxns.net/assets/widget.js?v=0.1.65";
const CAP_WASM_URL = "https://cap.lxns.net/assets/cap_wasm_bg.wasm";
const CAP_HASHWX_URL = "https://cap.lxns.net/assets/hashwx.wasm";
const CAP_SOLVE_TIMEOUT = 60000;

let scriptPromise: Promise<void> | null = null;

function loadCapScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (window.Cap) {
      resolve();
      return;
    }
    // The widget prefetches its wasm as soon as it runs and otherwise defaults to jsDelivr.
    window.CAP_CUSTOM_WASM_URL = CAP_WASM_URL;
    window.CAP_CUSTOM_HASHWX_URL = CAP_HASHWX_URL;
    window.CAP_PAKO_URL = new URL(pakoInflateUrl, window.location.origin).href;
    const script = document.createElement("script");
    script.src = CAP_WIDGET_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error(`人机验证资源加载失败`));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export async function solveCaptcha(): Promise<string> {
  await loadCapScript();
  const Cap = window.Cap as typeof CapType;
  const cap = new Cap({
    apiEndpoint: CAPTCHA_ENDPOINT,
    ...(!navigator.hardwareConcurrency && { "data-cap-worker-count": "4" }),
  });

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      new Promise<never>((_, reject) => {
        cap.addEventListener("error", (event) => {
          event.stopPropagation();
          reject(new Error(event.detail?.message || "人机验证失败，请刷新页面后重试"));
        });
      }),
      cap.solve(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("人机验证超时，请检查网络连接后重试")),
          CAP_SOLVE_TIMEOUT,
        );
      }),
    ]);
    return result.token;
  } finally {
    clearTimeout(timeoutId);
    try {
      cap.widget?.remove?.();
    } catch (e) {
      console.error("Failed to remove cap widget:", e);
    }
  }
}
