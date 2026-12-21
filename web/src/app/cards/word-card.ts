export interface WordCard {
  _id: string;
  word: string;
  type: 'noun' | 'verb' | 'adjective' | 'phrase' | 'other';
  gender?: 'm' | 'f' | 'n';
  plural?: string;
  meaning: string;
  tags: string[];
  examples: Example[];
}
export interface Example {
  de: string;
  en: string;
  source?: 'me' | 'ai';
}

export type NewCard = Omit<WordCard, '_id'>;

// PATCH body: any subset of fields; gender: null asks the API to remove it
export type CardChanges = Partial<Omit<NewCard, 'gender'>> & {
  gender?: WordCard['gender'] | null;
};

export interface Suggestion {
  word: string;
  type: WordCard['type'];
  gender: 'm' | 'f' | 'n' | null;
  plural: string | null;
  meaning: string;
  examples: Example[];
}

export type CardSort = 'newest' | 'oldest' | 'az';