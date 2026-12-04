'use client';
import {useSearchParams} from 'next/navigation';
import {Suspense} from 'react';
import BossFight, {BossList} from '../boss-fight';
import PageShell from '../page-shell';

function Bosses(){const id=useSearchParams().get('boss');return id?<BossFight id={id}/>:<BossList/>;}

export default function BossesPage(){return <PageShell>{()=><Suspense fallback={<p role="status">Loading…</p>}><Bosses/></Suspense>}</PageShell>;}
