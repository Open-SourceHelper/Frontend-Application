import { TestBed } from '@angular/core/testing';
import { EpisodeCalendar } from './episode-calendar';
import { Observation } from '../../domain/model/observation.entity';

describe('Monthly calendar review progress', () => {
  it('tracks reviews for the visible month and handles empty months', () => {
    const fixture = TestBed.createComponent(EpisodeCalendar);
    const calendar = fixture.componentInstance;
    const record = (id: string, day: string, reviewed = false) => new Observation({
      id, childId: 'child', caregiverId: 'caregiver', description: 'Episode',
      occurredAt: day + 'T12:00:00', reviewedAt: reviewed ? day : undefined,
    });
    const records = [record('1', '2026-12-01', true), record('2', '2026-12-01'),
      record('3', '2026-12-31'), record('4', '2027-01-01', true)];
    calendar.month.set(new Date(2026, 11, 1));
    fixture.componentRef.setInput('records', records);
    expect(calendar.reviewProgress()).toEqual({ total: 3, reviewed: 1, percent: 33 });
    fixture.componentRef.setInput('records', [records[0], record('2', '2026-12-01', true), ...records.slice(2)]);
    expect(calendar.reviewProgress().percent).toBe(67);
    calendar.changeMonth(1);
    expect(calendar.reviewProgress()).toEqual({ total: 1, reviewed: 1, percent: 100 });
    calendar.changeMonth(1);
    expect(calendar.reviewProgress()).toEqual({ total: 0, reviewed: 0, percent: 0 });
  });
});
