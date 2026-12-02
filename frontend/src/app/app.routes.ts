import { Routes } from '@angular/router';
import { Resource } from './api';
import { adminGuard, loginGuard } from './auth';
import { Login } from './login';
import { Queries } from './queries';
import { ResourceDetail } from './resource-detail';
import { ResourceForm } from './resource-form';
import { ResourceList } from './resource-list';
import { resources } from './resources';

const journalTitle = 'Лабораторный журнал';

function resourceRoutes(resource: Resource): Routes {
  const data = { resource };
  const guards = resource === 'reports' ? [loginGuard] : [];
  const title = `${resources[resource].title} — ${journalTitle}`;
  return [
    { path: resource, component: ResourceList, title, data, canActivate: guards },
    {
      path: `${resource}/new`, component: ResourceForm, title: `Добавление — ${title}`,
      data, canActivate: [loginGuard, adminGuard],
    },
    ...(resource === 'reports' ? [] : [
      {
        path: `${resource}/:id/edit`, component: ResourceForm, title: `Редактирование — ${title}`,
        data, canActivate: [loginGuard, adminGuard],
      },
    ]),
    { path: `${resource}/:id`, component: ResourceDetail, title: `Просмотр — ${title}`, data, canActivate: guards },
  ];
}

export const routes: Routes = [
  { path: '', redirectTo: 'lab-works', pathMatch: 'full' },
  { path: 'login', component: Login, title: `Вход — ${journalTitle}` },
  ...resourceRoutes('lab-works'),
  ...resourceRoutes('teachers'),
  ...resourceRoutes('classrooms'),
  ...resourceRoutes('reports'),
  { path: 'queries', component: Queries, title: `Запросы — ${journalTitle}`, canActivate: [loginGuard] },
  { path: '**', redirectTo: 'lab-works' },
];
