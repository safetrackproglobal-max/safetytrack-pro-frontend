// IP address with country, network owner and network type (data from the server: item.geo).
import React from 'react';
import { Space, Tag, Tooltip, Typography } from 'antd';

const { Text } = Typography;

export const flag = (cc) => (cc && /^[A-Za-z]{2}$/.test(cc)
  ? String.fromCodePoint(...cc.toUpperCase().split('').map((c) => 127397 + c.charCodeAt(0)))
  : '');

export const KIND = {
  hosting: { color: 'orange', text: 'Hosting / VPN', tip: 'Cloud, data-centre or VPN network: the person is probably hiding their real location.' },
  isp: { color: 'green', text: 'Home / mobile', tip: 'Ordinary home, mobile or business internet provider.' },
  private: { color: 'default', text: 'Internal', tip: 'Internal or private network address.' },
};

export function GeoTag({ geo, showOrg = true }) {
  if (!geo) return null;
  const k = KIND[geo.kind];
  return (
    <Space size={4} wrap>
      {geo.country && <Text style={{ fontSize: 12 }}>{flag(geo.cc)} {geo.country}</Text>}
      {showOrg && geo.org && <Text type="secondary" style={{ fontSize: 12 }}>{geo.org}</Text>}
      {k && geo.kind !== 'isp' && <Tooltip title={k.tip}><Tag color={k.color} style={{ marginInlineEnd: 0 }}>{k.text}</Tag></Tooltip>}
    </Space>
  );
}

export default function IpGeo({ ip, geo, showOrg = true }) {
  if (!ip) return <Text type="secondary">—</Text>;
  return (
    <Space size={6} wrap>
      <Text code style={{ fontSize: 12 }}>{ip}</Text>
      <GeoTag geo={geo} showOrg={showOrg} />
    </Space>
  );
}

export const IP_DATA_CREDIT = 'IP Geolocation by DB-IP (CC BY 4.0)';
