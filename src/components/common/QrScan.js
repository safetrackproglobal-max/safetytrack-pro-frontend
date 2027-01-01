// Reads a QR code with the camera or from a picture. The picture stays on the device.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Modal, Spin } from 'antd';

export default function QrScan({ open, title = 'Scan the QR code', onText, onClose }) {
  const video = useRef(null); const [bad, setBad] = useState(''); const [ready, setReady] = useState(false);
  const found = useRef(onText); found.current = onText;
  useEffect(() => {
    if (!open) return undefined;
    let on = true; let stream = null; let timer = null; setBad(''); setReady(false);
    (async () => {
      try {
        const jsQR = (await import('jsqr')).default;
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!on) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = video.current; v.srcObject = stream; await v.play(); setReady(true);
        const c = document.createElement('canvas'); const g = c.getContext('2d', { willReadFrequently: true });
        const look = () => {
          if (!on) return;
          if (v.videoWidth) {
            const k = Math.min(1, 800 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; g.drawImage(v, 0, 0, c.width, c.height);
            const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
            if (r && r.data) { found.current(r.data); return; }
          }
          timer = setTimeout(look, 250);
        };
        look();
      } catch (e) { if (on) setBad(e && e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in your browser, or choose a picture of the code.' : 'No camera was found. Choose a picture of the code.'); }
    })();
    return () => { on = false; clearTimeout(timer); if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, [open]);
  const pick = async (e) => {
    const file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
    try {
      const jsQR = (await import('jsqr')).default; const b = await createImageBitmap(file); const k = Math.min(1, 1400 / Math.max(b.width, b.height));
      const c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const g = c.getContext('2d'); g.drawImage(b, 0, 0, c.width, c.height);
      const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (r && r.data) onText(r.data); else setBad('There is no readable QR code in this picture. Try a closer one.');
    } catch (x) { setBad('This picture could not be opened.'); }
  };
  return (
    <Modal open={open} title={title} onCancel={onClose} footer={null} destroyOnClose>
      <div data-testid="qr-scan" style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
        {!bad && !ready && <Spin />}
        <video ref={video} muted playsInline aria-label="Camera picture" style={{ width: '100%', maxHeight: 360, borderRadius: 10, background: '#0f172a', display: ready && !bad ? 'block' : 'none' }} />
        {ready && !bad && <div>Hold the code in front of the camera.</div>}
        {bad && <Alert type="warning" showIcon message={bad} style={{ width: '100%' }} />}
        <label className="ant-btn ant-btn-default" style={{ display: 'inline-flex', alignItems: 'center', height: 36, padding: '0 16px', border: '1px solid #d9d9d9', borderRadius: 6, cursor: 'pointer' }}>Choose a picture<input type="file" accept="image/*" onChange={pick} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} /></label>
        <Button type="link" onClick={onClose}>Type the number instead</Button>
      </div>
    </Modal>
  );
}
