import { fakeAsync, tick } from '@angular/core/testing';
import { BraceletSimulator, BraceletEventType } from './bracelet-simulator.service';

describe('Bracelet lifecycle history', () => {
  it('emits disconnection, missed signal and reconnection in order', fakeAsync(() => {
    const simulator = new BraceletSimulator();
    const recorded: BraceletEventType[] = [];
    simulator.lifecycle.subscribe(event => recorded.push(event));
    simulator.simulateFailure();
    tick(1000);
    expect(recorded).toEqual(['DISCONNECTED', 'SIGNAL_MISSED', 'RECONNECTED']);
    simulator.ngOnDestroy();
  }));
  it('records an explicit stop once and cancels the future signal', fakeAsync(() => {
    const simulator = new BraceletSimulator();
    const recorded: BraceletEventType[] = [];
    let sent = false;
    simulator.lifecycle.subscribe(event => recorded.push(event));
    simulator.events.subscribe(() => sent = true);
    simulator.start();
    simulator.stop();
    simulator.stop();
    tick(6000);
    expect(recorded).toEqual(['MONITORING_STARTED', 'SIMULATION_STOPPED']);
    expect(sent).toBeFalse();
    simulator.ngOnDestroy();
  }));
  it('only records delivery when the caller confirms success', fakeAsync(() => {
    const simulator = new BraceletSimulator();
    const recorded: BraceletEventType[] = [];
    simulator.lifecycle.subscribe(event => recorded.push(event));
    simulator.start();
    tick(5000);
    expect(recorded).not.toContain('ALERT_SENT');
    simulator.delivered();
    expect(recorded).toContain('ALERT_SENT');
    simulator.ngOnDestroy();
  }));
});
