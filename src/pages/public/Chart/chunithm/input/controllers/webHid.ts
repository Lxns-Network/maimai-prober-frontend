import type { ControllerDevice } from "./adapter";
import {
  chuPicoFilters,
  decodeChuPico,
  findChuPicoInterfaces,
  sendChuPicoLights,
} from "./adapters/chuPico";

import { decodeYubideck, yubideckFilter, yubideckName } from "./adapters/yubideck";

export async function requestHidController(signal: AbortSignal): Promise<ControllerDevice | null> {
  const devices = await navigator.hid.requestDevice({
    filters: [...chuPicoFilters, yubideckFilter],
  });
  if (signal.aborted || !devices.length) return null;
  const yubideck = devices.find(
    (device) =>
      device.vendorId === yubideckFilter.vendorId &&
      device.productId === yubideckFilter.productId &&
      device.collections.some(({ inputReports }) => inputReports?.length),
  );
  const { input, lights } = yubideck
    ? { input: yubideck, lights: undefined }
    : findChuPicoInterfaces(devices);
  const name = yubideck ? yubideckName : "Chu Pico";
  async function close() {
    try {
      if (lights && lights !== input && lights.opened) await lights.close();
    } finally {
      if (input.opened) await input.close();
    }
  }
  try {
    await input.open();
    signal.throwIfAborted();
    if (lights && lights !== input) await lights.open();
  } catch (error) {
    await close();
    throw error;
  }
  return {
    name,
    listen(signal, onInput, onError) {
      input.addEventListener(
        "inputreport",
        ({ reportId, data, timeStamp }) => {
          try {
            const sample = yubideck
              ? decodeYubideck(reportId, data)
              : decodeChuPico(reportId, data);
            if (sample) onInput(sample, timeStamp);
          } catch (error) {
            onError(error);
          }
        },
        { signal },
      );
      navigator.hid.addEventListener(
        "disconnect",
        ({ device }) => {
          if (device === input || device === lights) onError(new Error(`${name} 已断开连接`));
        },
        { signal },
      );
    },
    ...(lights && { sendLights: (rgb: Uint8Array<ArrayBuffer>) => sendChuPicoLights(lights, rgb) }),
    close,
  };
}
