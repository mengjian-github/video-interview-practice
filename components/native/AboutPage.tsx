import { Section, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export default function AboutPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const last = content.sections[content.sections.length - 1];
  const primary = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((cta) => cta !== primary);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="about-intro" title={content.h1} lead={content.heroText} level={1} />
        <article>
          {content.sections.slice(0, -1).map((section) => (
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
              title={last.title}
              line={inline(last.body ?? "")}
              action={
                <span className="ss-actions">
                  {primary ? <a className="ss-primary" href={primary.href}>{primary.label}</a> : null}
                  {secondary ? <a className="ss-secondary" href={secondary.href}>{secondary.label}</a> : null}
                </span>
              }
            />
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
