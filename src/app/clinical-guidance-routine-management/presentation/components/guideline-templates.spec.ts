import {TestBed} from '@angular/core/testing';
import {GUIDELINE_TEMPLATES,GuidelineTemplates} from './guideline-templates';
describe('Guideline writing templates',()=>{
  it('loads an editable draft with one selection and valid API lengths',()=>{
    const f=TestBed.createComponent(GuidelineTemplates);spyOn(f.componentInstance.draftSelected,'emit');f.detectChanges();
    (f.nativeElement.querySelector('button') as HTMLButtonElement).click();
    expect(f.componentInstance.draftSelected.emit).toHaveBeenCalledOnceWith({title:GUIDELINE_TEMPLATES[0].title,instructions:GUIDELINE_TEMPLATES[0].instructions});
    for(const item of GUIDELINE_TEMPLATES){expect(item.title.length).toBeLessThanOrEqual(160);expect(item.instructions.length).toBeLessThanOrEqual(4000);expect(item.instructions.trim()).not.toBe('');}
  });
  it('preserves written text until replacement is confirmed',()=>{
    const c=TestBed.createComponent(GuidelineTemplates).componentInstance;c.hasDraft=true;spyOn(c.draftSelected,'emit');
    c.choose(GUIDELINE_TEMPLATES[1]);expect(c.draftSelected.emit).not.toHaveBeenCalled();expect(c.pending()?.id).toBe('transition');
    c.pending.set(null);expect(c.draftSelected.emit).not.toHaveBeenCalled();
    c.choose(GUIDELINE_TEMPLATES[2]);c.confirm();expect(c.draftSelected.emit).toHaveBeenCalledTimes(1);expect(c.pending()).toBeNull();
  });
  it('does not replace a draft while disabled',()=>{
    const c=TestBed.createComponent(GuidelineTemplates).componentInstance;spyOn(c.draftSelected,'emit');c.disabled=true;
    c.choose(GUIDELINE_TEMPLATES[0]);c.confirm();expect(c.draftSelected.emit).not.toHaveBeenCalled();
  });
});
