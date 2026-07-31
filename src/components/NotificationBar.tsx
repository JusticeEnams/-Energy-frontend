import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiResponse, api, getApiError } from '../services/api';
import { Link } from 'react-router-dom';

type Notification = { id: string; notificationType: string; entityId: string | null; title: string; message: string; isRead: boolean };

export function NotificationBar() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: async () => (await api.get<ApiResponse<Notification[]>>('/notifications')).data.data, refetchInterval: 30_000 });
  const respond = useMutation({ mutationFn: ({ gangId, action }: { gangId: string; action: 'ACCEPT' | 'DECLINE' }) => api.patch(`/gangs/${gangId}/invitation`, { action }), onSuccess: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ['notifications'] }), queryClient.invalidateQueries({ queryKey: ['gangs'] })]); } });
  const markRead = useMutation({ mutationFn: (id: string) => api.patch(`/notifications/${id}/read`), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }) });
  const unread = notifications.data?.filter((item) => !item.isRead).length || 0;
  return <div className="relative"><button className="relative" aria-label={`Notifications (${unread} unread)`} onClick={() => setOpen((value) => !value)}><Bell />{unread > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs text-white">{unread}</span>}</button>{open && <div className="absolute right-0 top-9 z-50 w-80 max-w-[85vw] rounded-xl border bg-white p-3 shadow-xl"><h2 className="font-bold mb-2">Notifications</h2>{notifications.isPending && <p className="text-sm text-slate-500">Loading…</p>}{notifications.data?.length === 0 && <p className="text-sm text-slate-500">You have no notifications.</p>}{notifications.data?.map((item) => <div key={item.id} className={`border-t py-3 ${item.isRead ? 'opacity-60' : ''}`}><b className="text-sm">{item.title}</b><p className="text-sm text-slate-600">{item.message}</p>{item.notificationType === 'GANG_INVITATION' && !item.isRead && item.entityId ? <div className="flex gap-2 mt-2"><button className="btn btn-primary text-sm" onClick={() => respond.mutate({ gangId: item.entityId!, action: 'ACCEPT' })}>Accept</button><button className="btn text-sm" onClick={() => respond.mutate({ gangId: item.entityId!, action: 'DECLINE' })}>Decline</button></div> : item.notificationType === 'CONNECTION_REQUEST' && !item.isRead ? <Link className="mt-2 inline-block text-sm font-semibold text-blue-700" to="/friends" onClick={() => setOpen(false)}>Review in Friends</Link> : !item.isRead && <button className="mt-1 text-xs text-blue-700" onClick={() => markRead.mutate(item.id)}>Mark read</button>}</div>)}{respond.error && <p className="text-sm text-red-700">{getApiError(respond.error)}</p>}</div>}</div>;
}
