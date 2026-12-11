// Shown instead of a company tool when the signed-in person has no company account.
import React from 'react';
import { Button, Modal, Result } from 'antd';
import { BankOutlined, MailOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { COMPANY_REQUIRED_TEXT, COMPANY_REQUIRED_TITLE, SUPPORT_EMAIL } from '../constants/companyAccess';

export default function CompanyRequired() {
  return (
    <Result
      data-testid="company-required"
      icon={<BankOutlined style={{ color: '#1677ff' }} />}
      title={COMPANY_REQUIRED_TITLE}
      subTitle={<span>{COMPANY_REQUIRED_TEXT} Already have a personal account and want it moved into a company? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</span>}
      extra={[
        <Link key="r" to="/signup?type=admin"><Button type="primary" icon={<BankOutlined />}>Register as a company</Button></Link>,
        <a key="m" href={`mailto:${SUPPORT_EMAIL}?subject=Company%20account`}><Button icon={<MailOutlined />}>Contact the SafeTrack Pro team</Button></a>,
        <Link key="h" to="/help?topic=company-account"><Button type="link">How company accounts work</Button></Link>,
      ]}
    />
  );
}

let lastShown = 0;
export function showCompanyRequired(history) {
  if (Date.now() - lastShown < 4000) return;
  lastShown = Date.now();
  const m = Modal.confirm({
    title: COMPANY_REQUIRED_TITLE,
    icon: <BankOutlined style={{ color: '#1677ff' }} />,
    content: <span>{COMPANY_REQUIRED_TEXT} Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</span>,
    okText: 'Register as a company',
    cancelText: 'Close',
    onOk: () => { m.destroy(); if (history) history.push('/signup?type=admin'); else window.location.assign('/signup?type=admin'); },
  });
}
