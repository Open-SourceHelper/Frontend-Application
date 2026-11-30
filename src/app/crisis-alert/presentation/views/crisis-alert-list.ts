import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { catchError, concatMap, EMPTY, finalize, from, map, Observable, tap } from 'rxjs';
import { LocalSpringApi } from '../../../shared/infrastructure/local-spring-api';
import { UserRole } from '../../../identity-access/domain/model/user-role.enum';

import { CrisisAlertService } from '../../application/crisis-alert.service';
import { BraceletSimulator, BraceletEventType } from '../../application/bracelet-simulator.service';
import { BraceletHistoryApi, BraceletHistoryEvent, braceletEventLabels } from '../../infrastructure/bracelet-history.api';
import { CrisisAlert, CrisisAlertNotification } from '../../domain/model/crisis-alert.model';
import { CrisisAlertRepository } from '../../domain/repositories/crisis-alert.repository';
import { CaregiverAuthorizationPort } from '../../domain/ports/caregiver-authorization.port';
import { CrisisAlertJsonServerRepository } from '../../infrastructure/crisis-alert-json-server.repository';
import { CaregiverAuthorizationJsonServerAdapter } from '../../infrastructure/caregiver-authorization-json-server.adapter';

@Component({
  selector: 'app-crisis-alert-list',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatIconModule],
  providers: [
    CrisisAlertService,
    BraceletSimulator,
    { provide: CrisisAlertRepository, useClass: CrisisAlertJsonServerRepository },
    { provide: CaregiverAuthorizationPort, useClass: CaregiverAuthorizationJsonServerAdapter }
  ],
  templateUrl: './crisis-alert-list.html',
  styleUrl: './crisis-alert-list.css'
})
export class CrisisAlertList implements OnInit {
  private readonly service = inject(CrisisAlertService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly bracelet = inject(BraceletSimulator);
  private readonly braceletHistoryApi = inject(BraceletHistoryApi);
  readonly braceletHistory = signal<BraceletHistoryEvent[]>([]);
  readonly historyError = signal('');
  readonly historyLoading = signal(false);
  readonly failedHistory = signal<{ eventId: string; childId: string; type: BraceletEventType }[]>([]);
  readonly historyLabels = braceletEventLabels;
  private historyReadVersion = 0;
  readonly springSession = inject(LocalSpringApi).session;
  readonly canManageAlerts = this.springSession?.role !== UserRole.PSYCHOLOGIST;

  readonly alerts = signal<CrisisAlert[]>([]);
  readonly notifications = signal<CrisisAlertNotification[]>([]);
  readonly busy = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly braceletMessage = signal('');
  readonly braceletStates = {
    STOPPED: 'Simulación detenida', MONITORING: 'Esperando evento de prueba (5 s)',
    DISCONNECTED: 'Sin conexión durante 1 segundo', CONNECTED: 'Conectada',
  };

  childId = 'child-001';
  caregiverId = 'caregiver-alert-001';
  description = '';

  ngOnInit(): void {
    this.childId = this.springSession?.localSpring?.childId
      ?? (this.route.snapshot.queryParamMap.get('childId') || this.childId);
    this.caregiverId = this.springSession?.id ?? this.caregiverId;
    if (!this.canManageAlerts) return;
    if (this.springSession) {
      this.bracelet.lifecycle.pipe(
        map(type => ({ type, childId: this.childId, eventId: crypto.randomUUID() })),
        concatMap(event => this.saveHistoryEvent(event)),
        takeUntilDestroyed(this.destroyRef),
      ).subscribe();
    }
    this.bracelet.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.sendAlert(true));
    this.refresh();
  }

