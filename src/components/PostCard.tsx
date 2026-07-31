import { FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, getApiError } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { AuthenticatedMedia, PostMedia } from './AuthenticatedMedia';

export type FeedComment = { id: string; content: string; isEdited: boolean; author: { id: string; firstName: string; lastName: string } };
export type FeedPost = { id: string; content: string; isEdited: boolean; audienceType: string; author: { id: string; firstName: string; lastName: string }; comments: FeedComment[]; media: PostMedia[] };

export function PostCard({ post, queryKey = ['feed'] }: { post: FeedPost; queryKey?: string[] }) {
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content);
  const [comment, setComment] = useState('');
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const editPost = useMutation({ mutationFn: () => api.patch(`/posts/${post.id}`, { content: draft }), onSuccess: async () => { setEditing(false); await refresh(); } });
  const deletePost = useMutation({ mutationFn: () => api.delete(`/posts/${post.id}`), onSuccess: refresh });
  const addComment = useMutation({ mutationFn: () => api.post(`/posts/${post.id}/comments`, { content: comment }), onSuccess: async () => { setComment(''); await refresh(); } });
  const editComment = useMutation({ mutationFn: ({ id, content }: { id: string; content: string }) => api.patch(`/posts/${post.id}/comments/${id}`, { content }), onSuccess: refresh });
  const deleteComment = useMutation({ mutationFn: (id: string) => api.delete(`/posts/${post.id}/comments/${id}`), onSuccess: refresh });
  const error = editPost.error || deletePost.error || addComment.error || editComment.error || deleteComment.error;

  function submitComment(event: FormEvent) { event.preventDefault(); if (comment.trim()) addComment.mutate(); }

  return <article className="card space-y-3">
    <div className="flex justify-between gap-3"><b>{post.author.firstName} {post.author.lastName}</b><span className="text-xs bg-slate-100 px-2 py-1 rounded">{post.audienceType.replace('_', ' ')}</span></div>
    {editing ? <div className="space-y-2"><textarea className="input" aria-label="Edit post" value={draft} onChange={(event) => setDraft(event.target.value)} /><div className="flex gap-2"><button className="btn btn-primary" onClick={() => editPost.mutate()} disabled={!draft.trim()}>Save post</button><button className="btn" onClick={() => { setEditing(false); setDraft(post.content); }}>Cancel</button></div></div> : <p>{post.content} {post.isEdited && <span className="text-xs text-slate-400">(edited)</span>}</p>}
    {post.media?.length > 0 && <div className="grid gap-3">{post.media.map((item) => <AuthenticatedMedia key={item.id} media={item} />)}</div>}
    {currentUser?.id === post.author.id && !editing && <div className="flex gap-2"><button className="text-sm text-blue-700" onClick={() => setEditing(true)}>Edit post</button><button className="text-sm text-red-700" onClick={() => { if (confirm('Delete this post?')) deletePost.mutate(); }}>Delete post</button></div>}
    <div className="border-t pt-3 space-y-3">
      {post.comments.map((item) => <div key={item.id} className="rounded-lg bg-slate-50 p-3"><b className="text-sm">{item.author.firstName} {item.author.lastName}</b><p className="text-sm">{item.content} {item.isEdited && <span className="text-xs text-slate-400">(edited)</span>}</p>{currentUser?.id === item.author.id && <div className="flex gap-2 mt-1"><button className="text-xs text-blue-700" onClick={() => { const next = prompt('Edit your comment', item.content); if (next?.trim()) editComment.mutate({ id: item.id, content: next }); }}>Edit</button><button className="text-xs text-red-700" onClick={() => { if (confirm('Delete this comment?')) deleteComment.mutate(item.id); }}>Delete</button></div>}</div>)}
      <form className="flex gap-2" onSubmit={submitComment}><input className="input" aria-label="New comment" placeholder="Write a respectful comment…" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={5000} /><button className="btn" disabled={!comment.trim() || addComment.isPending}>Comment</button></form>
      {error && <p className="text-sm text-red-700">{getApiError(error)}</p>}
    </div>
  </article>;
}
