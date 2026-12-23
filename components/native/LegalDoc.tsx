import { Section } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import type { PageContent, PageSection } from "@/lib/content";
import type { Route } from "@/lib/content";

export default function LegalDoc({ route, content }: { route: Route; content: PageContent }) {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Section id="legal-doc" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => (
          <CopySection key={section.id} section={section as PageSection} />
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
