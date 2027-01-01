import React from 'react';
import { Link } from 'react-router-dom';
import { CERT_TITLE, CERT_LEAD, CERT_STEPS, CERT_PLAN, CERT_LIMIT, CERT_SAMPLE_ALT, CERT_QR_PATH, CERT_QR_SIZE } from '../../data/examCertificate';
import './marketing.css';

export function SampleCertificate() {
  return (
    <div className="mk-cert" role="img" aria-label={CERT_SAMPLE_ALT} data-testid="sample-certificate">
      <div className="mk-cert-in" aria-hidden="true">
        <span className="mk-cert-mark">Sample</span>
        <small>SafeTrack Pro Global</small>
        <strong className="mk-cert-h">Certificate of completion</strong>
        <small>Presented to</small>
        <span className="mk-cert-name">Your name here</span>
        <small>for passing the Safety Professional Practice Exam</small>
        <span className="mk-cert-band">Gold level</span>
        <div className="mk-cert-row">
          <span><b>Score</b>86%</span>
          <span><b>Date</b>Day you pass</span>
          <span><b>Certificate ID</b>STP-SAMPLE</span>
          <svg viewBox={`0 0 ${CERT_QR_SIZE} ${CERT_QR_SIZE}`} width="74" height="74" shapeRendering="crispEdges"><path d={CERT_QR_PATH} fill="#0c2340" /></svg>
        </div>
        <small>Practice exam. Not an accredited certification.</small>
      </div>
    </div>
  );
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
