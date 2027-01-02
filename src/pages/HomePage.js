import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import Fold from '../components/Fold';
import Seo from '../components/SEO';
import YouTubeLite from '../components/YouTubeLite';
import { SITE_URL, SOLUTIONS, SOLUTIONS_BY_SLUG, INDUSTRIES, INDUSTRIES_BY_SLUG, COMPLIANCE_PAGES } from '../data/marketingPages';
import { TRUST_PAGES, AI_WARNING } from '../data/trustPages';
import { PHOTOS } from '../data/pagePhotos';
import {
  HOME_TITLE, HOME_DESCRIPTION, HOME_H1, HOME_ALERT, HOME_LEAD, HERO_SLIDES, HERO_CHIPS, DOORS, WARNINGS, WARNINGS_NOTE, TOWN_NOTE, STORIES, SAMPLES, ROLES,
  MODULE_GROUPS, SPOTLIGHTS, INDUSTRY_CARDS, INDUSTRY_TOOLS, CONNECTIONS, HOME_PLANS, TRUST_POINTS, HOME_FAQS, STEPS, OTHER_PAGES
} from '../data/homeContent';
import './HomePage.css'; // shared classes (.container, design tokens) used by the footer and other public pages
import './home.css';
import './home5.css';

const API_BASE = (process.env.REACT_APP_API_BASE_URL || 'https://safetrackproglobal-backend-production.up.railway.app').replace(/\/+$/, '');
const SYMBOL = { USD: '$', GHS: 'GH₵', QAR: 'QR ', INR: '₹', EUR: '€' };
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
const match = (q) => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches;
const calm = () => match('(prefers-reduced-motion: reduce)');
const saving = () => typeof navigator !== 'undefined' && !!(navigator.connection && navigator.connection.saveData);

function Photo({ name, className, eager }) {
  const p = PHOTOS[name];
  return p ? <img className={className} src={p.src} alt={p.alt} loading={eager ? undefined : 'lazy'} width="1200" height="675" /> : null;
}

/** Runs once when the element comes near the screen. */
function useNear(fn) {
  const ref = useRef(null);
  const run = useRef(fn);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) { run.current(); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run.current(); } }, { rootMargin: '300px 0px' });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return ref;
}

// Video without sound. Still picture for people who ask for less motion or save data.
function Clip({ name, play, label }) {
  const ref = useRef(null);
  const [moving, setMoving] = useState(play);
  useEffect(() => { if (play) setMoving(true); }, [play]);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play) { const r = v.play(); if (r) r.catch(() => { /* the still picture stays */ }); } else v.pause();
  }, [play, moving]);
  const poster = `/img/${name}-poster.jpg`;
  return moving ? (
    <video ref={ref} muted loop playsInline preload="metadata" poster={poster} aria-label={label}>
      <source src={`/video/${name}.webm`} type="video/webm" />
      <source src={`/video/${name}.mp4`} type="video/mp4" />
    </video>
  ) : <img src={poster} alt={label} />;
}

const VIDEO_ALT = 'Real site footage. SafeTrack AI draws a box around people without safety gear.';

