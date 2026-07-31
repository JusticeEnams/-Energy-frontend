import { useEffect, useState } from 'react';
import { api } from '../services/api';

export type PostMedia = { id: string; mediaType: 'IMAGE' | 'VIDEO'; originalFilename: string | null };

export function AuthenticatedMedia({ media }: { media: PostMedia }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let active = true; let objectUrl = '';
    api.get(`/posts/media/${media.id}`, { responseType: 'blob' }).then((response) => {
      objectUrl = URL.createObjectURL(response.data); if (active) setUrl(objectUrl);
    }).catch(() => { if (active) setUrl(''); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [media.id]);
  if (!url) return <div className="grid min-h-32 place-items-center rounded-xl bg-slate-100 text-sm text-slate-500">Loading protected media…</div>;
  return media.mediaType === 'IMAGE'
    ? <img className="max-h-[520px] w-full rounded-xl object-contain bg-black" src={url} alt={media.originalFilename || 'Post attachment'} />
    : <video className="max-h-[520px] w-full rounded-xl bg-black" src={url} controls preload="metadata">Your browser cannot play this video.</video>;
}
