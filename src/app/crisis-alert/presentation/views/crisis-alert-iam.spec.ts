import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CrisisAlertList } from './crisis-alert-list';
import { BraceletSimulator } from '../../application/bracelet-simulator.service';
import { CrisisAlertService } from '../../application/crisis-alert.service';
import { AlertContextApi } from '../../infrastructure/alert-context.api';
import { BraceletHistoryApi } from '../../infrastructure/bracelet-history.api';
import { LocalSpringApi } from '../../../shared/infrastructure/local-spring-api';

describe('BC03 IAM patient selection', () => {
  let alerts: jasmine.SpyObj<CrisisAlertService>;
  let children: jasmine.Spy;
  let api: { session: { id: string; firstName: string; lastName: string; role: string; localSpring: { iam: boolean; childId: string } }; selectChild: jasmine.Spy };
  beforeEach(async () => {
    alerts = jasmine.createSpyObj('alerts', ['list', 'professionalHistory', 'inbox', 'activate', 'activateFromBracelet']);
    alerts.list.and.returnValue(of([])); alerts.inbox.and.returnValue(of([]));
    children = jasmine.createSpy('children').and.returnValue(of([
      { id: '11', firstName: 'Mateo', lastName: 'Prueba' },
      { id: '22', firstName: 'Lucía', lastName: 'Prueba' },
    ]));
    api = { session: { id: '10000', role: 'PARENT', firstName: 'Familia', lastName: 'Prueba',
      localSpring: { iam: true, childId: '' } }, selectChild: jasmine.createSpy('selectChild') };
    await TestBed.configureTestingModule({
      imports: [CrisisAlertList], providers: [provideRouter([]),
        { provide: LocalSpringApi, useValue: api },
        { provide: AlertContextApi, useValue: { children } },
        { provide: BraceletHistoryApi, useValue: { list: () => of([]), record: () => of({}) } },
      ],
    }).overrideComponent(CrisisAlertList, {
      set: { providers: [BraceletSimulator, { provide: CrisisAlertService, useValue: alerts }] },
    }).compileComponents();
  });
  it('selects an authorized child without querying an empty or demo identifier', () => {
    const fixture = TestBed.createComponent(CrisisAlertList); fixture.detectChanges();
    expect(fixture.componentInstance.childId).toBe('11');
    expect(fixture.componentInstance.selectedChildName).toBe('Mateo Prueba');
    expect(alerts.list).toHaveBeenCalledOnceWith('11');
    expect(api.selectChild).toHaveBeenCalledWith('11');
  });
  it('shows recorded incidents for the psychologist without caregiver actions', () => {
    api.session.role = 'PSYCHOLOGIST';
    alerts.professionalHistory.and.returnValue(of([{
      id: 'incident', childId: '11', caregiverId: 'family', description: 'Incidencia registrada',
      status: 'ACTIVE', createdAt: '2026-11-27T12:00:00Z', notifiedCaregiverIds: [],
      attendedAt: null, closedAt: null, attendedById: null, closedById: null,
    }]));
    const fixture = TestBed.createComponent(CrisisAlertList);
    fixture.detectChanges();
    expect(alerts.professionalHistory).toHaveBeenCalledOnceWith('11');
    expect(alerts.inbox).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Incidencia registrada');
    expect(fixture.nativeElement.querySelector('.sos-button, .alert-actions')).toBeNull();
  });
  it('preserves the authorized patient selected in another module', () => {
    api.session.localSpring.childId = '22';
    const fixture = TestBed.createComponent(CrisisAlertList); fixture.detectChanges();
    expect(alerts.list).toHaveBeenCalledOnceWith('22');
    expect(fixture.componentInstance.selectedChildName).toBe('Lucía Prueba');
  });
  it('offers a clear empty state and cannot send an alert for a new account without children', () => {
    children.and.returnValue(of([]));
    const fixture = TestBed.createComponent(CrisisAlertList); fixture.detectChanges();
    fixture.componentInstance.activate();
    expect(alerts.list).not.toHaveBeenCalled();
    expect(alerts.activate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('You have no available child profiles yet');
  });
  it('does not query alerts when authorized profiles cannot load', () => {
    children.and.returnValue(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(CrisisAlertList); fixture.detectChanges();
    expect(fixture.componentInstance.childrenError()).not.toBe('');
    expect(alerts.list).not.toHaveBeenCalled();
  });
  it('rejects an unknown patient and changing patient during monitoring', fakeAsync(() => {
    const fixture = TestBed.createComponent(CrisisAlertList); fixture.detectChanges();
    const page = fixture.componentInstance;
    page.selectChild('unknown'); expect(page.childId).toBe('11');
    page.startBracelet(); page.selectChild('22'); expect(page.childId).toBe('11');
    page.bracelet.stop(); tick(6000);
    page.selectChild('22'); expect(page.childId).toBe('22');
    expect(alerts.activateFromBracelet).not.toHaveBeenCalled();
    fixture.destroy();
  }));
});
