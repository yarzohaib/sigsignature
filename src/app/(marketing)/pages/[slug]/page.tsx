import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import { getCmsPage, type CmsPageSection } from "@/lib/cms";

// Pages are created in the Admin Panel (Pages & Content) and rendered on demand.
export const revalidate = 60;
export const dynamicParams = true;

interface CmsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCmsPage(slug);
  if (!page) return { title: "Page Not Found | Sig Signature" };
  const url = `https://www.sigsignature.com/pages/${page.slug}`;
  const title = page.metaTitle || `${page.title} | Sig Signature`;
  const description = page.metaDescription || undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Sig Signature", type: "website" },
  };
}

function Section({ section }: { section: CmsPageSection }) {
  switch (section.type) {
    case "heading":
      return section.level === "h3" ? (
        <h3 className="mt-10 font-heading text-xl sm:text-2xl font-semibold text-[#101B30] tracking-tight">{section.text}</h3>
      ) : (
        <h2 className="mt-12 font-heading text-2xl sm:text-3xl font-semibold text-[#101B30] tracking-[-0.03em]">{section.text}</h2>
      );
    case "text":
      return (
        <div className="mt-6">
          <MarkdownRenderer content={section.content} />
        </div>
      );
    case "image":
      return (
        <figure className="mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided URL may be on any allowed host */}
          <img
            src={section.url}
            alt={section.alt}
            loading="lazy"
            className="w-full rounded-3xl border border-slate-200/80 object-cover shadow-sm"
          />
          {section.caption && (
            <figcaption className="mt-3 text-center font-body text-xs text-slate-500">{section.caption}</figcaption>
          )}
        </figure>
      );
    case "cta":
      return (
        <div className="mt-10 flex flex-col justify-between gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
          <div>
            <h3 className="font-heading text-lg sm:text-xl font-bold text-[#101B30]">{section.title}</h3>
            {section.text && <p className="mt-1 max-w-md font-body text-xs sm:text-sm text-[#64748B]">{section.text}</p>}
          </div>
          <Link
            href={section.buttonUrl}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-7 py-3 font-body text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
          >
            {section.buttonLabel}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      );
    case "faq":
      return (
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {section.items.map((item, i) => (
            <details key={i} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-sm sm:text-base font-semibold text-[#101B30]">
                {item.question}
                <span aria-hidden="true" className="text-[#245FD4] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 whitespace-pre-line font-body text-sm leading-relaxed text-slate-600">{item.answer}</p>
            </details>
          ))}
        </div>
      );
    default:
      return null;
  }
}

export default async function CmsPage({ params }: CmsPageProps) {
  const { slug } = await params;
  const page = await getCmsPage(slug);
  if (!page) notFound();

  const url = `https://www.sigsignature.com/pages/${page.slug}`;

  return (
    <main className="flex-1">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: page.title, url },
        ]}
      />
      <article className="pt-20 pb-20 sm:pt-24 sm:pb-24 lg:pt-16">
        <div className="mx-auto max-w-[860px] px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-[46px] font-bold leading-[1.2] tracking-tight text-[#101B30]">
            {page.title}
          </h1>
          <p className="mt-3 font-body text-xs font-medium text-slate-500">
            Last updated{" "}
            {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(page.updatedAt))}
          </p>
          {page.sections.map((section) => (
            <Section key={section.id} section={section} />
          ))}
        </div>
      </article>
      <div className="w-full border-t border-[#D7D7D7]" />
    </main>
  );
}
