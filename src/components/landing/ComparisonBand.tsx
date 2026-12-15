const points = [
  { label: "Cost", ours: "Free to start", developer: "$100–$120 per signature" },
  { label: "Turnaround", ours: "Ready in minutes", developer: "Days to weeks" },
  { label: "Revisions", ours: "Edit anytime", developer: "Back-and-forth requests" },
];

export default function ComparisonBand() {
  return (
    <section
      aria-labelledby="comparison-band-title"
      className="text-white"
      style={{ background: "linear-gradient(90deg, #022977 0%, #022977 62%, #245FD4 100%)" }}
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 py-8 sm:grid-cols-3 lg:grid-cols-4 lg:items-center lg:gap-0 lg:px-12 lg:py-9 lg:[@media(max-height:650px)]:py-4 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <h2
          id="comparison-band-title"
          className="font-heading text-xl font-semibold leading-tight sm:col-span-3 lg:col-span-1 lg:text-[24px]"
        >
          Developer vs.
          <br className="hidden lg:block" /> Sig Signature
        </h2>

        {points.map((point) => (
          <dl key={point.label} className="border-l border-white/15 pl-5 lg:pl-6">
            <dt className="font-body text-[12px] font-semibold uppercase tracking-wide text-blue-100/80">
              {point.label}
            </dt>
            <dd className="font-heading mt-1 text-lg font-semibold lg:text-[22px]">
              <span className="sr-only">Sig Signature: </span>
              {point.ours}
            </dd>
            <dd className="font-body mt-1 text-[13px] text-blue-100/80">
              <span className="sr-only">Developer: </span>
              {point.developer}
            </dd>
          </dl>
        ))}
      </div>
    </section>
  );
}
