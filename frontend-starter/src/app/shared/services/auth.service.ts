import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { AuthResponse } from '../models/auth-response.model';
import { User } from '../models/user.model';

const TOKEN_KEY = 'gpc_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<User | null>(null);
  readonly token = signal<string | null>(sessionStorage.getItem(TOKEN_KEY));

  /**
   * Recharge le profil si un token existe déjà (rechargement de page).
   * Appelée par provideAppInitializer dans main.ts, une fois le service construit :
   * si on le fait pendant la construction, l'intercepteur (qui injecte AuthService)
   * provoque une dépendance circulaire et l'utilisateur est déconnecté à chaque F5.
   */
  restoreSession(): void {
    if (this.token()) {
      this.profile().subscribe({
        error: (err) => {
          if (err?.status === 401 || err?.status === 403) {
            this.logout();
          }
        },
      });
    }
  }

  login(email: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(tap((response) => this.storeAuthentication(response)));
  }

  register(name: string, email: string, password: string) {
    return this.http
      .post<AuthResponse>('/api/auth/register', { name, email, password })
      .pipe(tap((response) => this.storeAuthentication(response)));
  }

  profile() {
    return this.http
      .get<User>('/api/users/me')
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  update(name: string) {
    return this.http
      .put<User>('/api/users/me', { name })
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    this.currentUser.set(null);
  }

  private storeAuthentication(response: AuthResponse): void {
    sessionStorage.setItem(TOKEN_KEY, response.token);
    this.token.set(response.token);
    this.currentUser.set(response.user);
  }
}