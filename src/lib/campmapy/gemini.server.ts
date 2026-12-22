const MODEL = 'gemini-3.8-flash';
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
 const response = await request(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
  body: JSON.stringify({
   systemInstruction: { parts: [{ text: system }] },
   contents: [{ role: 'user', parts: [{ text: user }] }],
   generationConfig: { responseMimeType: 'application/json', responseJsonSchema: toGeminiSchema(schema) },
  }),
  signal: AbortSignal.timeout(120000),
 });
 if (!response.ok) {
  console.error('Gemini request failed', { status: response.status, detail: (await response.text()).slice(0, 500) });
  if (response.status === 429) throw new Error('Limite gratuito do Gemini atingido. Aguarde e tente novamente.');
  throw new Error(`O Gemini recusou a solicitação (HTTP ${response.status}). Verifique a GEMINI_API_KEY. Seu conteúdo foi preservado.`);
 }
 const data = await response.json() as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
 const candidate = data.candidates?.[0];
 const text = candidate?.content?.parts?.filter(p => !p.thought).map(p => p.text ?? '').join('') ?? '';
 if (candidate?.finishReason !== 'STOP' || !text) throw new Error('A análise não foi concluída. Seu conteúdo foi preservado.');
 return JSON.parse(text);
}
