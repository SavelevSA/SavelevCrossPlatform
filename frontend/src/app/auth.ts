import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

interface LoginResponse {
  token: string;
  role: 'User' | 'Admin';
  expiresAt: string;
}

interface Session extends LoginResponse {
  username: string;
}

const sessionKey = 'lab-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal(this.restoreSession());

  get current(): Session | null {
    const session = this.session();
    return session && Date.parse(session.expiresAt) > Date.now() ? session : null;
  }

  get isAdmin(): boolean {
    return this.current?.role === 'Admin';
  }

  login(username: string, password: string) {
    return this.http.post<LoginResponse>('/api/auth/login', { username, password }).pipe(
      tap(response => {
        const session = { ...response, username };
        sessionStorage.setItem(sessionKey, JSON.stringify(session));
        this.session.set(session);
      }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(sessionKey);
    this.session.set(null);
  }

  private restoreSession(): Session | null {
    try {
      return JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
    } catch {
      return null;
    }
  }
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || request.url === '/api/auth/login') {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.current?.token;
  const authorized = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorized).pipe(catchError((error: HttpErrorResponse) => {
    const activeToken = auth.current?.token;
    if (error.status === 401 && (!activeToken || activeToken === token)) {
      auth.logout();
      void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    }
    return throwError(() => error);
  }));
};

export const loginGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).current !== null ||
  inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

export const adminGuard: CanActivateFn = route =>
  inject(AuthService).isAdmin ||
  inject(Router).createUrlTree(['/', route.data['resource']]);
