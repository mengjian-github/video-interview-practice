import LegalDoc from "./LegalDoc";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export default function CookiesPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  return <LegalDoc route={route} content={content} config={config} />;
}
