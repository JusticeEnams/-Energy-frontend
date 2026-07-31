import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { ApiResponse, api, getApiError } from '../services/api';

type Notification = {
  id: string;
  notificationType: string;
  entityId: string | null;
  title: string;
  message: string;
  isRead: boolean;
};

function notificationDestination(item: Notification) {
  switch (item.notificationType) {
    case 'CONNECTION_REQUEST': return '/friends#incoming-requests';
    case 'CONNECTION_ACCEPTED': return '/friends#my-friends';
    case 'GANG_INVITATION': return '/gangs#invitations';
    default: return '/feed';
  }
}

export function NotificationBar() {
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const notifications = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get<ApiResponse<Notification[]>>('/notifications')).data.data,
    refetchInterval: 30_000,
  });
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    queryClient.invalidateQueries({ queryKey: ['gangs'] }),
    queryClient.invalidateQueries({ queryKey: ['gang-invitations'] }),
  ]);
  const respond = useMutation({
    mutationFn: ({ gangId, action }: { gangId: string; action: 'ACCEPT' | 'DECLINE' }) => api.patch(`/gangs/${gangId}/invitation`, { action }),
    onSuccess: async (_data, variables) => {
      await refresh();
      setOpen(false);
      if (variables.action === 'ACCEPT') navigate(`/gangs/${variables.gangId}`);
    },
  });
  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const unread = notifications.data?.filter((item) => !item.isRead).length || 0;

  function openNotification(item: Notification) {
    setOpen(false);
    if (!item.isRead) markRead.mutate(item.id);
  }

  return <div className="relative"><button className="relative" aria-label={`Notifications (${unread} unread)`} onClick={() => setOpen((value) => !value)}><Bell />{unread > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs text-white">{unread}</span>}</button>{open && <div className="absolute right-0 top-9 z-50 w-80 max-w-[85vw] rounded-xl border bg-white p-3 shadow-xl"><h2 className="mb-2 font-bold">Notifications</h2>{notifications.isPending && <p className="text-sm text-slate-500">Loading…</p>}{notifications.data?.length === 0 && <p className="text-sm text-slate-500">You have no notifications.</p>}{notifications.data?.map((item) => <div key={item.id} className={`border-t py-3 ${item.isRead ? 'opacity-60' : ''}`}><Link className="block rounded-lg p-1 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600" href={notificationDestination(item)} onClick={() => openNotification(item)}><b className="text-sm">{item.title}</b><p className="text-sm text-slate-600">{item.message}</p><span className="mt-1 block text-xs font-semibold text-blue-700">Open</span></Link>{item.notificationType === 'GANG_INVITATION' && !item.isRead && item.entityId && <div className="mt-2 flex gap-2"><button className="btn btn-primary text-sm" disabled={respond.isPending} onClick={() => respond.mutate({ gangId: item.entityId!, action: 'ACCEPT' })}>Accept</button><button className="btn text-sm" disabled={respond.isPending} onClick={() => respond.mutate({ gangId: item.entityId!, action: 'DECLINE' })}>Decline</button></div>}</div>)}{(respond.error || markRead.error) && <p className="text-sm text-red-700">{getApiError(respond.error || markRead.error)}</p>}</div>}</div>;
}
