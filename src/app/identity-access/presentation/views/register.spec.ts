import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { Register } from './register';
import { AuthService, AuthUser } from '../../infrastructure/services/auth.service';
describe('IAM registration form', () => {
  it('keeps passwords that do not match out of the API', () => {
    const api = { signUp: jasmine.createSpy() };
    TestBed.configureTestingModule({ imports: [Register], providers: [provideRouter([]), { provide: AuthService, useValue: api }] });
    const page = TestBed.createComponent(Register).componentInstance;
    Object.assign(page, { firstName: 'Persona', lastName: 'Prueba', email: 'persona@example.test', password: 'Password-123', confirmPassword: 'Other-12345' });
    page.register();
    expect(api.signUp).not.toHaveBeenCalled();
    expect(page.errorMessage()).toContain('no coinciden');
  });
  it('prevents repeated submission while registration is in progress', () => {
    const result = new Subject<AuthUser>();
    const api = { signUp: jasmine.createSpy().and.returnValue(result) };
    TestBed.configureTestingModule({ imports: [Register], providers: [provideRouter([]), { provide: AuthService, useValue: api }] });
    const page = TestBed.createComponent(Register).componentInstance;
    Object.assign(page, { firstName: 'Persona', lastName: 'Prueba', email: 'persona@example.test', password: 'Password-123', confirmPassword: 'Password-123' });
    page.register(); page.register();
    expect(api.signUp).toHaveBeenCalledTimes(1);
    result.error(new Error('Offline'));
    expect(page.loading()).toBeFalse();
    expect(page.email).toBe('persona@example.test');
  });
});
