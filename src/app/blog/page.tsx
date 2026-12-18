import Link   from "next/link";
import Nav    from "@/components/Nav";
import Footer from "@/components/Footer";
import BlogList from "@/components/BlogList";
import { CTABar } from "@/components/CTABlocks";
import { fetchAllBlogPosts, collectKeywords } from "@/lib/blogQueries";
import type { Metadata } from "next";
import { BUSINESS, pageMeta } from "@/lib/siteConfig";

export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Tesla Maintenance Guides and Field Notes",
  description: "Practical Tesla maintenance, charging, battery, warranty, tire, and diagnostic guidance from a Southern California mobile EV technician.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await fetchAllBlogPosts();
  const keywords = collectKeywords(posts);

  return (
    <>
      <Nav />
      <main id="main-content">

        {/* Hero */}
        <div className="bg-brand-green-dk px-5 py-14 border-b border-brand-border">
          <div className="max-w-4xl mx-auto">
            <span className="section-label text-white/80">Field Notes and Owner Guides</span>
            <h1 className="font-display font-semibold text-white text-4xl sm:text-5xl tracking-wide mb-4">
              Practical Tesla Information From the Service Van
            </h1>
            <p className="font-body text-white/85 text-lg max-w-xl leading-relaxed mb-6">
              Ray writes about questions that come up during service calls: low-voltage warnings,
              charging behavior, tires, battery care, warranty terms, and what an alert means for the next step.
            </p>
            <div className="flex flex-wrap gap-4 font-body text-sm">
              <span className="text-white/85">Qualified independent repairer</span>
              <span className="text-white/60" aria-hidden="true">·</span>
              <span className="text-white/85">U.S. Marine veteran</span>
              <span className="text-white/60" aria-hidden="true">·</span>
              <span className="text-white/85">Mobile EV repair across Southern California (up to 100 driving miles)</span>
            </div>
          </div>
        </div>

        {/* Blog listing with filtering */}
        <div className="max-w-5xl mx-auto px-5 py-12">
          {posts.length === 0 ? (
            <div className="rounded-card border border-brand-border bg-brand-surface p-8 text-center">
              <p className="font-body text-brand-dark text-base mb-3">
                Field notes and guides are temporarily unavailable. Call or text Ray with any Tesla service question.
              </p>
              <a
                href={BUSINESS.phoneHref}
                className="font-body inline-flex items-center justify-center bg-brand-action text-white font-semibold text-sm px-5 py-2.5 rounded-lg hover:bg-brand-green-dk transition-colors"
              >
                Call {BUSINESS.phoneDisplay}
              </a>
            </div>
          ) : (
            <BlogList posts={posts} keywords={keywords} />
          )}
        </div>

        <CTABar />

        {/* Author strip */}
        <div className="bg-brand-canvas border-t border-brand-border px-5 py-8">
          <div className="max-w-4xl mx-auto flex items-center gap-5">
            <div className="w-14 h-14 rounded-full bg-brand-green-lt border-2 border-brand-green flex items-center justify-center font-display font-semibold text-brand-green text-lg shrink-0">
              RN
            </div>
            <div className="flex-1">
              <p className="font-display font-semibold text-brand-dark text-base tracking-wide">Ray Novelo</p>
              <p className="font-body text-xs text-brand-green mb-1">Owner, Ray&apos;s EV Service · Tesla specialist</p>
              <p className="font-body text-brand-muted text-sm leading-relaxed">
                U.S. Marine veteran and mobile Tesla diagnostic technician. Articles separate Ray&apos;s field observations
                from manufacturer guidance and link to primary sources when a claim depends on published technical information.
              </p>
            </div>
            <Link href="/about" className="font-body text-sm font-semibold text-brand-green border border-brand-green px-4 py-2 rounded-lg hover:bg-brand-green-lt transition-colors shrink-0">
              About Ray →
            </Link>
          </div>
        </div>

      </main>
      <Footer />
    </>
  );
}
