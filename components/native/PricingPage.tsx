import { Section, Faq, Closing } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export default function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const faqItems = content.faq?.length
    ? content.faq
    : (content.sections.find((section) => section.id === "faq")?.items ?? []).map((item) => ({ question: item.title, answer: item.body }));
  const copySections = content.sections.filter((section) => section.id !== "faq");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="pricing-plans" title={content.h1} lead={content.heroText} level={1}>
          <p className="vip-note">{strings["pricing.pausedNote"]}</p>
        </Section>
        {copySections.map((section) => (
          <CopySection key={section.id} section={section as PageSection} />
        ))}
        {faqItems.length ? (
          <Section id="faq" title="Frequently asked questions">
            <Faq items={faqItems.map((entry, index) => ({ key: String(index), question: entry.question, answer: entry.answer }))} />
          </Section>
        ) : null}
        <Closing
          id="start"
          title={strings["pricing.closingTitle"]}
          line={strings["pricing.closingLine"]}
          action={<a className="ss-primary" href="/mock-video-interview/">{strings["pricing.closingAction"]}</a>}
        />
      </main>
      <SiteFooter />
    </>
  );
}
