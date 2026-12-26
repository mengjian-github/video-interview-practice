"use client";

// The site's analytics loader. Renders nothing: in a useEffect that runs on
// production builds only (NEXT_PUBLIC_BUILD_ENV=production), it reads
// lib/site-config.json's analyticsTags and appends each vendor's tag to
// document.head. Every vendor bootstrap is ordinary code here, never script
// text, and every URL in this file belongs to one of these tags. Guards
// against duplicates, so a tag already on the page is never added twice.
import { useEffect } from "react";
import type { SiteConfig } from "@/lib/site-config";

type AnalyticsTags = NonNullable<SiteConfig["analyticsTags"]>;

export default function AnalyticsTags({ tags }: { tags?: AnalyticsTags | null }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (!tags || typeof document === "undefined") return;

    const head = document.head;
    const alreadyLoaded = (id: string) => document.getElementById(id) !== null;

    const addScript = (id: string, src: string, attrs: Record<string, string> = {}) => {
      if (alreadyLoaded(id) || document.querySelector(`script[src="${src}"]`)) return;
      const script = document.createElement("script");
      script.id = id;
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      head.appendChild(script);
    };

    // GA4
    const ga4 = tags.ga4;
    if (typeof ga4 === "string" && ga4 && !alreadyLoaded("analytics-ga4")) {
      const marker = document.createElement("script");
      marker.id = "analytics-ga4";
      head.appendChild(marker);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", ga4);
      addScript("analytics-ga4-src", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    // Microsoft Clarity
    const clarity = tags.clarity;
    if (typeof clarity === "string" && clarity && !alreadyLoaded("analytics-clarity")) {
      const marker = document.createElement("script");
      marker.id = "analytics-clarity";
      head.appendChild(marker);
      window.clarity =
        window.clarity ||
        function (...args: unknown[]) {
          (window.clarity.q = window.clarity.q || []).push(args);
        };
      addScript("analytics-clarity-src", `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    // Google Tag Manager
    const gtm = tags.gtm;
    if (typeof gtm === "string" && gtm && !alreadyLoaded("analytics-gtm")) {
      const marker = document.createElement("script");
      marker.id = "analytics-gtm";
      head.appendChild(marker);
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript("analytics-gtm-src", `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    // Cloudflare Web Analytics
    const cloudflare = tags.cloudflare;
    if (typeof cloudflare === "string" && cloudflare && !alreadyLoaded("analytics-cloudflare")) {
      const marker = document.createElement("script");
      marker.id = "analytics-cloudflare";
      head.appendChild(marker);
      addScript("analytics-cloudflare-src", "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    // Plausible (self-hosted by Shipsite: the src comes from the config)
    const plausible = tags.plausible;
    const plausibleSrc = typeof plausible?.src === "string" ? plausible.src : "";
    let plausibleUrl: URL | null = null;
    try {
      const candidate = new URL(plausibleSrc);
      if (candidate.protocol === "https:") plausibleUrl = candidate;
    } catch {
      plausibleUrl = null;
    }
    if (plausibleUrl && plausible?.domain) {
      addScript(
        "analytics-plausible",
        plausibleUrl.toString(),
        { "data-domain": plausible.domain },
      );
    }
  }, [tags]);

  return null;
}

// Ambient declarations for the vendor bootstraps this component writes.
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
    clarity: ((...args: unknown[]) => void) & { q?: unknown[][] };
  }
}
