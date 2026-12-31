# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-26 · Display face moved from Source Serif 4 to Newsreader for this site; ink green #14231F stage, ivory #F6F2E9 ground, deep teal #0F766E actions and Public Sans body stay. — why: The design check flagged Source Serif 4 as shared with a recently published site (prj_13ee1b7e-607, teal + ivory + same serif); the owner's brief still names teal actions, so only the display face changed. Never reintroduce Coral #E4572E or Fraunces. (from run_c055beec-dea-design)

## Open issues
- 2026-12-31 · 转化复核回放 /mock-video-interview/（桌面 + 390px：作答→STAR 自评→导出报告，核对下载文件含题目/用时/自评）仍待验证：2026-12-31 16:2x UTC 云浏览器已恢复可用，桌面端已走到 review 阶段（STAR 四项自评控件出现），但 evaluate 返回的导出报告正文为空，390px 未跑（本轮浏览器额度用尽）。已排 2026-12-31 18:45 UTC 自动跟进，下一次把桌面与 — why: 记录最新一次回放的真实进度和下一步做法 (from dijiang:turn_94d4eb95cc5f46feaa93)
- 2026-12-27 · QA keeps finding: commerce:google-sign-in: the Google sign-in control is on the page but never visible to a visitor — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f2d58faa-efc-infra-qa)
- 2026-12-27 · QA keeps finding: commerce:site-payment-redirect: the site's checkout session (GET /api/pay/checkout) did not reach Stripe's hosted checkout (at /api/pay/checkout, HTTP 400): {"error":"plan_not_priced","message":"This pl — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_61cfdc2d-388-infra-qa)
- 2026-12-27 · QA keeps finding: build-gate:/:tool-smoke:FAIL — 3 problem(s) across 3 tool page(s) — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_349c1e71-bcb-infra-qa)

## Lessons
- 2026-12-31 · 转化复核的 browse 回放：一轮最多开 8 个浏览器，超限返回 "no browser: 8 browsers were opened in this turn"。把桌面与 390px 两次回放合并在同一轮的前两次 browse 里一次做完，不要在试跑中反复 navigate 浪费额度。 — why: 本轮在同一个站点反复试跑，8 次额度用尽仍未拿到可读的 evaluate 结果和 390px 回放。 (from dijiang:turn_94d4eb95cc5f46feaa93)
- 2026-12-23 · Brand tokens settled as ink green #14231F stage, warm ivory #F6F2E9 ground, deep teal #0F766E actions and Source Serif 4 display + Public Sans body; never reintroduce the earlier coral #E4572E accent or Fraunces display  — why: Coral on ivory read as the banned cream-plus-clay template and Fraunces collided with a recent site's look; deep teal also matches the project brief's "teal actions" and clears AA with white labels. (from run_b2f72820-34b-design)
