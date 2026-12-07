import { validatePublicUrl } from './campaign';
export const readerHeaders = {
 Accept: 'text/plain',
 'X-No-Cache': 'true',
 'X-Engine': 'curl',
 'X-User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
 'X-Robots-Txt': 'CampMapy',
};
export function blockedPage(text: string) {
 // A mention of CAPTCHA or Cloudflare in a legitimate offer is not itself an access denial.
 return /^(?:Title:\s*)?(?:Access Denied|Just a moment|Attention Required|Forbidden|Verify you are human)[^\n]*$/im.test(text.slice(0, 1000));
}
export async function readPublicPage(value: string, request: typeof fetch = fetch) {
 const url = validatePublicUrl(value);
 const response = await request(`https://r.jina.ai/${url}`, { headers: readerHeaders });
 if (!response.ok) {
  console.error('Public page reader failed', { status: response.status });
  throw new Error(response.status === 429
   ? 'O serviço de leitura atingiu o limite de requisições (429). Aguarde antes de tentar novamente ou cole o conteúdo manualmente.'
   : `Não foi possível ler a página pública (HTTP ${response.status}). O site ou o serviço de leitura restringiu o acesso. Cole o conteúdo manualmente; não contornamos CAPTCHA ou autenticação.`);
 }
 const reader = response.body?.getReader();
 if (!reader) throw new Error('A página não retornou conteúdo.');
 const decoder = new TextDecoder(); let text = '';
 while (true) {
  const chunk = await reader.read(); if (chunk.done) break;
  text += decoder.decode(chunk.value, { stream: true });
  if (text.length > 60000) { await reader.cancel(); break; }
 }
 if (text.length < 150 || blockedPage(text)) throw new Error('Página indisponível ou protegida. Use o conteúdo manual, sem contornar a proteção.');
 const source = text.match(/^URL Source:\s*(.+)$/m)?.[1]?.trim();
 return { content: text.slice(0,45000), destination: source ? validatePublicUrl(source) : url, source: 'Leitura pública via Jina Reader. A cadeia completa de redirecionamentos não foi verificada.' };
}
