import { adsLength, limits, type RecordCampaign } from './campaign';

const headers = ['Campaign','Campaign Type','Campaign Status','Ad Group','Ad Group Status','Status','Keyword','Criterion Type','Ad type',
  ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`),
  'Final URL','Link Text','Description Line 1','Description Line 2','Callout text'];

const matchType = (match: string) => /exa/i.test(match) ? 'Exact' : /fras|phrase/i.test(match) ? 'Phrase' : 'Broad';
// Textos vindos da IA não podem virar fórmulas ao abrir em planilhas.
const safe = (value: string) => /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

export function overLimit(r: RecordCampaign) {
  const a = r.assets;
  const check = (label: string, items: string[], max: number) => items.flatMap((t, i) => adsLength(t) > max ? [`${label} ${i + 1}`] : []);
  return [...check('Título', a.headlines, limits.headlines), ...check('Descrição', a.descriptions, limits.descriptions),
    ...check('Frase de destaque', a.callouts, limits.callouts), ...check('Link do site', a.sitelinks.map(s => s.text), limits.sitelinks),
    ...check('Texto 1 do link', a.sitelinks.map(s => s.line1), limits.sitelinkDescription), ...check('Texto 2 do link', a.sitelinks.map(s => s.line2), limits.sitelinkDescription)];
}

/** Arquivo para importar no Google Ads Editor. A campanha entra pausada. */
export function googleAdsCsv(r: RecordCampaign) {
  const a = r.assets, campaign = r.name, group = a.product || r.name;
  const inGroup = { 'Ad Group': group };
  const rows: Record<string, string>[] = [
    { 'Campaign Type': 'Search', 'Campaign Status': 'Paused' },
    { ...inGroup, 'Ad Group Status': 'Enabled' },
    ...a.keywords.map(k => ({ ...inGroup, Keyword: k.text, 'Criterion Type': matchType(k.match), Status: 'Enabled' })),
    ...a.negatives.map(n => ({ Keyword: n.text, 'Criterion Type': 'Campaign Negative Phrase' })),
    { ...inGroup, 'Ad type': 'Responsive search ad', Status: 'Enabled', 'Final URL': r.affiliate_url,
      ...Object.fromEntries(a.headlines.map((t, i) => [`Headline ${i + 1}`, t])),
      ...Object.fromEntries(a.descriptions.map((t, i) => [`Description ${i + 1}`, t])) },
    ...a.sitelinks.map(s => ({ 'Link Text': s.text, 'Description Line 1': s.line1, 'Description Line 2': s.line2, 'Final URL': s.url })),
    ...a.callouts.map(t => ({ 'Callout text': t })),
  ];
  const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
  return '\uFEFF' + [headers, ...rows.map(row => headers.map(h => safe(h === 'Campaign' ? campaign : row[h] ?? '')))]
    .map(cells => cells.map(quote).join(',')).join('\r\n');
}
