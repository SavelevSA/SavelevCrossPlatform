import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { ApiService, Catalogs, errorMessage, Resource, Row } from './api';
import { AuthService } from './auth';
import { displayValue, Field, resources } from './resources';

type ListView = 'table' | 'cards';

@Component({
  selector: 'app-resource-list',
  imports: [RouterLink, NgTemplateOutlet],
  templateUrl: './resource-list.html',
})
export class ResourceList implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  readonly resource = inject(ActivatedRoute).snapshot.data['resource'] as Resource;
  private readonly viewKey = `lab-list-view:${this.resource}`;
  readonly definition = resources[this.resource];
  readonly columns = this.definition.fields.filter(field => !field.detailsOnly);
  readonly rows = signal<Row[]>([]);
  readonly catalogs = signal<Catalogs | undefined>(undefined);
  readonly search = signal('');
  readonly filter = signal('');
  readonly view = signal<ListView>(sessionStorage.getItem(this.viewKey) === 'cards' ? 'cards' : 'table');
  readonly sort = signal({ key: 'id', direction: 1 });
  readonly loading = signal(true);
  readonly deleting = signal(false);
  readonly error = signal('');

  readonly disciplines = computed(() =>
    [...new Set(this.rows().map(row => String(row['discipline'])))].sort((a, b) => a.localeCompare(b, 'ru')),
  );

  readonly visibleRows = computed(() => {
    const search = this.search().trim().toLocaleLowerCase('ru');
    const filter = this.filter();
    const sort = this.sort();
    const field = this.columns.find(column => column.key === sort.key);
    return this.rows()
      .filter(row => !filter || String(row[this.resource === 'reports' ? 'passed' : 'discipline']) === filter)
      .filter(row => !search || [String(row.id), ...this.definition.fields.map(field => this.value(row, field))]
        .some(value => value.toLocaleLowerCase('ru').includes(search)))
      .sort((a, b) => {
        const left = a[sort.key];
        const right = b[sort.key];
        const comparison = !field?.catalog && typeof left === 'number' && typeof right === 'number'
          ? left - right
          : (field ? this.value(a, field) : String(left))
              .localeCompare(field ? this.value(b, field) : String(right), 'ru', { numeric: true });
        return comparison * sort.direction;
      });
  });

  async ngOnInit(): Promise<void> {
    try {
      const { rows, catalogs } = await firstValueFrom(forkJoin({
        rows: this.api.list(this.resource),
        catalogs: this.resource === 'reports' ? this.api.catalogs() : of(undefined),
      }));
      this.rows.set(rows);
      this.catalogs.set(catalogs);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  value(row: Row, field: Field): string {
    return displayValue(row, field, this.catalogs());
  }

  setView(view: ListView): void {
    this.view.set(view);
    sessionStorage.setItem(this.viewKey, view);
  }

  sortBy(key: string): void {
    const previous = this.sort();
    this.sort.set({ key, direction: previous.key === key ? -previous.direction : 1 });
  }

  sortState(key: string): 'ascending' | 'descending' | 'none' {
    const { key: sortedKey, direction } = this.sort();
    if (key !== sortedKey) return 'none';
    return direction === 1 ? 'ascending' : 'descending';
  }

  async remove(row: Row): Promise<void> {
    if (this.deleting() || !window.confirm(`Удалить запись № ${row.id}?`)) return;
    this.error.set('');
    this.deleting.set(true);
    try {
      await firstValueFrom(this.api.delete(this.resource, row.id));
      this.rows.update(rows => rows.filter(item => item.id !== row.id));
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.deleting.set(false);
    }
  }
}
