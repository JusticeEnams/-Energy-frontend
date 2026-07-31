import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FeedPost, PostCard } from '../components/PostCard';
import { ApiResponse, api, getApiError } from '../services/api';

export function FeedPage() {
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [audienceType, setAudienceType] = useState<'FRIENDS' | 'ONLY_ME'>('FRIENDS');
  const [files, setFiles] = useState<File[]>([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  const feed = useQuery({
    queryKey: ['feed'],
    queryFn: async () => {
      const response = await api.get<ApiResponse<FeedPost[]>>('/posts/feed');
      return response.data.data;
    },
  });

  const createPost = useMutation({
    mutationFn: async () => {
      const form = new FormData(); form.append('content', content); form.append('audienceType', audienceType); files.forEach((file) => form.append('media', file));
      const response = await api.post<ApiResponse<FeedPost>>('/posts', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      return response.data.data;
    },
    onSuccess: async () => {
      setContent('');
      setFiles([]); setFileInputKey((value) => value + 1);
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (content.trim()) createPost.mutate();
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Cabin Feed</h1>
        <p className="text-slate-500">Only you, accepted friends, and your gangs appear here.</p>
      </div>

      <form className="card" onSubmit={submit}>
        <textarea
          className="input"
          placeholder="Share something with your chosen circle..."
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={10_000}
        />
        {createPost.error && (
          <p className="mt-2 text-sm text-red-700">{getApiError(createPost.error)}</p>
        )}
        <div className="flex justify-between mt-3 gap-3">
          <label className="btn cursor-pointer">Add photos/videos<input key={fileInputKey} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 4))} /></label>
          <select
            className="input max-w-48"
            value={audienceType}
            onChange={(event) => setAudienceType(event.target.value as 'FRIENDS' | 'ONLY_ME')}
          >
            <option value="FRIENDS">Accepted friends</option>
            <option value="ONLY_ME">Only me</option>
          </select>
          <button
            className="btn btn-primary disabled:opacity-60"
            disabled={!content.trim() || createPost.isPending}
          >
            {createPost.isPending ? 'Posting…' : 'Post'}
          </button>
        </div>
        {files.length > 0 && <p className="mt-2 text-xs text-slate-500">{files.length} attachment{files.length === 1 ? '' : 's'} selected · maximum 4 files, 50 MB each</p>}
      </form>

      {feed.isPending && <div className="card text-slate-500">Loading your feed…</div>}
      {feed.error && <div className="card text-red-700">{getApiError(feed.error)}</div>}
      {feed.data?.length === 0 && <div className="card text-slate-500">Your feed is empty.</div>}
      {feed.data?.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </section>
  );
}
