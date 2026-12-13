import { useEffect, useCallback, useRef, useState } from "react";
import { QueryErrorState } from "@/components/QueryErrorState";
import { parseAsString, useQueryStates } from "nuqs";
import { parseSimaiChart, getAvailableDifficulties } from "@lxns-network/maimai-chart-engine";
import { ChartCanvas } from "./ChartCanvas";
import { Controls, PlaybackControls } from "./Controls";
import { usePreviewAudio } from "../hooks/usePreviewAudio";
import { useGameStore } from "../stores/useGameStore";
import { useGameSettingsStore } from "../stores/useGameSettingsStore";
import { isMaimaiUtageSongId } from "@/utils/score";
import { previewDifficultyIndex, selectPreviewDifficulty } from "../utils/previewDifficulty";
import { chartPositionQuery } from "../utils/chartQuery";
import type { ChartPlayerProps } from "../types";
async function fetchChartData(chartId: number, signal: AbortSignal): Promise<string> {
  const response = await fetch(`https://assets2.lxns.net/maimai/chart/${chartId}.txt`, { signal });
  if (!response.ok) throw new Error(`谱面加载失败（${response.status}）。`);
  return response.text();
}

function useKeyboardShortcuts() {
  const togglePlayback = useGameStore((s) => s.togglePlayback);
  const restartCurrentMeasure = useGameStore((s) => s.restartCurrentMeasure);
  const stepMeasure = useGameStore((s) => s.stepMeasure);
  const stepPosition = useGameStore((s) => s.stepPosition);
  const setHiSpeed = useGameSettingsStore((s) => s.setHiSpeed);
  const hiSpeed = useGameSettingsStore((s) => s.hiSpeed);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        !useGameStore.getState().chartData ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest(
              'input, textarea, select, button, a[href], [role="slider"], [role="combobox"], [role="menuitem"], [role="option"], [role="dialog"]',
            )))
      )
        return;

      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlayback();
          break;
        case "r":
        case "R":
          e.preventDefault();
          restartCurrentMeasure();
          break;
        case "ArrowLeft":
          e.preventDefault();
          e.shiftKey ? stepMeasure(-1) : stepPosition(-1);
          break;
        case "ArrowRight":
          e.preventDefault();
          e.shiftKey ? stepMeasure(1) : stepPosition(1);
          break;
        case "ArrowUp":
          e.preventDefault();
          setHiSpeed(Math.min(9, hiSpeed + 0.25));
          break;
        case "ArrowDown":
          e.preventDefault();
          setHiSpeed(Math.max(3, hiSpeed - 0.25));
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlayback, restartCurrentMeasure, stepMeasure, stepPosition, setHiSpeed, hiSpeed]);
}

const maimaiQuery = { chart_id: parseAsString, ...chartPositionQuery };

export default function MaimaiPlayer({ children }: ChartPlayerProps) {
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reset = useGameStore((s) => s.reset);
  const setRawSimaiText = useGameStore((s) => s.setRawSimaiText);
  const setMusicUrl = useGameStore((s) => s.setMusicUrl);
  const setChartData = useGameStore((s) => s.setChartData);
  const setPreciseTime = useGameStore((s) => s.setPreciseTime);
  const setAvailableDifficulties = useGameStore((s) => s.setAvailableDifficulties);
  const setSelectedDifficulty = useGameStore((s) => s.setSelectedDifficulty);
  const chartData = useGameStore((s) => s.chartData);
  const [{ chart_id: chartIdParam, difficulty: difficultyParam, beat: beatParam }] =
    useQueryStates(maimaiQuery);
  const loadedChartId = useRef<number | null>(null);
  const chartId = chartIdParam ? parseInt(chartIdParam) : null;
  const beatValue = Number(beatParam);
  const initialBeat = beatParam && Number.isFinite(beatValue) && beatValue >= 0 ? beatValue : null;

  useKeyboardShortcuts();
  const previewAudio = usePreviewAudio();

  const loadChart = useCallback(
    async (signal: AbortSignal) => {
      if (!chartId) return;
      const { selectedDifficulty } = useGameStore.getState();
      if (
        loadedChartId.current === chartId &&
        selectedDifficulty !== null &&
        difficultyParam === String(previewDifficultyIndex(selectedDifficulty)) &&
        initialBeat === null
      )
        return;

      loadedChartId.current = null;
      setError(null);
      setChartData(null);
      setRawSimaiText("");
      setAvailableDifficulties({});
      try {
        const simai = await fetchChartData(chartId, signal);
        if (signal.aborted) return;
        const available = getAvailableDifficulties(simai);
        const diffToUse = selectPreviewDifficulty(available, difficultyParam ?? undefined);
        if (!diffToUse) throw new Error("这首歌没有可预览的谱面。");
        const chart = parseSimaiChart(simai, diffToUse);
        setRawSimaiText(simai);
        setAvailableDifficulties(available);
        setSelectedDifficulty(diffToUse);
        setChartData(chart);
        loadedChartId.current = chartId;
        setMusicUrl(`https://assets2.lxns.net/maimai/music/${chartId % 10000}.mp3`);
        if (initialBeat !== null) {
          const beats = Math.min(initialBeat, chart.measures * 4);
          setPreciseTime(beats, true);
        }
      } catch (cause) {
        if (!signal.aborted) {
          setMusicUrl("");
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }
    },
    [
      chartId,
      difficultyParam,
      initialBeat,
      setRawSimaiText,
      setMusicUrl,
      setChartData,
      setPreciseTime,
      setAvailableDifficulties,
      setSelectedDifficulty,
    ],
  );

  useEffect(() => {
    const loading = new AbortController();
    void loadChart(loading.signal);
    return () => loading.abort();
  }, [loadChart, attempt]);

  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  return children({
    title: chartData?.title,
    canvas: error ? (
      <QueryErrorState
        title="谱面加载失败"
        description={error}
        onRetry={() => setAttempt((value) => value + 1)}
      />
    ) : (
      <ChartCanvas previewAudio={previewAudio} />
    ),
    controls: (
      <Controls
        isUtage={chartId !== null && isMaimaiUtageSongId(chartId)}
        calibrateMusic={previewAudio.calibrateMusic}
      />
    ),
    playbackControls: (props) => <PlaybackControls {...props} />,
    restartLabel: "重新播放当前小节",
  });
}
