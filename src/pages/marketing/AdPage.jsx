import React from 'react';
import { Link } from 'react-router-dom';
import Seo from '../../components/SEO';
import { SITE_URL, CONTACT } from '../../data/marketingPages';
import { AD_PAGES, adPath } from '../../data/adPages';
import { PHOTOS } from '../../data/pagePhotos';
import { track } from '../../services/tracker';
import { CheckList, FaqList, Highlights, PagePhoto, Section, Steps } from './shared';
import DemoForm from './DemoForm';
import './adpage.css';

/** Short page for one ad topic: own slim header, one main button, demo form on the page, phone first. */
export default function AdPage({ slug }) {
  const page = AD_PAGES.find((p) => p.slug === slug);
  if (!page) return null;
  const Go = ({ cta, className, where }) => {
    const press = () => track('cta_click', { x: `${where}:${cta.to === '#demo' ? 'demo' : 'signup'}` });
    if (cta.to !== '#demo') return <Link className={`mk-btn ${className}`} to={cta.to} onClick={press}>{cta.label}</Link>;
    return (
      <a className={`mk-btn ${className}`} href="#demo" onClick={(e) => {
        e.preventDefault(); press();
        const el = document.getElementById('demo');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el?.querySelector('input')?.focus({ preventScroll: true });
      }}>{cta.label}</a>);
  };
  return (
    <main className="mk-page ad-page" data-testid="ad-page">
      <Seo title={page.title} description={page.description} canonical={`${SITE_URL}${adPath(page.slug)}`} noindex />
      <header className="ad-top">
        <div className="mk-container ad-top-in">
          <Link to="/" className="ad-logo" aria-label="SafeTrack Pro home"><img src="/android-chrome-192x192.png" alt="" width="34" height="34" /><span>SafeTrack Pro</span></Link>
          <Link to="/login" className="ad-login">Log in</Link>
        </div>
      </header>
      <section className="mk-hero ad-hero">
        <div className="mk-container">
          <span className="mk-eyebrow">{page.name}</span>
          <h1>{page.h1}</h1>
          <p className="mk-lead">{page.lead}</p>
          <div className="mk-actions">
            <Go cta={page.primary} className="mk-btn-primary" where="top" />
            <Go cta={page.secondary} className="mk-btn-ghost" where="top" />
          </div>
          <ul className="ad-facts">{page.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      </section>
      <Highlights items={page.tiles} title="What you get" />
      <PagePhoto photo={PHOTOS[page.photo]} />
      <Section title="How it works"><Steps steps={page.steps} /></Section>
      <Section title="Also included" alt>
        <CheckList items={page.points} />
        <p className="ad-more"><Link to={`/${page.product}`}>See everything it does</Link> · <Link to="/pricing">Prices for your country</Link></p>
      </Section>
      <section className="mk-section" id="demo">
        <div className="mk-container mk-two-col">
          <div>
            <h2 className="mk-h2">See it with your own example</h2>
            <p className="mk-intro">Tell us how to reach you. We reply within 24 hours to agree a time.</p>
            <DemoForm topic={page.topic} />
          </div>
          <aside className="mk-card mk-aside">
            <h2>Prefer to talk?</h2>
            <p>E-mail <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
            <p>Call <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a></p>
            <p>SafeTrack Pro Global, {CONTACT.location}</p>
          </aside>
        </div>
      </section>
      <FaqList faqs={page.faqs} title="Questions people ask first" />
      <section className="mk-cta"><div className="mk-container"><h2>Ready to start?</h2>
        <div className="mk-actions mk-actions-center"><Go cta={page.primary} className="mk-btn-primary" where="end" /><Go cta={page.secondary} className="mk-btn-ghost" where="end" /></div></div></section>
      <footer className="ad-foot"><div className="mk-container">
        <span>© SafeTrack Pro Global</span><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/contact">Contact</Link><Link to="/about">About</Link></div></footer>
    </main>
  );
}
