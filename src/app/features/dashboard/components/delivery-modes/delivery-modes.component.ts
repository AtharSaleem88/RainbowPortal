import { CommonModule, DecimalPipe } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ChartOptions } from '@common/apexchart.model';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { NgApexchartsModule } from 'ng-apexcharts';

interface FulfillmentModeStat {
  name: string;
  count: number;
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-dashboard-delivery-modes',
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule, NgApexchartsModule, NgbTooltipModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './delivery-modes.component.html',
  styleUrl: './delivery-modes.component.scss',
})
export class DeliveryModesComponent implements OnInit, OnChanges {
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
  isRefreshing = false;

  modeStats: FulfillmentModeStat[] = [];
  modeChart!: Partial<ChartOptions>;

  ngOnInit(): void {
    this.updateModeStats();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['selectedBranchId'] && !changes['selectedBranchId'].firstChange) ||
        (changes['refreshTrigger'] && !changes['refreshTrigger'].firstChange)) {
      this.updateModeStats();
    }
  }

  setPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.selectedPeriod = period;
    this.updateModeStats();
  }

  refresh(): void {
    this.isRefreshing = true;
    this.updateModeStats();
    setTimeout(() => {
      this.isRefreshing = false;
    }, 600);
  }

  updateModeStats(): void {
    const branchMult = this.selectedBranchId !== 'all' ? 0.14 : 1.0;
    const periodMult = this.selectedPeriod === 'Day' ? 0.14 : this.selectedPeriod === 'Year' ? 11.4 : 1.0;
    const yearMult = this.selectedYear === '2025' ? 0.89 : 1.0;
    const monthMult = 0.92 + ((Number(this.selectedMonthIndex) % 5) * 0.04);
    const scale = (base: number) => Math.round(base * branchMult * periodMult * yearMult * monthMult);

    const deliveryCount = Math.max(1, scale(1689));
    const takeAwayCount = Math.max(1, scale(72));

    const total = deliveryCount + takeAwayCount;
    const pct = (count: number) => +(total > 0 ? ((count / total) * 100).toFixed(2) : 0);

    const deliveryPct = pct(deliveryCount);
    const takeAwayPct = +(100 - deliveryPct).toFixed(2);

    this.modeStats = [
      { name: 'Delivery', count: deliveryCount, percentage: deliveryPct, color: '#0351bd' },
      { name: 'Take-Away / Pickup', count: takeAwayCount, percentage: takeAwayPct, color: '#25aae1' },
    ];

    this.modeChart = {
      series: [deliveryCount, takeAwayCount],
      chart: {
        height: 210,
        type: 'donut',
        toolbar: { show: false },
        fontFamily: 'Poppins, sans-serif',
      },
      labels: ['Delivery', 'Take-Away / Pickup'],
      colors: ['#0351bd', '#25aae1'],
      legend: { show: false },
      dataLabels: { enabled: false },
      plotOptions: {
        pie: {
          donut: {
            size: '72%',
            labels: {
              show: true,
              total: {
                show: true,
                label: 'Delivery',
                formatter: () => `${deliveryPct}%`,
                color: '#0351bd',
                fontSize: '14px',
                fontWeight: 700,
              },
            },
          },
        },
      },
      tooltip: {
        y: {
          formatter: (val: number) => {
            const share = total > 0 ? ((val / total) * 100).toFixed(2) : '0.00';
            return `${val.toLocaleString()} orders (${share}%)`;
          },
        },
      },
    };
  }
}
