// A store can have both a public listing and a staff-only listing with
// the same formula and name. Preserve the public identity and keep staff
// variants out of the consumer index even if their URL slug is encoded.
export function employeeOffer(row) {
  if (row?.id === 'lookup:wellage:1943') return true;
  const labels = [row?.name, row?.officialUrl, ...(Array.isArray(row?.aliases) ? row.aliases : [])];
  return labels.some(value => {
    if (typeof value !== 'string') return false;
    let label = value;
    try { label = decodeURIComponent(label); } catch { /* Check the original text too. */ }
    const normalized = label.normalize('NFKC').replace(/[\s_+·-]+/gu,'').toLowerCase();
    return /임직원|직원전용|사내전용|임직원몰|직원할인|staffonly|employees?only/.test(normalized);
  });
}
