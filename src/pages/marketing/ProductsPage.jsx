// /products: every SafeTrack Pro product page, grouped (internal links for visitors and search engines).
import React from 'react';
import Seo from '../../components/SEO';
import { SITE_URL, SOLUTIONS } from '../../data/marketingPages';
import { MODULE_GROUPS } from '../../data/homeContent';
import { PageHero, RelatedSolutions, CtaBand, buildPageJsonLd } from './shared';

export const PRODUCTS_META = {
  title: 'All Safety Software Products | SafeTrack Pro',
  description: 'Every SafeTrack Pro product in one place: HSE, construction, lifting, permits, inspections, contractors, chemicals, environment, ESG and AI tools, with a page for each.',
};

export default function ProductsPage() {
  const grouped = new Set(MODULE_GROUPS.flatMap(([, s]) => s));
  const others = SOLUTIONS.map((p) => p.slug).filter((s) => !grouped.has(s));
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'All products', to: '/products' }];
  return (
    <main className="mk-page">
      <Seo title={PRODUCTS_META.title} description={PRODUCTS_META.description} canonical={`${SITE_URL}/products`}
        jsonLd={buildPageJsonLd({ name: PRODUCTS_META.title, description: PRODUCTS_META.description, path: '/products', breadcrumbs: crumbs })} />
      <PageHero photo="plant-crew" breadcrumbs={crumbs} eyebrow="Products" h1="Every SafeTrack Pro product"
        lead="One platform for safety, health, environment and quality. Pick a product to see what it does, how it works and the rules it follows." />
      {MODULE_GROUPS.map(([name, slugs]) => <RelatedSolutions key={name} slugs={slugs} title={name} />)}
      {others.length > 0 && <RelatedSolutions slugs={others} title="More tools" />}
      <CtaBand title="Start free, add what you need" primary={{ label: 'Create a free account', to: '/signup' }} secondary={{ label: 'Free safety tools', to: '/free-safety-tools' }} />
    </main>
  );
}
