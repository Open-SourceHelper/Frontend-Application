import { fakeAsync, tick } from '@angular/core/testing';
import { BraceletSimulator } from './bracelet-simulator.service';

describe('Bracelet simulator', () => {
  let simulator: BraceletSimulator;
  let received: number;
  beforeEach(() => {
    simulator = new BraceletSimulator();
    received = 0;
    simulator.events.subscribe(() => received++);
  });
  afterEach(() => simulator.ngOnDestroy());

  it('does not send anything until explicitly started', fakeAsync(() => {
    tick(10000);
    expect(received).toBe(0);
  }));
  it('automatically emits exactly one event after five seconds', fakeAsync(() => {
    simulator.start();
    tick(4999);
    expect(received).toBe(0);
    tick(1);
    expect(received).toBe(1);
    tick(10000);
    expect(received).toBe(1);
  }));
  it('reconnects after one second without sending the missed event', fakeAsync(() => {
    simulator.start();
    simulator.simulateFailure();
    expect(simulator.state()).toBe('DISCONNECTED');
    tick(500);
    expect(simulator.needsManualAlert()).toBeTrue();
    tick(499);
    expect(simulator.state()).toBe('DISCONNECTED');
    tick(1);
    expect(simulator.state()).toBe('CONNECTED');
    tick(10000);
    expect(received).toBe(0);
    expect(simulator.needsManualAlert()).toBeTrue();
  }));
  it('cancels pending automatic delivery when stopped', fakeAsync(() => {
    simulator.start();
    tick(1000);
    simulator.stop();
    tick(10000);
    expect(received).toBe(0);
  }));
  it('cancels timers when the page is destroyed', fakeAsync(() => {
    simulator.start();
    simulator.ngOnDestroy();
    tick(10000);
    expect(received).toBe(0);
  }));
});
