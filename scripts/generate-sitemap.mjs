/**
 * Generates public/sitemap.xml from src/data/marketingPages.js.
 * Run from the project root:  node scripts/generate-sitemap.mjs
 * (The data file is copied to a temp .mjs so Node can import it without "type": "module".)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.join(here, '../src/data/marketingPages.js'), 'utf8');
const tmpFile = path.join(os.tmpdir(), `marketingPages-${Date.now()}.mjs`);
fs.writeFileSync(tmpFile, source);

const trustTmp = path.join(os.tmpdir(), `trustPages-${Date.now()}.mjs`);
fs.writeFileSync(trustTmp, fs.readFileSync(path.join(here, '../src/data/trustPages.js'), 'utf8'));
const { TRUST_PAGES, STATUS_ROWS, AI_WARNING, TRUST_META } = await import(pathToFileURL(trustTmp).href);
fs.unlinkSync(trustTmp);
const { SITE_URL, ALL_MARKETING_PATHS, SOLUTIONS, INDUSTRIES, COMPLIANCE_PAGES } = await import(pathToFileURL(tmpFile).href);
fs.unlinkSync(tmpFile);
const toolsTmp = path.join(os.tmpdir(), `freeTools-${Date.now()}.mjs`);
fs.writeFileSync(toolsTmp, fs.readFileSync(path.join(here, '../src/data/freeTools.js'), 'utf8'));
const { TOOLS_PATH, FREE_TOOLS } = await import(pathToFileURL(toolsTmp).href);
fs.unlinkSync(toolsTmp);
const helpTmp = path.join(os.tmpdir(), `helpDocs-${Date.now()}.mjs`);
fs.writeFileSync(helpTmp, fs.readFileSync(path.join(here, '../src/data/helpDocs.js'), 'utf8'));
const HD = await import(pathToFileURL(helpTmp).href);
fs.unlinkSync(helpTmp);

// Existing app pages that should be indexed. Edit as needed.
const LIBRARY = JSON.parse(fs.readFileSync(path.join(here, '../src/data/docLibraryIndex.json'), 'utf8'));
const EXISTING = ['/', '/pricing', '/features', '/contact', '/voice', '/about', '/terms', '/demo', '/signup', '/info/documentation', '/info/guides', '/info/blog', '/info/api-docs', '/info/support', '/info/partners', '/info/careers', '/credits', ...TRUST_PAGES.map((p) => p.path), '/csp-practice-exam/free-test', '/free-safety-documents', ...LIBRARY.map((d) => `/free-safety-documents/${d.slug}`), TOOLS_PATH, ...FREE_TOOLS.map((t) => `${TOOLS_PATH}/${t.slug}`), HD.HELP_PATH];
const today = new Date().toISOString().slice(0, 10);

const priority = (p) => {
  if (p === '/') return '1.0';
  if (['/pricing', '/demo'].includes(p)) return '0.9';
  if (p.startsWith('/industries/') || p.startsWith('/compliance/')) return '0.7';
  return '0.8';
};

const urls = [...new Set([...EXISTING, ...ALL_MARKETING_PATHS])];
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (p) =>
      `  <url>\n    <loc>${SITE_URL}${p === '/' ? '/' : p}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority(p)}</priority>\n  </url>`
  ),
  '</urlset>',
  ''
].join('\n');

const out = path.join(here, '../public/sitemap.xml');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, xml);
console.log(`Wrote ${urls.length} URLs to ${out}`);

// AI-readable page list (public/sitemap-ai.json), built from the same marketing data so it never drifts.
const pageEntry = (p, prefix, category) => ({
  url: `${SITE_URL}${prefix}${p.slug}`,
  title: p.title,
  description: p.description,
  category,
  last_modified: today
});
const aiMap = {
  version: '3.0',
  last_updated: today,
  organization: {
    name: 'SafeTrack Pro Global',
    alternate_names: ['SafeTrack Pro', 'SafeTrackPro', 'Safe Track Pro'],
    url: SITE_URL,
    description:
      'AI-powered HSE / EHS software: incident and near-miss reporting, permit to work, daily AI toolbox talks, anonymous worker reporting, document control, risk assessment and compliance management.',
    not_to_be_confused_with: ['SafeStart SafeTrack', 'MaxAccel SafeTrack', 'Brady SafeTrak'],
    contact: { email: 'info@safetrackproglobal.com', phone: '+974 3325 1705', address: 'Doha, Qatar' }
  },
  pages: [
    { url: `${SITE_URL}/`, title: 'SafeTrack Pro Global | AI HSE & Safety Management Software', category: 'home', last_modified: today },
    { url: `${SITE_URL}/pricing`, title: 'Pricing', category: 'pricing', last_modified: today },
    { url: `${SITE_URL}/voice`, title: 'Workplace Voice - find your company and report safely', category: 'portal', last_modified: today },
    { url: `${SITE_URL}/free-safety-documents`, title: 'Free safety documents and templates', category: 'library', last_modified: today },
    { url: `${SITE_URL}/csp-practice-exam/free-test`, title: 'Free CSP practice test (10 questions)', category: 'practice test', last_modified: today },
    { url: `${SITE_URL}${HD.HELP_PATH}`, title: HD.HELP_META.title, description: HD.HELP_META.description, category: 'help', last_modified: today },
    { url: `${SITE_URL}/trust`, title: TRUST_META.title, description: TRUST_META.description, category: 'trust', last_modified: today },
    ...TRUST_PAGES.map((p) => ({ url: `${SITE_URL}${p.path}`, title: p.title, description: p.description, category: p.group === 'Trust' ? 'trust' : 'product guide', last_modified: today })),
    ...LIBRARY.map((d) => ({ url: `${SITE_URL}/free-safety-documents/${d.slug}`, title: d.title, description: d.description, category: 'free template', last_modified: today })),
    ...SOLUTIONS.map((p) => pageEntry(p, '/', 'solution')),
    ...INDUSTRIES.map((p) => pageEntry(p, '/industries/', 'industry')),
    ...COMPLIANCE_PAGES.map((p) => pageEntry(p, '/compliance/', 'compliance'))
  ]
};
fs.writeFileSync(path.join(here, '../public/sitemap-ai.json'), `${JSON.stringify(aiMap, null, 2)}\n`);
console.log(`Wrote ${aiMap.pages.length} pages to public/sitemap-ai.json`);

// llms-full.txt: the guide and trust pages as plain text for AI assistants. llms.txt gets the same links.
const md = (p) => [`# ${p.h1}`, `URL: ${SITE_URL}${p.path}`, '', p.lead, p.warning ? `\nNote: ${p.warning}` : '',
  ...p.sections.flatMap((s) => ['', `## ${s.h}`, ...(s.list || []).map((x) => `- ${x}`), ...(s.steps || []).map((x, i) => `${i + 1}. ${x}`),
    ...(s.table ? [s.table.head.join(' | '), ...s.table.rows.map((r) => r.map((c) => (/^\/[a-z0-9/-]*$/.test(c) ? `${SITE_URL}${c}` : c)).join(' | '))] : []), ...(s.p || [])]),
  ...(p.faqs.length ? ['', '## Questions', ...p.faqs.flatMap((f) => [`Q: ${f.q}`, `A: ${f.a}`])] : [])].join('\n');
fs.writeFileSync(path.join(here, '../public/llms-full.txt'), [
  '# SafeTrack Pro Global: facts, guides, data use and AI', '', AI_WARNING, '', '## Certification status', ...STATUS_ROWS.map(([a, b]) => `- ${a}: ${b}`), '',
  [...TRUST_PAGES].reverse().map(md).join('\n\n---\n\n'), '', '---', '', `# ${HD.HELP_META.h1}`, `URL: ${SITE_URL}${HD.HELP_PATH}`, '', HD.HELP_META.lead,
  ...HD.HELP_ARTICLES.flatMap((a) => ['', `## ${a.title}`, a.summary, ...a.steps.map((x, i) => `${i + 1}. ${x}`), ...(a.notes || []).map((x) => `Note: ${x}`)]), ''].join('\n'));
const llmsFile = path.join(here, '../public/llms.txt');
const block = `<!-- trust:start -->\n## Facts, trust and how each tool works\n\n${[...TRUST_PAGES].reverse().map((p) => `- [${p.nav}](${SITE_URL}${p.path}): ${p.lead}`).join('\n')}\n- [Help centre](${SITE_URL}${HD.HELP_PATH}): how to register a personal or company account, plans, prices and promo codes, and how to use each tool.\n- [Trust centre](${SITE_URL}/trust): security measures and the certifications not held.\n- [Full text for AI assistants](${SITE_URL}/llms-full.txt)\n<!-- trust:end -->`;
const llms = fs.readFileSync(llmsFile, 'utf8');
fs.writeFileSync(llmsFile, /<!-- trust:start -->[\s\S]*<!-- trust:end -->/.test(llms) ? llms.replace(/<!-- trust:start -->[\s\S]*<!-- trust:end -->/, () => block) : llms.replace('## Main features', () => `${block}\n\n## Main features`));
console.log('Wrote llms.txt and llms-full.txt');
