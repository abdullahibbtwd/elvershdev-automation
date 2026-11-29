import {
  buildBoboCreativeDirectorSystem,
  buildBoboCreativeDirectorUser,
  buildBoboVideoCreativeDirectorSystem,
  buildBoboVideoCreativeDirectorUser,
  buildGrokImagePromptFromParts,
} from './prompts';
import { getStudioCharacter } from './characters';

describe('Bobo creative director prompts', () => {
  it('locks Bobo identity and requires structured JSON fields', () => {
    const system = buildBoboCreativeDirectorSystem();
    expect(system).toMatch(/yellow hoodie/i);
    expect(system).toMatch(/blue trousers/i);
    expect(system).toMatch(/grok_image_prompt/);
    expect(system).toMatch(/NEVER change/i);
    expect(system).toMatch(/4:5/);
  });

  it('includes recent concepts to avoid repetition', () => {
    const user = buildBoboCreativeDirectorUser({
      recentConcepts: ['Bobo microwaves a banana'],
      themes: ['mischief'],
    });
    expect(user).toContain('Bobo microwaves a banana');
    expect(user).toContain('mischief');
  });

  it('legacy grok builder still includes character lock', () => {
    const prompt = buildGrokImagePromptFromParts({
      character: getStudioCharacter('bobo'),
      scenePrompt: 'Bobo trips over a skateboard.',
      speechBubbleText: 'I meant to do that!',
    });
    expect(prompt).toMatch(/yellow hoodie/i);
    expect(prompt).toContain('I meant to do that!');
  });

  it('video system prompt requires spoken dialogue and AUDIO, not silent bubbles', () => {
    const system = buildBoboVideoCreativeDirectorSystem();
    expect(system).toMatch(/spoken/i);
    expect(system).toMatch(/dialogue/i);
    expect(system).toMatch(/punchline/i);
    expect(system).toMatch(/audio_brief/);
    expect(system).toMatch(/AUDIO/);
    expect(system).not.toMatch(/No long dialogue/);
    expect(system).toMatch(/Do NOT force Mother/i);
  });

  it('video user prompt defaults to ~15s', () => {
    const user = buildBoboVideoCreativeDirectorUser({});
    expect(user).toMatch(/~15s/);
  });
});
