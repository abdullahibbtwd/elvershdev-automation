/**
 * Reusable Studio voice cast for Bobo Short Videos.
 *
 * Voice IDs are xAI preset voices accepted by grok-imagine-video-1.5
 * `reference_audios` (confirmed via API 400 listing + successful sirius submit).
 * Do not invent IDs — unknown values are rejected by xAI.
 */

export const XAI_VIDEO_PRESET_VOICE_IDS = [
  'ara',
  'eve',
  'leo',
  'rex',
  'sal',
  'carina',
  'zagan',
  'helix',
  'orion',
  'luna',
  'iris',
  'altair',
  'zenith',
  'perseus',
  'helios',
  'lux',
  'kepler',
  'rigel',
  'cosmo',
  'celeste',
  'ursa',
  'sirius',
  'lumen',
  'castor',
  'naksh',
  'atlas',
] as const;

export type XaiVideoPresetVoiceId = (typeof XAI_VIDEO_PRESET_VOICE_IDS)[number];

/** Max voices per grok-imagine-video-1.5 request. */
export const STUDIO_VIDEO_MAX_REFERENCE_AUDIOS = 3;

export type StudioVoiceCastCharacterId =
  | 'bobo'
  | 'kiko'
  | 'mother'
  | 'friend_1'
  | 'friend_2'
  | 'friend_3'
  | 'shopkeeper'
  | 'guest';

export type StudioVoiceCastCharacter = {
  id: StudioVoiceCastCharacterId;
  name: string;
  role: string;
  personality: string;
  voiceId: XaiVideoPresetVoiceId;
  voiceRationale: string;
  recurring: boolean;
  /** Permanent lead — always eligible; voice must stay fixed. */
  isLead?: boolean;
};

/**
 * Personality → preset mapping (from xAI descriptions):
 * - sirius: quick-witted, clever, playful → Bobo
 * - eve: energetic youthful → Kiko (creative voice name is nova; xAI has no nova preset)
 * - altair: elegant, refined → Mother (firm/dramatic delivery via performance)
 * - lux: grounded, calm, quietly wise → Friend 1 (sarcastic calm)
 * - helios: upbeat, energetic → Friend 2 (loud/overconfident)
 * - cosmo: bright, curious, easy to follow → Friend 3 (nervous/confused)
 * - castor: charismatic, easygoing → Shopkeeper / generic adult guest
 */
export const STUDIO_VOICE_CAST: Record<
  Exclude<StudioVoiceCastCharacterId, 'guest'>,
  StudioVoiceCastCharacter
> = {
  bobo: {
    id: 'bobo',
    name: 'Bobo',
    role: 'Lead — young brown monkey in yellow hoodie and blue trousers',
    personality: 'Playful, energetic, cheeky, stubborn, excellent comedic timing',
    voiceId: 'sirius',
    voiceRationale: 'Quick-witted, clever, playful — fits cheeky young male lead',
    recurring: true,
    isLead: true,
  },
  kiko: {
    id: 'kiko',
    name: 'Kiko',
    role: 'Lead — small orange fox in a teal-blue hoodie and cream sneakers',
    personality: 'Clever, curious, confident, witty, slightly sarcastic but friendly',
    voiceId: 'eve',
    voiceRationale:
      'Creative voice identity is nova (clear, youthful, energetic). grok-imagine-video rejects unknown ids, so reference_audios use eve.',
    recurring: true,
    isLead: true,
  },
  mother: {
    id: 'mother',
    name: 'Mother',
    role: 'Recurring older female — Bobo’s mother',
    personality: 'Firm, expressive, slightly dramatic; frustrated by Bobo’s schemes',
    voiceId: 'altair',
    voiceRationale: 'Elegant, refined mature female tone for firm parental authority',
    recurring: true,
  },
  friend_1: {
    id: 'friend_1',
    name: 'Friend 1',
    role: 'Young male friend — calm foil',
    personality: 'Calm, clever, sarcastic; reacts to Bobo’s nonsense',
    voiceId: 'lux',
    voiceRationale: 'Grounded, calm, quietly wise — dry sarcasm reads well',
    recurring: true,
  },
  friend_2: {
    id: 'friend_2',
    name: 'Friend 2',
    role: 'Young male friend — loud energy',
    personality: 'Loud, energetic, overconfident, funny',
    voiceId: 'helios',
    voiceRationale: 'Upbeat, energetic — matches loud overconfident energy',
    recurring: true,
  },
  friend_3: {
    id: 'friend_3',
    name: 'Friend 3',
    role: 'Young male friend — nervous',
    personality: 'Nervous, easily confused, expressive',
    voiceId: 'cosmo',
    voiceRationale: 'Bright, curious, easy to follow — fits nervous confusion',
    recurring: true,
  },
  shopkeeper: {
    id: 'shopkeeper',
    name: 'Shopkeeper',
    role: 'Adult guest — shop / stall keeper',
    personality: 'Practical, slightly exasperated, down-to-earth',
    voiceId: 'castor',
    voiceRationale: 'Charismatic, down-to-earth adult guest voice',
    recurring: true,
  },
};

