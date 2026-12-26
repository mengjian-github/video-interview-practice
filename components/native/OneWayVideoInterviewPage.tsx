import { HeroTool, Section, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

// The site's newest definition guide (2026-01-27: its own content file under
// content/one-way-video-interview.json, route already in the plan). Same frame
// as its siblings: the site header and footer, one hero, the reading sections
// with the page's own copy, the FAQ and the closing action back into the
// practice pages. No tool lives here — the guide teaches the format and hands
// the reader to /mock-video-interview/ and /hirevue-practice/ where they are
// ready to try, so the tool stays in one place.
export default function OneWayVideoInterviewPage({ content, config }: NativeRouteProps) {
  const faqItems = (content.faq ?? []).map((entry, index) => ({
    key: String(index),
    question: entry.question,
    answer: inline(entry.answer),
  }));
  const related: { label: string; href: string; line: string }[] = [
    { label: "Mock video interview", href: "/mock-video-interview/", line: "Practise the full mock format, question by question, with feedback on the answers you give." },
    { label: "HireVue practice", href: "/hirevue-practice/", line: "Practise a timed set in the same on-screen conditions a one-way screen asks for." },
    { label: "STAR interview questions", href: "/behavioral-interview-questions-star/", line: "Answer eight common behavioral questions with STAR, rehearsed to a 90-second clock." },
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
            title="Practise a mock video interview"
            line="Now that you know the format, give one round a go in the studio: pick your role and level, choose how long each answer gets, and take the interview."
            action={<a className="ss-primary" href="/mock-video-interview/">Practise a mock video interview</a>}
          />
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