  refresh(): void {
    if (!this.canManageAlerts) return;
    this.error.set('');
    this.loadBraceletHistory();
    this.loading.set(true);
    this.service.list(this.childId).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false))).subscribe({
      next: items => this.alerts.set(items),
      error: () => this.error.set('No se pudieron cargar las alertas. Inténtalo de nuevo.')
    });
    this.service.inbox(this.caregiverId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: items => this.notifications.set(items),
      error: () => this.error.set('No se pudieron cargar los avisos internos. Pulsa Actualizar para reintentar.')
    });
  }

  activate(): void {
    this.sendAlert(false);
  }

  startBracelet(): void {
    if (!this.canSimulate()) return;
    this.braceletMessage.set('La pulsera enviará un único evento de prueba en 5 segundos.');
    this.bracelet.start();
  }

  failBracelet(): void {
    if (!this.canSimulate()) return;
    this.braceletMessage.set('Se simula un evento durante una desconexión de 1 segundo. Usa SOS manual para registrarlo.');
    this.bracelet.simulateFailure();
  }

  canSimulate(): boolean {
    return this.canManageAlerts && !this.busy() && !this.loading()
      && !!this.childId.trim() && !!this.caregiverId.trim()
      && !this.bracelet.needsManualAlert()
      && this.bracelet.state() !== 'MONITORING' && this.bracelet.state() !== 'DISCONNECTED'
      && !this.alerts().some(alert => alert.status !== 'CLOSED');
  }

  private sendAlert(automatic: boolean): void {
    if (this.busy() || !this.canManageAlerts) return;
    // A manual intervention cancels the scheduled automatic event, including reconnection.
    if (!automatic) this.bracelet.stop();
    this.busy.set(true);
    this.error.set('');
    this.success.set('');

    const command = {
      childId: this.childId,
      caregiverId: this.caregiverId,
      description: this.description
    };
    const request = automatic ? this.service.activateFromBracelet(command) : this.service.activate(command);
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: result => {
        if (!automatic) this.description = '';
        if (automatic) this.bracelet.delivered();
        this.bracelet.acknowledge();
        this.braceletMessage.set(automatic ? 'Evento de la pulsera registrado automáticamente.' : '');
        const warning = result.failedCount > 0
          ? ` ${result.failedCount} avisos internos no pudieron registrarse.`
          : '';
        this.success.set(
          `Alerta registrada correctamente. Avisos internos creados: ${result.queuedCount}.${warning}`
        );
        this.refresh();
      },
      error: err => {
        if (automatic) {
          this.bracelet.needsManualAlert.set(true);
          this.braceletMessage.set('No se pudo confirmar el envío automático. Revisa las alertas antes de usar SOS manual.');
        }
        this.error.set(err?.error?.message || err?.message || 'No fue posible registrar la alerta.');
      }
    });
  }


  loadBraceletHistory(): void {
    if (!this.springSession) return;
    const version = ++this.historyReadVersion;
    this.historyLoading.set(true);
    this.braceletHistoryApi.list(this.childId).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { if (version === this.historyReadVersion) this.historyLoading.set(false); }),
    ).subscribe({
      next: rows => { if (version === this.historyReadVersion) {
        this.braceletHistory.set(rows);
        if (!this.failedHistory().length) this.historyError.set('');
      }},
      error: () => this.historyError.set('No se pudo consultar el historial de la pulsera. Pulsa Actualizar.'),
    });
  }

  private saveHistoryEvent(event: { eventId: string; childId: string; type: BraceletEventType }) {
    return this.braceletHistoryApi.record(event.childId, event.type, event.eventId).pipe(
      tap(() => {
        this.failedHistory.update(rows => rows.filter(row => row.eventId !== event.eventId));
        this.loadBraceletHistory();
      }),
      catchError(() => {
        this.failedHistory.update(rows => rows.some(row => row.eventId === event.eventId) ? rows : [...rows, event]);
        this.historyError.set('No se pudo confirmar el registro de algunos eventos de la pulsera. Reintenta guardarlos.');
        return EMPTY;
      }),
    );
  }

  retryHistory(): void {
    from([...this.failedHistory()]).pipe(
      concatMap(event => this.saveHistoryEvent(event)), takeUntilDestroyed(this.destroyRef),
    ).subscribe();
  }

  attend(alert: CrisisAlert): void {
    this.changeStatus(this.service.attend(alert, this.caregiverId));
  }

  close(alert: CrisisAlert): void {
    this.changeStatus(this.service.close(alert, this.caregiverId));
  }

  private changeStatus(request: Observable<CrisisAlert>): void {
    if (this.busy() || !this.canManageAlerts) return;
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.bracelet.acknowledge();
        this.braceletMessage.set('');
        this.success.set('Estado actualizado.');
        this.refresh();
      },
      error: err => this.error.set(err?.error?.message || err?.message || 'No fue posible actualizar la alerta.')
    });
  }
}
