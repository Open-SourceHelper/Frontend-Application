import {KinemoText} from '../../../../shared/infrastructure/ui-language';

import {Component, EventEmitter, inject, Output, OnInit, signal} from '@angular/core';
import {FormBuilder, FormControl, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatCardModule} from '@angular/material/card';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {DateTime} from '../../../../shared/domain/model/date-time';
import {ClinicalProfile} from '../../../domain/model/clinical-profile.entity';

import { Child } from '../../../domain/model/child.entity';
import { ChildService } from '../../../infrastructure/services/child.service';
import { ClinicalStore } from '../../../application/clinical.store';

@Component({
  imports: [KinemoText,ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule],
  selector: 'app-clinical-form',
  styleUrl: './clinical-form.css',
  templateUrl: './clinical-form.html',
})
export class ClinicalForm implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly childService = inject(ChildService);
  private readonly clinicalStore = inject(ClinicalStore);

  readonly children = signal<Child[]>([]);
  readonly childrenError = signal<string | null>(null);

  @Output() clinicalCreated = new EventEmitter<ClinicalProfile>();

  readonly form = this.formBuilder.nonNullable.group({
    childId: ['', [Validators.required, Validators.pattern(/\S/)]],
    specialNeeds: this.formBuilder.nonNullable.control<string[]>([], Validators.required),
    specialNeedsOther: '',
    triggers: this.formBuilder.nonNullable.control<string[]>([], Validators.required),
    triggersOther: '',
    regulators: this.formBuilder.nonNullable.control<string[]>([], Validators.required),
    regulatorsOther: '',
  });

  onSpecialNeedsChange(): void {
    this.updateOtherValidator(
      this.form.controls.specialNeedsOther,
      this.form.controls.specialNeeds.value.includes('Otro'),
    );
  }

  onTriggersChange(): void {
    this.updateOtherValidator(
      this.form.controls.triggersOther,
      this.form.controls.triggers.value.includes('Otro'),
    );
  }

  onRegulatorsChange(): void {
    this.updateOtherValidator(
      this.form.controls.regulatorsOther,
      this.form.controls.regulators.value.includes('Otro'),
    );
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const {
      childId,
      specialNeeds,
      specialNeedsOther,
      triggers,
      triggersOther,
      regulators,
      regulatorsOther,
    } = this.form.getRawValue();

    const selectedNeeds = specialNeeds.filter(value => value !== 'Otro');
    if (specialNeeds.includes('Otro')) selectedNeeds.push(specialNeedsOther.trim());

    const selectedTriggers = triggers.filter(value => value !== 'Otro');
    if (triggers.includes('Otro')) selectedTriggers.push(triggersOther.trim());

    const selectedRegulators = regulators.filter(value => value !== 'Otro');
    if (regulators.includes('Otro')) selectedRegulators.push(regulatorsOther.trim());

    const existingNumbers = this.clinicalStore.profiles()
      .map(clinical => /^profile-(\d+)$/.exec(clinical.id))
      .filter((match): match is RegExpExecArray => match !== null)
      .map(match => Number(match[1]));

    const nextNumber = Math.max(0, ...existingNumbers) + 1;
    const clinicalId = `clinical-${String(nextNumber).padStart(3, '0')}`;

    const clinical = new ClinicalProfile(
      clinicalId,
      childId.trim(),
      selectedNeeds.join(', '),
      selectedTriggers.join(', '),
      selectedRegulators.join(', '),
      new DateTime(),
    );

    this.clinicalCreated.emit(clinical);
    this.form.reset();
    this.onSpecialNeedsChange();
    this.onTriggersChange();
    this.onRegulatorsChange();
  }

  private updateOtherValidator(control: FormControl<string>, isOtherSelected: boolean): void {
    if (isOtherSelected) {
      control.setValidators([Validators.required, Validators.pattern(/\S/)]);
    } else {
      control.clearValidators();
      control.setValue('');
    }

    control.updateValueAndValidity();
  }

  ngOnInit(): void {
    this.childService.getAll().subscribe({
      next: children => this.children.set(children),
      error: () => this.childrenError.set('No se pudieron cargar los datos de los niños.'),
    });
  }
}
