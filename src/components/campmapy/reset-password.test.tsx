import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {ReactNode} from 'react';

const mocks = vi.hoisted(()=>({
  updateUser:vi.fn(), getUser:vi.fn(), setRecoveryReady:vi.fn(), setAuthOpen:vi.fn(),
}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{updateUser:mocks.updateUser,getUser:mocks.getUser}}}));
vi.mock('./provider',()=>({useCamp:()=>({recoveryReady:true,setRecoveryReady:mocks.setRecoveryReady,setAuthOpen:mocks.setAuthOpen})}));
vi.mock('@tanstack/react-router',()=>({Link:({children}:{children:ReactNode})=><span>{children}</span>}));
import {ResetPassword} from './reset-password';
import {recoveryStorageKey} from '@/lib/campmapy/auth';

describe('Password recovery submission',()=>{
  beforeEach(()=>{
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({data:{user:{id:'test-user'}},error:null});
    mocks.updateUser.mockResolvedValue({error:null});
    sessionStorage.setItem(recoveryStorageKey,'ready');
  });
  afterEach(()=>{cleanup();sessionStorage.clear();});

  it('saves the new password without requiring a current password and clears recovery state',async()=>{
    render(<ResetPassword/>);
    const password=await screen.findByLabelText('Nova senha');
    fireEvent.change(password,{target:{value:'Updated-password-2026'}});
    fireEvent.change(screen.getByLabelText('Confirmar nova senha'),{target:{value:'Updated-password-2026'}});
    fireEvent.click(screen.getByRole('button',{name:'Salvar nova senha'}));
    await waitFor(()=>expect(mocks.updateUser).toHaveBeenCalledWith({password:'Updated-password-2026'}));
    await waitFor(()=>expect(mocks.setRecoveryReady).toHaveBeenCalledWith(false));
    expect(sessionStorage.getItem(recoveryStorageKey)).toBeNull();
  });

  it('does not update a password when its confirmation differs',async()=>{
    render(<ResetPassword/>);
    fireEvent.change(await screen.findByLabelText('Nova senha'),{target:{value:'Updated-password-2026'}});
    fireEvent.change(screen.getByLabelText('Confirmar nova senha'),{target:{value:'Different-password-2026'}});
    fireEvent.click(screen.getByRole('button',{name:'Salvar nova senha'}));
    expect(mocks.updateUser).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(recoveryStorageKey)).toBe('ready');
  });
});