import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, api, getApiError } from '../services/api';

type PrivacySettings = { discoverableByEmail: boolean; discoverableByPhone: boolean; readReceiptsEnabled: boolean };
type PublicUser = { id: string; username: string; firstName: string; lastName: string };
type Grant = { id: string; viewerId: string; viewer: PublicUser };

export function PrivacyPage() {
  const queryClient = useQueryClient();
  const [identifier, setIdentifier] = useState(''); const [search, setSearch] = useState(''); const [submittedSearch, setSubmittedSearch] = useState('');
  const settings = useQuery({ queryKey: ['privacy'], queryFn: async () => (await api.get<ApiResponse<PrivacySettings>>('/auth/privacy')).data.data });
  const grants = useQuery({ queryKey: ['visibility'], queryFn: async () => (await api.get<ApiResponse<Grant[]>>('/discovery/visibility')).data.data });
  const results = useQuery({ queryKey: ['people-search', submittedSearch], enabled: submittedSearch.length >= 2, queryFn: async () => (await api.get<ApiResponse<PublicUser[]>>('/discovery/search', { params: { q: submittedSearch } })).data.data });
  const save = useMutation({ mutationFn: (next: PrivacySettings) => api.patch<ApiResponse<PrivacySettings>>('/auth/privacy', next), onSuccess: (response) => queryClient.setQueryData(['privacy'], response.data.data) });
  const allow = useMutation({ mutationFn: () => api.post('/discovery/visibility', { identifier }), onSuccess: async () => { setIdentifier(''); await queryClient.invalidateQueries({ queryKey: ['visibility'] }); } });
  const revoke = useMutation({ mutationFn: (viewerId: string) => api.delete(`/discovery/visibility/${viewerId}`), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['visibility'] }) });
  const error = settings.error || grants.error || results.error || save.error || allow.error || revoke.error;
  function toggle(key: keyof PrivacySettings) { if (settings.data) save.mutate({ ...settings.data, [key]: !settings.data[key] }); }
  function submitSearch(event: FormEvent) { event.preventDefault(); setSubmittedSearch(search.trim()); }

  return <section className="space-y-5">
    <div><h1 className="text-3xl font-bold">Privacy Centre</h1><p className="text-slate-500">You are hidden by default. Only people you explicitly allow can find you in search.</p></div>
    {error && <div className="card text-red-700">{getApiError(error)}</div>}
    <div className="card space-y-3"><h2 className="font-bold text-xl">People allowed to find me</h2><p className="text-sm text-slate-500">Enter an exact username or email. This private action does not make you visible to anyone else.</p><div className="flex gap-2"><input className="input" placeholder="Exact username or email to allow, e.g. alex_smith" value={identifier} onChange={(e) => setIdentifier(e.target.value)} /><button className="btn btn-primary" disabled={!identifier.trim() || allow.isPending} onClick={() => allow.mutate()}>Allow person</button></div>{grants.data?.length === 0 && <p className="text-sm text-slate-500">Nobody can find you yet.</p>}{grants.data?.map((grant) => <div className="flex justify-between rounded-lg bg-slate-50 p-3" key={grant.id}><span>{grant.viewer.firstName} {grant.viewer.lastName} <span className="text-slate-500">@{grant.viewer.username}</span></span><button className="text-sm text-red-700" onClick={() => revoke.mutate(grant.viewerId)}>Remove access</button></div>)}</div>
    <form className="card space-y-3" onSubmit={submitSearch}><h2 className="font-bold text-xl">Find people who allowed me</h2><div className="flex gap-2"><input className="input" placeholder="Search their name or username (only approved people appear)" value={search} onChange={(e) => setSearch(e.target.value)} /><button className="btn" disabled={search.trim().length < 2}>Search</button></div>{submittedSearch && results.data?.length === 0 && <p className="text-sm text-slate-500">No matching person has allowed you to find them.</p>}{results.data?.map((user) => <div className="rounded-lg bg-slate-50 p-3" key={user.id}>{user.firstName} {user.lastName} <span className="text-slate-500">@{user.username}</span></div>)}</form>
    {settings.data && <div className="card divide-y"><h2 className="font-bold text-xl pb-3">Communication preferences</h2><label className="flex justify-between gap-4 py-4"><span>Send read receipts</span><input type="checkbox" checked={settings.data.readReceiptsEnabled} disabled={save.isPending} onChange={() => toggle('readReceiptsEnabled')} /></label></div>}
  </section>;
}
