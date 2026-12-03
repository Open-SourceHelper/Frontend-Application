import {KinemoText} from '../../../shared/infrastructure/ui-language';
import {Component,inject,Input,OnChanges,OnDestroy,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {firstValueFrom} from 'rxjs';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {episodePath} from '../../infrastructure/resources/spring-episode';
interface Evidence {id:string;authorId:string;createdAt:string;filename:string;}
@Component({selector:'app-episode-evidence',imports: [KinemoText,DatePipe],template:`
  <section [attr.aria-label]='"Evidencia visual del episodio" | kinemoText'><h3>{{ "Evidencia visual" | kinemoText }}</h3>
    <p>{{ "Hasta cinco imágenes PNG o JPEG, de 2 MB y 12 megapíxeles como máximo. Adjunta solo contenido autorizado." | kinemoText }}</p>
    @if(canUpload){<label>{{ "Adjuntar imagen" | kinemoText }}<input type="file" accept="image/png,image/jpeg" #image (change)="upload(image)" [disabled]="busy()"></label>}
    @if(error()){<p role="alert">{{ (error()) | kinemoText }}</p><button type="button" (click)="load()" [disabled]="busy()">{{ "Reintentar consulta" | kinemoText }}</button>}
    @if(message()){<p role="status">{{ (message()) | kinemoText }}</p>}
    @for(item of rows();track item.id){<div class="evidence-row"><span>Imagen · {{ (item.createdAt|date:'dd/MM/yyyy HH:mm') | kinemoText }}</span><button type="button" (click)="open(item)" [disabled]="busy()">{{ "Ver imagen" | kinemoText }}</button>
      @if(canRemove(item)){<button type="button" (click)="remove(item)" [disabled]="busy()">{{ "Retirar" | kinemoText }}</button>}
    </div>}@empty{@if(!busy()&&!error()){<p>{{ "Sin evidencia visual adjunta." | kinemoText }}</p>}}
    @if(preview()){<figure><img [src]="preview()" [attr.alt]='"Evidencia autorizada del episodio" | kinemoText'><button type="button" (click)="close()">{{ "Cerrar imagen" | kinemoText }}</button></figure>}
  </section>`,styles:[`section{margin:16px 0;padding:16px;border:1px solid #daceed;border-radius:12px}.evidence-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 0}button,input{font:inherit;padding:8px}img{display:block;max-width:100%;max-height:440px;object-fit:contain}p[role=alert]{color:#a32323}`]})
export class EpisodeEvidence implements OnChanges,OnDestroy {
  private readonly api=inject(LocalSpringApi);
  @Input({required:true}) childId='';@Input({required:true}) episodeId='';@Input() canUpload=false;
  readonly rows=signal<Evidence[]>([]);readonly busy=signal(false);readonly error=signal('');readonly message=signal('');readonly preview=signal('');
  private generation=0;
  private path(){return episodePath(this.childId,this.episodeId)+'/evidence';}
  ngOnChanges(){this.generation++;this.close();this.rows.set([]);this.error.set('');this.message.set('');void this.load();}
  ngOnDestroy(){this.generation++;this.close();}
  canRemove(item:Evidence){const user=this.api.session;return user?.role==='PARENT'||(user?.role==='CAREGIVER'&&item.authorId===user.id);}
  async load(){const generation=this.generation;this.busy.set(true);try{const rows=await firstValueFrom(this.api.request<Evidence[]>('GET',this.path()));if(generation===this.generation){this.rows.set(rows);this.error.set('');}}catch{if(generation===this.generation)this.error.set('No se pudo consultar la evidencia.');}finally{if(generation===this.generation)this.busy.set(false);}}
  async upload(input:HTMLInputElement){
    const file=input.files?.[0];if(!file)return;input.value='';if(file.size>2097152){this.error.set('La imagen supera 2 MB.');return;}
    if(this.busy())return;const generation=this.generation;this.busy.set(true);this.error.set('');const form=new FormData();form.append('file',file);
    try{await firstValueFrom(this.api.request('POST',this.path(),form));if(generation===this.generation){this.message.set('Imagen guardada.');await this.load();}}
    catch{if(generation===this.generation)this.error.set('No se pudo guardar. Comprueba que sea PNG o JPEG válido y que no haya más de cinco imágenes.');}
    finally{if(generation===this.generation)this.busy.set(false);}
  }
  async open(item:Evidence){const generation=this.generation;try{const blob=await firstValueFrom(this.api.readFile(this.path()+'/'+item.id+'/file'));if(generation===this.generation){this.close();this.preview.set(URL.createObjectURL(blob));}}catch{if(generation===this.generation)this.error.set('No se pudo abrir la imagen.');}}
  async remove(item:Evidence){if(this.busy()||!confirm('¿Retirar esta imagen del episodio?'))return;const generation=this.generation;this.busy.set(true);try{await firstValueFrom(this.api.request('DELETE',this.path()+'/'+item.id));if(generation===this.generation){this.close();await this.load();this.message.set('Imagen retirada.');}}catch{if(generation===this.generation)this.error.set('No se pudo retirar la imagen.');}finally{if(generation===this.generation)this.busy.set(false);}}
  close(){if(this.preview())URL.revokeObjectURL(this.preview());this.preview.set('');}
}
