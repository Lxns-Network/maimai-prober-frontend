import { afterEach, expect, test, vi } from "vitest";
import { decodeYubideck } from "@/pages/public/Chart/chunithm/input/controllers/adapters/yubideck";
import { readController } from "@/pages/public/Chart/chunithm/input/controllers/connection";
import { requestHidController } from "@/pages/public/Chart/chunithm/input/controllers/webHid";

afterEach(() => vi.unstubAllGlobals());

test("maps all 32 ground channels and six AIR beams without interpreting card data", () => {
  const data = new DataView(new ArrayBuffer(53), 4, 45);
  data.setUint8(1, 0xff);
  data.setUint8(34, 0xff);
  data.setUint8(35, 0xff);
  for (let i = 0; i < 32; i++) {
    data.setUint8(2 + i, 40);
    expect(decodeYubideck(0, data)).toEqual({ touch: 1 << i, beams: 0 });
    data.setUint8(2 + i, 0);
  }
  data.setUint8(2, 39);
  for (const [index, mask] of [2, 1, 8, 4, 32, 16].entries()) {
    data.setUint8(0, 0xc0 | (1 << index));
    expect(decodeYubideck(0, data)).toEqual({ touch: 0, beams: mask });
  }
  data.setUint8(0, 0);
  expect(decodeYubideck(0, data)).toEqual({ touch: 0, beams: 0 });
});

test("rejects reports with an unrecognized length", () => {
  for (const length of [0, 36, 44, 46, 47, 64])
    expect(() => decodeYubideck(0, new DataView(new ArrayBuffer(length)))).toThrow("长度:");
});

test("rejects numbered reports until their layout is confirmed", () => {
  expect(() => decodeYubideck(1, new DataView(new ArrayBuffer(45)))).toThrow("ID: 1");
});

test("matches the tested corners and upper three AIR beams without a prefixed ID", () => {
  const displayed = new Uint8Array(46);
  const payload = new DataView(displayed.buffer, 1, 45);
  payload.setUint8(0, 0x34);
  payload.setUint8(2, 0xff);
  payload.setUint8(33, 0xff);

  const sample = decodeYubideck(0, payload);
  expect(sample.touch >>> 0).toBe(0x80000001);
  expect(sample.beams).toBe(0x38);
  expect(() => decodeYubideck(0, new DataView(displayed.buffer))).toThrow("长度: 46");
});

test("reports missing or ambiguous YubiDeck input interfaces without opening one", async () => {
  const device = { vendorId: 0x1973, productId: 0x2001, open: vi.fn() };
  const input = { ...device, collections: [{ inputReports: [{ reportId: 0 }] }] };
  const requestDevice = vi
    .fn()
    .mockResolvedValueOnce([{ ...device, collections: [{ inputReports: [{ reportId: 7 }] }] }])
    .mockResolvedValueOnce([input, { ...input }]);
  vi.stubGlobal("navigator", { hid: { requestDevice } });
  const signal = new AbortController().signal;

  await expect(requestHidController(signal)).rejects.toThrow("未找到大四手台");
  await expect(requestHidController(signal)).rejects.toThrow("多个大四手台输入接口");
  expect(device.open).not.toHaveBeenCalled();
});

test("opens YubiDeck through WebHID, handles press and release, and never sends output", async () => {
  const device = Object.assign(new EventTarget(), {
    vendorId: 0x1973,
    productId: 0x2001,
    collections: [{ children: [{ inputReports: [{ reportId: 0 }] }] }],
    opened: false,
    open: vi.fn(async () => {
      device.opened = true;
    }),
    close: vi.fn(async () => {
      device.opened = false;
    }),
    sendReport: vi.fn(),
  });
  const requestDevice = vi.fn().mockResolvedValue([device]);
  vi.stubGlobal("navigator", { hid: Object.assign(new EventTarget(), { requestDevice }) });
  const controller = new AbortController();
  const onInput = vi.fn();
  await readController("hid", controller.signal, onInput, (connection) => {
    if (!connection) return;
    expect(connection).toEqual({ name: "大四 (YubiDeck)", writeLights: null });
    const down = new DataView(new ArrayBuffer(45));
    down.setUint8(2, 40);
    down.setUint8(0, 2);
    device.dispatchEvent(
      Object.assign(new Event("inputreport"), {
        reportId: 7,
        data: new DataView(new ArrayBuffer(8)),
      }),
    );
    for (const data of [down, new DataView(new ArrayBuffer(45))]) {
      device.dispatchEvent(Object.assign(new Event("inputreport"), { reportId: 0, data }));
    }
    controller.abort();
  });
  expect(requestDevice).toHaveBeenCalledWith({
    filters: expect.arrayContaining([{ vendorId: 0x1973, productId: 0x2001 }]),
  });
  expect(onInput.mock.calls.map(([sample]) => sample)).toEqual([
    { touch: 1, beams: 1 },
    { touch: 0, beams: 0 },
  ]);
  expect(device.sendReport).not.toHaveBeenCalled();
  expect(device.close).toHaveBeenCalledOnce();
});

test("keeps the existing TASOLLER light output and sends an off frame on disconnect", async () => {
  const report = new DataView(new ArrayBuffer(36));
  report.setUint8(0, 0x44);
  report.setUint16(1, 0x4254);
  const open = vi.fn().mockResolvedValue(undefined);
  const close = vi.fn().mockResolvedValue(undefined);
  const transferOut = vi.fn(async (_endpoint: number, frame: Uint8Array) => ({
    status: "ok",
    bytesWritten: frame.length,
  }));
  vi.stubGlobal("navigator", {
    usb: {
      requestDevice: vi.fn().mockResolvedValue({
        vendorId: 0x1ccf,
        productId: 0x2333,
        configuration: { configurationValue: 1 },
        open,
        claimInterface: vi.fn().mockResolvedValue(undefined),
        transferIn: vi.fn().mockResolvedValue({ status: "ok", data: report }),
        transferOut,
        close,
      }),
    },
  });
  const controller = new AbortController();
  const onConnection = vi.fn();

  await readController("usb", controller.signal, () => controller.abort(), onConnection);

  expect(onConnection.mock.calls).toEqual([
    [{ name: "TASOLLER", writeLights: expect.any(Function) }],
    [null],
  ]);
  expect(transferOut).toHaveBeenCalledExactlyOnceWith(
    3,
    Uint8Array.from([0x42, 0x4c, ...Array<number>(238).fill(0)]),
  );
  expect(close).toHaveBeenCalledOnce();
});
