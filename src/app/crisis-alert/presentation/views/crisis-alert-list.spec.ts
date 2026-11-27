import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { CrisisAlertList } from './crisis-alert-list';
import { CrisisAlertService } from '../../application/crisis-alert.service';
import { BraceletSimulator } from '../../application/bracelet-simulator.service';
import { LocalSpringApi } from '../../../shared/infrastructure/local-spring-api';
import { AlertActivationResult } from '../../domain/model/crisis-alert.model';

describe('SOS and bracelet integration', () => {
  const receipt: AlertActivationResult = {
    alert: { id: 'a', childId: 'child-001', caregiverId: 'caregiver-alert-001',
      description: '', status: 'ACTIVE', notifiedCaregiverIds: [], createdAt: '2026-11-27T12:00:00Z',
      attendedAt: null, closedAt: null, attendedById: null, closedById: null },
    queuedCount: 1, failedCount: 0,
  };
  let service: jasmine.SpyObj<CrisisAlertService>;
  beforeEach(async () => {
    service = jasmine.createSpyObj('alerts', ['list', 'inbox', 'activate', 'activateFromBracelet']);
    service.list.and.returnValue(of([]));
    service.inbox.and.returnValue(of([]));
    service.activate.and.returnValue(of(receipt));
    service.activateFromBracelet.and.returnValue(of(receipt));
    await TestBed.configureTestingModule({
      imports: [CrisisAlertList],
      providers: [provideRouter([]), { provide: LocalSpringApi, useValue: { session: null } }],
    }).overrideComponent(CrisisAlertList, {
      set: { providers: [BraceletSimulator, { provide: CrisisAlertService, useValue: service }] },
    }).compileComponents();
  });

  it('sends a detected event automatically without calling manual SOS', fakeAsync(() => {
    const fixture = TestBed.createComponent(CrisisAlertList);
    fixture.detectChanges();
    fixture.componentInstance.startBracelet();
    tick(5000);
    expect(service.activateFromBracelet).toHaveBeenCalledTimes(1);
    expect(service.activate).not.toHaveBeenCalled();
    fixture.destroy();
  }));
  it('keeps manual SOS available during the outage and cancels the automatic event', fakeAsync(() => {
    const fixture = TestBed.createComponent(CrisisAlertList);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.startBracelet();
    page.bracelet.simulateFailure();
    tick(500);
    page.description = 'Contingencia manual';
    page.activate();
    tick(10000);
    expect(service.activate).toHaveBeenCalledTimes(1);
    expect(service.activateFromBracelet).not.toHaveBeenCalled();
    expect(page.bracelet.needsManualAlert()).toBeFalse();
    fixture.destroy();
  }));
  it('does not submit twice while an automatic request is in progress', fakeAsync(() => {
    const pending = new Subject<never>();
    service.activateFromBracelet.and.returnValue(pending);
    const fixture = TestBed.createComponent(CrisisAlertList);
    fixture.detectChanges();
    const page = fixture.componentInstance;
    page.startBracelet();
    tick(5000);
    page.activate();
    expect(service.activate).not.toHaveBeenCalled();
    expect(service.activateFromBracelet).toHaveBeenCalledTimes(1);
    pending.complete();
    fixture.destroy();
  }));
  it('stops the scheduled event when leaving the page', fakeAsync(() => {
    const fixture = TestBed.createComponent(CrisisAlertList);
    fixture.detectChanges();
    fixture.componentInstance.startBracelet();
    fixture.destroy();
    tick(5000);
    expect(service.activateFromBracelet).not.toHaveBeenCalled();
  }));
});
