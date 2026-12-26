/**
 * Every word the site's own code writes for a visitor lives here.
 * Pages pass uiStringsFor(language) into their client tools; client
 * components never import lib/site-config.
 */
const primary = {
  // ---- Mock interview studio: frame and inputs ----
  "capability.name": "Mock interview studio",
  "capability.operation": "Timed practice in your browser",
  "input.questionSet": "Question set",
  "input.customQuestion": "Paste a question to answer instead",
  "input.customQuestion.placeholder": "Paste a question to answer instead",
  "input.prepSeconds": "Prep time (seconds)",
  "input.answerSeconds": "Answer time (seconds)",
  "input.cameraEnabled": "Practice mode",
  "input.seconds.unit": "seconds",
  "option.set.general": "General behavioural",
  "option.set.product": "Product management",
  "option.set.software": "Software engineering",
  "option.set.sales": "Sales and customer success",
  "option.set.finance": "Finance and consulting",
  "option.set.grad": "Graduate and early career",
  "option.set.custom": "Custom",
  "option.mode.camera": "Record with camera",
  "option.mode.text": "Text practice",

  // ---- Primary action states ----
  "action.start": "Start the interview",
  "action.notReady": "Add a question to start",
  "action.customNotReady": "Paste a question to start",
  "action.starting": "Starting",
  "action.working": "Working",

  // ---- Phases ----
  "phase.prep": "Prep",
  "phase.prepHint": "Read the question — your answer starts when the prep timer ends, or skip prep now.",
  "phase.answer": "Your answer",
  "phase.answerHint.camera": "Answer out loud — this take is being recorded.",
  "phase.answerHint.text": "Type your answer here.",
  "phase.stopped": "You stopped the take early",
  "phase.review": "Review your take",
  "phase.done": "Take recorded",
  "phase.text": "Answer out loud — this take is not recorded",
  "phase.liveStatus":
    "The recording stays on this device. Stop to review it and download your report.",
  "phase.liveStatus.text":
    "Stop to review your answer and download it. Your text stays on this device.",
  "state.error": "This run could not start",
  "state.empty": "No take yet",

  // ---- Controls ----
  "control.skipPrep": "Skip prep",
  "control.sample": "Try a sample question",
  "control.sample.credit": "Sample question from the built-in bank. Nothing here is recorded or saved.",
  "control.stop": "Stop",
  "control.stopAria": "Stop and keep the take",
  "control.stopTake": "Stop the take",
  "control.stopEarly": "Stop the take",
  "control.play": "Play",
  "control.pause": "Pause",
  "control.playTake": "Play your take",
  "control.pauseTake": "Pause your take",
  "control.retake": "Retake",
  "control.next": "Next question",
  "control.clear": "Clear the take",
  "control.download": "Download the video",
  "control.retry": "Try again",
  "control.textFallback": "Continue without recording",
  "control.export": "Export the report",
  "control.exporting": "Exporting",
  "control.rate": "Rate this answer",
  "control.editAnswer": "Edit your answer",

  // ---- Result and report ----
  "result.heading": "Result",
  "report.heading": "STAR self-check",
  "report.lede": "Rate how clearly each part of your answer came through, then export the report as a text file.",
  "report.situation": "Situation",
  "report.task": "Task",
  "report.action": "Action",
  "report.result": "Result",
  "studio.frameLabel": "Mock interview studio",
  "report.rateLabel": "Rating for {label}",
  "report.download": "Download",
  "report.exported": "Report exported",
  "report.exportFailed": "The report could not be downloaded. Try again.",
  "report.textAnswer": "Your written answer",
  "report.noText": "No answer text was saved for this take.",
  "report.duration": "Take length",
  "report.prepTime": "Prep time",
  "report.answerTime": "Answer length",
  "report.question": "Question",
  "report.set": "Question set",
  "report.note": "Private practice note — not a prediction of any employer's decision",

  // ---- Camera and fallback ----
  "camera.waiting": "Waiting for camera access…",
  "camera.denied": "Recording is unavailable. You can type your answer instead.",
  "camera.unsupported": "This browser has no camera access — keep practising out loud",
  "camera.granted": "Camera on",
  "camera.text": "Text practice",
  "input.role": "Interview role",
  "input.round": "Round length",
  "input.questionSource": "Question source",
  "input.competency": "Competency",
  "option.role.general": "General",
  "option.role.engineering": "Engineering",
  "option.role.sales": "Sales",
  "option.role.support": "Customer support",
  "option.round.quick1": "Quick 1 — one question",
  "option.round.full3": "Full 3 — three questions",
  "option.source.builtin": "Built-in bank",
  "option.source.shuffle": "Shuffle a fresh card",
  "option.source.paste": "Paste my own question",
  "option.competency.any": "Any competency",
  "option.competency.teamwork": "Teamwork",
  "option.competency.ownership": "Ownership",
  "option.competency.adaptability": "Adaptability",
  "option.competency.communication": "Communication",
  "option.competency.conflict": "Conflict",
  "option.competency.prioritisation": "Prioritisation",
  "action.startText": "Start written practice",
  "action.startCamera": "Practice with camera",
  "control.clearSession": "Clear the session",
  "control.confirmClear": "Yes, clear the session",
  "control.cancelClear": "Keep my session",
  "control.downloadReport": "Download report",
  "error.answerRange": "Answer time must be between 15 and 300 seconds.",
  "error.prepRange": "Prep time must be between 0 and 300 seconds.",
  "live.idle": "Ready — choose your settings, then start written practice or practise with your camera.",
  "live.prep": "Prep time — read the question. Skip prep to answer now.",
  "live.answering": "Your answer is running — stop the take when you are done.",
  "live.done": "Session complete — download the report or start again.",
  "live.reportSaved": "Report saved as mock-interview-report.txt",
  "live.clearConfirm": "Clear this session? Every answer in the log will be deleted.",
  "history.heading": "Answers this session",

  // ---- Errors ----
  "error.generic": "Something went wrong. Try again.",
  "error.script": "This part of the tool could not load. Check your connection and try again.",
  "error.timeout": "This run took too long. Try again.",

  // ---- Chrome ----
  "skip": "Skip to the tool",
  "skip.toContent": "Skip to content",
  "menu.open": "Open menu",
  "menu.close": "Close menu",
  "nav.primary": "Primary",
  "nav.guides": "Guides",
  "footer.primary": "Primary",
  "footer.secondary": "Secondary",
  "footer.legal": "Legal",
  "footer.social": "Elsewhere",
  "footer.builtWith": "Built with",
  "footer.shipsite": "ShipSite",
  "footer.copyright": "© {year} {brand}. All rights reserved.",

  // ---- Paywall / account (free-first: nothing for sale yet) ----
  "paywall.notNow": "Not now",
  "paywall.workaround": "Free workaround",
  "account.signIn": "Sign in",
  "account.signOut": "Sign out",
  "account.loading": "Checking your session",
  "account.unavailable": "Sign-in unavailable",
  "account.freePlan": "Free plan",
  "account.loadingPlan": "Loading plan",
  "account.currentPlan": "Current plan",
  "account.manage": "Manage plan",
  "account.planUnavailable": "Plan unavailable",
  "account.signedInAs": "Signed in as {email}",
  "account.error": "Your session could not be checked",
  "account.retry": "Retry",

  // ---- Events / status ----
  "event.working": "Working",
  "event.done": "Done",
  "event.error": "Error",

  // ---- Pricing page ----
  "pricing.pausedNote": "Checkout is being connected. When it opens you will be able to start Pro from this page; every practice tool stays free meanwhile.",
  "pricing.closingTitle": "Keep practising",
  "pricing.closingLine": "The full mock interview studio stays free with no sign-up. Upgrade to Pro ($6.99/mo) or a 30-day Season Pass ($12) when you want cloud-synced sets and history.",
  "pricing.closingAction": "Start a mock interview",

  // ---- Contact form ----
  "contact.sending": "Sending…",
  "contact.stored": "Thank you — your message was received. We reply by email.",
  "contact.failed": "The message could not be sent. Check your connection and try again.",
  "contact.formTitle": "Send a message",
  "contact.emailLabel": "Your email",
  "contact.emailPlaceholder": "you@example.com",
  "contact.messageLabel": "Your message",
  "contact.messagePlaceholder": "What can we help you with?",
  "contact.send": "Send message",
} as const;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/**
 * The strings of one language, the primary text filling any key it lacks.
 * Language-specific overrides come from the site's own copy of this file.
 */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "en").toLowerCase();
  const own = (code === "en" || code.startsWith("en-") ? {} : {}) as Partial<UiStrings>;
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
