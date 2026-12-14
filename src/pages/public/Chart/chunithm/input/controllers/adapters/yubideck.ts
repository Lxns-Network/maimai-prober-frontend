import { AIR_BEAM_COUNT, LANE_COUNT } from "@lxns-network/chunithm-chart-engine/chart/play/input";
import type { SurfaceSample } from "@lxns-network/chunithm-chart-engine/chart/play/input";

// YubiDeck firmware 3.0 threshold from the hardware tester in #124.
const PRESSURE_THRESHOLD = 40;

export const yubideckFilter = { vendorId: 0x1973, productId: 0x2001 };
export const yubideckName = "大四 (YubiDeck)";

export function decodeYubideck(reportId: number, data: DataView): SurfaceSample {
  // Trial path: accept only an unnumbered report with the documented USB layout.
  // WebHID exposes the report ID separately; a numbered report needs hardware verification.
  if (reportId !== 0 || (data.byteLength !== 45 && data.byteLength !== 46))
    throw new Error(`暂不支持此大四输入报告（ID: ${reportId}，长度: ${data.byteLength}）`);

  // Each lane sends upper then lower, left to right. Ignore buttons and card data.
  let touch = 0;
  for (let i = 0; i < 2 * LANE_COUNT; i++)
    if (data.getUint8(2 + i) >= PRESSURE_THRESHOLD) touch |= 1 << i;

  // The wire order swaps adjacent AIR pairs: 2, 1, 4, 3, 6, 5.
  const air = data.getUint8(0);
  let beams = 0;
  for (let i = 0; i < AIR_BEAM_COUNT; i++) if (air & (1 << i)) beams |= 1 << (i ^ 1);
  return { touch, beams };
}
