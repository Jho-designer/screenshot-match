import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { campaignSchema } from './campaign';
import { generateWithGemini, toGeminiSchema } from './gemini.server';

describe('Gemini provider', () => {
 it('removes unsupported keywords from the campaign schema', () => {
  const json = JSON.stringify(toGeminiSchema(z.toJSONSchema(campaignSchema)));
  expect(json).not.toMatch(/"\$schema"|"maxLength"|"minLength"/);
 });
 it('parses the JSON answer and sends the key in a header', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"ok":true}' }] } }] })));
  expect(await generateWithGemini('k', 's', 'u', {}, request)).toEqual({ ok: true });
  expect(String(request.mock.calls[0]?.[0])).not.toContain('k=');
 });
 it('explains the free tier limit', async () => {
  const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response('{}', { status: 429 }));
  await expect(generateWithGemini('k', 's', 'u', {}, request)).rejects.toThrow('Limite gratuito');
 });
 it('switches model when the first one is overloaded', async () => {
  const request = vi.fn<typeof fetch>()
   .mockResolvedValueOnce(new Response('{}', { status: 503 }))
   .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"ok":true}' }] } }] })));
  expect(await generateWithGemini('k', 's', 'u', {}, request)).toEqual({ ok: true });
  expect(String(request.mock.calls[1]?.[0])).toContain('gemini-3.8-flash');
 });
 it('tries the next model after a timeout', async () => {
  const request = vi.fn<typeof fetch>()
   .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
   .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"ok":true}' }] } }] })));
  expect(await generateWithGemini('k', 's', 'u', {}, request)).toEqual({ ok: true });
 });
});
