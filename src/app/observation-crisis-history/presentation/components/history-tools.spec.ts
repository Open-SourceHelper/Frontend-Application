import {TestBed} from '@angular/core/testing';
import {of, Subject} from 'rxjs';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {HistoryTools} from './history-tools';

describe('Authorized history filters and export',()=>{
  let api:jasmine.SpyObj<LocalSpringApi>;
  beforeEach(()=>{
    api=jasmine.createSpyObj('api',['request','readFile']);
    TestBed.configureTestingModule({providers:[{provide:LocalSpringApi,useValue:api}]});
  });
  function page(){const component=TestBed.createComponent(HistoryTools).componentInstance;component.childId='21';return component;}
  it('sends date, severity and review filters to the backend and rejects inverted dates',async()=>{
    const component=page();component.from='2026-11-01';component.to='2026-11-28';component.type='crisis';component.severity='mild';component.reviewed='false';
    api.request.and.returnValue(of([]));await component.search();
    const path=api.request.calls.mostRecent().args[1];const query=new URLSearchParams(path.split('?')[1]);
    expect(path).toContain('/children/21/episodes?');expect(query.get('severity')).toBe('mild');expect(query.get('reviewed')).toBe('false');
    expect(query.get('from')).toBe(new Date('2026-11-01T00:00:00').toISOString());
    component.from='2026-12-01';await component.search();expect(api.request).toHaveBeenCalledTimes(1);expect(component.error()).toContain('fecha inicial');
  });
  it('does not display an old patient response after the selection changes',async()=>{
    const component=page();const response=new Subject<any[]>();api.request.and.returnValue(response);
    spyOn(component.results,'emit');const pending=component.search();component.childId='22';component.ngOnChanges();
    response.next([]);response.complete();await pending;
    expect(component.results.emit).toHaveBeenCalledOnceWith(null);expect(component.message()).toBe('');expect(component.busy()).toBeFalse();
  });
  it('does not download a stale PDF after changing patients',async()=>{
    const component=page();const response=new Subject<Blob>();api.readFile.and.returnValue(response);spyOn(URL,'createObjectURL');
    const pending=component.exportPdf();component.childId='22';component.ngOnChanges();response.next(new Blob(['pdf']));response.complete();await pending;
    expect(URL.createObjectURL).not.toHaveBeenCalled();expect(component.message()).toBe('');
  });
});
