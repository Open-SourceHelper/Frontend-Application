import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { UserRole } from '../../domain/model/user-role.enum';
import { PublicSpringDemo } from '../../../shared/infrastructure/public-spring-demo';

describe('IAM authentication', () => {
  const base = 'http://127.0.0.1:19180';
  const user = { id: '10000', email: 'persona@example.test', role: UserRole.PARENT, firstName: 'Persona', lastName: 'Prueba', createdAt: '2026-01-01T00:00:00Z' };
  const credentials = { base, token: 'signed-jwt', expiresAt: new Date(Date.now() + 3600000).toISOString() };
  let http: HttpTestingController;
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: PublicSpringDemo, useValue: { evaluationBase: of(base) } },
    ] });
    http = TestBed.inject(HttpTestingController);
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });
  afterEach(() => { http.verify(); sessionStorage.clear(); });
  function signIn() {
    const auth = TestBed.inject(AuthService);
    auth.signIn({ email: user.email, password: 'Private-password-123' }).subscribe();
    const login = http.expectOne(base + '/api/v1/tokens');
    expect(login.request.method).toBe('POST');
    login.flush({ user, token: credentials.token, expiresAt: credentials.expiresAt });
    const children = http.expectOne(base + '/api/v1/children/accessible');
    expect(children.request.headers.get('Authorization')).toBe('Bearer signed-jwt');
    children.flush([{ id: 21 }]);
    return auth;
  }
  it('uses the JWT transport and stores no password', () => {
    const auth = signIn();
    expect(auth.getCurrentUser()?.localSpring?.childId).toBe('21');
    expect(sessionStorage.getItem('kinemo-iam')).not.toContain('Private-password');
    auth.request('GET', '/children/21/episodes').subscribe();
    const request = http.expectOne(base + '/api/v1/children/21/episodes');
    expect(request.request.headers.get('Authorization')).toBe('Bearer signed-jwt');
    request.flush([]);
  });
  it('registers in one server operation without querying stored passwords', () => {
    TestBed.inject(AuthService).signUp({ ...user, password: 'Private-password-123' }).subscribe();
    const request = http.expectOne(base + '/api/v1/users');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.firstName).toBe('Persona');
    request.flush(user);
    expect(sessionStorage.getItem('kinemo-iam')).toBeNull();
  });
  it('completes the normal login with one request and persists the session before loading the destination', () => {
    const auth = TestBed.inject(AuthService);let emitted=false;
    auth.signIn({email:user.email,password:'Private-password-123'},false).subscribe(()=>emitted=true);
    http.expectOne(base+'/api/v1/tokens').flush({user,token:credentials.token,expiresAt:credentials.expiresAt});
    expect(emitted).toBeTrue();expect(auth.isAuthenticated()).toBeTrue();
    expect(auth.getCurrentUser()?.localSpring?.childId).toBe('');
    expect(JSON.parse(sessionStorage.getItem('kinemo-iam')!).credentials.token).toBe('signed-jwt');
    http.expectNone(base+'/api/v1/children/accessible');
  });
  it('persists edited personal data while preserving the selected child and session token', () => {
    const auth = signIn();
    auth.updateProfile({firstName:'Nuevo',lastName:'Nombre',phone:'999888777'}).subscribe();
    const update = http.expectOne(base + '/api/v1/users/me');
    expect(update.request.method).toBe('PUT');
    expect(update.request.headers.get('Authorization')).toBe('Bearer signed-jwt');
    update.flush({...user,firstName:'Nuevo',phone:'999888777'});
    expect(auth.getCurrentUser()?.firstName).toBe('Nuevo');
    expect(auth.getCurrentUser()?.localSpring?.childId).toBe('21');
    const stored = JSON.parse(sessionStorage.getItem('kinemo-iam')!);
    expect(stored.user.phone).toBe('999888777');
    expect(stored.credentials.token).toBe('signed-jwt');
  });
  it('revokes the token and clears the browser session on logout', () => {
    const auth = signIn();
    auth.logout();
    const request = http.expectOne(base + '/api/v1/tokens/current');
    expect(request.request.method).toBe('DELETE'); request.flush(null);
    expect(auth.isAuthenticated()).toBeFalse();
    expect(sessionStorage.getItem('kinemo-iam')).toBeNull();
  });
  it('clears a rejected session and returns to login', () => {
    const auth = signIn();
    auth.request('GET', '/users/me').subscribe({ error: () => {} });
    http.expectOne(base + '/api/v1/users/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.getCurrentUser()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/login'], { queryParams: { expired: 1 } });
  });
  it('checks a restored session with the server before allowing it', () => {
    sessionStorage.setItem('kinemo-iam', JSON.stringify({ credentials, user: { ...user, localSpring: { iam: true, childId: '21', profile: user.email } } }));
    const auth = TestBed.inject(AuthService);
    expect(auth.sessionVerified()).toBeFalse();
    auth.ensureSession().subscribe(valid => expect(valid).toBeTrue());
    http.expectOne(base + '/api/v1/users/me').flush(user);
    expect(auth.sessionVerified()).toBeTrue();
  });
  it('ignores malformed stored credentials', () => {
    sessionStorage.setItem('kinemo-iam', '{invalid-json');
    expect(TestBed.inject(AuthService).getCurrentUser()).toBeNull();
  });
  it('does not restore an expired token', () => {
    sessionStorage.setItem('kinemo-iam', JSON.stringify({
      credentials: { ...credentials, expiresAt: '2020-01-01T00:00:00Z' },
      user: { ...user, localSpring: { iam: true, childId: '21', profile: user.email } },
    }));
    expect(TestBed.inject(AuthService).getCurrentUser()).toBeNull();
  });
});
