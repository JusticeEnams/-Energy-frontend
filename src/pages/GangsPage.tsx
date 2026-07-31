import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, api, getApiError } from '../services/api';
import { useAuthStore } from '../store/authStore';

type Member = { userId: string; role: 'OWNER' | 'ADMIN' | 'MEMBER'; user: { id: string; username: string; firstName: string; lastName: string } };
type Gang = { id: string; ownerId: string; name: string; description: string | null; members: Member[] };

export function GangsPage() {
  const currentUser = useAuthStore((state) => state.user); const queryClient = useQueryClient();
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [memberInputs, setMemberInputs] = useState<Record<string, string>>({});
  const gangs = useQuery({ queryKey: ['gangs'], queryFn: async () => (await api.get<ApiResponse<Gang[]>>('/gangs')).data.data });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['gangs'] });
  const create = useMutation({ mutationFn: () => api.post('/gangs', { name, description }), onSuccess: async () => { setName(''); setDescription(''); await refresh(); } });
  const invite = useMutation({ mutationFn: ({ gangId, identifier }: { gangId: string; identifier: string }) => api.post(`/gangs/${gangId}/members`, { identifier }), onSuccess: async (_data, variables) => { setMemberInputs((current) => ({ ...current, [variables.gangId]: '' })); await refresh(); } });
  const remove = useMutation({ mutationFn: ({ gangId, userId }: { gangId: string; userId: string }) => api.delete(`/gangs/${gangId}/members/${userId}`), onSuccess: refresh });
  const error = gangs.error || create.error || invite.error || remove.error;
  function submit(event: FormEvent) { event.preventDefault(); if (name.trim()) create.mutate(); }
  return <section className="space-y-5"><div><h1 className="text-3xl font-bold">Your Gangs</h1><p className="text-slate-500">Private rooms available only to members who accept an invitation.</p></div><form className="card space-y-3" onSubmit={submit}><h2 className="font-bold text-xl">Create a new gang</h2><input className="input" placeholder="Gang name, e.g. Weekend Hiking Crew" value={name} onChange={(e) => setName(e.target.value)} /><textarea className="input" placeholder="Describe this private gang" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} /><button className="btn btn-primary" disabled={!name.trim()}>Create gang</button></form>{error && <div className="card text-red-700">{getApiError(error)}</div>}{gangs.isPending && <div className="card text-slate-500">Loading gangs…</div>}{gangs.data?.map((gang) => { const canManage = gang.members.some((member) => member.userId === currentUser?.id && ['OWNER', 'ADMIN'].includes(member.role)); return <div className="card space-y-3" key={gang.id}><div className="flex justify-between gap-3"><div><h2 className="font-bold text-xl">{gang.name}</h2><p className="text-sm text-slate-500">{gang.description || 'Private, invitation-only gang'}</p></div><Link className="btn btn-primary" to={`/gangs/${gang.id}`}>Open private room</Link></div>{gang.members.map((member) => <div key={member.userId} className="flex justify-between rounded-lg bg-slate-50 p-2"><span>{member.user.firstName} {member.user.lastName} <span className="text-slate-500">@{member.user.username} · {member.role.toLowerCase()}</span></span>{canManage && member.role !== 'OWNER' && <button className="text-sm text-red-700" onClick={() => remove.mutate({ gangId: gang.id, userId: member.userId })}>Remove</button>}</div>)}{canManage && <div className="flex gap-2"><input className="input" placeholder="Exact username or email to invite" value={memberInputs[gang.id] || ''} onChange={(e) => setMemberInputs((current) => ({ ...current, [gang.id]: e.target.value }))} /><button className="btn" disabled={!memberInputs[gang.id]?.trim()} onClick={() => invite.mutate({ gangId: gang.id, identifier: memberInputs[gang.id] })}>Send invitation</button></div>}</div>; })}</section>;
}
