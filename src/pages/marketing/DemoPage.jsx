import React from 'react';
import Seo from '../../components/SEO';
import { SITE_URL, CONTACT } from '../../data/marketingPages';
import { Breadcrumbs, HeroPhoto, buildPageJsonLd } from './shared';
import DemoForm from './DemoForm';
import './adpage.css';

const TITLE = 'Book a Demo | SafeTrack Pro Global';
const DESCRIPTION =
  'Book a demo of SafeTrack Pro Global: AI camera monitoring, incident reporting, permit to work, document control, and compliance tracking for your team.';

/** The request is saved on our server (DemoForm); nothing depends on the visitor's e-mail app. */
export default function DemoPage() {
  const path = '/demo';
  const breadcrumbs = [
    { name: 'Home', to: '/' },
    { name: 'Book a Demo', to: path }
  ];

  return (
    <main className="mk-page">
      <Seo
        title={TITLE}
        description={DESCRIPTION}
        canonical={`${SITE_URL}${path}`}
        jsonLd={buildPageJsonLd({ name: TITLE, description: DESCRIPTION, path, breadcrumbs })}
      />

      <section className="mk-hero has-pic">
        <HeroPhoto photo="boardroom" />
        <div className="mk-container">
          <Breadcrumbs items={breadcrumbs} />
          <span className="mk-eyebrow">Demo</span>
          <h1>Book a Demo of SafeTrack Pro Global</h1>
          <p className="mk-lead">
            Tell us about your operation and we will show you how AI camera monitoring, incident
            reporting, permit to work, and document control work together.
          </p>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-container mk-two-col">
          <DemoForm />

          <aside className="mk-card mk-aside">
            <h2>Prefer to talk?</h2>
            <p>
              Email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </p>
            <p>
              Call <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a>
            </p>
            <p>Based in {CONTACT.location}</p>
          </aside>
        </div>
      </section>
    </main>
  );
}
