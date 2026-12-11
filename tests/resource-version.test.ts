import { describe, expect, it } from "vitest";
import { getNextResourceVersion } from "@/hooks/queries/useSiteConfig.ts";

describe("getNextResourceVersion", () => {
  it("returns the configured upcoming resource version for the requested game", () => {
    const next = getNextResourceVersion({ maimai: 26000 }, "maimai");
    expect(next).toBe(26000);
    expect(25500 < next!).toBe(true);
    expect(25506 < next!).toBe(true);
    expect(26000 < next!).toBe(false);
  });

  it("returns null when no upcoming resource is configured", () => {
    expect(getNextResourceVersion({ maimai: 26000 }, "chunithm")).toBeNull();
    expect(getNextResourceVersion({ maimai: 0, chunithm: 0 }, "maimai")).toBeNull();
    expect(getNextResourceVersion(undefined, "chunithm")).toBeNull();
  });

  it("only marks a future CHUNITHM resource when backend declares one", () => {
    expect(getNextResourceVersion({ chunithm: 25000 }, "chunithm")).toBe(25000);
  });
});
