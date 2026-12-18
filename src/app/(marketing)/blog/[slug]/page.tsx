import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { ComponentType } from "react";
import { BlogPostJsonLd, BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/StructuredData";
import { BLOG_POSTS } from "@/lib/blogData";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/cms";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";
import BlogSidebar, { BlogMobileShareTags, BlogMobileToc } from "@/components/blog/BlogSidebar";
import BlogFaq from "@/components/blog/BlogFaq";
import BlogLikeButton from "@/components/blog/BlogLikeButton";
import { cleanBlogMarkdown, extractHeadings, getPostTags, splitFaqFromMarkdown, stripInlineMarkdown } from "@/lib/blogUtils";

const MarkdownRendererComponent = MarkdownRenderer as unknown as ComponentType<{ content: string }>;

export const revalidate = 60;
// Posts published from the Admin Panel are rendered on demand.
export const dynamicParams = true;

function absoluteImageUrl(src?: string): string {
  if (!src) return "https://www.sigsignature.com/og-image.png";
  return /^https?:\/\//i.test(src) ? src : `https://www.sigsignature.com${src}`;
}

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const found = await getBlogPostBySlug(slug);

  if (!found) {
    return {
      title: "Story Not Found | Sig Signature",
    };
  }

  const { post, cms } = found;
  const postUrl = `https://www.sigsignature.com/blog/${post.slug}`;
  const imageUrl = absoluteImageUrl(post.coverImage);
  const metaTitle = cms?.metaTitle || `${post.title} | Sig Signature`;
  const metaDescription = cms?.metaDescription || post.excerpt;

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: {
      canonical: postUrl,
    },
    openGraph: {
      title: cms?.metaTitle || post.title,
      description: metaDescription,
      url: postUrl,
      siteName: "Sig Signature",
      type: "article",
      publishedTime: post.publishedAt,
      authors: [post.author.name],
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: cms?.metaTitle || post.title,
      description: metaDescription,
      images: [imageUrl],
    },
  };
}

/** Small words that read badly as the first word of the highlighted phrase. */
const ACCENT_CONNECTORS = new Set(["a", "an", "and", "the", "to", "of", "on", "in", "for", "with", "at", "by", "or", "vs", "is"]);

/**
 * Splits a post title so its last words can carry the brand gradient, matching the
 * other marketing page headings. Highlights the last two words, or three when the
 * phrase would otherwise start with a connector ("Straight to Spam", "Break on iPhone").
 */
