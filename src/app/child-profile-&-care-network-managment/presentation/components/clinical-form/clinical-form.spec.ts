import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClinicalForm } from './clinical-form';
import { ChildService } from '../../../infrastructure/services/child.service';
import { ClinicalStore } from '../../../application/clinical.store';

describe('ClinicalForm selections', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [ClinicalForm],
    providers: [
      { provide: ChildService, useValue: { getAll: () => of([]) } },
      { provide: ClinicalStore, useValue: { profiles: () => [] } },
    ],
  }));

  it('requires details for Other and sends the selected values through the existing contract', () => {
    const form = TestBed.createComponent(ClinicalForm).componentInstance;
    const emit = spyOn(form.clinicalCreated, 'emit');
    form.form.patchValue({ childId: '1', specialNeeds: ['Otro'], triggers: ['Ruidos fuertes o inesperados'], regulators: ['Otro'] });
    form.onSpecialNeedsChange();
    form.onRegulatorsChange();
    form.onSubmit();
    expect(emit).not.toHaveBeenCalled();
    form.form.patchValue({ specialNeedsOther: '  Apoyo de comunicación  ', regulatorsOther: '  Espacio conocido  ' });
    form.onSubmit();
    const profile = emit.calls.mostRecent().args[0]!;
    expect(profile.specialNeeds).toBe('Apoyo de comunicación');
    expect(profile.triggers).toBe('Ruidos fuertes o inesperados');
    expect(profile.regulators).toBe('Espacio conocido');
    expect(form.form.controls.specialNeeds.value).toEqual([]);
    expect(form.form.controls.specialNeedsOther.valid).toBeTrue();
  });

  it('discards unused Other text when the selection is removed', () => {
    const form = TestBed.createComponent(ClinicalForm).componentInstance;
    form.form.patchValue({ triggers: ['Otro'], triggersOther: 'Temporal' });
    form.onTriggersChange();
    form.form.controls.triggers.setValue(['Cambios repentinos en la rutina']);
    form.onTriggersChange();
    expect(form.form.controls.triggersOther.value).toBe('');
    expect(form.form.controls.triggersOther.valid).toBeTrue();
  });
});

