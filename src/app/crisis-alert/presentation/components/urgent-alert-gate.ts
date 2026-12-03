import {KinemoText} from '../../../shared/infrastructure/ui-language';
import { DatePipe } from '@angular/common';
import { AlertContextApi } from '../../infrastructure/alert-context.api';
import { Component, DestroyRef, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { ProfessionalAlert, ProfessionalAlertInbox } from '../../application/professional-alert-inbox.service';
import { BraceletHistoryApi, BraceletHistoryEvent, braceletEventLabels } from '../../infrastructure/bracelet-history.api';

@Component({
  selector: 'app-urgent-alert-gate',
  imports: [KinemoText,DatePipe],
  templateUrl: './urgent-alert-gate.html',
  styleUrl: './urgent-alert-gate.css',
})
export class UrgentAlertGate {
  readonly inbox = inject(ProfessionalAlertInbox);
  private readonly historyApi = inject(BraceletHistoryApi);
  private readonly context = inject(AlertContextApi);
  readonly childName = signal('Perfil infantil asignado');
  private readonly destroyRef = inject(DestroyRef);
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('urgentDialog');
  readonly detail = signal<ProfessionalAlert | null>(null);
  readonly history = signal<BraceletHistoryEvent[]>([]);
  readonly historyLabels = braceletEventLabels;
  readonly busy = signal(false);
  readonly error = signal('');
  private shownId: string | null = null;

  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      const alert = this.inbox.current();
      if (!element) return;
      if (alert) {
        if (this.shownId !== alert.id) {
          this.shownId = alert.id;
          this.childName.set('Perfil infantil asignado');
          this.context.children().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: children => {
              if (this.inbox.current()?.id !== alert.id) return;
              const child = children.find(row => row.id === alert.childId);
              if (child) this.childName.set([child.firstName, child.lastName].join(' '));
            },
            error: () => { /* The priority alert stays visible even if its display name cannot load. */ },
          });
          this.detail.set(null);
          this.history.set([]);
          this.error.set('');
        }
        if (!element.open) element.showModal();
      } else {
        if (element.open) element.close();
        this.shownId = null;
        this.detail.set(null);
        this.error.set('');
      }
    });
    this.destroyRef.onDestroy(() => this.dialog()?.nativeElement.close());
  }

  review(): void {
    const alert = this.inbox.current();
    if (!alert || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    forkJoin({ detail: this.inbox.detail(alert.id), history: this.historyApi.list(alert.childId) }).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false)),
    ).subscribe({
      next: result => {
        if (this.inbox.current()?.id !== alert.id) return;
        this.detail.set(result.detail);
        this.history.set(result.history);
      },
      error: () => this.error.set('No se pudo cargar la alerta y su historial. Reintenta revisar la alerta.'),
    });
  }

  confirm(): void {
    const detail = this.detail();
    if (!detail || detail.id !== this.inbox.current()?.id || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.inbox.confirm(detail.id).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false)),
    ).subscribe({
      error: () => this.error.set('No se pudo guardar la revisión. La alerta seguirá pendiente; vuelve a intentarlo.'),
    });
  }
}
