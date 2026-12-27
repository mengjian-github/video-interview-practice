"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";

function noticeFor(query: string | null): string | null {
  if (query === "unavailable") {
    return "Checkout could not be started just now. Your card was not charged — please try again in a moment or contact us.";
  }
  return null;
}

function portalNoticeFor(query: string | null): string | null {
  if (query === "unavailable") {
    return "The billing portal could not be opened just now — please try again in a moment or contact us.";
  }
  if (query === "signin") {
    return "Sign in first, then open the billing portal to manage or cancel your subscription.";
  }
  return null;
}

export function PricingNotice() {
  const params = useSearchParams();
  const checkout = noticeFor(params.get("checkout"));
  const portal = portalNoticeFor(params.get("portal"));
  const message = checkout ?? portal;
  if (!message) return null;
  return (
    <div role="status" style={{ margin: "var(--space-4, 1.5rem) 0 0" }}>
      <p>{message}</p>
      <p>
        <Link href="/pricing/">Back to pricing</Link>
        <span aria-hidden="true"> · </span>
        <Link href="/mock-video-interview/">Back to the mock interview studio</Link>
      </p>
    </div>
  );
}
