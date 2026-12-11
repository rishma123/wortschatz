import { Component, inject, signal } from '@angular/core';
import { CardsApi } from '../cards-api';
import { WordCard } from '../word-card';

@Component({
  selector: 'app-card-list',
  templateUrl: './card-list.html',
  styleUrl: './card-list.css',
})
export class CardList {
  private api = inject(CardsApi);

  protected cards = signal<WordCard[]>([]);
  protected error = signal('');

  // form fields
  protected word = signal('');
  protected meaning = signal('');
  protected gender = signal<'' | 'm' | 'f' | 'n'>('');
  protected type = signal<WordCard['type']>('noun');

  constructor() {
    this.load();
  }

  load() {
    this.api.list().subscribe({
      next: (cards) => this.cards.set(cards),
      error: () => this.error.set('Could not reach the API. Is it running on port 3000?'),
    });
  }

  add() {
    if (!this.word().trim() || !this.meaning().trim()) return;
    this.api
      .create({
        word: this.word().trim(),
        meaning: this.meaning().trim(),
        type: this.type(),
        gender: this.type() === 'noun' ? this.gender() || undefined : undefined,
        tags: [],
      })
      .subscribe((card) => {
        this.cards.update((list) => [card, ...list]);
        this.word.set('');
        this.meaning.set('');
        this.type.set('noun');
        this.gender.set('');
      });
  }

  remove(id: string) {
    this.api.remove(id).subscribe(() => this.cards.update((list) => list.filter((c) => c._id !== id)));
  }

  article(g?: string) {
    return g === 'm' ? 'der' : g === 'f' ? 'die' : g === 'n' ? 'das' : '';
  }
}