// A heading with a long list under it. On a phone the list is closed until the heading is pressed; on wider screens it is always open.
// The list stays in the page either way, so links and search engines still find it.
import React, { useEffect, useId, useState } from 'react';
import './Fold.css';

const QUERY = '(max-width: 767px)';
const usePhone = () => {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(QUERY).matches);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const m = window.matchMedia(QUERY); const on = () => setPhone(m.matches);
    if (!m.addEventListener) return undefined;
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
};

export default function Fold({ title, as: H = 'h3', className = '', headingClass = '', count, start = false, children }) {
  const phone = usePhone(); const [open, setOpen] = useState(start); const id = useId();
  return (
    <div className={`fold ${className}`.trim()}>
      <H className={headingClass || undefined}>
        {phone ? <button type="button" className="fold-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span>{title}{count ? <small> ({count})</small> : null}</span><i aria-hidden="true" /></button> : title}
      </H>
      <div id={id} className="fold-body" hidden={phone && !open}>{children}</div>
    </div>
  );
}
