import LegalDoc from "./LegalDoc";
import type { PageContent } from "@/lib/content";
import type { Route } from "@/lib/content";

export default function PrivacyPage({ route, content }: { route: Route; content: PageContent }) {
  return <LegalDoc route={route} content={content} />;
}
