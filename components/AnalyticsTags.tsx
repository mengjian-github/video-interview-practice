"use client";

// The owner's analytics tags, read from lib/site-config.json (analyticsTags)
// and loaded on the production build only. This component renders nothing;
// the tags are appended to document.head in an effect so a preview never
// measures a visitor and development never reports to the owner's vendors.
//
// Every address named below is one of those vendors' own bootstrap URLs,
// each derived from a value in siteConfig.analyticsTags. Plausible's script
// source is read from the config and is never written in this file.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

/** One script tag, appended once and tracked by src so a re-run adds nothing. */
function appendScript(head: HTMLHeadElement, src: string, attributes: Record<string, string> = {}): void {
  if ([...head.querySelectorAll("script")].some((node) => node.getAttribute("src") === src)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  head.appendChild(script);
}

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const head = document.head;
    const w = window as AnalyticsWindow;

    // Google Analytics 4: the config call is queued before the loader runs.
    if (typeof tags.ga4 === "string" && tags.ga4.trim()) {
      const ga4 = tags.ga4.trim();
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() {
        (w.dataLayer as unknown[]).push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", ga4);
      appendScript(head, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    // Microsoft Clarity: the queue exists before the tag script loads.
    if (typeof tags.clarity === "string" && tags.clarity.trim()) {
      const clarityId = tags.clarity.trim();
      w.clarity = w.clarity || function clarity() {
        const queue = (w.clarity as unknown as { q?: unknown[] }).q;
        if (queue) queue.push(arguments);
      };
      appendScript(head, `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`);
    }

    // Google Tag Manager: the container loader reads dataLayer.
    if (typeof tags.gtm === "string" && tags.gtm.trim()) {
      const gtm = tags.gtm.trim();
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(head, `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    // Cloudflare Web Analytics: the beacon token rides as data-cf-beacon.
    if (typeof tags.cloudflare === "string" && tags.cloudflare.trim()) {
      appendScript(head, "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare.trim() }),
      });
    }

    // Plausible: the src comes from the config, and only an https URL is used.
    const plausible = tags.plausible;
    if (plausible && typeof plausible.src === "string" && plausible.src.trim()) {
      try {
        const url = new URL(plausible.src.trim());
        if (url.protocol !== "https:") return;
        const attributes: Record<string, string> = {};
        if (typeof plausible.domain === "string" && plausible.domain.trim()) {
          attributes["data-domain"] = plausible.domain.trim();
        }
        appendScript(head, url.toString(), attributes);
      } catch {
        // An unparseable src is skipped rather than appended.
      }
    }
  }, []);

  return null;
}
