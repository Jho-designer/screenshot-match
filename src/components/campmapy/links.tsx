import {useEffect,useState} from 'react';
import {useNavigate} from '@tanstack/react-router';
import type {SupabaseClient} from '@supabase/supabase-js';
import {ArrowUpRight,Trash2,Plus} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import {validatePublicUrl} from '@/lib/campmapy/campaign';
import {useCamp} from './provider';

type Item={id:string;name:string;url:string;status:string};
const statuses=['Pendente','Aprovado','Recusado'];
// A tabela ainda não está nos tipos gerados pelo Lovable.
const table=()=>(supabase as unknown as SupabaseClient).from('affiliate_links');

export function AffiliateLinks(){
 const {user,setAuthOpen,setActive}=useCamp();const navigate=useNavigate();
 const [items,setItems]=useState<Item[]>([]),[name,setName]=useState(''),[url,setUrl]=useState(''),[problem,setProblem]=useState('');
 async function load(){const {data,error}=await table().select('id,name,url,status').order('created_at',{ascending:false});setProblem(error?'Não foi possível carregar os links. Confira se o SQL de docs/sql/affiliate_links.sql foi executado.':'');setItems((data??[]) as Item[]);}
 useEffect(()=>{if(user)void load();else setItems([]);},[user?.id]);
 async function add(e:React.FormEvent){e.preventDefault();if(!user){setAuthOpen(true);return;}
  try{validatePublicUrl(url.trim());}catch{toast.error('Insira um link público válido, começando com https://.');return;}
  const {error}=await table().insert({name:name.trim(),url:url.trim()});
  if(error){toast.error('Não foi possível salvar o link.');return;}
  setName('');setUrl('');await load();}
 async function change(id:string,status:string){const {error}=await table().update({status}).eq('id',id);if(error)toast.error('Não foi possível atualizar.');await load();}
 async function remove(id:string){if(!window.confirm('Excluir este link?'))return;const {error}=await table().delete().eq('id',id);if(error)toast.error('Não foi possível excluir.');await load();}
 function open(item:Item){setActive(null);void navigate({href:`/campanha?link=${encodeURIComponent(item.url)}`});}
 return <div className="page"><div className="page-heading"><div><span className="eyebrow">SEUS PRODUTORES</span><h1>Links de afiliado</h1><p>Guarde os links, acompanhe a aprovação e crie a campanha com um clique.</p></div></div>
  <form className="history-toolbar" onSubmit={add}><input required aria-label="Produto ou produtor" placeholder="Produto ou produtor" value={name} onChange={e=>setName(e.target.value)}/><input required aria-label="Link de afiliado" placeholder="https://…" value={url} onChange={e=>setUrl(e.target.value)}/><Button type="submit"><Plus/>Salvar</Button></form>
  {problem&&<div className="error-message" role="alert">{problem}</div>}
  <div className="history-list">{items.map(item=><article className="history-item" key={item.id}><div className="min-w-0"><h3>{item.name}</h3><p className="break-all">{item.url}</p></div><div className="history-actions"><select aria-label={`Status de ${item.name}`} value={item.status} onChange={e=>void change(item.id,e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select><Button variant="ghost" size="icon" title="Excluir link" onClick={()=>void remove(item.id)}><Trash2/></Button>{item.status==='Aprovado'&&<Button onClick={()=>open(item)}>Criar campanha<ArrowUpRight/></Button>}</div></article>)}</div>
  {!user&&<Button onClick={()=>setAuthOpen(true)}>Entrar para ver seus links</Button>}
 </div>;
}
