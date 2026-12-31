// src/pages/SignupPage.js
// One-page signup for individuals (Free) and company administrators.
//
// USER  : form -> create -> 6-digit email code -> Free plan active -> sign in (upgrade later from Billing)
// ADMIN : form -> create -> 6-digit email code -> /pending-approval (our team approves) -> sign in -> company plan
//
// Backend: POST /api/auth/register (users)   POST /api/admin/register (admins)   POST /api/verify
// Google/Microsoft/LinkedIn: /login stores {signup_token, email, name} in sessionStorage and sends new people
// here; the form then hides email + password and posts to /api/auth/oauth/complete-signup (same server rules,
// no 6-digit code because the provider already confirmed the email).
// The server checks every rule again (age, password, consents, phone); this page only helps people get it right first time.
import React, { useState, useEffect, useRef } from 'react';
import { Form, Input, Button, Select, Alert, Checkbox, message } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined, PhoneOutlined, BankOutlined, CheckCircleFilled, CheckOutlined } from '@ant-design/icons';
import { Link, useHistory, useLocation } from 'react-router-dom';

import VerificationModal from '../components/VerificationModal';
import SocialSignIn, { SOCIAL_SIGNUP_KEY } from '../components/SocialSignIn';
import { useLanguage } from '../context/LanguageContext';
import api from '../services/api';
import { track, errorCategory } from '../services/tracker';
import { POLICY_VERSIONS, MIN_AGE, MINOR_AGE_FLOOR, PASSWORD_RULES, passwordValidator, INDUSTRY_OPTIONS } from '../constants/accountFlow';
import { COUNTRY_NAMES } from '../constants/countries';
import './SignupPage.css';

const SIGNUP_PHONE_PATTERN = /^[+\d\s()-]{7,20}$/; // same rule as backend _clean_phone (VARCHAR 20)
const STATE_KEY = 'signupState2';

const readSocial = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem(SOCIAL_SIGNUP_KEY) || 'null');
    return s && s.signup_token && s.email ? s : null;
  } catch (e) { return null; }
};

const getAge = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  return age;
};

const NEXT = {
  user: ['Fill in this form', 'Enter the 6-digit code we email you', 'Sign in. The Free plan starts straight away'],
  admin: ['Fill in this form', 'Enter the 6-digit code we email you', 'Our team approves your company, usually within 24 hours', 'Sign in, choose your company plan and add your people'],
};
// After Google/Microsoft/LinkedIn the email is already confirmed: no code step.
const NEXT_SOCIAL = {
  user: ['Fill in this form', 'You are signed in straight away on the Free plan'],
  admin: ['Fill in this form', 'Our team approves your company, usually within 24 hours', 'Sign in, choose your company plan and add your people'],
};
const GETS = {
  user: ['Incident and near-miss reporting', 'Risk assessments and toolbox talks', 'Lift planning in 2D and 3D', 'Free safety documents with your logo', 'Upgrade any time from Billing'],
  admin: ['One workspace for all your sites', 'Add employees and contractors', 'Permits, inspections, CAPA and audit pack', 'Company-wide dashboards and analytics'],
};

