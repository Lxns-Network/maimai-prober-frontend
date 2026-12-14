import { afterEach, expect, test, vi } from "vitest";
import { yubideckAdapter } from "@/pages/public/Chart/chunithm/input/controllers/adapters/yubideck";
import { readController } from "@/pages/public/Chart/chunithm/input/controllers/connection";

afterEach(() => vi.unstubAllGlobals());

test("maps all 32 ground channels and six AIR beams without interpreting card data", () => {
  const decode = yubideckAdapter.createDecoder();
  for (const length of [45, 46]) {
    const bytes = new Uint8Array(length + 8);
    const data = new DataView(bytes.buffer, 4, length);
    data.setUint8(1, 0xff);
    data.setUint8(34, 0xff);
    data.setUint8(35, 0xff);
    for (let i = 0; i < 32; i++) {
      data.setUint8(2 + i, 20);
      expect(decode(data)).toEqual({ touch: 1 << i, beams: 0 });
      data.setUint8(2 + i, 0);
    }
    data.setUint8(2, 19);
    for (const [index, mask] of [2, 1, 8, 4, 32, 16].entries()) {
      data.setUint8(0, 0xc0 | (1 << index));
      expect(decode(data)).toEqual({ touch: 0, beams: mask });
    }
    data.setUint8(0, 0);
    expect(decode(data)).toEqual({ touch: 0, beams: 0 });
  }
});

test("rejects reports with an unrecognized length", () => {
  const decode = yubideckAdapter.createDecoder();
  for (const length of [0, 36, 44, 47, 64])
    expect(() => decode(new DataView(new ArrayBuffer(length)))).toThrow("输入报告格式");
});

test("opens the YubiDeck via WebUSB and closes without ever sending LED packets", async () => {
  const report = new DataView(new ArrayBuffer(45));
  report.setUint8(2, 100);
  const device = {
    vendorId: 0x1973,
    productId: 0x2001,
    open: vi.fn().mockResolvedValue(undefined),
    selectConfiguration: vi.fn().mockResolvedValue(undefined),
    claimInterface: vi.fn().mockResolvedValue(undefined),
    transferIn: vi.fn().mockResolvedValue({ status: "ok", data: report }),
    transferOut: vi.fn(),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const requestDevice = vi.fn().mockResolvedValue(device);
  vi.stubGlobal("navigator", { usb: { requestDevice } });
  const controller = new AbortController();
  const onInput = vi.fn(() => controller.abort());
  const onConnection = vi.fn();

  await readController("usb", controller.signal, onInput, onConnection);

  expect(requestDevice).toHaveBeenCalledWith({
    filters: expect.arrayContaining([{ vendorId: 0x1973, productId: 0x2001 }]),
  });
  expect(device.open).toHaveBeenCalledOnce();
  expect(device.selectConfiguration).toHaveBeenCalledWith(1);
  expect(device.claimInterface).toHaveBeenCalledWith(0);
  expect(device.transferIn).toHaveBeenCalledExactlyOnceWith(1, 64);
  expect(onInput).toHaveBeenCalledExactlyOnceWith({ touch: 1, beams: 0 }, expect.any(Number));
  expect(onConnection.mock.calls).toEqual([
    [{ name: "大四 (YubiDeck)", writeLights: null }],
    [null],
  ]);
  expect(device.transferOut).not.toHaveBeenCalled();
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
