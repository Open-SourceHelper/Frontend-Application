import {KinemoText} from '../../../shared/infrastructure/ui-language';
import {Component,DestroyRef,EventEmitter,Input,Output,inject,signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';

interface Pictogram { _id:number; sex?:boolean; violence?:boolean; keywords?:{keyword:string}[]; }

/** Only fixed, generic activity terms are sent to the external catalog, never patient data. */
@Component({imports: [KinemoText,],selector:'app-pictogram-picker',template:`
  <details>
    <summary>{{ "Buscar apoyo visual en ARASAAC" | kinemoText }}</summary>
    <p>{{ "Elige una actividad y revisa el pictograma antes de agregarlo. No se envían datos del niño." | kinemoText }}</p>
    <div class="topics">
      @for(topic of topics;track topic.term){<button type="button" [disabled]="disabled||loading()" (click)="search(topic.term)">{{ (topic.label) | kinemoText }}</button>}
    </div>
    @if(loading()){<p role="status">{{ "Consultando el catálogo…" | kinemoText }}</p>}
    @if(error()){<p role="alert">{{ (error()) | kinemoText }}</p>}
    <div class="results">
      @for(item of results();track item._id){
        <button type="button" [disabled]="disabled||loading()" (click)="choose(item)">
          <img [src]="imageUrl(item._id)" [alt]="item.keywords?.[0]?.keyword || 'Pictograma'" loading="lazy" referrerpolicy="no-referrer">
          {{ "Agregar apoyo visual" | kinemoText }}</button>
      }
    </div>
    @if(searched()&&!loading()&&!error()&&!results().length){<p>{{ "No se encontraron pictogramas para esta actividad." | kinemoText }}</p>}
    <small>{{ "Pictogramas: Sergio Palao. Origen:" | kinemoText }}<a href="https://arasaac.org" target="_blank" rel="noopener noreferrer">ARASAAC</a>{{ ".\n      Propietario: Gobierno de Aragón." | kinemoText }}<a href="https://arasaac.org/terms-of-use" target="_blank" rel="noopener noreferrer">CC BY-NC-SA</a>{{ ". Uso académico no comercial." | kinemoText }}</small>
  </details>`,styles:[`
    details{margin:.8rem 0;padding:.8rem;border:1px solid #d9cce9;border-radius:.65rem;background:#fff}
    summary{cursor:pointer;font-weight:600;min-height:44px;display:list-item;align-content:center}
    .topics,.results{display:flex;gap:.6rem;flex-wrap:wrap;margin:.6rem 0}
    button{font:inherit;min-height:44px;padding:.6rem;border:1px solid #80669b;border-radius:.5rem;background:#faf7ff;color:#432067;cursor:pointer}
    .results button{width:145px}.results img{display:block;width:100%;height:95px;object-fit:contain;background:#fff;margin-bottom:.4rem}
    button:disabled{opacity:.55;cursor:default}small{display:block;line-height:1.5}a{color:#512681}
  `]})
export class PictogramPicker {
  @Input() disabled=false;
  @Output() selected=new EventEmitter<File>();
  private readonly http=inject(HttpClient);
  private readonly destroy=inject(DestroyRef);
  readonly topics=[{term:'backpack',label:'Mochila'},{term:'wash hands',label:'Lavarse las manos'},{term:'eat',label:'Comer'},{term:'sleep',label:'Dormir'}];
  readonly loading=signal(false);readonly searched=signal(false);readonly error=signal('');readonly results=signal<Pictogram[]>([]);
  imageUrl(id:number){return 'https://static.arasaac.org/pictograms/'+id+'/'+id+'_300.png';}
  search(term:string){
    if(this.disabled||this.loading()||!this.topics.some(topic=>topic.term===term))return;
    this.loading.set(true);this.searched.set(true);this.error.set('');this.results.set([]);
    this.http.get<Pictogram[]>('https://api.arasaac.org/api/pictograms/en/search/'+encodeURIComponent(term),{timeout:10000})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({next:items=>{this.results.set(items.filter(item=>Number.isSafeInteger(item._id)&&item._id>0&&!item.sex&&!item.violence).slice(0,4));this.loading.set(false);},error:()=>{this.loading.set(false);this.error.set('El catálogo no está disponible. Puedes seguir subiendo una imagen propia.');}});
  }
  choose(item:Pictogram){
    if(this.disabled||this.loading()||!this.results().some(row=>row._id===item._id))return;
    this.loading.set(true);this.error.set('');
    this.http.get(this.imageUrl(item._id),{responseType:'blob',timeout:10000}).pipe(takeUntilDestroyed(this.destroy)).subscribe({next:blob=>{
      this.loading.set(false);
      if(blob.type!=='image/png'||blob.size>2*1024*1024){this.error.set('No se pudo utilizar esta imagen. Selecciona otra.');return;}
      this.selected.emit(new File([blob],'ARASAAC-'+item._id+'-CC-BY-NC-SA.png',{type:'image/png'}));
    },error:()=>{this.loading.set(false);this.error.set('No se pudo descargar el pictograma. Intenta nuevamente.');}});
  }
}
