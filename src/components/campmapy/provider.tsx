import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import type {User} from '@supabase/supabase-js';
import {supabase} from '@/integrations/supabase/client';
import {campaignSchema,type RecordCampaign} from '@/lib/campmapy/campaign';
import {toast} from 'sonner';
type State = {user:User|null; records:RecordCampaign[]; active:RecordCampaign|null; setActive:(r:RecordCampaign|null)=>void; refresh:()=>Promise<void>; save:(r:RecordCampaign)=>Promise<void>; remove:(id:string)=>Promise<void>; authOpen:boolean; setAuthOpen:(v:boolean)=>void};
const Context=createContext<State|null>(null);
export function CampProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null),[records,setRecords]=useState<RecordCampaign[]>([]),[active,setActive]=useState<RecordCampaign|null>(null),[authOpen,setAuthOpen]=useState(false);
 async function refresh(){const {data,error}=await supabase.from('campaigns').select('*').order('created_at',{ascending:false}).limit(100);if(error){toast.error('Não foi possível carregar o histórico.');return;}setRecords((data??[]).flatMap(r=>{const result=campaignSchema.safeParse(r.assets);return result.success?[{...r,assets:result.data}]:[];}));}
 useEffect(()=>{supabase.auth.getSession().then(({data})=>setUser(data.session?.user??null));const {data}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));return ()=>data.subscription.unsubscribe();},[]);
 useEffect(()=>{if(user)void refresh();else setRecords([]);},[user?.id]);
 async function save(r:RecordCampaign){if(r.demo){setActive(r);return;}if(!user){setAuthOpen(true);return;}const {error}=await supabase.from('campaigns').upsert({id:r.id,user_id:user.id,name:r.name,affiliate_url:r.affiliate_url,destination_url:r.destination_url,language:r.language,assets:r.assets,created_at:r.created_at});if(error)throw new Error('Não foi possível salvar a campanha.');setActive(r);await refresh();}
 async function remove(id:string){const {error}=await supabase.from('campaigns').delete().eq('id',id);if(error){toast.error('Não foi possível excluir.');return;}if(active?.id===id)setActive(null);await refresh();toast.success('Campanha excluída');}
 return <Context.Provider value={{user,records,active,setActive,refresh,save,remove,authOpen,setAuthOpen}}>{children}</Context.Provider>;
}
export function useCamp(){const state=useContext(Context);if(!state)throw new Error('CampProvider missing');return state;}
