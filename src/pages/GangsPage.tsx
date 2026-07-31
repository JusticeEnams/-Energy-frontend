import { FormEvent, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, api, getApiError } from '../services/api';
import { useAuthStore } from '../store/authStore';

type Member = { userId: string; role: 'OWNER' | 'ADMIN' | 'MEMBER'; user: { id: string; username: string; firstName: string; lastName: string } };
type Gang = { id: string; ownerId: string; name: string; description: string | null; members: Member[] };
type GangInvitation = { gangId: string; createdAt: string; gang: { id: string; name: string; description: string | null } };

export function GangsPage() {
  const currentUser = useAuthStore((state) => state.user);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberInputs, setMemberInputs] = useState<Record<string, string>>({});
  const gangs = useQuery({ queryKey: ['gangs'], queryFn: async () => (await api.get<ApiResponse<Gang[]>>('/gangs')).data.data });
  const invitations = useQuery({ queryKey: ['gang-invitations'], queryFn: async () => (await api.get<ApiResponse<GangInvitation[]>>('/gangs/invitations')).data.data });
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['gangs'] }),
    queryClient.invalidateQueries({ queryKey: ['gang-invitations'] }),
    queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  ]);
  const create = useMutation({ mutationFn: () => api.post('/gangs', { name, description }), onSuccess: async () => { setName(''); setDescription(''); await refresh(); } });
  const invite = useMutation({ mutationFn: ({ gangId, identifier }: { gangId: string; identifier: string }) => api.post(`/gangs/${gangId}/members`, { identifier }), onSuccess: async (_data, variables) => { setMemberInputs((current) => ({ ...current, [variables.gangId]: '' })); await refresh(); } });
  const respond = useMutation({
    mutationFn: ({ gangId, action }: { gangId: string; action: 'ACCEPT' | 'DECLINE' }) => api.patch(`/gangs/${gangId}/invitation`, { action }),
    onSuccess: async (_data, variables) => { await refresh(); if (variables.action === 'ACCEPT') navigate(`/gangs/${variables.gangId}`); },
  });
  const remove = useMutation({ mutationFn: ({ gangId, userId }: { gangId: string; userId: string }) => api.delete(`/gangs/${gangId}/members/${userId}`), onSuccess: refresh });
  const error = gangs.error || invitations.error || create.error || invite.error || respond.error || remove.error;
  function submit(event: FormEvent) { event.preventDefault(); if (name.trim()) create.mutate(); }

  return <section className="space-y-5"><div><h1 className="text-3xl font-bold">Your Gangs</h1><p className="text-slate-500">Private rooms available only to members who accept an invitation.</p></div><section id="invitations" className="card scroll-mt-6 space-y-3"><h2 className="text-xl font-bold">Pending invitations</h2>{invitations.isPending && <p className="text-sm text-slate-500">Loading invitations…</p>}{invitations.data?.length === 0 && <p className="text-sm text-slate-500">No pending invitations.</p>}{invitations.data?.map((item) => <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3" key={item.gangId}><div><b>{item.gang.name}</b><p className="text-sm text-slate-500">{item.gang.description || 'Private gang'}</p></div><div className="flex gap-2"><button className="btn btn-primary" disabled={respond.isPending} onClick={() => respond.mutate({ gangId: item.gangId, action: 'ACCEPT' })}>Accept</button><button className="btn text-red-700" disabled={respond.isPending} onClick={() => respond.mutate({ gangId: item.gangId, action: 'DECLINE' })}>Decline</button></div></div>)}</section><form className="card space-y-3" onSubmit={submit}><h2 className="text-xl font-bold">Create a new gang</h2><input className="input" placeholder="Gang name" value={name} onChange={(event) => setName(event.target.value)} /><textarea className="input" placeholder="Gang description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} /><button className="btn btn-primary" disabled={!name.trim()}>Create gang</button></form>{error && <div className="card text-red-700">{getApiError(error)}</div>}{gangs.isPending && <div className="card text-slate-500">Loading gangs…</div>}{gangs.data?.map((gang) => { const canManage = gang.members.some((member) => member.userId === currentUser?.id && ['OWNER', 'ADMIN'].includes(member.role)); return <div className="card space-y-3" key={gang.id}><div className="flex justify-between gap-3"><div><h2 className="text-xl font-bold">{gang.name}</h2><p className="text-sm text-slate-500">{gang.description || 'Private, invitation-only gang'}</p></div><Link className="btn btn-primary" href={`/gangs/${gang.id}`}>Open private room</Link></div>{gang.members.map((member) => <div key={member.userId} className="flex justify-between rounded-lg bg-slate-50 p-2"><span>{member.user.firstName} {member.user.lastName} <span className="text-slate-500">@{member.user.username} · {member.role.toLowerCase()}</span></span>{canManage && member.role !== 'OWNER' && <button className="text-sm text-red-700" onClick={() => remove.mutate({ gangId: gang.id, userId: member.userId })}>Remove</button>}</div>)}{canManage && <div className="flex gap-2"><input className="input" placeholder="Username or email" value={memberInputs[gang.id] || ''} onChange={(event) => setMemberInputs((current) => ({ ...current, [gang.id]: event.target.value }))} /><button className="btn" disabled={!memberInputs[gang.id]?.trim()} onClick={() => invite.mutate({ gangId: gang.id, identifier: memberInputs[gang.id] })}>Send invitation</button></div>}</div>; })}</section>;
}
