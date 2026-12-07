import {describe,it,expect} from 'vitest';
import {adsLength,validatePublicUrl,campaignSchema,demoCampaign,csv} from './campaign';
describe('CampMapy campaign rules',()=>{
 it('requires exactly four primary keywords',()=>{expect(campaignSchema.safeParse({...demoCampaign,keywords:demoCampaign.keywords.slice(0,3)}).success).toBe(false);expect(campaignSchema.parse(demoCampaign).keywords).toHaveLength(4);});
 it('requires 15 headlines',()=>expect(campaignSchema.safeParse({...demoCampaign,headlines:[]}).success).toBe(false));
 it('requires four descriptions',()=>expect(campaignSchema.safeParse({...demoCampaign,descriptions:[]}).success).toBe(false));
 it('requires eight callouts',()=>expect(campaignSchema.safeParse({...demoCampaign,callouts:[]}).success).toBe(false));
 it('allows at most six sitelinks',()=>expect(campaignSchema.safeParse({...demoCampaign,sitelinks:Array.from({length:7},()=>({text:'Site',line1:'One',line2:'Two',url:'https://google.com'}))}).success).toBe(false));
 it('rejects unsafe public targets',()=>{for(const url of ['http://localhost','http://127.0.0.1','http://10.0.0.1','http://[::1]','ftp://google.com','http://user:pass@google.com','http://foo.local','http://google.com:3000'])expect(()=>validatePublicUrl(url)).toThrow();});
 it('preserves affiliate tracking parameters',()=>expect(validatePublicUrl('https://example.com/?aff=42')).toBe('https://example.com/?aff=42'));
 it('counts double-width Google Ads characters',()=>{expect(adsLength('广告')).toBe(4);expect(adsLength('Curso')).toBe(5);});
 it('exports original and final URLs separately',()=>{const text=csv({id:'1',name:'Test',affiliate_url:'https://a.com/?aff=42',destination_url:'https://b.com',language:'en',created_at:'',assets:demoCampaign});expect(text).toContain('https://a.com/?aff=42');expect(text).toContain('https://b.com');});
});
