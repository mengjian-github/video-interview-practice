import { HeroTool, Section, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

// The behavioral STAR question-list guide (route reserved by the SEO contract).
// Same frame as its sibling guides: site header and footer, one hero with the
// page's calls to action, the reading sections in the copy's own order, related
// pages, the FAQ and the closing action back into the practice pages. No tool
// lives here — the guide teaches the STAR structure and hands the reader to
// /mock-video-interview/ and /one-way-video-interview/ where they are ready to
// record, so the tool stays in one place.
export default function BehavioralInterviewQuestionsStarPage({ content, config }: NativeRouteProps) {
  const faqItems = (content.faq ?? []).map((entry, index) => ({
    key: String(index),
    question: entry.question,
    answer: inline(entry.answer),
  }));
  const related: { label: string; href: string; line: string }[] = [
    {
      label: "Mock video interview",
      href: "/mock-video-interview/",
      line: "Record each of the eight questions against a real clock in the studio, then review the timings your takes actually used.",
    },
    {
      label: "One-way video interview",
      href: "/one-way-video-interview/",
      line: "Practise the recorded format where answers are submitted rather than spoken live.",
    },
  ];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="guide" title={content.h1} intro={content.heroText}>
          <span className="ss-actions">
            {content.ctas.map((cta) => (
              <a key={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"} href={cta.href}>
                {cta.label}
              </a>
            ))}
          </span>
        </HeroTool>
        <article>
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section} />
          ))}

          <Section id="related-pages" title="Related pages">
            <Cards>
              {related.map((entry) => (
                <article key={entry.href} className="ss-card">
                  <h3><a href={entry.href}>{entry.label}</a></h3>
                  <p>{inline(entry.line)}</p>
                </article>
              ))}
            </Cards>
          </Section>

          <Section id="faq" title="Frequently asked questions">
            <Faq items={faqItems} />
          </Section>

          <Closing
            id="start"
            title="Record the eight questions on camera"
            line="Structure is the half you have just read; delivery is the other half. Take the eight questions into the studio and time each answer for real."
            action={<a className="ss-primary" href="/mock-video-interview/">Practise a mock video interview</a>}
          />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
