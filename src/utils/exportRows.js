// One Excel file from plain rows. sheets: [{ name, rows: [{ column: value }] }]. Empty sheets are left out; returns false when nothing was left.
export async function exportRows(file, sheets) {
  const full = sheets.filter((s) => s.rows && s.rows.length);
  if (!full.length) return false;
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  full.forEach((s) => {
    const rows = s.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v !== null && typeof v === 'object' ? JSON.stringify(v) : v])));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0]).map((k) => ({ wch: Math.min(60, Math.max(k.length, ...rows.slice(0, 200).map((r) => String(r[k] ?? '').length)) + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  });
  XLSX.writeFile(wb, `${file}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  return true;
}
// { total_documents: 4 } -> [{ Measure: 'total documents', Value: 4 }]
export const measures = (o) => Object.entries(o || {}).filter(([, v]) => v !== null && typeof v !== 'object').map(([k, v]) => ({ Measure: k.replace(/_/g, ' '), Value: v }));
