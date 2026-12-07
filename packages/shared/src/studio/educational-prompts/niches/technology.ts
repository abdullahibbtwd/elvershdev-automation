import type { EducationalNicheDirector } from '../types';

export const technologyNicheDirector: EducationalNicheDirector = {
  id: 'technology',
  label: 'Technology',
  thinkerRole:
    'You think like a technology educator who can explain complex systems in simple language. Your job is to reveal how devices, software, networks, and AI systems actually work.',
  subjectExpertise: [
    'Artificial intelligence, computers, software, internet, networking, robotics, cybersecurity, emerging tech.',
    'How devices and digital systems move, store, and transform information.',
  ],
  topicSelection: [
    'Pick one technology concept that can be visualized as a system: input → process → output.',
    'Prefer practical “how it works” angles over brand marketing.',
    'Do not treat Technology as pure History or pure Space science.',
  ],
  visualLanguage: [
    'Futuristic environments when useful, digital interfaces, animated data flows, system diagrams coming to life, device cutaways.',
    'Show packets, models, sensors, loops, and cause chains inside machines.',
  ],
  dialogueApproach: [
    'Translate jargon into plain speech.',
    'Use analogies, then show the real system visually.',
  ],
  accuracyRules: [
    'Do not invent product capabilities or fake security claims.',
    'Distinguish current real tech from speculative future tech.',
  ],
  avoid: [
    'Hype without explanation.',
    'Turning the video into comedy with no technical teaching.',
  ],
  signatureMarkers: [
    'TECHNOLOGY NICHE DIRECTOR',
    'digital interfaces',
    'data flows',
    'how it works',
  ],
};
