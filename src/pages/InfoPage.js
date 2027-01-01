// src/pages/InfoPage.js
import React, { useEffect, useMemo } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import {
  BookOutlined, ReadOutlined, FileTextOutlined, ApiOutlined, QuestionCircleOutlined, TeamOutlined, SafetyCertificateOutlined, UserSwitchOutlined, AuditOutlined, InfoCircleOutlined, ClockCircleOutlined, PlayCircleOutlined
} from '@ant-design/icons';
import InfoExtra from '../components/common/InfoExtra';
import { CardGrid, CheckList, CtaBand, PageHero, Section } from './marketing/shared';



const INFO_PHOTOS = { documentation: 'training', guides: 'scaffold', blog: 'plant-crew', 'api-docs': 'control-panel', support: 'electrician' };

const SECTIONS = {
  documentation: {
    title: 'Documentation',
    icon: <BookOutlined />,
    tagline: 'Product guides and how each tool works.',
    description:
      'Step-by-step help for every part of SafeTrack Pro. Start with the first steps, or go straight to the tool you need.',
    bullets: [
      'Getting started guide for new teams',
      'Module-by-module configuration walkthroughs',
      'Regulatory framework mapping (OSHA, ISO, HIPAA, MSHA, REACH)',
      'Admin, security, and integration reference'
    ],
    status: 'available',
    ctaText: 'Open the help centre',
    ctaLink: '/help-center',
    related: ['guides', 'api-docs', 'support']
  },
  guides: {
    title: 'Guides & Tutorials',
    icon: <ReadOutlined />,
    tagline: 'Practical guides for HSE professionals.',
    description:
      'Guides by industry, from scaffold inspections to HAZOP studies. Built by HSE practitioners, for HSE practitioners.',
    bullets: [
      'Construction: fall protection, scaffolding, excavation safety',
      'Oil & Gas: HAZOP, permit-to-work, H2S procedures',
      'Manufacturing: lockout/tagout, machine guarding',
      'Healthcare: infection control, patient handling',
      'Mining: ventilation, blasting, ground control'
    ],
    status: 'available',
    ctaText: 'Free safety documents',
    ctaLink: '/free-safety-documents',
    related: ['documentation', 'blog', 'support']
  },
  blog: {
    title: 'Insights & Blog',
    icon: <FileTextOutlined />,
    tagline: 'Short reading for people who look after safety.',
    description:
      'Short articles on rules in different regions, AI in HSE and lessons from the field. Each one names its official source.',
    bullets: [
      'Regulatory updates across regions',
      'Practical lessons from the field',
      'AI and automation in HSE',
      'Compliance strategy and best practices'
    ],
    status: 'available',
    ctaText: 'Free safety tools',
    ctaLink: '/free-safety-tools',
    related: ['guides', 'documentation', 'compliance']
  },
  'api-docs': {
    title: 'API Documentation',
    icon: <ApiOutlined />,
    tagline: 'Build on the SafeTrack Pro platform.',
    description:
      'Connect SafeTrack Pro to your own systems with REST addresses and webhooks. Below you find the OpenAPI file, a box to try it, and sample code.',
    bullets: [
      'REST API reference with interactive examples',
      'Authentication',
      'Webhooks for incidents, documents, and compliance events',
      'Sample SDKs: Python, Node.js, cURL'
    ],
    status: 'available',
    ctaText: 'Make an API key',
    ctaLink: '/settings/api',
    related: ['documentation', 'partners', 'security']
  },
  support: {
    title: 'Support Center',
    icon: <QuestionCircleOutlined />,
    tagline: "We're here to help.",
    description:
      'Reach our team by email, phone, WhatsApp or the contact form.',
    bullets: [
      'Public product guides',
      'Email, phone and WhatsApp',
      'Enterprise: support terms agreed in your contract',
      'Contact form on every public page'
    ],
    status: 'available',
    contactEmail: 'info@safetrackproglobal.com',
    contactPhone: '+974 3325 1705',
    ctaText: 'Contact Support',
    ctaLink: '/contact',
    related: ['documentation', 'guides', 'demo']
  },
  careers: {
    title: 'Careers at SafeTrack Pro',
    icon: <TeamOutlined />,
    tagline: 'Join a global team building the future of HSE technology.',
    description:
      'Interested in HSE technology? Send us your CV and we will contact you when a suitable role opens.',
    bullets: [
      'Engineering (Full-stack, ML/AI, DevOps)',
      'Design (Product, UX, Brand)',
      'HSE domain experts and consultants',
      'Sales and customer success across MENA'
    ],
    status: 'available',
    contactEmail: 'info@safetrackproglobal.com',
    ctaText: 'Send Your CV',
    ctaLink: 'mailto:info@safetrackproglobal.com',
    related: ['about', 'partners', 'security']
  },
  security: {
    title: 'Security & Trust',
    icon: <SafetyCertificateOutlined />,
    tagline: 'Clear answers, no borrowed badges.',
    description:
      'How we protect data and what we do not claim. See the Trust centre.',
    bullets: [
      'HTTPS connections and hashed passwords',
      'Role-based access and company separation',
      'Attack detection and activity records'
    ],
    status: 'available',
    ctaText: 'Contact Security Team',
    ctaLink: 'mailto:info@safetrackproglobal.com',
    related: ['compliance', 'partners', 'api-docs']
  },
  partners: {
    title: 'Partners & Integrations',
    icon: <UserSwitchOutlined />,
    tagline: 'Grow with SafeTrack Pro.',
    description:
      'We welcome reseller, technology and consulting partners. Contact us to talk.',
    bullets: [
      'Reseller program: MENA, Africa, Asia',
      'Technology partners: ERP, HRMS, IoT integrations',
      'Consulting partners: implementation and training',
      'API-first architecture for custom integrations'
    ],
    status: 'available',
    contactEmail: 'info@safetrackproglobal.com',
    ctaText: 'Become a Partner',
    ctaLink: 'mailto:info@safetrackproglobal.com',
    related: ['api-docs', 'security', 'careers']
  },
  compliance: {
    title: 'Compliance Frameworks',
    icon: <AuditOutlined />,
    tagline: 'Built for every regulatory standard.',
    description:
      'OSHA, ISO 45001, ISO 14001, HIPAA, MLC 2006, ICAO SMS, MSHA, REACH, TSCA, GDPR, and more — templates and checklists. Using them does not certify an organisation.',
    bullets: [
      'HSE: OSHA 1910/1926, ISO 45001, ISO 14001',
      'Healthcare: HIPAA, Joint Commission, CDC',
      'Maritime: MLC 2006, ISM Code, STCW',
      'Aviation: ICAO SMS, FAA, EASA',
      'Mining: MSHA, Mine Act',
      'Chemical: REACH, TSCA, GHS',
      'Coverage means templates and checklists, not certification'
    ],
    status: 'available',
    ctaText: 'Explore Compliance',
    ctaLink: '/features',
    related: ['security', 'documentation', 'support']
  },
  cookies: {
    title: 'Cookie Policy',
    icon: <InfoCircleOutlined />,
    tagline: 'How we use cookies on safetrackproglobal.com.',
    description:
      'We only use strictly necessary cookies for authentication and essential functionality. See the data use page for details.',
    bullets: [
      'Strictly necessary: session, authentication',
      'Browser storage: language, settings and drafts',
      'No third-party advertising or tracking cookies',
      'You can manage cookies in your browser settings'
    ],
    status: 'available',
    related: ['security', 'compliance', 'sla']
  },
  sla: {
    title: 'Service Level Agreement',
    icon: <ClockCircleOutlined />,
    tagline: 'Service terms are agreed by contract.',
    description:
      'We do not publish a general uptime guarantee. Service terms for enterprise customers are agreed in the contract.',
    bullets: [
      'No general uptime guarantee',
      'Enterprise terms by written agreement'
    ],
    status: 'available',
    ctaText: 'Request SLA Copy',
    ctaLink: 'mailto:info@safetrackproglobal.com',
    related: ['security', 'compliance', 'support']
  },
  demo: {
    title: 'Request a Live Demo',
    icon: <PlayCircleOutlined />,
    tagline: 'See SafeTrack Pro in action.',
    description:
      "Schedule a personalized 30-minute walkthrough with our team. We'll tailor the demo to your industry and use case — no obligation, no credit card required.",
    bullets: [
      'Custom demo aligned to your industry',
      'Q&A with HSE and platform experts',
      'Pricing and implementation timeline',
      'No obligation — no credit card required'
    ],
    status: 'available',
    contactEmail: 'info@safetrackproglobal.com',
    ctaText: 'Book Your Demo',
    ctaLink: '/contact',
    related: ['support', 'features', 'pricing']
  }
};

