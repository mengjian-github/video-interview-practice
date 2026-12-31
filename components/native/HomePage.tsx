import { HeroTool, ToolFrame, Section, Points, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import MockInterviewStudio from "./MockInterviewStudio";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

/** Render one approved copy section: prose first, then its items, steps or table, in the copy's order. */
export function CopySection({ section, level, children, after, itemAfter }: { section: PageSection; level?: 2 | 3; children?: React.ReactNode; after?: React.ReactNode; itemAfter?: Record<number, React.ReactNode> }) {
  return (
    <Section id={section.id} title={section.title} lead={undefined} level={level}>
      {children}
      {section.body?.includes("\n\n")
        ? section.body.split(/\n{2,}/).map((text, index) => <p key={index}>{inline(text)}</p>)
        : section.body ? <div>{inline(section.body)}</div> : null}
      {after}
      {section.items?.length ? (
        section.items.some((item) => item.table || item.list?.length) ? (
          <div className="ss-subs">
            {section.items.map((item, index) => (
              <div key={index} className="ss-sub">
                <h3>{item.title}</h3>
                {item.body ? (
                  item.body.includes("\n\n")
                    ? item.body.split(/\n{2,}/).map((text, paragraphIndex) => <p key={paragraphIndex}>{inline(text)}</p>)
                    : <p>{inline(item.body)}</p>
                ) : null}
                {item.list?.length ? (
                  <ul>
                    {item.list.map((line, lineIndex) => <li key={lineIndex}>{inline(line)}</li>)}
                  </ul>
                ) : null}
                {item.table ? (
                  (() => {
                    const columns = item.table.columns ?? (item.table as { headers?: string[] }).headers ?? [];
                    const rows = item.table.rows.map((row) => (Array.isArray(row) ? row : row.cells ?? [])) as string[][];
                    return (
                      <div className="ss-scroll">
                        <table>
                          {item.table.caption ? <caption>{item.table.caption}</caption> : null}
                          <thead>
                            <tr>{columns.map((column, columnIndex) => <th key={columnIndex} scope="col">{column}</th>)}</tr>
                          </thead>
                          <tbody>
                            {rows.map((cells, rowIndex) => (
                              <tr key={rowIndex}>{cells.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}</tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()
                ) : null}
                {itemAfter?.[index] ?? null}
              </div>
            ))}
          </div>
        ) : section.items.length >= 3 && !section.body ? (
          <Cards>
            {section.items.map((item, index) => (
              <article key={index} className="ss-card">
                <h3>{item.title}</h3>
                <p>{inline(item.body)}</p>
              </article>
            ))}
          </Cards>
        ) : (
          <Points items={section.items.map((item, index) => ({
            key: String(index),
            title: item.title,
            ...(item.body?.includes("\n\n") ? { body: item.body } : { text: inline(item.body) }),
          }))} />
        )
      ) : null}
      {section.steps?.length ? (
        <Points ordered items={section.steps.map((step, index) => ({ key: String(index), title: step.title, text: inline(step.body) }))} />
      ) : null}
      {section.table ? (
        (() => {
          // Some approved copy sections name their header list "headers" and give
          // rows as plain cell arrays; accept both shapes without changing the copy.
          const columns = section.table.columns ?? (section.table as { headers?: string[] }).headers ?? [];
          const rows = section.table.rows.map((row) => (Array.isArray(row) ? row : row.cells ?? [])) as string[][];
          return (
        <div className="ss-scroll">
          <table>
            {section.table.caption ? <caption>{section.table.caption}</caption> : null}
            <thead>
              <tr>{columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((cells, index) => (
                <tr key={index}>{cells.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        );
        })()
      ) : null}
    </Section>
  );
}

/** Code-drawn diagram of the coaching exercise: four reminders in STAR order and the two timers. */
function StarRemindersFigure() {
  const parts = [
    { letter: "S", name: "Situation", note: "library" },
    { letter: "T", name: "Task", note: "Friday" },
    { letter: "A", name: "Action", note: "damaged book" },
    { letter: "R", name: "Result", note: "solo shift" },
  ];
  const boxWidth = 130;
  const step = 150;
  return (
    <figure className="ss-figure">
      <svg viewBox="0 0 580 170" role="img" aria-labelledby="star-figure-title star-figure-desc">
        <title id="star-figure-title">Four reminders in STAR order</title>
        <desc id="star-figure-desc">
          Four answers in order: Situation with the reminder library, Task with Friday, Action with damaged book, Result with solo shift. Below them a bar shows the 30-second preparation timer and the 90-second answer timer.
        </desc>
        {parts.map((part, index) => {
          const x = index * step;
          return (
            <g key={part.letter}>
              <rect x={x} y="0" width={boxWidth} height="86" rx="8" fill="var(--color-stage, #14231F)" />
              <text x={x + 12} y="24" fontSize="12" fontWeight="700" fill="#F6F2E9" opacity="0.75">
                {part.letter}
              </text>
              <text x={x + 12} y="50" fontSize="14" fontWeight="600" fill="#F6F2E9">
                {part.name}
              </text>
              <text x={x + 12} y="71" fontSize="12" fill="#F6F2E9" opacity="0.85">
                {part.note}
              </text>
              {index < parts.length - 1 ? (
                <path d={`M${x + boxWidth + 5} 43 l7 -4 v8 z`} fill="var(--color-accent, #0F766E)" />
              ) : null}
            </g>
          );
        })}
        <rect x="0" y="118" width="145" height="28" rx="5" fill="var(--color-accent, #0F766E)" />
        <text x="72" y="137" fontSize="12" fontWeight="600" fill="#FFFFFF" textAnchor="middle">
          Prep 30s
        </text>
        <rect x="145" y="118" width="435" height="28" rx="5" fill="var(--color-stage, #14231F)" opacity="0.16" />
        <rect x="145" y="118" width="435" height="28" rx="5" fill="none" stroke="var(--color-line, #D8D2C4)" />
        <text x="362" y="137" fontSize="12" fontWeight="600" fill="var(--color-ink, #14231F)" textAnchor="middle">
          Answer 90s
        </text>
      </svg>
      <figcaption>The four reminders in STAR order, and the 30-second prep and 90-second answer timers they are spoken under.</figcaption>
    </figure>
  );
}

/** Code-drawn diagram of the exported text report: the fields appear in this order. */
function TextReportFigure() {
  const top = [
    { label: "Question", value: "Custom" },
    { label: "Prep", value: "1 s" },
    { label: "Answer", value: "10 s" },
  ];
  const ratings = [
    { label: "Situation", value: "Mostly" },
    { label: "Task", value: "Partly" },
    { label: "Action", value: "Clearly" },
    { label: "Result", value: "Mostly" },
  ];
  return (
    <figure className="ss-figure">
      <svg viewBox="0 0 580 130" role="img" aria-labelledby="report-figure-title report-figure-desc">
        <title id="report-figure-title">Fields in the exported text report, in order</title>
        <desc id="report-figure-desc">
          A mock-interview-report.txt preview: the question Custom, the prep time, the answer length, then the four STAR labels with their ratings in order.
        </desc>
        {top.map((field, index) => (
          <g key={field.label}>
            <rect x={index * 195} y="0" width="180" height="48" rx="8" fill="var(--color-stage, #14231F)" opacity="0.08" />
            <text x={index * 195 + 12} y="19" fontSize="10" fontWeight="600" fill="var(--color-ink, #14231F)" opacity="0.7">
              {field.label}
            </text>
            <text x={index * 195 + 12} y="37" fontSize="14" fontWeight="600" fill="var(--color-ink, #14231F)">
              {field.value}
            </text>
          </g>
        ))}
        {ratings.map((field, index) => (
          <g key={field.label}>
            <rect x={index * 148} y="72" width="130" height="48" rx="8" fill="none" stroke="var(--color-line, #D8D2C4)" />
            <text x={index * 148 + 12} y="91" fontSize="10" fontWeight="600" fill="var(--color-ink, #14231F)" opacity="0.7">
              {field.label}
            </text>
            <text x={index * 148 + 12} y="109" fontSize="14" fontWeight="600" fill="var(--color-accent, #0F766E)">
              {field.value}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>The exported report lists the question, the prep time and the answer length, then the four STAR labels with their ratings.</figcaption>
    </figure>
  );
}

export default function HomePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const last = content.sections[content.sections.length - 1];
  const actionLabel = content.ctas[0]?.label ?? "Start a mock interview";
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool id="studio" title={content.h1} intro={content.heroText}>
          <ToolFrame id="studio-frame" label={strings["studio.frameLabel"]} state="idle">
            <MockInterviewStudio strings={strings} toolSectionId="practice-controls" />
          </ToolFrame>
        </HeroTool>
        {content.sections.map((section) => (
          <CopySection
            key={section.id}
            section={section}
            after={section.id === "sample-recheck" ? <StarRemindersFigure /> : undefined}
            itemAfter={section.id === "sample-recheck" ? { 0: <TextReportFigure /> } : undefined}
          />
        ))}
        {content.faq?.length ? (
          <Section id="faq" title="Frequently asked questions">
            <Faq items={content.faq.map((entry, index) => ({ key: String(index), question: entry.question, answer: entry.answer }))} />
          </Section>
        ) : null}
        {last ? (
          <Closing
            id="start"
            title="Start your first mock interview"
            line="Everything runs in this tab — no sign-up, nothing uploaded."
            action={<a className="ss-primary" href="#studio">{actionLabel}</a>}
          />
        ) : null}
        {route.lastModified ? (
          <p className="ss-updated">Last updated: {route.lastModified}</p>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
