import React, { useEffect, useState } from 'react';
import './youtube-lite.css';

// Click-to-play YouTube: only the thumbnail loads until someone presses play, then the privacy-enhanced
// (youtube-nocookie) player replaces it. Used on the home page and on product pages. poster = our own photo instead of the YouTube picture.
export default function YouTubeLite({ id, title, lang, poster, className = '' }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(false); }, [id]);
  return (
    <div className={`yt-lite ${className}`}>
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${lang ? `&hl=${lang}&cc_lang_pref=${lang}` : ''}`} title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play video: ${title}`}>
          <img src={poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" width="480" height="360" />
          <span className="yt-lite-play" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
