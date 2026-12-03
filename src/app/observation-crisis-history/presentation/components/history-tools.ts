import {KinemoText} from '../../../shared/infrastructure/ui-language';
import {Component, EventEmitter, inject, Input, OnChanges, OnDestroy, Output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {firstValueFrom} from 'rxjs';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {Observation} from '../../domain/model/observation.entity';
import {episodePath, SpringEpisode, toObservation} from '../../infrastructure/resources/spring-episode';

@Component({selector:'app-history-tools',imports: [KinemoText,FormsModule],template:`
  <section [attr.aria-label]='"Búsqueda y exportación de episodios" | kinemoText'>
    <h3>{{ "Buscar en el historial" | kinemoText }}</h3>
    <form (ngSubmit)="search()">
      <label>{{ "Desde" | kinemoText }}<input type="date" name="from" [(ngModel)]="from"></label>
      <label>{{ "Hasta" | kinemoText }}<input type="date" name="to" [(ngModel)]="to"></label>
      <label>{{ "Tipo" | kinemoText }}<select name="type" [(ngModel)]="type" (change)="severity=''">
        <option value="all">{{ "Todos" | kinemoText }}</option><option value="observation">{{ "Observación" | kinemoText }}</option><option value="crisis">{{ "Crisis" | kinemoText }}</option>
      </select></label>
      <label>{{ "Intensidad" | kinemoText }}<select name="severity" [(ngModel)]="severity" [disabled]="type==='observation'">
        <option value="">{{ "Todas" | kinemoText }}</option><option value="mild">{{ "Leve" | kinemoText }}</option><option value="moderate">{{ "Moderada" | kinemoText }}</option><option value="severe">{{ "Severa" | kinemoText }}</option>
      </select></label>
      <label>{{ "Revisión" | kinemoText }}<select name="reviewed" [(ngModel)]="reviewed"><option value="">{{ "Todas" | kinemoText }}</option><option value="false">{{ "Pendiente" | kinemoText }}</option><option value="true">{{ "Revisado" | kinemoText }}</option></select></label>
      <button [disabled]="busy()">{{ (busy()?'Consultando…':'Aplicar filtros') | kinemoText }}</button>
      <button type="button" (click)="clear()" [disabled]="busy()">{{ "Limpiar filtros" | kinemoText }}</button>
      @if(professional){<button type="button" (click)="exportPdf()" [disabled]="busy()">{{ "Descargar PDF con estos filtros" | kinemoText }}</button>}
    </form>
    @if(error()){<p role="alert">{{ (error()) | kinemoText }}</p>}
    @if(message()){<p role="status">{{ (message()) | kinemoText }}</p>}
  </section>`,styles:[`section{border:1px solid #daceed;border-radius:16px;padding:18px;margin:16px 0;background:#fff}form{display:flex;flex-wrap:wrap;gap:12px;align-items:end}label{display:grid;gap:6px}input,select,button{font:inherit;padding:10px;border:1px solid #9273b1;border-radius:8px}button{background:#5b2c88;color:white;cursor:pointer}button:disabled{opacity:.6}p[role=alert]{color:#a32323}`]})
export class HistoryTools implements OnChanges, OnDestroy {
  private readonly api=inject(LocalSpringApi);
  @Input({required:true}) childId=''; @Input() professional=false;
  @Input() refreshKey: readonly Observation[]=[];
  @Output() results=new EventEmitter<Observation[]|null>();
  from='';to='';type='all';severity='';reviewed='';
  readonly busy=signal(false);readonly error=signal('');readonly message=signal('');
  private generation=0;
  ngOnChanges(){this.clear();}
  ngOnDestroy(){this.generation++;}
  clear(){this.generation++;this.busy.set(false);this.from='';this.to='';this.type='all';this.severity='';this.reviewed='';this.error.set('');this.message.set('');this.results.emit(null);}
  private query(){
    if(this.from&&this.to&&this.from>this.to)throw new Error('La fecha inicial debe ser anterior o igual a la final.');
    const q=new URLSearchParams({type:this.type});
    if(this.from)q.set('from',new Date(this.from+'T00:00:00').toISOString());
    if(this.to)q.set('to',new Date(this.to+'T23:59:59.999').toISOString());
    if(this.severity&&this.type!=='observation')q.set('severity',this.severity);
    if(this.reviewed)q.set('reviewed',this.reviewed);
    return q.toString();
  }
  async search(){
    if(this.busy())return;const generation=this.generation;const child=this.childId;
    this.busy.set(true);this.error.set('');this.message.set('');
    try{
      const query=this.query();const all:Observation[]=[];
      for(let page=0;;page++){
        const rows=await firstValueFrom(this.api.request<SpringEpisode[]>('GET',episodePath(child)+'?'+query+'&size=100&page='+page));
        if(generation!==this.generation)return;
        all.push(...rows.map(toObservation));if(rows.length<100)break;
        if(all.length>=10000)throw new Error('Reduce el periodo de búsqueda: hay demasiados registros para mostrarlos juntos.');
      }
      this.results.emit(all);this.message.set(all.length===1?'1 registro coincide con la búsqueda.':all.length+' registros coinciden con la búsqueda.');
    }catch(e){if(generation===this.generation)this.error.set(e instanceof Error?e.message:'No se pudo consultar el historial. Reintenta.');}
    finally{if(generation===this.generation)this.busy.set(false);}
  }
  async exportPdf(){
    if(this.busy())return;const generation=this.generation;this.busy.set(true);this.error.set('');
    try{
      const blob=await firstValueFrom(this.api.readFile(episodePath(this.childId)+'/export?'+this.query()));
      if(generation!==this.generation)return;
      const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='historial-kinemo.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      this.message.set('PDF descargado con los filtros seleccionados.');
    }catch(e){if(generation===this.generation)this.error.set(e instanceof Error?e.message:'No se pudo generar el PDF. Si hay más de 1000 registros, reduce el periodo.');}
    finally{if(generation===this.generation)this.busy.set(false);}
  }
}
