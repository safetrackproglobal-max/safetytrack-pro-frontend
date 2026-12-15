// Offline QR: the safety summary of one sheet is written INTO the QR code itself, so any phone camera shows it as text
// with no signal, no sign-in and nothing installed. Complements the point-of-use QR (which needs the internet).
import React, { useEffect, useState } from 'react';
import { Alert, Button, Modal, Select, Space, Spin, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import sdsService, { sdsErr } from '../../services/sdsService';

const { Paragraph, Text } = Typography;

const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default function SdsOfflineQr({ sheet, open, onClose, languages }) {
  const [lang, setLang] = useState('en');
  const [img, setImg] = useState('');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !sheet) return undefined;
    let url = ''; let live = true;
    setBusy(true); setErr('');
    Promise.all([sdsService.offlineQrPng(sheet.id, lang), sdsService.offlineQrText(sheet.id, lang)])
      .then(([blob, t]) => {
        if (!live) return;
        url = URL.createObjectURL(blob); setImg(url); setText(t?.data?.text || '');
      })
      .catch((e) => live && setErr(sdsErr(e, 'Could not make the offline QR.')))
      .finally(() => live && setBusy(false));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [open, sheet, lang]);

  const print = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Offline SDS QR</title><style>
      body{font-family:Arial,sans-serif;margin:24px} .lbl{border:2px solid #000;padding:14px;width:330px;text-align:center}
      img{width:300px;height:300px;image-rendering:pixelated} h2{margin:4px 0;font-size:18px} p{font-size:11px;margin:6px 0}
      </style></head><body><div class="lbl"><h2>${esc(sheet.product_name)}</h2><img src="${img}" alt="QR"/>
      <p><b>Scan with any phone camera. Works without internet.</b></p>
      <p>Safety summary only: the full supplier SDS is with your supervisor.</p></div>
      <script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`);
    w.document.close();
  };

  const opts = [{ value: 'en', label: 'English' }, ...Object.entries(languages || {}).map(([k, n]) => ({ value: k, label: `${n} (machine translated)` }))];
  const rtl = ['ar', 'ur', 'fa'].includes(lang);
  return (
    <Modal open={open} onCancel={onClose} width={620} destroyOnClose title={`Offline QR: ${sheet?.product_name || ''}`}
      footer={[<Button key="c" onClick={onClose}>Close</Button>,
        <Button key="p" type="primary" icon={<PrinterOutlined />} disabled={!img || busy} onClick={print}>Print the label</Button>]}>
      <Paragraph type="secondary">
        The hazards, first aid, protective equipment and emergency phone are stored inside the code. Any phone camera shows them as
        text with no signal, no sign-in and no app. Stick it on the container or the store door. Print a new one after a new revision.
      </Paragraph>
      <Space style={{ marginBottom: 12 }}>
        <Text>Language</Text>
        <Select value={lang} onChange={setLang} options={opts} style={{ minWidth: 240 }} showSearch optionFilterProp="label" virtual={false} listHeight={400} />
      </Space>
      {lang !== 'en' && <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Machine translation: check the wording with someone who speaks the language. Approved wording (Languages button) is used first." />}
      {err && <Alert type="error" showIcon message={err} />}
      <Spin spinning={busy}>
        {img && !err && (
          <Space align="start" wrap>
            <img src={img} alt="Offline QR code" width={220} height={220} style={{ imageRendering: 'pixelated', border: '1px solid #eee' }} />
            <pre data-testid="offline-qr-text" dir={rtl ? 'rtl' : undefined} style={{ whiteSpace: 'pre-wrap', fontSize: 12, maxWidth: 330, maxHeight: 260, overflow: 'auto', background: '#fafafa', padding: 8, margin: 0 }}>{text}</pre>
          </Space>
        )}
      </Spin>
    </Modal>
  );
}
