
import { Routes } from '@angular/router';

import { Login } from './pages/auth/login/login';
import { Register } from './pages/auth/register/register';

import { Dashboard as CustomerDashboard }
  from './pages/customer/dashboard/dashboard';

import { Dashboard as BusinessDashboard }
  from './pages/business/dashboard/dashboard';
import { authGuard } from './guards/auth-guard';



export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login
  },
  {
    path: 'register',
    component: Register
  },
  {
    path: 'customer/dashboard',
    component: CustomerDashboard,
    canActivate: [authGuard],
    data: { role: 'Customer' }
  },
  {
    path: 'business/dashboard',
    component: BusinessDashboard,
    canActivate: [authGuard],
    data: { role: 'Business' }
  },
  {
    path: 'business/loan-products',
    loadComponent: () =>
      import('./pages/business/loan-products/loan-products')
        .then(m => m.LoanProducts),
    canActivate: [authGuard],
    data: { role: 'Business' }
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
