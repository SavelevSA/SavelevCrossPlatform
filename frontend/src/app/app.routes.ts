import { Routes } from '@angular/router';
import { Resource } from './api';
import { adminGuard, loginGuard } from './auth';
import { Login } from './login';
import { Queries } from './queries';
import { ResourceDetail } from './resource-detail';
import { ResourceForm } from './resource-form';
import { ResourceList } from './resource-list';

function resourceRoutes(resource: Resource): Routes {
  const data = { resource };
  const guards = resource === 'reports' ? [loginGuard] : [];
  return [
    { path: resource, component: ResourceList, data, canActivate: guards },
    { path: `${resource}/new`, component: ResourceForm, data, canActivate: [loginGuard, adminGuard] },
    ...(resource === 'reports' ? [] : [
      { path: `${resource}/:id/edit`, component: ResourceForm, data, canActivate: [loginGuard, adminGuard] },
    ]),
    { path: `${resource}/:id`, component: ResourceDetail, data, canActivate: guards },
  ];
}

export const routes: Routes = [
  { path: '', redirectTo: 'lab-works', pathMatch: 'full' },
  { path: 'login', component: Login, title: 'Вход — Лабораторный журнал' },
  ...resourceRoutes('lab-works'),
  ...resourceRoutes('teachers'),
  ...resourceRoutes('classrooms'),
  ...resourceRoutes('reports'),
  { path: 'queries', component: Queries, canActivate: [loginGuard] },
  { path: '**', redirectTo: 'lab-works' },
];
