import { Injectable, inject } from '@angular/core';
import { LocalSpringApi } from '../../shared/infrastructure/local-spring-api';
import { BraceletEventType } from '../application/bracelet-simulator.service';

export interface BraceletHistoryEvent {
  id: string; childId: string; actorId: string; type: BraceletEventType; occurredAt: string;
}
export const braceletEventLabels: Record<BraceletEventType, string> = {
  MONITORING_STARTED: 'Simulación de pulsera iniciada',
  SIMULATION_STOPPED: 'Pulsera detenida',
  DISCONNECTED: 'Pulsera desconectada',
  SIGNAL_MISSED: 'Evento no transmitido durante la desconexión',
  RECONNECTED: 'Conexión de la pulsera restablecida',
  ALERT_SENT: 'Alerta automática registrada',
};
@Injectable({ providedIn: 'root' })
export class BraceletHistoryApi {
  private readonly spring = inject(LocalSpringApi);
  list(childId: string) {
    return this.spring.request<BraceletHistoryEvent[]>('GET', '/crisis-alerts/bracelet-history?childId=' + encodeURIComponent(childId));
  }
  record(childId: string, type: BraceletEventType, eventId: string = crypto.randomUUID()) {
    return this.spring.request<BraceletHistoryEvent>('POST', '/crisis-alerts/bracelet-history', { eventId, childId, type });
  }
}
