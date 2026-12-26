import { Faq, Section } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent, PageSection, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export default function LegalDoc({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="legal-doc" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => (
          <CopySection key={section.id} section={section as PageSection} />
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Frequently asked questions">
            <Faq items={content.faq.map((entry, index) => ({ key: String(index), question: entry.question, answer: entry.answer }))} />
          </Section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
