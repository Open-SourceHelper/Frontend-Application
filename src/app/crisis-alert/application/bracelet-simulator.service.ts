import { Injectable, OnDestroy, signal } from '@angular/core';
import { Subject } from 'rxjs';

/** One opt-in test event per run. No sensors, background monitoring or medical detection. */
@Injectable()
export class BraceletSimulator implements OnDestroy {
  readonly state = signal<'STOPPED' | 'MONITORING' | 'DISCONNECTED' | 'CONNECTED'>('STOPPED');
  readonly needsManualAlert = signal(false);
  private readonly detected = new Subject<void>();
  readonly events = this.detected.asObservable();
  private timers: ReturnType<typeof setTimeout>[] = [];

  start(): void {
    this.clearTimers();
    this.needsManualAlert.set(false);
    this.state.set('MONITORING');
    this.timers.push(setTimeout(() => {
      this.state.set('CONNECTED');
      this.detected.next();
    }, 5000));
  }

  simulateFailure(): void {
    this.clearTimers();
    this.state.set('DISCONNECTED');
    // A test event occurs during the outage and cannot be transmitted.
    this.timers.push(setTimeout(() => this.needsManualAlert.set(true), 500));
    this.timers.push(setTimeout(() => this.state.set('CONNECTED'), 1000));
  }

  stop(): void {
    this.clearTimers();
    this.state.set('STOPPED');
  }

  acknowledge(): void {
    this.needsManualAlert.set(false);
  }

  ngOnDestroy(): void {
    this.clearTimers();
    this.detected.complete();
  }

  private clearTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}
