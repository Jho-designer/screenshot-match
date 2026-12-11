import {createFileRoute} from '@tanstack/react-router';
import {ResetPassword} from '@/components/campmapy/reset-password';

export const Route = createFileRoute('/reset-password')({
  head:()=>({meta:[
    {title:'Redefinir senha — CampMapy'},
    {name:'description',content:'Recupere o acesso à sua conta CampMapy e defina uma nova senha com segurança.'},
    {property:'og:title',content:'Redefinir senha — CampMapy'},
    {property:'og:description',content:'Recuperação segura do acesso ao seu workspace CampMapy.'},
    {property:'og:type',content:'website'},
    {name:'twitter:card',content:'summary'},
  ]}),
  component:ResetPassword,
});