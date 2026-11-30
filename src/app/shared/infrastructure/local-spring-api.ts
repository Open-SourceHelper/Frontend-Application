import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { AuthService } from '../../identity-access/infrastructure/services/auth.service';

/** Shared authenticated transport used by the existing bounded-context adapters. */
@Injectable({ providedIn: 'root' })
export class LocalSpringApi {
  private readonly auth = inject(AuthService);
  get session() { return this.auth.getCurrentUser()?.localSpring ? this.auth.getCurrentUser() : null; }
  request<T>(method: string, path: string, body?: unknown): Observable<T> { return this.auth.request<T>(method, path, body); }
  readFile(path: string): Observable<Blob> { return this.auth.readFile(path); }
  selectChild(childId: string): void { this.auth.selectChild(childId); }
  clearEvaluation(): void {}
  signIn(_accountId: string): Observable<never> { return throwError(() => new Error('Crea tu cuenta e inicia sesión.')); }
  signInAs(_profile: string): Observable<never> { return throwError(() => new Error('Crea tu cuenta e inicia sesión.')); }
}
