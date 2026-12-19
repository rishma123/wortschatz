import { Service, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthUser {
  token: string;
  username: string;
  email: string;
}

const STORAGE_KEY = 'wortschatz-auth';

@Service()
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);
  private url = `${environment.apiUrl}/auth`;

  user = signal<AuthUser | null>(this.restore());
  isLoggedIn = computed(() => this.user() !== null);

  register(username: string, email: string, password: string) {
    return this.http
      .post<AuthUser>(`${this.url}/register`, { username, email, password })
      .pipe(tap(user => this.save(user)));
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthUser>(`${this.url}/login`, { email, password })
      .pipe(tap(user => this.save(user)));
  }

  logout() {
    localStorage.removeItem(STORAGE_KEY);
    this.user.set(null);
    this.router.navigate(['/login']);
  }

  token() {
    return this.user()?.token ?? null;
  }

  private save(user: AuthUser) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    this.user.set(user);
  }

  private restore(): AuthUser | null {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}