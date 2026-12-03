import {KinemoText} from '../../../shared/infrastructure/ui-language';
import {Component,EventEmitter,Input,Output,signal} from '@angular/core';

export interface GuidelineDraft {title:string;instructions:string;}
interface DraftTemplate extends GuidelineDraft {id:string;summary:string;}
/** Writing structures, not validated treatments or automatic clinical recommendations. */
export const GUIDELINE_TEMPLATES:readonly DraftTemplate[]=[
  {id:'routine',title:'Organización de una rutina',summary:'Objetivo, actividades, apoyos acordados y seguimiento.',instructions:
    'Objetivo: organizar junto con la familia una rutina que responda a las necesidades del niño.\n\nPreparación: revisar las actividades y los apoyos ya acordados con el profesional responsable. Definir quién acompañará y en qué situaciones se utilizará la pauta.\n\nIndicaciones para la familia y el cuidador: consultar la secuencia acordada, registrar las actividades realizadas u omitidas y anotar las dificultades observadas.\n\nSeguimiento: revisar los registros y ajustar esta pauta con la familia.\n\nPersonalización del profesional: concretar el objetivo individual, la secuencia, los apoyos y la fecha de revisión antes de publicar.'},
  {id:'transition',title:'Anticipación de un cambio de actividad',summary:'Situación, comunicación acordada y observación de la respuesta.',instructions:
    'Objetivo: dejar por escrito cómo acompañar un cambio de actividad acordado para este niño.\n\nSituación: identificar qué actividad termina, cuál comienza y quién acompaña el cambio.\n\nPreparación: concretar con la familia la forma de comunicación y los apoyos conocidos que se utilizarán. Si se acuerda un temporizador de Kinemo, definir su duración y tipo de aviso.\n\nSeguimiento: registrar cómo se desarrolló el cambio, qué dificultades se observaron y qué apoyos se utilizaron.\n\nPersonalización del profesional: especificar la situación, los apoyos adecuados y las indicaciones individuales antes de publicar.'},
  {id:'follow-up',title:'Seguimiento de observaciones',summary:'Qué registrar, contexto y revisión profesional.',instructions:
    'Objetivo: recoger observaciones claras para revisar el acompañamiento con la familia.\n\nRegistro: describir lo observado, la fecha, qué ocurrió antes y qué ayudó, cuando esa información se conozca. Separar los hechos observados de las interpretaciones.\n\nCoordinación: acordar quién registrará la información y qué aspectos necesita revisar el profesional.\n\nRevisión: consultar los episodios autorizados, añadir los comentarios pertinentes y acordar los siguientes ajustes con la familia.\n\nPersonalización del profesional: precisar qué se observará y cuándo se revisará. El registro no debe utilizarse para generar un diagnóstico automático.'},
];

@Component({imports: [KinemoText,],selector:'app-guideline-templates',template:`
  <section aria-labelledby="draft-template-title">
    <h3 id="draft-template-title">{{ "Comenzar con una plantilla" | kinemoText }}</h3>
    <p>{{ "Selecciona una estructura y adapta el borrador al paciente. Estas bases de redacción requieren tu revisión profesional." | kinemoText }}</p>
    <div class="templates">
      @for(item of templates;track item.id){
        <button type="button" [disabled]="disabled" (click)="choose(item)"><strong>{{item.title | kinemoText}}</strong><span>{{ (item.summary) | kinemoText }}</span></button>
      }
    </div>
    @if(pending();as item){
      <div class="replace" role="group" [attr.aria-label]='"Confirmar reemplazo del borrador" | kinemoText'>
        <p>Ya hay texto escrito. ¿Quieres reemplazarlo con «{{item.title | kinemoText}}»?</p>
        <button type="button" [disabled]="disabled" (click)="confirm()">{{ "Reemplazar borrador" | kinemoText }}</button>
        <button type="button" (click)="pending.set(null)">{{ "Conservar mi texto" | kinemoText }}</button>
      </div>
    }
  </section>`,styles:[`
    section{padding:1rem;border:1px solid #d9cce9;border-radius:1rem;background:#fff;margin-bottom:1rem}
    h3{margin:0 0 .5rem}.templates{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.75rem}
    button{font:inherit;cursor:pointer;padding:.8rem;border:1px solid #9472b5;border-radius:.65rem;background:#faf7ff;color:#432067;text-align:left;min-height:44px}
    strong,span{display:block}span{margin-top:.4rem;font-size:.9rem;line-height:1.4}.replace{margin-top:1rem;padding:.75rem;background:#fff8e9;border-radius:.5rem}.replace button{margin:.25rem}button:disabled{opacity:.55;cursor:default}
  `]})
export class GuidelineTemplates {
  @Input() disabled=false;@Input() hasDraft=false;
  @Output() draftSelected=new EventEmitter<GuidelineDraft>();
  readonly templates=GUIDELINE_TEMPLATES;readonly pending=signal<DraftTemplate|null>(null);
  choose(item:DraftTemplate){if(this.disabled)return;if(this.hasDraft){this.pending.set(item);return;}this.emit(item);}
  confirm(){const item=this.pending();if(!this.disabled&&item)this.emit(item);}
  private emit(item:DraftTemplate){this.pending.set(null);this.draftSelected.emit({title:item.title,instructions:item.instructions});}
}
