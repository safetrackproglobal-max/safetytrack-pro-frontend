// /embed/tool/<slug>: one free tool alone, for other websites to show in an iframe (the embed code is on the tool page).
// No site header, menu or help bubble. Not indexed (meta robots here + X-Robots-Tag in vercel.json); the tool page is the indexed one.
// Tells the parent page its height so the iframe can grow (optional script in the embed code).
import React, { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { FREE_TOOLS_BY_SLUG, TOOLS_PATH } from '../../data/freeTools';
import { TOOL_COMPONENTS } from '../../components/tools/Calculators';
import { SITE_URL } from '../../data/marketingPages';
import './freeTools.css';

export default function EmbedToolPage() {
  const { slug } = useParams();
  const tool = FREE_TOOLS_BY_SLUG[slug];
  const C = tool && TOOL_COMPONENTS[slug];
  const ref = useRef(null);

  useEffect(() => {
    const m = document.querySelector('meta[name="robots"]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'robots' }));
    m.setAttribute('content', 'noindex, follow');
    document.title = tool ? `${tool.name} | SafeTrack Pro` : 'SafeTrack Pro';
    document.body.classList.add('ft-embed-body');
    return () => document.body.classList.remove('ft-embed-body');
  }, [tool]);

  useEffect(() => {
    if (!ref.current || window.parent === window) return undefined;
    const send = () => window.parent.postMessage({ type: 'stp-embed-height', slug, height: Math.ceil(ref.current.getBoundingClientRect().height) + 4 }, '*');
    const ro = new ResizeObserver(send); ro.observe(ref.current); send();
    return () => ro.disconnect();
  }, [slug]);

  if (!C) {
    return <div className="ft-embed" ref={ref}><p>This tool is not available. <a href={`${SITE_URL}${TOOLS_PATH}`} target="_blank" rel="noopener">See all free safety tools</a></p></div>;
  }
  const back = `${SITE_URL}${TOOLS_PATH}/${slug}?utm_source=embed&utm_medium=widget`;
  return (
    <div className="ft-embed" ref={ref}>
      <div className="ft-embed-head">
        <strong>{tool.name}</strong>
        <span>{tool.short}</span>
      </div>
      <C />
      <div className="ft-embed-foot">
        <span>Free tool by <a href={back} target="_blank" rel="noopener">SafeTrack Pro</a>. Nothing you type is stored. A competent person should check the result.</span>
        <a href={back} target="_blank" rel="noopener">How it works and sources</a>
      </div>
    </div>
  );
}
