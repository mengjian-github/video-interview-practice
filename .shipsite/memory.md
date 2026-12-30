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
- 2026-12-27 · QA keeps finding: commerce:google-sign-in: the Google sign-in control is on the page but never visible to a visitor — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f2d58faa-efc-infra-qa)
- 2026-12-27 · QA keeps finding: commerce:site-payment-redirect: the site's checkout session (GET /api/pay/checkout) did not reach Stripe's hosted checkout (at /api/pay/checkout, HTTP 400): {"error":"plan_not_priced","message":"This pl — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_61cfdc2d-388-infra-qa)
- 2026-12-27 · QA keeps finding: build-gate:/:tool-smoke:FAIL — 3 problem(s) across 3 tool page(s) — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_349c1e71-bcb-infra-qa)
- 2026-12-26 · 转化复核回放 /mock-video-interview/（桌面与 390px，作答→STAR 自评→导出报告，核对下载文件非空且含题目、用时、自评）在 2026-12-26 17:41 UTC 重试仍因云浏览器被占用未执行；resultChecks 继续保持待验证，不标记通过，且按工具提示不再自动排下一次重试。 — why: browse 返回云浏览器不可用并明确指示不要安排再次重试；保留待验证状态直到浏览器真正能运行。 (from dijiang:turn_174f3bb7af3d4078919e)
- 2026-12-26 · /mock-video-interview/ 转化复核回放（桌面与 390px 作答→STAR 自评→导出报告）在 2026-12-26 11:41 UTC 重试 browse 仍返回 cloud_browser_held；每 2 小时循环跟进已存在（djfollow_93749e61bd5d4a34af4b，下次约 13:42 UTC），通过前 conversion-scorecard.json 的 resultChecks 保持 d — why: 云浏览器被占用，交互与下载文件未实测，不能把页面可打开当作回放通过；避免重复新建排程。 (from dijiang:turn_1249c85ff1114e3898ea)
- 2026-12-26 · 转化复核回放 /mock-video-interview/（桌面与 390px，作答→STAR 自评→导出报告，核对下载文件非空且含题目、用时、自评）在 2026-12-26 07:41 UTC 重试 browse 仍返回 cloud_browser_held，已顺延至约 09:41 UTC 再试；通过前 resultChecks 保持待验证，不标记通过。 — why: 云浏览器仍被占用不可用，回放验证不能视为已完成，按约 2 小时间隔继续重试。 (from dijiang:turn_4fbc90f3c04944449019)

## Lessons
- 2026-12-29 · 2026-12-29 · 转化复核回放 /mock-video-interview/ 重试 browse 仍返回 cloud_browser_held；按 browse 明确指示不再安排下一次重试，resultChecks 保持未验证 - 云浏览器被保留占用，工具明确禁止自动重排，避免无意义循环。 (from dijiang:turn_fa72266ba212427a98da)
- 2026-12-23 · Brand tokens settled as ink green #14231F stage, warm ivory #F6F2E9 ground, deep teal #0F766E actions and Source Serif 4 display + Public Sans body; never reintroduce the earlier coral #E4572E accent or Fraunces display  — why: Coral on ivory read as the banned cream-plus-clay template and Fraunces collided with a recent site's look; deep teal also matches the project brief's "teal actions" and clears AA with white labels. (from run_b2f72820-34b-design)
