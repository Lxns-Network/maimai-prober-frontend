import { useEffect, useMemo, useState } from "react";
import {
  createParser,
  createSerializer,
  type inferParserType,
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { scoreRatingRanges } from "@/hooks/useFilteredScores";
import type { ScoreFilters } from "@/hooks/useScoreFilters";
import type { Game } from "@/types/game";
import { usePrevious } from "@mantine/hooks";
import useGame from "@/hooks/useGame";
import { parseAsGame } from "@/utils/gameQuery";
import { parseAsFlag, parseAsPage, parseAsSearch } from "@/utils/listQuery";

const strings = parseAsArrayOf(
  createParser({ parse: (value) => value || null, serialize: String }),
).withDefault([]);
const numbers = parseAsArrayOf(
  createParser({
    parse: (value) => (value && Number.isFinite(Number(value)) ? Number(value) : null),
    serialize: String,
  }),
).withDefault([]);

function scoreFilterQuery(game: Game) {
  const range = scoreRatingRanges[game];
  const rating = createParser<[number, number]>({
    parse(value) {
      const [min, max] = numbers.parse(value) ?? [];
      if (min === undefined || max === undefined) return null;
      const lower = Math.max(range[0], min);
      const upper = Math.min(range[1], max);
      return lower <= upper ? [lower, upper] : null;
    },
    serialize: (value) => value.join(","),
    eq: (a, b) => a[0] === b[0] && a[1] === b[1],
  }).withDefault(range);

  return {
    difficulty: strings,
    type: strings,
    genre: strings,
    version: numbers,
    endRating: rating,
    fullCombo: strings,
    fullSync: strings,
    deluxeStar: numbers,
    showUnplayed: parseAsFlag,
    uploadFrom: parseAsString,
    uploadTo: parseAsString,
  };
}

const urlKeys = {
  endRating: "rating",
  fullCombo: "full_combo",
  fullSync: "full_sync",
  deluxeStar: "deluxe_star",
  showUnplayed: "unplayed",
  uploadFrom: "upload_from",
  uploadTo: "upload_to",
};

const scoreQuery = {
  game: parseAsGame,
  page: parseAsPage,
  search: parseAsSearch,
  sort: parseAsString,
  order: parseAsStringLiteral(["asc", "desc"]),
};

export function scoreListUrl(
  game: Game,
  filters: Partial<inferParserType<ReturnType<typeof scoreFilterQuery>>>,
) {
  const serialize = createSerializer({ game: parseAsGame, ...scoreFilterQuery(game) }, { urlKeys });
  return serialize("/user/scores", { game, ...filters });
}

export function useScoreListQuery() {
  const [game] = useGame({ getInitialValueInEffect: false });
  const previousGame = usePrevious(game);
  const [query, setQuery] = useQueryStates(scoreQuery);
  const parsers = useMemo(() => scoreFilterQuery(game), [game]);
  const [filterQuery, setFilterQuery] = useQueryStates(parsers, { urlKeys });
  const [draftRating, setDraftRating] = useState<ScoreFilters["rating"] | null>(null);
  const committedFilters = useMemo<ScoreFilters>(() => {
    const { uploadFrom, uploadTo, ...values } = filterQuery;
    return {
      ...values,
      type: game === "maimai" ? values.type : [],
      deluxeStar: game === "maimai" ? values.deluxeStar : [],
      rating: values.endRating,
      uploadTime: [uploadFrom, uploadTo],
    };
  }, [game, filterQuery]);

  useEffect(() => {
    if (previousGame === undefined || previousGame === game) return;
    setDraftRating(null);
    void setFilterQuery(null);
    void setQuery({
      game: query.game ? game : null,
      search: null,
      sort: null,
      order: null,
      page: null,
    });
  }, [game, previousGame, query.game, setFilterQuery, setQuery]);

  const setFilter = <K extends keyof ScoreFilters>(key: K, value: ScoreFilters[K]) => {
    const change: Partial<ScoreFilters> = { [key]: value };
    if (change.rating) {
      setDraftRating(change.rating);
      return;
    }
    if (change.endRating) setDraftRating(null);
    if (change.uploadTime) {
      const [uploadFrom, uploadTo] = change.uploadTime;
      void setFilterQuery({ uploadFrom, uploadTo });
    } else {
      void setFilterQuery(change);
    }
    void setQuery({ page: null });
  };

  const resetFilters = () => {
    setDraftRating(null);
    void setFilterQuery(null);
    void setQuery({ page: null });
  };

  const filters = draftRating ? { ...committedFilters, rating: draftRating } : committedFilters;
  return { game, query, setQuery, filters, committedFilters, setFilter, resetFilters };
}
