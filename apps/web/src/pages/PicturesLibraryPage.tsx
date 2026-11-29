import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { studioApi, type PictureAsset, type PicturePublishAttempt } from '@/lib/studio-api';

function statusTone(status: string) {
  if (status === 'PUBLISHED') return 'text-emerald-700';
  if (status === 'FAILED') return 'text-red-600';
  if (status === 'PUBLISHING') return 'text-amber-700';
  return 'text-muted-foreground';
}

function PublishCell({ publishes }: { publishes?: PicturePublishAttempt[] }) {
  if (!publishes?.length) {
    return <span className="text-muted-foreground">Not published</span>;
  }
  return (
    <div className="space-y-1">
      {publishes.map((p) => (
        <div key={p.id} className="text-xs leading-snug">
          <span className="font-medium">{p.platform}</span>{' '}
          <span className={statusTone(p.status)}>{p.status}</span>
          {p.status === 'FAILED' && p.errorMessage ? (
            <div className="max-w-[220px] truncate text-muted-foreground" title={p.errorMessage}>
              {p.errorMessage}
            </div>
          ) : null}
          {p.postUrl ? (
            <a
              href={p.postUrl}
              target="_blank"
              rel="noreferrer"
              className="block text-primary underline-offset-2 hover:underline"
            >
              View post
            </a>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function PicturesLibraryPage() {
  const queryClient = useQueryClient();
  const libraryQuery = useQuery({
    queryKey: ['studio', 'pictures', 'library'],
    queryFn: () => studioApi.picturesLibrary(),
  });
  const historyQuery = useQuery({
    queryKey: ['studio', 'pictures', 'publish-history'],
    queryFn: () => studioApi.picturesPublishHistory(),
  });

  const downloadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.get(`/media/${id}/download-url`);
      return res.data.data.url as string;
    },
    onSuccess: (url) => window.open(url, '_blank', 'noopener,noreferrer'),
    onError: () => toast.error('Could not open download'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/media/${id}`),
    onSuccess: () => {
      toast.success('Deleted');
      void queryClient.invalidateQueries({ queryKey: ['studio', 'pictures'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const republishMutation = useMutation({
    mutationFn: (mediaId: string) => studioApi.republishPicture(mediaId),
    onSuccess: (data) => {
      const publishes = data.publishes ?? [];
      const failed = publishes.filter((p) => p.status === 'failed' || p.status === 'skipped');
      const published = publishes.filter((p) => p.status === 'published');
      if (failed.length && !published.length) {
        toast.error('Publish retry failed', {
          description: failed
            .map((p) => `${p.platform}: ${p.reason ?? p.status}`)
            .join(' · ')
            .slice(0, 240),
        });
      } else if (failed.length) {
        toast.warning('Partial publish', {
          description: `${published.map((p) => p.platform).join(', ')} ok · ${failed
            .map((p) => `${p.platform}: ${p.reason ?? p.status}`)
            .join(' · ')}`.slice(0, 240),
        });
      } else {
        toast.success('Published', {
          description: published.map((p) => p.platform).join(', ') || 'Done',
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['studio', 'pictures'] });
    },
    onError: (error) =>
      toast.error('Publish retry failed', {
        description: error instanceof Error ? error.message.slice(0, 220) : 'Unknown error',
      }),
  });

  if (libraryQuery.isLoading) return <LoadingState label="Loading library…" />;
  if (libraryQuery.error || !libraryQuery.data) {
    return (
      <ErrorState
        message="Failed to load Pictures library"
        onRetry={() => void libraryQuery.refetch()}
      />
    );
  }

  const items = libraryQuery.data.items;
  const history = historyQuery.data?.items ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Pictures library"
        description="Generated Bobo pictures with publish status. Retry publish without regenerating."
        actions={
          <Button asChild>
            <Link to="/pictures">Generate</Link>
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="Library empty"
          description="Generate pictures from the Pictures overview."
          actionLabel="Go to overview"
          onAction={() => {
            window.location.href = '/pictures';
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-secondary/40 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Concept</th>
                <th className="px-4 py-3 font-medium">Publish</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: PictureAsset) => (
                <tr key={item.id} className="border-b border-border/70 last:border-0">
                  <td className="px-4 py-3">
                    <div className="max-w-md font-medium leading-snug">
                      {item.concept ?? item.originalName ?? item.id.slice(0, 8)}
                    </div>
                    {item.caption ? (
                      <div className="mt-1 max-w-md truncate text-xs text-muted-foreground">
                        {item.caption}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <PublishCell publishes={item.publishes} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadMutation.mutate(item.id)}
                      >
                        Open
                      </Button>
                      <Button
                        size="sm"
                        disabled={republishMutation.isPending}
                        onClick={() => republishMutation.mutate(item.id)}
                      >
                        {item.publishSummary?.published ? 'Republish' : 'Retry publish'}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteMutation.mutate(item.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Publish history</h2>
        <p className="text-sm text-muted-foreground">
          Every Facebook/Instagram attempt for Studio pictures (including failed retries).
        </p>
        {historyQuery.isLoading ? (
          <LoadingState label="Loading publish history…" />
        ) : history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No publish attempts yet.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-secondary/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{row.platform}</td>
                    <td className={`px-4 py-3 ${statusTone(row.status)}`}>{row.status}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.postUrl ? (
                        <a
                          href={row.postUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline-offset-2 hover:underline"
                        >
                          Open post
                        </a>
                      ) : (
                        <span className="line-clamp-2" title={row.errorMessage ?? undefined}>
                          {row.errorMessage ?? row.concept ?? '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
