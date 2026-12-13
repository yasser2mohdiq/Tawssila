import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay, map, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, BackendUser, User, UserRole } from '../models/user';

@Injectable({ providedIn: 'root' })
export class Auth {
  readonly tokenKey = 'tawssila.token';
  readonly refreshTokenKey = 'tawssila.refreshToken';
  private readonly storageKey = 'tawssila.user';
  private readonly currentUser = signal<User | null>(this.readUser());
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(
    () =>
      this.currentUser() !== null &&
      (environment.USE_MOCK || localStorage.getItem(this.tokenKey) !== null),
  );
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<User> {
    if (!environment.USE_MOCK) {
      return this.http
        .post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
          email,
          motDePasse: password,
        })
        .pipe(
          map((response) => this.toUser(response)),
          tap((user) => this.saveUser(user)),
        );
    }
    const role: UserRole = email.toLowerCase().includes('admin')
      ? 'ADMIN'
      : email.toLowerCase().includes('dispatch')
        ? 'DISPATCHER'
        : email.toLowerCase().includes('livreur')
          ? 'LIVREUR'
          : 'CLIENT';
    const user: User = { id: null, nom: email.split('@')[0] || 'Utilisateur', email, role };
    return of(user).pipe(
      delay(450),
      tap((value) => this.saveUser(value)),
    );
  }

  me(): Observable<BackendUser> {
    if (!environment.USE_MOCK) {
      return this.http.get<BackendUser>(`${environment.apiUrl}/auth/me`);
    }
    const user = this.user();
    return user
      ? of({
          id: user.id ?? 0,
          email: user.email,
          nom: user.nom,
          telephone: null,
          role: user.role,
          actif: true,
          emailVerifie: false,
        })
      : throwError(() => new Error('Aucun utilisateur connecté.'));
  }

  refreshCurrentUser(): Observable<User> {
    const current = this.currentUser();
    if (!current) {
      return throwError(() => new Error('Aucun utilisateur connecté.'));
    }
    return this.me().pipe(
      map((backendUser) => ({
        ...current,
        id: backendUser.id,
        actif: backendUser.actif,
      })),
      tap((user) => this.saveUser(user)),
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    if (!environment.USE_MOCK) {
      return this.http.post<void>(`${environment.apiUrl}/auth/change-password`, {
        motDePasseActuel: currentPassword,
        nouveauMotDePasse: newPassword,
      });
    }
    return of(void 0).pipe(delay(450));
  }

  register(input: {
    nom: string;
    email: string;
    password: string;
    telephone: string;
    role?: 'CLIENT' | 'LIVREUR';
    cin?: string;
    adresse?: string;
  }): Observable<User> {
    if (!environment.USE_MOCK) {
      return this.http
        .post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
          nom: input.nom,
          email: input.email,
          motDePasse: input.password,
          telephone: input.telephone,
          role: input.role ?? 'CLIENT',
          cin: input.cin,
          adresse: input.adresse,
        })
        .pipe(
          map((response) => this.toUser(response)),
          tap((user) => this.saveUser(user)),
        );
    }
    const user: User = {
      id: null,
      nom: input.nom,
      email: input.email,
      role: input.role ?? 'CLIENT',
    };
    return of(user).pipe(
      delay(450),
      tap((value) => this.saveUser(value)),
    );
  }

  refreshToken(): Observable<User> {
    const refreshToken = localStorage.getItem(this.refreshTokenKey);
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
      .pipe(
        map((response) => this.toUser(response)),
        tap((user) => this.saveUser(user)),
      );
  }

  forgotPassword(email: string): Observable<{ message?: string }> {
    if (!environment.USE_MOCK) {
      return this.http.post<{ message?: string }>(`${environment.apiUrl}/auth/forgot-password`, {
        email,
      });
    }
    return of({ message: 'E-mail envoyé.' }).pipe(delay(450));
  }

  resetPassword(token: string, nouveauMotDePasse: string): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/auth/reset-password`, {
      token,
      nouveauMotDePasse,
    });
  }

  logout(): void {
    localStorage.removeItem(this.storageKey);
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    this.currentUser.set(null);
  }

  redirectForRole(role: UserRole, actif = true): string {
    return role === 'ADMIN' || role === 'DISPATCHER'
      ? '/dashboard'
      : role === 'LIVREUR'
        ? actif
          ? '/livreur/tournee'
          : '/driver/documents'
        : '/client/dashboard';
  }

  private toUser(response: AuthResponse): User {
    localStorage.setItem(this.tokenKey, response.token);
    if (response.refreshToken) {
      localStorage.setItem(this.refreshTokenKey, response.refreshToken);
    }
    return {
      id: null,
      nom: response.nom,
      email: response.email,
      role: response.role,
      actif: response.actif,
    };
  }

  private saveUser(user: User): void {
    localStorage.setItem(this.storageKey, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private readUser(): User | null {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(this.storageKey) ?? 'null');
      if (
        typeof value === 'object' &&
        value !== null &&
        'role' in value &&
        'email' in value &&
        'nom' in value &&
        'id' in value
      ) {
        const user = value as User;
        if (
          ['ADMIN', 'DISPATCHER', 'LIVREUR', 'CLIENT'].includes(user.role) &&
          typeof user.email === 'string' &&
          typeof user.nom === 'string'
        ) {
          return user;
        }
      }
    } catch {
      return null;
    }
    return null;
  }
}
