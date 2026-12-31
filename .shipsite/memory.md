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
- 2026-12-31 · 转化复核回放 /mock-video-interview/（桌面与 390px：作答→STAR 自评→导出报告，核对下载文件非空且含题目/用时/自评）仍未验证：2026-12-31 06:38 UTC 第 4 次续办，browse 仍返回 cloud_browser_held，工具明确要求不再安排重试、不做购买、保留待验证直到浏览器真正可用。页面线上可正常读取（web_fetch 可读到完整说明与示例输出）。不要再自动重排。 — why: 记录最新一次浏览器不可用的真实状态，避免后续运行再重复顺延同一项浏览器回放 (from dijiang:turn_4c0abdeb77d447f2a9c8)
- 2026-12-27 · QA keeps finding: commerce:google-sign-in: the Google sign-in control is on the page but never visible to a visitor — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f2d58faa-efc-infra-qa)
- 2026-12-27 · QA keeps finding: commerce:site-payment-redirect: the site's checkout session (GET /api/pay/checkout) did not reach Stripe's hosted checkout (at /api/pay/checkout, HTTP 400): {"error":"plan_not_priced","message":"This pl — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_61cfdc2d-388-infra-qa)
- 2026-12-27 · QA keeps finding: build-gate:/:tool-smoke:FAIL — 3 problem(s) across 3 tool page(s) — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_349c1e71-bcb-infra-qa)

## Lessons
- 2026-12-23 · Brand tokens settled as ink green #14231F stage, warm ivory #F6F2E9 ground, deep teal #0F766E actions and Source Serif 4 display + Public Sans body; never reintroduce the earlier coral #E4572E accent or Fraunces display  — why: Coral on ivory read as the banned cream-plus-clay template and Fraunces collided with a recent site's look; deep teal also matches the project brief's "teal actions" and clears AA with white labels. (from run_b2f72820-34b-design)
