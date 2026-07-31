import { FormEvent, useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, api, getApiError } from '../services/api';

type SearchResult = { id: string; username: string; firstName: string; lastName: string; profilePhotoUrl: string | null; connectionStatus: 'NONE' | 'OUTGOING_PENDING' | 'INCOMING_PENDING' | 'CONNECTED'; connectionRequestId: string | null };

export function GlobalSearch() {
  const wrapper = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [open, setOpen] = useState(false);
  const results = useQuery({
    queryKey: ['global-search', submitted], enabled: submitted.length >= 2,
    queryFn: async () => (await api.get<ApiResponse<SearchResult[]>>('/discovery/search', { params: { q: submitted } })).data.data,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['global-search', submitted] });
  const connect = useMutation({ mutationFn: (receiverId: string) => api.post('/friends/requests', { receiverId }), onSuccess: refresh });
  const withdraw = useMutation({ mutationFn: (requestId: string) => api.delete(`/friends/requests/${requestId}`), onSuccess: refresh });
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!wrapper.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close);
  }, []);
  function submit(event: FormEvent) { event.preventDefault(); const value = query.trim(); if (value.length >= 2) { setSubmitted(value); setOpen(true); } }
  function clear() { setQuery(''); setSubmitted(''); setOpen(false); }
  const actionError = connect.error || withdraw.error;
  return <div className="relative w-full max-w-xl" ref={wrapper}><form className="relative" role="search" onSubmit={submit}><Search className="absolute left-3 top-2.5 text-slate-400" size={20} /><input className="input w-full pl-10 pr-10" aria-label="Search people" placeholder="Search people who allowed you to find them…" value={query} onFocus={() => submitted && setOpen(true)} onChange={(event) => setQuery(event.target.value)} />{query && <button type="button" className="absolute right-3 top-2.5 text-slate-500" aria-label="Clear search" onClick={clear}><X size={20} /></button>}</form>{open && <div className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-xl border bg-white p-2 shadow-xl">{results.isPending && <p className="p-3 text-sm text-slate-500">Searching…</p>}{results.error && <p className="p-3 text-sm text-red-700">{getApiError(results.error)}</p>}{actionError && <p className="p-3 text-sm text-red-700">{getApiError(actionError)}</p>}{results.data?.length === 0 && <p className="p-3 text-sm text-slate-500">No matching person has allowed you to find them.</p>}{results.data?.map((person) => <div className="flex items-center gap-3 rounded-lg p-3 hover:bg-slate-50" key={person.id}><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-100 font-bold text-teal-800">{person.firstName[0]}{person.lastName[0]}</div><div className="min-w-0 flex-1"><b>{person.firstName} {person.lastName}</b><p className="truncate text-sm text-slate-500">@{person.username}</p></div>{person.connectionStatus === 'NONE' && <button className="btn btn-primary text-sm" disabled={connect.isPending} onClick={() => connect.mutate(person.id)}>Connect</button>}{person.connectionStatus === 'OUTGOING_PENDING' && person.connectionRequestId && <button className="btn text-sm text-red-700" disabled={withdraw.isPending} onClick={() => withdraw.mutate(person.connectionRequestId!)}>Withdraw</button>}{person.connectionStatus === 'INCOMING_PENDING' && <span className="text-xs text-amber-700">Requested you</span>}{person.connectionStatus === 'CONNECTED' && <span className="text-xs text-green-700">Connected</span>}</div>)}</div>}</div>;
}
