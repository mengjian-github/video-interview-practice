import { Section, Cards, Faq, Closing, inline, HeroTool } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

function GuideSection({ section }: { section: PageSection }) {
  const paragraphs = section.body
    ? section.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
    : [];
  const rest: PageSection = { ...section, body: "" };
  return (
    <CopySection section={rest}>
      {paragraphs.map((p, index) => (
        <p key={index}>{inline(p)}</p>
      ))}
    </CopySection>
  );
}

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
            <GuideSection key={section.id} section={section} />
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
