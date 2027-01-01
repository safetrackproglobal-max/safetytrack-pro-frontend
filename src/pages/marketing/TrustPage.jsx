import React from 'react';
import Seo from '../../components/SEO';
import { SITE_URL, CONTACT } from '../../data/marketingPages';
import { TRUST_PAGES, CONTROLS, AI_WARNING, TRUST_META, REGISTRATION } from '../../data/trustPages';
import { PageHero, Section, CardGrid, CtaBand, buildPageJsonLd } from './shared';

export default function TrustPage() {
  const path = '/trust';
  const breadcrumbs = [{ name: 'Home', to: '/' }, { name: 'Trust centre', to: path }];
  const PHOTOS = {
    '/lift-planning-software/how-it-works': ['/img/home/spot-lift.webp', 'blue'], '/crane-load-chart-software/how-it-works': ['/img/home/spot-loadchart.webp', 'indigo'],
    '/lift-planning-software/lift-day': ['/img/home/spot-liftday.webp', 'amber'], '/csp-practice-exam/exam-guide': ['/img/home/spot-exam.webp', 'rose'],
    '/ai-camera-monitoring/how-it-works': ['/img/home/spot-camera.webp', 'teal'], '/environmental-monitoring-software/how-it-works': ['/img/home/environment.webp', 'green'],
    '/anonymous-safety-reporting/how-it-works': ['/img/home/spot-voice2.webp', 'violet'],
  };
  const cards = TRUST_PAGES.map((p) => ({ title: p.nav, text: p.lead, to: p.path, group: p.group, img: PHOTOS[p.path]?.[0], tone: PHOTOS[p.path]?.[1] }));
  return (
    <div className="mk-page">
      <Seo
        title={TRUST_META.title}
        description={TRUST_META.description}
        canonical={`${SITE_URL}${path}`}
        jsonLd={buildPageJsonLd({ name: TRUST_META.title, description: TRUST_META.description, path, breadcrumbs })}
      />
      <PageHero
        breadcrumbs={breadcrumbs}
        eyebrow="Trust centre"
        photo="control-panel"
        h1="Clear answers about your data, AI and security"
        lead="What we do with your information, what AI does with it and what protects it."
        primary={{ label: 'How we use your data', to: '/data-use' }}
        secondary={{ label: 'AI transparency', to: '/ai-transparency' }}
      />
      <div className="mk-container"><p className="mk-warning" role="note">{AI_WARNING}</p></div>
      <Section title="Data, AI and company facts"><CardGrid items={cards.filter((c) => c.group === 'Trust')} /></Section>
      <Section title="How each tool works" alt><CardGrid items={cards.filter((c) => c.group !== 'Trust')} /></Section>
      <Section title="Security measures in the software"><CardGrid items={CONTROLS} /></Section>
      <Section title="Registered business"><p className="mk-prose">{REGISTRATION}</p></Section>
      <Section title="Report a security or privacy problem">
        <p className="mk-prose">
          Write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call {CONTACT.phone}. Please do not test
          with other people&rsquo;s data.
        </p>
      </Section>
      <CtaBand title="See it before you decide" primary={{ label: 'Create a free account', to: '/signup' }} />
    </div>
  );
}
