import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { WordCard, NewCard, CardChanges, Suggestion } from './word-card';
import { environment } from '../../environments/environment';

@Service()
export class CardsApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/cards`;

  list(type?: WordCard['type'], sort?: 'oldest' | 'az') {
    const params: { type?: WordCard['type']; sort?: 'oldest' | 'az' } = {};
    if (type) params.type = type;
    if (sort) params.sort = sort;
    return this.http.get<WordCard[]>(this.base, { params }).pipe(
      tap({
        next: (cards) => console.log('[CardsApi] list ->', cards),
        error: (err) => console.error('[CardsApi] list failed', err),
      }),
    );
  }

  create(card: NewCard) {
    return this.http.post<WordCard>(this.base, card).pipe(
      tap({
        next: (created) => console.log('[CardsApi] create ->', created),
        error: (err) => console.error('[CardsApi] create failed', err),
      }),
    );
  }
  
  remove(id: string) {
    console.log('[CardsApi] DELETE', `${this.base}/${id}`);
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      tap({
        next: () => console.log('[CardsApi] remove ok', id),
        error: (err) => console.error('[CardsApi] remove failed', id, err),
      }),
    );
  }

  update(id: string, changes: CardChanges) {
    return this.http.patch<WordCard>(`${this.base}/${id}`, changes);
  }

  suggest(word: string) {
    return this.http.post<Suggestion>(`${environment.apiUrl}/ai/suggest`, { word });
  }
}
