import type { ControllerDevice } from "./adapter";
import {
  chuPicoFilters,
  decodeChuPico,
  findChuPicoInterfaces,
  sendChuPicoLights,
} from "./adapters/chuPico";
import { decodeYubideck, yubideckFilter, yubideckName } from "./adapters/yubideck";

function hasUnnumberedInput({ inputReports, children }: HIDCollectionInfo): boolean {
  return (
    (inputReports?.some(({ reportId }) => reportId === 0) ?? false) ||
    (children?.some(hasUnnumberedInput) ?? false)
  );
}

export async function requestHidController(signal: AbortSignal): Promise<ControllerDevice | null> {
  const devices = await navigator.hid.requestDevice({
    filters: [...chuPicoFilters, yubideckFilter],
  });
  if (signal.aborted || !devices.length) return null;
  const yubideckDevices = devices.filter(
    ({ vendorId, productId }) =>
      vendorId === yubideckFilter.vendorId && productId === yubideckFilter.productId,
  );
  const yubideckInputs = yubideckDevices.filter(({ collections }) =>
    collections.some(hasUnnumberedInput),
  );
  if (yubideckDevices.length && !yubideckInputs.length)
    throw new Error("未找到大四手台的 WebHID 输入接口");
  if (yubideckInputs.length > 1)
    throw new Error("检测到多个大四手台输入接口，无法确定要连接的接口");
  const [yubideck] = yubideckInputs;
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
          if (yubideck && reportId !== 0) return;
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
