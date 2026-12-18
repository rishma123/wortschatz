import { Routes } from '@angular/router';
import { CardList } from './cards/card-list/card-list';
import { AddWord } from './cards/add-word/add-word';
import { Review } from './cards/review/review';
import { Login } from './auth/login/login';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'words', component: CardList, canActivate: [authGuard] },
  { path: 'add', component: AddWord, canActivate: [authGuard] },
  { path: 'review', component: Review, canActivate: [authGuard] },
  { path: '**', redirectTo: 'words' },
];