import { describe, expect, it } from 'vitest';
import { demoCampaign } from './campaign';
import { googleAdsCsv, overLimit } from './ads-editor';

const record = { id: '1', name: 'Teste', affiliate_url: 'https://www.python.org/?ref=1', destination_url: '', language: 'pt-BR', created_at: '', assets: demoCampaign };

describe('Google Ads Editor file', () => {
  it('imports paused, with the affiliate link and match types', () => {
    const file = googleAdsCsv(record);
    for (const value of ['"Paused"', '"https://www.python.org/?ref=1"', '"Exact"', '"Phrase"', '"Campaign Negative Phrase"', '"Responsive search ad"']) expect(file).toContain(value);
    const sizes = file.split('\r\n').map(line => line.split('","').length);
    expect(new Set(sizes).size).toBe(1);
  });
  it('reports texts above the limit', () => {
    const assets = { ...demoCampaign, headlines: ['x'.repeat(33), ...demoCampaign.headlines.slice(1)] };
    expect(overLimit({ ...record, assets })).toContain('Título 1');
  });
});
