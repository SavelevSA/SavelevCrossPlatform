import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom, forkJoin, Observable } from 'rxjs';
import { ApiService, errorMessage, Row } from './api';
import { displayValue, Field } from './resources';

type Query = 'details' | 'failed' | 'teacher' | 'classroom';

const reportFields: Field[] = [
  { key: 'id', label: '№' },
  { key: 'work', label: 'Работа' },
  { key: 'teacher', label: 'Преподаватель' },
  { key: 'classroom', label: 'Аудитория' },
  { key: 'deviationPercent', label: 'Отклонение', type: 'percent' },
  { key: 'passed', label: 'Результат', type: 'status' },
  { key: 'conclusion', label: 'Заключение' },
  { key: 'checkedAt', label: 'Дата проверки', type: 'date' },
];

const columns: Record<Query, Field[]> = {
  details: reportFields,
  failed: [{ key: 'students', label: 'Студенты', type: 'list' }, ...reportFields],
  teacher: [
    { key: 'id', label: '№ работы' },
    { key: 'teacher', label: 'Преподаватель' },
    { key: 'work', label: 'Работа' },
  ],
  classroom: [
    { key: 'id', label: '№ работы' },
    { key: 'classroom', label: 'Аудитория' },
    { key: 'work', label: 'Работа' },
  ],
};

@Component({
  selector: 'app-queries',
  templateUrl: './queries.html',
})
export class Queries implements OnInit {
  private readonly api = inject(ApiService);
  readonly query = signal<Query>('details');
  readonly passed = signal('');
  readonly referenceId = signal('');
  readonly teachers = signal<Row[]>([]);
  readonly classrooms = signal<Row[]>([]);
  readonly rows = signal<Row[] | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly catalogError = signal('');
  readonly fields = computed(() => columns[this.query()]);
  readonly value = displayValue;

  async ngOnInit(): Promise<void> {
    try {
      const { teachers, classrooms } = await firstValueFrom(forkJoin({
        teachers: this.api.list('teachers'),
        classrooms: this.api.list('classrooms'),
      }));
      this.teachers.set(teachers);
      this.classrooms.set(classrooms);
    } catch (error) {
      this.catalogError.set(errorMessage(error));
    }
  }

  selectQuery(value: string): void {
    this.query.set(value as Query);
    this.referenceId.set('');
    this.rows.set(null);
    this.error.set('');
  }

  async run(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) return;

    this.error.set('');
    this.rows.set(null);
    const query = this.query();
    const id = Number(this.referenceId());
    if ((query === 'teacher' || query === 'classroom') && !id) {
      this.error.set(query === 'teacher' ? 'Выберите преподавателя.' : 'Выберите аудиторию.');
      return;
    }

    let request: Observable<Row[]>;
    switch (query) {
      case 'details': request = this.api.reportDetails(this.passed()); break;
      case 'failed': request = this.api.failedStudentReports(); break;
      case 'teacher': request = this.api.teacherWorks(id); break;
      case 'classroom': request = this.api.classroomWorks(id); break;
    }

    this.loading.set(true);
    try {
      this.rows.set(await firstValueFrom(request));
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
