import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {of,Subject} from 'rxjs';
import {ChildService} from './child.service';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
describe('Child selection after direct login',()=>{
  it('selects the first authorized child from the page query and preserves an existing valid choice',()=>{
    const session={id:'family',localSpring:{iam:true,childId:''}};
    const rows=[{id:21,parentId:1,firstName:'Prueba',lastName:'Local',birthDate:'2018-04-14'}];
    const api={session,request:jasmine.createSpy().and.returnValue(of(rows)),selectChild:jasmine.createSpy()};
    TestBed.configureTestingModule({providers:[provideHttpClient(),{provide:LocalSpringApi,useValue:api}]});
    const service=TestBed.inject(ChildService);service.getAll().subscribe(children=>expect(children[0].id).toBe('21'));
    expect(api.selectChild).toHaveBeenCalledOnceWith('21');api.selectChild.calls.reset();session.localSpring.childId='21';
    service.getAll().subscribe();expect(api.selectChild).not.toHaveBeenCalled();
  });
  it('does not apply a selection from a previous account after the session changes',()=>{
    const response=new Subject<any[]>();const api={session:{id:'old',localSpring:{iam:true,childId:''}},request:()=>response,selectChild:jasmine.createSpy()};
    TestBed.configureTestingModule({providers:[provideHttpClient(),{provide:LocalSpringApi,useValue:api}]});
    TestBed.inject(ChildService).getAll().subscribe();api.session={id:'new',localSpring:{iam:true,childId:''}};
    response.next([{id:21,parentId:1,firstName:'Prueba',lastName:'Local',birthDate:'2018-04-14'}]);response.complete();
    expect(api.selectChild).not.toHaveBeenCalled();
  });
});
