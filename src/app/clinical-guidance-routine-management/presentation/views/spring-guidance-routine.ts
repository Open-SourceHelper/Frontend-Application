import {KinemoText} from '../../../shared/infrastructure/ui-language';
import { ACTIVITY_LABELS, ROUTINE_LABELS } from './routine-labels';
import { GuidelineDraft, GuidelineTemplates } from '../components/guideline-templates';
import { PictogramPicker } from '../components/pictogram-picker';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, DestroyRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom, interval, map } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { UserRole } from '../../../identity-access/domain/model/user-role.enum';
import { LocalSpringApi } from '../../../shared/infrastructure/local-spring-api';
import { PublicSpringDemo } from '../../../shared/infrastructure/public-spring-demo';
import { AuthService } from '../../../identity-access/infrastructure/services/auth.service';

interface VisualSupport {
  id: string;
  filename: string;
}

interface Activity {
  id: string;
  title: string;
  position: number;
  durationMinutes: number;
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED';
  transitionMinutes: number;
  alertType: 'VISUAL' | 'SOFT_SOUND';
  timerStartedAt: string | null;
  visuals: VisualSupport[];
}

interface Routine {
  id: string;
  title: string;
  scheduledDate: string;
  activities: Activity[];
}

interface Guideline {
  id: string;
  authorId?: string;
  title: string;
  instructions: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

interface Guide {
  id: string;
  title: string;
  content: string;
  category: string;
}

interface Patient {
  childId: string;
}

@Component({
  selector: 'app-spring-guidance-routine',
  imports: [KinemoText,FormsModule, RouterLink, RouterLinkActive, MatIconModule, GuidelineTemplates, PictogramPicker],
  templateUrl: './spring-guidance-routine.html',
  styleUrls: ['./guidance-routine-overview.css', './spring-guidance-routine.css'],
})
export class SpringGuidanceRoutine implements OnInit, OnDestroy {
  private readonly api = inject(LocalSpringApi);
  private readonly publishedDemo = inject(PublicSpringDemo);
  readonly publicDemo = inject(AuthService).getCurrentUser()?.publicDemo === true;
  readonly demoChild = signal('');
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly professional = this.api.session?.role === UserRole.PSYCHOLOGIST;
  readonly childId = (this.professional ? this.route.snapshot.queryParamMap.get('childId') : null)
    ?? this.api.session?.localSpring?.childId ?? '';
  readonly canManage = this.professional || this.api.session?.role === UserRole.PARENT;
  readonly section = this.route.snapshot.data['section'] as string;
  readonly selectedRoutine = this.route.snapshot.paramMap.get('id');
  readonly base = '/clinical-guidance-routine-management';
  readonly busy = signal(false);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly routines = signal<Routine[]>([]);
  readonly guidelines = signal<Guideline[]>([]);
  readonly guides = signal<Guide[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly patientName = signal('');
  templateApplied = false;
  templateReviewed = false;
  private readonly clock = toSignal(interval(1000).pipe(map(() => Date.now())), { initialValue: Date.now() });
  readonly preview = signal<{ url: string; name: string } | null>(null);

  private audio?: AudioContext;
  private readonly watched = new Set<string>();
  private readonly announced = new Set<string>();
  readonly soundReady = signal(false);
  constructor() {
    effect(() => {
      const now = this.clock();
      for (const routine of this.routines()) for (const activity of routine.activities) {
        if (!activity.timerStartedAt || activity.status !== 'PENDING') continue;
        const key = activity.id + ':' + activity.timerStartedAt;
        const end = Date.parse(activity.timerStartedAt) + activity.transitionMinutes * 60000;
        if (end > now) { this.watched.add(key); continue; }
        if (!this.watched.has(key) || this.announced.has(key)) continue;
        this.announced.add(key);
        this.feedback.set('Terminó la transición de ' + activity.title + '.');
        if (activity.alertType === 'SOFT_SOUND' && this.audio?.state === 'running') {
          const oscillator = this.audio.createOscillator(); const gain = this.audio.createGain();
          oscillator.connect(gain); gain.connect(this.audio.destination); oscillator.frequency.value = 440;
          const at = this.audio.currentTime; gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(0.06, at + 0.05); gain.gain.linearRampToValueAtTime(0, at + 0.7);
          oscillator.start(at); oscillator.stop(at + 0.75);
          oscillator.onended = () => {oscillator.disconnect(); gain.disconnect();};
        } else if (activity.alertType === 'SOFT_SOUND') this.feedback.set('Terminó la transición de ' + activity.title + '. Activa el sonido para recibir avisos sonoros.');
      }
    });
  }
  async enableSound() {
    try { this.audio ??= new AudioContext(); await this.audio.resume(); this.soundReady.set(this.audio.state === 'running'); }
    catch { this.feedback.set('El navegador no pudo activar el sonido. Los avisos visuales siguen disponibles.'); }
  }
  protected readonly routineLabels = ROUTINE_LABELS;
  protected readonly activityLabels = ACTIVITY_LABELS;
  routineTitle = '';
  routineDate = '';
  activityTitle = '';
  duration = 10;
  guidelineTitle = '';
  instructions = '';
  editingGuideline = '';
  editingActivity: Activity | null = null;
  extraActivity = { title: '', duration: 10 };
  duplicateFor = '';
  duplicateDate = '';
  guideQuery = '';

  get displayedRoutines(): Routine[] {
    return this.selectedRoutine ? this.routines().filter(routine => routine.id === this.selectedRoutine) : this.routines();
  }

  get matchingGuides(): Guide[] {
    const term = this.guideQuery.trim().toLocaleLowerCase();
    return this.guides().filter(guide => (guide.title + ' ' + guide.category + ' ' + guide.content).toLocaleLowerCase().includes(term));
  }

  ngOnInit(): void {
    void this.run(() => this.load());
  }

  ngOnDestroy(): void {
    this.closePreview();
    void this.audio?.close();
  }

  createRoutine(): void {
    void this.save('POST', '/routines', {
      childId: this.childId,
      title: this.routineTitle.trim(),
      scheduledDate: this.routineDate,
      activities: [{ title: this.activityTitle.trim(), position: 1, durationMinutes: this.duration }],
    }, 'Rutina creada.', () => { this.routineTitle = ''; this.activityTitle = ''; });
  }

  duplicateRoutine(routine: Routine): void {
    void this.save('POST', '/routines/' + routine.id + '/duplicate', { scheduledDate: this.duplicateDate },
      'Rutina duplicada.', () => { this.duplicateFor = ''; this.duplicateDate = ''; });
  }

  archiveRoutine(routine: Routine): void {
    if (!window.confirm('¿Archivar esta rutina?')) return;
    void this.save('DELETE', '/routines/' + routine.id, null, 'Rutina archivada.');
  }

  addActivity(routine: Routine): void {
    const position = Math.max(0, ...routine.activities.map(activity => activity.position)) + 1;
    void this.save('POST', '/routines/' + routine.id + '/activities', {
      title: this.extraActivity.title.trim(), position, durationMinutes: this.extraActivity.duration,
    }, 'Actividad agregada.', () => { this.extraActivity = { title: '', duration: 10 }; });
  }

  removeActivity(routine: Routine, activity: Activity): void {
    void this.save('DELETE', this.activityPath(routine, activity), null, 'Actividad retirada.');
  }

  configureTimer(routine: Routine, activity: Activity, minutes: string, mode = activity.alertType): void {
    void this.save('PUT', this.activityPath(routine, activity) + '/timer', {
      transitionMinutes: Number(minutes), alertType: mode,
    }, 'Temporizador configurado.');
  }

  startTimer(routine: Routine, activity: Activity): void {
    if (activity.alertType === 'SOFT_SOUND') void this.enableSound();
    void this.save('POST', this.activityPath(routine, activity) + '/timer/start', null, 'Temporizador iniciado.');
  }

  remainingSeconds(activity: Activity): number {
    if (!activity.timerStartedAt) return 0;
    const end = Date.parse(activity.timerStartedAt) + activity.transitionMinutes * 60_000;
    return Math.max(0, Math.ceil((end - Math.max(this.clock(), Date.now())) / 1000));
  }

  uploadVisual(routine: Routine, activity: Activity, input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    input.value = '';
    void this.save('POST', this.activityPath(routine, activity) + '/visual-supports', form,
      'Apoyo visual guardado.');
  }

  removeVisual(routine: Routine, activity: Activity, visual: VisualSupport): void {
    void this.save('DELETE', this.activityPath(routine, activity) + '/visual-supports/' + visual.id, null,
      'Apoyo visual retirado.', () => this.closePreview());
  }

  addCatalogVisual(routine: Routine, activity: Activity, file: File): void {
    if (!this.canManage || this.busy() || activity.visuals.length >= 5) return;
    const form = new FormData(); form.append('file', file);
    void this.save('POST', this.activityPath(routine, activity) + '/visual-supports', form, 'Pictograma guardado como apoyo visual.');
  }

  openVisual(routine: Routine, activity: Activity, visual: VisualSupport): void {
    void this.run(async () => {
      const path = this.activityPath(routine, activity) + '/visual-supports/' + visual.id + '/file';
      const file = await firstValueFrom(this.api.readFile(path).pipe(takeUntilDestroyed(this.destroyRef)));
      this.closePreview();
      this.preview.set({ url: URL.createObjectURL(file), name: visual.filename });
    });
  }

  closePreview(): void {
    const image = this.preview();
    if (!image) return;
    this.preview.set(null);
    URL.revokeObjectURL(image.url);
  }

  private activityPath(routine: Routine, activity: Activity): string {
    return '/routines/' + routine.id + '/activities/' + activity.id;
  }

  editActivity(activity: Activity): void {
    this.editingActivity = { ...activity };
  }

  saveActivity(routine: Routine): void {
    const activity = this.editingActivity;
    if (!activity) return;
    void this.save('PUT', this.activityPath(routine, activity), {
      title: activity.title.trim(), position: activity.position, durationMinutes: activity.durationMinutes,
    }, 'Actividad actualizada.', () => { this.editingActivity = null; });
  }

  finishActivity(routine: Routine, activity: Activity, action: 'complete' | 'skip'): void {
    const path = this.activityPath(routine, activity) + '/' + action;
    void this.save('PATCH', path, null, action === 'complete' ? 'Actividad completada.' : 'Actividad omitida.');
  }

  saveGuideline(): void {
    if (!this.professional || !this.childId || this.busy()) return;
    if (this.templateApplied && !this.templateReviewed) {
      this.error.set('Revisa y adapta el borrador al paciente antes de guardarlo.');
      return;
    }
    const payload = { title: this.guidelineTitle.trim(), instructions: this.instructions.trim() };
    const editing = this.editingGuideline;
    void this.save(editing ? 'PUT' : 'POST', editing ? '/clinical-guidelines/' + editing : '/clinical-guidelines',
      editing ? payload : { ...payload, childId: this.childId }, 'Borrador guardado. Publícalo cuando esté listo para compartirlo.', () => this.cancelEdit());
  }

  startEdit(guideline: Guideline): void {
    if (!this.ownsGuideline(guideline)) return;
    this.editingGuideline = guideline.id;
    this.guidelineTitle = guideline.title;
    this.instructions = guideline.instructions;
    this.templateApplied = false;
    this.templateReviewed = false;
  }

  applyGuidelineTemplate(draft: GuidelineDraft): void {
    if (!this.professional || !this.childId || this.editingGuideline || this.busy()) return;
    this.guidelineTitle = draft.title;
    this.instructions = draft.instructions;
    this.templateApplied = true;
    this.templateReviewed = false;
    this.error.set('');
    this.feedback.set('Plantilla cargada como borrador editable. Todavía no se ha guardado ni publicado.');
  }

  cancelEdit(): void {
    this.editingGuideline = '';
    this.guidelineTitle = '';
    this.instructions = '';
    this.templateApplied = false;
    this.templateReviewed = false;
  }

  changeGuidelineStatus(guideline: Guideline, action: 'publish' | 'archive'): void {
    if (!this.ownsGuideline(guideline)) return;
    void this.save('PATCH', '/clinical-guidelines/' + guideline.id + '/' + action, null,
      action === 'publish' ? 'Pauta publicada.' : 'Pauta archivada.');
  }

  ownsGuideline(guideline: Guideline): boolean {
    const user = this.api.session;
    return this.professional && !!user?.id && guideline.authorId === user.id;
  }

  private async load(): Promise<void> {
    if (this.publicDemo) {
      const snapshot = await firstValueFrom(this.publishedDemo.snapshot);
      if (!snapshot) throw new Error('Public API is not configured.');
      this.demoChild.set(snapshot.child.firstName + ' ' + snapshot.child.lastName);
      this.routines.set(snapshot.routines.map(routine => ({
        ...routine,
        activities: routine.activities.map((activity, index) => ({
          ...activity, position: index + 1, visuals: [], transitionMinutes: 0,
          alertType: 'VISUAL', timerStartedAt: null,
        })),
      })));
      this.guidelines.set(snapshot.guidelines);
      this.guides.set(snapshot.guides);
      return;
    }
    const query = '?childId=' + encodeURIComponent(this.childId);
    const [routines, guidelines, guides, patients, children] = await Promise.all([
      firstValueFrom(this.api.request<Routine[]>('GET', '/routines' + query)),
      firstValueFrom(this.api.request<Guideline[]>('GET', '/clinical-guidelines' + query)),
      firstValueFrom(this.api.request<Guide[]>('GET', '/practical-guides' + query)),
      this.professional ? firstValueFrom(this.api.request<Patient[]>('GET', '/patients')) : [],
      this.professional && this.section === 'guidelines' ? firstValueFrom(this.api.request<{id:number;firstName:string;lastName:string}[]>('GET', '/children/accessible')) : [],
    ]);
    this.routines.set(routines);
    this.guidelines.set(guidelines);
    this.guides.set(guides);
    this.patients.set(patients);
    const child = children.find(item => String(item.id) === this.childId);
    this.patientName.set(child ? child.firstName + ' ' + child.lastName : '');
  }

  private async save(method: string, path: string, body: unknown, message: string, reset?: () => void): Promise<void> {
    if (this.publicDemo) return;
    await this.run(async () => {
      await firstValueFrom(this.api.request(method, path, body));
      reset?.();
      await this.load();
      this.feedback.set(message);
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.feedback.set('');
    try {
      await action();
    } catch (error) {
      if (this.publicDemo) {
        this.error.set('No se pudo consultar la demo de Spring Boot.');
      } else if (error instanceof HttpErrorResponse && error.status === 403) {
        this.closePreview();
        this.routines.set([]);
        this.guidelines.set([]);
        this.guides.set([]);
        this.patients.set([]);
        this.patientName.set('');
        this.error.set('Tu cuenta no tiene acceso a las orientaciones y rutinas de este perfil.');
      } else {
        this.error.set(error instanceof HttpErrorResponse && error.error?.message
          ? error.error.message : 'No se pudo completar la operación. Inténtalo de nuevo.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
