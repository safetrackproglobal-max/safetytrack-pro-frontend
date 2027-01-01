import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import Fold from '../components/Fold';
import Seo from '../components/SEO';
import YouTubeLite from '../components/YouTubeLite';
import { SITE_URL, SOLUTIONS, SOLUTIONS_BY_SLUG, INDUSTRIES, COMPLIANCE_PAGES } from '../data/marketingPages';
import { TRUST_PAGES, AI_WARNING } from '../data/trustPages';
import { HOME_TITLE, HOME_DESCRIPTION, HOME_H1, HOME_LEAD, DOORS, SPOTLIGHTS, MODULE_GROUPS, TRUST_POINTS, STEPS, HOME_FAQS, OTHER_PAGES, INDUSTRY_TOOLS, HERO_CHIPS, PHOTO_CREDITS } from '../data/homeContent';
import './HomePage.css'; // shared classes (.container, design tokens) used by the footer and other public pages
import './home.css';

const API_BASE = (process.env.REACT_APP_API_BASE_URL || 'https://safetrackproglobal-backend-production.up.railway.app').replace(/\/+$/, '');
const SYMBOL = { USD: '$', GHS: 'GH₵', QAR: 'QR ', INR: '₹', EUR: '€' };
const PLANS = [
  { key: 'free', name: 'Starter', text: 'For small teams starting out', to: '/signup', cta: 'Start free', price: 'Free' },
  { key: 'pro', name: 'Professional', text: 'For growing organisations', to: '/pricing', cta: 'See what is included', price: 'See plans' },
  { key: 'enterprise', name: 'Enterprise', text: 'For multi-site operations', to: '/contact', cta: 'Talk to us', price: 'Custom' }
];
const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: HOME_FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
};
const directory = [
  ['Products', [['All products', '/products'], ...SOLUTIONS.map((s) => [s.name, `/${s.slug}`])]],
  ['Industries', INDUSTRIES.map((i) => [i.name, `/industries/${i.slug}`])],
  ['Standards', COMPLIANCE_PAGES.map((c) => [c.code, `/compliance/${c.slug}`])],
  ['How it works', TRUST_PAGES.filter((p) => p.group !== 'Trust').map((p) => [p.nav, p.path])],
  ['Trust', [['Trust centre', '/trust'], ...TRUST_PAGES.filter((p) => p.group === 'Trust').map((p) => [p.nav, p.path])]],
  ...OTHER_PAGES
];

function Plans() {
  const [prices, setPrices] = useState({});
  useEffect(() => {
    const c = new AbortController();
    fetch(`${API_BASE}/api/plans/pricing?country=default`, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const out = {};
        PLANS.forEach(({ key }) => {
          const v = d[key] && d[key]['1_month'];
          if (v === undefined || v === null) return;
          if (v === 'Custom') out[key] = 'Custom';
          else out[key] = Number(v) === 0 ? 'Free' : `${SYMBOL[d[key].currency] || '$'}${v} / month`;
        });
        setPrices(out);
      })
      .catch(() => { /* the fixed labels stay */ });
    return () => c.abort();
  }, []);
  return (
    <div className="hm-grid hm-3">
      {PLANS.map((p) => (
        <div className="hm-card hm-plan" key={p.key}>
          <h3>{p.name}</h3>
          <div className="hm-price">{prices[p.key] || p.price}</div>
          <p>{p.text}</p>
          <Link className="hm-btn ghost" to={p.to}>{p.cta}</Link>
        </div>
      ))}
    </div>
  );
}

