// The Features page. All text comes from data/featureList.js, which the prerendered page uses too.
import React from 'react';
import { Link } from 'react-router-dom';
import Fold from '../components/Fold';
import Seo from '../components/SEO';
import { CORE_FEATURES, FEATURES_META, INDUSTRY_FEATURES, INTEGRATIONS, INTEGRATIONS_NOTE, MORE_FEATURES } from '../data/featureList';
import { PageHero } from './marketing/shared';
import './HomePage.css';
import './home.css';
import './features.css';

const Items = ({ list }) => <ul className="hm-modules">{list.map((m) => <li key={m.name}><Link to={m.to}><strong>{m.name}</strong><span>{m.text}</span></Link></li>)}</ul>;

export default function FeaturesPage() {
  return (
    <div className="hm ft">
      <Seo title={FEATURES_META.title} description={FEATURES_META.description} canonical="https://www.safetrackproglobal.com/features" />
      <div className="mk-page">
        <PageHero photo="home-oil-and-gas" eyebrow="Features" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Features', to: '/features' }]} h1={FEATURES_META.h1} lead={FEATURES_META.lead}
          primary={{ label: 'Create a free account', to: '/signup' }} secondary={{ label: 'Compare plans', to: '/pricing' }} />
      </div>
      <nav className="ft-jump" aria-label="On this page"><a href="#core">Core features</a><a href="#industry">By industry</a><a href="#more">More tools</a><a href="#connect">Integrations</a></nav>

      <section className="hm-sec alt" id="core">
        <div className="hm-wrap">
          <h2 className="hm-h2">Core platform features</h2>
          <p className="hm-intro">Press a name to see how it works.</p>
          <div className="ft-core">{CORE_FEATURES.map((f) => (
            <article className="hm-card" key={f.name}>
              <h3><Link to={f.to}>{f.name}</Link></h3>
              <p className="ft-lead">{f.text}</p>
              <p>{f.details}</p>
              <ul className="ft-points">{f.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </article>))}</div>
        </div>
      </section>

      <section className="hm-sec" id="industry">
        <div className="hm-wrap">
          <h2 className="hm-h2">Made for your industry</h2>
          <p className="hm-intro">Tools for the risks of each industry.</p>
          <div className="hm-grid hm-3">{INDUSTRY_FEATURES.map((g, i) => (
            <Fold key={g.slug} title={g.name} headingClass="hm-group" count={g.items.length} start={i === 0}>
              <Items list={g.items} />
              <p><Link className="ft-all" to={`/industries/${g.slug}`}>See everything for {g.name.toLowerCase()}</Link></p>
            </Fold>))}</div>
        </div>
      </section>

      <section className="hm-sec alt" id="more">
        <div className="hm-wrap">
          <h2 className="hm-h2">More tools</h2>
          <p className="hm-intro">Everything you need to manage safety well.</p>
          <ul className="hm-modules ft-more">{MORE_FEATURES.map((m) => <li key={m.name}><Link to={m.to}><strong>{m.name}</strong><span>{m.text}</span></Link></li>)}</ul>
        </div>
      </section>

      <section className="hm-sec" id="connect">
        <div className="hm-wrap">
          <h2 className="hm-h2">Works with the systems you have</h2>
          <p className="hm-intro">Your administrator sets up each connection under Settings, without code.</p>
          <div className="hm-grid hm-3">{INTEGRATIONS.map((x) => <div className="hm-card" key={x.name}><h3>{x.name}</h3><p className="ft-lead">{x.text}</p><p>{x.how}</p></div>)}</div>
          <p className="ft-note">{INTEGRATIONS_NOTE}</p>
        </div>
      </section>

      <section className="hm-sec alt">
        <div className="hm-wrap">
          <h2 className="hm-h2">Ready to improve your safety management?</h2>
          <p className="hm-intro">Start on the free plan, or ask us to show you the parts that matter to you.</p>
          <div className="hm-actions"><Link className="hm-btn" to="/signup">Create a free account</Link><Link className="hm-btn ghost" to="/demo">Request a demo</Link><Link className="hm-btn ghost" to="/products">All products</Link></div>
        </div>
      </section>
    </div>
  );
}
