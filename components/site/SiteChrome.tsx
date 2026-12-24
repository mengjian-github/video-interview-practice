"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { SiteEvents } from "@/components/SiteEvents";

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

  useEffect(() => { setOpen(false); }, [pathname]);

  const groups = (config.navGroups ?? []) as Array<{ label: string; items: Array<{ label: string; href: string }> }>;
  const nav = (config.nav ?? []) as Array<{ label: string; href: string }>;

  return (
    <header className="vip-header">
      {/* Every route renders this chrome, so the site's own event kit is mounted here:
          a page_view (with entrance on the first view of a tab), the tool's task
          events from ToolFrame's data-state and export on a download press. */}
      <SiteEvents />
      <a className="vip-skip" href="#main">{SKIP_LABEL}</a>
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

        {/* Free-first launch: sign-in controls are deferred with the launch, so the
            header ends with the primary action. */}
        <div className="vip-header-end">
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
            <Link key={item.href} href={item.href} aria-current={isActive(item.href, pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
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
