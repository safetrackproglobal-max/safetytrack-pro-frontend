import React from 'react';
import { Link } from 'react-router-dom';
import DOC_INDEX from '../../data/docLibraryIndex.json';
import { productsForDoc } from '../../data/docProductLinks';
import { PRODUCT_EXTRAS, PRODUCT_STORIES } from '../../data/productExtras';
import { PHOTOS, PRODUCT_PHOTOS } from '../../data/pagePhotos';
import Seo from '../../components/SEO';
import ExamCertificate from './ExamCertificate';
import YouTubeLite from '../../components/YouTubeLite';
import {
  SITE_URL,
  SOLUTIONS_BY_SLUG,
  INDUSTRIES_BY_SLUG,
  COMPLIANCE_PAGES,
  solutionPath,
  industryPath,
  compliancePath
} from '../../data/marketingPages';
import {
  PageHero,
  PhotoSplit,
  Section,
  CheckList,
  Steps,
  Chips,
  RelatedSolutions,
  FaqList,
  CtaBand,
  Highlights,
  buildPageJsonLd
} from './shared';

export default function SolutionPage({ slug }) {
  const base = SOLUTIONS_BY_SLUG[slug];
  const extra = PRODUCT_EXTRAS[slug];
  const page = base && extra ? { ...base, steps: base.steps && base.steps.length ? base.steps : extra.steps,
    faqs: [...(base.faqs || []), ...(extra.faqs || []).filter((f) => !(base.faqs || []).some((x) => x.q === f.q))] } : base;
  const story = PRODUCT_STORIES[slug];
  const [photoA, photoB] = (PRODUCT_PHOTOS[slug] || []).map((k) => PHOTOS[k]);
  const templates = base ? DOC_INDEX.filter((d) => productsForDoc(d).products.includes(slug)).slice(0, 6) : [];
  if (!page) return null;

  const path = solutionPath(slug);
  const breadcrumbs = [
    { name: 'Home', to: '/' },
    { name: 'Solutions', to: '/#features' },
    { name: page.name, to: path }
  ];

  const industryChips = (page.industries || [])
    .map((s) => INDUSTRIES_BY_SLUG[s])
    .filter(Boolean)
    .map((i) => ({ label: `${i.name} HSE software`, to: industryPath(i.slug) }));

  const frameworkChips = page.showFrameworks
    ? COMPLIANCE_PAGES.map((c) => ({ label: `${c.code} compliance`, to: compliancePath(c.slug) }))
    : [];

  return (
    <main className="mk-page">
      <Seo
        title={page.title}
        description={page.description}
        keywords={(page.keywords || []).join(', ') || undefined}
        canonical={`${SITE_URL}${path}`}
        jsonLd={buildPageJsonLd({
          name: page.title,
          description: page.description,
          path,
          breadcrumbs,
          faqs: page.faqs
        })}
      />

      <PageHero
        breadcrumbs={breadcrumbs}
        eyebrow={page.name}
        h1={page.h1}
        lead={page.lead}
        primary={page.cta}
        photo={photoA}
      />

      <Highlights items={page.benefits} title={`Why teams choose ${page.name}`} />

      {slug === 'csp-practice-exam' && <ExamCertificate />}

      {page.video && (
        <Section title="See it working">
          <div className="mk-video">
            <YouTubeLite id={page.video.id} title={page.video.title} poster={photoA?.src} />
            {page.video.note && <p>{page.video.note} <a href={`https://youtu.be/${page.video.id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a></p>}
          </div>
        </Section>
      )}

      <PhotoSplit title={`${page.name} capabilities`} photo={photoB} alt>
        <CheckList items={page.capabilities} />
      </PhotoSplit>

      {page.steps && page.steps.length > 0 && (
        <Section title="How it works">
          <Steps steps={page.steps} />
        </Section>
      )}

      {story && (
        <Section title="Who it is for and how it looks in practice" alt>
          <div className="mk-story" data-testid="product-story">
            <p><strong>Who it is for:</strong> {story.who}</p>
            <p><strong>An example:</strong> {story.example}</p>
          </div>
        </Section>
      )}

      {industryChips.length > 0 && (
        <Section title="Used across industries">
          <Chips items={industryChips} />
        </Section>
      )}

      {frameworkChips.length > 0 && (
        <Section title="Framework guides" alt>
          <Chips items={frameworkChips} />
        </Section>
      )}

      {page.note && (
        <section className="mk-section">
          <div className="mk-container">
            <p className="mk-note">{page.note}</p>
          </div>
        </section>
      )}

      {templates.length > 0 && (
        <Section title="Free templates for this" alt>
          <div className="mk-grid" data-testid="product-templates">{templates.map((d) => (
            <Link key={d.slug} to={`/free-safety-documents/${d.slug}`} className="mk-card mk-card-link-wrap"><h3>{d.title}</h3><p>{d.industry} · {d.type}</p><span className="mk-card-link">Open free template →</span></Link>
          ))}</div>
        </Section>
      )}

      <RelatedSolutions slugs={page.related || []} />
      <FaqList faqs={page.faqs} />
      <CtaBand primary={page.cta} />
    </main>
  );
}
