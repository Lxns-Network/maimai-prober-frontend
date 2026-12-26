import { beforeEach, describe, expect, it, vi } from "vitest";
import { getExcludedMaimaiCharts } from "@/hooks/queries/useCourses.ts";
import { scoreListUrl } from "@/hooks/useScoreListQuery.ts";
import useAliasStore from "@/hooks/useAliasStore.ts";
import { fetchAPI } from "@/utils/api/api.ts";
import { MaimaiSongList } from "@/utils/api/song/maimai.ts";
import { ChunithmSongList } from "@/utils/api/song/chunithm.ts";
import { AliasList } from "@/utils/api/alias.ts";
import { createStorage } from "./storage.ts";

vi.mock("@/utils/api/api.ts", () => ({ fetchAPI: vi.fn() }));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));

const songData = { songs: [{ id: 1, title: "test" }], genres: [], versions: [] };

beforeEach(() => {
  vi.stubGlobal("localStorage", createStorage());
  vi.mocked(fetchAPI).mockResolvedValue(Response.json(songData));
});

describe.each([
  { game: "maimai", create: () => new MaimaiSongList() },
  { game: "chunithm", create: () => new ChunithmSongList() },
])("$game song cache", ({ game, create }) => {
  it("reuses valid data with the same hash", async () => {
    localStorage.setItem(`${game}_songs_hash`, "hash");
    localStorage.setItem(`${game}_songs`, JSON.stringify(songData));
    const list = create();
    await expect(list.fetch("hash")).resolves.toEqual(songData.songs);
    expect(fetchAPI).not.toHaveBeenCalled();
  });

  it.each(["{broken", "null", '{"songs":[{"id":1}]}'])(
    "recovers from corrupt cache %s",
    async (cached) => {
      localStorage.setItem(`${game}_songs_hash`, "hash");
      localStorage.setItem(`${game}_songs`, cached);
      await expect(create().fetch("hash")).resolves.toEqual(songData.songs);
      expect(fetchAPI).toHaveBeenCalledWith(`${game}/song/list?all=true`, { method: "GET" });
    },
  );

  it("downloads a changed hash", async () => {
    localStorage.setItem(`${game}_songs_hash`, "old");
    localStorage.setItem(`${game}_songs`, JSON.stringify(songData));
    await create().fetch("new");
    expect(fetchAPI).toHaveBeenCalledOnce();
    expect(localStorage.getItem(`${game}_songs_hash`)).toBe("new");
  });

  it("uses downloaded songs when storage writes fail", async () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const list = create();
    await expect(list.fetch("hash")).resolves.toEqual(songData.songs);
    expect(list.find(1)?.title).toBe("test");
  });

  it("uses the network when storage reads are blocked", async () => {
    vi.spyOn(localStorage, "getItem").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    await expect(create().fetch("hash")).resolves.toEqual(songData.songs);
  });

  it("keeps loaded songs if the server later fails", async () => {
    const list = create();
    await list.fetch("old");
    vi.mocked(fetchAPI).mockResolvedValueOnce(Response.json(songData, { status: 503 }));
    await expect(list.fetch("new")).rejects.toMatchObject({ status: 503 });
    expect(list.songs).toEqual(songData.songs);
    expect(localStorage.getItem(`${game}_songs_hash`)).toBe("old");
  });

  it("rejects an invalid server response", async () => {
    vi.mocked(fetchAPI).mockResolvedValueOnce(Response.json({ message: "error" }));
    await expect(create().fetch("hash")).rejects.toThrow("无效的曲目列表");
    expect(localStorage.getItem(`${game}_songs_hash`)).toBeNull();
  });
});

it("matches special locks by chart type, difficulty, inclusive course range and active version", async () => {
  const chart = (lock_type: number, difficulty: number, level_value: number, version = 25500) => ({
    lock_type,
    locked: true,
    difficulty,
    level_value,
    version,
  });
  const songs = [
    {
      id: 1,
      title: "mixed",
      difficulties: { standard: [chart(1, 3, 14.6)], dx: [chart(4, 3, 14.5), chart(4, 4, 14.9)] },
    },
    {
      id: 2,
      title: "old",
      disabled: true,
      difficulties: { standard: [], dx: [chart(3, 3, 14.7)] },
    },
    {
      id: 3,
      title: "other",
      difficulties: {
        standard: [chart(2, 2, 14.7), chart(2, 3, 14.4), chart(2, 4, 15)],
        dx: [chart(5, 3, 14.7, 26000)],
      },
    },
  ];
  vi.mocked(fetchAPI).mockResolvedValueOnce(Response.json({ ...songData, songs }));
  const list = new MaimaiSongList();
  await list.fetch();
  const range = { min_level: 14.5, max_level: 14.9, difficulties: [3, 4] };
  expect(getExcludedMaimaiCharts(list.songs, range, 26000)).toEqual([
    { id: 1, title: "mixed", type: "dx", difficulty: 3 },
    { id: 1, title: "mixed", type: "dx", difficulty: 4 },
  ]);
  expect(getExcludedMaimaiCharts(list.songs, range, null)).toHaveLength(3);
});

it("links course ranges to scores with unplayed charts and only the requested difficulties", () => {
  const maimai = scoreListUrl("maimai", {
    difficulty: ["3", "4"],
    endRating: [14.5, 14.9],
    showUnplayed: true,
  });
  expect(maimai).toBe("/user/scores?game=maimai&difficulty=3,4&rating=14.5,14.9&unplayed=1");

  const chunithm = scoreListUrl("chunithm", { endRating: [15.5, 15.9], showUnplayed: true });
  expect(chunithm).toBe("/user/scores?game=chunithm&rating=15.5,15.9&unplayed=1");
});

describe("alias creation modal", () => {
  it("returns the submitted alias to the opener only once", () => {
    const { openModal, closeModal } = useAliasStore.getState();
    const onClose = vi.fn();
    const values = { song_id: 1, alias: "new" };
    openModal({ game: "maimai", onClose });
    closeModal(values);
    expect(onClose).toHaveBeenCalledWith(values);
    expect(useAliasStore.getState().opened).toBe(false);
    closeModal();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("returns no submitted values on cancellation", () => {
    const { openModal, closeModal } = useAliasStore.getState();
    const onClose = vi.fn();
    openModal({ game: "chunithm", onClose });
    closeModal();
    expect(onClose).toHaveBeenCalledWith(undefined);
  });
});

describe("alias search index", () => {
  it("replaces the old index on refresh", async () => {
    const list = new AliasList("maimai");
    vi.mocked(fetchAPI).mockResolvedValueOnce(
      Response.json({ aliases: [{ song_id: 1, aliases: ["old"] }] }),
    );
    await list.fetch();
    vi.mocked(fetchAPI).mockResolvedValueOnce(
      Response.json({ aliases: [{ song_id: 2, aliases: ["new"] }] }),
    );
    await list.fetch();
    expect(list.searchMap.old).toBeUndefined();
    expect(list.searchMap.new).toEqual([2]);
  });

  it("accepts aliases that match Object prototype keys", async () => {
    const list = new AliasList("maimai");
    vi.mocked(fetchAPI).mockResolvedValueOnce(
      Response.json({
        aliases: [{ song_id: 1, aliases: ["__proto__", "constructor", "toString"] }],
      }),
    );
    await list.fetch();
    for (const alias of ["__proto__", "constructor", "toString"])
      expect(list.searchMap[alias]).toEqual([1]);
  });
});
