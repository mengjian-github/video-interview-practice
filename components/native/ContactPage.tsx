"use client";

import { useState, type FormEvent } from "react";
import { Section } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export default function ContactPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus(strings["contact.sending"]);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form).entries()), path: window.location.pathname }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      if (response.ok && data?.ok) {
        setStatus(strings["contact.stored"]);
        form.reset();
      } else {
        setStatus(strings["contact.failed"]);
      }
    } catch {
      setStatus(strings["contact.failed"]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <Section id="contact-form" title={content.h1} lead={content.heroText} level={1} />
        <Section id="contact-write" title={strings["contact.formTitle"]}>
          <article>
          <form data-shipsite-contact onSubmit={onSubmit} className="vip-contact-form">
            <label>
              {strings["contact.emailLabel"]}
              <input type="email" name="email" required autoComplete="email" placeholder={strings["contact.emailPlaceholder"]} />
            </label>
            <label>
              {strings["contact.messageLabel"]}
              <textarea name="message" required rows={6} placeholder={strings["contact.messagePlaceholder"]} />
            </label>
            <button type="submit" className="ss-primary" disabled={busy} aria-busy={busy}>
              {strings["contact.send"]}
            </button>
            <p data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
          </article>
        </Section>
        <article>
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section as PageSection} />
          ))}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
