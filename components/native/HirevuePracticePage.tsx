import { HeroTool, ToolFrame, Section, Faq, Closing } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import MockInterviewStudio from "./MockInterviewStudio";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export default function HirevuePracticePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const last = content.sections[content.sections.length - 1];
  const actionLabel = content.ctas[0]?.label ?? "Start a timed practice set";
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="studio" title={content.h1} intro={content.heroText}>
          <ToolFrame id="studio-frame" label={strings["studio.frameLabel"]} state="idle">
            <MockInterviewStudio strings={strings} toolSectionId="studio" />
          </ToolFrame>
        </HeroTool>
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
              title={last.title}
              line={last.body ?? ""}
              action={<a className="ss-primary" href="#studio">{actionLabel}</a>}
            />
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