function SignupPage() {
  const history = useHistory();
  const location = useLocation();
  const initialType = new URLSearchParams(location.search).get('type') === 'admin' ? 'admin' : 'user';
  const { currentLanguage } = useLanguage();
  const [form] = Form.useForm();

  const [userType, setUserType] = useState(initialType);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const startedRef = useRef(false);
  useEffect(() => { track('signup_view'); }, []);
  useEffect(() => { if (error) track('signup_error', { x: errorCategory(error) }); }, [error]);
  const onFirstInput = () => { if (!startedRef.current) { startedRef.current = true; track('signup_start'); } };
  const [isMinor, setIsMinor] = useState(false);
  const [password, setPassword] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');   // account created, waiting for the email code
  const [showVerification, setShowVerification] = useState(false);
  const doneRef = useRef(false);
  const [social, setSocial] = useState(readSocial); // finishing sign-up after Google/Microsoft/LinkedIn

  const isAdmin = userType === 'admin';

  const dropSocial = () => {
    try { sessionStorage.removeItem(SOCIAL_SIGNUP_KEY); } catch (e) { /* ignore */ }
    setSocial(null);
  };

  // A refresh after the account was created should bring the code box back, not a blank form.
  useEffect(() => {
    if (readSocial()) return; // finishing a Google/Microsoft/LinkedIn sign-up instead
    try {
      const s = JSON.parse(sessionStorage.getItem(STATE_KEY) || 'null');
      if (s && s.email) {
        setUserType(s.userType === 'admin' ? 'admin' : 'user');
        setPendingEmail(s.email);
        setShowVerification(true);
      }
    } catch (e) { /* storage blocked or bad data: start fresh */ }
  }, []);

  const remember = (email, type) => {
    try { sessionStorage.setItem(STATE_KEY, JSON.stringify({ email, userType: type })); } catch (e) { /* ignore */ }
  };
  const forget = () => {
    doneRef.current = true;
    try { sessionStorage.removeItem(STATE_KEY); sessionStorage.removeItem('signupState'); } catch (e) { /* ignore */ }
  };

  const switchType = (t) => {
    if (t === userType) return;
    setUserType(t);
    setError('');
    history.replace(t === 'admin' ? '/signup?type=admin' : '/signup');
  };

  const handleSubmit = async (v) => {
    setError('');
    if (honeypot) { setError('Registration failed. Please try again.'); return; }
    track('signup_submit');
    const email = social ? social.email : v.email.toLowerCase().trim();
    const payload = {
      name: v.name.trim(),
      email,
      password: v.password,
      phone: (v.phone || '').trim(),
      country: v.country || '',
      role: isAdmin ? 'Company Admin' : '',
      preferred_language: currentLanguage || 'en',
      user_type: userType,
      company_name: (v.companyName || '').trim(),
      employee_count: parseInt(v.employeeCount, 10) || 0,
      industry: v.industry || 'Other',
      date_of_birth: v.dateOfBirth,
      guardian_email: isMinor && !isAdmin ? v.guardianEmail : null,
      // One tick covers Terms, Privacy and electronic notices; the wording next to the box says so.
      terms_version: POLICY_VERSIONS.TERMS,
      terms_accepted: true,
      privacy_version: POLICY_VERSIONS.PRIVACY,
      privacy_accepted: true,
      e_consent: true,
      marketing_consent: v.marketingConsent === true,
      dpa_version: isAdmin ? POLICY_VERSIONS.DPA : null,
      dpa_accepted: isAdmin ? true : null,
      baa_version: isAdmin ? POLICY_VERSIONS.BAA : null,
      baa_accepted: isAdmin ? true : null,
      honeypot,
      plan: isAdmin ? 'enterprise' : 'free',
      subscription_plan: isAdmin ? 'enterprise' : 'free',
    };

    setLoading(true);
    if (social) {
      await finishSocialSignup(payload);
      return;
    }
    try {
      const res = await api.post(isAdmin ? '/admin/register' : '/auth/register', payload, { validateStatus: () => true });
      const data = res.data || {};
      if (res.status === 201 || (res.status === 200 && data.success)) {
        form.setFieldsValue({ password: undefined });
        setPassword('');
        if (data.stage === 'needs_guardian_consent') {
          forget();
          message.info('Account created. Your parent or guardian must approve it before you can sign in.');
          history.push('/pending-approval?status=guardian');
          return;
        }
        setPendingEmail(email);
        remember(email, userType);
        setShowVerification(true);
        return;
      }
      if (res.status === 409 && /version/i.test(data.error || '')) {
        setError('Our terms were just updated. Please reload the page and try again.');
      } else {
        setError(data.error || data.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Google/Microsoft/LinkedIn: the server takes the email from the provider and sets no password.
  const finishSocialSignup = async (payload) => {
    const { email: _e, password: _p, ...rest } = payload;
    try {
      const res = await api.post('/auth/oauth/complete-signup', { ...rest, signup_token: social.signup_token },
        { validateStatus: () => true });
      const data = res.data || {};
      if (res.status === 201 && data.success) {
        dropSocial();
        forget();
        if (data.stage === 'social_ready' && data.ticket) {
          history.push(`/login#social=${encodeURIComponent(data.ticket)}`); // signs them straight in
          return;
        }
        if (data.stage === 'needs_guardian_consent') {
          message.info(data.message);
          history.push('/pending-approval?status=guardian');
          return;
        }
        history.push('/pending-approval');
        return;
      }
      if (data.code === 'signup_expired') {
        dropSocial();
        setError(data.error);
      } else if (data.code === 'EMAIL_EXISTS') {
        dropSocial();
        setError('An account with this email already exists. Sign in instead.');
      } else if (res.status === 409 && /version/i.test(data.error || '')) {
        setError('Our terms were just updated. Please reload the page and try again.');
      } else {
        setError(data.error || data.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = (data = {}) => {
    setShowVerification(false);
    forget();
    if (isAdmin || data.stage === 'needs_approval') { history.push('/pending-approval'); return; }
    if (data.stage === 'needs_guardian_consent') { history.push('/pending-approval?status=guardian'); return; }
    message.success('Email verified. Your Free plan is active. Sign in to open your dashboard.');
    history.push('/login');
  };

  const pwOk = PASSWORD_RULES.map((r) => ({ ...r, ok: r.test(password) }));

  return (
    <div className="su">
      <div className="su-wrap">
        <aside className="su-side" aria-label="What happens next">
          <h1>{isAdmin ? 'Register your company' : 'Create your free account'}</h1>
          <p className="su-sub">{isAdmin ? 'Run safety for your whole team in one place.' : 'For safety, health and quality professionals. No card needed.'}</p>
          <h2>What you get</h2>
          <ul className="su-gets">{GETS[userType].map((g) => <li key={g}><CheckOutlined aria-hidden="true" />{g}</li>)}</ul>
          <h2>What happens next</h2>
          <ol className="su-next">{(social ? NEXT_SOCIAL : NEXT)[userType].map((s) => <li key={s}>{s}</li>)}</ol>
          {!isAdmin && <p className="su-note">Employees don't sign up here. Your company administrator creates your account.</p>}
        </aside>

        <main className="su-card">
          {!social && (
            <div className="su-mhead">
              <p className="su-mtitle">{isAdmin ? 'Register your company' : 'Create your free account'}</p>
              <p>{isAdmin ? 'Our team checks each company, usually within 24 hours.' : 'Includes 14 days of Pro. No card needed.'}</p>
            </div>)}
          <div className="su-switch" role="radiogroup" aria-label="Who is this account for?">
            <button type="button" role="radio" aria-checked={!isAdmin} className={!isAdmin ? 'on' : ''} onClick={() => switchType('user')}>
              <UserOutlined aria-hidden="true" /> Just me <small>Free</small>
            </button>
            <button type="button" role="radio" aria-checked={isAdmin} className={isAdmin ? 'on' : ''} onClick={() => switchType('admin')}>
              <BankOutlined aria-hidden="true" /> My company <small>Enterprise</small>
            </button>
          </div>

          {pendingEmail && !showVerification ? (
            <Alert type="info" showIcon className="su-alert"
              message="Your account is created. Verify your email to continue."
              description={`We sent a 6-digit code to ${pendingEmail}.`}
              action={<Button type="primary" onClick={() => setShowVerification(true)}>Enter code</Button>} />
          ) : null}

          {social ? (
            <div className="su-social" role="status">
              <p><strong>Signing up with {social.provider_label}</strong> as {social.email}</p>
              <p className="su-social-sub">Your email is already confirmed, so there is no code to enter.
                Add the details below to finish.</p>
              <button type="button" className="su-linkbtn" onClick={dropSocial}>Use a different sign-up method</button>
            </div>
          ) : (
            <SocialSignIn accountType={userType} verb="Sign up" disabled={loading}
              divider={isAdmin ? 'or register with your work email' : 'or sign up with email'} />
          )}

          <Form form={form} layout="vertical" requiredMark={false} onFinish={handleSubmit}
            initialValues={social ? { name: social.name || undefined } : undefined}
            onFinishFailed={() => setError('')} onValuesChange={onFirstInput} scrollToFirstError size="large" className="su-form">
            {/* Honeypot: bots fill it, people never see it.
                NOTE: do not name/id this like a real field (e.g. "company_url", "website", "url") and
                do not rely on autoComplete="off" alone — Chrome/Edge/password managers ignore both and
                will silently autofill a visually-hidden-but-present field, which blocks real signups.
                display:none in CSS + a nonsense autoComplete value is what actually keeps it empty. */}
            <div className="su-hp" aria-hidden="true" style={{ display: 'none' }}>
              <label htmlFor="hp_signup_extra_field_x7">Leave this field empty</label>
              <input
                id="hp_signup_extra_field_x7"
                name="signup_extra_field_x7"
                tabIndex={-1}
                autoComplete="nope"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {isAdmin && (
              <Form.Item name="companyName" label="Company name" rules={[{ required: true, whitespace: true, message: 'Enter your company name' }]}>
                <Input prefix={<BankOutlined />} autoComplete="organization" placeholder="e.g. Gulf Drilling Services" />
              </Form.Item>
            )}

            <Form.Item name="name" label="Full name" rules={[{ required: true, whitespace: true, message: 'Enter your full name' }]}>
              <Input prefix={<UserOutlined />} autoComplete="name" />
            </Form.Item>

            {!social && (<>
            <Form.Item name="email" label={isAdmin ? 'Work email' : 'Email'}
              rules={[{ required: true, message: 'Enter your email' }, { type: 'email', message: 'Enter a valid email' }]}>
              <Input prefix={<MailOutlined />} autoComplete="email" inputMode="email" placeholder="you@example.com" />
            </Form.Item>

            <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Create a password' }, { validator: passwordValidator }]}>
              <Input.Password prefix={<LockOutlined />} autoComplete="new-password" onChange={(e) => setPassword(e.target.value)} />
            </Form.Item>
            <ul className="su-pw" aria-label="Password rules">
              {pwOk.map((r) => <li key={r.id} className={r.ok ? 'ok' : ''}>{r.ok ? <CheckCircleFilled aria-hidden="true" /> : <span className="dot" aria-hidden="true" />}{r.label}</li>)}
            </ul>
            </>)}

            <div className="su-row">
              <Form.Item name="country" label="Country" rules={[{ required: true, message: 'Choose your country' }]}>
                <Select showSearch placeholder="Choose" optionFilterProp="label" autoComplete="country-name"
                  options={COUNTRY_NAMES.map((c) => ({ value: c, label: c }))} />
              </Form.Item>
              <Form.Item name="dateOfBirth" label="Date of birth"
                rules={[{ required: true, message: 'Enter your date of birth' }, {
                  validator: (_, v) => {
                    if (!v) return Promise.resolve();
                    const age = getAge(v);
                    if (age === null || age > 120) return Promise.reject(new Error('Enter a valid date'));
                    if (age < MINOR_AGE_FLOOR) return Promise.reject(new Error(`You must be at least ${MINOR_AGE_FLOOR}`));
                    if (isAdmin && age < MIN_AGE) return Promise.reject(new Error(`Company administrators must be at least ${MIN_AGE}`));
                    return Promise.resolve();
                  }
                }]}>
                <Input type="date" max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => { const a = getAge(e.target.value); setIsMinor(a !== null && a < MIN_AGE); }} />
              </Form.Item>
            </div>

            {isMinor && !isAdmin && (
              <Form.Item name="guardianEmail" label="Parent or guardian email"
                extra={`You are under ${MIN_AGE}, so a parent or guardian must approve your account before you can sign in.`}
                rules={[{ required: true, message: 'Enter a parent or guardian email' }, { type: 'email', message: 'Enter a valid email' },
                  { validator: (_, v) => (v && v.toLowerCase() === (social ? social.email : (form.getFieldValue('email') || '')).toLowerCase()
                    ? Promise.reject(new Error('Use a different email from your own')) : Promise.resolve()) }]}>
                <Input prefix={<MailOutlined />} />
              </Form.Item>
            )}

            {isAdmin && (
              <>
                <div className="su-row">
                  <Form.Item name="phone" label="Phone" rules={[{ required: true, message: 'Enter a phone number' },
                    { pattern: SIGNUP_PHONE_PATTERN, message: 'Digits, spaces, + ( ) - only (7 to 20 characters)' }]}>
                    <Input prefix={<PhoneOutlined />} autoComplete="tel" inputMode="tel" placeholder="+974 5555 1234" />
                  </Form.Item>
                  <Form.Item name="industry" label="Industry" rules={[{ required: true, message: 'Choose your industry' }]}>
                    <Select placeholder="Choose" showSearch optionFilterProp="label" options={INDUSTRY_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
                  </Form.Item>
                </div>
                <Form.Item name="employeeCount" label="Number of employees (optional)">
                  <Input type="number" min={1} max={1000000} placeholder="e.g. 120" />
                </Form.Item>
              </>
            )}

            <Form.Item name="termsAccepted" valuePropName="checked" className="su-check"
              rules={[{ validator: (_, v) => (v === true ? Promise.resolve() : Promise.reject(new Error('Please accept to continue'))) }]}>
              <Checkbox>
                I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms</a> and{' '}
                <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>, and to receive account
                notices and invoices by email.
              </Checkbox>
            </Form.Item>
            {isAdmin && (
              <Form.Item name="dpaAccepted" valuePropName="checked" className="su-check"
                rules={[{ validator: (_, v) => (v === true ? Promise.resolve() : Promise.reject(new Error('Needed to register a company'))) }]}>
                <Checkbox>
                  For my company, I accept the <a href="/dpa" target="_blank" rel="noopener noreferrer">Data Processing Agreement</a>
                  {' '}and, where it applies, the <a href="/baa" target="_blank" rel="noopener noreferrer">Business Associate Agreement</a>.
                </Checkbox>
              </Form.Item>
            )}
            <Form.Item name="marketingConsent" valuePropName="checked" className="su-check">
              <Checkbox>Email me product news and safety tips (optional).</Checkbox>
            </Form.Item>

            {error && <Alert type="error" showIcon message={error} className="su-alert" />}

            <Button type="primary" htmlType="submit" block loading={loading} className="su-submit">
              {isAdmin ? 'Register company' : (social ? 'Finish sign-up' : 'Create free account')}
            </Button>
            <p className="su-fine">We record when you accepted and which version. <Link to="/data-use">How we use your data</Link></p>
          </Form>

          <p className="su-login">Already have an account? <Link to="/login">Sign in</Link></p>
        </main>
      </div>

      {showVerification && pendingEmail && (
        <VerificationModal email={pendingEmail} onVerified={handleVerified} onClose={() => setShowVerification(false)} />
      )}
    </div>
  );
}

export default SignupPage;
