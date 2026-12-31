import { HeroTool, ToolFrame, Section, Points, Cards, Faq, Closing, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { CopySection } from "./HomePage";
import MockInterviewStudio from "./MockInterviewStudio";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { Route } from "@/lib/content";

export type MockWorkedExample = {
  heading: string;
  body?: string;
  fields?: { label: string; value: string }[];
  output?: string[];
  limitations?: string[];
  troubleshooting?: string[];
};
type MockContent = PageContent & { hint?: string; workedExample?: MockWorkedExample };

export default function MockVideoInterviewPage({ content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const mock = content as MockContent;
  const last = content.sections[content.sections.length - 1];
  const actionLabel = content.ctas[0]?.label ?? "Start a mock interview";
  const example = mock.workedExample;
  const worked = example ? (
    <Section id="worked-example" title={example.heading}>
      {example.body ? <p>{inline(example.body)}</p> : null}
      {example.fields?.length ? (
        <div className="ss-scroll">
          <table>
            <caption>Inputs used for this run</caption>
            <thead>
              <tr>
                <th scope="col">Input</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {example.fields.map((field, index) => (
                <tr key={index}>
                  <td>{field.label}</td>
                  <td>{inline(field.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {example.output?.length ? (
        <div className="ss-scroll">
          <table>
            <caption>What the studio records when this run finishes</caption>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">Output line</th>
              </tr>
            </thead>
            <tbody>
              {example.output.map((line, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{inline(line)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {example.limitations?.length ? (
        <>
          <h3>Limitations of this example</h3>
          <Points items={example.limitations.map((text, index) => ({ key: `limit-${index}`, text: inline(text) }))} />
        </>
      ) : null}
      {example.troubleshooting?.length ? (
        <>
          <h3>Troubleshooting the same run</h3>
          <Points items={example.troubleshooting.map((text, index) => ({ key: `trouble-${index}`, text: inline(text) }))} />
        </>
      ) : null}
      <p>
        Run the same take yourself in the <a href="#studio">mock video interview studio above</a> — change one input and
        the output changes with it.
      </p>
    </Section>
  ) : null;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <HeroTool
          id="studio"
          title={content.h1}
          intro={mock.hint ? `${mock.hint}\n\n${content.heroText}` : content.heroText}
        >
          <ToolFrame id="studio-frame" label={strings["studio.frameLabel"]} state="idle">
            <MockInterviewStudio strings={strings} toolSectionId="practice-controls" />
          </ToolFrame>
        </HeroTool>
        <article>
          {worked}
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section as PageSection} />
          ))}
          {content.faq?.length ? (
            <Section id="faq" title="Frequently asked questions">
              <Faq items={content.faq.map((entry, index) => ({ key: String(index), question: entry.question, answer: entry.answer }))} />
            </Section>
          ) : null}
          <Section id="related-pages" title="Related pages">
            <Cards>
              <article className="ss-card">
                <h3><a href="/behavioral-interview-questions-star/">STAR interview questions</a></h3>
                <p>Pick a behavioral prompt and outline your situation, task, action and result before you practise.</p>
              </article>
            </Cards>
          </Section>
          {last ? (
            <Closing
              id="start"
              title="Ready for another take?"
              line="Use the [video interview preparation guide](/video-interview-preparation/) for a camera check. Save your first report before choosing Retake so you can compare both answers."
              action={
                <a className="ss-primary" href="#studio">
                  {actionLabel}
                </a>
              }
            />
          ) : null}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
