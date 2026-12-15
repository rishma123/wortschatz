import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CardsApi } from '../cards-api';
import { Suggestion } from '../word-card';

@Component({
  selector: 'app-add-word',
  templateUrl: './add-word.html',
  styleUrl: './add-word.css',
})
export class AddWord {
  private api = inject(CardsApi);
  private router = inject(Router);

  protected word = signal('');
  protected suggestion = signal<Suggestion | null>(null);
  protected loading = signal(false);
  protected error = signal('');

  suggest() {
    const word = this.word().trim();
    if (!word) return;
    this.loading.set(true);
    this.error.set('');
    this.suggestion.set(null);
    this.api.suggest(word).subscribe({
      next: (s) => {
        this.suggestion.set(s);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The AI is busy right now. Please try again in a moment.');
        this.loading.set(false);
      },
    });
  }

  save() {
    const s = this.suggestion();
    if (!s) return;
    this.api
      .create({
        word: s.word,
        type: s.type,
        gender: s.gender ?? undefined,
        plural: s.plural ?? undefined,
        meaning: s.meaning,
        tags: [],
        examples: s.examples.map((e) => ({ ...e, source: 'ai' as const })),
      })
      .subscribe({
        next: () => this.router.navigate(['/words']),
        error: () => this.error.set('Could not save the card.'),
      });
  }

  discard() {
    this.suggestion.set(null);
    this.word.set('');
  }

  article(g: Suggestion['gender']) {
    return g === 'm' ? 'der' : g === 'f' ? 'die' : g === 'n' ? 'das' : '';
  }
}