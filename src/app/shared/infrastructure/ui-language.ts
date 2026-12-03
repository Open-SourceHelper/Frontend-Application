import {DOCUMENT} from '@angular/common';
import {Component,Injectable,Pipe,PipeTransform,effect,inject,signal} from '@angular/core';
import {english} from './ui-text-en';

@Injectable({providedIn:'root'})
export class UiLanguage {
  readonly language=signal<'es'|'en'>(this.savedLanguage());
  private readonly document=inject(DOCUMENT);
  constructor(){effect(()=>{this.document.documentElement.lang=this.language()==='en'?'en-US':'es-419';});}
  private savedLanguage():'es'|'en'{try{return localStorage.getItem('kinemo-navigation-language')==='es'?'es':'en';}catch{return 'en';}}
  setLanguage(language:'es'|'en'){this.language.set(language);try{localStorage.setItem('kinemo-navigation-language',language);}catch{/* The selection still works in memory. */}}
  text(value:unknown):string {
    if(value===null||value===undefined)return '';
    const text=String(value);if(this.language()==='es')return text;
    return english[text.trim().replace(/\s+/g,' ')]??text;
  }
}
@Pipe({name:'kinemoText',standalone:true,pure:false})
export class KinemoText implements PipeTransform {private readonly language=inject(UiLanguage);transform(value:unknown){return this.language.text(value);}}
@Component({selector:'app-language-switch',template:`<div role="group" aria-label="Language / Idioma"><button type="button" lang="en" [attr.aria-pressed]="ui.language()==='en'" (click)="ui.setLanguage('en')">EN</button><button type="button" lang="es" [attr.aria-pressed]="ui.language()==='es'" (click)="ui.setLanguage('es')">ES</button></div>`,styles:[`div{display:flex;justify-content:flex-end;gap:.35rem;margin-bottom:.75rem}button{font:inherit;min-width:44px;min-height:44px;border:1px solid #9472b5;border-radius:.5rem;color:#432067;background:#fff;cursor:pointer}button[aria-pressed=true]{background:#ece2f8;font-weight:700}`]})
export class LanguageSwitch {readonly ui=inject(UiLanguage);}
