import { Routes } from '@angular/router';
import { CardList } from './cards/card-list/card-list';
import { AddWord } from './cards/add-word/add-word';
import { Review } from './cards/review/review';

export const routes: Routes = [
  { path: '', redirectTo: 'words', pathMatch: 'full' },
  { path: 'words', component: CardList },
  { path: 'add', component: AddWord },
  { path: 'review', component: Review }
];