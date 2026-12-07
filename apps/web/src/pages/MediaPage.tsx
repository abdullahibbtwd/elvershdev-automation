import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Library } from 'lucide-react';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { MediaLibraryGrid } from '@/components/media/MediaLibraryGrid';
import type { MediaPreviewKind } from '@/components/media/MediaPreviewDialog';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { api } from '@/lib/api';

type MediaAssetRow = {
  id: string;
  originalName?: string | null;
  type: string;
  mimeType?: string | null;
  fileSize?: number | null;
  createdAt?: string;
};

function toPreviewKind(type: string): MediaPreviewKind {
  if (type === 'IMAGE' || type === 'VIDEO' || type === 'AUDIO') return type;
  return 'OTHER';
}

export function MediaPage() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  const [type, setType] = useState(searchParams.get('type') ?? '');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['media', type],
    queryFn: async () => {
      const res = await api.get('/media', {
        params: { type: type || undefined, limit: 50 },
      });
      return res.data;
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post('/media/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: () => {
      toast.success('Media uploaded');
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
    onError: () => toast.error('Upload failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/media/${id}`),
    onSuccess: () => {
      toast.success('Media deleted');
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
  });

  const assets = (data?.data ?? []) as MediaAssetRow[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Media Library</h1>
        </div>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="image/*,audio/*,video/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadMutation.mutate(file);
              e.target.value = '';
            }}
          />
          <Button onClick={() => inputRef.current?.click()} disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? 'Uploading…' : 'Upload media'}
          </Button>
        </div>
      </div>

      <Select
        className="w-[180px]"
        value={type}
        onChange={(e) => setType(e.target.value)}
        options={[
          { value: '', label: 'All types' },
          ...['IMAGE', 'AUDIO', 'VIDEO'].map((t) => ({ value: t, label: t })),
        ]}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message="Failed to load media" onRetry={() => void refetch()} />
      ) : assets.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No media assets"
          description="Upload images, audio or video to associate with projects."
          actionLabel="Upload media"
          onAction={() => inputRef.current?.click()}
        />
      ) : (
        <MediaLibraryGrid
          items={assets.map((asset) => ({
            id: asset.id,
            title: asset.originalName || asset.id.slice(0, 8),
            kind: toPreviewKind(asset.type),
            mimeType: asset.mimeType,
            filename: asset.originalName,
            meta: [
              asset.type,
              asset.fileSize ? `${Math.round(asset.fileSize / 1024)} KB` : null,
              asset.createdAt ? new Date(asset.createdAt).toLocaleString() : null,
            ]
              .filter(Boolean)
              .join(' · '),
          }))}
          onDelete={(id) => deleteMutation.mutate(id)}
          deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
        />
      )}
    </div>
  );
}
