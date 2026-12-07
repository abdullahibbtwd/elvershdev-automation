import {
  buildBoboCreativeDirectorSystem,
  buildBoboCreativeDirectorUser,
  buildBoboVideoCreativeDirectorSystem,
  buildBoboVideoCreativeDirectorUser,
  buildEducationalVideoCreativeDirectorSystem,
  buildFunnyImageCreativeDirectorSystem,
  buildFunnyVideoCreativeDirectorSystem,
  buildGrokImagePromptFromParts,
  buildStudioImageCreativeDirectorSystem,
  buildStudioVideoCreativeDirectorSystem,
  getEducationalNicheDirector,
  getFunnyStyleDirector,
} from './prompts';
import { getStudioCharacter } from './characters';

describe('Studio creative director prompts', () => {
  it('locks Bobo identity and requires structured JSON fields for funny', () => {
    const system = buildBoboCreativeDirectorSystem();
    expect(system).toMatch(/yellow hoodie/i);
    expect(system).toMatch(/blue trousers/i);
    expect(system).toMatch(/grok_image_prompt/);
    expect(system).toMatch(/NEVER change/i);
    expect(system).toMatch(/4:5/);
    expect(system).toMatch(/FUNNY/i);
    expect(system).not.toMatch(/EDUCATIONAL content system/i);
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

  it('uses fully independent funny style directors', () => {
    const stubborn = buildFunnyVideoCreativeDirectorSystem(
      [getStudioCharacter('bobo')],
      'stubborn',
    );
    const mischievous = buildFunnyVideoCreativeDirectorSystem(
      [getStudioCharacter('kiko')],
      'mischievous',
    );
    expect(stubborn).toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR: Stubborn comedy/);
    expect(stubborn).toMatch(/ridiculous excuses/i);
    expect(stubborn).not.toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR: Mischievous comedy/);
    expect(mischievous).toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR: Mischievous comedy/);
    expect(mischievous).toMatch(/prank/i);
    expect(mischievous).not.toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR: Stubborn comedy/);
    expect(getFunnyStyleDirector('versus').id).toBe('versus');
  });

  it('locks Kiko alone without replacing the post with Bobo', () => {
    const kiko = getStudioCharacter('kiko');
    const system = buildFunnyImageCreativeDirectorSystem([kiko], 'relatable');
    expect(system).toMatch(/teal-blue hoodie/i);
    expect(system).toMatch(/cream-coloured sneakers/i);
    expect(system).toMatch(/amber eyes/i);
    expect(system).toMatch(/Do not replace Kiko with Bobo/);
    expect(system).toMatch(/nova/i);
    expect(system).not.toMatch(/yellow hoodie/i);
  });

  it('locks both leads independently when Bobo and Kiko are selected', () => {
    const system = buildBoboVideoCreativeDirectorSystem([
      getStudioCharacter('bobo'),
      getStudioCharacter('kiko'),
    ]);
    expect(system).toMatch(/yellow hoodie/i);
    expect(system).toMatch(/teal-blue hoodie/i);
    expect(system).toMatch(/Never replace Bobo with Kiko/);
    expect(system).toMatch(/Never replace Kiko with Bobo/);
    expect(system).toMatch(/sirius/);
    expect(system).toMatch(/nova/);
  });

  it('uses fully independent educational niche directors', () => {
    const science = buildStudioVideoCreativeDirectorSystem({
      characters: [getStudioCharacter('bobo')],
      contentType: 'educational',
      educationalNiche: 'science',
      presentationStyle: 'mystery',
    });
    const history = buildEducationalVideoCreativeDirectorSystem(
      [getStudioCharacter('bobo'), getStudioCharacter('kiko')],
      'history',
      'adventure',
    );
    expect(science).toMatch(/SCIENCE NICHE DIRECTOR/);
    expect(science).toMatch(/MYSTERY-STYLE PRESENTATION DIRECTOR/);
    expect(science).toMatch(/cause-and-effect/i);
    expect(science).not.toMatch(/HISTORY NICHE DIRECTOR/);
    expect(history).toMatch(/HISTORY NICHE DIRECTOR/);
    expect(history).toMatch(/ADVENTURE-STYLE PRESENTATION DIRECTOR/);
    expect(history).toMatch(/documented historical facts/i);
    expect(history).not.toMatch(/SCIENCE NICHE DIRECTOR/);
    expect(getEducationalNicheDirector('technology').signatureMarkers).toContain(
      'TECHNOLOGY NICHE DIRECTOR',
    );
  });

  it('composes niche and presentation into one coherent educational prompt', () => {
    const techDoc = buildStudioVideoCreativeDirectorSystem({
      characters: [getStudioCharacter('kiko')],
      contentType: 'educational',
      educationalNiche: 'technology',
      presentationStyle: 'documentary',
    });
    expect(techDoc).toMatch(/TECHNOLOGY NICHE DIRECTOR/);
    expect(techDoc).toMatch(/DOCUMENTARY-STYLE PRESENTATION DIRECTOR/);
    expect(techDoc).toMatch(/COMBINE NICHE \+ PRESENTATION/);
    expect(techDoc).toMatch(/teal-blue hoodie/i);
    expect(techDoc).not.toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR/);
  });

  it('keeps funny prompts free of educational niche directors', () => {
    const system = buildStudioImageCreativeDirectorSystem({
      characters: [getStudioCharacter('kiko')],
      contentType: 'funny',
      funnyStyle: 'mischievous',
    });
    expect(system).toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR: Mischievous comedy/);
    expect(system).not.toMatch(/SCIENCE NICHE DIRECTOR/);
    expect(system).not.toMatch(/learning_objective/);
  });

  it('defaults missing content type to funny', () => {
    const system = buildStudioImageCreativeDirectorSystem({
      characters: [getStudioCharacter('bobo')],
    });
    expect(system).toMatch(/INDEPENDENT FUNNY STYLE DIRECTOR/);
    expect(system).not.toMatch(/NICHE DIRECTOR/);
  });
});
