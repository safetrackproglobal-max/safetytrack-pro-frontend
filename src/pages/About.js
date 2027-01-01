// About page. Same look as the home page: real photos, navy, blue and amber (2027-01).
import React from 'react';
import { Link } from 'react-router-dom';
import { PHOTOS } from '../data/pagePhotos';
import { CardGrid, CheckList, CtaBand, Highlights, PageHero, PhotoSplit, Section } from './marketing/shared';
import './About.css';

const COMPANY = {
  name: 'SafeTrack Pro Global',
  tagline: 'The Future of Technology',
  email: 'info@safetrackproglobal.com',
  phone: '+974 3325 1705',
  address: 'Doha, Qatar',
  region: 'Global Operations',
};

const WHAT_WE_DO = [
  { title: 'HSE Management', text: 'Incident reporting, root cause analysis with AI-powered Fishbone diagrams, permit-to-work systems, safety observations, and predictive risk assessment. Configurable for every industry.' },
  { title: 'Environmental Intelligence', text: 'Real-time air, water, and emissions monitoring, carbon footprint tracking, ESG scoring, biodiversity monitoring, and sustainability goal management.' },
  { title: 'Compliance & Documentation', text: 'AI-generated SOPs, JHAs, and permits. Automated regulatory tracking across OSHA, ISO 45001, ISO 14001, EPA, HIPAA, MLC 2006, ICAO SMS, MSHA, REACH, and more.' },
  { title: 'AI & Camera Monitoring', text: 'Real-time AI camera monitoring for PPE compliance, unsafe behavior, and hazard detection. Predictive analytics, document classification, and automated reporting.' },
];

// name, photo, page
const INDUSTRIES = [
  ['Construction', 'home-construction', '/industries/construction'], ['Oil & Gas', 'home-oil-and-gas', '/industries/oil-and-gas'], ['Manufacturing', 'machine', '/industries/manufacturing'],
  ['Healthcare', 'home-healthcare', '/industries/healthcare'], ['Mining', 'home-mining', '/industries/mining'], ['Chemical', 'home-chemical', '/industries/chemical'],
  ['Aviation', 'aircraft', '/industries/aviation'], ['Maritime', 'home-maritime', '/industries/maritime'], ['Logistics', 'forklift'],
  ['Agriculture', 'home-environment'], ['Education', 'training', '/industries/education'], ['Energy & Utilities', 'electrician'],
];

const VALUES = [
  { title: 'Innovation First', text: 'We embrace AI, automation, and modern technology to solve real-world safety challenges across every industry.' },
  { title: 'Trust & Integrity', text: 'We build tools that professionals can rely on when lives and livelihoods are at stake.' },
  { title: 'Customer Obsessed', text: 'Every feature, every fix, every improvement starts with listening to our users.' },
  { title: 'Excellence', text: 'We deliver enterprise-grade quality, from the code we write to the support we provide.' },
  { title: 'Reliability', text: 'When professionals depend on us, we must be clear about what the software can and cannot do.' },
  { title: 'Global Accessibility', text: 'We make world-class safety technology affordable and accessible across the Middle East, Africa, Asia, and beyond.' },
];

const WHY = [
  'AI-powered incident investigation and root cause analysis',
  'Real-time AI camera monitoring for PPE and hazard detection',
  'Multi-industry compliance: OSHA, ISO 45001, ISO 14001, HIPAA, MLC, ICAO SMS, MSHA, REACH',
  'Live environmental monitoring with ESG and sustainability reporting',
  'Full document lifecycle: auto-generate, sign, approve, archive',
  'Configurable for 9+ industries, from construction to healthcare',
  'Cloud-based: works in any modern browser',
  'Plain-language pages on security, data and AI',
];

const Tile = ({ name, photo, to }) => {
  const body = <><img src={PHOTOS[photo].src} alt={PHOTOS[photo].alt} width="600" height="338" loading="lazy" decoding="async" /><strong>{name}</strong></>;
  return to ? <Link to={to}>{body}</Link> : <div>{body}</div>;
};

export default function About() {
  return (
    <div className="mk-page ab">
      <PageHero photo="plant-crew" eyebrow="About us" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'About', to: '/about' }]}
        h1="One Platform for Global HSE Excellence"
        lead={`We are ${COMPANY.name}, an AI-powered HSE, environmental, and compliance platform serving 9+ industries across Qatar, the Middle East, Africa, and beyond.`}
        primary={{ label: 'Start Free Trial', to: '/signup' }} secondary={{ label: 'Contact Us', to: '/contact' }} />

      <PhotoSplit title="Our Story" photo={PHOTOS.scaffold}>
        <div className="ab-story">
          <p>SafeTrack Pro was born from a simple observation: <strong>HSE professionals, safety officers, and compliance teams across every industry were drowning in spreadsheets</strong>, manual reports, and disconnected tools that could not keep up with modern regulatory demands.</p>
          <p>We saw incidents go unanalyzed, permits expire unnoticed, compliance gaps slip through the cracks, and environmental metrics tracked by hand. Meanwhile, safety teams in construction, oil &amp; gas, manufacturing, mining, healthcare, aviation, maritime, agriculture, and education all deserved intelligent tools designed for their industries, not generic templates.</p>
          <p>So we built it. SafeTrack Pro is a complete platform that combines AI-powered risk analysis, real-time camera monitoring, compliance automation, document lifecycle control, and environmental intelligence into one seamless experience, configurable for any industry.</p>
        </div>
      </PhotoSplit>

      <section className="ab-mission">
        <div className="mk-container">
          <h2>Our Mission</h2>
          <p>To empower every HSE professional, safety officer, and compliance team, in every industry and every region, with technology that saves lives, ensures compliance, and protects the environment.</p>
        </div>
      </section>

      <Highlights items={WHAT_WE_DO} title="What we do: four core modules, one intelligent platform" />

      <Section title="Industries We Serve" intro="Purpose-built safety solutions for every major industrial sector, worldwide." alt>
        <div className="ab-inds">{INDUSTRIES.map(([name, photo, to]) => <Tile key={name} name={name} photo={photo} to={to} />)}</div>
      </Section>

      <Section title="Our Values" intro="The principles that guide everything we build."><CardGrid items={VALUES} /></Section>

      <PhotoSplit title={`Why Choose ${COMPANY.name}?`} photo={PHOTOS['control-panel']} alt>
        <p className="mk-intro">Built for professionals in every industry who cannot afford to get it wrong.</p>
        <CheckList items={WHY} />
      </PhotoSplit>

      <Section title="Headquartered in Doha. Built for the World.">
        <div className="ab-reach">
          <p className="mk-prose">{COMPANY.name} is based in <strong>Doha, Qatar</strong> and available online worldwide. Our mission: bring enterprise-grade HSE, environmental, and compliance technology to organizations of every size, from single-site operations to multi-national enterprises. {COMPANY.name}: {COMPANY.tagline}.</p>
          <dl>
            <div><dt>Email</dt><dd><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></dd></div>
            <div><dt>Phone</dt><dd><a href={`tel:${COMPANY.phone.replace(/\s/g, '')}`}>{COMPANY.phone}</a></dd></div>
            <div><dt>Headquarters</dt><dd>{COMPANY.address}, {COMPANY.region}</dd></div>
          </dl>
        </div>
      </Section>

      <CtaBand title={`Ready to transform your HSE program? Try ${COMPANY.name} free, read how we handle your data, and decide with the facts.`}
        primary={{ label: 'Start Free Trial', to: '/signup' }} secondary={{ label: 'Contact Us', to: '/contact' }} />
    </div>
  );
}
