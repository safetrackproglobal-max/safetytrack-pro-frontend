// The hospital system now runs on its own site with separate, two-factor hospital accounts (patient data never opens
// with a SafeTrack HSE login).
import React from 'react';
import { Button, Card, Result } from 'antd';
import { MedicineBoxOutlined } from '@ant-design/icons';

export const HOSPITAL_URL = 'https://hospital.safetrackproglobal.com';

export default function HospitalMoved() {
  return (
    <Card style={{ maxWidth: 720, margin: '40px auto', borderRadius: 16 }}>
      <Result icon={<MedicineBoxOutlined style={{ color: '#0b5cab' }} />} title="The hospital system has its own site"
        subTitle="To protect patient data, hospitals use SafeTrack Hospital with separate accounts and two-factor sign-in for every user. Your SafeTrack HSE login does not open patient records."
        extra={[<Button key="go" type="primary" href={HOSPITAL_URL} target="_blank" rel="noopener noreferrer">Go to SafeTrack Hospital</Button>,
          <Button key="new" href={`${HOSPITAL_URL}/signup`} target="_blank" rel="noopener noreferrer">Create a hospital account</Button>]} />
    </Card>
  );
}
