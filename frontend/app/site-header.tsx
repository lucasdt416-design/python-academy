'use client';
import {useEffect, useState} from 'react';
import AvatarPicture, {type Avatar} from './avatar';
import type {User} from './catalog-data';

/** signIn: show "Try a lesson" and "Sign in", once we know nobody is signed in. */
export default function SiteHeader({user,onSignOut,signIn=false}:{user:User|null;onSignOut?:()=>void;signIn?:boolean}){
 // A signed-in learner sees their own avatar by the Profile link (read only; a failed read shows none).
 const [look,setLook]=useState<Avatar|null>(null);
 useEffect(()=>{if(user?.role!=='student')return;fetch('/api/profile').then(r=>r.ok?r.json():null).then(p=>{if(p?.avatar)setLook(p.avatar);}).catch(()=>{});},[user?.role]);
 return <header className="site-header">
  <a href="/" className="brand"><span className="logo">py</span>Python Academy</a>
  <nav className="nav" aria-label="Main"><a href="/play" className="nav-play">Play</a><a href="/courses">Courses</a>{signIn&&<a href="/preview?lesson=hello">Try a lesson</a>}<a href="/world">Map</a>{user?.role==='student'&&<><a href="/practice">Practice</a><a href="/projects">Projects</a><a href="/bosses">Bosses</a></>}{user&&(user.role==='student'||user.role==='parent')&&<a href="/profile" className={look?'header-avatar':undefined}>{look&&<AvatarPicture avatar={look} label={false} still/>}Profile</a>}</nav>
  <div className="header-end">{user&&onSignOut?<button type="button" className="btn small" onClick={onSignOut}>Sign out</button>:signIn&&<a className="btn small" href="/auth/google">Sign in</a>}</div>
 </header>;
}
