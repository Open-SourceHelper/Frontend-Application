import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {of,Subject,throwError} from 'rxjs';
import {SpringGuidanceRoutine} from './spring-guidance-routine';
import {GUIDELINE_TEMPLATES} from '../components/guideline-templates';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {PublicSpringDemo} from '../../../shared/infrastructure/public-spring-demo';
import {AuthService} from '../../../identity-access/infrastructure/services/auth.service';
describe('Professional template to draft workflow',()=>{
  async function page(role='PSYCHOLOGIST'){
    const api={session:{id:'professional',role,localSpring:{childId:'21'}},request:jasmine.createSpy().and.callFake((method:string,path:string)=>of(path==='/children/accessible'?[{id:21,firstName:'Paciente',lastName:'Local'}]:[]))};
    TestBed.configureTestingModule({providers:[provideRouter([{path:'guidelines',component:SpringGuidanceRoutine,data:{section:'guidelines'}}]),{provide:LocalSpringApi,useValue:api},{provide:PublicSpringDemo,useValue:{}},{provide:AuthService,useValue:{getCurrentUser:()=>({})}}]});
    const h=await RouterTestingHarness.create();const c=await h.navigateByUrl('/guidelines',SpringGuidanceRoutine);
    await new Promise(resolve=>setTimeout(resolve,0));h.detectChanges();expect(c.busy()).toBeFalse();api.request.calls.reset();return {h,c,api};
  }
  it('identifies the patient and only saves an adapted draft after professional review',async()=>{
    const {h,c,api}=await page();expect(c.patientName()).toBe('Paciente Local');
    c.applyGuidelineTemplate(GUIDELINE_TEMPLATES[0]);expect(api.request).not.toHaveBeenCalled();expect(c.templateReviewed).toBeFalse();
    c.saveGuideline();expect(api.request).not.toHaveBeenCalled();
    c.instructions+='\nObjetivo individual acordado para la prueba.';c.templateReviewed=true;
    const response=new Subject<unknown>();api.request.and.returnValue(response);c.saveGuideline();
    expect(api.request).toHaveBeenCalledOnceWith('POST','/clinical-guidelines',{title:c.guidelineTitle,instructions:c.instructions,childId:'21'});
    expect(api.request.calls.allArgs().some(args=>String(args[1]).includes('/publish'))).toBeFalse();
    api.request.and.returnValue(of([]));response.next({id:'saved',status:'DRAFT'});response.complete();await Promise.resolve();await Promise.resolve();h.fixture.destroy();
  });
  it('keeps the draft after a failed save so the professional can retry',async()=>{
    const {h,c,api}=await page();c.applyGuidelineTemplate(GUIDELINE_TEMPLATES[1]);c.templateReviewed=true;
    api.request.and.returnValue(throwError(()=>new Error('offline')));c.saveGuideline();await Promise.resolve();await Promise.resolve();
    expect(c.instructions).toBe(GUIDELINE_TEMPLATES[1].instructions);expect(c.guidelineTitle).toBe(GUIDELINE_TEMPLATES[1].title);h.fixture.destroy();
  });
  it('fills the form from a template button and requires review again after editing',async()=>{
    const {h,c,api}=await page();const root=h.routeNativeElement!;
    (root.querySelector('app-guideline-templates button') as HTMLButtonElement).click();h.detectChanges();
    await new Promise(resolve=>setTimeout(resolve,0));h.detectChanges();
    const title=root.querySelector('input[name="title"]') as HTMLInputElement;
    expect(title.value).toBe(GUIDELINE_TEMPLATES[0].title);
    const checkbox=root.querySelector('input[name="templateReviewed"]') as HTMLInputElement;
    checkbox.click();h.detectChanges();expect(c.templateReviewed).toBeTrue();
    title.value='Objetivo individual adaptado';title.dispatchEvent(new Event('input',{bubbles:true}));h.detectChanges();
    expect(c.templateReviewed).toBeFalse();expect(api.request).not.toHaveBeenCalled();h.fixture.destroy();
  });
  it('does not offer or apply professional templates to a family account',async()=>{
    const {h,c,api}=await page('PARENT');c.applyGuidelineTemplate(GUIDELINE_TEMPLATES[0]);c.saveGuideline();h.detectChanges();
    expect(c.guidelineTitle).toBe('');expect(api.request).not.toHaveBeenCalled();expect(h.routeNativeElement!.querySelector('app-guideline-templates')).toBeNull();h.fixture.destroy();
  });
});
