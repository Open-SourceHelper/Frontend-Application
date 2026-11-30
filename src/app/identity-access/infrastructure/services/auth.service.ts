import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { UserRole } from '../../domain/model/user-role.enum';
import { environment } from '../../../../environments/environment';
import { PublicSpringDemo } from '../../../shared/infrastructure/public-spring-demo';

export interface AuthUser {
  id: string; email: string; password?: string; role: UserRole;
  firstName?: string; lastName?: string; phone?: string; isValidated: boolean; createdAt: string;
}
export type CurrentUser = Omit<AuthUser, 'password'> & {
  publicDemo?: true;
  localSpring?: { childId: string; profile: string; evaluation?: true; iam?: true };
};
export interface SignInRequest { email: string; password: string; }
export interface SignUpRequest extends SignInRequest { role: UserRole; firstName: string; lastName: string; phone?: string; }
interface TokenResource { token: string; expiresAt: string; user: Omit<AuthUser, 'isValidated'>; }
interface Credentials { token: string; expiresAt: string; base: string; }
interface StoredSession { user: CurrentUser; credentials: Credentials; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly runtime = inject(PublicSpringDemo);
  private readonly restored = this.readSession();
  private credentials: Credentials | null = this.restored?.credentials ?? null;
  private readonly session = signal<CurrentUser | null>(this.restored?.user ?? null);
  private verified = false;
  private verification?: Observable<boolean>;

  sessionVerified() { return this.verified; }
  ensureSession(): Observable<boolean> {
    if (this.verified) return of(this.isAuthenticated());
    if (!this.credentials) return of(false);
    return this.verification ??= this.request<AuthUser>('GET', '/users/me').pipe(
      tap(user => {
        this.session.update(previous => ({ ...user, isValidated: true,
          localSpring: { childId: previous?.localSpring?.childId ?? '', profile: user.email, iam: true } }));
        this.verified = true; this.persist();
      }), map(() => true), catchError(() => { this.signOut(); return of(false); }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }

  private base() {
    return this.runtime.evaluationBase.pipe(map(base => {
      if (!base && environment.production) throw new Error('No se ha configurado la dirección de la API.');
      return base;
    }));
  }
  signIn(data: SignInRequest, preselectChild = true): Observable<AuthUser> {
    return this.base().pipe(switchMap(base => this.http.post<TokenResource>(base + '/api/v1/tokens', data, { timeout: 120000 }).pipe(
      switchMap(result => {
        this.verified = true; this.verification = undefined;
        this.credentials = { base, token: result.token, expiresAt: result.expiresAt };
        this.session.set({ ...result.user, isValidated: true, localSpring: { childId: '', profile: result.user.email, iam: true } });
        if (!preselectChild) {
          this.persist();
          return of(this.getCurrentUser()!);
        }
        return this.request<{ id: number }[]>('GET', '/children/accessible').pipe(
          tap(children => this.selectChild(String(children[0]?.id ?? ''))),
          map(() => this.getCurrentUser()!),
          catchError(error => { this.signOut(); return throwError(() => error); }),
        );
      }),
    )));
  }
  signUp(data: SignUpRequest): Observable<AuthUser> {
    return this.base().pipe(switchMap(base => this.http.post<AuthUser>(base + '/api/v1/users', data, { timeout: 120000 })));
  }
  request<T>(method: string, path: string, body?: unknown): Observable<T> {
    const credentials = this.credentials;
    if (!credentials || Date.parse(credentials.expiresAt) <= Date.now()) {
      this.expire();
      return throwError(() => new Error('Tu sesión terminó. Inicia sesión nuevamente.'));
    }
    return this.http.request<T>(method, credentials.base + '/api/v1' + path, {
      body, headers: { Authorization: 'Bearer ' + credentials.token }, timeout: 120000,
    }).pipe(catchError(error => {
      if (error instanceof HttpErrorResponse && error.status === 401) this.expire();
      return throwError(() => error);
    }));
  }
  readFile(path: string): Observable<Blob> {
    const credentials = this.credentials;
    if (!credentials) return throwError(() => new Error('Inicia sesión para consultar el archivo.'));
    return this.http.get(credentials.base + '/api/v1' + path, {
      headers: { Authorization: 'Bearer ' + credentials.token }, responseType: 'blob', timeout: 120000,
    }).pipe(catchError(error => { if (error.status === 401) this.expire(); return throwError(() => error); }));
  }
  selectChild(childId: string): void {
    this.session.update(user => user?.localSpring ? { ...user, localSpring: { ...user.localSpring, childId } } : user);
    this.persist();
  }
  updateProfile(data: {firstName: string; lastName: string; phone: string}): Observable<AuthUser> {
    const credentials = this.credentials;
    return this.request<AuthUser>('PUT', '/users/me', data).pipe(tap(updated => {
      if (this.credentials !== credentials) return;
      this.session.update(previous => previous ? {...previous, ...updated, localSpring: previous.localSpring} : previous);
      this.persist();
    }));
  }
  getCurrentUser(): CurrentUser | null {
    if (this.credentials && Date.parse(this.credentials.expiresAt) <= Date.now()) return null;
    return this.session();
  }
  isAuthenticated(): boolean { return this.getCurrentUser() !== null; }
  logout(): void {
    const credentials = this.credentials;
    if (credentials) this.http.delete(credentials.base + '/api/v1/tokens/current', {
      headers: { Authorization: 'Bearer ' + credentials.token }, timeout: 10000,
    }).pipe(catchError(() => of(null))).subscribe();
    this.signOut();
  }
  signOut(): void {
    this.verified = false; this.verification = undefined;
    this.credentials = null; this.session.set(null);
    sessionStorage.removeItem('kinemo-iam'); sessionStorage.removeItem('kinemo-user');
  }
  private expire() { this.signOut(); void this.router.navigate(['/login'], { queryParams: { expired: 1 } }); }
  private persist() {
    if (this.credentials && this.session()) sessionStorage.setItem('kinemo-iam', JSON.stringify({ user: this.session(), credentials: this.credentials }));
  }
  private readSession(): StoredSession | null {
    try {
      const saved: StoredSession | null = JSON.parse(sessionStorage.getItem('kinemo-iam') ?? 'null');
      if (!saved?.user.localSpring?.iam || !Object.values(UserRole).includes(saved.user.role)
        || !saved.credentials.token || !Number.isFinite(Date.parse(saved.credentials.expiresAt)) || Date.parse(saved.credentials.expiresAt) <= Date.now()) return null;
      const base = saved.credentials.base;
      if (base) {
        const url = new URL(base);
        if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
          || url.username || url.password || url.pathname !== '/' || url.hash || url.search) return null;
      } else if (environment.production) return null;
      return saved;
    } catch { return null; }
  }
  // Compatibility for obsolete demo routes; real authentication only uses IAM.
  signInForDemo(_profile = 'familia'): Observable<AuthUser> { return throwError(() => new Error('Utiliza tu cuenta de Kinemo.')); }
  saveSession(_user: AuthUser): void {}
  startSession(_user: AuthUser): void {}
  startPublicDemo(): void {}
}
