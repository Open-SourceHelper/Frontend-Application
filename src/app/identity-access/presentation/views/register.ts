import {KinemoText,LanguageSwitch} from '../../../shared/infrastructure/ui-language';
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../infrastructure/services/auth.service';
import { UserRole } from '../../domain/model/user-role.enum';

@Component({
  selector: 'app-register', standalone: true,
  imports: [KinemoText,LanguageSwitch,CommonModule, FormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule, MatIconModule],
  templateUrl: './register.html', styleUrl: './register.css',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  firstName = ''; lastName = ''; phone = ''; email = ''; password = ''; confirmPassword = '';
  role = UserRole.PARENT;
  readonly roles = [{ value: UserRole.PARENT, label: 'Familiar' }, { value: UserRole.CAREGIVER, label: 'Cuidador' }, { value: UserRole.PSYCHOLOGIST, label: 'Profesional de psicología' }];
  readonly hidePassword = signal(true);
  readonly loading = signal(false); readonly errorMessage = signal(''); readonly successMessage = signal('');
  register(): void {
    if (this.loading()) return;
    this.errorMessage.set('');
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || !this.password) {
      this.errorMessage.set('Completa todos los campos obligatorios.'); return;
    }
    if (this.password !== this.confirmPassword) { this.errorMessage.set('Las contraseñas no coinciden.'); return; }
    if (this.password.length < 10 || new TextEncoder().encode(this.password).length > 72) {
      this.errorMessage.set('Utiliza al menos 10 caracteres, sin superar 72 bytes.'); return;
    }
    this.loading.set(true);
    this.auth.signUp({ email: this.email.trim(), password: this.password, role: this.role,
      firstName: this.firstName.trim(), lastName: this.lastName.trim(), phone: this.phone.trim() }).subscribe({
      next: () => {
        this.password = ''; this.confirmPassword = ''; this.loading.set(false);
        void this.router.navigate(['/login'], { queryParams: { registered: 1 } });
      },
      error: error => {
        this.loading.set(false);
        this.errorMessage.set(error instanceof HttpErrorResponse
          ? error.status === 409 ? 'Este correo ya está registrado.' : error.status === 400 ? 'Revisa los datos del formulario.' : 'No pudimos crear la cuenta. Intenta nuevamente.'
          : error.message || 'No pudimos crear la cuenta.');
      },
    });
  }
}
