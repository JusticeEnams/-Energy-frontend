import type { ReactNode } from 'react';
import { Home, LogOut, MessageCircle, ShieldCheck, UserCheck, UserRound, Users } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useAuthStore } from '../store/authStore';
import { NotificationBar } from './NotificationBar';
import { GlobalSearch } from './GlobalSearch';

const links = [
  ['/feed', 'Cabin', Home], ['/friends', 'Friends', UserCheck], ['/messages', 'Messages', MessageCircle],
  ['/gangs', 'Gangs', Users], ['/profile', 'Profile', UserRound], ['/privacy', 'Privacy', ShieldCheck],
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  function signOut() { logout(); navigate('/login', { replace: true }); }

  return <div className="min-h-screen md:flex"><aside className="bg-slate-950 text-white p-5 md:w-64"><div className="text-2xl font-black mb-8">+Energy</div><nav className="space-y-2">{links.map(([to, label, Icon]) => { const active = location === to || (to === '/gangs' && location.startsWith('/gangs/')); return <Link key={to} href={to} className={`flex gap-3 p-3 rounded-xl ${active ? 'bg-teal-700' : 'hover:bg-slate-800'}`}><Icon size={20} />{label}</Link>; })}</nav></aside><main className="min-w-0 flex-1"><header className="grid gap-3 border-b bg-white px-5 py-4 md:grid-cols-[auto_minmax(240px,640px)_auto] md:items-center md:justify-between"><div><b>Your private cabin</b>{user && <p className="text-xs text-slate-500">{user.firstName} · @{user.username}</p>}</div><GlobalSearch /><div className="flex items-center justify-end gap-4"><NotificationBar /><button onClick={signOut} aria-label="Log out" title="Log out"><LogOut /></button></div></header><div className="p-5 max-w-4xl mx-auto">{children}</div></main></div>;
}
