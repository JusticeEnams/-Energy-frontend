import { FormEvent, useState } from 'react';
import { Link, useRoute } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FeedPost, PostCard } from '../components/PostCard';
import { ApiResponse, api, getApiError } from '../services/api';

type Room = { id: string; name: string; description: string | null; members: Array<{ userId: string }>; posts: FeedPost[] };

export function GangRoomPage() {
  const [, params] = useRoute('/gangs/:gangId'); const gangId = params?.gangId ?? ''; const queryClient = useQueryClient(); const [content, setContent] = useState(''); const [files, setFiles] = useState<File[]>([]); const [fileInputKey, setFileInputKey] = useState(0);
  const room = useQuery({ queryKey: ['gang-room', gangId], queryFn: async () => (await api.get<ApiResponse<Room>>(`/gangs/${gangId}/room`)).data.data });
  const createPost = useMutation({ mutationFn: () => { const form = new FormData(); form.append('content', content); form.append('audienceType', 'GANG'); form.append('gangId', gangId); files.forEach((file) => form.append('media', file)); return api.post('/posts', form, { headers: { 'Content-Type': 'multipart/form-data' } }); }, onSuccess: async () => { setContent(''); setFiles([]); setFileInputKey((value) => value + 1); await queryClient.invalidateQueries({ queryKey: ['gang-room', gangId] }); } });
  function submit(event: FormEvent) { event.preventDefault(); if (content.trim()) createPost.mutate(); }
  if (room.error) return <section className="card text-red-700">{getApiError(room.error)} <Link className="block mt-3 text-blue-700" href="/gangs">Back to gangs</Link></section>;
  if (!room.data) return <div className="card text-slate-500">Opening private room…</div>;
  return <section className="space-y-4"><div><Link className="text-sm text-blue-700" href="/gangs">← All gangs</Link><h1 className="text-3xl font-bold">{room.data.name}</h1><p className="text-slate-500">{room.data.description || 'Private gang room'} · {room.data.members.length} members</p></div><form className="card space-y-3" onSubmit={submit}><textarea className="input" placeholder={`Share something privately with ${room.data.name}…`} value={content} onChange={(event) => setContent(event.target.value)} maxLength={10_000} /><label className="btn inline-block cursor-pointer">Add photos/videos<input key={fileInputKey} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 4))} /></label>{files.length > 0 && <p className="text-xs text-slate-500">{files.length} attachment{files.length === 1 ? '' : 's'} selected</p>}<button className="btn btn-primary" disabled={!content.trim() || createPost.isPending}>Post to gang</button>{createPost.error && <p className="text-sm text-red-700">{getApiError(createPost.error)}</p>}</form>{room.data.posts.length === 0 && <div className="card text-slate-500">No gang posts yet.</div>}{room.data.posts.map((post) => <PostCard key={post.id} post={post} queryKey={['gang-room', gangId]} />)}</section>;
}
