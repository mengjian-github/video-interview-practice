"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { formatMessage } from "@/lib/ui-strings";
import { QUESTION_SETS, getSet } from "@/lib/questions";

type Phase = "idle" | "prep" | "answer" | "review";
type Mode = "camera" | "text";
type Rating = { situation: number; task: number; action: number; result: number };
const ZERO_RATING: Rating = { situation: 0, task: 0, action: 0, result: 0 };
const RATING_SCALE = ["Not yet", "Partly", "Mostly", "Clearly"];

export default function MockInterviewStudio({
  strings: t,
  toolSectionId = "studio",
}: {
  strings: UiStrings;
  toolSectionId?: string;
}) {
  const [setId, setSetId] = useState("general");
  const [customQuestion, setCustomQuestion] = useState("");
  const [prepSeconds, setPrepSeconds] = useState(30);
  const [answerSeconds, setAnswerSeconds] = useState(90);
  const [mode, setMode] = useState<Mode>("camera");
  const [phase, setPhase] = useState<Phase>("idle");
  const [qIndex, setQIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [takeSeconds, setTakeSeconds] = useState(0);
  const [prepUsed, setPrepUsed] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const requestRef = useRef(0);
  const pendingRef = useRef(false);
  const prepStartRef = useRef(0);
  const [cameraOn, setCameraOn] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileExt, setFileExt] = useState("webm");
  const [textAnswer, setTextAnswer] = useState("");
  const [ratings, setRatings] = useState<Rating>(ZERO_RATING);
  const [exported, setExported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const answerStartRef = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  const custom = setId === "custom";
  const activeSet = getSet(setId);
  const question = useMemo(
    () => (custom ? customQuestion.trim() : activeSet.questions[qIndex % activeSet.questions.length]),
    [custom, customQuestion, activeSet, qIndex]
  );
  const ready = question.length > 0;

  useEffect(() => {
    if (!cameraOn || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    return () => { video.srcObject = null; };
  }, [cameraOn]);

  useEffect(() => () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  }, [blobUrl]);

  const clearTimers = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const releaseCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  }, []);

  useEffect(() => () => {
    ++requestRef.current;
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.onstop = recorder.ondataavailable = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    clearTimers();
    releaseCamera();
  }, [clearTimers, releaseCamera]);

  const finishTake = useCallback(
    (blob: Blob | null, mime: string) => {
      clearTimers();
      releaseCamera();
      setTakeSeconds(Math.max(1, Math.round((Date.now() - answerStartRef.current) / 1000)));
      if (blob) {
        setBlobUrl(URL.createObjectURL(blob));
        setFileExt(mime.includes("mp4") ? "mp4" : "webm");
      }
      recorderRef.current = null;
      chunksRef.current = [];
      phaseRef.current = "review";
      setPhase("review");
      setPlaying(false);
    },
    [clearTimers, releaseCamera]
  );

  const stopTake = useCallback(() => {
    if (phaseRef.current !== "answer") return;
    clearTimers();
    const recorder = recorderRef.current;
    if (recorder) {
      if (recorder.state !== "inactive") recorder.stop();
    } else {
      finishTake(null, "");
    }
  }, [clearTimers, finishTake]);

  const beginAnswer = useCallback(() => {
    if (phaseRef.current !== "prep") return;
    const now = Date.now();
    setPrepUsed(Math.min(prepSeconds, Math.max(0, Math.round((now - prepStartRef.current) / 1000))));
    answerStartRef.current = now;
    setPhase("answer");
    phaseRef.current = "answer";
    if (mode === "camera" && cameraOn && streamRef.current) {
      try {
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
          ? "video/webm;codecs=vp8,opus"
          : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";
        const recorder = new MediaRecorder(streamRef.current, mime ? { mimeType: mime } : undefined);
        chunksRef.current = [];
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunksRef.current.push(event.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
          finishTake(blob.size > 0 ? blob : null, recorder.mimeType || "video/webm");
        };
        recorderRef.current = recorder;
        recorder.start(1000);
      } catch {
        releaseCamera();
        setMode("text");
        setFallback(true);
        recorderRef.current = null;
      }
    }
    setRemaining(answerSeconds);
  }, [answerSeconds, cameraOn, finishTake, mode, prepSeconds, releaseCamera]);

  const start = useCallback(async () => {
    if (pendingRef.current || phaseRef.current === "prep" || phaseRef.current === "answer") return;
    if (!ready) {
      const target = custom
        ? document.getElementById("vip-custom-question")
        : document.getElementById("vip-set-select");
      if (target) (target as HTMLElement).focus();
      return;
    }
    setError(null);
    setExported(false);
    const request = ++requestRef.current;
    if (mode === "camera") {
      pendingRef.current = true;
      setWaiting(true);
      let accepting = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let stream: MediaStream | null = null;
      try {
        // Use a single permission request. Dispose of that exact stream if
        // the prompt outlives the wait, this take or the mounted editor.
        const capture = navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        void capture.then((late) => {
          if (!accepting || request !== requestRef.current) {
            late.getTracks().forEach((track) => track.stop());
          }
        }, () => {});
        stream = await Promise.race([
          capture,
          new Promise<null>((resolve) => {
            timer = setTimeout(() => { accepting = false; resolve(null); }, 3000);
          }),
        ]);
      } catch {
        stream = null;
      } finally {
        accepting = false;
        clearTimeout(timer);
      }
      if (request !== requestRef.current) {
        stream?.getTracks().forEach((track) => track.stop());
        return;
      }
      pendingRef.current = false;
      setWaiting(false);
      streamRef.current = stream;
      setCameraOn(!!stream);
      setFallback(!stream);
      if (!stream) setMode("text");
    } else {
      setFallback(false);
    }
    setBlobUrl(null);
    setTextAnswer("");
    setRatings(ZERO_RATING);
    setPlaying(false);
    setPrepUsed(prepSeconds);
    prepStartRef.current = Date.now();
    setPhase("prep");
    phaseRef.current = "prep";
    setRemaining(prepSeconds);
  }, [custom, mode, prepSeconds, ready]);

  // Use elapsed time, including an immediate start for zero prep.
  useEffect(() => {
    if (phase !== "prep" && phase !== "answer") return;
    const since = phase === "prep" ? prepStartRef.current : answerStartRef.current;
    const seconds = phase === "prep" ? prepSeconds : answerSeconds;
    const tick = () => {
      if (phaseRef.current !== phase) return;
      const value = Math.max(0, seconds - Math.floor((Date.now() - since) / 1000));
      setRemaining(value);
      if (!value) {
        clearTimers();
        if (phase === "prep") beginAnswer();
        else stopTake();
      }
    };
    const first = setTimeout(tick, 0);
    tickRef.current = setInterval(tick, 200);
    return () => { clearTimeout(first); clearTimers(); };
  }, [phase, beginAnswer, stopTake, clearTimers, prepSeconds, answerSeconds]);

  const clearSession = useCallback(() => {
    ++requestRef.current;
    pendingRef.current = false;
    setWaiting(false);
    clearTimers();
    releaseCamera();
    setFallback(false);
    setBlobUrl(null);
    setTextAnswer("");
    setRatings(ZERO_RATING);
    setExported(false);
    setError(null);
    setTakeSeconds(0);
    phaseRef.current = "idle";
    setPhase("idle");
    setPlaying(false);
  }, [clearTimers, releaseCamera]);

  const nextQuestion = useCallback(() => {
    setQIndex((i) => i + 1);
    clearSession();
  }, [clearSession]);

  const retake = useCallback(() => {
    setExported(false);
    start();
  }, [start]);

  const exportReport = useCallback(() => {
    setExported(false);
    try {
      const lines = [
        "Mock interview report",
        "Video Interview Practice — self-rating only, no scoring",
        "",
        `${t["report.question"]}: ${question}`,
        t["report.set"] + ": " + (custom ? t["option.set.custom"] : activeSet.label),
        `${t["report.prepTime"]}: ${prepUsed}s`,
        `${t["report.answerTime"]}: ${takeSeconds}s`,
        "",
        "STAR self-check",
        `${t["report.situation"]}: ${RATING_SCALE[ratings.situation]}`,
        `${t["report.task"]}: ${RATING_SCALE[ratings.task]}`,
        `${t["report.action"]}: ${RATING_SCALE[ratings.action]}`,
        `${t["report.result"]}: ${RATING_SCALE[ratings.result]}`,
        "",
        fallback || !blobUrl ? t["camera.text"] + " — " + t["report.textAnswer"] : "",
        textAnswer.trim() || t["report.noText"],
        "",
        t["report.note"],
      ];
      const text = lines.filter((line) => line !== "").join("\n");
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mock-interview-report.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setExported(true);
    } catch {
      setError(t["report.exportFailed"]);
    }
  }, [activeSet.label, blobUrl, custom, fallback, prepUsed, question, ratings, t, takeSeconds, textAnswer]);

  const notReadyLabel = custom ? t["action.customNotReady"] : t["action.notReady"];
  const total = phase === "prep" ? prepUsed : answerSeconds;
  const busy = waiting || phase === "prep" || phase === "answer";
  const state = busy ? "working" : phase === "idle" ? "idle" : "success";

  return (
    <div
      className="tool-shell"
      data-capability="mock-interview-studio"
      data-operation="tool-spec"
      data-state={state}
      data-practice-phase={phase}
      id={toolSectionId}
    >
      <form
        className="tool-form"
        onSubmit={(event) => {
          event.preventDefault();
          void start();
        }}
      >
        <div className="tool-inputs" onChangeCapture={() => { if (phase === "review") clearSession(); }}>
          <div className="tool-field">
            <label htmlFor="vip-set-select">{t["input.questionSet"]}</label>
            <select
              id="vip-set-select" disabled={busy}
              data-tool-input="question-set"
              value={setId}
              onChange={(event) => {
                setSetId(event.target.value);
                setQIndex(0);
              }}
            >
              {QUESTION_SETS.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.label}
                </option>
              ))}
              <option value="custom">{t["option.set.custom"]}</option>
            </select>
          </div>
          {custom && (
            <div className="tool-field tool-field-wide">
              <label htmlFor="vip-custom-question">{t["input.customQuestion"]}</label>
              <input
                id="vip-custom-question" disabled={busy}
                data-tool-input="custom-question"
                type="text"
                placeholder={t["input.customQuestion.placeholder"]}
                value={customQuestion}
                onChange={(event) => setCustomQuestion(event.target.value)}
              />
            </div>
          )}
          <div className="tool-field tool-field-num">
            <label htmlFor="vip-prep">{t["input.prepSeconds"]}</label>
            <input
              id="vip-prep" disabled={busy}
              data-tool-input="prep-seconds"
              type="number"
              min={0}
              max={300}
              value={prepSeconds}
              onChange={(event) => setPrepSeconds(Math.max(0, Math.min(300, Number(event.target.value) || 0)))}
            />
          </div>
          <div className="tool-field tool-field-num">
            <label htmlFor="vip-answer">{t["input.answerSeconds"]}</label>
            <input
              id="vip-answer" disabled={busy}
              data-tool-input="answer-seconds"
              type="number"
              min={10}
              max={600}
              value={answerSeconds}
              onChange={(event) => setAnswerSeconds(Math.max(10, Math.min(600, Number(event.target.value) || 600)))}
            />
          </div>
          <div className="tool-field">
            <label htmlFor="vip-mode">{t["input.cameraEnabled"]}</label>
            <select
              id="vip-mode" disabled={busy}
              data-tool-input="camera-enabled"
              value={mode}
              onChange={(event) => setMode(event.target.value === "camera" ? "camera" : "text")}
            >
              <option value="camera">{t["option.mode.camera"]}</option>
              <option value="text">{t["option.mode.text"]}</option>
            </select>
          </div>
        </div>

        {(phase === "answer" || phase === "prep") && (
          <p className="tool-compact-mode">{mode === "text" ? t["option.mode.text"] : t["option.mode.camera"]}</p>
        )}
        <div className="capability-actions">
          {phase === "idle" || phase === "review" ? (
            <button
              type="submit"
              className="btn primary tool-start"
              disabled={waiting}
              aria-disabled={ready && !waiting ? undefined : "true"}
              aria-busy={busy || undefined}
            >
              {waiting ? t["camera.waiting"] : ready ? (phase === "review" ? t["control.retake"] : t["action.start"]) : notReadyLabel}
            </button>
          ) : (
            <button
              type="button"
              className="btn primary tool-start"
              // stopTake re-renders this button as a submit control before the
              // browser applies the click's default action, which would submit
              // the form and restart the session; cancel that default action.
              onClick={(event) => {
                event.preventDefault();
                if (phase === "prep") beginAnswerNow();
                else stopTake();
              }}
            >
              {phase === "prep" ? t["control.skipPrep"] : t["control.stopTake"]}
            </button>
          )}
          {phase === "review" && (
            <div className="tool-review-actions">
              <button type="button" id="vipnext" className="btn secondary" onClick={nextQuestion}>
                {t["control.next"]}
              </button>
              <button type="button" className="btn quiet" onClick={clearSession}>
                {t["control.clear"]}
              </button>
            </div>
          )}
        </div>
        {!ready && phase === "idle" && (
          <p className="tool-hint" role="status">
            {notReadyLabel}
          </p>
        )}
        {fallback && (
          <p role="status" className="tool-hint tool-fallback">{t["camera.denied"]}</p>
        )}
        {error && (
          <p className="tool-error" role="alert">
            {error}
          </p>
        )}
      </form>

      {/* On arrival the tool already answers with the session it would run:
          the visible question, set, timings and mode, before any click. */}
      {phase === "idle" && ready && (
        <div className="tool-live" data-tool-output>
          <p className="tool-question">{question}</p>
          <p className="tool-hint">
            {activeSet.label} · {t["input.prepSeconds"]} {prepSeconds}s · {t["input.answerSeconds"]} {answerSeconds}s ·{" "}
            {mode === "camera" ? t["option.mode.camera"] : t["option.mode.text"]}
          </p>
        </div>
      )}

      {/* Working state: question card, timer, preview */}
      {(phase === "prep" || phase === "answer") && (
        <div className="tool-live" data-tool-output>
          <p id="vipqtext" className="tool-question">
            {question || notReadyLabel}
          </p>
          <div id="vipask" className="tool-ask">
            <span className="tool-phase">{phase === "prep" ? t["phase.prep"] : t["phase.answer"]}</span>
            <output id="viptimer" className="tool-timer" aria-live="off">
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </output>
            <div id="vipbar" className="tool-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - remaining}>
              <div className="tool-bar-fill" style={{ width: `${total > 0 ? ((total - remaining) / total) * 100 : 0}%` }} />
            </div>
            <p className="tool-hint">
              {phase === "prep"
                ? t["phase.prepHint"]
                : blobUrl || cameraOn
                ? t["phase.answerHint.camera"]
                : t["phase.answerHint.text"]}
            </p>
            <p className="tool-hint">
              {mode === "text" || fallback
                ? t["phase.liveStatus.text"]
                : t["phase.liveStatus"] || t["control.stopTake"]}
            </p>
            {(cameraOn || (phase === "answer" && mode === "text")) && (
              <div className="tool-preview">
                {cameraOn && <video
                  ref={videoRef}
                  className={cameraOn ? "tool-video-live" : "tool-video-live is-hidden"}
                  autoPlay
                  muted
                  playsInline
                  aria-hidden={!cameraOn}
                />}
                {phase === "answer" && mode === "text" && (
                  <textarea
                    data-tool-input="text-answer"
                    className="tool-textarea"
                    value={textAnswer}
                    onChange={(event) => setTextAnswer(event.target.value)}
                    placeholder={t["phase.answerHint.text"]}
                    aria-label={t["report.textAnswer"]}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Result: the take, its timings, ratings and export */}
      {phase === "review" && (
        <div className="tool-result" data-tool-output>
          <p className="tool-question" id="vipqtext-result">
            {question}
          </p>
          <h3 className="tool-result-title">{t["phase.review"]}</h3>
          <dl className="tool-timings">
            <div>
              <dt>{t["report.prepTime"]}</dt>
              <dd>{prepUsed}s</dd>
            </div>
            <div>
              <dt>{t["report.answerTime"]}</dt>
              <dd>{takeSeconds}s</dd>
            </div>
            <div>
              <dt>{t["report.set"]}</dt>
              <dd>{custom ? t["option.set.custom"] : activeSet.label}</dd>
            </div>
            <div>
              <dt>{t["input.cameraEnabled"]}</dt>
              <dd>{fallback || !blobUrl ? t["camera.text"] : t["option.mode.camera"]}</dd>
            </div>
          </dl>
          {blobUrl ? (
            <figure className="tool-replay">
              <video
                id="vipvid"
                controls
                src={blobUrl}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
              />
              <figcaption>
                <button
                  type="button"
                  className="btn secondary"
                  aria-label={playing ? t["control.pauseTake"] : t["control.playTake"]}
                  onClick={() => {
                    const video = document.getElementById("vipvid") as HTMLVideoElement | null;
                    if (!video) return;
                    if (video.paused) void video.play();
                    else video.pause();
                  }}
                >
                  {playing ? t["control.pause"] : t["control.play"]}
                </button>
                <a className="btn secondary" href={blobUrl} download={`mock-take.${fileExt}`}>
                  {t["control.download"]}
                </a>
                <span className="tool-filemeta">
                  .{fileExt} · {takeSeconds}s
                </span>
              </figcaption>
            </figure>
          ) : (
            <div className="tool-text-answer">
              <h4>{t["report.textAnswer"]}</h4>
              {textAnswer.trim() ? (
                <p>{textAnswer.trim()}</p>
              ) : (
                <p className="tool-hint">{t["report.noText"]}</p>
              )}
            </div>
          )}

          <div id="viprate" className="tool-rate">
            <h4>{t["report.heading"]}</h4>
            <p className="tool-hint">{t["report.lede"]}</p>
            <div className="tool-rate-grid">
              {(["situation", "task", "action", "result"] as const).map((part) => (
                <label key={part}>
                  <span>{t[`report.${part}` as const]}</span>
                  <select
                    data-tool-input={`rate-${part}`}
                    value={ratings[part]}
                    onChange={(event) => {
                        const score = Number(event.target.value);
                        setRatings((r) => ({ ...r, [part]: score }));
                        setExported(false);
                      }}
                    aria-label={formatMessage(t["report.rateLabel"], { label: t[`report.${part}` as const] })}
                  >
                    {RATING_SCALE.map((label, value) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div className="tool-export">
            <button type="button" id="vipexport" className="btn primary" data-shipsite-export="txt" onClick={exportReport}>
              {exported ? t["report.exported"] : t["control.export"]}
            </button>
            <button type="button" id="vipretake2" className="btn secondary" onClick={retake}>
              {t["control.retake"]}
            </button>
            <p className="tool-hint">{t["report.note"]}</p>
          </div>
        </div>
      )}
    </div>
  );

  function beginAnswerNow() {
    clearTimers();
    beginAnswer();
  }
}
