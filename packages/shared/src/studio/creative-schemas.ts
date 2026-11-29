export type BoboCreativePackage = {
  concept: string;
  grokImagePrompt: string;
  caption: string;
  hashtags: string[];
};

export type BoboVideoDialogueLine = {
  speaker: string;
  line: string;
};

export type BoboVideoCharacterRef = {
  id: string;
  name: string;
  role?: string;
};

export type BoboVideoCreativePackage = {
  concept: string;
  punchline: string;
  characters: BoboVideoCharacterRef[];
  dialogue: BoboVideoDialogueLine[];
  audioBrief: string;
  grokVideoPrompt: string;
  caption: string;
  hashtags: string[];
};

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asHashtags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((tag) => (typeof tag === 'string' ? tag.trim().replace(/^#/, '') : ''))
    .filter((tag) => tag.length > 0)
    .slice(0, 8);
}

function asDialogue(value: unknown): BoboVideoDialogueLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
      const obj = row as Record<string, unknown>;
      const speaker = asString(obj.speaker ?? obj.character ?? obj.name);
      const line = asString(obj.line ?? obj.text ?? obj.dialogue);
      if (!speaker || !line) return null;
      return { speaker, line };
    })
    .filter((row): row is BoboVideoDialogueLine => Boolean(row))
    .slice(0, 12);
}

function asCharacters(value: unknown): BoboVideoCharacterRef[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => {
      if (typeof row === 'string') {
        const name = row.trim();
        if (!name) return null;
        return { id: name.toLowerCase().replace(/\s+/g, '_'), name };
      }
      if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
      const obj = row as Record<string, unknown>;
      const name = asString(obj.name ?? obj.character ?? obj.speaker);
      if (!name) return null;
      const id = asString(obj.id ?? obj.character_id ?? obj.characterId) ||
        name.toLowerCase().replace(/\s+/g, '_');
      const role = asString(obj.role) || undefined;
      return { id, name, role };
    })
    .filter((row): row is BoboVideoCharacterRef => Boolean(row))
    .slice(0, 6);
}

/**
 * Accepts the required OpenAI JSON shape (snake or camel) and normalizes it.
 */
export function parseBoboCreativePackage(raw: unknown): BoboCreativePackage {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('OpenAI creative package must be a JSON object');
  }
  const obj = raw as Record<string, unknown>;
  const concept = asString(obj.concept);
  const grokImagePrompt = asString(obj.grok_image_prompt ?? obj.grokImagePrompt);
  const caption = asString(obj.caption);
  const hashtags = asHashtags(obj.hashtags);

  if (concept.length < 8) {
    throw new Error('OpenAI creative package missing concept');
  }
  if (grokImagePrompt.length < 80) {
    throw new Error('OpenAI creative package grok_image_prompt is too short');
  }
  if (caption.length < 3) {
    throw new Error('OpenAI creative package missing caption');
  }
  if (hashtags.length < 1) {
    throw new Error('OpenAI creative package missing hashtags');
  }

  // Guard: caption/hashtags must not be embedded as the whole image prompt payload.
  if (/^\s*\{/.test(grokImagePrompt) || /"caption"\s*:/.test(grokImagePrompt)) {
    throw new Error('grok_image_prompt looks like JSON wrapper, not an image prompt');
  }

  return { concept, grokImagePrompt, caption, hashtags };
}

/**
 * Accepts OpenAI JSON for Bobo short-video creative packages (spoken comedy).
 */
export function parseBoboVideoCreativePackage(raw: unknown): BoboVideoCreativePackage {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('OpenAI video creative package must be a JSON object');
  }
  const obj = raw as Record<string, unknown>;
  const concept = asString(obj.concept);
  const punchline = asString(obj.punchline);
  const characters = asCharacters(obj.characters);
  const dialogue = asDialogue(obj.dialogue);
  const audioBrief = asString(obj.audio_brief ?? obj.audioBrief);
  const grokVideoPrompt = asString(obj.grok_video_prompt ?? obj.grokVideoPrompt);
  const caption = asString(obj.caption);
  const hashtags = asHashtags(obj.hashtags);

  if (concept.length < 8) {
    throw new Error('OpenAI video creative package missing concept');
  }
  if (punchline.length < 4) {
    throw new Error('OpenAI video creative package missing punchline');
  }
  if (!characters.some((c) => /bobo/i.test(c.name) || c.id === 'bobo')) {
    // Always ensure Bobo is listed even if model forgot — dialogue may still name him.
    characters.unshift({ id: 'bobo', name: 'Bobo', role: 'Lead' });
  }
  if (dialogue.length < 1) {
    throw new Error('OpenAI video creative package missing dialogue with speakers');
  }
  for (const line of dialogue) {
    if (!line.speaker || !line.line) {
      throw new Error('Every dialogue line must have an explicit speaker and line');
    }
  }
  if (audioBrief.length < 20) {
    throw new Error('OpenAI video creative package missing audio_brief');
  }
  if (grokVideoPrompt.length < 80) {
    throw new Error('OpenAI video creative package grok_video_prompt is too short');
  }
  if (caption.length < 3) {
    throw new Error('OpenAI video creative package missing caption');
  }
  if (hashtags.length < 1) {
    throw new Error('OpenAI video creative package missing hashtags');
  }
  if (/^\s*\{/.test(grokVideoPrompt) || /"caption"\s*:/.test(grokVideoPrompt)) {
    throw new Error('grok_video_prompt looks like JSON wrapper, not a video prompt');
  }

  return {
    concept,
    punchline,
    characters,
    dialogue,
    audioBrief,
    grokVideoPrompt,
    caption,
    hashtags,
  };
}

export function formatCaptionWithHashtags(caption: string, hashtags: string[]): string {
  const tags = hashtags
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter(Boolean)
    .map((tag) => `#${tag}`);
  const base = caption.trim();
  if (!tags.length) return base;
  if (tags.every((tag) => base.toLowerCase().includes(tag.toLowerCase()))) {
    return base;
  }
  return `${base}\n\n${tags.join(' ')}`.trim();
}
