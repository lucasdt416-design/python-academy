'use client';
import PageShell from '../page-shell';
import World from '../world';

export default function WorldPage(){return <PageShell>{({user,awards})=><World student={user?.role==='student'} done={awards?.completed??[]}/>}</PageShell>;}
