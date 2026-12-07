import { getStudioCharacter, parseStudioCharacterIds } from './characters';
import { parseStudioPictureSettings } from './picture-settings';
import { parseStudioVideoSettings } from './video-settings';

describe('studio character selection', () => {
  it('keeps Bobo as the default and does not swap in Kiko', () => {
    expect(parseStudioCharacterIds(undefined)).toEqual(['bobo']);
    expect(parseStudioCharacterIds([])).toEqual(['bobo']);
    expect(parseStudioPictureSettings({}).characterIds).toEqual(['bobo']);
    expect(parseStudioVideoSettings({ characterId: 'bobo' }).characterIds).toEqual(['bobo']);
  });

  it('accepts Kiko alone and both leads', () => {
    expect(parseStudioCharacterIds(['kiko'])).toEqual(['kiko']);
    expect(parseStudioCharacterIds(['kiko', 'bobo'])).toEqual(['bobo', 'kiko']);
    const pictures = parseStudioPictureSettings({ characterIds: ['kiko'] });
    expect(pictures.characterIds).toEqual(['kiko']);
    expect(pictures.characterId).toBe('kiko');
    const videos = parseStudioVideoSettings({ characterIds: ['bobo', 'kiko'] });
    expect(videos.characterIds).toEqual(['bobo', 'kiko']);
  });

  it('locks Kiko appearance separately from Bobo', () => {
    const kiko = getStudioCharacter('kiko');
    expect(kiko.voiceId).toBe('nova');
    expect(kiko.clothing).toMatch(/teal-blue hoodie/i);
    expect(kiko.visualLock).toMatch(/NEVER change/i);
    expect(getStudioCharacter('bobo').clothing).toMatch(/yellow hoodie/i);
    expect((kiko as { comedyStyle?: string }).comedyStyle).toBeUndefined();
  });

  it('defaults content type to funny and accepts educational niches', () => {
    expect(parseStudioPictureSettings({}).contentType).toBe('funny');
    expect(parseStudioVideoSettings({}).funnyStyle).toBe('relatable');
    expect(parseStudioVideoSettings({}).presentationStyle).toBe('storytelling');
    expect(parseStudioVideoSettings({}).resolution).toBe('480p');
    const educational = parseStudioVideoSettings({
      contentType: 'educational',
      educationalNiche: 'technology',
      presentationStyle: 'mystery',
      characterIds: ['kiko'],
      resolution: '720p',
    });
    expect(educational.contentType).toBe('educational');
    expect(educational.educationalNiche).toBe('technology');
    expect(educational.presentationStyle).toBe('mystery');
    expect(educational.characterIds).toEqual(['kiko']);
    expect(educational.resolution).toBe('720p');
  });
});