function splitTitleAccent(title: string): { lead: string; accent: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 2) return { lead: "", accent: words.join(" ") };
  let count = 2;
  if (words.length > 3 && ACCENT_CONNECTORS.has(words[words.length - 2].toLowerCase())) count = 3;
  return { lead: words.slice(0, -count).join(" "), accent: words.slice(-count).join(" ") };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const found = await getBlogPostBySlug(slug);

  if (!found) {
    notFound();
  }

  const { post, cms } = found;
  const allPosts = await getAllBlogPosts();
  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 4);
  const { body, faqs } = splitFaqFromMarkdown(cleanBlogMarkdown(post.contentMarkdown));
  const headings = extractHeadings(body);
  if (faqs.length > 0) {
    headings.push({ id: "frequently-asked-questions", text: "Frequently Asked Questions" });
  }
  // Posts from the Admin Panel carry their own tags; built-in posts fall back to category tags.
  const tags = cms?.tags?.length ? cms.tags : getPostTags(post);
  const postUrl = `https://www.sigsignature.com/blog/${post.slug}`;
  const imageUrl = absoluteImageUrl(post.coverImage);

  return (
    <div className="relative flex flex-1 flex-col font-body text-slate-900 selection:bg-brand selection:text-white">

      <BlogPostJsonLd
        title={post.title}
        description={post.excerpt}
        url={postUrl}
        publishedAt={post.publishedAt}
        authorName={post.author.name}
        imageUrl={imageUrl}
      />

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: "Blog", url: "https://www.sigsignature.com/blog" },
          { name: post.title, url: postUrl },
        ]}
      />
      {faqs.length > 0 && (
        <FaqJsonLd faqs={faqs.map(({ question, answer }) => ({
          question: stripInlineMarkdown(question),
          answer: stripInlineMarkdown(answer),
        }))} />
      )}

      <main className="flex-1">
        <article className="pt-24 pb-16 sm:pt-28 sm:pb-20 lg:pt-14">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            {/* Back link */}
            <Link
              href="/blog"
              className="group inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 py-1.5 pl-1.5 pr-4 text-[13px] font-semibold leading-none text-slate-700 shadow-2xs backdrop-blur-sm transition-colors hover:border-[#245FD4]/40 hover:text-[#245FD4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 focus-visible:ring-offset-2 sm:text-sm"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#245FD4] transition-colors duration-200 group-hover:bg-[#245FD4] group-hover:text-white"
              >
                <svg
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
              </span>
              <span>Back to all stories</span>
            </Link>

            {/* Category eyebrow */}
            <div className="mt-5 sm:mt-6">
              <span className="font-body inline-flex items-center rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-3 py-1 text-xs font-semibold text-white shadow-xs">
                {post.category}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-10 sm:mt-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
              {/* Main column */}
              <div className="min-w-0">
                {/* Article Heading */}
                <h1
                  className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#101B30] tracking-[-0.05em] leading-[1.16] [text-wrap:balance]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  {(() => {
                    const { lead, accent } = splitTitleAccent(post.title);
                    return (
                      <>
                        {lead && `${lead} `}
                        <span className="bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
                          {accent}
                        </span>
                      </>
                    );
                  })()}
                </h1>

                {/* Author row: avatar, name, date · reading time, save */}
                <div className="mt-5 sm:mt-6 flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{
                      background:
                        "radial-gradient(circle at 35% 35%, #3B82F6 0%, #1E40AF 50%, #0B1C43 100%)",
                    }}
                    aria-hidden="true"
                  >
                    SS
                  </span>
                  <div className="min-w-0 flex-1 font-body">
                    <p className="truncate text-sm font-semibold text-slate-800">{post.author.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                      <time>{post.publishedAt}</time>
                      <span aria-hidden="true" className="text-slate-300">&middot;</span>
                      <span>{post.readingTime}</span>
                    </p>
                  </div>
                  <div className="shrink-0">
                    <BlogLikeButton slug={post.slug} />
                  </div>
                </div>

                {/* Mobile/tablet: share + Tags toggle in one row (desktop shows them in the sidebar) */}
                <BlogMobileShareTags url={postUrl} title={post.title} tags={tags} className="mt-5 lg:hidden" />

                {/* Cover Image (if available) */}
                {post.coverImage && (
                  <div className="mt-5 sm:mt-8 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-md">
                    <Image
                      src={post.coverImage}
                      alt={post.title}
                      width={1280}
                      height={720}
                      priority
                      className="w-full h-auto object-cover"
                    />
                  </div>
                )}

                {/* Whitepaper PDF Download Bar (if available) */}
                {post.pdfUrl && (
                  <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-5 shadow-xs">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#245FD4] text-white shadow-xs">
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="font-heading text-sm font-bold text-slate-900">
                          Download Executive Whitepaper (PDF)
                        </h4>
                        <p className="font-body text-xs text-slate-500">
                          Complete whitepaper with benchmarks, Word specifications, and code snippets.
                        </p>
                      </div>
                    </div>

                    <a
                      href={post.pdfUrl}
                      download="why-outlook-uses-microsoft-word-to-render-html.pdf"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-2.5 font-body text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:opacity-95 shrink-0"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span>Download PDF</span>
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                      </svg>
                    </a>
                  </div>
                )}

                {/* Mobile/tablet: collapsible table of contents */}
                {headings.length > 0 && (
                  <div className="mt-6">
                    <BlogMobileToc headings={headings} />
                  </div>
                )}

                {/* Markdown Body (FAQ block removed, it renders below) */}
                <div className="mt-6 sm:mt-8 lg:mt-10">
                  <MarkdownRendererComponent content={body} />
                </div>

                {/* FAQ, same look as the homepage, only when the post has questions */}
                <BlogFaq faqs={faqs} />
              </div>

              {/* Sidebar */}
              <BlogSidebar
                url={postUrl}
                title={post.title}
                headings={headings}
                tags={tags}
                related={relatedPosts.map((r) => ({
                  slug: r.slug,
                  title: r.title,
                  publishedAt: r.publishedAt,
                  visualType: r.visualType,
                  coverImage: r.coverImage,
                }))}
              />
            </div>
          </div>
        </article>

      </main>

    </div>
  );
}