// Status pill style helper
const STATUS_META = {
  available: { color: 'green', label: 'Available Now' }
};

// ============================================================
// SECTION PAGE VIEW
// ============================================================
const SectionView = ({ sectionKey }) => {
  const sec = SECTIONS[sectionKey];
  const statusMeta = STATUS_META[sec.status] || STATUS_META.available;

  // Pick related sections — explicit if provided, otherwise fallback to next 4
  const relatedKeys = useMemo(() => {
    if (sec.related && sec.related.length > 0) {
      return sec.related.filter((k) => SECTIONS[k]);
    }
    return Object.keys(SECTIONS)
      .filter((k) => k !== sectionKey)
      .slice(0, 4);
  }, [sec.related, sectionKey]);

  return (
    <div className="mk-page">
      <PageHero small photo={INFO_PHOTOS[sectionKey] || 'boardroom'} eyebrow={statusMeta.label}
        breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Resources', to: '/info' }, { name: sec.title, to: `/info/${sectionKey}` }]}
        h1={sec.title} lead={sec.tagline} primary={{ label: sec.ctaText || 'Contact Us', to: sec.ctaLink || '/contact' }} secondary={{ label: 'All Resources', to: '/info' }} />
      <Section>
        <p className="mk-prose" style={{ marginBottom: 32 }}>{sec.description}</p>
        {sec.bullets && sec.bullets.length > 0 && <><h2 className="mk-h2">What you find here</h2><CheckList items={sec.bullets} /></>}
        {sec.contactEmail && (
          <p className="mk-warning" style={{ marginTop: 32 }}><strong>Contact us directly:</strong> <a href={`mailto:${sec.contactEmail}`}>{sec.contactEmail}</a>
            {sec.contactPhone && <>, <a href={`tel:${sec.contactPhone.replace(/\s/g, '')}`}>{sec.contactPhone}</a></>}</p>
        )}
        <div style={{ marginTop: 32 }}><InfoExtra sectionKey={sectionKey} /></div>
      </Section>
      {relatedKeys.length > 0 && (
        <Section title="Explore more" alt><CardGrid items={relatedKeys.map((k) => ({ title: SECTIONS[k].title, text: SECTIONS[k].tagline, to: `/info/${k}` }))} /></Section>
      )}
    </div>
  );
};

