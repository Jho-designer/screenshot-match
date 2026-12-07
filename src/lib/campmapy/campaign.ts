import { z } from 'zod';
export const campaignSchema = z.object({
  product: z.string(), category: z.string(), language: z.string(), summary: z.string(), offer: z.string(), audience: z.string(), conversion: z.string(),
  keywords: z.array(z.object({ text: z.string(), intent: z.string(), match: z.string(), reason: z.string() })).length(4),
  headlines: z.array(z.string()).length(15), descriptions: z.array(z.string()).length(4), callouts: z.array(z.string()).length(8),
  sitelinks: z.array(z.object({ text: z.string(), line1: z.string(), line2: z.string(), url: z.string() })).max(6),
  negatives: z.array(z.object({ text: z.string(), reason: z.string() })), strategy: z.array(z.string()),
  issues: z.array(z.object({ severity: z.enum(['warning','high','info']), title: z.string(), detail: z.string(), correction: z.string() })),
  evidence: z.array(z.object({ fact: z.string(), quote: z.string() })),
});
export type Campaign = z.infer<typeof campaignSchema>;
export type RecordCampaign = { id: string; name: string; affiliate_url: string; destination_url: string; language: string; created_at: string; assets: Campaign; demo?: boolean };
export function validatePublicUrl(value: string) {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || (url.port && !['80','443'].includes(url.port))) throw new Error('Use um link público HTTP ou HTTPS, sem credenciais.');
  if (!host.includes('.') || host.includes(':') || /^\d+[.\d]*$/.test(host) || /(^|\.)(localhost|local|internal|test|invalid|example)$/.test(host) || host.endsWith('.local') || host.endsWith('.localhost')) throw new Error('Endereços locais, internos ou IPs não são permitidos.');
  return url.href;
}
export function adsLength(text: string) { return [...text].reduce((n,c) => n + (/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u.test(c) ? 2 : 1),0); }
export const limits = { headlines: 30, descriptions: 90, callouts: 25, sitelinks: 25, sitelinkDescription: 35 };
export function quality(c: Campaign) {
  const valid = [...c.headlines.map(x=>adsLength(x)<=30), ...c.descriptions.map(x=>adsLength(x)<=90), ...c.callouts.map(x=>adsLength(x)<=25)];
  return Math.max(0, Math.round(valid.filter(Boolean).length/valid.length*100) - c.issues.filter(x=>x.severity==='high').length*15 - c.issues.filter(x=>x.severity==='warning').length*5);
}
export function exportText(r: RecordCampaign) { return `${r.name}\nLink de afiliado: ${r.affiliate_url}\nDestino: ${r.destination_url}\nIdioma: ${r.language}\n\n${Object.entries(r.assets).map(([key,value])=>`${key.toUpperCase()}\n${typeof value==='string'?value:JSON.stringify(value,null,2)}`).join('\n\n')}`; }
export function csv(r: RecordCampaign) { const rows: string[][] = [['campanha','categoria','texto'],[r.name,'affiliate_url',r.affiliate_url],[r.name,'destination_url',r.destination_url]]; for(const [k,v] of Object.entries(r.assets)) { for(const item of Array.isArray(v)?v:[v]) rows.push([r.name,k,typeof item==='string'?item:JSON.stringify(item)]); } return '\uFEFF'+rows.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n'); }
export const demoCampaign: Campaign = {
  product:'Design de Conversão',category:'Curso online',language:'pt-BR',summary:'Curso demonstrativo de design de páginas com foco em conversão. Todos os dados desta campanha são fictícios.',offer:'Curso online com aulas gravadas',audience:'Designers e profissionais de marketing',conversion:'Inscrição no curso',
  keywords:[{text:'design de conversão',intent:'Comercial',match:'Exata',reason:'Busca pelo produto'},{text:'design de conversão curso',intent:'Transacional',match:'De frase',reason:'Intenção de inscrição'},{text:'design de conversão online',intent:'Comercial',match:'Exata',reason:'Formato do curso'},{text:'design de conversão inscrição',intent:'Transacional',match:'De frase',reason:'Ação de conversão'}],
  headlines:['Design de Conversão','Curso Design de Conversão','Design de Conversão Online','Conheça o Curso de Design','Inscrição no Curso de Design','Aprenda Design de Páginas','Aulas Online de Design','Conteúdo em Vídeo','Design para Marketing','Estude no Seu Ritmo','Conheça o Programa','Explore as Aulas','Veja os Detalhes do Curso','Comece a Aprender Design','Confira a Oferta do Curso'],
  descriptions:['Conheça o curso Design de Conversão. Explore o programa e os detalhes da inscrição.','Aprenda sobre design de páginas com aulas online. Confira o conteúdo do curso.','Um curso para designers e profissionais de marketing. Veja o programa completo.','Explore as aulas de Design de Conversão e conheça as condições para se inscrever.'],
  callouts:['Aulas Online','Conteúdo em Vídeo','Design de Páginas','Estude no Seu Ritmo','Programa de Design','Curso Online','Aulas Gravadas','Foco em Marketing'],sitelinks:[],
  negatives:[{text:'emprego',reason:'Busca por vagas'},{text:'download grátis',reason:'Não corresponde à oferta demonstrativa'},{text:'salário',reason:'Intenção informacional'}],
  strategy:['Objetivo recomendado: leads ou vendas, conforme a conversão configurada.','Priorize correspondência exata e de frase.','Valide a disponibilidade geográfica com o produtor.','Revise todas as condições da oferta antes de publicar.'],
  issues:[{severity:'warning',title:'Dados de demonstração',detail:'Esta campanha não foi extraída de uma página real.',correction:'Analise um link real antes de utilizar os anúncios.'},{severity:'info',title:'Links do site não disponíveis',detail:'Nenhum destino adicional foi verificado.',correction:'Adicione somente URLs públicas relevantes e verificadas.'}],evidence:[]
};
