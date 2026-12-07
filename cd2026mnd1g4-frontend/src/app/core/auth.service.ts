import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

interface AuthenticatedUserDto {
  username: string;
  roles: string[];
}

/**
 * Servicio de autenticación mínimo con Basic Auth contra el backend.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly usersPath: string = '/api/users';
  private readonly authenticatedSignal = signal<boolean>(false);
  private readonly authHeaderSignal = signal<string>('');
  private readonly errorMessageSignal = signal<string>('');
  private readonly authenticatedUsernameSignal = signal<string>('');
  private readonly managerSignal = signal<boolean>(false);

  constructor(private readonly http: HttpClient) {}

  isAuthenticated(): boolean {
    return this.authenticatedSignal();
  }

  getErrorMessage(): string {
    return this.errorMessageSignal();
  }

  getAuthenticatedUsername(): string {
    return this.authenticatedUsernameSignal();
  }

  hasManagerRole(): boolean {
    return this.managerSignal();
  }

  login(username: string, password: string): Observable<boolean> {
    const normalizedUsername: string = username?.trim() ?? '';
    const normalizedPassword: string = password ?? '';

    if (!normalizedUsername || !normalizedPassword) {
      this.logout();
      return of(false);
    }

    const token: string = btoa(unescape(encodeURIComponent(`${normalizedUsername}:${normalizedPassword}`)));
    const authHeader: string = `Basic ${token}`;
    const headers: HttpHeaders = new HttpHeaders({ Authorization: authHeader });

    this.errorMessageSignal.set('');

    return this.http.get<unknown[]>(this.usersPath, { headers }).pipe(
      map((users: unknown[]) => {
        const user: AuthenticatedUserDto | undefined = users.find(
          (candidate: unknown): candidate is AuthenticatedUserDto =>
            this.isAuthenticatedUserDto(candidate)
            && candidate.username.toLowerCase() === normalizedUsername.toLowerCase()
        );
        if (!user) {
          throw new Error('No se encuentra el usuario autenticado en la respuesta del backend.');
        }
        this.authHeaderSignal.set(authHeader);
        this.authenticatedSignal.set(true);
        this.authenticatedUsernameSignal.set(user.username);
        this.managerSignal.set(user.roles.some((role: string) =>
          ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_GERENTE'].includes(role.toUpperCase())
        ));
        return true;
      }),
      catchError((error: unknown) => {
        this.logout();
        if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
          this.errorMessageSignal.set('Credenciales incorrectas.');
        } else if (error instanceof HttpErrorResponse && error.status === 0) {
          this.errorMessageSignal.set('No se puede conectar con el backend en localhost:8080.');
        } else {
          this.errorMessageSignal.set('Error inesperado durante la autenticación.');
        }
        return of(false);
      })
    );
  }

  logout(): void {
    this.authHeaderSignal.set('');
    this.authenticatedSignal.set(false);
    this.authenticatedUsernameSignal.set('');
    this.managerSignal.set(false);
    this.errorMessageSignal.set('');
  }

  getAuthHeader(): string {
    return this.authHeaderSignal();
  }

  private isAuthenticatedUserDto(value: unknown): value is AuthenticatedUserDto {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const user: Record<string, unknown> = value as Record<string, unknown>;
    return typeof user['username'] === 'string'
      && Array.isArray(user['roles'])
      && user['roles'].every((role: unknown) => typeof role === 'string');
  }
}