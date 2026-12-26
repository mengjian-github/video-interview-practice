"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { pickQuestions } from "@/lib/questions";

type Phase = "idle" | "prep" | "answering" | "review";
type Mode = "text" | "camera";
type Rating = { situation: number | null; task: number | null; action: number | null; result: number | null };
type Row = { question: string; prep: number; dur: number; recorded: boolean; text: string; star: string };
const NO_RATING: Rating = { situation: null, task: null, action: null, result: null };
const RATING_SCALE = ["Not yet", "Partly", "Mostly", "Clearly"];
const RATING_KEYS = ["not-yet", "partly", "mostly", "yes"];
const STAR_PARTS = ["situation", "task", "action", "result"] as const;
const ROLE_OPTIONS = ["general", "engineering", "sales", "support"] as const;
const ROUND_OPTIONS = ["quick1", "full3"] as const;
const SOURCE_OPTIONS = ["builtin", "shuffle", "paste"] as const;
const COMPETENCY_OPTIONS = ["any", "teamwork", "ownership", "adaptability", "communication", "conflict", "prioritisation"] as const;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const scaleLabel = (v: number | null) => RATING_SCALE[v ?? 0];
const starSummary = (r: Rating) => STAR_PARTS.map((p) => `${cap(p)}: ${scaleLabel(r[p])}`).join(" · ");
const SAMPLE_QUESTION = "Tell me about a time you had to ship a change with incomplete information, and how you handled the risk.";

