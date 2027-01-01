import React from 'react';
import Seo from '../../components/SEO';
import { SITE_URL } from '../../data/marketingPages';
import { PHOTOS } from '../../data/pagePhotos';
import { PHOTO_CREDITS } from '../../data/homeContent';
import { CREDITS_PATH, CREDITS_META, CREDITS_NOTE, VIDEO_CREDITS } from '../../data/credits';
import { Breadcrumbs, Section, buildPageJsonLd } from './shared';

const out = { target: '_blank', rel: 'noopener noreferrer' };
const crumbs = [{ name: 'Home', to: '/' }, { name: 'Photo and video credits', to: CREDITS_PATH }];

export default function CreditsPage() {
  return (
    <div className="mk-page">
      <Seo title={CREDITS_META.title} description={CREDITS_META.description} canonical={`${SITE_URL}${CREDITS_PATH}`}
        jsonLd={buildPageJsonLd({ name: CREDITS_META.title, description: CREDITS_META.description, path: CREDITS_PATH, breadcrumbs: crumbs })} />
      <section className="mk-hero mk-hero-sm"><div className="mk-container"><Breadcrumbs items={crumbs} /><h1>{CREDITS_META.h1}</h1><p className="mk-lead" style={{ marginBottom: 0 }}>{CREDITS_META.lead}</p></div></section>
      <Section title="Videos">
        {VIDEO_CREDITS.map((v) => (
          <div key={v.use} style={{ marginBottom: 24 }}>
            <h3>{v.use}</h3>
            <p className="mk-prose">{v.text} Licence: <a href={v.licence[1]} {...out}>{v.licence[0]}</a>.</p>
            <ul>{v.from.map(([name, who, lic, url]) => <li key={url}><a href={url} {...out}>{name}</a>, {who} ({lic})</li>)}</ul>
          </div>
        ))}
      </Section>
      <Section title="Photos" alt>
        <p className="mk-prose" style={{ marginBottom: 16 }}>{CREDITS_NOTE}</p>
        <div className="mk-credits">
          {Object.values(PHOTOS).map((p) => <div key={p.src}><img src={p.src} alt={p.alt} loading="lazy" width="120" height="68" /><p><a href={p.source} {...out}>{p.alt}</a><span>{p.credit}</span></p></div>)}
        </div>
        <h3 style={{ marginTop: 28 }}>Other pictures on the home page and product pages</h3>
        <ul>{PHOTO_CREDITS.map(([what, url, who]) => <li key={url}><a href={url} {...out}>{what}</a>, {who}</li>)}</ul>
      </Section>
    </div>
  );
}