/** Stable guest voice pool when OpenAI invents a one-off character. */
export const STUDIO_GUEST_VOICE_POOL: XaiVideoPresetVoiceId[] = [
  'ursa',
  'iris',
  'rex',
  'sal',
  'kepler',
  'rigel',
  'lumen',
  'naksh',
];

export function isXaiVideoPresetVoiceId(value: string): value is XaiVideoPresetVoiceId {
  return (XAI_VIDEO_PRESET_VOICE_IDS as readonly string[]).includes(value);
}

export function listStudioVoiceCast(): StudioVoiceCastCharacter[] {
  return Object.values(STUDIO_VOICE_CAST);
}

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function resolveStudioCharacterVoice(input: {
  characterId?: string | null;
  name: string;
}): { characterId: string; name: string; voiceId: XaiVideoPresetVoiceId; recurring: boolean } {
  const rawId = (input.characterId ?? '').trim().toLowerCase().replace(/\s+/g, '_');
  const name = input.name.trim();
  const nameKey = name.toLowerCase();

  if (rawId && rawId in STUDIO_VOICE_CAST) {
    const cast = STUDIO_VOICE_CAST[rawId as keyof typeof STUDIO_VOICE_CAST];
    return {
      characterId: cast.id,
      name: cast.name,
      voiceId: cast.voiceId,
      recurring: cast.recurring,
    };
  }

  // Match by display name aliases
  if (/^bobo$/i.test(nameKey)) {
    return { characterId: 'bobo', name: 'Bobo', voiceId: 'sirius', recurring: true };
  }
  if (/^kiko$/i.test(nameKey)) {
    return { characterId: 'kiko', name: 'Kiko', voiceId: 'eve', recurring: true };
  }
  if (/^(mother|mum|mom|mama)$/i.test(nameKey)) {
    return { characterId: 'mother', name: 'Mother', voiceId: 'altair', recurring: true };
  }
  if (/friend\s*1|friend_1/i.test(nameKey)) {
    return { characterId: 'friend_1', name: 'Friend 1', voiceId: 'lux', recurring: true };
  }
  if (/friend\s*2|friend_2/i.test(nameKey)) {
    return { characterId: 'friend_2', name: 'Friend 2', voiceId: 'helios', recurring: true };
  }
  if (/friend\s*3|friend_3/i.test(nameKey)) {
    return { characterId: 'friend_3', name: 'Friend 3', voiceId: 'cosmo', recurring: true };
  }
  if (/shopkeeper|vendor|cashier/i.test(nameKey)) {
    return { characterId: 'shopkeeper', name: 'Shopkeeper', voiceId: 'castor', recurring: true };
  }

  const poolIndex = hashString(nameKey || rawId || 'guest') % STUDIO_GUEST_VOICE_POOL.length;
  return {
    characterId: rawId || `guest_${nameKey.replace(/[^a-z0-9]+/g, '_') || 'extra'}`,
    name: name || 'Guest',
    voiceId: STUDIO_GUEST_VOICE_POOL[poolIndex]!,
    recurring: false,
  };
}

export type StudioEpisodeVoiceSlot = {
  audioTag: `<AUDIO_${0 | 1 | 2}>`;
  index: 0 | 1 | 2;
  characterId: string;
  name: string;
  voiceId: XaiVideoPresetVoiceId;
};

export type StudioEpisodeVoicePlan = {
  slots: StudioEpisodeVoiceSlot[];
  referenceAudios: Array<{ voice_id: XaiVideoPresetVoiceId }>;
  /** speaker display name → <AUDIO_n> */
  speakerAudioTag: Record<string, string>;
};

const STUDIO_LEAD_SLOT_ORDER = ['bobo', 'kiko'] as const;

/**
 * Pick up to 3 voices for an episode.
 * Selected leads take the first slots (Bobo, then Kiko) when they are in the cast.
 * A lead who was not selected is not inserted. Remaining slots follow dialogue frequency.
 */
