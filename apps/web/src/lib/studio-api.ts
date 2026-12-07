import { api } from '@/lib/api';

async function data<T>(promise: Promise<{ data: { data: T } }>) {
  const res = await promise;
  return res.data.data;
}

export type StudioCharacter = {
  id: string;
  name: string;
  species: string;
  fur: string;
  clothing: string;
  personality: string[];
  appearance: string;
  voiceId?: string;
  voiceNote?: string;
  portraitUrl?: string;
};

export type StudioContentType = 'funny' | 'educational';

export type StudioFunnyStyleMeta = {
  id: string;
  label: string;
  description: string;
};

export type StudioEducationalNicheMeta = {
  id: string;
  label: string;
  description: string;
};

export type StudioEducationalPresentationMeta = {
  id: string;
  label: string;
  description: string;
};

export type PictureSettings = {
  enabled: boolean;
  autoEnabled: boolean;
  timezone: string;
  scheduleTimes: string[];
  characterId: string;
  characterIds: string[];
  contentType: StudioContentType;
  funnyStyle: string;
  educationalNiche: string;
  presentationStyle: string;
  aspectRatio: string;
  publishFacebook: boolean;
  publishInstagram: boolean;
  comedyThemes: string[];
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  readiness?: {
    openaiReady: boolean;
    grokImageReady: boolean;
    openaiMock: boolean;
    grokImageMock: boolean;
    autoEnabled: boolean;
    character: string;
    contentType?: string;
    funnyStyle?: string;
    educationalNiche?: string;
    presentationStyle?: string;
    scheduleTimes: string[];
    timezone: string;
    publishFacebook: boolean;
    publishInstagram: boolean;
  };
  character?: StudioCharacter;
  characters?: StudioCharacter[];
  selectedCharacters?: StudioCharacter[];
  contentTypes?: Array<{ id: StudioContentType; label: string }>;
  funnyStyles?: StudioFunnyStyleMeta[];
  educationalNiches?: StudioEducationalNicheMeta[];
  presentationStyles?: StudioEducationalPresentationMeta[];
};

export type VideoSettings = {
  enabled: boolean;
  autoEnabled: boolean;
  timezone: string;
  scheduleTimes: string[];
  characterId: string;
  characterIds: string[];
  contentType: StudioContentType;
  funnyStyle: string;
  educationalNiche: string;
  presentationStyle: string;
  aspectRatio: string;
  durationSeconds: number;
  resolution: string;
  publishFacebook: boolean;
  publishInstagram: boolean;
  publishYouTube: boolean;
  publishTikTok: boolean;
  comedyThemes: string[];
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  readiness?: {
    openaiReady: boolean;
    grokVideoReady: boolean;
    openaiMock: boolean;
    grokVideoMock: boolean;
    autoEnabled: boolean;
    character: string;
    contentType?: string;
    funnyStyle?: string;
    educationalNiche?: string;
    presentationStyle?: string;
    scheduleTimes: string[];
    timezone: string;
    durationSeconds: number;
    aspectRatio: string;
    resolution?: string;
    publishFacebook: boolean;
    publishInstagram: boolean;
    publishYouTube: boolean;
    publishTikTok: boolean;
  };
  character?: StudioCharacter;
  characters?: StudioCharacter[];
  selectedCharacters?: StudioCharacter[];
  contentTypes?: Array<{ id: StudioContentType; label: string }>;
  funnyStyles?: StudioFunnyStyleMeta[];
  educationalNiches?: StudioEducationalNicheMeta[];
  presentationStyles?: StudioEducationalPresentationMeta[];
};

export type PicturePublishAttempt = {
  id: string;
  platform: string;
  status: string;
  errorMessage?: string | null;
  postUrl?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  caption?: string | null;
  mediaId?: string | null;
  concept?: string | null;
};

export type PictureAsset = {
  id: string;
  originalName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
  concept?: string | null;
  caption?: string | null;
  publishes?: PicturePublishAttempt[];
  publishSummary?: {
    failed: boolean;
    published: boolean;
    needsRetry: boolean;
  };
};

export type VideoAsset = PictureAsset;

export const studioApi = {
  picturesOverview: () =>
    data<{
      total: number;
      recent: PictureAsset[];
      settings: PictureSettings;
      readiness: PictureSettings['readiness'];
      character: StudioCharacter;
      selectedCharacters?: StudioCharacter[];
    }>(api.get('/studio/pictures/overview')),
  picturesLibrary: () =>
    data<{ items: PictureAsset[] }>(api.get('/studio/pictures/library')),
  getPictureSettings: () => data<PictureSettings>(api.get('/studio/pictures/settings')),
  updatePictureSettings: (body: Partial<PictureSettings>) =>
    data<PictureSettings>(api.patch('/studio/pictures/settings', body)),
  runPicturesNow: () =>
    data<Record<string, unknown>>(api.post('/studio/pictures/run')),
  generatePictures: () =>
    data<Record<string, unknown>>(api.post('/studio/pictures/generate')),
  republishPicture: (mediaId: string, platforms?: Array<'FACEBOOK' | 'INSTAGRAM'>) =>
    data<{
      mediaId: string;
      caption: string;
      concept?: string;
      publishes: Array<{ platform?: string; status?: string; reason?: string; postUrl?: string }>;
      history: PicturePublishAttempt[];
    }>(api.post(`/studio/pictures/${mediaId}/publish`, platforms ? { platforms } : {})),
  picturePublishes: (mediaId: string) =>
    data<{ items: PicturePublishAttempt[] }>(
      api.get(`/studio/pictures/${mediaId}/publishes`),
    ),
  picturesPublishHistory: () =>
    data<{ items: PicturePublishAttempt[] }>(api.get('/studio/pictures/publish-history')),

  videosOverview: () =>
    data<{
      total: number;
      recent: VideoAsset[];
      settings: VideoSettings;
      readiness: VideoSettings['readiness'];
      character: StudioCharacter;
      selectedCharacters?: StudioCharacter[];
    }>(api.get('/studio/videos/overview')),
  videosLibrary: () => data<{ items: VideoAsset[] }>(api.get('/studio/videos/library')),
  getVideoSettings: () => data<VideoSettings>(api.get('/studio/videos/settings')),
  updateVideoSettings: (body: Partial<VideoSettings>) =>
    data<VideoSettings>(api.patch('/studio/videos/settings', body)),
  generateVideos: () =>
    data<Record<string, unknown>>(api.post('/studio/videos/generate')),
  runVideosNow: () => data<Record<string, unknown>>(api.post('/studio/videos/run')),
  republishVideo: (
    mediaId: string,
    platforms?: Array<'FACEBOOK' | 'INSTAGRAM' | 'YOUTUBE' | 'TIKTOK'>,
  ) =>
    data<{
      mediaId: string;
      caption: string;
      concept?: string;
      publishes: Array<{ platform?: string; status?: string; reason?: string; postUrl?: string }>;
      history: PicturePublishAttempt[];
    }>(api.post(`/studio/videos/${mediaId}/publish`, platforms ? { platforms } : {})),
  videosPublishHistory: () =>
    data<{ items: PicturePublishAttempt[] }>(api.get('/studio/videos/publish-history')),
};