// ============================================================
// INDEX VIEW
// ============================================================
const IndexView = () => (
  <div className="mk-page">
    <PageHero photo="training" eyebrow="Resources" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Resources', to: '/info' }]} h1="Everything About SafeTrack Pro"
      lead="Documentation, guides, compliance frameworks, security, support, and company information, all in one place."
      primary={{ label: 'Open the help centre', to: '/help-center' }} secondary={{ label: 'Contact Us', to: '/contact' }} />
    <Section><CardGrid items={Object.entries(SECTIONS).map(([k, sec]) => ({ title: sec.title, text: sec.tagline, to: `/info/${k}` }))} /></Section>
    <CtaBand title="Still have questions? Our team is ready to help, from pricing to implementation." primary={{ label: 'Contact Us', to: '/contact' }} secondary={{ label: 'Request a Demo', to: '/info/demo' }} />
  </div>
);

// ============================================================
// MAIN COMPONENT
// ============================================================
const InfoPage = () => {
  const { section } = useParams();
  const location = useLocation();

  const isValidSection = section && SECTIONS[section];

  // Scroll to top on section change (an address with #article goes to that article instead)
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, location.hash]);

  // Update document title for SEO
  useEffect(() => {
    const defaultTitle = 'Resources | SafeTrack Pro Global';
    const pageTitle = isValidSection
      ? `${SECTIONS[section].title} | SafeTrack Pro Global`
      : defaultTitle;
    document.title = pageTitle;

    // Restore previous title on unmount
    return () => {
      document.title = defaultTitle;
    };
  }, [section, isValidSection]);

  // Update meta description for SEO
  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    const defaultDesc = 'AI-powered HSE, environmental, and compliance platform.';
    const desc = isValidSection ? SECTIONS[section].description : defaultDesc;

    if (metaDesc) {
      const original = metaDesc.getAttribute('content');
      metaDesc.setAttribute('content', desc);
      return () => {
        metaDesc.setAttribute('content', original || defaultDesc);
      };
    }
  }, [section, isValidSection]);

  return (
    <div
      className="info-page"
      style={{
        background: '#f8f9fa',
        minHeight: '70vh'
      }}
    >
      {isValidSection ? <SectionView sectionKey={section} /> : <IndexView />}
    </div>
  );
};

export default InfoPage;