export function buildStudioEpisodeVoicePlan(input: {
  characters: Array<{ id?: string | null; name: string }>;
  dialogue: Array<{ speaker: string; line: string }>;
}): StudioEpisodeVoicePlan {
  const lineCounts = new Map<string, number>();
  for (const line of input.dialogue) {
    const key = line.speaker.trim();
    if (!key) continue;
    lineCounts.set(key, (lineCounts.get(key) ?? 0) + 1);
  }

  const resolved = input.characters.map((c) =>
    resolveStudioCharacterVoice({ characterId: c.id, name: c.name }),
  );

  // Ensure every dialogue speaker is represented
  for (const speaker of lineCounts.keys()) {
    if (!resolved.some((r) => r.name.toLowerCase() === speaker.toLowerCase())) {
      resolved.push(resolveStudioCharacterVoice({ name: speaker }));
    }
  }

  const leads = STUDIO_LEAD_SLOT_ORDER.map((id) =>
    resolved.find((r) => r.characterId === id),
  ).filter((r): r is (typeof resolved)[number] => Boolean(r));
  const others = resolved
    .filter((r) => !STUDIO_LEAD_SLOT_ORDER.includes(r.characterId as (typeof STUDIO_LEAD_SLOT_ORDER)[number]))
    .sort((a, b) => {
      const ca = lineCounts.get(a.name) ?? lineCounts.get(a.characterId) ?? 0;
      const cb = lineCounts.get(b.name) ?? lineCounts.get(b.characterId) ?? 0;
      return cb - ca;
    });

  const selected = [...leads, ...others].slice(0, STUDIO_VIDEO_MAX_REFERENCE_AUDIOS);

  // Deduplicate by voiceId while keeping character identity (xAI allows same voice twice,
  // but we prefer unique voices when possible by shifting guest pool).
  const usedVoices = new Set<string>();
  const uniqueSelected = selected.map((slot) => {
    let voiceId = slot.voiceId;
    const isLockedLead = slot.characterId === 'bobo' || slot.characterId === 'kiko';
    if (usedVoices.has(voiceId) && !isLockedLead) {
      const alt = STUDIO_GUEST_VOICE_POOL.find((v) => !usedVoices.has(v));
      if (alt) voiceId = alt;
    }
    usedVoices.add(voiceId);
    return { ...slot, voiceId };
  });

  const slots: StudioEpisodeVoiceSlot[] = uniqueSelected.map((slot, index) => ({
    audioTag: `<AUDIO_${index as 0 | 1 | 2}>` as StudioEpisodeVoiceSlot['audioTag'],
    index: index as 0 | 1 | 2,
    characterId: slot.characterId,
    name: slot.name,
    voiceId: slot.voiceId,
  }));

  const speakerAudioTag: Record<string, string> = {};
  for (const slot of slots) {
    speakerAudioTag[slot.name] = slot.audioTag;
    speakerAudioTag[slot.characterId] = slot.audioTag;
  }

  return {
    slots,
    referenceAudios: slots.map((s) => ({ voice_id: s.voiceId })),
    speakerAudioTag,
  };
}

/** Keep voice/dialogue/AUDIO tail intact when fitting xAI's ~4000 char prompt limit. */
export function fitStudioGrokVideoPrompt(prompt: string, maxChars = 4000): string {
  if (prompt.length <= maxChars) return prompt;
  const marker = '\nVOICE CAST (mandatory speaker attribution):';
  const idx = prompt.indexOf(marker);
  if (idx <= 0) return prompt.slice(0, maxChars);
  const head = prompt.slice(0, idx).trim();
  const tail = prompt.slice(idx).trim();
  const budget = Math.max(120, maxChars - tail.length - 5);
  return `${head.slice(0, budget).trim()}\n…\n${tail}`.slice(0, maxChars);
}

/** Inject / reinforce VOICE CAST + speaker-tagged dialogue into the Grok prompt. */
export function enrichGrokVideoPromptWithVoicePlan(input: {
  grokVideoPrompt: string;
  voicePlan: StudioEpisodeVoicePlan;
  dialogue: Array<{ speaker: string; line: string }>;
  audioBrief: string;
  punchline: string;
  /**
   * Full model only: map speakers to `<AUDIO_N>` + preset voice_id.
   * Lite (default Studio path) has no reference_audios — use named speakers only.
   */
  usePresetVoiceRefs?: boolean;
}): string {
  const useRefs = Boolean(input.usePresetVoiceRefs);
  const castLines = input.voicePlan.slots.map((s) =>
    useRefs
      ? `${s.audioTag} = ${s.name} (preset voice_id "${s.voiceId}"). All spoken lines by ${s.name} MUST use ${s.audioTag}.`
      : `${s.name}: distinct in-character voice. All spoken lines by ${s.name} must sound like ${s.name} (not a narrator).`,
  );

  const dialogueLines = input.dialogue.map((d) => {
    if (!useRefs) {
      return `${d.speaker}: "${d.line.trim()}"`;
    }
    const tag =
      input.voicePlan.speakerAudioTag[d.speaker] ??
      input.voicePlan.speakerAudioTag[d.speaker.trim()] ??
      '';
    const tagBit = tag ? ` ${tag}` : '';
    return `${d.speaker}${tagBit}: "${d.line.trim()}"`;
  });

  const sections = [
    input.grokVideoPrompt.trim(),
    '',
    useRefs
      ? 'VOICE CAST (mandatory speaker attribution):'
      : 'VOICE CAST (named speakers — native audio, no preset voice refs):',
    ...castLines,
    '',
    'SPOKEN DIALOGUE (exact lines, lip-sync to the named speaker):',
    ...dialogueLines,
    '',
    `PUNCHLINE: ${input.punchline.trim()}`,
    '',
    'AUDIO:',
    input.audioBrief.trim(),
    'Accurate lip-sync for whichever character is speaking. Natural character voices — not a narrator voiceover. Background ambience + comedic sound effects timed to the gag. No silence during dialogue beats.',
  ];

  const merged = sections
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
  return fitStudioGrokVideoPrompt(merged, 4000);
}
