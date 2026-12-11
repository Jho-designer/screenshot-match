import {useEffect, useState} from 'react';
import {Link} from '@tanstack/react-router';
import {Lock, ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';
import {useCamp} from './provider';
import {isRecoveryLink, recoveryStorageKey} from '@/lib/campmapy/auth';

export function ResetPassword() {
  const {recoveryReady, setRecoveryReady, setAuthOpen} = useCamp();
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    let live = true;
    const link = isRecoveryLink(window.location.hash);
    let remembered = false;
    try { remembered = sessionStorage.getItem(recoveryStorageKey) === 'ready'; } catch { /* Storage can be unavailable. */ }
    void supabase.auth.getUser().then(({data, error: authError}) => {
      if (!live) return;
      if (!authError && data.user && (link || remembered)) setRecoveryReady(true);
      setChecking(false);
    }).catch(() => { if (live) setChecking(false); });
    return () => { live = false; };
  }, [setRecoveryReady]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!recoveryReady) return;
    if (password !== confirmation) { setError('As senhas não coincidem.'); return; }
    setBusy(true);
    try {
      const {error: updateError} = await supabase.auth.updateUser({password});
      if (updateError) throw updateError;
      setDone(true);
      setPassword('');
      setConfirmation('');
      setRecoveryReady(false);
      try { sessionStorage.removeItem(recoveryStorageKey); } catch { /* Storage can be unavailable. */ }
      window.history.replaceState(null, '', window.location.pathname);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar a senha. Solicite um novo link.'); }
    finally { setBusy(false); }
  }

  return <div className="page settings-page"><div className="page-heading"><div><span className="eyebrow">SUA CONTA</span><h1>Redefinir senha</h1></div></div><section className="settings-section max-w-md"><div className="section-heading"><h2>{done ? 'Senha atualizada' : 'Nova senha'}<ShieldCheck/></h2></div>{done ? <><p>Sua nova senha foi salva. Você já pode acessar suas campanhas.</p><Button asChild><Link to="/">Ir para o painel</Link></Button></> : checking ? <p>Verificando seu link…</p> : recoveryReady ? <form className="grid gap-4" onSubmit={submit}><label>Nova senha<div className="field-icon"><Lock/><input autoComplete="new-password" type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></div></label><label>Confirmar nova senha<div className="field-icon"><Lock/><input autoComplete="new-password" type="password" required minLength={8} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></div></label>{error && <p className="error-message" role="alert">{error}</p>}<Button type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</Button></form> : <><p role="alert">O link de recuperação é inválido ou expirou. Solicite um novo link em “Esqueci minha senha”.</p><Button variant="outline" onClick={()=>setAuthOpen(true)}>Voltar ao login</Button></>}</section></div>;
}