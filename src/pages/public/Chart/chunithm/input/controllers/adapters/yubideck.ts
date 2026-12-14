import { AIR_BEAM_COUNT, LANE_COUNT } from "@lxns-network/chunithm-chart-engine/chart/play/input";
import type { WebUsbControllerAdapter } from "../adapter";

// The native driver forwards raw pressure. Use the same initial cutoff as TASOLLER Plus.
const PRESSURE_THRESHOLD = 20;

export const yubideckAdapter: WebUsbControllerAdapter = {
  name: "大四 (YubiDeck)",
  filter: { vendorId: 0x1973, productId: 0x2001 },
  configuration: 1,
  interfaceNumber: 0,
  inputEndpoint: 1,
  transferLength: 64,
  createDecoder() {
    return (data) => {
      // chuniio-yubideck documents 45 bytes; slidershim also accepts 46.
      if (data.byteLength !== 45 && data.byteLength !== 46)
        throw new Error("当前大四手台固件的输入报告格式尚不支持");

      // Each lane sends upper then lower, left to right. Ignore buttons and card data.
      let touch = 0;
      for (let i = 0; i < 2 * LANE_COUNT; i++)
        if (data.getUint8(2 + i) >= PRESSURE_THRESHOLD) touch |= 1 << i;

      // The wire order swaps adjacent AIR pairs: 2, 1, 4, 3, 6, 5.
      const air = data.getUint8(0);
      let beams = 0;
      for (let i = 0; i < AIR_BEAM_COUNT; i++) if (air & (1 << i)) beams |= 1 << (i ^ 1);
      return { touch, beams };
    };
  },
};
