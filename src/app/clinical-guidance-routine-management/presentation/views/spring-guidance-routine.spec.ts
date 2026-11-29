import {TestBed} from '@angular/core/testing';
import {signal} from '@angular/core';
import {convertToParamMap, provideRouter, ActivatedRoute} from '@angular/router';
import {of} from 'rxjs';
import {SpringGuidanceRoutine} from './spring-guidance-routine';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {PublicSpringDemo} from '../../../shared/infrastructure/public-spring-demo';
import {AuthService} from '../../../identity-access/infrastructure/services/auth.service';
describe('Routine transition notifications',()=>{
  beforeEach(()=>TestBed.configureTestingModule({providers:[provideRouter([]),
    {provide:LocalSpringApi,useValue:{session:{role:'PARENT',localSpring:{childId:'21'}},request:()=>of([])}},
    {provide:PublicSpringDemo,useValue:{}},{provide:AuthService,useValue:{getCurrentUser:()=>({})}},
    {provide:ActivatedRoute,useValue:{snapshot:{queryParamMap:convertToParamMap({}),paramMap:convertToParamMap({}),data:{section:'routines'}}}}
  ]}));
  it('shows one visual completion for a timer observed while this page is open',()=>{
    const fixture=TestBed.createComponent(SpringGuidanceRoutine);const component=fixture.componentInstance;
    const now=Date.now();const clock=signal(now);Object.assign(component,{clock});
    component.routines.set([{id:'r',title:'Rutina',scheduledDate:'2026-11-28',activities:[{id:'a',title:'Preparar mochila',position:1,durationMinutes:10,status:'PENDING',transitionMinutes:1,alertType:'VISUAL',timerStartedAt:new Date(Date.now()-59000).toISOString(),visuals:[]}]}]);
    TestBed.flushEffects();clock.set(now+2100);TestBed.flushEffects();expect(component.feedback()).toContain('Terminó la transición');
    component.feedback.set('Otro mensaje');clock.set(now+4100);TestBed.flushEffects();expect(component.feedback()).toBe('Otro mensaje');
    fixture.destroy();
  });
  it('continues to provide visual alerts when sound cannot be enabled',async()=>{
    const fixture=TestBed.createComponent(SpringGuidanceRoutine);const component=fixture.componentInstance;
    spyOn(window,'AudioContext').and.throwError('Audio unavailable');await component.enableSound();
    expect(component.soundReady()).toBeFalse();expect(component.feedback()).toContain('visuales siguen disponibles');fixture.destroy();
  });
});
