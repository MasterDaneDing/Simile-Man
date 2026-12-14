export type Pronoun = 'He' | 'She';

export type VerdictChoice = 'good' | 'terrible' | null;

export interface LocationAsset {
  id: string;
  name: string;
  src: string;
}

export interface RandomPairData {
  id: 'A' | 'B' | 'C' | 'D';
  label: string;
  page2Text: string;
  page3Text: string;
  beforeCharSrc: string;
  beforeCharName: string;
  afterCharSrc: string;
  afterCharName: string;
}

export interface CustomCharacterData {
  /** Drawn full-body (or whole character) PNG data URL */
  bodyDataUrl: string | null;
  /** Optional photo/drawn head PNG data URL (from feathered head engine) */
  headDataUrl: string | null;
  /** Head placement relative to body box (0..1 normalized) */
  headX: number;
  headY: number;
  headScale: number;
  headTilt: number;
}

export interface SimilePage4State {
  name: string;
  pronoun: Pronoun;
  adjectiveChoice: string;
  customAdjective: string;
  nounChoice: string;
  customNoun: string;
  character: CustomCharacterData;
  /** Modified character on Page 5 (defaults to copy of Page 4 character until edited) */
  transformedCharacter: CustomCharacterData | null;
}

export interface SimilePage6State {
  name: string;
  pronoun: Pronoun;
  verbChoice: string;
  customVerb: string;
  nounChoice: string;
  customNoun: string;
  character: CustomCharacterData;
  /** Modified character on Page 7 (defaults to copy of Page 6 character until edited) */
  transformedCharacter: CustomCharacterData | null;
}

export type StoryScreen =
  | 'cover'
  | 'page1'
  | 'page2'
  | 'page3'
  | 'page4'
  | 'page5'
  | 'page6'
  | 'page7'
  | 'page8'
  | 'prepage9'
  | 'page9'
  | 'page10';
