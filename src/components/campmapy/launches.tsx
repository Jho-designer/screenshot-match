import {useEffect,useState} from 'react';
import {useNavigate} from '@tanstack/react-router';
import type {SupabaseClient} from '@supabase/supabase-js';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import {useServerFn} from '@tanstack/react-start';
import {extractLaunch} from '@/lib/campmapy/launch.functions';
import {useCamp} from './provider';

const fields=[['producer','Nome do produtor','text'],['launch_date','Data do lançamento','date'],['niche','Nicho','text'],['site_url','Link do site','url'],['email','E-mail do produtor','email'],['capture_url','Link de captação','url'],['sales_url','Link de vendas','url']] as const;
type Key=typeof fields[number][0];
type Form=Record<Key,string>;
type Launch=Record<Key,string|null>&{id:string};
const empty=Object.fromEntries(fields.map(([k])=>[k,''])) as Form;
// A tabela ainda não está nos tipos gerados pelo Lovable.
const table=()=>(supabase as unknown as SupabaseClient).from('launches');
const show=(key:Key,value:string|null)=>!value?'—':key==='launch_date'?value.split('-').reverse().join('/'):value;

const daysUntil=(date:string)=>{const [y,m,d]=date.split('-').map(Number),now=new Date();return Math.round((Date.UTC(y!,m!-1,d!)-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);};
const countdown=(days:number)=>days<0?'Encerrado':days===0?'É hoje!':days===1?'Amanhã':`Em ${days} dias`;
// Próximos primeiro, depois sem data e, no fim, os que já passaram.
const rank=(item:Launch)=>!item.launch_date?1e6:daysUntil(item.launch_date)>=0?daysUntil(item.launch_date):2e6-daysUntil(item.launch_date);

export function Launches(){
 const {user,setAuthOpen,setActive}=useCamp();const navigate=useNavigate();
 const [items,setItems]=useState<Launch[]>([]),[form,setForm]=useState<Form>(empty),[editing,setEditing]=useState<string|null>(null),[problem,setProblem]=useState(''),[search,setSearch]=useState('');
 async function load(){const {data,error}=await table().select('*').order('launch_date',{ascending:true,nullsFirst:false});setProblem(error?'Não foi possível carregar. Confira se o SQL de docs/sql/launches.sql foi executado.':'');setItems((data??[]) as Launch[]);}
 useEffect(()=>{if(user)void load();else setItems([]);},[user?.id]);
 const extract=useServerFn(extractLaunch);const [link,setLink]=useState(''),[filling,setFilling]=useState(false);
 async function fill(){if(!user){setAuthOpen(true);return;}if(!link.trim()){toast.error('Cole o link do produtor.');return;}setFilling(true);
  try{const found=await extract({data:{url:link.trim()}});// Atualiza o lançamento aberto, ou o que já tem o mesmo link, sem apagar o que foi digitado.
   const existing=items.find(i=>i.id===editing)??items.find(i=>i.site_url===found.site_url);
   const next=Object.fromEntries(fields.map(([k])=>[k,(editing?form[k]:existing?.[k])||found[k]||''])) as Form;
   if(!next.producer){setForm(next);toast.error('Não encontrei o produtor. Digite o nome e clique em Adicionar.');return;}
   const row=Object.fromEntries(fields.map(([k])=>[k,next[k].trim()||null]));
   const {error}=existing?await table().update(row).eq('id',existing.id):await table().insert(row);
   if(error){setForm(next);toast.error(`Não foi possível salvar: ${error.message}`);return;}
   toast.success('Lançamento salvo na planilha.');setForm(empty);setEditing(null);setLink('');await load();}
  catch(error){toast.error(error instanceof Error?error.message:'Não foi possível ler o link.');}finally{setFilling(false);}}
 async function submit(e:React.FormEvent){e.preventDefault();if(!user){setAuthOpen(true);return;}
  const row=Object.fromEntries(fields.map(([k])=>[k,form[k].trim()||null]));
  const {error}=editing?await table().update(row).eq('id',editing):await table().insert(row);
  if(error){toast.error(`Não foi possível salvar o lançamento: ${error.message}`);return;}
  toast.success('Lançamento salvo');setLink('');setForm(empty);setEditing(null);await load();}
 async function remove(id:string){if(!window.confirm('Excluir este lançamento?'))return;const {error}=await table().delete().eq('id',id);if(error)toast.error('Não foi possível excluir.');await load();}
 function campaign(link:string){setActive(null);void navigate({href:`/campanha?link=${encodeURIComponent(link)}`});}
 const cell='p-2 border-b border-border text-left align-top';
 const sorted=[...items].sort((a,b)=>rank(a)-rank(b));
 const next=sorted.find(i=>i.launch_date&&daysUntil(i.launch_date)>=0);
 return <div className="page"><div className="page-heading"><div><span className="eyebrow">SEU CALENDÁRIO</span><h1>Planilha de lançamentos</h1><p>Produtores, datas e links em um só lugar.</p></div></div>
  {next&&<div role="status" className="rounded-md border border-primary p-3 mb-4"><strong>Próximo lançamento: {next.producer}</strong> · {show('launch_date',next.launch_date)} · {countdown(daysUntil(next.launch_date!))}</div>}
  <div className="flex flex-wrap gap-2 mb-4"><input aria-label="Link do produtor" className="flex-1 min-w-64 rounded-md border border-border bg-transparent p-2" placeholder="Cole o link do produtor para preencher automaticamente…" value={link} onChange={e=>setLink(e.target.value)}/><Button type="button" disabled={filling} onClick={()=>void fill()}>{filling?'Lendo a página…':'Preencher automaticamente'}</Button></div>
  <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">{fields.map(([key,label,type])=><label key={key} className="grid gap-1 text-sm">{label}<input className="rounded-md border border-border bg-transparent p-2" type={type} required={key==='producer'} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<div className="flex gap-2 items-end"><Button type="submit">{editing?'Salvar alteração':'Adicionar'}</Button>{editing&&<Button type="button" variant="outline" onClick={()=>{setEditing(null);setForm(empty);}}>Cancelar</Button>}</div></form>
  {problem&&<div className="error-message" role="alert">{problem}</div>}
  <input aria-label="Filtrar lançamentos" className="rounded-md border border-border bg-transparent p-2 mb-3" placeholder="Filtrar por produtor ou nicho…" value={search} onChange={e=>setSearch(e.target.value)}/>
  <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{fields.map(([k,label])=><th key={k} className={cell}>{label}</th>)}<th className={cell}>Ações</th></tr></thead><tbody>{sorted.filter(i=>`${i.producer} ${i.niche}`.toLowerCase().includes(search.toLowerCase())).map(item=>{const link=item.sales_url||item.site_url;return <tr key={item.id}>{fields.map(([k])=><td key={k} className={`${cell} max-w-48 break-all`}>{k.endsWith('_url')&&/^https?:/i.test(item[k]??'')?<a className="underline" href={item[k]!} target="_blank" rel="noreferrer">Abrir</a>:show(k,item[k])}{k==='launch_date'&&item.launch_date&&<div className="text-xs opacity-70">{countdown(daysUntil(item.launch_date))}</div>}</td>)}<td className={cell}><div className="flex gap-2">{link&&<Button size="sm" onClick={()=>campaign(link)}>Criar campanha</Button>}<Button size="sm" variant="outline" onClick={()=>{setEditing(item.id);setLink(item.site_url||item.sales_url||'');setForm(Object.fromEntries(fields.map(([k])=>[k,item[k]??''])) as Form);}}>Editar</Button><Button size="sm" variant="ghost" onClick={()=>void remove(item.id)}>Excluir</Button></div></td></tr>;})}</tbody></table></div>
  {!user&&<Button onClick={()=>setAuthOpen(true)}>Entrar para ver seus lançamentos</Button>}
 </div>;
}
