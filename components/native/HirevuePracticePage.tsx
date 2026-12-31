import { Section, Faq, Closing } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export default function HirevuePracticePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const actionLabel = content.ctas[0]?.label ?? "Start a timed practice set";
  const last = content.sections[content.sections.length - 1];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="studio" title={content.h1} lead={content.heroText} level={1}>
          <p>
            <a className="ss-primary" href="/mock-video-interview/">{actionLabel}</a>
          </p>
        </Section>
        <article>
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section as PageSection} />
          ))}
          {content.faq?.length ? (
            <Section id="faq" title="Frequently asked questions">
              <Faq items={content.faq.map((entry, index) => ({ key: String(index), question: entry.question, answer: entry.answer }))} />
            </Section>
          ) : null}
          {last ? (
            <Closing
              id="start"
              title="Ready to practise the question?"
              line="Choose Custom in the studio, enter the prompt and save your first report before trying a shorter answer."
              action={<a className="ss-primary" href="/mock-video-interview/">{actionLabel}</a>}
            />
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
