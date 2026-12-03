import {KinemoText,LanguageSwitch} from '../../../shared/infrastructure/ui-language';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap, take } from 'rxjs';
import { PublicSpringDemo } from '../../../shared/infrastructure/public-spring-demo';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../infrastructure/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [KinemoText,LanguageSwitch,
    CommonModule,
    FormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly runtime = inject(PublicSpringDemo);
  private readonly destroyRef = inject(DestroyRef);
  readonly preparing = signal(true);

  ngOnInit(): void {
    this.runtime.evaluationBase.pipe(take(1),
      switchMap(base => base ? this.http.get(base + '/health', { timeout: 180000 }) : of(null)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({next: () => this.preparing.set(false), error: () => this.preparing.set(false)});
  }

  readonly notice = this.route.snapshot.queryParamMap.has('expired') ? 'Tu sesión terminó. Inicia sesión nuevamente.'
    : this.route.snapshot.queryParamMap.has('registered') ? 'Cuenta creada. Ya puedes iniciar sesión.' : '';
  email = '';
  password = '';

  hidePassword = signal(true);
  loading = signal(false);
  errorMessage = signal('');

  login(): void {
    if (this.loading()) return;
    const email = this.email.trim();
    if (!email || !this.password) {
      this.errorMessage.set('Completa todos los campos');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
      this.errorMessage.set('Ingresa un correo válido.');
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');

    const destination = this.route.snapshot.queryParamMap.get('returnUrl');
    const returning = !!destination?.startsWith('/') && !destination.startsWith('//');
    this.authService.signIn({ email, password: this.password }, returning).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: user => {
        this.password = '';
        this.loading.set(false);
        this.openWorkspace();
      },
      error: error => {
        this.errorMessage.set(
          error instanceof HttpErrorResponse ? error.status === 401 ? 'Correo o contraseña incorrectos.'
            : 'No pudimos conectar con Kinemo. Intenta nuevamente.' : error.message || 'No se pudo iniciar sesión'
        );
        this.loading.set(false);
      }
    });
  }

  private openWorkspace(): void {
    const destination = this.route.snapshot.queryParamMap.get('returnUrl');
    if (destination?.startsWith('/') && !destination.startsWith('//')) {
      void this.router.navigateByUrl(destination);
    } else {
      const user = this.authService.getCurrentUser();
      void this.router.navigate([user?.role === 'PARENT' ? '/child-profile' : user?.role === 'CAREGIVER' ? '/my-care' : '/observations']);
    }
  }
}
