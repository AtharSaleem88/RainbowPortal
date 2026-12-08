import { CommonModule, DecimalPipe } from '@angular/common';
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

interface MapHotspot {
  id: string;
  name: string;
  city: string;
  xPct: number;
  yPct: number;
  orders: number;
  branchesCount: number;
  auraSize: number;
}

@Component({
  selector: 'app-dashboard-order-trends',
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule, NgApexchartsModule, NgbTooltipModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './order-trends.component.html',
  styleUrl: './order-trends.component.scss',
})
export class OrderTrendsComponent implements OnInit, OnChanges {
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

  // Order Trend State
  orderTrendPeriod: 'Day' | 'Month' | 'Year' = 'Month';
  orderTrendYear: string = '2026';
  orderTrendMonthIndex: number = 11;
  orderTrendCollapsed = false;
  orderTrendChart!: Partial<ChartOptions>;

  // Rejected Order Trend State
  rejectedTrendPeriod: 'Day' | 'Month' | 'Year' = 'Month';
  rejectedTrendYear: string = '2026';
  rejectedTrendMonthIndex: number = 11;
  rejectedTrendCollapsed = false;
  rejectedTrendChart!: Partial<ChartOptions>;

  // Expand / Refresh UI State
  expandedCard: 'orderTrend' | 'rejectedTrend' | 'heatMap' | null = null;
  refreshingCard: 'orderTrend' | 'rejectedTrend' | 'heatMap' | null = null;

  // Image-Backed Order HeatMap State
  heatMapMonthIndex: number = 11;
  heatMapCollapsed = false;
  mapFocusRegion: 'all' | 'lahore' | 'sheikhupura' = 'all';
  mapZoomScale = 1;
  mapPanX = 0;
  mapPanY = -68;
  activeHotspotId: string | null = null;

  isDraggingMap = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginX = 0;
  private dragOriginY = -68;

  mapHotspots: MapHotspot[] = [];

  private orderSeriesSnapshot: { labels: string[]; total: number[]; completed: number[]; rejected: number[]; cancelled: number[] } = {
    labels: [],
    total: [],
    completed: [],
    rejected: [],
    cancelled: [],
  };

  private rejectedSeriesSnapshot: { labels: string[]; rejected: number[] } = {
    labels: [],
    rejected: [],
  };

  get mapTransform(): string {
    return `translate(calc(-50% + ${this.mapPanX}px), calc(-50% + ${this.mapPanY}px)) scale(${this.mapZoomScale})`;
  }

