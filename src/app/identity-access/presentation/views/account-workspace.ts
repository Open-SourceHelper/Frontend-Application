import {KinemoText} from '../../../shared/infrastructure/ui-language';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { LocalSpringApi } from '../../../shared/infrastructure/local-spring-api';
import { UserRole } from '../../domain/model/user-role.enum';

interface Child { id: number; firstName: string; lastName: string; }
interface Invitation { childId: number; invitationId: number; childName: string; }
interface Professional { id: string; email: string; name: string; }

@Component({
  selector: 'app-account-workspace', imports: [KinemoText,FormsModule, RouterLink],
  templateUrl: './account-workspace.html', styleUrl: './account-workspace.css',
})
export class AccountWorkspace implements OnInit {
  private readonly api = inject(LocalSpringApi);
  readonly family = this.api.session?.role === UserRole.PARENT;
  readonly caregiver = this.api.session?.role === UserRole.CAREGIVER;
  readonly children = signal<Child[]>([]);
  readonly invitations = signal<Invitation[]>([]);
  readonly professionals = signal<Professional[]>([]);
  readonly busy = signal(false); readonly error = signal(''); readonly message = signal('');
  childId = this.api.session?.localSpring?.childId ?? '';
  email = '';
  ngOnInit() { void this.run(() => this.reload()); }
  private async reload() {
    const result = await firstValueFrom(forkJoin({
      children: this.api.request<Child[]>('GET', '/children/accessible'),
      invitations: this.caregiver ? this.api.request<Invitation[]>('GET', '/care-invitations') : of([]),
    }));
    this.children.set(result.children); this.invitations.set(result.invitations);
    if (!result.children.some(c => String(c.id) === this.childId)) this.childId = String(result.children[0]?.id ?? '');
    this.api.selectChild(this.childId);
    await this.loadProfessionals();
  }
  private async loadProfessionals() {
    this.professionals.set(this.family && this.childId ? await firstValueFrom(this.api.request<Professional[]>(
      'GET', '/children/' + encodeURIComponent(this.childId) + '/professionals',
    )) : []);
  }
  selectChild() { this.api.selectChild(this.childId); void this.run(() => this.loadProfessionals()); }
  refresh() { void this.run(() => this.reload()); }
  accept(invitation: Invitation) {
    void this.run(async () => {
      await firstValueFrom(this.api.request('POST', '/children/' + invitation.childId + '/care-network/invitations/' + invitation.invitationId + '/accept'));
      await this.reload(); this.message.set('Invitación aceptada. Ya puedes consultar este perfil.');
    });
  }
  linkProfessional() {
    if (!this.email.trim() || !this.childId) return;
    void this.run(async () => {
      await firstValueFrom(this.api.request('POST', '/children/' + this.childId + '/professionals', { email: this.email.trim() }));
      this.email = ''; await this.loadProfessionals(); this.message.set('Profesional autorizado.');
    });
  }
  unlink(professional: Professional) {
    void this.run(async () => {
      await firstValueFrom(this.api.request('DELETE', '/children/' + this.childId + '/professionals/' + professional.id));
      await this.loadProfessionals(); this.message.set('Autorización retirada.');
    });
  }
  private async run(work: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true); this.error.set(''); this.message.set('');
    try { await work(); } catch (error) {
      const detail = (error as { error?: { detail?: string } }).error?.detail;
      this.error.set(detail || 'No pudimos actualizar las vinculaciones. Intenta nuevamente.');
    } finally { this.busy.set(false); }
  }
}