export default function MockInterviewStudio({
  strings: t,
  toolSectionId = "studio",
}: {
  strings: UiStrings;
  toolSectionId?: string;
}) {
  const [role, setRole] = useState("general");
  const [round, setRound] = useState("quick1");
  const [source, setSource] = useState("builtin");
  const [competency, setCompetency] = useState("any");
  const [customQuestion, setCustomQuestion] = useState("");
  const [prepSeconds, setPrepSeconds] = useState(30);
  const [answerSeconds, setAnswerSeconds] = useState(90);
  const [mode, setMode] = useState<Mode>("text");
  const [phase, setPhase] = useState<Phase>("idle");
  const [queue, setQueue] = useState<string[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [takeSeconds, setTakeSeconds] = useState(0);
  const [prepUsed, setPrepUsed] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileExt, setFileExt] = useState("webm");
  const [textAnswer, setTextAnswer] = useState("");
  const [ratings, setRatings] = useState<Rating>(NO_RATING);
  const [exported, setExported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [liveStatus, setLiveStatus] = useState(t["live.idle"]);

  const question = queue[qIndex] ?? "";
  const canStart = source === "paste" ? customQuestion.trim().length > 0 : true;
  const busy = waiting || phase === "prep" || phase === "answering";

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const answerStartRef = useRef(0);
  const prepStartRef = useRef(0);
  const requestRef = useRef(0);
  const pendingRef = useRef(false);
  const phaseRef = useRef<Phase>("idle");
  const questionRef = useRef("");
  const prepUsedRef = useRef(0);
  const modeRef = useRef<Mode>("text");
  const textRef = useRef("");
  const ratingsRef = useRef<Rating>(NO_RATING);
  phaseRef.current = phase;
  modeRef.current = mode;
  textRef.current = textAnswer;
  ratingsRef.current = ratings;

  useEffect(() => {
    if (!cameraOn || !videoRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    return () => {
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraOn]);

  useEffect(
    () => () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    },
    [blobUrl]
  );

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

  useEffect(
    () => () => {
      ++requestRef.current;
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = recorder.ondataavailable = null;
        if (recorder.state !== "inactive") recorder.stop();
      }
      clearTimers();
      releaseCamera();
    },
    [clearTimers, releaseCamera]
  );

  const finishTake = useCallback(
    (blob: Blob | null, mime: string) => {
      clearTimers();
      releaseCamera();
      const dur = Math.max(1, Math.round((Date.now() - answerStartRef.current) / 1000));
      setTakeSeconds(dur);
      setRows((previous) => [
        ...previous,
        {
          question: questionRef.current,
          prep: prepUsedRef.current,
          dur,
          recorded: !!blob,
          text: textRef.current.trim(),
          star: starSummary(ratingsRef.current),
        },
      ]);
      if (blob) {
        setBlobUrl(URL.createObjectURL(blob));
        setFileExt(mime.includes("mp4") ? "mp4" : "webm");
      }
      recorderRef.current = null;
      chunksRef.current = [];
      phaseRef.current = "review";
      setPhase("review");
      setPlaying(false);
      setLiveStatus(t["live.done"]);
    },
    [clearTimers, releaseCamera, t]
  );

  const stopTake = useCallback(() => {
    if (phaseRef.current !== "answering") return;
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
    const used = Math.min(prepSeconds, Math.max(0, Math.round((now - prepStartRef.current) / 1000)));
    setPrepUsed(used);
    prepUsedRef.current = used;
    answerStartRef.current = now;
    setPhase("answering");
    phaseRef.current = "answering";
    setLiveStatus(t["live.answering"]);
    if (modeRef.current === "camera" && streamRef.current) {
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
        modeRef.current = "text";
        setFallback(true);
        recorderRef.current = null;
      }
    }
    setRemaining(answerSeconds);
  }, [answerSeconds, finishTake, prepSeconds, releaseCamera, t]);

  const start = useCallback(
    async (nextMode: Mode) => {
      if (pendingRef.current || phaseRef.current === "prep" || phaseRef.current === "answering") return;
      if (prepSeconds < 0 || prepSeconds > 300) {
        setError(t["error.prepRange"]);
        return;
      }
      if (answerSeconds < 15 || answerSeconds > 300) {
        setError(t["error.answerRange"]);
        return;
      }
      if (source === "paste" && !customQuestion.trim()) {
        const target = document.getElementById("vip-custom-question");
        if (target) target.focus();
        setError(t["action.customNotReady"]);
        return;
      }
      setError(null);
      setExported(false);
      setPlaying(false);
      setConfirming(false);
      const request = ++requestRef.current;
      setMode(nextMode);
      modeRef.current = nextMode;
      const picked = pickQuestions(role, competency, round === "full3" ? 3 : 1, source === "shuffle");
      questionRef.current = picked[0] ?? "";
      setQueue(picked);
      setQIndex(0);
      if (nextMode === "camera") {
        pendingRef.current = true;
        setWaiting(true);
        let accepting = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let stream: MediaStream | null = null;
        try {
          // One permission request; a late grant is disposed of immediately.
          const capture = navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          void capture.then((late) => {
            if (!accepting || request !== requestRef.current) {
              late.getTracks().forEach((track) => track.stop());
            }
          }, () => {});
          stream = await Promise.race([
            capture,
            new Promise<null>((resolve) => {
              timer = setTimeout(() => {
                accepting = false;
                resolve(null);
              }, 3000);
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
        if (!stream) {
          setMode("text");
          modeRef.current = "text";
        }
      } else {
        setFallback(false);
        releaseCamera();
      }
      setBlobUrl(null);
      setTextAnswer("");
      setRatings(NO_RATING);
      ratingsRef.current = NO_RATING;
      setPrepUsed(prepSeconds);
      prepUsedRef.current = prepSeconds;
      prepStartRef.current = Date.now();
      phaseRef.current = "prep";
      setPhase("prep");
      setRemaining(prepSeconds);
      setLiveStatus(t["live.prep"]);
    },
    [answerSeconds, competency, customQuestion, prepSeconds, releaseCamera, role, round, source, t]
  );

  useEffect(() => {
    if (phase !== "prep" && phase !== "answering") return;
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
    return () => {
      clearTimeout(first);
      clearTimers();
    };
  }, [phase, beginAnswer, stopTake, clearTimers, prepSeconds, answerSeconds]);

  const resetTake = useCallback(() => {
    setBlobUrl(null);
    setTextAnswer("");
    setRatings(NO_RATING);
    ratingsRef.current = NO_RATING;
    setExported(false);
    setPlaying(false);
    setTakeSeconds(0);
  }, []);

  const clearSession = useCallback(() => {
    ++requestRef.current;
    pendingRef.current = false;
    setWaiting(false);
    setConfirming(false);
    clearTimers();
    releaseCamera();
    setFallback(false);
    setQueue([]);
    setQIndex(0);
    questionRef.current = "";
    setError(null);
    resetTake();
    phaseRef.current = "idle";
    setPhase("idle");
    setLiveStatus(t["live.idle"]);
  }, [clearTimers, releaseCamera, resetTake, t]);

  const nextQuestion = useCallback(() => {
    resetTake();
    if (qIndex + 1 < queue.length) {
      const next = qIndex + 1;
      questionRef.current = queue[next];
      setQIndex(next);
      setPrepUsed(prepSeconds);
      prepUsedRef.current = prepSeconds;
      prepStartRef.current = Date.now();
      phaseRef.current = "prep";
      setPhase("prep");
      setRemaining(prepSeconds);
      setLiveStatus(t["live.prep"]);
    } else {
      setLiveStatus(t["live.done"]);
    }
  }, [prepSeconds, qIndex, queue, resetTake, t]);

  const retake = useCallback(() => {
    resetTake();
    void start(modeRef.current);
  }, [resetTake, start]);

  const setRating = useCallback((part: (typeof STAR_PARTS)[number], value: number) => {
    const nextRating = { ...ratingsRef.current, [part]: ratingsRef.current[part] === value ? null : value };
    setRatings(nextRating);
    ratingsRef.current = nextRating;
    setExported(false);
    setRows((previous) =>
      previous.map((row, index) => (index === previous.length - 1 ? { ...row, star: starSummary(nextRating) } : row))
    );
  }, []);

  const exportReport = useCallback(() => {
    setExported(false);
    try {
      const line = (label: string, value: string) => `${label}: ${value}`;
      const lines = [
        "Mock interview report",
        "Video Interview Practice — self-rating only, no scoring",
        "",
        line(t["report.question"], questionRef.current || question),
        line(t["report.set"], source === "paste" ? t["option.set.custom"] : getSetLabel(role)),
        line(t["report.prepTime"], `${prepUsed}s`),
        line(t["report.answerTime"], `${takeSeconds}s`),
        line(t["input.cameraEnabled"], fallback || !blobUrl ? t["camera.text"] : t["option.mode.camera"]),
        "",
        "STAR self-check",
        line(t["report.situation"], scaleLabel(ratings.situation)),
        line(t["report.task"], scaleLabel(ratings.task)),
        line(t["report.action"], scaleLabel(ratings.action)),
        line(t["report.result"], scaleLabel(ratings.result)),
        "",
        t["report.textAnswer"],
        textAnswer.trim() || t["report.noText"],
        "",
      ];
      if (rows.length > 1) {
        lines.push(t["history.heading"]);
        rows.forEach((row, index) => {
          lines.push(`${index + 1}. ${row.question}`);
          lines.push(`   ${t["report.prepTime"]} ${row.prep}s · ${t["report.answerTime"]} ${row.dur}s · ${row.star}`);
        });
        lines.push("");
      }
      lines.push(t["report.note"]);
      const text = lines.filter((entry) => entry !== "").join("\n");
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
      setLiveStatus(t["live.reportSaved"]);
    } catch {
      setError(t["report.exportFailed"]);
    }
  }, [blobUrl, fallback, prepUsed, question, ratings, role, rows, source, t, takeSeconds, textAnswer]);

  const notReadyLabel = source === "paste" ? t["action.customNotReady"] : t["action.notReady"];
  const total = phase === "prep" ? prepSeconds : answerSeconds;
  const toolState = error
    ? "error"
    : phase === "idle"
    ? "idle"
    : phase === "prep"
    ? "prep"
    : phase === "answering"
    ? "answering"
    : exported
    ? "report"
    : "review";

  return (
    <div
      className="tool-shell"
      data-tool="mock-interview-studio"
      data-capability="mock-interview-studio"
      data-operation="tool-spec"
      data-state={toolState}
      data-practice-phase={phase}
      id={toolSectionId}
    >
      <form
        className="tool-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void start("text");
        }}
      >
        <div className="tool-inputs">
          <div className="tool-field">
            <label htmlFor="vip-role">{t["input.role"]}</label>
            <select id="vip-role" disabled={busy} data-tool-input="role" value={role}
              onChange={(event) => setRole(event.target.value)}>
              {ROLE_OPTIONS.map((value) => (
                <option key={value} value={value}>{t[`option.role.${value}` as const]}</option>
              ))}
            </select>
          </div>
          <div className="tool-field">
            <label htmlFor="vip-round">{t["input.round"]}</label>
            <select id="vip-round" disabled={busy} data-tool-input="round" value={round}
              onChange={(event) => setRound(event.target.value)}>
              {ROUND_OPTIONS.map((value) => (
                <option key={value} value={value}>{t[`option.round.${value}` as const]}</option>
              ))}
            </select>
          </div>
          <div className="tool-field">
            <label htmlFor="vip-source">{t["input.questionSource"]}</label>
            <select id="vip-source" disabled={busy} data-tool-input="question-source" value={source}
              onChange={(event) => setSource(event.target.value)}>
              {SOURCE_OPTIONS.map((value) => (
                <option key={value} value={value}>{t[`option.source.${value}` as const]}</option>
              ))}
            </select>
          </div>
          <div className="tool-field">
            <label htmlFor="vip-competency">{t["input.competency"]}</label>
            <select id="vip-competency" disabled={busy} data-tool-input="competency" value={competency}
              onChange={(event) => setCompetency(event.target.value)}>
              {COMPETENCY_OPTIONS.map((value) => (
                <option key={value} value={value}>{t[`option.competency.${value}` as const]}</option>
              ))}
            </select>
          </div>
          {source === "paste" && (
            <div className="tool-field tool-field-wide">
              <label htmlFor="vip-custom-question">{t["input.customQuestion"]}</label>
              <textarea
                id="vip-custom-question"
                disabled={busy}
                data-tool-input="custom-question"
                rows={2}
                placeholder={t["input.customQuestion.placeholder"]}
                value={customQuestion}
                onChange={(event) => setCustomQuestion(event.target.value)}
              />
            </div>
          )}
          <div className="tool-field tool-field-num">
            <label htmlFor="vip-prep">{t["input.prepSeconds"]}</label>
            <input
              id="vip-prep" disabled={busy} data-tool-input="prep-seconds" type="number" min={0} max={300}
              value={prepSeconds}
              onChange={(event) => setPrepSeconds(Number(event.target.value) || 0)}
            />
          </div>
          <div className="tool-field tool-field-num">
            <label htmlFor="vip-answer">{t["input.answerSeconds"]}</label>
            <input
              id="vip-answer" disabled={busy} data-tool-input="answer-seconds" type="number" min={15} max={300}
              value={answerSeconds}
              onChange={(event) => setAnswerSeconds(Number(event.target.value) || 0)}
            />
          </div>
          <div className="tool-field tool-field-wide tool-sample-row">
            <button
              type="button" className="btn secondary" data-shipsite-example disabled={busy}
              onClick={() => {
                setRole("engineering");
                setRound("quick1");
                setSource("paste");
                setCompetency("ownership");
                setCustomQuestion(SAMPLE_QUESTION);
                setPrepSeconds(30);
                setAnswerSeconds(90);
              }}
            >
              {t["control.sample"]}
            </button>
            <span className="tool-hint" data-shipsite-example-credit>{t["control.sample.credit"]}</span>
          </div>
        </div>

        <div className="capability-actions">
          {phase === "idle" || phase === "review" ? (
            <>
              <button
                type="submit"
                className="btn primary tool-start"
                disabled={waiting}
                aria-disabled={canStart && !waiting ? undefined : "true"}
                aria-busy={busy || undefined}
                data-action="start-text"
              >
                {waiting
                  ? t["camera.waiting"]
                  : phase === "review"
                  ? t["control.retake"]
                  : canStart
                  ? t["action.startText"]
                  : notReadyLabel}
              </button>
              <button type="button" className="btn secondary" data-action="start-camera" disabled={waiting}
                onClick={() => void start("camera")}>
                {t["action.startCamera"]}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn primary tool-start"
              onClick={(event) => {
                event.preventDefault();
                clearTimers();
                if (phase === "prep") beginAnswer();
                else stopTake();
              }}
            >
              {phase === "prep" ? (
                <span data-action="skip-prep">{t["control.skipPrep"]}</span>
              ) : (
                <span data-action="stop-early">{t["control.stopTake"]}</span>
              )}
            </button>
          )}
          {phase === "review" && (
            <div className="tool-review-actions">
              {qIndex + 1 < queue.length && (
                <button type="button" className="btn secondary" data-action="next-question" onClick={nextQuestion}>
                  {t["control.next"]}
                </button>
              )}
              <button type="button" className="btn quiet" data-action="clear-session" onClick={() => setConfirming(true)}>
                {t["control.clear"]}
              </button>
            </div>
          )}
        </div>
        {confirming && phase === "review" && (
          <div className="tool-confirm" role="alertdialog" aria-label={t["confirm.clearTitle"]}>
            <p>{t["confirm.clearBody"]}</p>
            <div className="tool-review-actions">
              <button type="button" className="btn secondary" data-action="confirm-clear" onClick={clearSession}>
                {t["control.confirmClear"]}
              </button>
              <button type="button" className="btn quiet" onClick={() => setConfirming(false)}>
                {t["control.cancelClear"]}
              </button>
            </div>
          </div>
        )}
        {!canStart && phase === "idle" && (
          <p className="tool-hint" role="status">{notReadyLabel}</p>
        )}
        {fallback && <p role="status" className="tool-hint tool-fallback">{t["camera.denied"]}</p>}
        {error && (
          <p className="tool-error" role="alert">{error}</p>
        )}
      </form>

      <p className="tool-hint tool-live-status" data-live-status role="status" aria-live="polite">{liveStatus}</p>

      {(phase === "prep" || phase === "answering") && (
        <div className="tool-live" data-question-card data-tool-output>
          <p className="tool-question">{question || notReadyLabel}</p>
          <div className="tool-ask">
            <span className="tool-phase">{phase === "prep" ? t["phase.prep"] : t["phase.answer"]}</span>
            <output className="tool-timer" aria-live="off">{clock(remaining)}</output>
            <div className="tool-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - remaining}>
              <div className="tool-bar-fill" style={{ width: `${total > 0 ? ((total - remaining) / total) * 100 : 0}%` }} />
            </div>
            <p className="tool-hint">
              {phase === "prep"
                ? t["phase.prepHint"]
                : mode === "camera" && cameraOn
                ? t["phase.answerHint.camera"]
                : t["phase.answerHint.text"]}
            </p>
            {(cameraOn || (phase === "answering" && mode === "text")) && (
              <div className="tool-preview">
                {cameraOn && (
                  <video ref={videoRef} className="tool-video-live" autoPlay muted playsInline aria-hidden={!cameraOn} />
                )}
                {phase === "answering" && mode === "text" && (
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

      {phase === "review" && (
        <div className="tool-result" data-tool-output>
          <p className="tool-question" data-question-card>{question}</p>
          <dl className="tool-timings">
            <div><dt>{t["report.prepTime"]}</dt><dd>{prepUsed}s</dd></div>
            <div><dt>{t["report.answerTime"]}</dt><dd>{takeSeconds}s</dd></div>
            <div><dt>{t["report.set"]}</dt><dd>{source === "paste" ? t["option.set.custom"] : getSetLabel(role)}</dd></div>
            <div><dt>{t["input.cameraEnabled"]}</dt><dd>{fallback || !blobUrl ? t["camera.text"] : t["option.mode.camera"]}</dd></div>
          </dl>
          {blobUrl ? (
            <figure className="tool-replay">
              <video id="vipvid" controls src={blobUrl}
                onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
              <figcaption>
                <button type="button" className="btn secondary"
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
                <a className="btn secondary" href={blobUrl} download={`mock-take.${fileExt}`}>{t["control.download"]}</a>
                <span className="tool-filemeta">.{fileExt} · {takeSeconds}s</span>
              </figcaption>
            </figure>
          ) : (
            <div className="tool-text-answer">
              <h4>{t["report.textAnswer"]}</h4>
              {textAnswer.trim() ? <p>{textAnswer.trim()}</p> : <p className="tool-hint">{t["report.noText"]}</p>}
            </div>
          )}

          <div className="tool-rate">
            <h4>{t["report.heading"]}</h4>
            <p className="tool-hint">{t["report.lede"]}</p>
            <div className="tool-rate-grid">
              {STAR_PARTS.map((part) => (
                <div key={part} className="tool-rate-row" data-star={part} role="radiogroup"
                  aria-label={formatMessage(t["report.rateLabel"], { label: t[`report.${part}` as const] })}>
                  <span className="tool-rate-name">{t[`report.${part}` as const]}</span>
                  <div className="tool-rate-options">
                    {RATING_KEYS.map((key, value) => (
                      <button
                        key={key} type="button" data-rating={key}
                        className={`btn chip${ratings[part] === value ? " is-on" : ""}`}
                        aria-pressed={ratings[part] === value}
                        onClick={() => setRating(part, value)}
                      >
                        {RATING_SCALE[value]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="tool-rate-summary">{starSummary(ratings)}</p>
          </div>

          {rows.length > 0 && (
            <section className="tool-history">
              <h4>{t["history.heading"]}</h4>
              <ul>
                {rows.map((row, index) => (
                  <li key={index} data-answer-row>
                    <span className="tool-history-q">{row.question}</span>
                    <span className="tool-history-meta">
                      {t["report.prepTime"]} {row.prep}s · {t["report.answerTime"]} {row.dur}s · {row.star}
                    </span>
                    {row.text && <span className="tool-history-text">{row.text}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="tool-export">
            <button type="button" className="btn primary" data-action="download-report" onClick={exportReport}>
              {exported ? t["report.exported"] : t["control.export"]}
            </button>
            <button type="button" className="btn secondary" onClick={retake}>{t["control.retake"]}</button>
            <p className="tool-hint">{t["report.note"]}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function formatMessage(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
}

function getSetLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1) + " question bank";
}
