import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { EpisodeHistory } from './episode-history';
import { HistoryContextService } from '../../infrastructure/services/history-context.service';
import { ObservationService } from '../../infrastructure/services/observation.service';
import { PublicSpringDemo } from '../../../shared/infrastructure/public-spring-demo';
import { UserRole } from '../../../identity-access/domain/model/user-role.enum';
import { Observation } from '../../domain/model/observation.entity';
import { CrisisSeverity } from '../../domain/model/crisis-severity.enum';

describe('Guided episode history', () => {
  let api: jasmine.SpyObj<ObservationService>;
  const episode = (id: string) => new Observation({
    id, childId: '1', caregiverId: '7001', description: 'Llanto', occurredAt: '2026-01-01T12:00:00Z',
    crisisSeverity: CrisisSeverity.Moderate, trigger: 'Cambio de actividad', helped: 'Espacio tranquilo',
  });
  beforeEach(() => {
    api = jasmine.createSpyObj('ObservationService', ['create', 'getById', 'getByChildId', 'review']);
    TestBed.configureTestingModule({
      imports: [EpisodeHistory], providers: [provideRouter([]),
        { provide: HistoryContextService, useValue: {
          roles: UserRole, demo: false,
          currentUser: () => ({ id: '7001', email: 'familia@kinemo.example', role: UserRole.PARENT, localSpring: { childId: '1' } }),
          canAccess: () => of(true), availableChildren: () => of([]),
          closedAlerts: () => of([]), rememberPatient: () => {},
        } },
        { provide: ObservationService, useValue: api },
        { provide: PublicSpringDemo, useValue: {} },
      ],
    });
  });
  function page() {
    const component = TestBed.createComponent(EpisodeHistory).componentInstance;
    component.childId = '1';
    return component;
  }
  it('loads IAM history without a redundant permission query and handles a server rejection',async()=>{
    const component=page();component.user.update(user=>user?{...user,localSpring:{...user.localSpring!,iam:true}}:null);
    const check=spyOn(TestBed.inject(HistoryContextService),'canAccess').and.callThrough();
    api.getByChildId.and.returnValue(of([episode('one')]));await component.load();
    expect(check).not.toHaveBeenCalled();expect(component.records().length).toBe(1);
    api.getByChildId.and.returnValue(throwError(()=>new HttpErrorResponse({status:403})));await component.load();
    expect(component.denied()).toBeTrue();expect(component.records()).toEqual([]);
  });

  it('prefills a closed alert without choosing its severity and resets the next independent draft', () => {
    const component = page();
    component.begin({ id: 'alert-1', childId: '1', status: 'CLOSED', description: '',
      createdAt: '2026-01-01T12:00:00Z', closedAt: '2026-01-01T12:05:00Z' });
    expect(component.draft.description).toBe('Alerta de cuidado cerrada');
    expect(component.draft.durationMinutes).toBe(5);
    expect(component.draft.durationEstimated).toBeTrue();
    expect(component.draft.severity).toBe('');
    component.begin();
    expect(component.draft.alertId).toBeUndefined();
    expect(component.draft.durationMinutes).toBeNull();
    expect(component.draft.description).toBe('');
  });

  it('saves selected answers once and refreshes counts from the confirmed response', async () => {
    const component = page();
    component.begin();
    Object.assign(component.draft, { description: component.options.description[0], crisis: true,
      severity: CrisisSeverity.Moderate, trigger: 'Cambio de actividad', helped: 'Espacio tranquilo' });
    const response = new Subject<Observation>();
    api.create.and.returnValue(response);
    const saving = component.save();
    await component.save();
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.create.calls.mostRecent().args[0].trigger).toBe('Cambio de actividad');
    expect(component.records()).toEqual([]);
    response.next(episode('saved'));
    response.complete();
    await saving;
    expect(component.records()[0].helped).toBe('Espacio tranquilo');
    expect(component.reviewCount()).toBe(1);
    expect(component.step()).toBe(0);
  });

  it('keeps answers after a failed save and rejects values longer than the API permits', async () => {
    const component = page();
    component.begin();
    component.draft.description = 'Llanto';
    component.draft.trigger = 'x'.repeat(256);
    await component.save();
    expect(api.create).not.toHaveBeenCalled();
    component.draft.trigger = 'No lo sé';
    api.create.and.returnValue(throwError(() => new Error('offline')));
    await component.save();
    expect(component.draft.trigger).toBe('No lo sé');
    expect(component.step()).toBe(1);
    expect(component.saving()).toBeFalse();
    expect(component.records()).toEqual([]);
  });

  it('moves to the next pending episode only after the review is confirmed', async () => {
    const component = page();
    component.user.update(user => user ? { ...user, role: UserRole.PSYCHOLOGIST } : null);
    const first = episode('first');
    component.records.set([first, episode('second')]);
    api.getById.and.returnValue(of(first));
    api.review.and.returnValue(of(new Observation({ ...first, reviewedBy: '7003', reviewedAt: '2026-01-02T12:00:00Z' })));
    await component.review(first);
    expect(component.reviewCount()).toBe(1);
    component.openNextPending();
    expect(component.selected()?.id).toBe('second');
  });
});
