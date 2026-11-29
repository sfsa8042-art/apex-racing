import { ACADEMY_MODULES } from "@/lib/academy/content";
import { LandingPage, type ModuleSummary } from "@/components/landing/LandingPage";

/** Server wrapper: only a compact module summary (not lesson text) reaches the client bundle. */
export default function Page() {
  const modules: ModuleSummary[] = ACADEMY_MODULES.map(m => ({
    id: m.id, number: m.number, title: m.title, tier: m.tier,
    lessons: m.lessons.length, durationMin: m.durationMin,
  }));
  return <LandingPage modules={modules} />;
}
