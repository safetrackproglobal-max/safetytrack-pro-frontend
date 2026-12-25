// src/components/SocialSignIn.js
// "Continue with Google / Microsoft / LinkedIn" buttons.
// The backend lists only the providers whose keys are set (GET /api/auth/oauth/providers), so a
// provider without keys never shows a dead button. Clicking leaves the app for the provider; the
// backend sends people back to /login#social=<one-time ticket> (or #social_error=<code>).
import React, { useEffect, useState } from 'react';
import api from '../services/api';
import './SocialSignIn.css';

const ICONS = {
  google: (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  microsoft: (
    <svg viewBox="0 0 21 21" width="18" height="18" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <rect width="24" height="24" rx="3" fill="#0A66C2" />
      <path fill="#fff" d="M7.1 9.4h-2.6V19h2.6V9.4zM5.8 5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM19.5 13.4c0-2.6-.6-4.2-3.6-4.2-1.4 0-2.4.8-2.8 1.5V9.4h-2.5V19h2.6v-4.8c0-1.3.2-2.5 1.8-2.5s1.6 1.5 1.6 2.6V19h2.6l.3-5.6z" />
    </svg>
  ),
};

// What people see when the provider round-trip did not end in a sign-in.
export const SOCIAL_ERRORS = {
  cancelled: 'Sign-in was cancelled. Choose an option to try again.',
  expired: 'That took too long. Please try again.',
  email_unverified: "That account didn't confirm your email address, so we can't use it to sign you in. Use your email and password instead.",
  no_email: "We couldn't get an email address from that account. Use your email and password instead.",
  use_password: 'This account signs in with email and password only.',
  unavailable: "That sign-in option isn't available right now.",
  ticket_invalid: 'That sign-in link has expired. Please try again.',
  default: "We couldn't sign you in with that account. Please try again.",
  // company single sign-on
  sso_unavailable: "Single sign-on isn't set up for that email address. Sign in with your email and password, or ask your administrator.",
  sso_domain_not_allowed: "That email isn't on one of your company's verified domains. Ask your administrator.",
  sso_account_elsewhere: 'This email already belongs to an account outside your company, so single sign-on cannot use it. Contact support.',
  sso_not_provisioned: "You don't have an account yet. Ask your administrator to add you.",
  sso_deactivated: 'Your account has been switched off by your company. Ask your administrator.',
  sso_bad_signature: "Your company's sign-in reply could not be verified. Ask your administrator to check the SSO certificate.",
  sso_expired: 'That took too long. Please try again.',
  sso_bad_state: 'Please start the sign-in again from this page.',
  sso_replay: 'Please start the sign-in again from this page.',
  sso_idp_refused: 'Your company sign-in was not completed.',
  sso_encrypted: 'Your company sends encrypted sign-in replies, which are not supported yet. Ask your administrator to turn assertion encryption off.',
  sso_test_expired: 'The test link expired. Run the test again.',
  sso_default: "Company single sign-on didn't work. Please try again or ask your administrator.",
};
export const socialError = (code) => SOCIAL_ERRORS[code] || (String(code || '').startsWith('sso_') ? SOCIAL_ERRORS.sso_default : SOCIAL_ERRORS.default);

export const SOCIAL_SIGNUP_KEY = 'socialSignup';

let cached = null; // one request per page load

export default function SocialSignIn({ accountType = 'user', disabled = false, verb = 'Continue', divider = '' }) {
  const [providers, setProviders] = useState(cached || []);
  const [leaving, setLeaving] = useState('');

  useEffect(() => {
    let alive = true;
    if (cached) return undefined;
    api.get('/auth/oauth/providers', { validateStatus: () => true })
      .then((r) => {
        const list = Array.isArray(r?.data?.providers) ? r.data.providers : [];
        cached = list;
        if (alive) setProviders(list);
      })
      .catch(() => { /* no buttons is fine: email sign-in still works */ });
    return () => { alive = false; };
  }, []);

  if (!providers.length) return null;

  const go = (p) => {
    setLeaving(p.id);
    const q = new URLSearchParams({ origin: window.location.origin });
    if (accountType === 'admin') q.set('type', 'admin');
    window.location.assign(`${p.start_url}?${q.toString()}`);
  };

  return (
    <div className="ssi" role="group" aria-label="Sign in with another account">
      {providers.map((p) => (
        <button key={p.id} type="button" className={`ssi-btn ssi-${p.id}`} disabled={disabled || !!leaving}
          onClick={() => go(p)}>
          <span className="ssi-icon">{ICONS[p.id] || null}</span>
          <span className="ssi-label">{leaving === p.id ? 'Opening…' : `${verb} with ${p.label}`}</span>
        </button>
      ))}
      {divider ? <div className="ssi-or">{divider}</div> : null}
    </div>
  );
}
