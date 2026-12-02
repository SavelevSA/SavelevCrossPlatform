import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, Catalog, Catalogs, errorMessage, Payload, Resource, Row } from './api';
import { catalogLabel, Field, resources } from './resources';

type FormValue = string | number | null;

@Component({
  selector: 'app-resource-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './resource-form.html',
})
export class ResourceForm implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  readonly resource = this.route.snapshot.data['resource'] as Resource;
  readonly definition = resources[this.resource];
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly fields = this.definition.fields.filter(field => !field.readOnly);
  readonly form = new FormRecord<FormControl<FormValue>>({});
  readonly ready = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly catalogLabel = catalogLabel;
  private catalogs?: Catalogs;

  async ngOnInit(): Promise<void> {
    try {
      if (this.resource === 'reports') this.catalogs = await firstValueFrom(this.api.catalogs());
      const row = this.id === null ? undefined : await firstValueFrom(this.api.get(this.resource, Number(this.id)));

      for (const field of this.fields) {
        const validators: ValidatorFn[] = field.optional ? [] : [Validators.required];
        if (field.type === 'percent') {
          validators.push(Validators.min(0), Validators.max(100));
        } else if (!field.catalog && !field.optional) {
          validators.push(Validators.pattern(/\S/));
        }
        if (field.maxLength) validators.push(Validators.maxLength(field.maxLength));

        const value = row?.[field.key];
        const initial = Array.isArray(value) ? value.join('\n')
          : typeof value === 'string' || typeof value === 'number' ? value : null;
        this.form.addControl(field.key, new FormControl<FormValue>(initial, validators));
      }
      this.ready.set(true);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  options(catalog: Catalog): Row[] {
    return this.catalogs?.[catalog] ?? [];
  }

  fieldError(field: Field): string {
    const control = this.form.controls[field.key];
    if (!control.touched || control.valid) return '';
    if (control.hasError('min') || control.hasError('max')) return 'Введите число от 0 до 100.';
    if (control.hasError('maxlength')) return `Максимум ${field.maxLength} символов.`;
    return field.catalog ? 'Выберите значение.' : 'Заполните поле.';
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (!this.ready() || this.form.invalid || this.saving()) return;

    this.error.set('');
    this.saving.set(true);
    try {
      const body: Payload = {};
      for (const field of this.fields) {
        const value = this.form.controls[field.key].value;
        if (field.type === 'list') {
          body[field.key] = String(value ?? '').split(/\r?\n/).map(item => item.trim()).filter(Boolean);
        } else {
          body[field.key] = typeof value === 'number' ? value : String(value ?? '').trim();
        }
      }

      if (this.id === null) {
        const row = await firstValueFrom(this.api.create(this.resource, body));
        await this.router.navigate(['/', this.resource, row.id]);
      } else {
        await firstValueFrom(this.api.update(this.resource, Number(this.id), body));
        await this.router.navigate(['/', this.resource, this.id]);
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
