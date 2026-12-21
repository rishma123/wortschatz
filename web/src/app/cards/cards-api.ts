import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { WordCard, NewCard, CardChanges, Suggestion, CardSort } from './word-card';
import { environment } from '../../environments/environment';

@Service()
export class CardsApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/cards`;

  list(type?: WordCard['type'], sort?: Exclude<CardSort, 'newest'>) {
    const params: { type?: WordCard['type']; sort?: Exclude<CardSort, 'newest'> } = {};
    if (type) params.type = type;
    if (sort) params.sort = sort;
    return this.http.get<WordCard[]>(this.base, { params });
  }

  create(card: NewCard) {
    return this.http.post<WordCard>(this.base, card);
  }
  
  remove(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  update(id: string, changes: CardChanges) {
    return this.http.patch<WordCard>(`${this.base}/${id}`, changes);
  }

  suggest(word: string) {
    return this.http.post<Suggestion>(`${environment.apiUrl}/ai/suggest`, { word });
  }
}
