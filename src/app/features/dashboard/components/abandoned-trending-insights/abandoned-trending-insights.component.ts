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
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { TRENDING_ITEMS, TrendingItem } from '../../data';

interface AbandonedSpot {
  id: string;
  zone: string;
  city: string;
  xPct: number;
  yPct: number;
  carts: number;
  auraSize: number;
}

interface SearchTermRow {
  term: string;
  count: number;
}

@Component({
  selector: 'app-dashboard-abandoned-trending-insights',
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule, NgbTooltipModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './abandoned-trending-insights.component.html',
  styleUrl: './abandoned-trending-insights.component.scss',
})
export class AbandonedTrendingInsightsComponent implements OnInit, OnChanges {
  @Input() selectedBranchId: string = 'all';
  @Input() refreshTrigger: number = 0;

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

  private readonly baseSearchTerms: SearchTermRow[] = [
    { term: 'Coffee', count: 27013 },
    { term: 'Noodles', count: 26022 },
    { term: 'Chicken', count: 25467 },
    { term: 'Cheese', count: 24743 },
    { term: 'Bread', count: 23362 },
    { term: 'Soap', count: 21597 },
    { term: 'Rice', count: 21483 },
    { term: 'Milk', count: 19840 },
    { term: 'Cooking Oil', count: 18420 },
    { term: 'Sugar', count: 16950 },
  ];

  // Collapse & Expand State
  expandedCard: 'abandonedMap' | 'trendingItems' | 'searchTerms' | null = null;
  refreshingCard: 'abandonedMap' | 'trendingItems' | 'searchTerms' | null = null;

  abandonedMapCollapsed = false;
  trendingCollapsed = false;
  searchTermsCollapsed = false;

  // Abandoned Heatmap State
  abandonedMapMonthIndex = 11;
  mapZone: 'all' | 'nazimabad' = 'all';
  mapZoomScale = 1;
  mapPanX = 0;
  mapPanY = 0;
  activeSpotId: string | null = null;
  isDraggingMap = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginX = 0;
  private dragOriginY = 0;
  abandonedSpots: AbandonedSpot[] = [];

  // Trending Items State
  trendingMonthIndex = 11;
  trendingItemsList: TrendingItem[] = [];

  // Most Search Terms State
  searchFilter = '';
  searchTermsList: SearchTermRow[] = [];

  get mapTransform(): string {
    return `translate(calc(-50% + ${this.mapPanX}px), calc(-50% + ${this.mapPanY}px)) scale(${this.mapZoomScale})`;
  }

  get filteredSearchTerms(): SearchTermRow[] {
    const q = this.searchFilter.trim().toLowerCase();
    if (!q) return this.searchTermsList;
    return this.searchTermsList.filter((item) => item.term.toLowerCase().includes(q));
  }

  ngOnInit(): void {
    this.updateAbandonedSpots();
    this.updateTrendingItems();
    this.updateSearchTerms();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['selectedBranchId'] && !changes['selectedBranchId'].firstChange) ||
        (changes['refreshTrigger'] && !changes['refreshTrigger'].firstChange)) {
      this.updateAbandonedSpots();
      this.updateTrendingItems();
      this.updateSearchTerms();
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
    return this.selectedBranchId !== 'all' ? 0.16 : 1.0;
  }

  toggleExpand(card: 'abandonedMap' | 'trendingItems' | 'searchTerms'): void {
    this.expandedCard = this.expandedCard === card ? null : card;
  }

  refreshCard(card: 'abandonedMap' | 'trendingItems' | 'searchTerms'): void {
    this.refreshingCard = card;
    if (card === 'abandonedMap') {
      this.updateAbandonedSpots();
    } else if (card === 'trendingItems') {
      this.updateTrendingItems();
    } else {
      this.updateSearchTerms();
    }
    setTimeout(() => {
      if (this.refreshingCard === card) {
        this.refreshingCard = null;
      }
    }, 600);
  }

  focusZone(zone: 'all' | 'nazimabad'): void {
    this.mapZone = zone;
    if (zone === 'nazimabad') {
      this.mapZoomScale = 1.45;
      this.applyPan(-35, 10);
    } else {
      this.mapZoomScale = 1;
      this.mapPanX = 0;
      this.mapPanY = 0;
    }
  }

  focusSpot(spot: AbandonedSpot, event: MouseEvent): void {
    event.stopPropagation();
    this.activeSpotId = spot.id;
  }

  zoomIn(): void {
    if (this.mapZoomScale < 2) {
      this.mapZoomScale = +(Math.min(2, this.mapZoomScale + 0.25)).toFixed(2);
      this.applyPan(this.mapPanX, this.mapPanY);
    }
  }

  zoomOut(): void {
    if (this.mapZoomScale > 1) {
      this.mapZoomScale = +(Math.max(1, this.mapZoomScale - 0.25)).toFixed(2);
      if (this.mapZoomScale <= 1.05) {
        this.mapZone = 'all';
      }
      this.applyPan(this.mapPanX, this.mapPanY);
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
    const maxPanX = Math.round(90 * this.mapZoomScale);
    const maxPanY = Math.round(70 * this.mapZoomScale);
    this.mapPanX = Math.max(-maxPanX, Math.min(maxPanX, nextX));
    this.mapPanY = Math.max(-maxPanY, Math.min(maxPanY, nextY));
  }

  updateAbandonedSpots(): void {
    const monthMult = 0.9 + ((Number(this.abandonedMapMonthIndex) % 5) * 0.05);
    const f = this.branchFactor;
    const scale = (v: number) => Math.max(1, Math.round(v * monthMult * f));

    this.abandonedSpots = [
      { id: 'spot-nnz', zone: 'North Nazimabad Block H', city: 'Karachi', xPct: 62, yPct: 26, carts: scale(11), auraSize: 64 },
      { id: 'spot-nzm', zone: 'Nazimabad Central', city: 'Karachi', xPct: 50, yPct: 58, carts: scale(9), auraSize: 58 },
      { id: 'spot-mmd', zone: 'Mominabad Sector', city: 'Karachi', xPct: 27, yPct: 41, carts: scale(5), auraSize: 48 },
      { id: 'spot-lqt', zone: 'Liaquatabad Corridor', city: 'Karachi', xPct: 74, yPct: 71, carts: scale(7), auraSize: 52 },
    ];
  }

  updateTrendingItems(): void {
    const monthMult = 0.88 + ((Number(this.trendingMonthIndex) % 5) * 0.05);
    const f = this.branchFactor;
    this.trendingItemsList = TRENDING_ITEMS.map((item) => ({
      ...item,
      orderedCount: Math.max(1, Math.round(item.orderedCount * monthMult * f)),
    }));
  }

  updateSearchTerms(): void {
    const f = this.branchFactor;
    this.searchTermsList = this.baseSearchTerms.map((row) => ({
      ...row,
      count: Math.max(10, Math.round(row.count * f)),
    }));
  }
}
