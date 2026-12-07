import {
  STUDIO_VOICE_CAST,
  buildStudioEpisodeVoicePlan,
  enrichGrokVideoPromptWithVoicePlan,
  resolveStudioCharacterVoice,
} from './voice-cast';

describe('studio voice cast', () => {
  it('keeps Bobo on fixed sirius voice', () => {
    expect(STUDIO_VOICE_CAST.bobo.voiceId).toBe('sirius');
    expect(resolveStudioCharacterVoice({ name: 'Bobo' }).voiceId).toBe('sirius');
    expect(resolveStudioCharacterVoice({ name: 'Kiko' }).voiceId).toBe('eve');
    expect(STUDIO_VOICE_CAST.kiko.voiceId).toBe('eve');
    expect(resolveStudioCharacterVoice({ name: 'Mother' }).voiceId).toBe('altair');
  });

  it('puts Bobo in <AUDIO_0> and maps mother/friend dynamically', () => {
    const motherPlan = buildStudioEpisodeVoicePlan({
      characters: [
        { id: 'bobo', name: 'Bobo' },
        { id: 'mother', name: 'Mother' },
      ],
      dialogue: [
        { speaker: 'Bobo', line: 'I was helping!' },
        { speaker: 'Mother', line: 'Helping what exactly?' },
      ],
    });
    expect(motherPlan.slots[0]).toMatchObject({ name: 'Bobo', voiceId: 'sirius', audioTag: '<AUDIO_0>' });
    expect(motherPlan.slots[1]).toMatchObject({ name: 'Mother', voiceId: 'altair', audioTag: '<AUDIO_1>' });
    expect(motherPlan.referenceAudios).toEqual([{ voice_id: 'sirius' }, { voice_id: 'altair' }]);

    const friendsPlan = buildStudioEpisodeVoicePlan({
      characters: [
        { id: 'bobo', name: 'Bobo' },
        { id: 'friend_1', name: 'Friend 1' },
        { id: 'friend_2', name: 'Friend 2' },
      ],
      dialogue: [
        { speaker: 'Bobo', line: 'Trust me.' },
        { speaker: 'Friend 2', line: 'I am in!' },
        { speaker: 'Friend 1', line: 'I am not.' },
      ],
    });
    expect(friendsPlan.slots).toHaveLength(3);
    expect(friendsPlan.slots[0]?.voiceId).toBe('sirius');
    expect(friendsPlan.slots.map((s) => s.characterId).sort()).toEqual([
      'bobo',
      'friend_1',
      'friend_2',
    ]);
  });

  it('caps at 3 voice references', () => {
    const plan = buildStudioEpisodeVoicePlan({
      characters: [
        { id: 'bobo', name: 'Bobo' },
        { id: 'mother', name: 'Mother' },
        { id: 'friend_1', name: 'Friend 1' },
        { id: 'friend_2', name: 'Friend 2' },
      ],
      dialogue: [
        { speaker: 'Bobo', line: 'a' },
        { speaker: 'Mother', line: 'b' },
        { speaker: 'Friend 1', line: 'c' },
        { speaker: 'Friend 2', line: 'd' },
      ],
    });
    expect(plan.referenceAudios).toHaveLength(3);
  });

  it('puts Bobo then Kiko in the first slots and does not invent Bobo when only Kiko is present', () => {
    const both = buildStudioEpisodeVoicePlan({
      characters: [
        { id: 'kiko', name: 'Kiko' },
        { id: 'bobo', name: 'Bobo' },
      ],
      dialogue: [
        { speaker: 'Kiko', line: 'That is not how gravity works.' },
        { speaker: 'Bobo', line: 'It is if you believe.' },
      ],
    });
    expect(both.slots[0]).toMatchObject({ name: 'Bobo', voiceId: 'sirius', audioTag: '<AUDIO_0>' });
    expect(both.slots[1]).toMatchObject({ name: 'Kiko', voiceId: 'eve', audioTag: '<AUDIO_1>' });

    const kikoOnly = buildStudioEpisodeVoicePlan({
      characters: [{ id: 'kiko', name: 'Kiko' }],
      dialogue: [{ speaker: 'Kiko', line: 'Let me explain.' }],
    });
    expect(kikoOnly.slots).toHaveLength(1);
    expect(kikoOnly.slots[0]).toMatchObject({ name: 'Kiko', voiceId: 'eve' });
  });

  it('enriches prompt with speaker tags, punchline, and AUDIO section', () => {
    const voicePlan = buildStudioEpisodeVoicePlan({
      characters: [
        { id: 'bobo', name: 'Bobo' },
        { id: 'mother', name: 'Mother' },
      ],
      dialogue: [
        { speaker: 'Bobo', line: 'It fell by itself!' },
        { speaker: 'Mother', line: 'The cookie jar has legs now?' },
      ],
    });
    const litePrompt = enrichGrokVideoPromptWithVoicePlan({
      grokVideoPrompt:
        'Vertical 9:16 cinematic 3D cartoon. Bobo in yellow hoodie knocks a cookie jar.',
      voicePlan,
      dialogue: [
        { speaker: 'Bobo', line: 'It fell by itself!' },
        { speaker: 'Mother', line: 'The cookie jar has legs now?' },
      ],
      audioBrief: 'Kitchen ambience, jar clatter, lip-sync comedy timing.',
      punchline: 'Bobo blames gravity with a straight face.',
      usePresetVoiceRefs: false,
    });
    expect(litePrompt).not.toContain('<AUDIO_0>');
    expect(litePrompt).toContain('Bobo: "It fell by itself!"');
    expect(litePrompt).toContain('Mother: "The cookie jar has legs now?"');
    expect(litePrompt).toContain('PUNCHLINE:');
    expect(litePrompt).toMatch(/AUDIO:/);
    expect(litePrompt).toContain('lip-sync');

    const fullPrompt = enrichGrokVideoPromptWithVoicePlan({
      grokVideoPrompt:
        'Vertical 9:16 cinematic 3D cartoon. Bobo in yellow hoodie knocks a cookie jar.',
      voicePlan,
      dialogue: [
        { speaker: 'Bobo', line: 'It fell by itself!' },
        { speaker: 'Mother', line: 'The cookie jar has legs now?' },
      ],
      audioBrief: 'Kitchen ambience, jar clatter, lip-sync comedy timing.',
      punchline: 'Bobo blames gravity with a straight face.',
      usePresetVoiceRefs: true,
    });
    expect(fullPrompt).toContain('<AUDIO_0>');
    expect(fullPrompt).toContain('Bobo <AUDIO_0>: "It fell by itself!"');
    expect(fullPrompt).toContain('Mother <AUDIO_1>:');
  });
});
