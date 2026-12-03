import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';
import {PictogramPicker} from './pictogram-picker';

describe('ARASAAC activity catalog',()=>{
  let c:PictogramPicker;let http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({imports:[PictogramPicker],providers:[provideHttpClient(),provideHttpClientTesting()]});c=TestBed.createComponent(PictogramPicker).componentInstance;http=TestBed.inject(HttpTestingController);});
  afterEach(()=>http.verify());
  it('sends only an allowed generic activity and excludes unsuitable results',()=>{
    c.search('backpack');const request=http.expectOne('https://api.arasaac.org/api/pictograms/en/search/backpack');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush([{_id:2475},{_id:3,sex:true},{_id:4,violence:true},{_id:-1}]);expect(c.results()).toEqual([{_id:2475}]);
    c.search('Patient private data');http.expectNone(()=>true);
  });
  it('does not save anything on search and emits an attributed file only after explicit selection',()=>{
    const selected=spyOn(c.selected,'emit');c.search('backpack');http.expectOne(()=>true).flush([{_id:2475}]);expect(selected).not.toHaveBeenCalled();
    c.choose({_id:2475});http.expectOne('https://static.arasaac.org/pictograms/2475/2475_300.png').flush(new Blob(['png'],{type:'image/png'}));
    const file=selected.calls.mostRecent().args[0]!;expect(file.name).toBe('ARASAAC-2475-CC-BY-NC-SA.png');expect(file.type).toBe('image/png');
  });
  it('keeps the existing upload available when the external service fails',()=>{
    c.search('eat');http.expectOne(()=>true).flush('Unavailable',{status:503,statusText:'Unavailable'});
    expect(c.loading()).toBeFalse();expect(c.error()).toContain('imagen propia');expect(c.results()).toEqual([]);
  });
  it('does not make requests while disabled and rejects unexpected image content',()=>{
    c.disabled=true;c.search('eat');http.expectNone(()=>true);c.disabled=false;c.search('eat');http.expectOne(()=>true).flush([{_id:7}]);
    const selected=spyOn(c.selected,'emit');c.choose({_id:7});http.expectOne(()=>true).flush(new Blob(['html'],{type:'text/html'}));expect(selected).not.toHaveBeenCalled();expect(c.error()).toContain('otra');
  });
});
