import { Catalog, Catalogs, Resource, Row } from './api';

export interface Field {
  key: string;
  label: string;
  type?: 'multiline' | 'list' | 'percent' | 'status' | 'date';
  catalog?: Catalog;
  maxLength?: number;
  optional?: boolean;
  readOnly?: boolean;
  detailsOnly?: boolean;
}

export const resources: Record<Resource, { title: string; fields: Field[] }> = {
  'lab-works': {
    title: 'Лабораторные работы',
    fields: [
      { key: 'title', label: 'Название', maxLength: 200 },
      { key: 'discipline', label: 'Дисциплина', maxLength: 100 },
      { key: 'requiredEquipment', label: 'Оборудование', maxLength: 100 },
      { key: 'maxDeviationPercent', label: 'Допуск', type: 'percent' },
      { key: 'instructions', label: 'Методические указания', type: 'multiline', detailsOnly: true },
    ],
  },
  teachers: {
    title: 'Преподаватели',
    fields: [
      { key: 'name', label: 'ФИО', maxLength: 200 },
      { key: 'discipline', label: 'Дисциплина', maxLength: 100 },
    ],
  },
  classrooms: {
    title: 'Аудитории',
    fields: [
      { key: 'number', label: 'Номер аудитории', maxLength: 30 },
      { key: 'equipment', label: 'Оборудование', type: 'list', optional: true },
    ],
  },
  reports: {
    title: 'Отчёты',
    fields: [
      { key: 'labWorkId', label: 'Лабораторная работа', catalog: 'lab-works' },
      { key: 'teacherId', label: 'Преподаватель', catalog: 'teachers' },
      { key: 'classroomId', label: 'Аудитория', catalog: 'classrooms' },
      { key: 'students', label: 'Студенты', type: 'list', optional: true },
      { key: 'deviationPercent', label: 'Отклонение', type: 'percent' },
      { key: 'passed', label: 'Результат', type: 'status', readOnly: true },
      { key: 'conclusion', label: 'Заключение', type: 'multiline', readOnly: true, detailsOnly: true },
      { key: 'checkedAt', label: 'Дата проверки', type: 'date', readOnly: true, detailsOnly: true },
    ],
  },
};

export function catalogLabel(resource: Catalog, row: Row): string {
  return String(row[resources[resource].fields[0].key]);
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

export function displayValue(row: Row, field: Field, catalogs?: Catalogs): string {
  const value = row[field.key];
  if (field.catalog) {
    const item = catalogs?.[field.catalog].find(option => option.id === value);
    return item ? catalogLabel(field.catalog, item) : `№ ${value}`;
  }
  if (field.type === 'status') return value ? 'Зачтён' : 'Не зачтён';
  if (field.type === 'percent') return `${value} %`;
  if (field.type === 'date') return dateFormat.format(new Date(String(value)));
  if (Array.isArray(value)) return value.join(', ') || '—';
  return String(value ?? '—');
}
