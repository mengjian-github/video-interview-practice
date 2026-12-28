import { HeroTool } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import EditableScript from "./EditableScript";
import type { PageContent } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

// The behavioral STAR question-list guide (route reserved by the SEO contract).

// Editable worked-example scripts: each runs about 200 written words (~86–92s
// at 140 wpm when the beat labels are omitted from delivery), sized for the
// 90-second budget (roughly 210 spoken words at a measured 140 wpm).
const CONFLICT_SCRIPT = `Last spring I was on a four-person team rebuilding our customer onboarding flow, and our developer and I disagreed on whether to launch with manual workarounds or wait two more weeks for the automation to ship.

Situation: trial signups had tripled, and every new account needed two hours of manual setup. Task: as product owner, I had to get the backlog released before the monthly billing run, with three days left.

Action: I sat down with the developer for twenty minutes, and instead of arguing I asked what the automation still needed. Two small pieces were missing. I split the work: I wrote the migration script myself overnight, she finished the webhook that carried account data, and I moved the billing cutoff back by one day with Finance's agreement. We also agreed that if anything failed, we would roll back to the manual path, which I documented before we started.

Result: we launched on Friday. Setup time fell from two hours per account to four minutes, and in the first month the team cleared the entire manual backlog without a single rollback. The developer and I later used the same split-the-last-mile approach on the reporting project, and it became our default way to end an argument: find the smallest shippable slice and divide the work by who can move fastest.`;

const FAILURE_SCRIPT = `Two years ago, as marketing lead at a small analytics firm, I set a launch deadline I could not keep, and a campaign went out with the wrong pricing table.

Situation: we were launching a redesigned site in six weeks, and I promised the CEO the pricing pages would migrate in the first week. Task: coordinate three contractors and our designer with no project manager on the team.

Action: I built the schedule and then, to keep the cost down, skipped a final content review because the first two pages came back clean. On launch morning the pricing table still showed last year's rates, and a customer emailed within the hour. I owned it immediately: I told the CEO before she heard it from anyone else, took the page down in ten minutes, corrected it by noon, and emailed the affected customer with a credit. Then I fixed the process, not just the page: I wrote a launch checklist that made a pricing and contact-info check a named step with a named owner, and I scheduled a full content review on every future launch no matter how clean the early pages looked.

Result: the customer renewed, and the mistake never repeated. Over the next year we ran nine launches on that checklist with zero content errors, and the checklist is still the team's standard.`;
// Same frame as its sibling guides: site header and footer, one hero with the
// page's calls to action, the reading sections in the copy's own order, related
// pages, the FAQ and the closing action back into the practice pages. No tool
// lives here — the guide teaches the STAR structure and hands the reader to
// /mock-video-interview/ and /one-way-video-interview/ where they are ready to
// record, so the tool stays in one place.
export default function BehavioralInterviewQuestionsStarPage({ content, config }: NativeRouteProps) {
  const sectionTitles = [
    "What Each STAR Beat Covers and How Much Time It Gets",
    "10 High-Frequency Behavioral Interview Questions: What Each Tests and Where Answers Go Wrong",
    "Worked Example 1: A Conflict Question Broken Into Four Beats and a 90-Second Answer",
    "Worked Example 2: A Failure or Mistake Question Broken Into Four Beats and a 90-Second Answer",
    "Compressing a Long Story to Fit the Clock: What to Cut and What to Keep",
    "Practice It in the Timed Studio: Pick a Prompt, Time, Replay and Rate with STAR",
    "Troubleshooting: Vague Answers, Running Out of Time Before the Result, and Camera Errors",
    "Keep Practicing: Mock Interviews and One-Way Format Notes",
  ];
  // TOC anchors promised by the page's table of contents, rendered on the
  // matching approved sections so each link jumps to the right place.
  const sectionAnchors: string[][] = [
    ["star-in-30-seconds", "why-behavioral"],
    ["the-8-questions"],
    ["worked-example"],
    [],
    [],
    ["record-each-question", "replay-and-self-review"],
    ["no-camera-and-no-scoring"],
    [],
  ];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="guide" title={content.h1} intro={content.heroText}>
          <span className="ss-actions">
            {content.ctas.map((cta) => (
              <a key={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"} href={cta.href}>
                {cta.label}
              </a>
            ))}
          </span>
        </HeroTool>
        <article>
          {content.sections.map((section, index) => (
            <CopySection key={section.id} section={{ ...section, title: sectionTitles[index] ?? section.title }}>
              {(sectionAnchors[index] ?? []).map((anchor) => (
                <span key={anchor} id={anchor} aria-hidden="true" style={{ display: "block", scrollMarginTop: "7rem" }} />
              ))}
            </CopySection>
          ))}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
