// /contact: the heading with a photo, then the contact ways and the form that the footer also uses.
import React from 'react';
import ContactBrandInfo from '../components/ContactBrandInfo';
import { PageHero } from './marketing/shared';

export default function ContactPage() {
  return (
    <div>
      <div className="mk-page">
        <PageHero small actions={false} photo="boardroom" eyebrow="Talk to us" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Contact', to: '/contact' }]}
          h1="Contact Us" lead="Write, call or use WhatsApp. We answer as soon as we can." />
      </div>
      <ContactBrandInfo ownHeading={false} />
    </div>
  );
}