/** Top of the page: the site video fills the background and slides on to real work photos. */
function Hero() {
  const [at, setAt] = useState(0);
  const [play, setPlay] = useState(() => !calm() && !saving());
  const held = useRef(false);
  const track = useRef(null);
  const settle = useRef(null);
  const n = HERO_SLIDES.length;
  const go = useCallback((to) => {
    const el = track.current;
    if (el) el.scrollTo({ left: ((to + n) % n) * el.clientWidth, behavior: calm() ? 'auto' : 'smooth' });
  }, [n]);
  useEffect(() => {
    if (!play) return undefined;
    const t = setInterval(() => { if (!held.current && !document.hidden) go(at + 1); }, at === 0 ? 14000 : 6000);
    return () => clearInterval(t);
  }, [play, at, go]);
  useEffect(() => {
    const fit = () => { const el = track.current; if (el) el.scrollLeft = at * el.clientWidth; };
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [at]);
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => { const el = track.current; if (el) setAt(Math.round(el.scrollLeft / (el.clientWidth || 1))); }, 120);
  };
  useEffect(() => () => clearTimeout(settle.current), []);
  const s = HERO_SLIDES[at] || HERO_SLIDES[0];
  return (
    <section className="h5-hero">
      <div className="h5-track" ref={track} dir="ltr" onScroll={onScroll} aria-hidden="true">
        {HERO_SLIDES.map((x, i) => (
          <div className="h5-slide" key={x.caption}>
            {x.video ? <Clip name={x.video} play={play && at === i} label={VIDEO_ALT} /> : <Photo name={x.photo} eager={at >= i - 1 && at > 0} />}
          </div>
        ))}
      </div>
      <div className="h5-shade" aria-hidden="true" />
      <div className="h5-wrap h5-hero-in">
        <div className="h5-hero-text">
          <h1>{HOME_H1}</h1>
          <p className="h5-alert">{HOME_ALERT}</p>
          <p className="h5-lead">{HOME_LEAD}</p>
          <div className="h5-actions">
            <Link className="h5-btn" to="/signup">Create a free account</Link>
            <Link className="h5-btn line" to="/voice">Report a concern</Link>
          </div>
          <p className="h5-more"><a href="#videos">Watch the 3-minute tour</a><Link to="/demo">Book a demo</Link><Link to="/data-use">How we use your data</Link></p>
          <p className="h5-small">No card needed for the free plan.</p>
        </div>
      </div>
      <div className="h5-bar" role="group" aria-label="Pictures from real sites" onPointerEnter={() => { held.current = true; }} onPointerLeave={() => { held.current = false; }}>
        <div className="h5-wrap">
          <p><strong>{s.caption}</strong> <Link to={s.to}>{s.label}</Link></p>
          <div className="h5-ctl">
            <button type="button" aria-label="Previous picture" onClick={() => go(at - 1)}>←</button>
            <span>{at + 1} of {n}</span>
            <button type="button" aria-label="Next picture" onClick={() => go(at + 1)}>→</button>
            <button type="button" className="w" onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button>
          </div>
        </div>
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
  { id: 'I5GcL7fvnu8', photo: 'electrician', title: 'Create your free account', text: 'Sign up, verify your email and open your safety dashboard.', time: '1:48' },
  { id: 'MGGJT73M5tk', photo: 'boardroom', title: 'Set up your company', text: 'Register your company, then add a first incident, Ready Check, inspection, risk assessment, document, toolbox talk and contractor.', time: '3:31' },
  { id: 'w02bbOY6p6k', photo: 'crane-civil', title: 'Run a project from start to finish', text: 'Create the project, mark its sites on the map, follow the daily work, answer a live wind alert and read the analysis.', time: '7:23' },
  { id: 'UPaHF7f334w', photo: 'tower-crane', title: 'Plan a crane lift', text: 'Quick start, automatic checks, drawings and 3D, permits, approval and the lift day screen on a phone.', time: '3:01' },
  { id: 'Os6AXVK-ll0', photo: 'welding', title: 'SafeTrack AI live check', text: 'AI on real site video: boxes only on safety problems, nothing marked when the crew is protected.', time: '0:42' },
];

