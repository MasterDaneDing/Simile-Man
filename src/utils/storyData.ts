import { LocationAsset, RandomPairData } from '../types';

export const GOOGLE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxqFuzVKW631ehs8uTmWw6FN2h-EXA5YqGZomOgl2s76t-rFWA2vjFJ3CR_tJ0mQPHF/exec';

export const SIMILE_MAN_SRC = './Characters/Simile Man.png';
export const SIMILE_MAN_HAPPY_SRC = './generated/simile-man-happy.png';
export const SIMILE_MAN_TOMATO_SRC = './generated/simile-man-tomato.png';
export const BALLOONS_SRC = './generated/balloons.png';
export const TOMATOES_SRC = './generated/tomatoes.png';

export const LOCATIONS: LocationAsset[] = [
  {
    id: 'sham-shui-po',
    name: 'Sham Shui Po Sports Ground',
    src: './Locations/Sham Shui Po Sports Ground.jpeg',
  },
  {
    id: 'superluck-centre',
    name: 'Superluck Centre',
    src: './Locations/Superluck Centre.jpeg',
  },
  {
    id: 'yat-tung-estate',
    name: 'Yat Tung Estate',
    src: './Locations/Yat Tung Estate.jpeg',
  },
  {
    id: 'yat-tung-market',
    name: 'Yat Tung Market',
    src: './Locations/Yat Tung Market.jpeg',
  },
];

export const RANDOM_PAIRS: RandomPairData[] = [
  {
    id: 'A',
    label: 'Tommy Wong',
    page2Text: 'Look at Tommy Wong. He *eats* like a *pig*!',
    page3Text: 'Simile Man is here to help!',
    beforeCharSrc: './Characters/Fishball Boy.png',
    beforeCharName: 'Tommy Wong',
    afterCharSrc: './Characters/Fishball Pig.png',
    afterCharName: 'Tommy Wong (Pig)',
  },
  {
    id: 'B',
    label: 'Willy Woo',
    page2Text:
      'Look at Willy Woo. People think he is *amusing* because he runs like a chicken!',
    page3Text: 'Simile Man is here to help!',
    beforeCharSrc: './Characters/Running Boy.png',
    beforeCharName: 'Willy Woo',
    afterCharSrc: './Characters/Running Chicken Boy.png',
    afterCharName: 'Willy Woo (Chicken)',
  },
  {
    id: 'C',
    label: 'Uncle Mak',
    page2Text:
      "Look at Uncle Mak. He is really thin and he is not strong. 'I wish I was as *strong* as a *bear!*' he says.",
    page3Text: 'Simile Man is here to help!',
    beforeCharSrc: './Characters/Thin Man Lifting Box.png',
    beforeCharName: 'Uncle Mak',
    afterCharSrc: './Characters/Strong Man holding box.png',
    afterCharName: 'Strong Uncle Mak',
  },
  {
    id: 'D',
    label: 'Peggy Pun',
    page2Text:
      "It's Peggy Pun! People say that she is as *fast* as a *jet!*",
    page3Text: 'Simile Man is here to help!',
    beforeCharSrc: './Characters/Running Girl (Peggy).png',
    beforeCharName: 'Peggy Pun',
    afterCharSrc: './Characters/Peggy Jet.png',
    afterCharName: 'Peggy Jet',
  },
];

export const PAGE1_TEXT =
  'There is a superhero called Simile Man! Some people love him. Some people are frightened of him. Why?\nSometimes he might turn you into something amazing. Sometimes he will make you disappointed!';

export const PAGE4_ADJECTIVES = [
  'slow',
  'fast',
  'noisy',
  'quiet',
  'strong',
  'WRITE YOUR OWN',
] as const;

export const PAGE4_NOUNS = [
  'snail',
  'turtle',
  'rabbit',
  'car',
  'elephant',
  'monkey',
  'gorilla',
  'WRITE YOUR OWN',
] as const;

export const PAGE6_VERBS = [
  'eats',
  'sings',
  'talks',
  'walks',
  'runs',
  'WRITE YOUR OWN',
] as const;

export const PAGE6_NOUNS = [
  'pig',
  'parrot',
  'bird',
  'chicken',
  'robot',
  'fish',
  'WRITE YOUR OWN',
] as const;

export interface TextSegment {
  text: string;
  isRed: boolean;
}

/** Parses `*word*` into red-highlighted segments without the asterisks. */
export function parseFormattedSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\*([^*]+)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index), isRed: false });
    }
    segments.push({ text: match[1], isRed: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex), isRed: false });
  }

  return segments;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function resolveWheelWord(choice: string, customValue: string, fallback = '___'): string {
  if (choice === 'WRITE YOUR OWN') {
    const trimmed = customValue.trim();
    return trimmed ? trimmed : fallback;
  }
  return choice;
}
