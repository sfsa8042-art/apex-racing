"use client";
import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from "react";
import type { ParsedLap, LapAnalysisResult, UploadState } from "@/types/telemetry";
import type {
  WowSummary, DriverProfile, ProgressSummary, TrackHeatmapData,
  PatternReport, CoachMessage, NextAction, LevelProgress, DriverRank,
} from "@/types/extended";
import { parseFile } from "@/lib/telemetry/parser";
import { analyseLap, analyseLapHonest, buildChartChannels } from "@/lib/telemetry/analyzer";
import { detectTrack } from "@/lib/tracks/detect";
import { saveLapToHistory, getBestLapCsv, serializeLap } from "@/lib/storage/lapHistory";
import { detectDriverProfile } from "@/lib/driver/profile";
import { buildHistoryEntry, computeProgress, saveEntry, buildWowSummary } from "@/lib/progress/tracker";
import { buildHeatmapData } from "@/lib/telemetry/heatmap";
import { persistIssues, analysePatterns } from "@/lib/patterns/detector";
import { buildCoachMessage, buildNextActions, getPositiveFeedback } from "@/lib/coach/voice";
import { updateGoalsFromAnalysis, getActiveGoals } from "@/lib/goals/store";
import { computeLevelProgress, computeRank, awardLapXP } from "@/lib/ranking/system";

/** File extensions the telemetry parser decodes (text CSV/TXT/JSON and MoTeC .ld). */
export const SUPPORTED_EXTS = ["csv", "txt", "json", "ld"];
import { updateDailyGoalFromAnalysis } from "@/lib/daily/goals";

type ChartChannels = ReturnType<typeof buildChartChannels>;

interface TelemetryContextValue {
  uploadState:    UploadState;
  refLap:         ParsedLap | null;
  chartChannels:  ChartChannels | null;
  driverProfile:  DriverProfile | null;
  wowSummary:     WowSummary | null;
  progress:       ProgressSummary | null;
  heatmapData:    TrackHeatmapData | null;
  patternReport:  PatternReport | null;
  coachMessage:   CoachMessage | null;
  nextActions:    NextAction[];
  positives:      string[];
  levelProgress:  LevelProgress | null;
  driverRank:     DriverRank | null;
  showWow:        boolean;
  dismissWow:     () => void;
  handleFile:     (file: File) => Promise<void>;
  reset:          () => void;
  loadSampleData: () => Promise<void>;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

/** Give the browser a chance to paint and handle input between processing stages. */
const yieldToMain = () => new Promise<void>(resolve => setTimeout(resolve, 0));

const INITIAL: UploadState = {
  status: "idle", error: null, filename: null, parsedLap: null, analysisResult: null,
};

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const [uploadState,   setUploadState]   = useState<UploadState>(INITIAL);
  const [refLap,        setRefLap]        = useState<ParsedLap | null>(null);
  const [chartChannels, setChartCh]       = useState<ChartChannels | null>(null);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [wowSummary,    setWowSummary]    = useState<WowSummary | null>(null);
  const [progress,      setProgress]      = useState<ProgressSummary | null>(null);
  const [heatmapData,   setHeatmapData]   = useState<TrackHeatmapData | null>(null);
  const [patternReport, setPatternReport] = useState<PatternReport | null>(null);
  const [coachMessage,  setCoachMessage]  = useState<CoachMessage | null>(null);
  const [nextActions,   setNextActions]   = useState<NextAction[]>([]);
  const [positives,     setPositives]     = useState<string[]>([]);
  const [levelProgress, setLevelProgress] = useState<LevelProgress | null>(null);
  const [driverRank,    setDriverRank]    = useState<DriverRank | null>(null);
  const [showWow,       setShowWow]       = useState(false);

  const generation = useRef(0);
  const referenceRequest = useRef<AbortController | null>(null);
  const wowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelPending = useCallback(() => {
    generation.current += 1;
    referenceRequest.current?.abort();
    if (wowTimer.current) clearTimeout(wowTimer.current);
    wowTimer.current = null;
    return generation.current;
  }, []);
  useEffect(() => () => { cancelPending(); }, [cancelPending]);

