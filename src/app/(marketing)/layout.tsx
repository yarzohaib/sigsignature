import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import AnnouncementBanner from "@/components/common/AnnouncementBanner";

/**
 * Runs before first paint: plays the landing intro (HeroIntro) on every full load
 * of "/" (first visit, refresh, hard refresh), but not when coming back with the
 * browser's Back/Forward buttons, and never for reduced motion. In-app navigation
 * doesn't reload the page, so this doesn't run and the intro doesn't replay.
 * Without JS nothing is set and the page shows normally.
 */
const INTRO_SCRIPT = `(function(){try{if(location.pathname!=="/")return;var n=performance.getEntriesByType("navigation")[0];if(n&&n.type==="back_forward")return;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;document.documentElement.setAttribute("data-intro","play")}catch(e){}})();`;

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
      {/* Background ambient lighting matching Figma design system across marketing pages */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1000px] overflow-hidden"
      >
        <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-50 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
        <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-50 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
      </div>

      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <AnnouncementBanner />
      <Navbar />
      <div className="flex-1 flex flex-col">{children}</div>
      <Footer />
    </div>
  );
}
