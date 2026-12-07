import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { downloadMediaAsset, fetchMediaDownloadUrl } from '@/lib/media-download';

export type MediaPreviewKind = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'OTHER';

export type MediaPreviewItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  kind: MediaPreviewKind;
  mimeType?: string | null;
  filename?: string | null;
};

function resolveKind(item: MediaPreviewItem): MediaPreviewKind {
  if (item.kind !== 'OTHER') return item.kind;
  const mime = item.mimeType?.toLowerCase() ?? '';
  if (mime.startsWith('image/')) return 'IMAGE';
  if (mime.startsWith('video/')) return 'VIDEO';
  if (mime.startsWith('audio/')) return 'AUDIO';
  return 'OTHER';
}

export function MediaPreviewDialog({
  item,
  open,
  onOpenChange,
}: {
  item: MediaPreviewItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !item) {
      setUrl(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setUrl(null);

    void fetchMediaDownloadUrl(item.id)
      .then((nextUrl) => {
        if (!cancelled) setUrl(nextUrl);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load media preview');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, item]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  if (!open || !item) return null;

  const kind = resolveKind(item);
  const filename =
    item.filename ||
    item.title ||
    (kind === 'VIDEO' ? 'video.mp4' : kind === 'IMAGE' ? 'image.png' : 'media');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">{item.title}</h2>
            {item.subtitle ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.subtitle}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!item.id || downloading}
              onClick={() => {
                setDownloading(true);
                void downloadMediaAsset(item.id, filename)
                  .then(() => toast.success('Download started'))
                  .catch(() => toast.error('Download failed'))
                  .finally(() => setDownloading(false));
              }}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              {downloading ? 'Downloading…' : 'Download'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => onOpenChange(false)}
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex min-h-[240px] flex-1 items-center justify-center bg-slate-950 p-4">
          {loading ? (
            <p className="text-sm text-slate-300">Loading preview…</p>
          ) : error ? (
            <p className="text-sm text-red-300">{error}</p>
          ) : !url ? (
            <p className="text-sm text-slate-300">No preview available</p>
          ) : kind === 'VIDEO' ? (
            <video
              key={url}
              src={url}
              controls
              autoPlay
              playsInline
              className="max-h-[70vh] w-full rounded-lg bg-black object-contain"
            />
          ) : kind === 'IMAGE' ? (
            <img
              key={url}
              src={url}
              alt={item.title}
              className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain"
            />
          ) : kind === 'AUDIO' ? (
            <audio key={url} src={url} controls autoPlay className="w-full max-w-lg" />
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-300">Preview is not available for this file type.</p>
              <Button
                type="button"
                size="sm"
                onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
              >
                Open file
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