// Hero background: SafeTrack AI checking open-licence site footage (boxes only on problems). Still picture for people who
// ask for less motion or save data; the video never blocks the page (muted, no controls needed, poster first).
const DEMO_CREDITS = [
  ['Subhashish Panigrahi', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Man_welding_a_metal_structure_in_a_newly_constructed_house_in_Bengaluru,_India.webm'],
  ['Acabashi', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Building_construction_crane_Moira_Close_Broadwater_Farm_Haringey_2025_92.webm'],
  ['Роман Рябенко', 'CC0', 'https://commons.wikimedia.org/wiki/File:Welding_a_water_supply_pipe.webm'],
];

// Background video: still picture for people who ask for less motion or save data. lazy = load only when the section
// comes near the screen (the warehouse band sits mid-page).
function BgVideo({ name, lazy = false }) {
  const [play, setPlay] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const save = navigator.connection && navigator.connection.saveData;
    if (reduce || save) return undefined;
    if (!lazy || !('IntersectionObserver' in window)) { setPlay(true); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setPlay(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [lazy]);
  const poster = `/img/${name}-poster.jpg`;
  return (
    <div className="hm-bgvideo" aria-hidden="true" ref={ref}>
      {play ? (
        <video autoPlay muted loop playsInline preload="metadata" poster={poster}>
          <source src={`/video/${name}.webm`} type="video/webm" />
          <source src={`/video/${name}.mp4`} type="video/mp4" />
        </video>
      ) : <img src={poster} alt="" loading={lazy ? 'lazy' : undefined} />}
    </div>
  );
}

// Small line icons for the "Start here" doors (stroke = currentColor)
const ICON = {
  '/voice': 'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v4',
  '/signup': 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4zM8.5 12l2.5 2.5 4.5-5',
  '/free-safety-documents': 'M6 2h8l4 4v16H6zM14 2v4h4M9 12h6M9 16h6',
  '/csp-practice-exam/free-test': 'M4 4h16v12H4zM8 20h8M12 16v4M8 9l2 2 4-4',
};
const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

// Environment band: still photo background, the location check in a few lines
function EnvBand() {
  return (
    <section className="hm-band hm-photo-band" aria-labelledby="hm-env-h">
      <div className="hm-bgvideo" aria-hidden="true"><img src="/img/home/environment.webp" alt="" loading="lazy" /></div>
      <div className="hm-wrap hm-band-inner">
        <div className="hm-eyebrow light">New · Environmental</div>
        <h2 id="hm-env-h">Water and air quality wherever you stand</h2>
        <p>Press "Use my location" on site. Satellites, nearby ground stations and the air forecast show what stands out, where to take a sample and what it means for outdoor work, and each check shows its ESG impact.</p>
        <ul className="hm-ticks">
          <li>Air now, with advice for outdoor workers</li>
          <li>Algae and sediment maps, with the points to sample</li>
          <li>Field tests, watched points and alerts</li>
          <li>ESRS and GRI topics each check supports</li>
        </ul>
        <div className="hm-actions">
          <Link className="hm-btn" to="/air-water-quality-monitoring-software">See the location check</Link>
          <Link className="hm-textlink" to="/satellite-environmental-monitoring">Satellite site monitoring</Link>
        </div>
      </div>
    </section>
  );
}

function WarehouseBand() {
  return (
    <section className="hm-band" aria-labelledby="hm-band-h">
      <BgVideo name="warehouse-check-demo" lazy />
      <div className="hm-wrap hm-band-inner">
        <div className="hm-livetag" aria-hidden="true"><span className="dot ok" />Warehouse camera · demo footage</div>
        <h2 id="hm-band-h">No problem, no box</h2>
        <p>SafeTrack AI watching a working warehouse floor. Every worker it can see clearly is wearing high-visibility clothing, so nothing is marked and nobody is alerted. A box appears only when something is wrong: a missing vest, a blocked exit, a spill, a forklift too close to people.</p>
        <div className="hm-actions">
          <Link className="hm-btn" to="/site-check-software">See how the site check works</Link>
          <a className="hm-textlink" href="https://youtu.be/Os6AXVK-ll0" target="_blank" rel="noopener noreferrer">Watch it find problems on a building site</a>
        </div>
        <p className="hm-credit">Footage: <a href="https://commons.wikimedia.org/wiki/File:Amazon_warehouse_BHX4_loading_docks_1.webm" target="_blank" rel="noopener noreferrer">Amazon warehouse BHX4 loading docks</a> by domdomegg, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, via Wikimedia Commons; status panel added by SafeTrack. Workers too small in the picture to judge are not counted.</p>
      </div>
    </section>
  );
}

// Video tutorials on YouTube (click-to-play, see components/YouTubeLite).
const TOUR = [
  { id: '2_Ttf7_f4uI', lang: 'en', label: 'English', time: '2:58' },
  { id: '1Z2-Xcj8spk', lang: 'fr', label: 'Français', time: '3:11' },
  { id: '2x9FcgHHfqE', lang: 'ar', label: 'العربية', time: '4:28' },
];
const TUTORIALS = [
  { id: 'I5GcL7fvnu8', title: 'Create your free account', text: 'Sign up, verify your email and open your safety dashboard.', time: '1:48' },
  { id: 'MGGJT73M5tk', title: 'Set up your company', text: 'Register your company, then add a first incident, Ready Check, inspection, risk assessment, document, toolbox talk and contractor.', time: '3:31' },
  { id: 'UPaHF7f334w', title: 'Plan a crane lift', text: 'Quick start, automatic checks, drawings and 3D, permits, approval and the lift day screen on a phone.', time: '3:01' },
  { id: 'Os6AXVK-ll0', title: 'SafeTrack AI live check', text: 'AI on real site video: boxes only on safety problems, nothing marked when the crew is protected.', time: '0:42' },
];

function Videos() {
  const [lang, setLang] = useState('en');
  const tour = TOUR.find((t) => t.lang === lang) || TOUR[0];
  return (
    <section className="hm-sec" id="videos">
      <div className="hm-wrap">
        <div className="hm-eyebrow">Videos</div>
        <h2 className="hm-h2">Watch how it works</h2>
        <p className="hm-intro">Short videos recorded in the real app. Start with the tour, then follow the step-by-step tutorials.</p>
        <div className="hm-vid-grid">
          <div className="hm-vid-main">
            <YouTubeLite id={tour.id} title={`SafeTrackPro Global product tour (${tour.label})`} lang={tour.lang} />
            <div className="hm-vid-bar">
              <strong>Product tour · {tour.time}</strong>
              <div className="hm-vid-langs" role="group" aria-label="Tour language">
                {TOUR.map((t) => (
                  <button type="button" key={t.lang} lang={t.lang} aria-pressed={t.lang === lang} onClick={() => setLang(t.lang)}>{t.label}</button>
                ))}
              </div>
            </div>
          </div>
          <ol className="hm-vid-list">
            {TUTORIALS.map((v) => (
              <li key={v.id}>
                <YouTubeLite id={v.id} title={`Tutorial: ${v.title}`} />
                <div>
                  <h3>{v.title} <span>{v.time}</span></h3>
                  <p>{v.text}</p>
                  <a href={`https://youtu.be/${v.id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { isRTL } = useLanguage();
  return (
    <div className="hm" dir={isRTL ? 'rtl' : 'ltr'}>
      <Seo title={HOME_TITLE} description={HOME_DESCRIPTION} canonical={`${SITE_URL}/`} image={`${SITE_URL}/android-chrome-512x512.png`} jsonLd={JSON_LD} />

      <section className="hm-hero">
        <BgVideo name="site-check-demo" />
        <div className="hm-wrap hm-hero-grid">
          <div>
            <h1>{HOME_H1}</h1>
            <p className="hm-lead">{HOME_LEAD}</p>
            <div className="hm-actions">
              <Link className="hm-btn" to="/signup">Create a free account</Link>
              <Link className="hm-btn light" to="/voice">Report a concern</Link>
              <a className="hm-textlink" href="#videos">Watch the 3-minute tour</a>
              <Link className="hm-textlink" to="/demo">Book a demo</Link>
            </div>
            <p className="hm-small">No card needed for the free plan. <Link to="/data-use">See how we use your data</Link>.</p>
            <nav className="hm-chiprow" aria-label="Popular tools">{HERO_CHIPS.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}</nav>
          </div>
          <div className="hm-livetag" aria-hidden="true"><span className="dot" />SafeTrack AI live check · demo footage</div>
        </div>
        <p className="hm-wrap hm-credit">
          Background: SafeTrack AI checking real site footage. It marks only problems (no hard hat, no high-vis, working at height without a harness) and stays quiet when everyone is protected. <Link to="/site-check-software">How the site check works</Link>.
          {' '}Footage via Wikimedia Commons: {DEMO_CREDITS.map(([who, lic, url], i) => <span key={url}>{i ? ', ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{who}</a> ({lic})</span>)}; boxes added by SafeTrack. The edited clip is shared under CC BY-SA 4.0.
        </p>
      </section>

      <section className="hm-sec hm-doors" aria-label="Start here">
        <div className="hm-wrap hm-grid hm-4">
          {DOORS.map((d) => (
            <Link className="hm-door" to={d.to} key={d.to}>
              {ICON[d.to] && <span className="hm-door-ic"><Icon d={ICON[d.to]} /></span>}
              <h2>{d.title}</h2>
              <p>{d.text}</p>
              <span>{d.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      <Videos />

      <section className="hm-sec alt" id="trust">
        <div className="hm-wrap">
          <div className="hm-eyebrow">Trust</div>
          <h2 className="hm-h2">Know what happens to your data</h2>
          <p className="hm-intro">{AI_WARNING}</p>
          <div className="hm-grid hm-4">
            {TRUST_POINTS.map((t) => (
              <div className="hm-trust" key={t.title}>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
                <Link to={t.to}>{t.cta}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-sec" id="tools">
        <div className="hm-wrap">
          <div className="hm-eyebrow">Explained</div>
          <h2 className="hm-h2">Four tools, fully explained</h2>
          <p className="hm-intro">Each one has a public guide: what it does, what it stores, and where it can be wrong.</p>
          <figure className="hm-shot hm-shot-tools">
            <img src="/img/workplace-voice-dashboard.webp" width="1600" height="900" alt="Workplace Voice inbox in SafeTrack Pro: worker reports sorted by risk, project and status" />
            <figcaption>Workplace Voice inbox. Sample data.</figcaption>
          </figure>
          <div className="hm-grid hm-2">
            {SPOTLIGHTS.map((s) => (
              <div className={`hm-card hm-spot hm-tone-${s.tone || 'blue'}`} key={s.to} style={s.img ? { backgroundImage: `url(${s.img})` } : undefined}>
                <div className="hm-spot-in">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <div className="hm-links"><Link to={s.guide}>{s.guideLabel}</Link><Link to={s.to}>About this tool</Link></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-sec alt" id="features">
        <div className="hm-wrap">
          <div className="hm-eyebrow">Platform</div>
          <h2 className="hm-h2">The whole platform</h2>
          <div className="hm-grid hm-3">
            {MODULE_GROUPS.map(([name, slugs]) => (
              <Fold key={name} title={name} headingClass="hm-group" count={slugs.length}>
                <ul className="hm-modules">
                  {slugs.map((slug) => SOLUTIONS_BY_SLUG[slug]).filter(Boolean).map((m) => (
                    <li key={m.slug}><Link to={`/${m.slug}`}><strong>{m.name}</strong><span>{m.summary}</span></Link></li>
                  ))}
                </ul>
              </Fold>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-sec" id="industry-tools">
        <div className="hm-wrap">
          <div className="hm-eyebrow">Industries</div>
          <h2 className="hm-h2">Tools for high-risk work</h2>
          <p className="hm-intro">Each one stops an unsafe step, not just records it.</p>
          <div className="hm-grid hm-3 hm-swipe">
            {INDUSTRY_TOOLS.map((t) => (
              <div className="hm-card hm-photo-card" key={t.slug}>
                <div className="hm-photo" style={{ backgroundImage: `url(/img/home/${t.slug}.webp)` }} role="img" aria-label={`${t.name} work`}>
                  <h3>{t.name}</h3>
                </div>
                <div className="hm-photo-body">
                  <ul className="hm-modules">{t.points.map((x) => <li key={x}>{x}</li>)}</ul>
                  <div className="hm-links"><Link to={`/industries/${t.slug}`}>{t.name} tools →</Link></div>
                </div>
              </div>
            ))}
          </div>
          <p className="hm-photo-credit">Photos: {PHOTO_CREDITS.map(([what, url, who], i) => <span key={url}>{i ? ' · ' : ''}<a href={url} target="_blank" rel="noopener noreferrer">{what}</a> ({who})</span>)}, via Wikimedia Commons.</p>
        </div>
      </section>

      <EnvBand />

      <WarehouseBand />

      <section className="hm-sec">
        <div className="hm-wrap hm-split">
          <div>
            <h2 className="hm-h2">Made for your industry</h2>
            <div className="hm-chips">{INDUSTRIES.map((i) => <Link key={i.slug} to={`/industries/${i.slug}`}>{i.name}</Link>)}</div>
          </div>
          <div>
            <h2 className="hm-h2">Guides to the standards</h2>
            <div className="hm-chips">{COMPLIANCE_PAGES.map((c) => <Link key={c.slug} to={`/compliance/${c.slug}`}>{c.code}</Link>)}</div>
            <p className="hm-small dark">Templates and workflows cover these topics. Using them does not certify an organisation.</p>
          </div>
        </div>
      </section>

      <section className="hm-sec alt">
        <div className="hm-wrap">
          <h2 className="hm-h2">How to start</h2>
          <ol className="hm-steps">{STEPS.map(([t, x]) => <li key={t}><strong>{t}</strong><span>{x}</span></li>)}</ol>
        </div>
      </section>

      <section className="hm-sec" id="pricing">
        <div className="hm-wrap">
          <h2 className="hm-h2">Plans</h2>
          <Plans />
          <p className="hm-small dark"><Link to="/pricing">Compare plans and see prices for your country</Link></p>
        </div>
      </section>

      <section className="hm-sec alt" id="faq">
        <div className="hm-wrap hm-narrow">
          <h2 className="hm-h2">Common questions</h2>
          {HOME_FAQS.map((f) => <details className="hm-faq" key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="hm-sec" id="all-pages">
        <div className="hm-wrap">
          <h2 className="hm-h2">Find any page</h2>
          <nav className="hm-dir" aria-label="All pages">
            {directory.map(([name, links]) => (
              <Fold key={name} title={name} count={links.length}>
                <ul>{links.map(([label, to]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
              </Fold>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
