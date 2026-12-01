import { signal } from '@angular/core';
import { AlertContextApi } from '../../infrastructure/alert-context.api';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { UrgentAlertGate } from './urgent-alert-gate';
import { ProfessionalAlert, ProfessionalAlertInbox } from '../../application/professional-alert-inbox.service';
import { BraceletHistoryApi } from '../../infrastructure/bracelet-history.api';

describe('Priority professional alert dialog', () => {
  const alert: ProfessionalAlert = {
    id: 'test-alert', childId: '1', caregiverId: '7001', description: 'Evento de prueba',
    status: 'ACTIVE', createdAt: '2026-11-27T12:00:00Z', attendedAt: null, closedAt: null,
    attendedById: null, closedById: null,
  };
  let inbox: { current: ReturnType<typeof signal<ProfessionalAlert | null>>;
    connectionError: ReturnType<typeof signal<string>>; detail: jasmine.Spy; confirm: jasmine.Spy };
  beforeEach(async () => {
    inbox = { current: signal<ProfessionalAlert | null>(alert), connectionError: signal(''),
      detail: jasmine.createSpy().and.returnValue(of(alert)),
      confirm: jasmine.createSpy().and.returnValue(of({ alertId: alert.id })) };
    await TestBed.configureTestingModule({
      imports: [UrgentAlertGate],
      providers: [
        { provide: ProfessionalAlertInbox, useValue: inbox },
        { provide: BraceletHistoryApi, useValue: { list: () => of([]) } },
        { provide: AlertContextApi, useValue: { children: () => of([{ id: '1', firstName: 'Mateo', lastName: 'Prueba' }]) } },
      ],
    }).compileComponents();
  });
  it('opens a native modal and rejects Escape dismissal', () => {
    const fixture = TestBed.createComponent(UrgentAlertGate);
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBeTrue();
    expect(fixture.componentInstance.childName()).toBe('Mateo Prueba');
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBeTrue();
    expect(dialog.open).toBeTrue();
  });
  it('cannot confirm before the detail is loaded', () => {
    const fixture = TestBed.createComponent(UrgentAlertGate);
    fixture.detectChanges();
    fixture.componentInstance.confirm();
    expect(inbox.confirm).not.toHaveBeenCalled();
  });
  it('loads details before allowing a persisted review', () => {
    const fixture = TestBed.createComponent(UrgentAlertGate);
    fixture.detectChanges();
    fixture.componentInstance.review();
    expect(fixture.componentInstance.detail()?.id).toBe(alert.id);
    fixture.componentInstance.confirm();
    expect(inbox.confirm).toHaveBeenCalledOnceWith(alert.id);
  });
  it('keeps the pending alert when review confirmation fails', () => {
    const fixture = TestBed.createComponent(UrgentAlertGate);
    fixture.detectChanges();
    fixture.componentInstance.review();
    inbox.confirm.and.returnValue(throwError(() => new Error('offline')));
    fixture.componentInstance.confirm();
    expect(fixture.componentInstance.error()).toContain('seguirá pendiente');
    expect(inbox.current()?.id).toBe(alert.id);
    expect(fixture.componentInstance.busy()).toBeFalse();
  });
  it('closes when the assigned alert is no longer available', () => {
    const fixture = TestBed.createComponent(UrgentAlertGate);
    fixture.detectChanges();
    inbox.current.set(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog').open).toBeFalse();
  });
});