  ngOnInit(): void {
    this.initOrderTrendChart();
    this.initRejectedTrendChart();
    this.updateHeatMapHotspots();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedBranchId'] && !changes['selectedBranchId'].firstChange) {
      this.initOrderTrendChart();
      this.initRejectedTrendChart();
      this.syncMapToSelectedBranch();
      this.updateHeatMapHotspots();
    }
    if (changes['refreshTrigger'] && !changes['refreshTrigger'].firstChange) {
      this.initOrderTrendChart();
      this.initRejectedTrendChart();
      this.updateHeatMapHotspots();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.expandedCard) {
      this.expandedCard = null;
    }
  }

  @HostListener('document:mousemove', ['$event'])
  onDocumentMouseMove(event: MouseEvent): void {
    if (!this.isDraggingMap) return;
    this.applyPan(
      this.dragOriginX + (event.clientX - this.dragStartX),
      this.dragOriginY + (event.clientY - this.dragStartY)
    );
  }

  @HostListener('document:mouseup')
  onDocumentMouseUp(): void {
    this.isDraggingMap = false;
  }

  private get branchFactor(): number {
    return this.selectedBranchId !== 'all' ? 0.14 : 1.0;
  }

  setOrderTrendPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.orderTrendPeriod = period;
    this.initOrderTrendChart();
  }

  onOrderTrendFilterChange(): void {
    this.initOrderTrendChart();
  }

  setRejectedTrendPeriod(period: 'Day' | 'Month' | 'Year'): void {
    this.rejectedTrendPeriod = period;
    this.initRejectedTrendChart();
  }

  onRejectedTrendFilterChange(): void {
    this.initRejectedTrendChart();
  }

  toggleExpand(card: 'orderTrend' | 'rejectedTrend' | 'heatMap'): void {
    this.expandedCard = this.expandedCard === card ? null : card;
  }

  refreshCard(card: 'orderTrend' | 'rejectedTrend' | 'heatMap'): void {
    this.refreshingCard = card;
    if (card === 'orderTrend') {
      this.initOrderTrendChart();
    } else if (card === 'rejectedTrend') {
      this.initRejectedTrendChart();
    } else {
      this.updateHeatMapHotspots();
    }
    setTimeout(() => {
      if (this.refreshingCard === card) {
        this.refreshingCard = null;
      }
    }, 600);
  }

  initOrderTrendChart(): void {
    const f = this.branchFactor;
    const yearShift = this.orderTrendYear === '2025' ? 0.88 : 1.0;
    const monthShift = 0.92 + ((Number(this.orderTrendMonthIndex) % 5) * 0.04);
    const scale = (v: number) => Math.max(1, Math.round(v * f * yearShift * monthShift));

    let labels: string[];
    let baseTotal: number[];
    let baseCompleted: number[];
    let baseRejected: number[];
    let baseCancelled: number[];
    let xTitle = 'Dates';

    if (this.orderTrendPeriod === 'Day') {
      xTitle = 'Hours';
      labels = ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM', '7 PM', '9 PM'];
      baseTotal = [24, 38, 46, 41, 55, 62, 48];
      baseCompleted = [18, 29, 36, 33, 44, 51, 39];
      baseRejected = [2, 3, 4, 3, 5, 4, 3];
      baseCancelled = [1, 1, 2, 1, 2, 2, 1];
    } else if (this.orderTrendPeriod === 'Year') {
      xTitle = 'Months';
      labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      baseTotal = [6420, 6840, 7110, 7380, 7690, 7316];
      baseCompleted = [5280, 5640, 5890, 6120, 6390, 6080];
      baseRejected = [510, 540, 560, 585, 610, 570];
      baseCancelled = [210, 225, 240, 235, 250, 230];
    } else {
      xTitle = 'Dates';
      labels = ['1', '2', '3', '4', '5', '6', '7'];
      baseTotal = [262, 251, 276, 188, 324, 314, 204];
      baseCompleted = [184, 179, 198, 138, 232, 236, 148];
      baseRejected = [66, 65, 70, 46, 84, 65, 51];
      baseCancelled = [9, 6, 7, 4, 8, 11, 5];
    }

    const total = baseTotal.map(scale);
    const completed = baseCompleted.map(scale);
    const rejected = baseRejected.map(scale);
    const cancelled = baseCancelled.map((v) => Math.max(0, Math.round(v * f * yearShift * monthShift)));

    this.orderSeriesSnapshot = { labels, total, completed, rejected, cancelled };

    this.orderTrendChart = {
      series: [
        { name: 'Total Orders', data: total },
        { name: 'Completed', data: completed },
        { name: 'Rejected', data: rejected },
        { name: 'Cancelled', data: cancelled },
      ],
      chart: {
        height: 265,
        type: 'line',
        toolbar: { show: false },
        fontFamily: 'Poppins, sans-serif',
        zoom: { enabled: false },
      },
      colors: ['#0351bd', '#10b981', '#ef4444', '#64748b'],
      stroke: {
        curve: 'straight',
        width: [2.25, 2, 2, 1.75],
        dashArray: [0, 5, 5, 4],
      },
      dataLabels: { enabled: false },
      markers: {
        size: 3.5,
        strokeWidth: 1.5,
        hover: { size: 5 },
      },
      xaxis: {
        categories: labels,
        title: { text: xTitle, style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: { style: { colors: '#64748b', fontSize: '11px' } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        title: { text: 'Orders', style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: {
          formatter: (val: number) => Math.round(val).toLocaleString(),
          style: { colors: '#64748b', fontSize: '11px' },
        },
      },
      grid: { borderColor: '#f1f5f9', strokeDashArray: 3 },
      legend: {
        position: 'bottom',
        horizontalAlign: 'center',
        fontSize: '11px',
      },
      tooltip: {
        shared: true,
        intersect: false,
      },
    };
  }

  initRejectedTrendChart(): void {
    const f = this.branchFactor;
    const yearShift = this.rejectedTrendYear === '2025' ? 0.9 : 1.0;
    const monthShift = 0.93 + ((Number(this.rejectedTrendMonthIndex) % 4) * 0.04);
    const scale = (v: number) => Math.max(1, Math.round(v * f * yearShift * monthShift));

    let labels: string[];
    let baseRejected: number[];
    let xTitle = 'Dates';

    if (this.rejectedTrendPeriod === 'Day') {
      xTitle = 'Hours';
      labels = ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM', '7 PM', '9 PM'];
      baseRejected = [2, 4, 6, 3, 8, 7, 4];
    } else if (this.rejectedTrendPeriod === 'Year') {
      xTitle = 'Months';
      labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      baseRejected = [190, 215, 205, 240, 265, 228];
    } else {
      xTitle = 'Dates';
      labels = ['1', '2', '3', '4', '5', '6', '7'];
      baseRejected = [24, 26, 29, 15, 46, 41, 12];
    }

    const rejected = baseRejected.map(scale);
    this.rejectedSeriesSnapshot = { labels, rejected };

    this.rejectedTrendChart = {
      series: [{ name: 'Rejected Orders', data: rejected }],
      chart: {
        height: 265,
        type: 'area',
        toolbar: { show: false },
        fontFamily: 'Poppins, sans-serif',
        zoom: { enabled: false },
      },
      colors: ['#ef4444'],
      stroke: {
        curve: 'straight',
        width: 2.5,
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.32,
          opacityTo: 0.04,
          stops: [0, 95, 100],
        },
      },
      dataLabels: { enabled: false },
      markers: {
        size: 3.5,
        colors: ['#ffffff'],
        strokeColors: '#ef4444',
        strokeWidth: 2,
        hover: { size: 5 },
      },
      xaxis: {
        categories: labels,
        title: { text: xTitle, style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: { style: { colors: '#64748b', fontSize: '11px' } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        min: 0,
        title: { text: 'Orders', style: { color: '#64748b', fontSize: '10.5px', fontWeight: 600 } },
        labels: {
          formatter: (val: number) => Math.round(val).toLocaleString(),
          style: { colors: '#64748b', fontSize: '11px' },
        },
      },
      grid: { borderColor: '#f1f5f9', strokeDashArray: 3 },
      tooltip: {
        y: { formatter: (val: number) => `${val} Rejected Orders` },
      },
    };
  }

  exportOrderTrendCsv(): void {
    const { labels, total, completed, rejected, cancelled } = this.orderSeriesSnapshot;
    const headers = ['Period', 'Total Orders', 'Completed', 'Rejected', 'Cancelled'];
    const rows = labels.map((label, idx) => [label, total[idx], completed[idx], rejected[idx], cancelled[idx]].join(','));
    this.downloadCsv(`rainbow-order-trend-${this.orderTrendYear}.csv`, [headers.join(','), ...rows].join('\n'));
  }

  exportRejectedTrendCsv(): void {
    const { labels, rejected } = this.rejectedSeriesSnapshot;
    const headers = ['Period', 'Rejected Orders'];
    const rows = labels.map((label, idx) => [label, rejected[idx]].join(','));
    this.downloadCsv(`rainbow-rejected-order-trend-${this.rejectedTrendYear}.csv`, [headers.join(','), ...rows].join('\n'));
  }

  private downloadCsv(filename: string, csvBody: string): void {
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /* ========================================================
     Image-Backed Order HeatMap Interactions
     ======================================================== */

  syncMapToSelectedBranch(): void {
    if (this.selectedBranchId === 'all') {
      this.focusRegion('all');
      return;
    }
    const id = this.selectedBranchId.toUpperCase();
    if (id === 'SKP-01') {
      this.focusRegion('sheikhupura');
    } else {
      this.focusRegion('lahore');
    }
  }

  focusRegion(region: 'all' | 'lahore' | 'sheikhupura'): void {
    this.mapFocusRegion = region;
    if (region === 'lahore') {
      this.mapZoomScale = 1.6;
      this.applyPan(-24, -140);
    } else if (region === 'sheikhupura') {
      this.mapZoomScale = 1.6;
      this.applyPan(120, 8);
    } else {
      this.mapZoomScale = 1;
      this.mapPanX = 0;
      this.mapPanY = -68;
    }
    this.updateHeatMapHotspots();
  }

  focusHotspot(spot: MapHotspot, event: MouseEvent): void {
    event.stopPropagation();
    this.activeHotspotId = spot.id;
    if (spot.city === 'Sheikhupura') {
      this.focusRegion('sheikhupura');
    } else if (spot.city === 'Lahore') {
      this.focusRegion('lahore');
    }
  }

  zoomIn(): void {
    if (this.mapZoomScale < 2.2) {
      this.mapZoomScale = +(Math.min(2.2, this.mapZoomScale + 0.3)).toFixed(2);
      this.applyPan(this.mapPanX, this.mapPanY);
      this.updateHeatMapHotspots();
    }
  }

  zoomOut(): void {
    if (this.mapZoomScale > 1) {
      this.mapZoomScale = +(Math.max(1, this.mapZoomScale - 0.3)).toFixed(2);
      if (this.mapZoomScale <= 1.1) {
        this.mapFocusRegion = 'all';
      }
      this.applyPan(this.mapPanX, this.mapPanY);
      this.updateHeatMapHotspots();
    }
  }

  onMapPointerDown(event: MouseEvent): void {
    this.isDraggingMap = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragOriginX = this.mapPanX;
    this.dragOriginY = this.mapPanY;
  }

  onMapTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return;
    this.isDraggingMap = true;
    this.dragStartX = event.touches[0].clientX;
    this.dragStartY = event.touches[0].clientY;
    this.dragOriginX = this.mapPanX;
    this.dragOriginY = this.mapPanY;
  }

  onMapTouchMove(event: TouchEvent): void {
    if (!this.isDraggingMap || event.touches.length !== 1) return;
    event.preventDefault();
    this.applyPan(
      this.dragOriginX + (event.touches[0].clientX - this.dragStartX),
      this.dragOriginY + (event.touches[0].clientY - this.dragStartY)
    );
  }

  onMapTouchEnd(): void {
    this.isDraggingMap = false;
  }

  onMapWheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.deltaY < 0) {
      this.zoomIn();
    } else {
      this.zoomOut();
    }
  }

  private applyPan(nextX: number, nextY: number): void {
    const maxPanX = Math.round(140 * this.mapZoomScale);
    const maxPanY = Math.round(230 * this.mapZoomScale);
    this.mapPanX = Math.max(-maxPanX, Math.min(maxPanX, nextX));
    this.mapPanY = Math.max(-maxPanY, Math.min(maxPanY, nextY));
  }

  updateHeatMapHotspots(): void {
    const monthMult = 0.9 + ((Number(this.heatMapMonthIndex) % 5) * 0.05);
    const f = this.selectedBranchId !== 'all' ? 0.35 : 1;

    if (this.mapZoomScale <= 1.25) {
      this.mapHotspots = [
        {
          id: 'lahore-hub',
          name: 'Lahore Metro Hub',
          city: 'Lahore',
          xPct: 55,
          yPct: 65,
          orders: Math.round(1755 * monthMult * f),
          branchesCount: 2,
          auraSize: 82,
        },
        {
          id: 'sheikhupura-hub',
          name: 'Sheikhupura Outlet',
          city: 'Sheikhupura',
          xPct: 19,
          yPct: 50,
          orders: Math.round(340 * monthMult * f),
          branchesCount: 1,
          auraSize: 56,
        },
      ];
    } else {
      this.mapHotspots = [
        {
          id: 'branch-cnr',
          name: 'Canal Road Superstore',
          city: 'Lahore',
          xPct: 52,
          yPct: 66,
          orders: Math.round(780 * monthMult * f),
          branchesCount: 1,
          auraSize: 64,
        },
        {
          id: 'branch-val',
          name: 'Valencia Town Branch',
          city: 'Lahore',
          xPct: 48,
          yPct: 74,
          orders: Math.round(975 * monthMult * f),
          branchesCount: 1,
          auraSize: 70,
        },
        {
          id: 'branch-skp',
          name: 'Sheikhupura Branch',
          city: 'Sheikhupura',
          xPct: 19,
          yPct: 50,
          orders: Math.round(340 * monthMult * f),
          branchesCount: 1,
          auraSize: 52,
        },
      ];
    }
  }
}
