import {TestBed} from '@angular/core/testing';
import {of,Subject} from 'rxjs';
import {LocalSpringApi} from '../../../shared/infrastructure/local-spring-api';
import {EpisodeEvidence} from './episode-evidence';
describe('Private episode images',()=>{
  let api:jasmine.SpyObj<LocalSpringApi>;
  const image={id:'image',authorId:'care',createdAt:'2026-11-28T12:00:00Z',filename:'image.png'};
  beforeEach(()=>{
    api=jasmine.createSpyObj('api',['request','readFile'],{session:{id:'care',role:'CAREGIVER'}});
    TestBed.configureTestingModule({providers:[{provide:LocalSpringApi,useValue:api}]});
  });
  function page(){const component=TestBed.createComponent(EpisodeEvidence).componentInstance;component.childId='21';component.episodeId='episode';return component;}
  it('discards stale private images and releases the preview when leaving',async()=>{
    const component=page();const response=new Subject<Blob>();api.readFile.and.returnValue(response);api.request.and.returnValue(of([]));
    spyOn(URL,'createObjectURL').and.returnValue('blob:private');spyOn(URL,'revokeObjectURL');
    const pending=component.open(image);component.episodeId='different';component.ngOnChanges();response.next(new Blob(['png']));response.complete();await pending;
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    api.readFile.and.returnValue(of(new Blob(['png'])));await component.open(image);expect(component.preview()).toBe('blob:private');
    component.ngOnDestroy();expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:private');
  });
  it('only offers removal for the caregiver who uploaded the image',()=>{
    const component=page();expect(component.canRemove(image)).toBeTrue();expect(component.canRemove({...image,authorId:'other'})).toBeFalse();
  });
  it('rejects oversized input before sending a request',async()=>{
    const component=page();const file=new File([new Uint8Array(2097153)],'large.png',{type:'image/png'});
    await component.upload({files:[file],value:'large.png'} as unknown as HTMLInputElement);
    expect(api.request).not.toHaveBeenCalled();expect(component.error()).toContain('2 MB');
  });
});
