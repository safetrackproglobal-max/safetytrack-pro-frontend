/**
 * Runs after `react-scripts build` (npm "postbuild").
 * Writes a real HTML file per public page (own title, description, canonical and text), because the SPA shell
 * declares the home page as canonical and search engines / AI crawlers may not run JavaScript.
 * Vercel serves these files before the SPA rewrite; React then takes over the page.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const build = process.env.BUILD_PATH ? path.resolve(process.env.BUILD_PATH) : path.join(here, '../build');
const shell = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const load = async (rel) => {
  const tmp = path.join(os.tmpdir(), `pr-${process.pid}-${path.basename(rel, '.js')}.mjs`);
  fs.writeFileSync(tmp, fs.readFileSync(path.join(here, rel), 'utf8'));
  const m = await import(pathToFileURL(tmp).href);
  fs.unlinkSync(tmp);
  return m;
};
const { SITE_URL, SOLUTIONS, INDUSTRIES, COMPLIANCE_PAGES } = await load('../src/data/marketingPages.js');
const { fitTitle, fitDescription } = await load('../src/components/seoFit.js');
const { FREE_TEST } = await load('../src/data/freePracticeTest.js');
const { TRUST_PAGES, TRUST_META, CONTROLS, STATUS_ROWS, AI_WARNING, REGISTRATION } = await load('../src/data/trustPages.js');
const H = await load('../src/data/homeContent.js');
const CR = await load('../src/data/credits.js');
const FT = await load('../src/data/freeTools.js');
const HD = await load('../src/data/helpDocs.js');
const INDEX = JSON.parse(fs.readFileSync(path.join(here, '../src/data/docLibraryIndex.json'), 'utf8'));
const { PRODUCT_EXTRAS, PRODUCT_STORIES } = await load('../src/data/productExtras.js');
const { productsForDoc } = await load('../src/data/docProductLinks.js');
const PP = await load('../src/data/pagePhotos.js');
const FTX = await load('../src/data/freeToolsExtra.js');
const JT = await import(pathToFileURL(path.join(here, 'jsxText.mjs')).href);
const infoHtml = (k) => { const x = JT.infoSection(path.join(here, '../src/pages/InfoPage.js'), k); return x ? `<p>${esc(x.tagline)}</p>${list(x.bullets.map(esc))}` : ''; };
const fig = (key) => { const ph = PP.PHOTOS[key]; return ph ? `<figure><img src="${ph.src}" alt="${esc(ph.alt)}" width="1200" height="675" loading="lazy"><figcaption>${esc(ph.alt)}. Photo: <a href="${esc(ph.source)}">${esc(ph.credit)}</a></figcaption></figure>` : ''; };
const photosFor = (prefix, slug) => (prefix === '/' ? PP.PRODUCT_PHOTOS[slug] : prefix === '/industries/' ? PP.INDUSTRY_PHOTOS[slug] : PP.COMPLIANCE_PHOTOS[slug]) || [];
// the same merge the React product page does: own steps first, else the extra steps; extra questions added
const withExtras = (p) => { const x = PRODUCT_EXTRAS[p.slug]; if (!x) return p;
  return { ...p, steps: p.steps && p.steps.length ? p.steps : x.steps, faqs: [...(p.faqs || []), ...(x.faqs || []).filter((f) => !(p.faqs || []).some((y) => y.q === f.q))] }; };
const docsFor = (slug) => INDEX.filter((d) => productsForDoc(d).products.includes(slug)).slice(0, 6);
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const once = (s, rx, to) => { if (!rx.test(s)) throw new Error(`prerender: pattern not found ${rx}`); return s.replace(rx, () => to); };

let n = 0;
const ROBOTS = /<meta name="robots" content="[^"]*"\s*\/?>/;
const page = ({ url, title: rawTitle, description: rawDescription, body, crumbs, faqs, index = true, keywords }) => {
  const title = fitTitle(rawTitle);
  const description = fitDescription(rawDescription);
  let h = shell;
  if (!index) h = once(h, ROBOTS, '<meta name="robots" content="noindex, follow"/>');
  h = once(h, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = once(h, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}"/>`);
  if (keywords && keywords.length) h = h.replace(/<meta name="keywords" content="[^"]*"\s*\/?>/, `<meta name="keywords" content="${esc(keywords.join(', '))}"/>`);
  h = once(h, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${SITE_URL}${url}"/>`);
  h = once(h, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}"/>`);
  h = once(h, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}"/>`);
  h = once(h, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${SITE_URL}${url}"/>`);
  // page-specific structured data: the home page's FAQ/breadcrumb must not repeat on every page
  h = h.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => (/"@type":\s*"(FAQPage|BreadcrumbList)"/.test(j) ? '' : m));
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${u}` })) };
  h = once(h, /<\/head>/, `<script type="application/ld+json">${JSON.stringify(bc).replace(/</g, '\\u003c')}</script></head>`);
  if (faqs && faqs.length) {
    const fl = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
    h = once(h, /<\/head>/, `<script type="application/ld+json">${JSON.stringify(fl).replace(/</g, '\\u003c')}</script></head>`);
  }
  const start = h.indexOf('<div class="seo-only">');
  const end = h.lastIndexOf('</body>');
  if (start < 0 || end < start) throw new Error('prerender: seo-only block not found');
  h = `${h.slice(0, start)}<div class="seo-only">${body}</div></div>${h.slice(end)}`;
  const dir = path.join(build, url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), h);
  n += 1;
};
const list = (a) => (a && a.length ? `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
const faq = (f) => (f || []).map((x) => `<h3>${esc(x.q)}</h3><p>${esc(x.a)}</p>`).join('');
const L = '/free-safety-documents';

// industry and standards pages: the same data their React pages show (highlights, tools, key areas, how we support it)
const extra = (p) => {
  const sol = (slugs) => (slugs || []).map((s) => SOLUTIONS.find((x) => x.slug === s)).filter(Boolean);
  const comp = (slugs) => (slugs || []).map((s) => COMPLIANCE_PAGES.find((x) => x.slug === s)).filter(Boolean);
  const ind = (slugs) => (slugs || []).map((s) => INDUSTRIES.find((x) => x.slug === s)).filter(Boolean);
  let h = '';
  if (p.about) h += `<h2>About ${esc(p.code || p.name)}</h2><p>${esc(p.about)}</p>`;
  if (p.keyAreas && p.keyAreas.length) h += `<h2>Key areas</h2>${list(p.keyAreas.map(esc))}`;
  if (p.supports && p.supports.length) h += `<h2>How SafeTrack Pro supports it</h2>${list(p.supports.map((s) => `<strong>${esc(s.title)}</strong> - ${esc(s.text)}`))}`;
  if (p.highlights && p.highlights.length) h += `<h2>Highlights</h2>${list(p.highlights.map(esc))}`;
  if (sol(p.modules).length) h += `<h2>Tools for ${esc(p.name)}</h2>${list(sol(p.modules).map((s) => `<a href="/${s.slug}">${esc(s.name)}</a> - ${esc(s.summary)}`))}`;
  if (comp(p.compliance).length) h += `<h2>Standards</h2>${list(comp(p.compliance).map((c) => `<a href="/compliance/${c.slug}">${esc(c.name || c.code)}</a>`))}`;
  if (ind(p.industries).length) h += `<h2>Industries</h2>${list(ind(p.industries).map((i) => `<a href="/industries/${i.slug}">${esc(i.name)}</a>`))}`;
  return h;
};
const CERT = await load('../src/data/examCertificate.js');
const certText = `<h2>${esc(CERT.CERT_TITLE)}</h2><img src="${CERT.CERT_IMG}" alt="${esc(CERT.CERT_SAMPLE_ALT)}" width="1000" height="1294" loading="lazy"><p>${esc(CERT.CERT_LEAD)}</p><ol>${CERT.CERT_STEPS.map((s) => `<li><strong>${esc(s.title)}</strong> ${esc(s.text)}</li>`).join('')}</ol><p>${esc(CERT.CERT_PLAN)} ${esc(CERT.CERT_LIMIT)}</p><p><a href="/signup">Create free account</a> <a href="/csp-practice-exam/exam-guide">Exam and certificate guide</a></p>`;
const marketing = (p, prefix, group) => page({ faqs: p.faqs, keywords: p.keywords,
  url: `${prefix}${p.slug}`, title: p.title, description: p.description, crumbs: [['Home', '/'], [group, `${prefix}${p.slug}`]],
  body: `<h1>${esc(p.h1 || p.name)}</h1><p>${esc(p.lead || p.description)}</p>${list((p.benefits || []).map((b) => `<strong>${esc(b.title)}</strong> - ${esc(b.text)}`))}${fig(photosFor(prefix, p.slug)[0])}${list((p.capabilities || []).map(esc))}${fig(photosFor(prefix, p.slug)[1])}${p.steps && p.steps.length ? `<h2>How it works</h2><ol>${p.steps.map((st) => `<li><strong>${esc(st.title)}</strong> ${esc(st.text || '')}</li>`).join('')}</ol>` : ''}${p.slug === 'csp-practice-exam' ? certText : ''}${prefix === '/' && PRODUCT_STORIES[p.slug] ? `<h2>Who it is for and how it looks in practice</h2><p><strong>Who it is for:</strong> ${esc(PRODUCT_STORIES[p.slug].who)}</p><p><strong>An example:</strong> ${esc(PRODUCT_STORIES[p.slug].example)}</p>` : ''}${extra(p)}${prefix === '/' && docsFor(p.slug).length ? `<h2>Free templates for this</h2>${list(docsFor(p.slug).map((d) => `<a href="${L}/${d.slug}">${esc(d.title)}</a> (${esc(d.industry)}, ${esc(d.type)})`))}` : ''}${p.note ? `<p>${esc(p.note)}</p>` : ''}${faq(p.faqs)}<p><a href="${L}">Free safety documents</a> <a href="/data-use">How we use your data</a> <a href="/ai-transparency">AI transparency</a> <a href="/">Home</a></p>`,
});
SOLUTIONS.forEach((p) => marketing(withExtras(p), '/', p.name));
// free public safety tools (the calculator runs in the browser; the prerendered text explains it)
page({ url: FT.TOOLS_PATH, title: FT.TOOLS_HUB.title, description: FT.TOOLS_HUB.description, keywords: FT.TOOLS_HUB.keywords,
  crumbs: [['Home', '/'], ['Free safety tools', FT.TOOLS_PATH]],
  body: `<h1>${esc(FT.TOOLS_HUB.h1)}</h1><p>${esc(FT.TOOLS_HUB.lead)}</p><h2>What these tools are for</h2>${FTX.HUB_EXTRA.intro.map((t) => `<p>${esc(t)}</p>`).join('')}<h2>Free tools and the advanced versions</h2>${list(FTX.HUB_EXTRA.freeVsAccount.map(([h, t]) => `<strong>${esc(h)}</strong> - ${esc(t)}`))}<h2>Pick a tool</h2>${list(FT.FREE_TOOLS.map((t) => `<a href="${FT.TOOLS_PATH}/${t.slug}">${esc(t.name)}</a> - ${esc(t.short)}`))}` });
const toolAdv = (a) => {
  if (!a) return '';
  const pr = SOLUTIONS.find((x) => x.slug === a.product);
  return `<h2>${esc(a.title)}</h2><p>Advanced version, needs ${a.company ? 'a company account' : 'an account'}. ${esc(a.lead)}</p>${list(a.features.map(([h, x]) => `<strong>${esc(h)}</strong> - ${esc(x)}`))}<p><a href="${a.company ? '/signup?type=admin' : '/signup'}">${a.company ? 'Register your company' : 'Create an account'}</a>${pr ? ` <a href="/${pr.slug}">${esc(pr.name)}</a>` : ''}</p>`;
};
FT.FREE_TOOLS.forEach((t) => { const x = FTX.TOOL_EXTRA[t.slug] || {}; const fq = [...t.faqs, ...(x.faqs || [])]; page({ url: `${FT.TOOLS_PATH}/${t.slug}`, title: t.title, description: t.description, keywords: t.keywords, faqs: fq,
  crumbs: [['Home', '/'], ['Free safety tools', FT.TOOLS_PATH], [t.name, `${FT.TOOLS_PATH}/${t.slug}`]],
  body: `<h1>${esc(t.h1)}</h1><p>${esc(t.short)}</p>${x.intro ? `<h2>What it is for</h2><p>${esc(x.intro)}</p><h3>When to use it</h3>${list((x.when || []).map(esc))}` : ''}${fig(PP.TOOL_PHOTOS[t.slug])}<h2>How it works</h2><p>${esc(t.how)}</p>${list(t.sources.map(([l, u]) => `<a href="${u}">${esc(l)}</a>`))}${x.read ? `<h2>How to read the result</h2>${list(x.read.map(esc))}` : ''}${x.example ? `<h2>Worked example</h2><p>${esc(x.example)}</p>` : ''}${x.mistakes ? `<h2>Common mistakes</h2>${list(x.mistakes.map(esc))}` : ''}${toolAdv(x.advanced)}${faq(fq)}<h2>More free tools</h2>${list(FT.FREE_TOOLS.filter((x) => x.slug !== t.slug).map((x) => `<a href="${FT.TOOLS_PATH}/${x.slug}">${esc(x.name)}</a>`))}<p><a href="/signup">Create a free account</a> <a href="/">Home</a></p>` }); });
INDUSTRIES.forEach((p) => marketing(p, '/industries/', p.name));
COMPLIANCE_PAGES.forEach((p) => marketing(p, '/compliance/', p.name || p.code));

page({ url: L, title: `${INDEX.length} Free Safety Documents & Templates (PDF) | SafeTrack Pro`, crumbs: [['Home', '/'], ['Free safety documents', L]],
  description: 'Free editable HSE templates: risk assessments, JSAs, permits to work, safety plans and forms for construction, oil and gas, mining and more. Add your logo, download PDF.',
  body: `<h1>${INDEX.length} free safety documents you can edit and download</h1>${list(INDEX.map((d) => `<a href="${L}/${d.slug}">${esc(d.title)}</a> (${esc(d.industry)}, ${esc(d.type)})`))}` });
const inAppHtml = (d) => { const r = productsForDoc(d); const ps = r.products.map((k) => SOLUTIONS.find((x) => x.slug === k)).filter(Boolean);
  const ind = r.industry ? INDUSTRIES.find((x) => x.slug === r.industry) : null;
  return ps.length ? `<h2>Do this in SafeTrack Pro</h2>${list(ps.map((x) => `<a href="/${x.slug}">${esc(x.name)}</a> - ${esc(x.summary)}`))}${ind ? `<p><a href="/industries/${ind.slug}">${esc(ind.name)} safety software</a></p>` : ''}` : ''; };
INDEX.forEach((d) => {
  const doc = JSON.parse(fs.readFileSync(path.join(here, `../public/doc-library/${d.slug}.json`), 'utf8'));
  const more = INDEX.filter((x) => x.slug !== d.slug && x.industry === d.industry).slice(0, 8);
  page({ url: `${L}/${d.slug}`, description: d.description.length < 140 ? `${d.description} Industry: ${d.industry}.` : d.description, crumbs: [['Home', '/'], ['Free safety documents', L], [d.title, `${L}/${d.slug}`]],
    title: `${d.title} Template - Free PDF${d.industry === 'All Industries' ? '' : ` | ${d.industry}`} | SafeTrack Pro`,
    body: `<h1>${esc(d.title)} template</h1><p>${esc(d.description)}</p>${doc.html}${fig(PP.docPhoto(d))}${inAppHtml(d)}<h2>More templates</h2>${list(more.map((x) => `<a href="${L}/${x.slug}">${esc(x.title)}</a>`))}` });
});
page({ url: '/csp-practice-exam/free-test', title: 'Free CSP Practice Test - 10 Questions with Answers | SafeTrack Pro',
  description: 'Take a free 10-question CSP-style safety practice test with instant answers and explanations. No sign-up. Then try the full 100-question practice exam.',
  crumbs: [['Home', '/'], ['CSP practice exam', '/csp-practice-exam'], ['Free test', '/csp-practice-exam/free-test']],
  body: `<h1>Free CSP practice test: 10 questions</h1><p>Practice only. Not the official CSP exam and not affiliated with BCSP.</p>${certText}${FREE_TEST.map((q) => `<h2>${esc(q.q)}</h2>${list(q.o.map(esc))}`).join('')}` });

// ---- Trust and guide pages
const table = (t) => `<table><tr>${t.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${/^\/[a-z0-9/-]*$/.test(c) ? `<a href="${c}">${c}</a>` : esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
const links = (a) => list(a.map(([n2, u]) => `<a href="${u}">${esc(n2)}</a>`));
TRUST_PAGES.forEach((p) => page({ url: p.path, title: p.title, description: p.description, faqs: p.faqs, crumbs: [['Home', '/'], p.parent, [p.nav, p.path]],
  body: `<h1>${esc(p.h1)}</h1><p>${esc(p.lead)}</p>${p.warning ? `<p>${esc(p.warning)}</p>` : ''}${p.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.table ? table(s.table) : ''}${list((s.list || []).map(esc))}${list((s.steps || []).map(esc))}${(s.p || []).map((x) => `<p>${esc(x)}</p>`).join('')}`).join('')}${faq(p.faqs)}${links([...p.links, ['Home', '/']])}` }));
page({ url: '/trust', title: TRUST_META.title, description: TRUST_META.description, crumbs: [['Home', '/'], ['Trust centre', '/trust']],
  body: `<h1>Clear answers about your data, AI and security</h1><p>${esc(AI_WARNING)}</p>${links(TRUST_PAGES.map((p) => [p.nav, p.path]))}<h2>Security measures in the software</h2>${list(CONTROLS.map((c) => `<strong>${esc(c.title)}</strong> - ${esc(c.text)}`))}<h2>Registered business</h2><p>${esc(REGISTRATION)}</p>` });

// ---- Makers of the photos and videos
const src = (name, url, who, lic) => `<a href="${esc(url)}">${esc(name)}</a>, ${esc(who)}${lic ? ` (${esc(lic)})` : ''}`;
page({ url: CR.CREDITS_PATH, title: CR.CREDITS_META.title, description: CR.CREDITS_META.description, crumbs: [['Home', '/'], ['Photo and video credits', CR.CREDITS_PATH]],
  body: `<h1>${esc(CR.CREDITS_META.h1)}</h1><p>${esc(CR.CREDITS_META.lead)}</p><p>${esc(CR.CREDITS_NOTE)}</p>${CR.VIDEO_CREDITS.map((v) => `<h2>${esc(v.use)}</h2><p>${esc(v.text)}</p>${list(v.from.map(([a, b, c, u]) => src(a, u, b, c)))}`).join('')}<h2>Photos</h2>${list([...Object.values(PP.PHOTOS).map((p) => src(p.alt, p.source, p.credit)), ...H.PHOTO_CREDITS.map(([a, u, w]) => src(a, u, w))])}` });

// ---- Help centre (same articles as the in-app help and the help assistant)
page({ url: HD.HELP_PATH, title: HD.HELP_META.title, description: HD.HELP_META.description, crumbs: [['Home', '/'], ['Help centre', HD.HELP_PATH]],
  faqs: HD.HELP_ARTICLES.map((a) => ({ q: a.title, a: `${a.summary} ${a.steps.map((x, i) => `${i + 1}. ${x}`).join(' ')}` })),
  body: `<h1>${esc(HD.HELP_META.h1)}</h1><p>${esc(HD.HELP_META.lead)}</p>${HD.HELP_CATEGORIES.map(([c, name]) => `<h2>${esc(name)}</h2>${HD.HELP_ARTICLES.filter((a) => a.cat === c).map((a) => `<h3 id="${a.id}">${esc(a.title)}</h3><p>${esc(a.summary)}</p>${a.video ? `<p><a href="https://youtu.be/${a.video.id}">Video: ${esc(a.video.title)} (${a.video.time})</a></p>` : ''}<ol>${a.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${(a.notes || []).map((x) => `<p>${esc(x)}</p>`).join('')}${links(a.links || [])}`).join('')}`).join('')}<h2>What's new</h2>${(HD.RELEASE_NOTES || []).map(([d, xs]) => `<h3>${esc(d)}</h3><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}<p><a href="/contact">Contact the SafeTrack Pro team</a> <a href="/">Home</a></p>` });

// ---- Pages whose text lives in React components: own title, description and canonical, short text
const simple = (url, title, description, h1, text, more = [], index = true, extraHtml = '') => page({ url, title, description, index, crumbs: [['Home', '/'], [h1, url]],
  body: `<h1>${esc(h1)}</h1><p>${esc(text)}</p>${extraHtml}${links([...more, ['Home', '/']])}` });
// what the platform covers, from the product pages themselves (used to give short company pages real content)
const PRODUCT_GROUPS = () => `<h2>What SafeTrack Pro covers</h2>${list(SOLUTIONS.slice(0, 24).map((p) => `<a href="/${p.slug}">${esc(p.name)}</a>: ${esc(p.summary)}`))}<h2>Industries</h2>${links(INDUSTRIES.map((i) => [i.name, `/industries/${i.slug}`]))}`;
const solutionLinks = SOLUTIONS.map((p) => [p.name, `/${p.slug}`]);
page({ url: '/products', title: 'All Safety Software Products | SafeTrack Pro', description: 'Every SafeTrack Pro product in one place: HSE, construction, lifting, permits, inspections, contractors, chemicals, environment, ESG and AI tools, with a page for each.',
  crumbs: [['Home', '/'], ['All products', '/products']],
  body: `<h1>Every SafeTrack Pro product</h1>${H.MODULE_GROUPS.map(([g, slugs]) => `<h2>${esc(g)}</h2>${list(slugs.map((sl) => SOLUTIONS.find((x) => x.slug === sl)).filter(Boolean).map((p) => `<a href="/${p.slug}">${esc(p.name)}</a> - ${esc(p.summary)}`))}`).join('')}<p><a href="/free-safety-tools">Free safety tools</a> <a href="/">Home</a></p>` });
const FL = await load('../src/data/featureList.js');
const flist = (xs) => list(xs.map((f) => `<a href="${f.to}">${esc(f.name)}</a>: ${esc(f.text)}`));
page({ url: '/features', title: FL.FEATURES_META.title, description: FL.FEATURES_META.description, crumbs: [['Home', '/'], ['Features', '/features']],
  body: `<h1>${esc(FL.FEATURES_META.h1)}</h1><p>${esc(FL.FEATURES_META.lead)}</p><h2>Core platform features</h2>${FL.CORE_FEATURES.map((f) => `<h3><a href="${f.to}">${esc(f.name)}</a></h3><p>${esc(f.text)}</p><p>${esc(f.details)}</p>${list(f.points.map(esc))}`).join('')}`
    + `<h2>Made for your industry</h2>${FL.INDUSTRY_FEATURES.map((g) => `<h3><a href="/industries/${g.slug}">${esc(g.name)}</a></h3>${flist(g.items)}`).join('')}<h2>More tools</h2>${flist(FL.MORE_FEATURES)}`
    + `<h2>Works with the systems you have</h2>${list(FL.INTEGRATIONS.map((x) => `<strong>${esc(x.name)}</strong>: ${esc(x.text)}. ${esc(x.how)}`))}<p>${esc(FL.INTEGRATIONS_NOTE)}</p>${links([['All products', '/products'], ['Pricing', '/pricing'], ['Request a demo', '/demo'], ['Home', '/']])}` });
// pricing: plan facts come from the maintained help articles (plan cards live in PricingPage.js and depend on the user)
{ const arts = ['plans-prices', 'promo-code'].map((id) => HD.HELP_ARTICLES.find((a) => a.id === id)).filter(Boolean);
  page({ url: '/pricing', title: 'Pricing and Plans | SafeTrack Pro Global', description: 'SafeTrack Pro plans and prices by country, from the free plan to Pro and Enterprise. See what each plan adds: users, AI limits, certificates and support.',
    crumbs: [['Home', '/'], ['Pricing', '/pricing']], faqs: arts.map((a) => ({ q: a.title, a: `${a.summary} ${a.steps.join(' ')}` })),
    body: `<h1>Pricing</h1><p>Start free. Paid plans add users, AI limits and certificates. Prices depend on your country.</p>${arts.map((a) => `<h2>${esc(a.title)}</h2><p>${esc(a.summary)}</p><ol>${a.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${(a.notes || []).map((x) => `<p>${esc(x)}</p>`).join('')}`).join('')}${links([['Contact', '/contact'], ['Create a free account', '/signup'], ['Help centre', HD.HELP_PATH], ['Home', '/']])}` }); }
simple('/contact', 'Contact SafeTrack Pro Global | Doha, Qatar', 'Contact SafeTrack Pro Global in Doha, Qatar: email info@safetrackproglobal.com or call +974 3325 1705 for sales, demos, support and partnership questions.', 'Contact', 'Email info@safetrackproglobal.com or call +974 3325 1705. Doha, Qatar.', [['Request a demo', '/demo'], ['Company facts', '/facts'], ['Help centre', '/help-center'], ['Pricing', '/pricing'], ['Enterprise', '/enterprise-ehs-software']], true, `<h2>What to contact us about</h2>${list(['Sales and pricing for your company, including Enterprise plans', 'A walkthrough of the tools for your industry', 'Help with your account, sign-in or a module', 'Partnerships and reselling', 'Privacy and data requests'].map(esc))}<p>For step-by-step answers, the help centre covers every module.</p>`);
simple('/about', 'About SafeTrack Pro Global', 'Who we are: web-based HSE software from Doha, Qatar, for construction, oil and gas, mining, manufacturing, healthcare and more, built with safety professionals.', 'About SafeTrack Pro Global', 'SafeTrack Pro Global is web-based HSE software based in Doha, Qatar. It brings incidents, permits, inspections, risk assessments, documents, contractors, training, environment and ESG into one system, with tools built for each high-risk industry.', [['Company facts', '/facts'], ['Trust centre', '/trust'], ['All products', '/products']], true, PRODUCT_GROUPS());
simple('/terms', 'Terms and Conditions | SafeTrack Pro Global', 'Terms for using SafeTrack Pro Global, including accounts and plans, AI limits and the checks users must make, user responsibilities, data use and governing law.', 'Terms and conditions', 'AI results must be checked by a competent person before use. SafeTrack Pro assists safety professionals and does not replace them.', [['Privacy policy', '/privacy'], ['How we use your data', '/data-use']], true, JT.jsxToHtml(path.join(here, '../src/components/TermsPolicy.js'), '<div className="terms-content">'));
simple('/demo', 'Request a Demo | SafeTrack Pro Global', 'Book a walkthrough of SafeTrack Pro HSE software for your industry: incidents, permits, inspections, environment and ESG, shown on examples close to your own sites.', 'Request a demo', 'Tell us about your sites and we will show you the parts that matter.', [['Pricing', '/pricing'], ['Contact', '/contact'], ['All products', '/products']], true, PRODUCT_GROUPS());
simple('/voice', 'Report a Workplace Safety Concern | Workplace Voice', 'Find your company and report a hazard or concern by voice, photo, video or text. Anonymous, protected or named. No account needed.', 'Workplace Voice: report a concern', 'Find your company, choose your language and report. You choose anonymous, protected or named. In danger now? Call your local emergency number first.', [['How it works and who sees what', '/anonymous-safety-reporting/how-it-works'], ['Track a report', '/voice/track'], ['For companies', '/anonymous-safety-reporting']]);
simple('/signup', 'Create a Free Account | SafeTrack Pro Global', 'Create a free SafeTrack Pro account and start on the free plan: try the HSE tools with your team, then add users and features when your company needs them.', 'Create a free account', 'Start on the free plan.', [['Privacy policy', '/privacy'], ['Terms', '/terms']]);
const IC = await load('../src/data/infoContent.js');
const linkGroups = (gs) => gs.map(([g, intro, items]) => `<h2>${esc(g)}</h2><p>${esc(intro)}</p>${list(items.map(([n2, u, t]) => `<a href="${u}">${esc(n2)}</a>: ${esc(t)}`))}`).join('');
const moreInfo = [['Help centre', '/help-center'], ['All products', '/products']];
simple('/info/documentation', 'Documentation | SafeTrack Pro Global', 'Step-by-step help for SafeTrack Pro: first steps for new teams, how to set up each tool, laws and standards, and the reference for IT and administrators.', 'Documentation', 'Step-by-step help for every part of SafeTrack Pro. Start with the first steps, or go straight to the tool you need.', moreInfo, true, infoHtml('documentation') + linkGroups(IC.DOC_LINKS));
simple('/info/guides', 'Safety Guides by Industry | SafeTrack Pro Global', 'Practical safety guides for construction, oil and gas, manufacturing, healthcare and mining: scaffolds, HAZOP, permits, lockout, ground control and more.', 'Guides and tutorials', 'Guides by industry, from scaffold inspections to HAZOP studies.', moreInfo, true, infoHtml('guides') + linkGroups(IC.GUIDE_LINKS));
simple('/info/blog', 'Safety Articles and Insights | SafeTrack Pro Global', 'Short articles for safety teams: injury reporting deadlines by region, confined space rescues, what AI can do in HSE and how to get ready for an ISO 45001 audit.', 'Insights and blog', 'Short articles on rules in different regions, AI in HSE and lessons from the field. General information, not legal advice.', moreInfo, true,
  IC.ARTICLES.map((a) => `<article id="${a.id}"><h2>${esc(a.title)}</h2><p>${esc(a.topic)}, ${a.date}</p>${a.text.map((t) => `<p>${esc(t)}</p>`).join('')}<p>Sources: ${a.sources.map(([n2, u]) => `<a href="${u}">${esc(n2)}</a>`).join(', ')}</p>${links(a.more)}</article>`).join(''));
simple('/info/api-docs', 'API Documentation | SafeTrack Pro Global', 'Connect your systems to SafeTrack Pro: REST addresses, API keys, signed webhooks, an OpenAPI file, a box to try it and sample code for Python, Node.js and cURL.', 'API documentation', 'Connect SafeTrack Pro to your own systems with REST addresses and webhooks.', [['API keys help', '/help-center'], ['Trust centre', '/trust']], true,
  `${list(IC.API_FACTS.map(([k, v]) => `<strong>${esc(k)}</strong>: ${esc(v)}`))}<h2>Addresses you can read</h2>${list(IC.API_ROUTES.map(([m, p, t]) => `${m} ${esc(p)}: ${esc(t)}`))}<h2>Webhooks</h2>${list(IC.API_WEBHOOKS.map(esc))}<h2>Dashboards and spreadsheets</h2><p>${esc(IC.API_FEED)}</p>`);
simple('/info/support', 'Support | SafeTrack Pro Global', 'Get help with SafeTrack Pro by email, phone, WhatsApp or the contact form, and find step-by-step answers for every module in the SafeTrack Pro help centre.', 'Support', 'Reach our team by email, phone, WhatsApp or the contact form.', [['Contact', '/contact'], ['Trust centre', '/trust'], ['Help centre', '/help-center']], true, `<h2>Ways to get help</h2>${list(['The help centre: step-by-step guides for every module', 'The help assistant inside the app, which answers from the help centre', 'Email info@safetrackproglobal.com or call +974 3325 1705', 'The contact form on the contact page'].map(esc))}${infoHtml('support')}`);
simple('/info/partners', 'Partners | SafeTrack Pro Global', 'Reseller, technology and consulting partners for SafeTrack Pro HSE software: work with us to bring safety, environment and ESG tools to your own clients.', 'Partners', 'We welcome reseller, technology and consulting partners.', [['Contact', '/contact']], true, `${infoHtml('partners')}${PRODUCT_GROUPS()}`);
simple('/info/careers', 'Careers | SafeTrack Pro Global', 'Work in HSE technology with SafeTrack Pro Global in Doha, Qatar. Send us your CV and we will contact you when a role that matches your skills opens.', 'Careers', 'Send us your CV and we will contact you when a suitable role opens.', [['Contact', '/contact']], true, `${infoHtml('careers')}${PRODUCT_GROUPS()}`);
simple('/login', 'Log in | SafeTrack Pro Global', 'Log in to SafeTrack Pro Global to manage incidents, permits, inspections, documents and environmental monitoring for your company and sites.', 'Log in', 'Log in to your account.', [['Create a free account', '/signup']], false);

// ---- pages for paid ads: short, not for search engines (noindex, not in the sitemap)
const AD = await load('../src/data/adPages.js');
AD.AD_PAGES.forEach((p) => page({ url: AD.adPath(p.slug), title: p.title, description: p.description, index: false, crumbs: [['Home', '/'], [p.name, AD.adPath(p.slug)]],
  body: `<h1>${esc(p.h1)}</h1><p>${esc(p.lead)}</p>${list(p.facts.map(esc))}${list(p.tiles.map((t) => `<strong>${esc(t.title)}</strong> - ${esc(t.text)}`))}${fig(p.photo)}<h2>How it works</h2>${list(p.steps.map((x) => `<strong>${esc(x.title)}</strong> ${esc(x.text)}`))}<h2>Also included</h2>${list(p.points.map(esc))}<h2>Questions people ask first</h2>${faq(p.faqs)}<p><a href="/${p.product}">See everything it does</a> <a href="/pricing">Pricing</a> <a href="/signup">Create an account</a> <a href="/privacy">Privacy</a> <a href="/contact">Contact</a></p>` }));

// ---- app.html: shell for every other address (private pages, company reporting pages, unknown pages).
// It must not be indexed and must not call itself the home page. vercel.json rewrites to it.
let app = once(shell, /<link rel="canonical" href="[^"]*"\s*\/?>/, '');
app = once(app, ROBOTS, '<meta name="robots" content="noindex, follow"/>');
app = once(app, /<meta property="og:url" content="[^"]*"\s*\/?>/, '');
app = app.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => (/"@type":\s*"(FAQPage|BreadcrumbList)"/.test(j) ? '' : m));
fs.writeFileSync(path.join(build, 'app.html'), app);

// ---- home page
let home = once(shell, /<title>[^<]*<\/title>/, `<title>${esc(H.HOME_TITLE)}</title>`);
home = once(home, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(H.HOME_DESCRIPTION)}"/>`);
home = home.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => (/"@type":\s*"(FAQPage|BreadcrumbList)"/.test(j) ? '' : m));
const hf = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: H.HOME_FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
home = once(home, /<\/head>/, `<script type="application/ld+json">${JSON.stringify(hf).replace(/</g, '\\u003c')}</script></head>`);
const hs = home.indexOf('<div class="seo-only">');
const he = home.lastIndexOf('</body>');
const homeBody = `<h1>${esc(H.HOME_H1)}</h1><p>${esc(H.HOME_ALERT)}</p><p>${esc(H.HOME_LEAD)}</p>${links(H.DOORS.map((d) => [d.title, d.to]))}<h2>Know what happens to your data</h2><p>${esc(AI_WARNING)}</p>${list(H.TRUST_POINTS.map((t) => `<strong>${esc(t.title)}</strong> - ${esc(t.text)} <a href="${t.to}">${esc(t.cta)}</a>`))}<p><a href="/products">All products</a></p><h2>Tools</h2>${list(H.SPOTLIGHTS.map((t) => `<a href="${t.to}">${esc(t.title)}</a> - ${esc(t.text)} <a href="${t.guide}">${esc(t.guideLabel)}</a>`))}${list(SOLUTIONS.map((p) => `<a href="/${p.slug}">${esc(p.name)}</a> - ${esc(p.summary)}`))}<h2>Your team is warned before the danger reaches the site</h2><p>${esc(H.WARNINGS_NOTE)}</p>${list(H.WARNINGS.map((w) => `${esc(w.name)} (example): ${esc(w.head)}. ${esc(w.rows.map((r) => r.join(': ')).join('. '))}`))}<h2>Check today’s work weather at your site</h2><p>${esc(H.TOWN_NOTE)}</p>${H.STORIES.map((s) => `<h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${list(s.points.map(esc))}<p><a href="${s.to}">${esc(s.cta)}</a></p>`).join('')}<h2>See what you get before you sign up</h2>${list(H.SAMPLES.map((d) => `<a href="${d.file}">Example ${esc(d.title)} (PDF)</a> - ${esc(d.text)}`))}<h2>Start with the tools for your job</h2>${H.ROLES.map((r) => `<h3>${esc(r.title)}</h3><p>${esc(r.text)}</p>${links(r.links)}`).join('')}<h2>Works with the systems you already have</h2><p>${esc(H.CONNECTIONS.join(', '))}</p><h2>Tools for high-risk work</h2>${list((H.INDUSTRY_TOOLS || []).map((t) => `<a href="/industries/${t.slug}">${esc(t.name)}</a> - ${esc(t.points.join('; '))}`))}<h2>Free safety tools</h2>${list(FT.FREE_TOOLS.map((t) => `<a href="${FT.TOOLS_PATH}/${t.slug}">${esc(t.name)}</a> - ${esc(t.short)}`))}<h2>Industries</h2>${links(INDUSTRIES.map((i) => [i.name, `/industries/${i.slug}`]))}<h2>Standards</h2>${links(COMPLIANCE_PAGES.map((c) => [c.code, `/compliance/${c.slug}`]))}<h2>Questions</h2>${faq(H.HOME_FAQS)}<h2>All pages</h2>${links([...TRUST_PAGES.map((p) => [p.nav, p.path]), ['Trust centre', '/trust'], ...H.OTHER_PAGES.flatMap(([, l]) => l)])}<p>SafeTrack Pro Global is not related to SafeStart SafeTrack, MaxAccel SafeTrack or Brady SafeTrak.</p>`;
fs.writeFileSync(path.join(build, 'index.html'), `${home.slice(0, hs)}<div class="seo-only">${homeBody}</div></div>${home.slice(he)}`);
console.log(`prerendered ${n} pages`);

// ---- service worker: a new version name per build, so installed apps fetch the new files
{
  const swPath = path.join(build, 'sw.js');
  if (fs.existsSync(swPath)) {
    const am = JSON.parse(fs.readFileSync(path.join(build, 'asset-manifest.json'), 'utf8'));
    const tag = String(am.files && am.files['main.js'] || Date.now()).replace(/[^\w]/g, '').slice(-24);
    fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace("const VERSION = 'st-shell-v1';", `const VERSION = 'st-shell-${tag}';`));
  }
}
