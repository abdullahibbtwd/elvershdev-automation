import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { studioApi } from '@/lib/studio-api';

export function VideosOverviewPage() {
  const queryClient = useQueryClient();

  const overviewQuery = useQuery({
    queryKey: ['studio', 'videos', 'overview'],
    queryFn: () => studioApi.videosOverview(),
  });

  const runMutation = useMutation({
    mutationFn: () => studioApi.generateVideos(),
    onSuccess: (data) => {
      const concept = typeof data.concept === 'string' ? data.concept : 'Saved to library';
      const publishes = Array.isArray(data.publishes)
        ? (data.publishes as Array<{ platform?: string; status?: string; reason?: string }>)
        : [];
      const failed = publishes.filter((p) => p.status === 'failed' || p.status === 'skipped');
      const published = publishes.filter((p) => p.status === 'published');

      if (failed.length && !published.length) {
        toast.error('Video generated, but social publish failed', {
          description: failed
            .map((p) => `${p.platform ?? 'channel'}: ${p.reason ?? p.status}`)
            .join(' · ')
            .slice(0, 240),
        });
      } else if (failed.length) {
        toast.warning('Video generated with partial publish', {
          description: `${published.map((p) => p.platform).join(', ')} ok · ${failed
            .map((p) => `${p.platform}: ${p.reason ?? p.status}`)
            .join(' · ')}`.slice(0, 240),
        });
      } else {
        toast.success('Bobo short video generated', {
          description:
            published.length > 0
              ? `${String(concept).slice(0, 120)} · published to ${published.map((p) => p.platform).join(', ')}`
              : String(concept),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['studio', 'videos'] });
    },
    onError: (error) =>
      toast.error('Video run failed', {
        description:
          error instanceof Error
            ? error.message.slice(0, 220)
            : 'Check OpenAI + XAI keys, and FB/IG/YouTube/TikTok channels.',
      }),
  });

  if (overviewQuery.isLoading) return <LoadingState label="Loading short videos…" />;
  if (overviewQuery.error || !overviewQuery.data) {
    return (
      <ErrorState
        message="Failed to load Short Videos overview"
        onRetry={() => void overviewQuery.refetch()}
      />
    );
  }

  const { total, recent, settings, readiness, character, selectedCharacters } = overviewQuery.data;
  const castLabel =
    (selectedCharacters?.length ? selectedCharacters : character ? [character] : [])
      .map((item) => item.name)
      .join(' + ') || 'Bobo';

  return (
    <div className="space-y-8">
      <PageHeader
        title="Short Videos"
        description={`${castLabel} comedy shorts — OpenAI → Grok video → Facebook, Instagram, YouTube & TikTok.`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/videos/library">Library</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/videos/settings">Settings</Link>
            </Button>
            <Button onClick={() => runMutation.mutate()} disabled={runMutation.isPending}>
              {runMutation.isPending ? 'Generating…' : 'Run now'}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="In library" value={String(total)} />
        <Stat
          label="Scheduler"
          value={settings.autoEnabled ? 'Automatic' : 'Manual'}
          hint={settings.scheduleTimes?.join(', ') || '—'}
        />
        <Stat
          label="Clip"
          value={`${settings.durationSeconds ?? 15}s · ${settings.aspectRatio ?? '9:16'} · ${settings.resolution ?? '480p'}`}
          hint={castLabel}
        />
        <Stat
          label="Publish"
          value={[
            settings.publishFacebook ? 'FB' : null,
            settings.publishInstagram ? 'IG' : null,
            settings.publishYouTube ? 'YT' : null,
            settings.publishTikTok ? 'TT' : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Off'}
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">How automation works</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Turn Automatic on in Short Videos → Settings and set times.</li>
          <li>Connect Facebook, Instagram, YouTube & TikTok under Channels.</li>
          <li>Keep OPENAI_API_KEY and XAI_API_KEY set (Grok video).</li>
          <li>
            At each time: OpenAI invents a Bobo motion joke → Grok generates a 9:16 short → publish
            to enabled platforms (FB/IG Reels, YouTube, TikTok).
          </li>
        </ol>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <Pill ok={Boolean(readiness?.openaiReady)} label="OpenAI" />
          <Pill ok={Boolean(readiness?.grokVideoReady)} label="Grok video" />
          <Pill ok={settings.autoEnabled} label="Auto schedule" />
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent</h2>
          <Link to="/videos/library" className="text-sm text-primary hover:underline">
            View library
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No Bobo shorts yet"
            description="Click Run now, or enable the automatic scheduler in Settings."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-secondary/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Concept</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => (
                  <tr key={item.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-3">
                      {String(
                        item.metadata?.concept ?? item.originalName ?? item.id.slice(0, 8),
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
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

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function Pill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={
        ok
          ? 'rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300'
          : 'rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-700 dark:text-amber-300'
      }
    >
      {label}: {ok ? 'ready' : 'check setup'}
    </span>
  );
}
