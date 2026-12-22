import {describe,it,expect,vi} from 'vitest';
import {readPublicPage as read,blockedPage,isPublicHost} from './page-reader';
const readPublicPage=(url:string,request:typeof fetch)=>read(url,request,async()=>false);
const page='Title: Example Product\nURL Source: https://www.python.org/\n\nMarkdown Content:\n'+ 'Public product description. '.repeat(10);
describe('Secure producer page reading',()=>{
 it('sends the browser User-Agent to an isolated public reader',async()=>{
  const request=vi.fn<typeof fetch>().mockResolvedValue(new Response(page));
  const result=await readPublicPage('https://www.python.org/?aff=42',request);
  expect(request).toHaveBeenCalledWith('https://r.jina.ai/https://www.python.org/?aff=42',expect.objectContaining({headers:expect.objectContaining({'X-User-Agent':expect.stringContaining('Mozilla/5.0'),'X-Engine':'curl','X-Robots-Txt':'CampMapy'})}));
  expect(result.content).toContain('Example Product');expect(result.destination).toBe('https://www.python.org/');
 });
 it('does not request local or private targets',async()=>{const request=vi.fn<typeof fetch>();await expect(readPublicPage('http://127.0.0.1',request)).rejects.toThrow();expect(request).not.toHaveBeenCalled();});
 it('does not mistake legitimate CAPTCHA text for a blocked page',()=>expect(blockedPage('Title: CAPTCHA Training Course\nLearn to build access controls.')).toBe(false));
 it('rejects an actual access-denied page',async()=>{await expect(readPublicPage('https://www.python.org',vi.fn<typeof fetch>().mockResolvedValue(new Response('Title: Access Denied\n'+'Security protection '.repeat(15))))).rejects.toThrow('Página indisponível');});
 it('preserves HTTP denial without retrying or bypassing it',async()=>{const request=vi.fn<typeof fetch>().mockResolvedValue(new Response('Forbidden',{status:403}));await expect(readPublicPage('https://www.python.org',request)).rejects.toThrow('HTTP 403');expect(request).toHaveBeenCalledTimes(1);});
 it('rejects unsafe reported destination URLs',async()=>{await expect(readPublicPage('https://www.python.org',vi.fn<typeof fetch>().mockResolvedValue(new Response(page.replace('https://www.python.org/','http://127.0.0.1/'))))).rejects.toThrow();});
});
describe('Direct reading',()=>{
 const html=(body:string)=>new Response(`<html><head><title>Oferta</title></head><body><script>ignore()</script><p>${body}</p><a href="/planos">Planos</a></body></html>`,{headers:{'content-type':'text/html'}});
 const open=async()=>true;
 it('extracts clean text and links without the external reader',async()=>{const request=vi.fn<typeof fetch>().mockResolvedValue(html('Curso completo. '.repeat(30)));const result=await read('https://www.python.org/',request,open);expect(result.content).toContain('Planos (https://www.python.org/planos)');expect(result.content).not.toContain('ignore()');expect(request).toHaveBeenCalledTimes(1);});
 it('falls back on 403',async()=>{const request=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('no',{status:403})).mockResolvedValueOnce(new Response(page));await read('https://www.python.org/',request,open);expect(request.mock.calls[1]?.[0]).toBe('https://r.jina.ai/https://www.python.org/');});
 it('never follows a redirect to a local address',async()=>{const request=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null,{status:302,headers:{location:'http://127.0.0.1/'}})).mockResolvedValueOnce(new Response(page));await read('https://www.python.org/',request,open);expect(request.mock.calls.map(c=>c[0])).not.toContain('http://127.0.0.1/');});
 it('rejects domains resolving to private addresses',async()=>{const request=vi.fn<typeof fetch>().mockImplementation(async()=>new Response(JSON.stringify({Answer:[{type:1,data:'10.0.0.1'}]})));expect(await isPublicHost('evil.com',request)).toBe(false);});
});
