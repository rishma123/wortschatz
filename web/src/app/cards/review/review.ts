import { Component, computed, inject, signal } from '@angular/core';
import { CardsApi } from '../cards-api';
import { WordCard } from '../word-card';

@Component({
  selector: 'app-review',
  imports: [],
  templateUrl: './review.html',
  styleUrl: './review.css',
})
export class Review {
  private api = inject(CardsApi);
  cards = signal<WordCard[]>([]);
  index = signal(0);
  flipped = signal(false);
  total = signal(0);
  retries = signal(0);
  knew = signal(0); // NEW: counts "I knew it" on the first try
  current = computed(() => this.cards()[this.index()]);
  done = computed(() => this.total() > 0 && this.index() >= this.cards().length);

  constructor() {
    this.load();
  }

  load() {
    this.api.list().subscribe(cards => {
      this.cards.set([...cards].sort(() => Math.random() - 0.5));
      this.total.set(cards.length);
      this.index.set(0);
      this.retries.set(0);
      this.knew.set(0); // NEW: reset for a new round
      this.flipped.set(false);
    });
  }

  next(knewIt: boolean) {
    if (!knewIt) {
      const card = this.current();
      if (card) this.cards.update(list => [...list, card]);
      this.retries.update(n => n + 1);
    } else if (this.index() < this.total()) { // NEW
      this.knew.update(n => n + 1);
    }
    this.flipped.set(false);
    this.index.update(i => i + 1);
  }

  article(gender?: WordCard['gender'] | null) {
    if (gender === 'm') return 'der';
    if (gender === 'f') return 'die';
    if (gender === 'n') return 'das';
    return '';
  }
}