function Videos() {
  const [lang, setLang] = useState('en');
  const tour = TOUR.find((t) => t.lang === lang) || TOUR[0];
  return (
    <section className="h5-sec navy" id="videos">
      <div className="h5-wrap">
        <div className="h5-head"><h2>Watch how it works</h2><p>Short videos recorded in the real app. Start with the tour, then follow the step-by-step tutorials.</p></div>
        <div className="h5-vids">
          <div>
            <YouTubeLite id={tour.id} title={`SafeTrackPro Global product tour (${tour.label})`} lang={tour.lang} poster={PHOTOS.platform.src} />
            <div className="h5-vidbar">
              <strong>Product tour · {tour.time}</strong>
              <div role="group" aria-label="Tour language">
                {TOUR.map((t) => <button type="button" key={t.lang} lang={t.lang} aria-pressed={t.lang === lang} onClick={() => setLang(t.lang)}>{t.label}</button>)}
              </div>
            </div>
          </div>
          <ol>
            {TUTORIALS.map((v) => (
              <li key={v.id}>
                <YouTubeLite id={v.id} title={`Tutorial: ${v.title}`} poster={PHOTOS[v.photo].src} />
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

function Warnings() {
  const [i, setI] = useState(0);
  const [used, setUsed] = useState(false); // after the first press the next picture is wanted at once
  const w = WARNINGS[i];
  return (
    <section className="h5-sec" id="warnings">
      <div className="h5-wrap">
        <div className="h5-head"><h2>Your team is warned before the danger reaches the site</h2><p>SafeTrack compares the forecast with the work that is open. Choose a danger to see what the team would get.</p></div>
        <div className="h5-tabs" role="group" aria-label="Choose a danger">
          {WARNINGS.map((x, k) => <button type="button" key={x.name} aria-pressed={k === i} onClick={() => { setI(k); setUsed(true); }}>{x.name}</button>)}
        </div>
        <div className="h5-warn">
          <div className="h5-warn-pic"><Photo key={w.photo} name={w.photo} eager={used} /></div>
          <div className="h5-warn-card" role="status">
            <div className="top"><span>Example · {w.site}</span><strong className={w.tone}>{w.level}</strong></div>
            <h3>{w.head}</h3>
            <dl>{w.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <Link to="/weather-safety-alerts">How the warnings work</Link>
          </div>
        </div>
        <p className="h5-note">{WARNINGS_NOTE}</p>
      </div>
    </section>
  );
}

const TOWNS = [['Doha', 'Doha, Qatar'], ['Accra', 'Accra, Ghana'], ['Aberdeen', 'Aberdeen, United Kingdom'], ['Perth', 'Perth, Australia']];
const LEVEL = { ok: 'Fine', watch: 'Take care', stop: 'Stop and plan' };

function TownCheck() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ctl = useRef(null);
  const ask = useCallback((q) => {
    const name = q.trim();
    if (ctl.current) ctl.current.abort();
    if (name.length < 2) { setErr('Type the name of a town.'); return; }
    const c = new AbortController();
    ctl.current = c;
    setAsked(name); setBusy(true); setErr('');
    fetch(`${API_BASE}/api/public/site-weather?q=${encodeURIComponent(name)}`, { signal: c.signal })
      .then((r) => (r.status === 429 ? { error: 'That was many checks in a short time. Wait a minute and try again.' } : r.json()))
      .then((d) => {
        setBusy(false);
        if (d && d.success && Array.isArray(d.rows)) setData(d);
        else { setData(null); setErr((d && d.error) || 'The forecast does not answer now. Try again in a few minutes.'); }
      })
      .catch((e) => { if (e.name !== 'AbortError') { setBusy(false); setData(null); setErr('The forecast does not answer now. Check your connection and try again.'); } });
  }, []);
  useEffect(() => () => { if (ctl.current) ctl.current.abort(); }, []);
  const near = useNear(() => ask(TOWNS[0][1]));
  return (
    <section className="h5-sec sand" id="check" ref={near}>
      <div className="h5-wrap h5-check">
        <div>
          <h2>Check today’s work weather at your site</h2>
          <p>Type a town. No account needed.</p>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <label htmlFor="h5-town">Town</label>
            <input id="h5-town" type="text" value={text} maxLength={80} autoComplete="off" placeholder="For example Doha" onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="h5-btn dark" disabled={busy}>Check</button>
          </form>
          <div className="h5-towns" role="group" aria-label="Quick choices">
            {TOWNS.map(([n, q]) => <button type="button" key={n} aria-pressed={asked === q} onClick={() => { setText(n); ask(q); }}>{n}</button>)}
          </div>
        </div>
        <div className="h5-day" role="status" aria-busy={busy}>
          {data && !err ? (
            <>
              <div className="top"><strong>{data.place}</strong><span>{data.when === 'tomorrow' ? 'Tomorrow' : 'Today'}, {data.from} to {data.to}</span></div>
              {data.rows.map((r) => (
                <div className={`row ${r.level}`} key={r.key}>
                  <div><strong>{r.label}</strong><span>{r.value}</span></div>
                  <div><em>{LEVEL[r.level]}</em>{r.advice}</div>
                </div>
              ))}
            </>
          ) : <p className="wait">{err || 'Reading the forecast…'}</p>}
          <div className="foot"><span>Want this checked every 15 minutes against your permits?</span><Link to="/weather-safety-alerts">How the warnings work</Link></div>
        </div>
        <p className="h5-note">{TOWN_NOTE}</p>
      </div>
    </section>
  );
}

function Platform() {
  const [open, setOpen] = useState(0);
  const pick = (i) => setOpen(open === i && match('(max-width: 899px)') ? -1 : i);
  return (
    <section className="h5-sec" id="features">
      <div className="h5-wrap">
        <div className="h5-head"><h2>One platform for the whole safety programme</h2><p>Choose an area to see its tools. <Link to="/products">See every product</Link></p></div>
        <div className="h5-areas" style={{ gridTemplateRows: `repeat(${MODULE_GROUPS.length}, auto) 1fr` }}>
          {MODULE_GROUPS.map(([name, slugs], i) => (
            <React.Fragment key={name}>
              <button type="button" aria-expanded={open === i} aria-controls={`h5-area-${i}`} onClick={() => pick(i)}>{name}<small>{slugs.length}</small></button>
              <div id={`h5-area-${i}`} className="h5-prods" hidden={open !== i} style={{ gridRow: `1 / span ${MODULE_GROUPS.length + 1}` }}>
                {slugs.map((s) => SOLUTIONS_BY_SLUG[s]).filter(Boolean).map((m) => <Link key={m.slug} to={`/${m.slug}`}><strong>{m.name}</strong><span>{m.summary}</span></Link>)}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}

const POINTS = Object.fromEntries(INDUSTRY_TOOLS.map((t) => [t.slug, t.points]));

function Industries({ isRTL }) {
  const row = useRef(null);
  const slide = (d) => row.current && row.current.scrollBy({ left: d * (isRTL ? -1 : 1) * 380, behavior: calm() ? 'auto' : 'smooth' });
  return (
    <section className="h5-sec teal" id="industry-tools">
      <div className="h5-wrap h5-indhead">
        <div><h2>Built for the industries where the risk is highest</h2><p>Each tool stops an unsafe step, not just records it.</p></div>
        <div className="h5-ctl">
          <button type="button" aria-label="Previous industries" onClick={() => slide(-1)}>{isRTL ? '→' : '←'}</button>
          <button type="button" aria-label="More industries" onClick={() => slide(1)}>{isRTL ? '←' : '→'}</button>
        </div>
      </div>
      {/* a sideways list must be reachable with the keyboard */}
      <div className="h5-inds" ref={row} tabIndex={0} role="group" aria-label="Industries">
        {INDUSTRY_CARDS.filter(([slug]) => INDUSTRIES_BY_SLUG[slug]).map(([slug, line, photo]) => (
          <Link key={slug} to={`/industries/${slug}`}>
            <Photo name={photo} />
            <span className="in"><strong>{INDUSTRIES_BY_SLUG[slug].name}</strong><span>{line}</span>
              {POINTS[slug] && <span className="pts">{POINTS[slug].map((x) => <span key={x}>{x}</span>)}</span>}
            </span>
          </Link>
        ))}
      </div>
      <div className="h5-wrap h5-guides"><strong>Guides to the standards</strong>{COMPLIANCE_PAGES.map((c) => <Link key={c.slug} to={`/compliance/${c.slug}`}>{c.code}</Link>)}
        <span>Templates and workflows cover these topics. Using them does not certify an organisation.</span></div>
    </section>
  );
}

// Warehouse video band: plays only when it is near the screen
function BandClip() {
  const [on, setOn] = useState(false);
  const ref = useNear(() => setOn(!calm() && !saving()));
  return <div className="h5-band-bg" ref={ref} aria-hidden="true">{on ? <Clip name="warehouse-check-demo" play label="" /> : <img src="/img/warehouse-check-demo-poster.jpg" alt="" loading="lazy" />}</div>;
}

function Bands() {
  return (
    <>
      <section className="h5-band" aria-labelledby="h5-env">
        <div className="h5-band-bg" aria-hidden="true"><img src="/img/home/environment.webp" alt="" loading="lazy" /></div>
        <div className="h5-wrap"><div>
          <h2 id="h5-env">Water and air quality wherever you stand</h2>
          <p>Press “Use my location” on site. Satellites, nearby ground stations and the air forecast show what stands out, where to take a sample and what it means for outdoor work. Each check shows its ESG impact.</p>
          <ul>
            <li>Air now, with advice for outdoor workers</li>
            <li>Algae and sediment maps, with the points to sample</li>
            <li>Field tests, watched points and alerts</li>
            <li>ESRS and GRI topics each check supports</li>
          </ul>
          <div className="h5-actions"><Link className="h5-btn" to="/air-water-quality-monitoring-software">See the location check</Link><Link className="h5-btn line" to="/satellite-environmental-monitoring">Satellite site monitoring</Link></div>
        </div></div>
      </section>
      <section className="h5-band" aria-labelledby="h5-wh">
        <BandClip />
        <div className="h5-wrap"><div>
          <h2 id="h5-wh">No problem, no box</h2>
          <p>SafeTrack AI watches a working warehouse floor. Every worker it can see clearly wears high-visibility clothing, so nothing is marked and nobody is alerted. A box appears only when something is wrong: a missing vest, a blocked exit, a spill, a forklift too close to people.</p>
          <div className="h5-actions"><Link className="h5-btn" to="/site-check-software">See how the site check works</Link><a className="h5-btn line" href="https://youtu.be/Os6AXVK-ll0" target="_blank" rel="noopener noreferrer">Watch it find problems</a></div>
          <p className="h5-small">Demo footage. Workers too small in the picture to judge are not counted.</p>
        </div></div>
      </section>
    </>
  );
}

function Plans() {
  const [live, setLive] = useState(null);
  const [year, setYear] = useState(false);
  const near = useNear(() => {
    fetch(`${API_BASE}/api/plans/country-pricing`).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.pricing) setLive(d.pricing); }).catch(() => { /* the fixed prices stay */ });
  });
  return (
    <section className="h5-sec tint" id="pricing" ref={near}>
      <div className="h5-wrap">
        <div className="h5-head"><h2>Clear prices. Start free.</h2>
          <div className="h5-term" role="group" aria-label="How you pay">
            <button type="button" aria-pressed={!year} onClick={() => setYear(false)}>Monthly</button><button type="button" aria-pressed={year} onClick={() => setYear(true)}>Yearly, save 20%</button>
          </div>
        </div>
        <div className="h5-plans">
          {HOME_PLANS.map((p) => {
            const l = live && live[p.key];
            const num = (v, d) => (v === undefined || v === null || Number.isNaN(Number(v)) ? d : Number(v));
            const mo = num(l && l['1_month'], p.month); const yr = num(l && l['1_year'], p.year);
            const sign = (l && SYMBOL[l.currency]) || '$';
            return (
              <div key={p.key} className={p.key === 'enterprise' ? 'top' : ''}>
                <h3>{p.name}</h3><span className="for">{p.text}</span>
                <div className="sum"><b>{sign}{(year && yr ? Math.round(yr / 12) : mo).toLocaleString('en-US')}</b>{mo ? <span>a month</span> : null}</div>
                <span className="how">{!mo ? 'No card needed' : year ? `${sign}${yr.toLocaleString('en-US')} paid once a year` : 'Paid every month'}</span>
                <ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
                <Link to={p.to}>{p.cta}</Link>
              </div>
            );
          })}
        </div>
        <p className="h5-note">Some countries have a local price. <Link to="/pricing">Compare all plans</Link></p>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { isRTL } = useLanguage();
  return (
    <div className="h5" dir={isRTL ? 'rtl' : 'ltr'}>
      <Seo title={HOME_TITLE} description={HOME_DESCRIPTION} canonical={`${SITE_URL}/`} image={`${SITE_URL}/android-chrome-512x512.png`} jsonLd={JSON_LD} />

      <Hero />

      <section className="h5-doors" aria-label="Where do you want to start?">
        <div className="h5-wrap">
          {DOORS.map((d) => <Link to={d.to} key={d.to}><h2>{d.title}</h2><p>{d.text}</p><span>{d.cta} {isRTL ? '←' : '→'}</span></Link>)}
        </div>
      </section>

      <nav className="h5-chips" aria-label="Popular tools"><div className="h5-wrap"><strong>Popular:</strong>{HERO_CHIPS.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}</div></nav>

      <Videos />

      <Warnings />

      <TownCheck />

      <section className="h5-sec tint" id="stories">
        <div className="h5-wrap h5-stories">
          {STORIES.map((s) => (
            <div key={s.title}>
              <div className="pic"><Photo name={s.photo} /></div>
              <div><h2>{s.title}</h2><p>{s.text}</p><ul>{s.points.map((x) => <li key={x}>{x}</li>)}</ul><Link to={s.to}>{s.cta}</Link></div>
            </div>
          ))}
        </div>
      </section>

      <section className="h5-sec" id="samples">
        <div className="h5-wrap">
          <div className="h5-head"><h2>See what you get before you sign up</h2><p>Open a full example. The company and the people in it are invented, and every page says so.</p></div>
          <div className="h5-grid3">
            {SAMPLES.map((d) => (
              <div className="h5-sample" key={d.file}>
                <div className="sheet" aria-hidden="true"><div>
                  <div className="h"><span>Example Energy Ltd</span><span>EXAMPLE</span></div>
                  <b>{d.title}</b><i>{d.sub}</i>
                  <table><tbody><tr>{d.head.map((h) => <th key={h}>{h}</th>)}</tr>{d.rows.map((r) => <tr key={r[0]}>{r.map((c, k) => <td key={`${k}${c}`}>{c}</td>)}</tr>)}</tbody></table>
                </div></div>
                <h3>{d.title}</h3><p>{d.text}</p>
                <a href={d.file} target="_blank" rel="noopener noreferrer">Open the example {d.title.toLowerCase().replace('hse', 'HSE')} (PDF)</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="h5-sec tint" id="roles">
        <div className="h5-wrap">
          <div className="h5-head"><h2>Start with the tools for your job</h2></div>
          <div className="h5-grid3">
            {ROLES.map((r) => (
              <div className="h5-role" key={r.title}><Photo name={r.photo} /><div><h3>{r.title}</h3><p>{r.text}</p>{r.links.map(([n, to]) => <Link key={to} to={to}>{n}</Link>)}</div></div>
            ))}
          </div>
        </div>
      </section>

      <Platform />

      <section className="h5-sec tint" id="tools">
        <div className="h5-wrap">
          <div className="h5-head"><h2>Five tools, fully explained</h2><p>Each one has a public guide: what it does, what it stores, and where it can be wrong.</p></div>
          <div className="h5-spots">
            {SPOTLIGHTS.map((s) => (
              <div key={s.to}><img src={s.img} alt="" loading="lazy" width="960" height="600" /><div><h3>{s.title}</h3><p>{s.text}</p><Link to={s.guide}>{s.guideLabel}</Link><Link to={s.to}>About this tool</Link></div></div>
            ))}
          </div>
        </div>
      </section>

      <Industries isRTL={isRTL} />

      <Bands />

      <section className="h5-sec" id="connections">
        <div className="h5-wrap h5-conn">
          <div><h2>Works with the systems you already have</h2><p>Your IT team connects each system with your own company account, and can stop it at any time.</p><Link to="/help-center?topic=doc-links">How connections work</Link></div>
          <ul>{CONNECTIONS.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </section>

      <Plans />

      <section className="h5-docs">
        <div className="h5-wrap"><b>172</b><div><h2>free safety documents</h2><p>Permits, checklists and risk assessments. Add your logo and download a PDF. No account needed.</p></div><Link className="h5-btn dark" to="/free-safety-documents">Open free documents</Link></div>
      </section>

      <section className="h5-sec" id="trust">
        <div className="h5-wrap h5-trust">
          <div><h2>Know what happens to your data</h2><p>{AI_WARNING}</p><Link to="/trust">Visit the Trust centre</Link></div>
          <div>{TRUST_POINTS.map((t) => <div key={t.title}><h3>{t.title}</h3><p>{t.text}</p><Link to={t.to}>{t.cta}</Link></div>)}</div>
        </div>
      </section>

      <section className="h5-sec tint" id="faq">
        <div className="h5-wrap h5-faq">
          <div><h2>Questions people ask first</h2><p>Something else? Write to <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a>.</p><Link to="/help-center">Open the help centre</Link></div>
          <div>{HOME_FAQS.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </div>
      </section>

      <section className="h5-start">
        <div className="h5-band-bg" aria-hidden="true"><img src="/img/pages/tower-crane.webp" alt="" loading="lazy" /></div>
        <div className="h5-wrap">
          <h2>Start with one site</h2>
          <ol>{STEPS.map(([t, x]) => <li key={t}><strong>{t}</strong><span>{x}</span></li>)}</ol>
          <div className="h5-actions"><Link className="h5-btn" to="/signup">Create a free account</Link><Link className="h5-btn white" to="/demo">Book a demo</Link></div>
        </div>
      </section>

      <section className="h5-sec" id="all-pages">
        <div className="h5-wrap">
          <div className="h5-head"><h2>Find any page</h2></div>
          <nav className="h5-dir" aria-label="All pages">
            {directory.map(([name, links]) => <Fold key={name} title={name} count={links.length}><ul>{links.map(([label, to]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul></Fold>)}
          </nav>
        </div>
      </section>

      <div className="h5-sticky"><Link className="h5-btn" to="/signup">Create a free account</Link><Link className="h5-btn rep" to="/voice">Report</Link></div>
    </div>
  );
}
