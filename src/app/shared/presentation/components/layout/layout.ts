
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatListModule } from '@angular/material/list';
import { AuthService } from '../../../../identity-access/infrastructure/services/auth.service';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { FooterContent } from '../footer-content/footer-content';
import { LocalSpringApi } from '../../../infrastructure/local-spring-api';
import { UserRole } from '../../../../identity-access/domain/model/user-role.enum';
import {UiLanguage} from '../../../infrastructure/ui-language';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    FooterContent,
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  readonly auth = inject(AuthService);
  private readonly spring = inject(LocalSpringApi);
  private readonly router = inject(Router);
  readonly localSession = computed(() => this.spring.session);
  private readonly ui=inject(UiLanguage);
  readonly language = this.ui.language;
  readonly labels = {
    es: { modules: 'Módulos de Kinemo', menu: 'Menú de módulos', profile: 'Mi perfil', login: 'Iniciar sesión', account: 'Menú de cuenta', logout: 'Cerrar sesión', language: 'Idioma de navegación' },
    en: { modules: 'Kinemo modules', menu: 'Module menu', profile: 'My profile', login: 'Sign in', account: 'Account menu', logout: 'Sign out', language: 'Navigation language' },
  };
  readonly mobileOpen = signal(false);
  readonly narrow = toSignal(inject(BreakpointObserver).observe('(max-width: 760px)').pipe(
    map(result => result.matches),
  ), { initialValue: false });


  readonly options = [
    { link: '/my-care', label: { es: 'Mis vinculaciones', en: 'My connections' }, icon: 'diversity_1' },
    // BC02 - Child Profile & Care Network Management
    { link: '/child-profile', label: { es: 'Perfil infantil', en: 'Child profile' }, icon: 'child_care' },
    { link: '/clinical-profile', label: { es: 'Perfil clínico', en: 'Clinical profile' }, icon: 'health_and_safety' },
    { link: '/care-networks/1', label: { es: 'Red de cuidado', en: 'Care network' }, icon: 'groups' },

    // BC03 - Crisis Alert Management
    { link: '/crisis-alerts', label: { es: 'Alertas SOS', en: 'SOS alerts' }, icon: 'notification_important' },

    // BC04 - Clinical Guidance & Routine Management
    { link: '/clinical-guidance-routine-management', label: { es: 'Orientaciones y rutinas', en: 'Guidance and routines' }, icon: 'health_and_safety' },

    // BC05 - Observation & Crisis History Management
    { link: '/observations', label: { es: 'Historial de episodios', en: 'Episode history' }, icon: 'assignment' },

    { link: '/observations/calendar', label: { es: 'Calendario de episodios', en: 'Episode calendar' }, icon: 'calendar_month' },

    // BC07 - Dashboard & Reporting
    { link: '/children/1/dashboard', label: { es: 'Panel de seguimiento', en: 'Progress dashboard' }, icon: 'dashboard' },

  ];
  readonly visibleOptions = computed(() => {
    const user = this.localSession();
    if (!user) return this.options.filter(option => option.link !== '/observations/calendar');
    return this.options.filter(option => {
      if (option.link === '/my-care' || (option.link === '/crisis-alerts' && user.role === UserRole.PSYCHOLOGIST)) return true;
      if (!user.localSpring?.childId && !['/child-profile', '/observations', '/observations/calendar'].includes(option.link)) return false;
      if (option.link === '/observations/calendar') return user.role === UserRole.PSYCHOLOGIST;
      if (option.link === '/observations' || option.link === '/clinical-guidance-routine-management') return true;
      if (option.link === '/care-networks/1') return user.role === UserRole.PARENT;
      return user.role !== UserRole.PSYCHOLOGIST
        && (option.link === '/child-profile' || option.link === '/clinical-profile' || option.link === '/crisis-alerts');
    }).map(option => option.link === '/crisis-alerts' && user.role === UserRole.PSYCHOLOGIST
      ? { ...option, label: { es: 'Alertas', en: 'Alerts' } }
      : option.link === '/care-networks/1'
      ? { ...option, link: '/care-networks/' + user.localSpring?.childId }
      : option);
  });

  readonly roleLabels = {
    es: { PARENT: 'Familia', CAREGIVER: 'Cuidador', PSYCHOLOGIST: 'Psicología' },
    en: { PARENT: 'Family', CAREGIVER: 'Caregiver', PSYCHOLOGIST: 'Psychology' },
  };

  leaveSession(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  setLanguage(language: 'es' | 'en'): void {
    this.ui.setLanguage(language);
  }
}
