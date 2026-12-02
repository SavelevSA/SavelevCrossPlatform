import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { ApiService, Catalogs, errorMessage, Resource, Row } from './api';
import { AuthService } from './auth';
import { displayValue, Field, resources } from './resources';

@Component({
  selector: 'app-resource-detail',
  imports: [RouterLink],
  templateUrl: './resource-detail.html',
})
export class ResourceDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly resource = this.route.snapshot.data['resource'] as Resource;
  readonly definition = resources[this.resource];
  readonly id = Number(this.route.snapshot.paramMap.get('id'));
  readonly row = signal<Row | null>(null);
  readonly error = signal('');
  private catalogs?: Catalogs;

  async ngOnInit(): Promise<void> {
    try {
      const { row, catalogs } = await firstValueFrom(forkJoin({
        row: this.api.get(this.resource, this.id),
        catalogs: this.resource === 'reports' ? this.api.catalogs() : of(undefined),
      }));
      this.catalogs = catalogs;
      this.row.set(row);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  value(row: Row, field: Field): string {
    return displayValue(row, field, this.catalogs);
  }
}
