import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Auth } from '../auth';

@Component({
  selector: 'app-login',
  imports: [],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);

  mode = signal<'login' | 'register'>('login');
  username = signal('');
  email = signal('');
  password = signal('');
  error = signal('');
  loading = signal(false);
  noAccount = signal(false);

  switchMode() {
    this.mode.update(m => (m === 'login' ? 'register' : 'login'));
    this.error.set('');
    this.noAccount.set(false);
  }

  submit() {
    this.loading.set(true);
    this.error.set('');
    this.noAccount.set(false);

    const request =
      this.mode() === 'login'
        ? this.auth.login(this.email(), this.password())
        : this.auth.register(this.username(), this.email(), this.password());

    request.subscribe({
      next: () => this.router.navigate(['/words']),
      error: (err: HttpErrorResponse) => {
        this.noAccount.set(err.error?.code === 'NO_ACCOUNT');

        const apiMessage = err.error?.error;
        if (typeof apiMessage === 'string') {
          this.error.set(apiMessage);
        } else if (err.status === 0) {
          this.error.set('Cannot reach the API. Is it running on port 3000?');
        } else {
          this.error.set(`Something went wrong (error ${err.status}).`);
        }
        this.loading.set(false);
      },
    });
  }
}