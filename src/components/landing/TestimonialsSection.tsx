import styles from "./TestimonialsSection.module.css";

type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
  rating: number;
  highlighted?: boolean;
};

const testimonials: Testimonial[] = [
  {
    quote:
      "I built our whole team’s signatures in ten minutes. Every email now looks consistent and professional, and it works in Gmail and Outlook.",
    name: "Olivia Richardson",
    role: "Marketing Lead, New York",
    initials: "OR",
    rating: 5,
  },
  {
    quote:
      "The templates are clean and the customization is exactly what I needed. My logo, colors and social links all look sharp.",
    name: "Sophia Mitchell",
    role: "Freelance Designer, London",
    initials: "SM",
    rating: 4.5,
  },
  {
    quote:
      "I used to dread editing signatures in HTML. Now I pick a template, paste it in, and I’m done. It’s a huge time saver.",
    name: "Aisha Khan",
    role: "Founder, London",
    initials: "AK",
    rating: 5,
    highlighted: true,
  },
  {
    quote:
      "Clients keep mentioning how polished our emails look. The click-to-book button in my signature has already brought more meetings.",
    name: "Mia Lawrence",
    role: "Sales Manager, Toronto",
    initials: "ML",
    rating: 4,
  },
  {
    quote:
      "Free to start and simple to use. We upgraded to Pro for the team features and it paid for itself in the first week.",
    name: "Emily Sanders",
    role: "Operations, Sydney",
    initials: "ES",
    rating: 4.5,
  },
  {
    quote:
      "Rolling out one signature to 80 people used to take days. With Sig Signature it took one afternoon.",
    name: "Priya Deshmukh",
    role: "HR Manager, Mumbai",
    initials: "PD",
    rating: 5,
    highlighted: true,
  },
  {
    quote:
      "The live preview makes it easy. I can see exactly how my signature will look before I copy it into my email app.",
    name: "Hannah Berg",
    role: "Consultant, Berlin",
    initials: "HB",
    rating: 4,
  },
  {
    quote:
      "Our signatures finally match our brand. The setup was quick and the result looks like a designer made it.",
    name: "Zara Ahmed",
    role: "Agency Owner, Lahore",
    initials: "ZA",
    rating: 4.5,
  },
];

// Grey stars underneath, gold stars clipped on top to the rating width (allows halves).
function Stars({ rating, dark }: { rating: number; dark?: boolean }) {
  return (
    <div role="img" aria-label={`${rating} out of 5 stars`} className="relative w-max text-sm tracking-[3px]">
      <span className={dark ? "text-white/30" : "text-slate-300"}>★★★★★</span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-[#F5B82E]"
        style={{ width: `${(rating / 5) * 100}%` }}
      >
        ★★★★★
      </span>
    </div>
  );
}

function TestimonialCard({ item }: { item: Testimonial }) {
  const dark = item.highlighted;
  return (
    <figure
      className={`flex h-full w-[280px] flex-col rounded-2xl border p-6 sm:w-[352px] ${
        dark ? "border-transparent text-white" : "border-[#E3E8F5] bg-white text-[#0F1B4C]"
      }`}
      style={dark ? { background: "linear-gradient(135deg, #0B1A55 0%, #245FD4 100%)" } : undefined}
    >
      <Stars rating={item.rating} dark={dark} />
      <blockquote className="font-body mt-4 text-[15px] font-medium leading-relaxed">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-auto flex items-center gap-3 pt-5">
        <span
          aria-hidden="true"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-[13px] font-bold ${
            dark ? "bg-white text-[#245FD4]" : "text-white"
          }`}
          style={dark ? undefined : { background: "linear-gradient(135deg, #245FD4 0%, #022977 100%)" }}
        >
          {item.initials}
        </span>
        <span>
          <span className="font-heading block text-[15px] font-semibold leading-tight">{item.name}</span>
          <span className={`font-body block text-[13px] ${dark ? "text-blue-100/80" : "text-slate-500"}`}>
            {item.role}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export default function TestimonialsSection() {
  return (
    <section className="bg-[#FCFCFC] py-12 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-heading text-[clamp(1.75rem,1.1rem+2vw,2.5rem)] font-semibold leading-tight tracking-tight text-[#0F1B4C] [text-wrap:balance] lg:text-[43px] xl:text-[49px]">
          What people say about <span className="text-[#245FD4]">Sig Signature</span>
        </h2>
        <p className="font-body mx-auto mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-500 sm:text-base">
          Don’t just take our word for it. See how teams and freelancers turned their email signature into a
          professional first impression.
        </p>
      </div>

      <div className={`${styles.viewport} mt-10 py-1`} tabIndex={0} aria-label="Customer testimonials">
        <div className={styles.track}>
          {[0, 1, 2, 3].map((copy) => (
            <ul key={copy} aria-hidden={copy > 0 || undefined} className={`flex ${copy > 0 ? styles.copy : ""}`}>
              {testimonials.map((item) => (
                <li key={item.name} className="mr-5">
                  <TestimonialCard item={item} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
