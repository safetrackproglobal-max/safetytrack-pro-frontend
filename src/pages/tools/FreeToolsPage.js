// Free public safety tools: /free-safety-tools (hub) and /free-safety-tools/<slug>. No account needed.
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Seo from '../../components/SEO';
import { SITE_URL } from '../../data/marketingPages';
import { TOOLS_PATH, TOOLS_HUB, FREE_TOOLS, FREE_TOOLS_BY_SLUG } from '../../data/freeTools';
import { PageHero, PagePhoto, Section, FaqList, CtaBand, buildPageJsonLd } from '../marketing/shared';
import { PHOTOS, TOOL_PHOTOS } from '../../data/pagePhotos';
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
      <Section title="Put these tools on your website" alt>
        <p className="ft-how">Every tool can be added to your own site for free: open a tool and copy the code under "Add this tool to your website".</p>
      </Section>
      <CtaBand title="Keep the results, not just the numbers"
        primary={{ label: 'Create a free account', to: '/signup' }} secondary={{ label: 'Free safety documents', to: '/free-safety-documents' }} />
    </main>
  );
};

// Embed code for other websites: the iframe shows the tool, the link under it (in the host page itself) credits the source.
export const embedCode = (tool, height = 720) => {
  const id = `stp-tool-${tool.slug}`;
  const url = `${SITE_URL}${TOOLS_PATH}/${tool.slug}`;
  return `<iframe id="${id}" src="${SITE_URL}/embed/tool/${tool.slug}" title="${tool.name}" width="100%" height="${height}" style="border:1px solid #e2e8f0;border-radius:12px;max-width:980px" loading="lazy"></iframe>
<p style="font:13px/1.4 sans-serif;margin:6px 0 0">Free <a href="${url}">${tool.name.toLowerCase()}</a> by <a href="${SITE_URL}/">SafeTrack Pro</a></p>
<script>window.addEventListener("message",function(e){if(e.origin==="${SITE_URL}"&&e.data&&e.data.type==="stp-embed-height"&&e.data.slug==="${tool.slug}"){var f=document.getElementById("${id}");if(f)f.style.height=e.data.height+"px";}});</script>`;
};

const EmbedBox = ({ tool }) => {
  const [copied, setCopied] = useState(false);
  const code = embedCode(tool);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); } catch (e) {
      const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  return (
    <Section title="Add this tool to your website">
      <p className="ft-how">Free for safety consultants, training centres, associations and company intranets. Paste this code into your page
        (in WordPress use a "Custom HTML" block). The tool runs on our server, stays up to date, and nothing your visitors type is stored.
        The short script lets the frame grow with the tool; if your site removes scripts, the tool still works at a fixed height.</p>
      <textarea className="ft-embed-code" readOnly value={code} rows={6} aria-label="Embed code" onFocus={(e) => e.target.select()} />
      <div className="ft-embed-actions">
        <button type="button" className="ft-embed-btn" onClick={copy}>{copied ? 'Copied' : 'Copy embed code'}</button>
        <a href={`/embed/tool/${tool.slug}`} target="_blank" rel="noopener noreferrer">Preview the embedded tool</a>
      </div>
    </Section>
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
      <PagePhoto photo={PHOTOS[TOOL_PHOTOS[tool.slug]]} />
      <Section title="How it works" alt>
        <p className="ft-how">{tool.how}</p>
        {tool.sources.length > 0 && (
          <ul className="ft-sources">{tool.sources.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}</ul>
        )}
        <p className="ft-note">{tool.privacy || 'Nothing you type here is stored.'} A competent person should check the result before you act on it.</p>
      </Section>
      <FaqList faqs={tool.faqs} />
      <EmbedBox tool={tool} />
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
