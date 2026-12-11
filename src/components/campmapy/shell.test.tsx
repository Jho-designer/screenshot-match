import {cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {ReactNode} from 'react';

const mocks=vi.hoisted(()=>({signUp:vi.fn(),signInWithPassword:vi.fn(),resetPasswordForEmail:vi.fn(),setAuthOpen:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{signUp:mocks.signUp,signInWithPassword:mocks.signInWithPassword,resetPasswordForEmail:mocks.resetPasswordForEmail}}}));
vi.mock('./provider',()=>({useCamp:()=>({user:null,authOpen:true,setAuthOpen:mocks.setAuthOpen})}));
vi.mock('@/integrations/lovable/index',()=>({lovable:{auth:{signInWithOAuth:vi.fn()}}}));
vi.mock('@tanstack/react-router',()=>({useLocation:()=>({pathname:'/'}),Link:({children}:{children:ReactNode})=><a>{children}</a>}));
vi.mock('sonner',()=>({toast:{success:vi.fn(),error:vi.fn()}}));
import {Shell} from './shell';

describe('Account form requests without live accounts',()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    mocks.signUp.mockResolvedValue({data:{session:null},error:null});
    mocks.signInWithPassword.mockResolvedValue({error:null});
    mocks.resetPasswordForEmail.mockResolvedValue({error:null});
  });
  afterEach(cleanup);

  function fillCredentials(){
    fireEvent.change(screen.getByLabelText('E-mail'),{target:{value:'example@example.com'}});
    fireEvent.change(screen.getByLabelText('Senha'),{target:{value:'Example-password-2026'}});
  }

  it('uses the current origin for signup confirmation and does not sign in an unconfirmed signup',async()=>{
    render(<Shell><span/></Shell>);
    fireEvent.click(screen.getByRole('button',{name:'Criar conta',exact:true}));
    fillCredentials();
    fireEvent.click(screen.getByRole('button',{name:'Criar conta',exact:true}));
    await waitFor(()=>expect(mocks.signUp).toHaveBeenCalledWith({email:'example@example.com',password:'Example-password-2026',options:{emailRedirectTo:window.location.origin}}));
    await screen.findByRole('status');
    expect(mocks.setAuthOpen).not.toHaveBeenCalledWith(false);
  });

  it('sends email and password to the password sign-in method',async()=>{
    render(<Shell><span/></Shell>);
    fillCredentials();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Entrar',exact:true}));
    await waitFor(()=>expect(mocks.signInWithPassword).toHaveBeenCalledWith({email:'example@example.com',password:'Example-password-2026'}));
    await waitFor(()=>expect(mocks.setAuthOpen).toHaveBeenCalledWith(false));
  });

  it('sends recovery to the public reset page on the current origin',async()=>{
    render(<Shell><span/></Shell>);
    fireEvent.click(screen.getByRole('button',{name:'Esqueci minha senha'}));
    fireEvent.change(screen.getByLabelText('E-mail'),{target:{value:'example@example.com'}});
    fireEvent.click(screen.getByRole('button',{name:'Enviar link de recuperação'}));
    await waitFor(()=>expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith('example@example.com',{redirectTo:`${window.location.origin}/reset-password`}));
  });
});