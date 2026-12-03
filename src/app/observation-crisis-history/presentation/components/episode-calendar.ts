import {UiLanguage} from '../../../shared/infrastructure/ui-language';
import {KinemoText} from '../../../shared/infrastructure/ui-language';
import { DatePipe, registerLocaleData } from '@angular/common';
import localeEsPe from '@angular/common/locales/es-PE';
import { Component, computed, input, output, signal, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Observation } from '../../domain/model/observation.entity';
import { CrisisSeverity } from '../../domain/model/crisis-severity.enum';

registerLocaleData(localeEsPe);

@Component({
  selector: 'app-episode-calendar',
  imports: [KinemoText,DatePipe, MatIconModule],
  templateUrl: './episode-calendar.html',
  styleUrl: './episode-calendar.css',
})
export class EpisodeCalendar {
  readonly ui=inject(UiLanguage);
  readonly records = input.required<Observation[]>();
  readonly episodeOpened = output<Observation>();
  readonly today = new Date();
  readonly month = signal(new Date(this.today.getFullYear(), this.today.getMonth(), 1));
  readonly selected = signal(this.dayKey(this.today));
  readonly weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  readonly severity = {
    [CrisisSeverity.Mild]: 'Leve',
    [CrisisSeverity.Moderate]: 'Moderada',
    [CrisisSeverity.Severe]: 'Severa',
  };

  readonly byDay = computed(() => {
    const grouped = new Map<string, Observation[]>();
    for (const record of this.records()) {
      const key = this.dayKey(new Date(record.occurredAt));
      const existing = grouped.get(key);
      if (existing) existing.push(record);
      else grouped.set(key, [record]);
    }
    return grouped;
  });

  readonly days = computed(() => {
    const start = this.month();
    const year = start.getFullYear();
    const month = start.getMonth();
    const leading = (start.getDay() + 6) % 7;
    const length = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: leading + length }, (_, index) => {
      if (index < leading) return null;
      const date = new Date(year, month, index - leading + 1);
      const key = this.dayKey(date);
      return { date, key, count: this.byDay().get(key)?.length ?? 0 };
    });
  });

  readonly reviewProgress = computed(() => {
    let total = 0;
    let reviewed = 0;
    for (const day of this.days()) {
      if (!day?.count) continue;
      total += day.count;
      reviewed += this.byDay().get(day.key)!.filter(record => record.reviewedAt).length;
    }
    return { total, reviewed, percent: total ? Math.round(100 * reviewed / total) : 0 };
  });

  readonly categories = [
    { key: 'observation', label: 'Observación', color: '#4f9d8a' },
    { key: CrisisSeverity.Mild, label: 'Leve', color: '#e2b33c' },
    { key: CrisisSeverity.Moderate, label: 'Moderada', color: '#e07b39' },
    { key: CrisisSeverity.Severe, label: 'Severa', color: '#c8434f' },
  ] as const;

  /** Month records grouped by type, laid out as segments of a 100-unit ring. */
  readonly monthBreakdown = computed(() => {
    const counts = new Map<string, number>();
    let total = 0;
    for (const day of this.days()) {
      if (!day?.count) continue;
      for (const record of this.byDay().get(day.key)!) {
        const key = this.categoryOf(record);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        total++;
      }
    }
    let start = 0;
    return this.categories.map(category => {
      const count = counts.get(category.key) ?? 0;
      const share = total ? (100 * count) / total : 0;
      const gap = share > 0 && share < 100 ? Math.min(1.5, share / 3) : 0;
      const segment = { ...category, count, percent: Math.round(share),
        length: Math.max(share - gap, 0), offset: -start };
      start += share;
      return segment;
    });
  });

  /** Types picked in the legend; their counts are added together in the ring center. */
  readonly pickedTypes = signal<ReadonlySet<string>>(new Set());

  readonly pickedSum = computed(() => {
    const picked = this.pickedTypes();
    const segments = this.monthBreakdown();
    const count = segments.filter(s => picked.has(s.key)).reduce((sum, s) => sum + s.count, 0);
    const total = segments.reduce((sum, s) => sum + s.count, 0);
    return { active: picked.size > 0, count, percent: total ? Math.round((100 * count) / total) : 0 };
  });

  togglePicked(key: string): void {
    const next = new Set(this.pickedTypes());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.pickedTypes.set(next);
  }

  clearPicked(): void {
    this.pickedTypes.set(new Set());
  }

  categoryOf(record: Observation): string {
    return record.crisisSeverity ?? 'observation';
  }

  readonly selectedRecords = computed(() => this.byDay().get(this.selected()) ?? []);
  readonly selectedDate = computed(() => {
    const [year, month, day] = this.selected().split('-').map(Number);
    return new Date(year, month - 1, day);
  });

  changeMonth(offset: number): void {
    const current = this.month();
    const month = new Date(current.getFullYear(), current.getMonth() + offset, 1);
    this.month.set(month);
    this.selected.set(this.dayKey(month));
  }

  goToToday(): void {
    this.month.set(new Date(this.today.getFullYear(), this.today.getMonth(), 1));
    this.selected.set(this.dayKey(this.today));
  }

  dayKey(date: Date): string {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value =>
      String(value).padStart(2, '0')).join('-');
  }
}
