import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ChartOptions } from '@common/apexchart.model';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
  selector: 'app-dashboard-new-customer-chart',
  standalone: true,
  imports: [CommonModule, FormsModule, NgApexchartsModule, NgbTooltipModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './new-customer-chart.component.html',
  styleUrl: './new-customer-chart.component.scss',
})
export class NewCustomerChartComponent implements OnInit, OnChanges {
  @Input() selectedBranchId: string = 'all';
  @Input() refreshTrigger: number = 0;

  readonly availableYears = ['2026', '2025'];
  readonly monthsList = [
    { value: 0, label: 'January' },
    { value: 1, label: 'February' },
    { value: 2, label: 'March' },
    { value: 3, label: 'April' },
    { value: 4, label: 'May' },
    { value: 5, label: 'June' },
    { value: 6, label: 'July' },
    { value: 7, label: 'August' },
    { value: 8, label: 'September' },
    { value: 9, label: 'October' },
    { value: 10, label: 'November' },
    { value: 11, label: 'December' },
  ];

  selectedPeriod: 'Day' | 'Month' | 'Year' = 'Month';
  selectedYear = '2026';
  selectedMonthIndex = 11;
  isCollapsed = false;
  isExpanded = false;
  isRefreshing = false;

  customerChart!: Partial<ChartOptions>;

  ngOnInit(): void {
    this.initChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['selectedBranchId'] && !changes['selectedBranchId'].firstChange) ||
        (changes['refreshTrigger'] && !changes['refreshTrigger'].firstChange)) {
      this.initChart();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isExpanded) {
      this.isExpanded = false;
    }
  }

  setPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.selectedPeriod = period;
    this.initChart();
  }

  refresh(): void {
    this.isRefreshing = true;
    this.initChart();
    setTimeout(() => {
      this.isRefreshing = false;
    }, 600);
  }

  initChart(): void {
    const branchMult = this.selectedBranchId !== 'all' ? 0.16 : 1.0;
    const yearMult = this.selectedYear === '2025' ? 0.88 : 1.0;
    const monthMult = 0.91 + ((Number(this.selectedMonthIndex) % 5) * 0.04);
    const scale = (v: number) => Math.max(1, Math.round(v * branchMult * yearMult * monthMult));

    let categories: string[];
    let baseCounts: number[];
    let xTitle = 'Dates';

    if (this.selectedPeriod === 'Day') {
      xTitle = 'Hours';
      categories = ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM', '7 PM', '9 PM'];
      baseCounts = [5, 8, 11, 9, 13, 15, 7];
    } else if (this.selectedPeriod === 'Year') {
      xTitle = 'Months';
      categories = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      baseCounts = [1180, 1290, 1360, 1420, 1510, 1465];
    } else {
      xTitle = 'Dates';
      categories = ['1', '2', '3', '4', '5', '6', '7'];
      baseCounts = [41, 48, 42, 47, 61, 60, 25];
    }

    const data = baseCounts.map(scale);

    this.customerChart = {
      series: [
        {
          name: 'New Customers',
          data,
        },
      ],
      chart: {
        height: 235,
        type: 'bar',
        toolbar: { show: false },
        fontFamily: 'Poppins, sans-serif',
      },
      colors: ['#25aae1'],
      plotOptions: {
        bar: {
          borderRadius: 6,
          columnWidth: '52%',
        },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories,
        title: { text: xTitle, style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: { style: { colors: '#64748b', fontSize: '11px' } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        min: 0,
        title: { text: 'New Customers', style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: {
          formatter: (val: number) => Math.round(val).toLocaleString(),
          style: { colors: '#64748b', fontSize: '11px' },
        },
      },
      grid: { borderColor: '#f1f5f9', strokeDashArray: 3 },
      tooltip: {
        y: { formatter: (val: number) => `${val.toLocaleString()} New Customers` },
      },
    };
  }
}
