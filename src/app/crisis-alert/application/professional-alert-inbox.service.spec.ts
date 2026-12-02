import { signal } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../identity-access/infrastructure/services/auth.service';
import { UserRole } from '../../identity-access/domain/model/user-role.enum';
import { LocalSpringApi } from '../../shared/infrastructure/local-spring-api';
import { ProfessionalAlertInbox } from './professional-alert-inbox.service';

describe('Professional inbox session isolation', () => {
  function setup() {
    const user = signal<{ id: string; role: UserRole } | null>({ id: '7003', role: UserRole.PSYCHOLOGIST });
    const request = jasmine.createSpy('request').and.returnValue(of([]));
    TestBed.configureTestingModule({ providers: [
      { provide: AuthService, useValue: { getCurrentUser: () => user() } },
      { provide: LocalSpringApi, useValue: { get session() { return user(); }, request } },
    ] });
    const inbox = TestBed.inject(ProfessionalAlertInbox);
    TestBed.tick();
    tick(0);
    return { user, request, inbox };
  }
  it('polls only the professional session and stops immediately on logout', fakeAsync(() => {
    const { user, request, inbox } = setup();
    tick(4000);
    expect(request).toHaveBeenCalledTimes(3);
    user.set(null);
    TestBed.tick();
    const count = request.calls.count();
    tick(6000);
    expect(request.calls.count()).toBe(count);
    expect(inbox.hasPending()).toBeFalse();
    TestBed.resetTestingModule();
  }));
  it('does not clear a mandatory alert when the same account selects another patient', fakeAsync(() => {
    const { user, request, inbox } = setup();
    request.and.returnValue(of([{ id: 'a', childId: '1' }]));
    tick(2000);
    const count = request.calls.count();
    user.set({ id: '7003', role: UserRole.PSYCHOLOGIST });
    TestBed.tick();
    expect(inbox.current()?.id).toBe('a');
    expect(request.calls.count()).toBe(count);
    TestBed.resetTestingModule();
  }));
  it('keeps confirmed alerts hidden if an older poll response arrives', fakeAsync(() => {
    const { request, inbox } = setup();
    request.and.returnValue(of([{ id: 'a', childId: '1' }]));
    tick(2000);
    expect(inbox.current()?.id).toBe('a');
    inbox.confirm('a').subscribe();
    expect(inbox.hasPending()).toBeFalse();
    tick(2000);
    expect(inbox.hasPending()).toBeFalse();
    TestBed.resetTestingModule();
  }));
  it('keeps a visible alert on a network error and recovers on the next poll', fakeAsync(() => {
    const { request, inbox } = setup();
    request.and.returnValue(of([{ id: 'a', childId: '1' }]));
    tick(2000);
    request.and.returnValue(throwError(() => new Error('offline')));
    tick(2000);
    expect(inbox.current()?.id).toBe('a');
    expect(inbox.connectionError()).not.toBe('');
    request.and.returnValue(of([]));
    tick(2000);
    expect(inbox.hasPending()).toBeFalse();
    expect(inbox.connectionError()).toBe('');
    TestBed.resetTestingModule();
  }));
});
