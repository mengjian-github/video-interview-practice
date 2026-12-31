"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { AccountArea } from "../AccountArea";

const SKIP_LABEL = "Skip to content";

function isActive(href: string, path: string | null): boolean {
  if (!path) return false;
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href.replace(/\/$/, "") + "/");
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const at = currentPath ?? pathname ?? "";
  const [open, setOpen] = useState(false);
  const head = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = head.current;
    const trigger = bar?.querySelector<HTMLButtonElement>(".vip-menu-button");
    if (!bar || !trigger) return;
    const narrow = window.matchMedia("(max-width: 1000px)");
    const reset = () => {
      setOpen(false);
      bar.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => { d.open = false; });
    };
    const outside = (event: Event) => {
      const node = event.target;
      if (!(node instanceof Node)) return;
      if (!trigger.contains(node) && !bar.querySelector("#vip-mobile-nav")?.contains(node)) setOpen(false);
      bar.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => { if (!d.contains(node)) d.open = false; });
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      const group = bar.querySelector<HTMLDetailsElement>("details[open]");
      if (group) { group.open = false; group.querySelector("summary")?.focus(); return; }
      if (trigger.getAttribute("aria-expanded") !== "true") return;
      setOpen(false);
      trigger.focus({ preventScroll: true });
    };
    narrow.addEventListener("change", reset);
    document.addEventListener("focusin", outside);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      narrow.removeEventListener("change", reset);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  const groups = (config.navGroups ?? []) as Array<{ label: string; items: Array<{ label: string; href: string }> }>;
  const nav = (config.nav ?? []) as Array<{ label: string; href: string }>;

  return (
    <header ref={head} className="vip-header">
      <a className="skip-link" href="#main">{SKIP_LABEL}</a>
      <div className="vip-header-bar">
        <Link href="/" className="vip-brand" aria-label={config.brandName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
          <span>{config.brandName}</span>
        </Link>

        <nav className="vip-nav" aria-label="Main">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={isActive(item.href, pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
          {groups.map((group) => (
            <details key={group.label} className="vip-nav-group">
              <summary>{group.label}</summary>
              <div className="vip-nav-menu">
                {group.items.map((item) => (
                  <Link key={item.href} href={item.href} aria-current={isActive(item.href, pathname) ? "page" : undefined}>
                    {item.label}
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </nav>

        {/* Sign in with Google (account area) at the right end; free tools stay
            usable without signing in. */}
        <div className="vip-header-end">
          <div className="vip-wide-profile"><AccountArea /></div>
          <button
            type="button"
            className="vip-menu-button"
            aria-expanded={open}
            aria-controls="vip-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {open ? (
        <nav id="vip-mobile-nav" className="vip-mobile-nav" aria-label="Menu">
          {[...nav, ...groups.flatMap((group) => group.items)].map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} aria-current={isActive(item.href, pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
          <AccountArea layout="list" />
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  const groups = (config.footerGroups ?? []) as Array<{ title: string; links: Array<{ label: string; href: string }> }>;
  const year = new Date().getFullYear();

  return (
    <footer className="vip-footer">
      <div className="vip-footer-inner">
        <div className="vip-footer-brand">
          <Link href="/" className="vip-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
            <span>{config.brandName}</span>
          </Link>
          <p className="vip-footer-note">{config.footerNote}</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} className="vip-footer-group" aria-label={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
              {group.title === "Site" && !group.links.some((link) => link.href === "/refund/") ? (
                <li><Link href="/refund/">Refunds</Link></li>
              ) : null}
            </ul>
          </nav>
        ))}
      </div>
      <p className="vip-footer-copy">© {year} {config.brandName}</p>
    </footer>
  );
}
