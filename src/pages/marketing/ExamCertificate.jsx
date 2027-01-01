import React from 'react';
import { Link } from 'react-router-dom';
import { CERT_TITLE, CERT_LEAD, CERT_STEPS, CERT_PLAN, CERT_LIMIT, CERT_SAMPLE_ALT, CERT_IMG } from '../../data/examCertificate';
import './marketing.css';

export function SampleCertificate() {
  return <img className="mk-cert" src={CERT_IMG} alt={CERT_SAMPLE_ALT} width="1000" height="1294" loading="lazy" decoding="async" data-testid="sample-certificate" />;
}

export default function ExamCertificate({ alt = false }) {
  return (
    <section className={`mk-section ${alt ? 'mk-section-alt' : ''}`} id="certificate" data-testid="exam-certificate">
      <div className="mk-container mk-split mk-cert-split">
        <div>
          <h2 className="mk-h2">{CERT_TITLE}</h2>
          <p>{CERT_LEAD}</p>
          <ol className="mk-cert-steps">
            {CERT_STEPS.map((s) => <li key={s.title}><div><b>{s.title}</b><span>{s.text}</span></div></li>)}
          </ol>
          <div className="mk-cert-go">
            <Link className="mk-btn mk-btn-primary" to="/signup">Create free account</Link>
            <Link to="/exam">I have an account: open the exam</Link>
          </div>
          <p className="mk-cert-note">{CERT_PLAN}</p>
          <p className="mk-cert-note">{CERT_LIMIT} <Link to="/csp-practice-exam/exam-guide">Read the exam and certificate guide</Link></p>
        </div>
        <SampleCertificate />
      </div>
    </section>
  );
}
