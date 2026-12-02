import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin } from 'rxjs';

export type Resource = 'lab-works' | 'teachers' | 'classrooms' | 'reports';
export type Catalog = Exclude<Resource, 'reports'>;
export type FieldValue = string | number | boolean | string[];
export type Payload = Record<string, FieldValue>;
export type Row = Payload & { id: number };
export type Catalogs = Record<Catalog, Row[]>;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  list(resource: Resource) {
    return this.http.get<Row[]>(`/api/${resource}`);
  }

  get(resource: Resource, id: number) {
    return this.http.get<Row>(`/api/${resource}/${id}`);
  }

  create(resource: Resource, body: Payload) {
    return this.http.post<Row>(`/api/${resource}`, body);
  }

  update(resource: Resource, id: number, body: Payload) {
    return this.http.put<void>(`/api/${resource}/${id}`, body);
  }

  delete(resource: Resource, id: number) {
    return this.http.delete<void>(`/api/${resource}/${id}`);
  }

  catalogs() {
    return forkJoin({
      'lab-works': this.list('lab-works'),
      teachers: this.list('teachers'),
      classrooms: this.list('classrooms'),
    });
  }

  reportDetails(passed: string) {
    return this.http.get<Row[]>('/api/queries/report-details', {
      params: passed ? { passed } : {},
    });
  }

  failedStudentReports() {
    return this.http.get<Row[]>('/api/queries/failed-student-reports');
  }

  teacherWorks(id: number) {
    return this.http.get<Row[]>(`/api/queries/teachers/${id}/works`);
  }

  classroomWorks(id: number) {
    return this.http.get<Row[]>(`/api/queries/classrooms/${id}/works`);
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0 || error.status >= 500) return 'Не удалось получить ответ от сервера API.';
    if (error.status === 401) return 'Войдите в систему или проверьте логин и пароль.';
    if (error.status === 403) return 'Для этого действия нужен доступ администратора.';
    if (error.status === 404) return 'Запись не найдена.';
    if (typeof error.error === 'string' && error.error.trim()) return error.error;
    if (error.status === 400) return 'Сервер отклонил введённые данные.';
  }
  return 'Не удалось выполнить запрос.';
}
