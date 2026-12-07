import { Download, FileIcon, Music2, Play, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  MediaPreviewDialog,
  type MediaPreviewItem,
  type MediaPreviewKind,
} from '@/components/media/MediaPreviewDialog';
import { Button } from '@/components/ui/button';
import { downloadMediaAsset, fetchMediaDownloadUrl } from '@/lib/media-download';
import { cn } from '@/lib/utils';

export type MediaLibraryGridItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  kind: MediaPreviewKind;
  mimeType?: string | null;
  filename?: string | null;
  meta?: string | null;
};

type MediaLibraryGridProps = {
  items: MediaLibraryGridItem[];
  onDelete?: (id: string) => void;
  deletingId?: string | null;
  extraActions?: (item: MediaLibraryGridItem) => React.ReactNode;
};

function MediaThumbCard({
  item,
  onOpen,
  onDelete,
  deleting,
  extraActions,
}: {
  item: MediaLibraryGridItem;
  onOpen: () => void;
  onDelete?: (id: string) => void;
  deleting?: boolean;
  extraActions?: React.ReactNode;
}) {
  const [downloading, setDownloading] = useState(false);
  const urlQuery = useQuery({
    queryKey: ['media', 'preview-url', item.id],
    queryFn: () => fetchMediaDownloadUrl(item.id),
    staleTime: 10 * 60_000,
    retry: 1,
  });

  const url = urlQuery.data;
  const filename =
    item.filename ||
    item.title ||
    (item.kind === 'VIDEO' ? 'video.mp4' : item.kind === 'IMAGE' ? 'image.png' : 'media');

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <button
        type="button"
        onClick={onOpen}
        className="group relative block aspect-[4/5] w-full overflow-hidden bg-slate-950 text-left"
        aria-label={
          item.kind === 'VIDEO'
            ? `Play ${item.title}`
            : item.kind === 'IMAGE'
              ? `View ${item.title}`
              : `Open ${item.title}`
        }
      >
        {urlQuery.isLoading ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Loading…
          </div>
        ) : urlQuery.isError || !url ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
            {item.kind === 'AUDIO' ? (
              <Music2 className="h-10 w-10" />
            ) : (
              <FileIcon className="h-10 w-10" />
            )}
            <span className="text-xs">Preview unavailable</span>
          </div>
        ) : item.kind === 'IMAGE' ? (
          <img
            src={url}
            alt={item.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : item.kind === 'VIDEO' ? (
          <>
            <video
              src={`${url}#t=0.1`}
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
              onLoadedMetadata={(event) => {
                const video = event.currentTarget;
                if (video.currentTime < 0.05) {
                  try {
                    video.currentTime = 0.1;
                  } catch {
                    // Some browsers block seek before enough data is buffered.
                  }
                }
              }}
            />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </span>
            </span>
          </>
        ) : item.kind === 'AUDIO' ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-200">
            <Music2 className="h-12 w-12" />
            <span className="text-sm font-medium">Play audio</span>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
            <FileIcon className="h-10 w-10" />
            <span className="text-xs">Open file</span>
          </div>
        )}
      </button>

      <div className="space-y-3 p-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium leading-snug">{item.title}</h3>
          {item.subtitle ? (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.subtitle}</p>
          ) : null}
          {item.meta ? (
            <p className="mt-1 text-[11px] text-muted-foreground">{item.meta}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onOpen}>
            {item.kind === 'VIDEO' || item.kind === 'AUDIO' ? 'Play' : 'View'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={downloading}
            onClick={() => {
              setDownloading(true);
              void downloadMediaAsset(item.id, filename)
                .then(() => toast.success('Download started'))
                .catch(() => toast.error('Download failed'))
                .finally(() => setDownloading(false));
            }}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {downloading ? '…' : 'Download'}
          </Button>
          {extraActions}
          {onDelete ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={deleting}
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function MediaLibraryGrid({
  items,
  onDelete,
  deletingId,
  extraActions,
}: MediaLibraryGridProps) {
  const [preview, setPreview] = useState<MediaPreviewItem | null>(null);

  return (
    <>
      <div
        className={cn(
          'grid gap-4',
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
        )}
      >
        {items.map((item) => (
          <MediaThumbCard
            key={item.id}
            item={item}
            onOpen={() =>
              setPreview({
                id: item.id,
                title: item.title,
                subtitle: item.subtitle,
                kind: item.kind,
                mimeType: item.mimeType,
                filename: item.filename,
              })
            }
            onDelete={onDelete}
            deleting={deletingId === item.id}
            extraActions={extraActions?.(item)}
          />
        ))}
      </div>

      <MediaPreviewDialog
        item={preview}
        open={Boolean(preview)}
        onOpenChange={(next) => {
          if (!next) setPreview(null);
        }}
      />
    </>
  );
}
