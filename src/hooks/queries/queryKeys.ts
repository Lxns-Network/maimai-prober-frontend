import { Game } from "@/types/game";

export const queryKeys = {
  chart: {
    chunithmAssets: (directory: string | null, pageBase: string | null) =>
      ["chunithm/chart/assets", directory, pageBase] as const,
  },
  user: {
    profile: () => ["user/profile"] as const,
    refresh: () => ["user/refresh"] as const,
    passkeyChallenge: () => ["user/passkey/challenge"] as const,
  },
  player: {
    root: (game: Game) => [`user/${game}/player`] as const,
    scores: (game: Game) => [`user/${game}/player/scores`] as const,
    bests: (game: Game) => [`user/${game}/player/bests`] as const,
    collections: (game: Game, type: string) => [`user/${game}/player/${type}`] as const,
    heatmap: (game: Game) => [`user/${game}/player/heatmap`] as const,
    ratingTrend: (game: Game, version: number) =>
      [`user/${game}/player/trend?version=${version}`] as const,
    yearInReview: (game: Game, year: number, shareToken?: string, agree?: boolean) => {
      let url = shareToken
        ? `${game}/year-in-review/${year}/share/${shareToken}`
        : `user/${game}/player/year-in-review/${year}`;
      if (agree) url += "?agree=true";
      return [url] as const;
    },
  },
  config: {
    site: () => ["site/config"] as const,
    siteYearInReview: (year: number) => [`site/year-in-review/${year}`] as const,
    user: (game: Game) => [`user/${game}/config`] as const,
  },
  collections: {
    detail: (game: Game, type: string, id: number | null, isLoggedOut: boolean) =>
      [isLoggedOut ? `${game}/${type}` : `user/${game}/player/${type}`, id] as const,
    list: (game: Game, collectionType: string, required: boolean) =>
      [`${game}/${collectionType}/list?required=${required}`] as const,
  },
  courses: {
    list: (game: Game) => [`${game}/course/list`] as const,
  },
  developer: {
    apply: () => ["user/developer/apply"] as const,
    usage: () => ["user/developer/usage"] as const,
    oauthApps: () => ["user/developer/oauth/apps"] as const,
  },
  oauth: {
    authorizeInfo: (params: URLSearchParams) =>
      [`user/oauth/authorize/info?${params.toString()}`] as const,
    authorizeList: () => ["user/oauth/authorize/list"] as const,
    adminApps: () => ["user/admin/oauth/apps"] as const,
  },
  alias: {
    list: (game: Game, params: URLSearchParams) =>
      [`user/${game}/alias/list?${params.toString()}`] as const,
    votes: (game: Game) => [`user/${game}/alias/votes`] as const,
    exists: (game: Game, songId: number, alias: string) =>
      [
        `user/${game}/alias/exists?${new URLSearchParams({
          song_id: String(songId),
          alias,
        }).toString()}`,
      ] as const,
  },
  scores: {
    ranking: (game: Game, params: URLSearchParams) =>
      [`user/${game}/player/score/ranking?${params.toString()}`] as const,
    history: (game: Game, params: URLSearchParams) =>
      [`user/${game}/player/score/history?${params.toString()}`] as const,
  },
  song: {
    collections: (game: Game, id: number | undefined) => [`${game}/song-collections`, id] as const,
    detail: (game: Game, id: number) => [`${game}/song/${id}?all=true`] as const,
    bests: (game: Game, songId: number) => [`user/${game}/player/bests?song_id=${songId}`] as const,
    popular: (game: Game, range: "week" | "month") =>
      [`${game}/song/popular?range=${range}`] as const,
  },
  comments: {
    list: (game: Game, params: URLSearchParams) =>
      [`user/${game}/comment/list?${params.toString()}`] as const,
  },
  notifications: {
    list: (params: URLSearchParams) => [`user/notifications?${params.toString()}`] as const,
    unreadCount: () => ["user/notifications/unread-count"] as const,
    urgent: () => ["user/notifications/urgent"] as const,
    admin: {
      list: () => ["user/admin/notifications"] as const,
    },
  },
  friends: {
    list: () => ["user/friends"] as const,
    relationship: (username: string) =>
      [`user/friends/relationship?${new URLSearchParams({ username }).toString()}`] as const,
    bests: (userId: number, game: Game) => [`user/friends/${userId}/${game}/bests`] as const,
    heatmap: (userId: number, game: Game) => [`user/friends/${userId}/${game}/heatmap`] as const,
    uploads: (userId: number, game: Game, date: string) =>
      [
        `user/friends/${userId}/${game}/uploads?${new URLSearchParams({ date }).toString()}`,
      ] as const,
    scores: (userId: number, game: Game) => [`user/friends/${userId}/${game}/scores`] as const,
    ranking: (game: Game, params: URLSearchParams) =>
      [`user/friends/${game}/score/ranking?${params.toString()}`] as const,
    requestCounts: () => ["user/friend-requests/count"] as const,
    requests: (params: URLSearchParams) => [`user/friend-requests?${params.toString()}`] as const,
    blocks: (params: URLSearchParams) => [`user/blocks?${params.toString()}`] as const,
  },
} as const;
