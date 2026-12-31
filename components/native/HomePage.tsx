import { HeroTool, ToolFrame, Section, Points, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import MockInterviewStudio from "./MockInterviewStudio";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

/** Render one approved copy section: prose first, then its items, steps or table, in the copy's order. */
export function CopySection({ section, level, children }: { section: PageSection; level?: 2 | 3; children?: React.ReactNode }) {
  return (
    <Section id={section.id} title={section.title} lead={undefined} level={level}>
      {children}
      {section.body?.includes("\n\n")
        ? section.body.split(/\n{2,}/).map((text, index) => <p key={index}>{inline(text)}</p>)
        : section.body ? <div>{inline(section.body)}</div> : null}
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
          <CopySection key={section.id} section={section} />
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
