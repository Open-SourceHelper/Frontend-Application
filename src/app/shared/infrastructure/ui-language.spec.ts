import {TestBed} from '@angular/core/testing';
import {UiLanguage} from './ui-language';
describe('Interface language',()=>{
  beforeEach(()=>localStorage.removeItem('kinemo-navigation-language'));
  afterEach(()=>localStorage.removeItem('kinemo-navigation-language'));
  it('starts in English without a saved preference',()=>{const ui=TestBed.inject(UiLanguage);expect(ui.language()).toBe('en');expect(ui.text('Iniciar sesión')).toBe('Sign in');});
  it('restores an explicit Spanish selection',()=>{localStorage.setItem('kinemo-navigation-language','es');const ui=TestBed.inject(UiLanguage);expect(ui.text('Iniciar sesión')).toBe('Iniciar sesión');});
  it('changes language without changing entered clinical content',()=>{const ui=TestBed.inject(UiLanguage);const note='Juan comentó una situación individual.';expect(ui.text(note)).toBe(note);ui.setLanguage('es');expect(ui.text(note)).toBe(note);expect(localStorage.getItem('kinemo-navigation-language')).toBe('es');});
  it('translates fixed labels and retains identifiers and numbers',()=>{const ui=TestBed.inject(UiLanguage);expect(ui.text('Guardar borrador')).toBe('Save draft');expect(ui.text('  Mis vinculaciones  ')).toBe('My connections');expect(ui.text(21)).toBe('21');});
});
