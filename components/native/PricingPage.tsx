import { Suspense } from "react";
import { Section, Faq, Closing, Plans, PlanCard } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import { PricingNotice } from "./PricingNotice";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

function checkoutAction(tier: string, label: string) {
  return (
    <a href={`/api/pay/checkout?plan=${tier}`} data-shipsite-checkout data-product={tier}>
      {label}
    </a>
  );
}

export default function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const faqItems = content.faq?.length
    ? content.faq
    : (content.sections.find((section) => section.id === "faq")?.items ?? []).map((item) => ({ question: item.title, answer: item.body }));
  const copySections = content.sections.filter((section) => section.id !== "faq");
  const saves = ["Up to 20 saved question sets", "12 months of progress history", "No cap on practice sessions"];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="pricing-plans" title={content.h1} lead={content.heroText} level={1}>
          <Plans periods={{ month: "Monthly", year: "Yearly", label: "Monthly or yearly billing" }}>
            <PlanCard
              name="Free"
              price="$0"
              features={["No sign-up, no card", "No cap on practice sessions", "Recordings stay on your device"]}
              action={<a href="/mock-video-interview/">Start free</a>}
            />
            <PlanCard
              name="Pro"
              price="$6"
              period="/month"
              billing="month"
              featured
              features={saves}
              terms="$6/month renews monthly until cancelled. Cancel anytime via Manage subscription below — you keep access until the end of the period you have paid for."
              action={checkoutAction("pro", "Start Pro")}
            />
            <PlanCard
              name="Pro yearly"
              price="$60"
              period="/year"
              terms="$5 a month equivalent — save about 17% against paying monthly."
              billing="year"
              features={saves}
              action={checkoutAction("pro-annual", "Start Pro yearly")}
            />
            <PlanCard
              name="Prep Pass (30 days)"
              price="$12"
              period="once"
              terms="30 access days for one interview deadline. Charged once — it expires after 30 days, with nothing to cancel."
              features={["Up to 20 saved question sets", "1 month of progress history", "No cap on practice sessions"]}
              action={checkoutAction("prep-pass", "Buy the Prep Pass")}
            />
          </Plans>
          <p style={{ marginTop: "var(--space-4, 1.5rem)" }}>
            <a data-shipsite-billing-portal href="/api/pay/portal">Manage subscription</a>
            <span aria-hidden="true"> · </span>Already subscribed? Manage or cancel your plan from your billing portal.
          </p>
          <Suspense fallback={null}>
            <PricingNotice />
          </Suspense>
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