  const run = useCallback(async (parsed: ParsedLap, filename: string, ticket: number) => {
    if (ticket !== generation.current) return;
    setUploadState((s) => ({ ...s, status: "analyzing", parsedLap: parsed }));

    // ── Detect track from filename and fetch community reference ──
    const detectedTrack = detectTrack(filename).id;

    let ref: ParsedLap | null = null;
    let refSource: "community" | "personal" | null = null;
    const controller = new AbortController();
    referenceRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      if (!detectedTrack) throw new Error("track unknown");   // → diagnostic mode
      const r = await fetch(`/api/reference/laps?track=${detectedTrack}`, { signal: controller.signal });
      const d = await r.json();
      if (d.found && d.csv) {
        const blob = new Blob([d.csv], { type: "text/csv" });
        const file = new File([blob], `${detectedTrack}_reference.csv`);
        const { parseFile } = await import("@/lib/telemetry/parser");
        ref = await parseFile(file);
        refSource = "community";
      }
      // No real reference → try personal best below, else diagnostic mode.
    } catch {
      ref = null;
    } finally { clearTimeout(timeout); }
    if (ticket !== generation.current) return;

    // ── Personal best: compare against your own fastest lap on this track ──
    if (!ref && detectedTrack) {
      try {
        const pb = getBestLapCsv(detectedTrack);
        if (pb && Math.abs(pb.lapTimeMs - parsed.lapTimeMs) > 1) {   // skip identical lap
          const pbFile = new File([new Blob([pb.csv], { type: "text/csv" })], `${detectedTrack}_personal_best.csv`);
          ref = await parseFile(pbFile);
          refSource = "personal";
        }
      } catch { ref = null; }   // → diagnostic mode
    }
    if (ticket !== generation.current) return;
    await yieldToMain();
    if (ticket !== generation.current) return;
    setRefLap(ref);

    const result   = analyseLapHonest(parsed, ref, refSource);
    await yieldToMain();
    if (ticket !== generation.current) return;
    // Channel list for the workspace. Charts draw from the recorded rows (lib/telemetry/display).
    const channels = buildChartChannels(parsed, ref ?? parsed);
    setChartCh(channels);

    const profile = detectDriverProfile(parsed, result.segmentAnalyses);
    setDriverProfile(profile);

    // ── Auto-submit to community reference if it could be top lap ──
    try {
      // Build CSV from parsed lap for submission
      const csvLines = ["time,speed,throttle,brake,gear,rpm,steerAngle,lateralG,longitudinalG"];
      parsed.rows.forEach(r => {
        csvLines.push(`${r.time.toFixed(3)},${r.speed.toFixed(1)},${r.throttle.toFixed(1)},${r.brake.toFixed(1)},${r.gear},${r.rpm ?? 0},${(r.steerAngle ?? 0).toFixed(2)},${(r.lateralG ?? 0).toFixed(4)},0`);
      });
      if (detectedTrack && csvLines.length > 200) {
        fetch("/api/reference/laps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            track: detectedTrack,
            lapTimeMs: parsed.lapTimeMs,
            csv: csvLines.join("\n"),
            car: filename.includes("porsche") ? "Porsche 992 GT3" :
                 filename.includes("mercedes") ? "Mercedes AMG GT3" :
                 filename.includes("mclaren") ? "McLaren 720S GT3" :
                 filename.includes("ferrari") ? "Ferrari 296 GT3" : "GT3",
          }),
        }).catch(() => {});
      }
    } catch {}

    await yieldToMain();
    if (ticket !== generation.current) return;

    // ── Archive this lap to local history (full data → re-openable + personal reference) ──
    try {
      const tl = filename.toLowerCase();
      const carName = tl.includes("porsche") ? "Porsche 992 GT3" :
        tl.includes("mercedes") ? "Mercedes AMG GT3" :
        tl.includes("mclaren") ? "McLaren 720S GT3" :
        tl.includes("ferrari") ? "Ferrari 296 GT3" :
        tl.includes("audi") ? "Audi R8 LMS GT3" :
        tl.includes("lamborghini") || tl.includes("huracan") ? "Lamborghini Huracán GT3" :
        tl.includes("bmw") ? "BMW M4 GT3" :
        tl.includes("aston") ? "Aston Martin V8 GT3" : null;
      saveLapToHistory({
        id:           result.lapId,
        filename,
        trackId:      detectedTrack,
        trackName:    detectTrack(filename).name,
        car:          carName,
        lapTimeMs:    parsed.lapTimeMs,
        overallScore: result.overallScore,
        hasReference: result.hasReference,
        uploadedAt:   new Date().toISOString(),
      }, serializeLap(parsed));
    } catch { /* storage unavailable / quota → ignore */ }

    const entry    = buildHistoryEntry(filename, result, parsed.lapTimeMs, profile.style);
    const prog     = computeProgress(entry);
    const isFirst  = prog.entries.length <= 1;
    saveEntry(entry);
    setProgress(prog);

    // Award XP for this lap
    awardLapXP(result, prog.improvementMs, isFirst);

    persistIssues(entry.id, result);
    const patterns = analysePatterns();
    setPatternReport(patterns);

    const coach = buildCoachMessage(result, prog, profile, patterns);
    setCoachMessage(coach);

    const hasGoals = getActiveGoals().length > 0;
    const actions  = buildNextActions(result, patterns, hasGoals);
    setNextActions(actions);

    setPositives(getPositiveFeedback(result));
    updateGoalsFromAnalysis(result, parsed.lapTimeMs);
    updateDailyGoalFromAnalysis(result);

    // Level + rank
    const lvl  = computeLevelProgress(profile);
    const rank = computeRank(result, parsed.lapTimeMs);
    setLevelProgress(lvl);
    setDriverRank(rank);

    const wow = buildWowSummary(result, prog, profile);
    setWowSummary(wow);

    const segLabels = result.segmentAnalyses.map((sa) => ({
      startDist: sa.segment.startDist, label: sa.segment.label,
    }));
    setHeatmapData(buildHeatmapData(parsed.rows, result.delta, segLabels));

    setUploadState({
      status: "done", error: null, filename,
      parsedLap: parsed, analysisResult: result,
    });

    wowTimer.current = setTimeout(() => { if (ticket === generation.current) setShowWow(true); }, 300);
  }, []);

  const handleFile = useCallback(async (file: File) => {
    const ticket = cancelPending();
    setShowWow(false);
    if (file.size > 50 * 1024 * 1024) {
      setUploadState((s) => ({ ...s, status: "error", error: "File too large (max 50 MB)" }));
      return;
    }
    // Only formats the parser actually decodes. Binary formats such as iRacing .ibt would
    // otherwise be read as text and fail with a misleading "missing column" error.
    const ext = file.name.toLowerCase().split(".").pop() ?? "";
    if (!SUPPORTED_EXTS.includes(ext)) {
      setUploadState((s) => ({ ...s, status: "error", filename: file.name,
        error: ext === "ibt" ? "ds.err.ibt" : `ds.err.format|.${ext}` }));
      return;
    }
    setUploadState({ status: "parsing", error: null, filename: file.name, parsedLap: null, analysisResult: null });
    try {
      // parseFile awaits file.text(), so the "parsing" state paints before CPU work starts.
      await run(await parseFile(file), file.name, ticket);
    } catch (err) {
      if (ticket !== generation.current) return;
      setUploadState((s) => ({ ...s, status: "error", error: err instanceof Error ? err.message : "Parse error" }));
    }
  }, [run, cancelPending]);

  const loadSampleData = useCallback(async () => {
    const ticket = cancelPending();
    setShowWow(false);
    setUploadState({ status: "parsing", error: null, filename: "sample_lap.csv", parsedLap: null, analysisResult: null });
    try {
      const { SAMPLE_REFERENCE_CSV } = await import("@/lib/telemetry/reference");
      const base = await parseFile(new File([new Blob([SAMPLE_REFERENCE_CSV], { type: "text/csv" })], "sample_lap.csv"));
      const brakingEvents = base.channelStats.brakingEvents;
      const rows = base.rows.map((r, i) => {
        const near = brakingEvents.some((ev) => i >= ev.startIdx - 6 && i < ev.startIdx);
        return { ...r, speed: r.speed * 0.965, brake: near ? Math.min(100, r.brake + 18) : r.brake, throttle: (i > 8 && i < 18) ? Math.max(0, r.throttle - 22) : r.throttle };
      });
      let dist = 0; rows[0].lapDist = 0;
      for (let i = 1; i < rows.length; i++) {
        dist += ((rows[i].speed + rows[i-1].speed) / 2 / 3.6) * (rows[i].time - rows[i-1].time);
        rows[i].lapDist = dist;
      }
      await run({
        ...base, rows, lapTimeMs: Math.round(base.lapTimeMs * 1.028),
        id: `sample_${Date.now()}`,
        channelStats: { ...base.channelStats, maxSpeed: Math.max(...rows.map((r) => r.speed)), minSpeed: Math.min(...rows.map((r) => r.speed)) },
      }, "sample_lap.csv", ticket);
    } catch (err) {
      if (ticket !== generation.current) return;
      setUploadState((s) => ({ ...s, status: "error", error: err instanceof Error ? err.message : "Sample load error" }));
    }
  }, [run, cancelPending]);

  const reset      = useCallback(() => {
    cancelPending();
    setUploadState(INITIAL); setRefLap(null); setChartCh(null);
    setDriverProfile(null); setWowSummary(null); setProgress(null);
    setHeatmapData(null); setPatternReport(null); setCoachMessage(null);
    setNextActions([]); setPositives([]); setLevelProgress(null); setDriverRank(null);
    setShowWow(false);
  }, [cancelPending]);

  const dismissWow = useCallback(() => {
    if (wowTimer.current) clearTimeout(wowTimer.current);
    setShowWow(false);
  }, []);

  return (
    <TelemetryContext.Provider value={{
      uploadState, refLap, chartChannels, driverProfile, wowSummary, progress,
      heatmapData, patternReport, coachMessage, nextActions, positives,
      levelProgress, driverRank, showWow, dismissWow, handleFile, reset, loadSampleData,
    }}>
      {children}
    </TelemetryContext.Provider>
  );
}

export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error("useTelemetry must be used within TelemetryProvider");
  return ctx;
}
