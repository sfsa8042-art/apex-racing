import { ACADEMY_MODULES } from "@/lib/academy/content";
import { SAMPLE_REFERENCE_CSV } from "@/lib/telemetry/reference";
import { LandingPage, type ModuleSummary, type SampleTrace } from "@/components/landing/LandingPage";

/** Columns of the built-in sample lap, read on the server so no parser ships to the landing page. */
function sampleTrace(): SampleTrace {
  const [head, ...lines] = SAMPLE_REFERENCE_CSV.trim().split(/\r?\n/);
  const cols = head.split(",").map(c => c.trim().toLowerCase());
  const at = (name: string) => cols.indexOf(name);
  const rows = lines.map(l => l.split(",").map(Number));
  const pick = (name: string) => rows.map(r => r[at(name)]);
  return { time: pick("time"), speed: pick("speed"), throttle: pick("throttle"), brake: pick("brake") };
}

/** Server wrapper: only compact summaries (not lesson text or parsers) reach the client bundle. */
export default function Page() {
  const modules: ModuleSummary[] = ACADEMY_MODULES.map(m => ({
    id: m.id, number: m.number, title: m.title, tier: m.tier,
    lessons: m.lessons.length, durationMin: m.durationMin,
  }));
  return <LandingPage modules={modules} trace={sampleTrace()} />;
}
