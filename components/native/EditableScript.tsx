"use client";

import { useRef, useState } from "react";

type Props = {
  id: string;
  label: string;
  initial: string;
  hint: string;
};

// The editable worked-example script: the visitor rewrites the model answer
// with their own story, then checks the word count and the estimated speaking
// time against the 90-second answer budget. Nothing leaves the browser.
export default function EditableScript({ id, label, initial, hint }: Props) {
  const [text, setText] = useState(initial);
  const [result, setResult] = useState<string>(() => measure(initial));
  const [copied, setCopied] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function measure(value: string): string {
    const words = value.trim() ? value.trim().split(/\s+/).filter(Boolean).length : 0;
    const seconds = Math.round(words / 2.3); // measured 140 wpm delivery
    let verdict: string;
    if (words === 0) verdict = "Paste or write your script above to check it.";
    else if (seconds > 95) verdict = `About ${seconds - 90} seconds over the 90-second budget — cut from the situation and task beats first.`;
    else if (seconds < 55) verdict = `Under the budget by roughly ${90 - seconds} seconds — you have room to make the action beat more specific.`;
    else verdict = "Inside the 90-second budget with room to stop cleanly.";
    return `${words} words ≈ ${seconds} seconds at a measured 140 words per minute. ${verdict}`;
  }

  function check() {
    setResult(measure(text));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      areaRef.current?.select();
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="editable-script" id={id}>
      <label htmlFor={`${id}-text`}>{label}</label>
      <textarea
        id={`${id}-text`}
        ref={areaRef}
        rows={9}
        value={text}
        onChange={(event) => { setText(event.target.value); setResult(measure(event.target.value)); }}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="editable-hint">{hint}</p>
      <div className="editable-actions">
        <button type="button" className="editable-btn editable-primary" onClick={check}>Check word count and time</button>
        <button type="button" className="editable-btn" onClick={copy}>{copied ? "Copied" : "Copy script"}</button>
        <button type="button" className="editable-btn" onClick={() => { setText(initial); setResult(measure(initial)); }}>Reset to example</button>
      </div>
      <p className="editable-result" role="status" aria-live="polite">{result}</p>
      <style jsx>{`
        .editable-script {
          margin-top: var(--space-md, 24px);
          padding: 20px;
          border: 1px solid rgba(20, 35, 31, 0.18);
          border-radius: 12px;
          background: #fffdf8;
        }
        label {
          display: block;
          font-weight: 600;
          margin-bottom: 10px;
        }
        textarea {
          width: 100%;
          min-height: 180px;
          padding: 14px;
          font: inherit;
          line-height: 1.6;
          color: #14231f;
          background: #ffffff;
          border: 1px solid rgba(20, 35, 31, 0.3);
          border-radius: 8px;
          resize: vertical;
        }
        textarea:focus {
          outline: 2px solid #0f766e;
          outline-offset: 1px;
        }
        .editable-hint {
          margin: 8px 0 12px;
          font-size: 0.92em;
          color: rgba(20, 35, 31, 0.75);
        }
        .editable-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .editable-btn {
          font: inherit;
          padding: 8px 16px;
          border-radius: 999px;
          border: 1px solid #0f766e;
          background: transparent;
          color: #0f766e;
          cursor: pointer;
        }
        .editable-btn:hover {
          background: rgba(15, 118, 110, 0.08);
        }
        .editable-primary {
          background: #0f766e;
          color: #ffffff;
        }
        .editable-primary:hover {
          background: #0c5f58;
        }
        .editable-result {
          margin: 12px 0 0;
          font-size: 0.95em;
          color: #14231f;
        }
        @media (max-width: 480px) {
          .editable-actions {
            flex-direction: column;
          }
          .editable-btn {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
