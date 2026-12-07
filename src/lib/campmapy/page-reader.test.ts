import {describe,it,expect,vi} from 'vitest';
import {readPublicPage,blockedPage} from './page-reader';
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
