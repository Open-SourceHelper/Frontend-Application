import { Injectable, OnDestroy, signal } from '@angular/core';
import { Subject } from 'rxjs';

export type BraceletEventType = 'MONITORING_STARTED' | 'SIMULATION_STOPPED' | 'DISCONNECTED' | 'SIGNAL_MISSED' | 'RECONNECTED' | 'ALERT_SENT';

/** One opt-in test event per run. No sensors, background monitoring or medical detection. */
@Injectable()
export class BraceletSimulator implements OnDestroy {
  readonly state = signal<'STOPPED' | 'MONITORING' | 'DISCONNECTED' | 'CONNECTED'>('STOPPED');
  readonly needsManualAlert = signal(false);
  private readonly activity = new Subject<BraceletEventType>();
  readonly lifecycle = this.activity.asObservable();
  private readonly detected = new Subject<void>();
  readonly events = this.detected.asObservable();
  private timers: ReturnType<typeof setTimeout>[] = [];

  start(): void {
    this.clearTimers();
    this.needsManualAlert.set(false);
    this.state.set('MONITORING');
    this.activity.next('MONITORING_STARTED');
    this.timers.push(setTimeout(() => {
      this.state.set('CONNECTED');
      this.detected.next();
    }, 5000));
  }

  simulateFailure(): void {
    this.clearTimers();
    this.state.set('DISCONNECTED');
    this.activity.next('DISCONNECTED');
    // A test event occurs during the outage and cannot be transmitted.
    this.timers.push(setTimeout(() => { this.needsManualAlert.set(true); this.activity.next('SIGNAL_MISSED'); }, 500));
    this.timers.push(setTimeout(() => { this.state.set('CONNECTED'); this.activity.next('RECONNECTED'); }, 1000));
  }

  stop(): void {
    if (this.state() === 'STOPPED') return;
    this.clearTimers();
    this.state.set('STOPPED');
    this.activity.next('SIMULATION_STOPPED');
  }

  delivered(): void { this.activity.next('ALERT_SENT'); }

  acknowledge(): void {
    this.needsManualAlert.set(false);
  }

  ngOnDestroy(): void {
    this.clearTimers();
    this.detected.complete();
    this.activity.complete();
  }

  private clearTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}
