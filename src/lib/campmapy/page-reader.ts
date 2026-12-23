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
async function readViaJina(url: string, request: typeof fetch) {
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

const browserHeaders = {
 'User-Agent': readerHeaders['X-User-Agent'],
 Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
 'Accept-Language': '*',
};
const privateIp = /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|198\.1[89]\.|(22[4-9]|2[3-5]\d)\.)|^(::|f[cd]|fe[89a-f]|ff|64:ff9b|2002:)/i;

/** Confere no DNS público se o domínio aponta apenas para endereços públicos. */
export async function isPublicHost(host: string, request: typeof fetch = fetch) {
 const answers = await Promise.all(['A', 'AAAA'].map(async type => {
  const response = await request(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, { headers: { Accept: 'application/dns-json' }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Falha na consulta de DNS.');
  const data = await response.json() as { Answer?: { type: number; data: string }[] };
  return (data.Answer ?? []).filter(a => a.type === 1 || a.type === 28).map(a => a.data);
 }));
 const ips = answers.flat();
 return ips.length > 0 && !ips.some(ip => privateIp.test(ip));
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text: string) => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
 if (code[0] !== '#') return entities[code.toLowerCase()] ?? match;
 const n = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
 return n <= 0x10ffff ? String.fromCodePoint(n) : match;
});

/** Extrai texto limpo, preservando os links (usados nos sitelinks). */
export function htmlToText(html: string, base: string) {
 const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
 const description = html.match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*content=(["'])([\s\S]*?)\1/i)?.[2] ?? '';
 const body = html
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(script|style|noscript|svg|template|head|iframe)\b[\s\S]*?<\/\1\s*>/gi, ' ')
  .replace(/<a\b[^>]*?\shref=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => {
   try { const link = new URL(decode(href), base); return /^https?:$/.test(link.protocol) ? ` ${label} (${link.href}) ` : ` ${label} `; }
   catch { return ` ${label} `; }
  })
  .replace(/<\/?(p|div|section|article|header|footer|main|li|ul|ol|h[1-6]|br|tr|table)\b[^>]*>/gi, '\n')
  .replace(/<[^>]+>/g, ' ');
 const clean = (t: string) => decode(t).replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
 const lang = html.match(/<html[^>]*\slang=["']?([a-z]{2,3}(?:-[a-z0-9]{2,4})?)/i)?.[1] ?? '';
 return { lang, title: clean(title), description: clean(description), body: clean(body) };
}

async function readText(response: Response, limit: number) {
 const reader = response.body?.getReader();
 if (!reader) return '';
 const charset = response.headers.get('content-type')?.match(/charset=["']?([\w-]+)/i)?.[1];
 let decoder: TextDecoder;
 try { decoder = new TextDecoder(charset ?? 'utf-8'); } catch { decoder = new TextDecoder(); }
 let text = '';
 while (true) {
  const chunk = await reader.read(); if (chunk.done) break;
  text += decoder.decode(chunk.value, { stream: true });
  if (text.length > limit) { await reader.cancel(); break; }
 }
 return text;
}

async function readDirect(start: string, request: typeof fetch, checkHost: (host: string) => Promise<boolean>) {
 let url = start;
 const signal = AbortSignal.timeout(12000);
 // Redirecionamentos são seguidos manualmente para validar cada destino.
 for (let hop = 0; hop <= 5; hop++) {
  if (!await checkHost(new URL(url).hostname)) throw new Error('Destino não público.');
  const response = await request(url, { headers: browserHeaders, redirect: 'manual', signal });
  if (response.status >= 300 && response.status < 400) {
   const location = response.headers.get('location');
   if (!location) throw new Error('Redirecionamento sem destino.');
   url = validatePublicUrl(new URL(location, url).href);
   continue;
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (!/text\/(html|plain)|xhtml/i.test(response.headers.get('content-type') ?? '')) throw new Error('Conteúdo não textual.');
  const page = htmlToText(await readText(response, 1_500_000), url);
  if (page.body.length < 300 || blockedPage(page.title) || blockedPage(page.body)) throw new Error('Página protegida ou sem texto suficiente.');
  const content = `Title: ${page.title}\nURL Source: ${url}\nDescription: ${page.description}${page.lang ? `\nPage-Language: ${page.lang}` : ''}\n\n${page.body}`;
  return { content: content.slice(0, 45000), destination: url, source: 'Leitura direta da página pública, sem execução de JavaScript.' };
 }
 throw new Error('Redirecionamentos em excesso.');
}

export async function readPublicPage(value: string, request: typeof fetch = fetch, checkHost: (host: string) => Promise<boolean> = host => isPublicHost(host, request)) {
 const url = validatePublicUrl(value);
 try {
  return await readDirect(url, request, checkHost);
 } catch (error) {
  console.warn('Direct page read failed, using fallback reader', { reason: error instanceof Error ? error.message : 'unknown' });
  return readViaJina(url, request);
 }
}
