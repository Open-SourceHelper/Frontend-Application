import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { LocalSpringApi } from '../../shared/infrastructure/local-spring-api';

export interface AlertChild { id: string; firstName: string; lastName: string; }
@Injectable({ providedIn: 'root' })
export class AlertContextApi {
  private readonly api = inject(LocalSpringApi);
  children() {
    return this.api.request<{ id: number | string; firstName: string; lastName: string }[]>(
      'GET', '/children/accessible',
    ).pipe(map(rows => rows.map(child => ({ ...child, id: String(child.id) }))));
  }
}
