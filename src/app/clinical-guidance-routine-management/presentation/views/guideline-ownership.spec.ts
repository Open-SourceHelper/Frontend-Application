import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {RouterTestingHarness} from '@angular/router/testing';
import {of} from 'rxjs';
import {SpringGuidanceRoutine} from './spring-guidance-routine';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {PublicSpringDemo} from '../../../shared/infrastructure/public-spring-demo';
import {AuthService} from '../../../identity-access/infrastructure/services/auth.service';
describe('Guideline author actions',()=>{
  it('only shows archive for the author and ignores attempts on another professional’s guideline',async()=>{
    const api={session:{id:'psy-1',role:'PSYCHOLOGIST',localSpring:{childId:'21'}},request:jasmine.createSpy().and.returnValue(of([]))};
    TestBed.configureTestingModule({providers:[provideRouter([{path:'guidelines',component:SpringGuidanceRoutine,data:{section:'guidelines'}}]),{provide:LocalSpringApi,useValue:api},{provide:PublicSpringDemo,useValue:{}},{provide:AuthService,useValue:{getCurrentUser:()=>({})}}]});
    const harness=await RouterTestingHarness.create();const c=await harness.navigateByUrl('/guidelines',SpringGuidanceRoutine);
    const owned={id:'own',authorId:'psy-1',title:'Propia',instructions:'Texto',status:'PUBLISHED' as const};
    const other={...owned,id:'other',authorId:'psy-2',title:'Ajena'};c.guidelines.set([owned,other]);harness.detectChanges();
    expect(harness.routeNativeElement!.querySelectorAll('article.entry')[0].textContent).toContain('Archive guideline');
    expect(harness.routeNativeElement!.querySelectorAll('article.entry')[1].textContent).not.toContain('Archive guideline');
    api.request.calls.reset();c.changeGuidelineStatus(other,'archive');expect(api.request).not.toHaveBeenCalled();
    expect(c.ownsGuideline({...owned,authorId:undefined})).toBeFalse();harness.fixture.destroy();
  });
});
