import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { catchError, exhaustMap, of, tap, timer } from 'rxjs';
import { AuthService } from '../../identity-access/infrastructure/services/auth.service';
import { UserRole } from '../../identity-access/domain/model/user-role.enum';
import { LocalSpringApi } from '../../shared/infrastructure/local-spring-api';
import { CrisisAlert } from '../domain/model/crisis-alert.model';

export type ProfessionalAlert = Omit<CrisisAlert, 'notifiedCaregiverIds'>;
@Injectable({ providedIn: 'root' })
export class ProfessionalAlertInbox {
  private readonly auth = inject(AuthService);
  private readonly spring = inject(LocalSpringApi);
  private readonly rows = signal<ProfessionalAlert[]>([]);
  private readonly confirmed = new Set<string>();
  readonly current = computed(() => this.rows()[0] ?? null);
  readonly hasPending = computed(() => this.rows().length > 0);
  readonly connectionError = signal('');

  // Patient selection and profile edits must not reset an unread mandatory alert.
  private readonly professionalAccount = computed(() => {
    const user = this.auth.getCurrentUser();
    return user?.role === UserRole.PSYCHOLOGIST && this.spring.session ? user.id : null;
  });

  constructor() {
    effect(onCleanup => {
      const accountId = this.professionalAccount();
      this.rows.set([]);
      this.confirmed.clear();
      this.connectionError.set('');
      if (!accountId) return;
      const subscription = timer(0, 2000).pipe(
        exhaustMap(() => this.spring.request<ProfessionalAlert[]>('GET', '/crisis-alerts/professional-notifications').pipe(
          catchError(() => {
            this.connectionError.set('No se pudieron comprobar las alertas prioritarias. Se reintentará automáticamente.');
            return of(null);
          }),
        )),
      ).subscribe(rows => {
        if (rows === null) return;
        this.connectionError.set('');
        this.rows.set(rows.filter(row => !this.confirmed.has(row.id)));
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  detail(id: string) {
    return this.spring.request<ProfessionalAlert>('GET', '/crisis-alerts/professional-notifications/' + encodeURIComponent(id));
  }
  confirm(id: string) {
    return this.spring.request<{ alertId: string; reviewedAt: string }>(
      'POST', '/crisis-alerts/professional-notifications/' + encodeURIComponent(id) + '/review',
    ).pipe(tap(() => {
      this.confirmed.add(id);
      this.rows.update(rows => rows.filter(row => row.id !== id));
    }));
  }
}
