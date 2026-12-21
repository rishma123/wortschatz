import { Component, inject, signal, computed } from '@angular/core';
import { Subscription } from 'rxjs';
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
  protected editingId = signal<string | null>(null);
  protected suggesting = signal(false);
  protected search = signal('');
  // '' = All types. Not called `type`: that signal belongs to the edit form
  protected typeFilter = signal<'' | WordCard['type']>('');
  protected sort = signal<'newest' | 'oldest' | 'az'>('newest');
  private loadSub?: Subscription;

  constructor() {
    this.load();
  }

  load() {
    // Cancel a request still in flight, so a slow old response can't overwrite a newer filter
    this.loadSub?.unsubscribe();
    this.error.set('');
    const typeArg = this.typeFilter() || undefined;
    const selectedSort = this.sort();
    const sortArg: 'oldest' | 'az' | undefined =
      selectedSort === 'oldest' || selectedSort === 'az' ? selectedSort : undefined;
    this.loadSub = this.api.list(typeArg, sortArg).subscribe({
      next: (cards) => {
        this.cards.set(cards);
      },
      error: () => this.error.set('Could not reach the API. Is it running on port 3000?'),
    });
  }

  setTypeFilter(value: '' | WordCard['type']) {
    this.typeFilter.set(value);
    this.load();
  }

  setSort(value: 'newest' | 'oldest' | 'az') {
    this.sort.set(value);
    this.load();
  }

   startEdit(card: WordCard) {
    this.editingId.set(card._id);
    this.type.set(card.type);
    this.gender.set(card.gender ?? '');
    this.word.set(card.word);
    this.meaning.set(card.meaning);
  }

  cancelEdit() {
    this.editingId.set(null);
    this.resetForm();
  }

  suggest() {
    const word = this.word().trim();
    if (!word) return;
    this.suggesting.set(true);
    this.error.set('');
    this.api.suggest(word).subscribe({
      next: (s) => {
        this.word.set(s.word);
        this.type.set(s.type);
        this.gender.set(s.gender ?? '');
        this.meaning.set(s.meaning);
        this.suggesting.set(false);
      },
      error: () => {
        this.error.set('The AI is busy right now. Try again, or fill it in yourself.');
        this.suggesting.set(false);
      },
    });
  }

  save() {
    if (!this.word().trim() || !this.meaning().trim()) return;

    const data = {
      word: this.word().trim(),
      meaning: this.meaning().trim(),
      type: this.type(),
    };
    // Only nouns have a gender; null = "no gender" (JSON drops undefined, so the API would never see it)
    const selected = this.gender();
    const gender = this.type() === 'noun' && selected ? selected : null;

    const id = this.editingId();
    if (id) {
      this.api.update(id, { ...data, gender }).subscribe({
        next: () => {
          this.load();
          this.cancelEdit();
        },
        error: () => this.error.set('Could not save your changes.'),
      });
    } else {
      // POST does not accept null for gender, so a card without one simply omits it
      this.api.create({ ...data, gender: gender ?? undefined, tags: [], examples: [] }).subscribe({
        next: () => {
          this.load();
          this.resetForm();
        },
        error: () => this.error.set('Could not add the word.'),
      });
    }
  }

  private resetForm() {
    this.word.set('');
    this.meaning.set('');
    this.gender.set('');
    this.type.set('noun');
  }

  remove(id: string) {
    this.api.remove(id).subscribe(() => this.cards.update((list) => list.filter((c) => c._id !== id)));
  }

  article(g?: string) {
    return g === 'm' ? 'der' : g === 'f' ? 'die' : g === 'n' ? 'das' : '';
  }

  protected filteredCards = computed(() => {
    const selectedType = this.typeFilter();
    const q = this.search().trim().toLowerCase();
    return this.cards().filter((c) => {
      const matchesType = !selectedType || c.type === selectedType;
      const matchesSearch =
        !q ||
        c.word.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  });
}