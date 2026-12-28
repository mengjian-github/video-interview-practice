import { HeroTool, Section, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { NativeRouteProps } from "./registry";

// The site's setup-and-pacing guide (2026-12-28: its own content file under
// content/video-interview-preparation.json). Same frame as its sibling guides:
// the site header and footer, one hero, the reading sections with the page's
// own copy, the FAQ and the closing action back into the practice pages. Pure
// content — no tool lives here; the practice CTA lands on the existing
// /mock-video-interview/ studio so the tool stays in one place.
export default function VideoInterviewPreparationPage({ content, config }: NativeRouteProps) {
  const faqItems = (content.faq ?? []).map((entry, index) => ({
    key: String(index),
    question: entry.question,
    answer: inline(entry.answer),
  }));
  const related: { label: string; href: string; line: string }[] = [
    { label: "Mock video interview", href: "/mock-video-interview/", line: "Run a timed mock in the browser studio: prep countdown, answer timer, replay and a report of your durations." },
    { label: "One-way video interview guide", href: "/one-way-video-interview/", line: "How the recorded format itself works — timers, retakes and deadlines on an asynchronous round." },
    { label: "STAR interview questions", href: "/behavioral-interview-questions-star/", line: "The STAR beat-by-beat timing split, with a worked 90-second answer shown second by second." },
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
            title="Run the check, then take a timed answer"
            line="Once the room, kit and framing pass the checklist above, put the pacing to the test: record one answer against the studio's clock and check where your time actually went."
            action={<a className="ss-primary" href="/mock-video-interview/">Run a timed mock interview</a>}
          />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
