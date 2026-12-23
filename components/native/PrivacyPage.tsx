import LegalDoc from "./LegalDoc";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export default function PrivacyPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return <LegalDoc route={route} content={content} config={config} />;
}
