// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `
:root{
  --background:#F6F2E9; --surface:#FFFFFF; --text:#17211F;
  --accent:#0F766E; --stage:#14231F; --line:#D9D2C2;
  --on-accent:#FFFFFF; --stone:#EDE7DA; --error:#B4231A;
  --ink-soft:#3F4B45; --ink-faint:#5C6862; --on-stage:#AFC4BC;
  --radius-lg:16px; --radius:10px; --radius-sm:6px;
  --font-display:'Source Serif 4',Georgia,serif;
  --font-body:'Public Sans',system-ui,sans-serif;
  --tap:44px;
}
html{background:var(--background);color:var(--text);font-family:var(--font-body);font-size:17px;line-height:1.6;-webkit-text-size-adjust:100%}
body{margin:0}
h1,h2,h3{font-family:var(--font-display);letter-spacing:-0.012em;text-wrap:balance;margin:0}
p{margin:0 0 1em}
p:last-child{margin-bottom:0}
a{color:var(--accent);text-underline-offset:3px}
a:hover{color:#0B5B55}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:2px}
::selection{background:#C9E3DE;color:#0B2F2B}
img,video{max-width:100%;height:auto}
button{font:inherit}
[hidden]{display:none!important}

/* ---------- skip link ---------- */
.skip-link{
  position:absolute;left:12px;top:-64px;z-index:60;
  background:var(--stage);color:#fff;padding:10px 16px;border-radius:var(--radius-sm);
  font-size:15px;font-weight:600;text-decoration:none;
  transition:top .12s ease-out;
}
.skip-link:focus{top:12px;color:#fff}

/* ---------- the header ---------- */
.site-header{
  position:sticky;top:0;z-index:40;
  background:rgba(246,242,233,.94);
  -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  border-bottom:1px solid var(--line);
}
.site-header .ss-header{align-items:center}
.brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:var(--stage);min-height:var(--tap)}
.brand-mark{width:30px;height:30px;flex:none}
.brand-name{font-family:var(--font-display);font-size:19px;font-weight:600;letter-spacing:-0.01em;line-height:1.1;white-space:nowrap}
.site-header nav a{
  color:var(--text);text-decoration:none;font-size:16px;font-weight:500;
  padding:8px 2px;border-radius:4px;
}
.site-header nav a:hover{color:var(--accent);text-decoration:underline}
.site-header nav a[aria-current]{color:var(--accent);font-weight:600}
.site-header .ss-header-actions{align-items:center;gap:8px}
.menu-toggle{
  display:inline-flex;align-items:center;gap:8px;justify-content:center;
  min-height:var(--tap);min-width:var(--tap);padding:0 14px;
  background:var(--surface);color:var(--stage);
  border:2px solid var(--stage);border-radius:var(--radius);
  font-size:15px;font-weight:600;cursor:pointer;
}
.menu-toggle:hover{background:var(--stone);border-color:var(--accent)}
.menu-toggle:active{background:#E2DBC9}
@media (min-width:1024px){ .menu-toggle{display:none} }
.phone-menu{
  display:none;border-top:1px solid var(--line);
  background:var(--background);padding:8px 20px 18px;
}
.phone-menu[data-open="true"]{display:block}
.phone-menu ul{list-style:none;margin:0;padding:0}
.phone-menu li + li{margin-top:2px}
.phone-menu a,.phone-menu button{
  display:flex;align-items:center;width:100%;min-height:var(--tap);
  padding:8px 6px;font-size:16px;font-weight:500;color:var(--text);
  background:none;border:0;text-align:left;text-decoration:none;cursor:pointer;
  border-radius:6px;
}
.phone-menu a:hover,.phone-menu button:hover{background:var(--stone);color:var(--accent)}
.phone-menu a[aria-current]{color:var(--accent);font-weight:600}
@media (min-width:1024px){ .phone-menu{display:none!important} }

/* ---------- the footer ---------- */
.site-footer{background:var(--stage);color:#E8EFEA;margin-top:0}
.site-footer a{color:#E8EFEA;text-decoration:none}
.site-footer a:hover{color:#fff;text-decoration:underline}
.site-footer .ss-footer{gap:40px;padding-top:56px;padding-bottom:40px}
.site-footer .ss-footer-brand .brand{color:#fff}
.site-footer .ss-footer-note{color:var(--on-stage);font-size:15px}
.site-footer .ss-footer-heading{color:#8FB0A6;letter-spacing:.14em;text-transform:uppercase;font-size:12px;font-weight:700}
.site-footer .ss-footer-list{display:flex;flex-direction:column;gap:12px}
.site-footer .ss-footer-list a{font-size:16px}
.site-footer .ss-footer-small{color:var(--on-stage);font-size:15px;border-top:1px solid #2A3B36;padding-top:20px}

/* ---------- buttons ---------- */
.ss-primary{
  background:var(--accent);color:var(--on-accent);border:2px solid var(--accent);
  border-radius:var(--radius-control,10px);min-height:52px;padding:0 26px;
  font-size:17px;font-weight:600;cursor:pointer;text-decoration:none;
  display:inline-flex;align-items:center;justify-content:center;gap:10px;
  transition:background .12s ease-out,border-color .12s ease-out,transform .06s ease-out;
}
.ss-primary:hover{background:#0B5B55;border-color:#0B5B55;color:#fff}
.ss-primary:active{background:#084741;border-color:#084741;transform:translateY(1px)}
.ss-primary[aria-disabled="true"],.ss-primary:disabled{
  background:#DCE6E1;border-color:#C4D4CE;color:#41514B;cursor:not-allowed;
}
.ss-primary[aria-disabled="true"]:hover{background:#DCE6E1;border-color:#C4D4CE;color:#41514B}
.ss-primary[data-wide="true"]{width:100%}
.ss-primary[data-size="sm"]{min-height:44px;font-size:16px;padding:0 18px}
.ss-secondary{
  background:transparent;color:var(--stage);border:1px solid var(--line,rgba(20,35,31,0.35));
  border-radius:var(--radius-control,10px);min-height:var(--tap);padding:0 20px;
  font-size:16px;font-weight:600;cursor:pointer;text-decoration:none;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  transition:background .12s ease-out,border-color .12s ease-out,transform .06s ease-out;
}
.ss-secondary:hover{background:var(--stone);border-color:var(--accent);color:#0B5B55}
.ss-secondary:active{background:#E2DBC9;transform:translateY(1px)}
.ss-actions{display:inline-flex;flex-wrap:wrap;align-items:center;gap:14px}
.ss-actions .ss-primary,.ss-actions .ss-secondary{min-height:52px}
.ss-secondary[data-wide="true"]{width:100%}
.ss-link{
  background:none;border:0;padding:10px 2px;min-height:var(--tap);
  color:var(--accent);font-size:16px;font-weight:600;cursor:pointer;
  text-decoration:underline;text-underline-offset:3px;
}
.ss-link:hover{color:#0B5B55}
.ss-link:active{color:#084741}
.ss-link[data-quiet="true"]{color:var(--text);font-weight:500}
@media (max-width:520px){ .ss-primary,.ss-secondary{width:100%} }

/* ---------- the tool ---------- */
.ss-tool{
  background:var(--surface);
  border:2px solid var(--stage);
  border-radius:var(--radius-lg);
  padding:26px;
}
@media (max-width:640px){ .ss-tool{padding:18px 16px} }
.tool-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 16px;margin-bottom:18px}
.tool-title{font-family:var(--font-display);font-size:23px;font-weight:600}
.tool-note{font-size:15px;color:var(--ink-soft)}
.tool-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px 28px}
@media (max-width:860px){ .tool-grid{grid-template-columns:minmax(0,1fr)} }
.tool-col{display:flex;flex-direction:column;gap:18px;min-width:0}
.tool-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 20px}
@media (max-width:560px){ .tool-fields{grid-template-columns:minmax(0,1fr)} }
.field{display:flex;flex-direction:column;gap:6px;min-width:0}
.field-label{font-size:15px;font-weight:600;color:var(--stage)}
.field-hint{font-size:14px;color:var(--ink-soft);line-height:1.45}
.ss-tool input[type="text"],.ss-tool input[type="number"],.ss-tool select,.ss-tool textarea{
  font:inherit;font-size:16px;color:var(--text);background:var(--surface);
  border:2px solid #6B7772;border-radius:var(--radius-sm);
  min-height:48px;padding:10px 12px;width:100%;
}
.ss-tool textarea{min-height:96px;line-height:1.5;resize:vertical}
.ss-tool input:hover,.ss-tool select:hover,.ss-tool textarea:hover{border-color:var(--stage)}
.ss-tool input:focus,.ss-tool select:focus,.ss-tool textarea:focus{border-color:var(--accent);outline-offset:1px}
.ss-tool input[aria-invalid="true"]{border-color:var(--error)}
.ss-tool select{
  appearance:none;-webkit-appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%2317211F' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 14px center;padding-right:38px;
}
.check{display:flex;align-items:flex-start;gap:10px;min-height:var(--tap);padding:6px 0;cursor:pointer}
.check input{width:22px;height:22px;margin:2px 0 0;accent-color:var(--accent);flex:none}
.check span{font-size:16px;line-height:1.4}
.more{border-top:1px solid var(--line);margin-top:4px;padding-top:6px}
.more > summary{
  cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;
  min-height:var(--tap);font-size:16px;font-weight:600;color:var(--stage);
}
.more > summary::-webkit-details-marker{display:none}
.more > summary::before{content:"+";font-weight:700;color:var(--accent);width:16px}
.more[open] > summary::before{content:"\\2212"}
.more > summary:hover{color:var(--accent)}
.more-body{padding:10px 0 4px;display:flex;flex-direction:column;gap:16px}

/* stage: question, countdown, playback */
.stage{background:var(--stage);color:#FFFFFF;border-radius:var(--radius);padding:24px}
.stage h3{font-family:var(--font-display);font-size:26px;line-height:1.3;color:#fff;font-weight:600}
@media (max-width:560px){ .stage{padding:18px 16px} .stage h3{font-size:21px} }
.stage-meta{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;color:var(--on-stage);font-size:14px;font-weight:600}
.chip{
  display:inline-flex;align-items:center;gap:6px;
  background:#22332E;color:#DCEAE4;border-radius:999px;
  padding:4px 12px;font-size:13px;font-weight:600;
}
.chip[data-live="true"]{background:#0F766E;color:#fff}
.countdown{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.countdown-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.countdown-label{font-size:15px;font-weight:600;color:#DCEAE4}
.countdown-time{font-family:var(--font-display);font-size:38px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1;color:#fff}
.progress{height:10px;background:#2A3B36;border-radius:999px;overflow:hidden}
.progress > i{display:block;height:100%;background:#3FA69B;border-radius:999px;transition:width .3s linear}
.stage video{width:100%;background:#0B1412;border-radius:var(--radius-sm);aspect-ratio:16/9;object-fit:cover}
.stage-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.stage-actions .ss-primary{background:#fff;border-color:#fff;color:#0B2F2B}
.stage-actions .ss-primary:hover{background:#E8EFEA;border-color:#E8EFEA;color:#0B2F2B}
.stage-actions .ss-primary:active{background:#D6E0DA;border-color:#D6E0DA}
.stage-actions .ss-primary[aria-disabled="true"]{background:#3A4A45;border-color:#3A4A45;color:#9FB3AC}
.stage-actions .ss-secondary{background:transparent;color:#fff;border-color:#7E938C}
.stage-actions .ss-secondary:hover{background:#22332E;border-color:#fff;color:#fff}
.stage-actions .ss-secondary:active{background:#1A2723}
.stage-error{
  display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;
  background:#2A3B36;border-left:4px solid #E8B4AE;border-radius:6px;
  padding:12px 14px;margin-top:14px;font-size:15px;color:#F3E7E5;
}
.stage-error .ss-link{color:#9FD9D2}

/* result */
.result{margin-top:22px;padding-top:20px;border-top:1px solid var(--line)}
.result-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 16px}
.result-title{font-family:var(--font-display);font-size:22px;font-weight:600}
.result-q{font-size:16px;color:var(--ink-soft);margin-top:6px}
.ratings{display:flex;flex-direction:column;gap:4px;margin-top:14px}
.rating{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)}
.rating:first-child{border-top:0}
.rating-label{font-size:16px;font-weight:600}
.rating-label small{display:block;font-weight:400;font-size:14px;color:var(--ink-soft)}
.seg{display:inline-flex;gap:6px}
.seg button{
  min-height:var(--tap);min-width:56px;padding:0 14px;cursor:pointer;
  background:var(--surface);border:2px solid #6B7772;border-radius:var(--radius-sm);
  font-size:15px;font-weight:600;color:var(--stage);
}
.seg button:hover{background:var(--stone);border-color:var(--accent);color:#0B5B55}
.seg button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}
.seg button:active{transform:translateY(1px)}
.result-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.result-actions .ss-primary,.result-actions .ss-secondary{min-height:48px}

/* ---------- sections ---------- */
.ss-section.band-stage{background:var(--stage);color:#E8EFEA}
.ss-section.band-stage h2,.ss-section.band-stage h3{color:#fff}
.ss-section.band-stage .ss-body,.ss-section.band-stage p{color:#CFDDD7}
.band-stone{background:var(--stone)}
.band-soft{background:#EAF1EE}
.ss-section[data-reading] .ss-body{max-width:74ch}
.ss-body p + p{margin-top:1em}
.ss-body ul,.ss-body ol{padding-left:1.2em;margin:0 0 1em}
.ss-body li + li{margin-top:.5em}
.ss-body h3{font-size:21px;margin:1.6em 0 .5em}
.ss-body figure{margin:1.6em 0}
.ss-body figcaption{font-size:15px;color:var(--ink-soft);margin-top:10px}
.ss-section .ss-cards{align-items:stretch}
.ss-card{
  background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);
  padding:22px;display:flex;flex-direction:column;gap:10px;
}
.ss-card h3{font-size:20px}
.ss-card p{font-size:16px;color:var(--ink-soft);margin:0}
.ss-card .ss-link{align-self:flex-start;margin-top:auto}
.band-stage .ss-card{background:#1D2E29;border-color:#2A3B36}
.band-stage .ss-card h3{color:#fff}
.band-stage .ss-card p{color:#B9CCC5}

/* ---------- tables ---------- */
.ss-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
.ss-table{width:100%;border-collapse:collapse;font-size:16px;background:var(--surface)}
.ss-table caption{text-align:left;font-size:15px;color:var(--ink-soft);padding-bottom:10px}
.ss-table th,.ss-table td{border-bottom:1px solid var(--line);padding:12px 14px;text-align:left;vertical-align:top}
.ss-table thead th{background:var(--stone);font-size:15px;font-weight:700;color:var(--stage);border-bottom:2px solid var(--stage)}
.ss-table td strong{font-variant-numeric:tabular-nums}
.ss-table tbody tr:last-child td{border-bottom:0}
.ss-table .num{font-variant-numeric:tabular-nums;white-space:nowrap}

/* ---------- pricing ---------- */
.plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:stretch}
@media (max-width:940px){ .plans{grid-template-columns:minmax(0,1fr)} }
.plan{
  background:var(--surface);border:2px solid var(--line);border-radius:var(--radius-lg);
  padding:26px 24px;display:flex;flex-direction:column;gap:14px;
}
.plan[data-featured="true"]{border-color:var(--accent);background:#F2F8F6}
.plan-name{font-family:var(--font-display);font-size:24px;font-weight:600}
.plan-price{font-family:var(--font-display);font-size:46px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.plan-price small{font-family:var(--font-body);font-size:16px;font-weight:500;color:var(--ink-soft)}
.plan-tag{font-size:15px;color:var(--ink-soft)}
.plan ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:16px}
.plan li{padding-left:24px;position:relative;line-height:1.45}
.plan li::before{content:"\\2713";position:absolute;left:0;color:var(--accent);font-weight:700}
.plan .ss-primary,.plan .ss-secondary{width:100%;margin-top:auto}
.plan-head{display:flex;flex-direction:column;gap:6px}
.badge{
  display:inline-flex;align-self:flex-start;align-items:center;
  background:var(--accent);color:#fff;border-radius:999px;
  padding:3px 12px;font-size:13px;font-weight:700;
}
.toggle{display:inline-flex;gap:6px;background:var(--stone);padding:5px;border-radius:999px;border:1px solid var(--line)}
.toggle button{
  min-height:var(--tap);padding:0 22px;border:0;border-radius:999px;cursor:pointer;
  background:transparent;font-size:16px;font-weight:600;color:var(--stage);
}
.toggle button:hover{background:#E2DBC9}
.toggle button[aria-pressed="true"]{background:var(--stage);color:#fff}
.toggle-row{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:24px}
.toggle-note{font-size:15px;color:var(--ink-soft)}

/* ---------- faq ---------- */
.faq{display:flex;flex-direction:column;gap:0}
.faq-item{border-top:1px solid var(--line);padding:18px 0}
.faq-item:last-child{border-bottom:1px solid var(--line)}
.faq-item h3{font-size:19px;margin:0 0 6px}
.faq-item p{font-size:16px;color:var(--ink-soft);margin:0}

/* ---------- forms (contact) ---------- */
.contact-form{display:flex;flex-direction:column;gap:18px;max-width:620px}
.form-status{font-size:16px;min-height:1.5em}
.form-status[data-state="error"]{color:var(--error);font-weight:600}
.form-status[data-state="ok"]{color:#0B5B55;font-weight:600}
.privacy-note{font-size:15px;color:var(--ink-soft)}

/* ---------- closing ---------- */
.ss-closing{display:flex;flex-direction:column;gap:14px;align-items:flex-start}

/* ---------- motion ---------- */
@keyframes rise-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.rise-in{animation:rise-in .34s cubic-bezier(.2,.7,.3,1) both}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
}
`;
