// Free public safety tools: /free-safety-tools (hub) and /free-safety-tools/<slug>. No account needed.
import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/SEO';
import { SITE_URL } from '../../data/marketingPages';
import { TOOLS_PATH, TOOLS_HUB, FREE_TOOLS, FREE_TOOLS_BY_SLUG } from '../../data/freeTools';
import { PageHero, Section, FaqList, CtaBand, buildPageJsonLd } from '../marketing/shared';
import { TOOL_COMPONENTS } from '../../components/tools/Calculators';
import './freeTools.css';

const Hub = () => {
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Free safety tools', to: TOOLS_PATH }];
  return (
    <main className="mk-page">
      <Seo title={TOOLS_HUB.title} description={TOOLS_HUB.description} canonical={`${SITE_URL}${TOOLS_PATH}`} keywords={TOOLS_HUB.keywords.join(', ')}
        jsonLd={buildPageJsonLd({ name: TOOLS_HUB.title, description: TOOLS_HUB.description, path: TOOLS_PATH, breadcrumbs: crumbs })} />
      <PageHero breadcrumbs={crumbs} eyebrow="Free, no sign-up" h1={TOOLS_HUB.h1} lead={TOOLS_HUB.lead} />
      <Section title="Pick a tool">
        <div className="ft-grid">
          {FREE_TOOLS.map((t) => (
            <Link key={t.slug} to={`${TOOLS_PATH}/${t.slug}`} className="ft-card">
              <strong>{t.name}</strong>
              <span>{t.short}</span>
            </Link>
          ))}
        </div>
      </Section>
      <CtaBand title="Keep the results, not just the numbers"
        primary={{ label: 'Create a free account', to: '/signup' }} secondary={{ label: 'Free safety documents', to: '/free-safety-documents' }} />
    </main>
  );
};

const ToolPage = ({ tool }) => {
  const C = TOOL_COMPONENTS[tool.slug];
  const path = `${TOOLS_PATH}/${tool.slug}`;
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Free safety tools', to: TOOLS_PATH }, { name: tool.name, to: path }];
  const others = FREE_TOOLS.filter((t) => t.slug !== tool.slug);
  return (
    <main className="mk-page">
      <Seo title={tool.title} description={tool.description} canonical={`${SITE_URL}${path}`} keywords={tool.keywords.join(', ')}
        jsonLd={buildPageJsonLd({ name: tool.title, description: tool.description, path, breadcrumbs: crumbs, faqs: tool.faqs })} />
      <PageHero breadcrumbs={crumbs} eyebrow="Free safety tool" h1={tool.h1} lead={tool.short} />
      <section className="ft-tool-wrap">
        <div className="ft-tool">{C ? <C /> : null}</div>
      </section>
      <Section title="How it works" alt>
        <p className="ft-how">{tool.how}</p>
        {tool.sources.length > 0 && (
          <ul className="ft-sources">{tool.sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}</ul>
        )}
        <p className="ft-note">{tool.privacy || 'Nothing you type here is stored.'} A competent person should check the result before you act on it.</p>
      </Section>
      <FaqList faqs={tool.faqs} />
      <Section title="More free tools">
        <div className="ft-grid">
          {others.map((t) => <Link key={t.slug} to={`${TOOLS_PATH}/${t.slug}`} className="ft-card"><strong>{t.name}</strong><span>{t.short}</span></Link>)}
        </div>
      </Section>
      <CtaBand title="Do this every day, with records"
        primary={{ label: 'Create a free account', to: '/signup' }} secondary={{ label: 'See CAPA & Audit ready', to: '/capa-software' }} />
    </main>
  );
};

const FreeToolsPage = () => {
  const { slug } = useParams();
  const tool = slug ? FREE_TOOLS_BY_SLUG[slug] : null;
  if (slug && !tool) return <Hub />;
  return tool ? <ToolPage tool={tool} /> : <Hub />;
};

export default FreeToolsPage;
