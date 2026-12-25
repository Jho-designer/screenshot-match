// Se um modelo estiver sobrecarregado, tenta o próximo da lista.
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.1-flash-lite'];
// O Gemini aceita só parte do JSON Schema; os limites continuam validados pelo zod.
const unsupported = new Set(['$schema', 'maxLength', 'minLength', 'pattern']);
export function toGeminiSchema(node: unknown): unknown {
 if (Array.isArray(node)) return node.map(toGeminiSchema);
 if (!node || typeof node !== 'object') return node;
 return Object.fromEntries(Object.entries(node).flatMap(([key, value]) => {
  if (unsupported.has(key)) return [];
  // Em "properties" as chaves são nomes de campos e nunca são removidas.
  if (key === 'properties') return [[key, Object.fromEntries(Object.entries(value as object).map(([name, child]) => [name, toGeminiSchema(child)]))]];
  return [[key, toGeminiSchema(value)]];
 }));
}

export async function generateWithGemini(apiKey: string, system: string, user: string, schema: unknown, request: typeof fetch = fetch): Promise<unknown> {
 const payload = (fast: boolean) => JSON.stringify({
  systemInstruction: { parts: [{ text: system }] },
  contents: [{ role: 'user', parts: [{ text: user }] }],
  generationConfig: { responseMimeType: 'application/json', responseJsonSchema: toGeminiSchema(schema), ...(fast ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) },
 });
 let response!: Response;
 for (const model of MODELS) {
  const send = (fast: boolean) => request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
   method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body: payload(fast), signal: AbortSignal.timeout(60000),
  });
  try {
   response = await send(true);
   if (response.status === 400) response = await send(false);
  } catch (error) {
   console.error('Gemini request aborted', { model, reason: error instanceof Error ? error.name : 'unknown' });
   response = new Response('timeout', { status: 504 });
  }
  if (response.ok) break;
  console.error('Gemini request failed', { model, status: response.status, detail: (await response.text()).slice(0, 500) });
  if (![404, 429, 500, 503, 504].includes(response.status)) break;
 }
 if (!response.ok) {
  if (response.status === 429) throw new Error('Limite gratuito do Gemini atingido. Aguarde e tente novamente.');
  if (response.status >= 500) throw new Error(`O Gemini está sobrecarregado agora (HTTP ${response.status}). Tente novamente em alguns minutos. Seu conteúdo foi preservado.`);
  if (response.status === 401 || response.status === 403) throw new Error(`O Gemini recusou a chave (HTTP ${response.status}). Verifique a GEMINI_API_KEY. Seu conteúdo foi preservado.`);
  throw new Error(`O Gemini recusou a solicitação (HTTP ${response.status}). Seu conteúdo foi preservado.`);
 }
 const data = await response.json() as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
 const candidate = data.candidates?.[0];
 const text = candidate?.content?.parts?.filter(p => !p.thought).map(p => p.text ?? '').join('') ?? '';
 if (candidate?.finishReason !== 'STOP' || !text) throw new Error('A análise não foi concluída. Seu conteúdo foi preservado.');
 return JSON.parse(text);
}
