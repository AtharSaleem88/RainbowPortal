import { Route } from '@angular/router';
import { ReportingComponent } from './reporting.component';

export const REPORTING_ROUTES: Route[] = [
  {
    path: '',
    component: ReportingComponent,
    data: { title: 'Reporting & Exports' },
  },
];
