import { Section, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

const PLANS: Array<{ id: string; match: RegExp; action: string }> = [
  { id: "pro", match: /\bpro\b(?!.*(annual|yearly))/i, action: "Start Pro" },
  { id: "pro-annual", match: /pro (annual|yearly)/i, action: "Start Pro annual" },
  { id: "season-pass", match: /season pass|prep pass/i, action: "Buy the Season Pass" },
];

function planFor(title: string) {
  return PLANS.filter((plan) => plan.match.test(title)).sort((a, b) => b.match.source.length - a.match.source.length)[0];
}

export default function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const faqItems = content.faq?.length
    ? content.faq
    : (content.sections.find((section) => section.id === "faq")?.items ?? []).map((item) => ({ question: item.title, answer: item.body }));
  const plansSection = content.sections.find((section) => section.id === "plans");
  const planItems = plansSection?.items ?? [];
  const copySections = content.sections.filter((section) => section.id !== "faq" && section.id !== "plans");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div id={plansSection?.id ?? "plans"}>
          <Section id="plans-header" title={content.h1} lead={content.heroText} level={1}>
            {planItems.length ? null : <p className="vip-note">{strings["pricing.pausedNote"]}</p>}
          </Section>
          {planItems.length ? (
          <div className="vip-plan-grid">
            {planItems.map((item) => {
              const plan = planFor(item.title);
              return (
                <article key={item.title} className="vip-plan-card" data-shipsite-plan={plan?.id ?? "free"}>
                  <h2>{item.title}</h2>
                  <p>{inline(item.body)}</p>
                  {plan ? (
                    <a
                      className="ss-primary"
                      href={`/api/pay/checkout?plan=${plan.id}`}
                      data-shipsite-checkout
                      data-product={plan.id}
                      data-shipsite-cta
                      data-shipsite-moment="page"
                    >
                      {plan.action}
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : null}
        </div>
        {copySections.map((section) => (
          <CopySection key={section.id} section={section as PageSection} />
        ))}
        <p className="vip-note" style={{ textAlign: "center" }}>
          <a href="/api/pay/portal" data-shipsite-billing-portal>Manage or cancel your plan</a>
        </p>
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
