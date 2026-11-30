import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { UrgentAlertGate } from './crisis-alert/presentation/components/urgent-alert-gate';

@Component({
  imports: [RouterOutlet, UrgentAlertGate],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('frontend-application-OP');
}
