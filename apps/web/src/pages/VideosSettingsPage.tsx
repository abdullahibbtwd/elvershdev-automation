import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { ChoiceGroup } from '@/components/ui/choice-group';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CharacterSelect } from '@/components/studio/CharacterSelect';
import { ContentTypeSelect } from '@/components/studio/ContentTypeSelect';
import { studioApi, type StudioContentType } from '@/lib/studio-api';

const ASPECTS = [
  { value: '9:16', label: '9:16' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
];

const DURATIONS = [
  { value: '5', label: '5s' },
  { value: '8', label: '8s' },
  { value: '10', label: '10s' },
  { value: '12', label: '12s' },
  { value: '15', label: '15s' },
];

const RESOLUTIONS = [
  { value: '480p', label: '480p' },
  { value: '720p', label: '720p' },
];

export function VideosSettingsPage() {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(true);
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [timezone, setTimezone] = useState('Africa/Lagos');
  const [scheduleTimes, setScheduleTimes] = useState('10:00, 16:00, 20:00');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [durationSeconds, setDurationSeconds] = useState('15');
  const [resolution, setResolution] = useState('480p');
  const [publishFacebook, setPublishFacebook] = useState(true);
  const [publishInstagram, setPublishInstagram] = useState(true);
  const [publishYouTube, setPublishYouTube] = useState(true);
  const [publishTikTok, setPublishTikTok] = useState(true);
  const [characterIds, setCharacterIds] = useState<string[]>(['bobo']);
  const [contentType, setContentType] = useState<StudioContentType>('funny');
  const [funnyStyle, setFunnyStyle] = useState('relatable');
  const [educationalNiche, setEducationalNiche] = useState('general_knowledge');
  const [presentationStyle, setPresentationStyle] = useState('storytelling');

  const settingsQuery = useQuery({
    queryKey: ['studio', 'videos', 'settings'],
    queryFn: () => studioApi.getVideoSettings(),
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    const data = settingsQuery.data;
    setEnabled(data.enabled ?? true);
    setAutoEnabled(data.autoEnabled ?? false);
    setTimezone(data.timezone || 'Africa/Lagos');
    setScheduleTimes(
      Array.isArray(data.scheduleTimes) && data.scheduleTimes.length > 0
        ? data.scheduleTimes.join(', ')
        : '10:00, 16:00, 20:00',
    );
    setAspectRatio(data.aspectRatio || '9:16');
    setDurationSeconds(String(data.durationSeconds ?? 15));
    setResolution(data.resolution === '720p' ? '720p' : '480p');
    setPublishFacebook(data.publishFacebook ?? true);
    setPublishInstagram(data.publishInstagram ?? true);
    setPublishYouTube(data.publishYouTube ?? true);
    setPublishTikTok(data.publishTikTok ?? true);
    setCharacterIds(
      data.characterIds?.length
        ? data.characterIds
        : data.characterId
          ? [data.characterId]
          : ['bobo'],
    );
    setContentType(data.contentType === 'educational' ? 'educational' : 'funny');
    setFunnyStyle(data.funnyStyle || 'relatable');
    setEducationalNiche(data.educationalNiche || 'general_knowledge');
    setPresentationStyle(data.presentationStyle || 'storytelling');
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const times = scheduleTimes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => {
          const [h, m] = t.split(':');
          return `${String(Number(h)).padStart(2, '0')}:${String(m ?? '00').padStart(2, '0')}`;
        });
      if (times.length < 1) {
        throw new Error('Add at least one schedule time like 10:00');
      }
      return studioApi.updateVideoSettings({
        enabled,
        autoEnabled,
        timezone: timezone.trim() || 'Africa/Lagos',
        scheduleTimes: times,
        aspectRatio,
        durationSeconds: Number(durationSeconds) || 15,
        resolution,
        publishFacebook,
        publishInstagram,
        publishYouTube,
        publishTikTok,
        characterIds,
        contentType,
        funnyStyle,
        educationalNiche,
        presentationStyle,
      });
    },
    onSuccess: () => {
      toast.success('Short Videos settings saved');
      void queryClient.invalidateQueries({ queryKey: ['studio', 'videos'] });
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string | string[]; error?: { message?: string } } } })
          ?.response?.data?.error?.message ||
        (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message ||
        (err as Error)?.message ||
        'Failed to save settings';
      toast.error(Array.isArray(message) ? message.join(', ') : String(message));
    },
  });

  if (settingsQuery.isLoading) return <LoadingState />;
  if (settingsQuery.error || !settingsQuery.data) {
    return (
      <ErrorState
        message="Failed to load Short Videos settings"
        onRetry={() => void settingsQuery.refetch()}
      />
    );
  }

  const readiness = settingsQuery.data.readiness;
  const characters = settingsQuery.data.characters ?? [];
  const selected =
    settingsQuery.data.selectedCharacters?.filter((character) =>
      characterIds.includes(character.id),
    ) ?? characters.filter((character) => characterIds.includes(character.id));
  const castLabel = selected.map((character) => character.name).join(' + ') || 'Bobo';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Short Videos settings"
        description="Short videos on a schedule. Pick characters and content type independently, then publish to Facebook, Instagram, YouTube and TikTok."
        actions={
          <Button asChild variant="outline">
            <Link to="/channels">Connect channels</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatusCard
          label="OpenAI prompts"
          ok={Boolean(readiness?.openaiReady)}
          detail={readiness?.openaiMock ? 'Mock mode' : 'Live'}
        />
        <StatusCard
          label="Grok video"
          ok={Boolean(readiness?.grokVideoReady)}
          detail={readiness?.grokVideoMock ? 'Mock mode' : 'Live'}
        />
        <StatusCard label="Characters" ok detail={castLabel} />
      </div>

      <div className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-5">
        <Field label="Characters">
          <CharacterSelect
            characters={characters}
            selectedIds={characterIds}
            onChange={setCharacterIds}
          />
          <p className="text-xs text-muted-foreground">
            Select Bobo, Kiko, or both for this lane. Pictures has its own selection.
          </p>
        </Field>

        <Field label="Content type">
          <ContentTypeSelect
            contentType={contentType}
            onContentTypeChange={setContentType}
            funnyStyle={funnyStyle}
            onFunnyStyleChange={setFunnyStyle}
            educationalNiche={educationalNiche}
            onEducationalNicheChange={setEducationalNiche}
            presentationStyle={presentationStyle}
            onPresentationStyleChange={setPresentationStyle}
            funnyStyles={settingsQuery.data.funnyStyles}
            educationalNiches={settingsQuery.data.educationalNiches}
            presentationStyles={settingsQuery.data.presentationStyles}
          />
        </Field>

        <Field label="Lane">
          <ChoiceGroup
            value={enabled ? 'on' : 'off'}
            onChange={(v) => setEnabled(v === 'on')}
            options={[
              { value: 'on', label: 'Enabled' },
              { value: 'off', label: 'Disabled' },
            ]}
            size="sm"
          />
        </Field>

        <Field label="Automatic scheduler">
          <ChoiceGroup
            value={autoEnabled ? 'on' : 'off'}
            onChange={(v) => setAutoEnabled(v === 'on')}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            size="sm"
          />
          <p className="text-xs text-muted-foreground">
            When On: at each schedule time → OpenAI writes a {contentType} video prompt for the
            selected characters → Grok makes the short → publish to enabled platforms.
          </p>
        </Field>

        <Field label="Timezone">
          <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        </Field>

        <Field label="Schedule times">
          <Input
            value={scheduleTimes}
            onChange={(e) => setScheduleTimes(e.target.value)}
            placeholder="10:00, 16:00, 20:00"
          />
        </Field>

        <Field label="Clip length">
          <ChoiceGroup
            value={durationSeconds}
            onChange={setDurationSeconds}
            options={DURATIONS}
            size="sm"
          />
        </Field>

        <Field label="Aspect ratio">
          <ChoiceGroup value={aspectRatio} onChange={setAspectRatio} options={ASPECTS} size="sm" />
        </Field>

        <Field label="Resolution">
          <ChoiceGroup
            value={resolution}
            onChange={setResolution}
            options={RESOLUTIONS}
            size="sm"
          />
          <p className="text-xs text-muted-foreground">
            Used for Grok video generation. Default is 480p (cheaper). Choose 720p for sharper output.
          </p>
        </Field>

        <Field label="Publish to Facebook">
          <ChoiceGroup
            value={publishFacebook ? 'on' : 'off'}
            onChange={(v) => setPublishFacebook(v === 'on')}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            size="sm"
          />
        </Field>

        <Field label="Publish to Instagram">
          <ChoiceGroup
            value={publishInstagram ? 'on' : 'off'}
            onChange={(v) => setPublishInstagram(v === 'on')}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            size="sm"
          />
        </Field>

        <Field label="Publish to YouTube">
          <ChoiceGroup
            value={publishYouTube ? 'on' : 'off'}
            onChange={(v) => setPublishYouTube(v === 'on')}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            size="sm"
          />
        </Field>

        <Field label="Publish to TikTok">
          <ChoiceGroup
            value={publishTikTok ? 'on' : 'off'}
            onChange={(v) => setPublishTikTok(v === 'on')}
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' },
            ]}
            size="sm"
          />
        </Field>

        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          {saveMutation.isPending ? 'Saving…' : 'Save settings'}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function StatusCard({
  label,
  ok,
  detail,
}: {
  label: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold">{ok ? 'Ready' : 'Needs setup'}</div>
      <div className="text-xs text-muted-foreground">{detail}</div>
    </div>
  );
}
