import {createFileRoute} from '@tanstack/react-router';
import {Launches} from '@/components/campmapy/launches';
export const Route=createFileRoute('/lancamentos')({component:Launches});
