export interface WordCard {
  _id: string;
  word: string;
  type: 'noun' | 'verb' | 'adjective' | 'phrase' | 'other';
  gender?: 'm' | 'f' | 'n';
  plural?: string;
  meaning: string;
  tags: string[];
}

export type NewCard = Omit<WordCard, '_id'>;