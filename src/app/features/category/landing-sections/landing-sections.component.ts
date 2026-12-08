import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalModule, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { confirmAction } from '@shared/utils/confirmation';
import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { BRANDS, MASTER_CATEGORIES } from '../data';
import { ProductList, RAINBOW_SUPERSTORE_BRANCHES } from '../../products/data';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';

interface LandingSection {
  id: string;
  categoryId: string;
  displayName: string;
}

export interface HomeFeatureBanner {
  id: string;
  title: string;
  imageUrl: string;
  priority: number;
  linkType: 'none' | 'Item' | 'Brand' | 'Category';
  linkTarget: string;
  linkItem?: string;
  linkBrand?: string;
  linkCategory?: string;
  branches?: string;
  city?: string;
  language?: string;
  active: boolean;
}

const STORAGE_KEY = 'rainbow-landing-product-sections';
const BANNER_STORAGE_KEY = 'rainbow-home-feature-banners';
const DEFAULT_SECTIONS: LandingSection[] = [
  { id: 'monthly-deals', categoryId: 'all', displayName: 'Monthly Special Deals' },
  { id: 'fresh-farm', categoryId: 'CAT-03', displayName: 'Fresh From Farm' },
  { id: 'rainbow-finds', categoryId: 'all', displayName: 'Rainbow Finds' },
  { id: 'frozen-food', categoryId: 'CAT-20', displayName: 'Frozen Food Section' },
  { id: 'price-drops', categoryId: 'all', displayName: 'Price Drops' },
];

const BANNER_GALLERY_OPTIONS = [
  { label: 'Fresh Grocery Assortment', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&h=240&fit=crop&q=80' },
  { label: 'Frozen & BBQ Range', url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=240&fit=crop&q=80' },
  { label: 'Smart Store Deals', url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=240&fit=crop&q=80' },
  { label: 'Health & Beauty Care', url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=240&fit=crop&q=80' },
  { label: 'Back to School', url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&h=240&fit=crop&q=80' },
  { label: 'Bakery & Snacks', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&h=240&fit=crop&q=80' },
];

const DEFAULT_BANNERS: HomeFeatureBanner[] = [
  {
    id: 'BNR-01',
    title: 'Own Brand Products - Everyday Lowest Prices',
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&h=240&fit=crop&q=80',
    priority: 1,
    linkType: 'Brand',
    linkTarget: 'RAINBOW',
    active: true,
  },
  {
    id: 'BNR-02',
    title: 'Smart Solutions & Appliances Have Arrived',
    imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=240&fit=crop&q=80',
    priority: 97,
    linkType: 'none',
    linkTarget: '',
    active: true,
  },
  {
    id: 'BNR-03',
    title: 'Back to School Superstore Collection',
    imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&h=240&fit=crop&q=80',
    priority: 101,
    linkType: 'Category',
    linkTarget: 'BACK TO SCHOOL',
    active: false,
  },
  {
    id: 'BNR-04',
    title: 'Frozen Food & Quick Meals Selection',
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=240&fit=crop&q=80',
    priority: 12,
    linkType: 'Category',
    linkTarget: 'Frozen Food',
    active: true,
  },
  {
    id: 'BNR-05',
    title: 'Health & Beauty Care Essentials',
    imageUrl: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=240&fit=crop&q=80',
    priority: 20,
    linkType: 'Category',
    linkTarget: 'HEALTH & BEAUTY',
    active: true,
  },
];

@Component({
  selector: 'app-landing-sections',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, NgbModalModule, NgbPaginationModule, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './landing-sections.component.html',
  styleUrl: './landing-sections.component.scss',
})
export class LandingSectionsComponent {
  private modalService = inject(NgbModal);
  title = 'LANDING PAGE SECTIONS';
  categories = MASTER_CATEGORIES;
  brands = BRANDS;

  // Home Feature Banners state
  banners: HomeFeatureBanner[] = this.loadBanners();
  bannerSearch = '';
  bannerPageSize = 10;
  bannerPage = 1;
  bannerSortAsc = true;
  bannerModalMode: 'add' | 'edit' = 'add';
  showBannerGallery = false;
  selectedBannerFileName = '';
  bannerImageWarning = '';
  bannerGalleryOptions = BANNER_GALLERY_OPTIONS;
  bannerForm: HomeFeatureBanner = this.createEmptyBannerForm();

  bannerPageSizeOptions: ThemedSelectOption[] = [
    { value: 10, label: '10' },
    { value: 20, label: '20' },
    { value: 50, label: '50' },
  ];

  bannerLinkTypeOptions: ThemedSelectOption[] = [
    { value: 'none', label: 'No Link (Banner Only)' },
    { value: 'Brand', label: 'Brand' },
    { value: 'Category', label: 'Category' },
  ];

  bannerLinkItemOptions: ThemedSelectOption[] = [
    { value: '', label: 'Select Item' },
    ...ProductList.map(p => ({ value: p.name, label: p.name })),
  ];

  bannerLinkBrandOptions: ThemedSelectOption[] = [
    { value: '', label: 'Select Brand Name' },
    ...Array.from(new Set(['RAINBOW', ...BRANDS.map(b => b.name)])).map(name => ({ value: name, label: name })),
  ];

  bannerLinkCategoryOptions: ThemedSelectOption[] = [
    { value: '', label: 'Select Category' },
    ...Array.from(new Set([...MASTER_CATEGORIES.map(c => c.name), 'HEALTH & BEAUTY', 'BACK TO SCHOOL'])).map(name => ({ value: name, label: name })),
  ];

  bannerBranchOptions: ThemedSelectOption[] = [
    { value: '', label: 'Select Branches' },
    { value: 'All Branches', label: 'All Branches' },
    ...RAINBOW_SUPERSTORE_BRANCHES.map(b => ({ value: b.name, label: b.name })),
  ];

  bannerCityOptions: ThemedSelectOption[] = [
    { value: '', label: 'Please Select City' },
    { value: 'All Cities', label: 'All Cities' },
    { value: 'Karachi', label: 'Karachi' },
    { value: 'Lahore', label: 'Lahore' },
    { value: 'Islamabad', label: 'Islamabad' },
    { value: 'Rawalpindi', label: 'Rawalpindi' },
  ];

  bannerLanguageOptions: ThemedSelectOption[] = [
    { value: '', label: 'Select Languages' },
    { value: 'English', label: 'English' },
    { value: 'Urdu', label: 'Urdu' },
    { value: 'English & Urdu', label: 'English & Urdu' },
  ];

  get filteredBanners(): HomeFeatureBanner[] {
    const term = this.bannerSearch.trim().toLowerCase();
    const list = this.banners.filter(b => {
      if (!term) return true;
      return (
        b.title.toLowerCase().includes(term) ||
        b.linkType.toLowerCase().includes(term) ||
        b.linkTarget.toLowerCase().includes(term) ||
        String(b.priority).includes(term)
      );
    });
    return [...list].sort((a, b) => this.bannerSortAsc ? a.priority - b.priority : b.priority - a.priority);
  }

  get paginatedBanners(): HomeFeatureBanner[] {
    const start = (this.bannerPage - 1) * this.bannerPageSize;
    return this.filteredBanners.slice(start, start + this.bannerPageSize);
  }

  get bannerEndIndex(): number {
    return Math.min(this.bannerPage * this.bannerPageSize, this.filteredBanners.length);
  }

  toggleBannerPrioritySort(): void {
    this.bannerSortAsc = !this.bannerSortAsc;
    this.bannerPage = 1;
  }

  onBannerSearchChange(): void {
    this.bannerPage = 1;
  }

  onBannerPageSizeChange(): void {
    this.bannerPage = 1;
  }

  openAddBannerModal(content: any): void {
    this.bannerModalMode = 'add';
    this.showBannerGallery = false;
    this.selectedBannerFileName = '';
    this.bannerImageWarning = '';
    this.bannerForm = this.createEmptyBannerForm();
    this.modalService.open(content, { size: 'xl', centered: true, scrollable: true, backdrop: 'static' });
  }

  openEditBannerModal(banner: HomeFeatureBanner, content: any): void {
    this.bannerModalMode = 'edit';
    this.showBannerGallery = false;
    this.selectedBannerFileName = '';
    this.bannerImageWarning = '';
    this.bannerForm = {
      ...banner,
      linkItem: banner.linkItem ?? (banner.linkType === 'Item' ? banner.linkTarget : ''),
      linkBrand: banner.linkBrand ?? (banner.linkType === 'Brand' ? banner.linkTarget : ''),
      linkCategory: banner.linkCategory ?? (banner.linkType === 'Category' ? banner.linkTarget : ''),
      branches: banner.branches ?? '',
      city: banner.city ?? '',
      language: banner.language ?? '',
    };
    this.modalService.open(content, { size: 'xl', centered: true, scrollable: true, backdrop: 'static' });
  }

  onBannerFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedBannerFileName = file.name;
    this.bannerImageWarning = file.size > 300 * 1024
      ? 'Selected file exceeds 300 KB. Recommended size should be less than and equal to 300 KB.'
      : '';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.bannerForm.imageUrl = reader.result;
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  selectBannerGalleryImage(url: string, label: string): void {
    this.bannerForm.imageUrl = url;
    this.selectedBannerFileName = `${label} (Gallery)`;
    this.bannerImageWarning = '';
    this.showBannerGallery = false;
  }

  toggleBannerActive(banner: HomeFeatureBanner): void {
    banner.active = !banner.active;
    this.persistBanners();
  }

  async deleteBanner(banner: HomeFeatureBanner): Promise<void> {
    if (await confirmAction(`Are you sure you want to delete banner "${banner.title}"?`)) {
      this.banners = this.banners.filter(b => b.id !== banner.id);
      this.persistBanners();
      await showSaveSuccess('Feature banner removed.');
    }
  }

  async saveBanner(modal: any): Promise<void> {
    if (!this.bannerForm.imageUrl.trim()) {
      await showSaveValidation('Please upload or provide an App/Web Banner Image.');
      return;
    }

    const itemTarget = (this.bannerForm.linkItem || '').trim();
    const brandTarget = (this.bannerForm.linkBrand || '').trim();
    const categoryTarget = (this.bannerForm.linkCategory || '').trim();

    let resolvedType: HomeFeatureBanner['linkType'] = 'none';
    let resolvedTarget = '';
    if (brandTarget) {
      resolvedType = 'Brand';
      resolvedTarget = brandTarget;
    } else if (categoryTarget) {
      resolvedType = 'Category';
      resolvedTarget = categoryTarget;
    } else if (itemTarget) {
      resolvedType = 'Item';
      resolvedTarget = itemTarget;
    }

    const cleanTitle = (this.bannerForm.title || '').trim() || (resolvedTarget ? `${resolvedTarget} Feature Banner` : 'Promotional Feature Banner');

    const payload: HomeFeatureBanner = {
      ...this.bannerForm,
      title: cleanTitle,
      imageUrl: this.bannerForm.imageUrl.trim(),
      priority: Number(this.bannerForm.priority) || 1,
      linkType: resolvedType,
      linkTarget: resolvedTarget,
      linkItem: itemTarget,
      linkBrand: brandTarget,
      linkCategory: categoryTarget,
    };

    if (this.bannerModalMode === 'add') {
      payload.id = `BNR-${Date.now().toString().slice(-4)}`;
      this.banners = [payload, ...this.banners];
    } else {
      const idx = this.banners.findIndex(b => b.id === payload.id);
      if (idx > -1) {
        this.banners[idx] = payload;
        this.banners = [...this.banners];
      }
    }

    this.persistBanners();
    modal.close();
    await showSaveSuccess(this.bannerModalMode === 'add' ? 'Feature banner added successfully.' : 'Feature banner updated successfully.');
  }

  private createEmptyBannerForm(): HomeFeatureBanner {
    return {
      id: '',
      title: '',
      imageUrl: BANNER_GALLERY_OPTIONS[0].url,
      priority: 1,
      linkType: 'none',
      linkTarget: '',
      linkItem: '',
      linkBrand: '',
      linkCategory: '',
      branches: '',
      city: '',
      language: '',
      active: true,
    };
  }

  private persistBanners(): void {
    try {
      localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(this.banners));
    } catch { /* ignore storage quota errors */ }
  }

  private loadBanners(): HomeFeatureBanner[] {
    try {
      const stored = JSON.parse(localStorage.getItem(BANNER_STORAGE_KEY) || 'null');
      if (Array.isArray(stored) && stored.length > 0) {
        return stored;
      }
    } catch { /* fallback to defaults */ }
    return DEFAULT_BANNERS.map(b => ({ ...b }));
  }
  get categoryOptions(): ThemedSelectOption[] {
    return [{ value: 'all', label: 'All categories' }, ...this.categories.map(category => ({ value: category.id, label: category.name }))];
  }
  get newCategoryOptions(): ThemedSelectOption[] {
    return [{ value: '', label: 'Select category' }, ...this.categoryOptions];
  }
  sections: LandingSection[] = this.loadSections();
  private savedSnapshot = JSON.stringify(this.sections);
  newCategoryId = '';
  newDisplayName = '';
  message = '';
  error = '';

  get isDirty(): boolean {
    return JSON.stringify(this.sections) !== this.savedSnapshot;
  }

  discardChanges(): void {
    this.sections = JSON.parse(this.savedSnapshot) as LandingSection[];
    this.error = '';
    this.message = '';
  }

  moveSection(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (target < 0 || target >= this.sections.length) return;
    moveItemInArray(this.sections, index, target);
    this.message = '';
  }

  getCategoryName(id: string): string {
    return id === 'all' ? 'All categories' : this.categories.find(category => category.id === id)?.name || 'Unknown category';
  }

  onNewCategoryChange(): void {
    if (!this.newDisplayName.trim() && this.newCategoryId) {
      this.newDisplayName = this.getCategoryName(this.newCategoryId);
    }
  }

  addSection(): void {
    const name = this.newDisplayName.trim();
    if (!this.newCategoryId || !name) {
      this.error = 'Select a category and enter a display name.';
      return;
    }
    this.sections = [...this.sections, { id: `section-${Date.now()}`, categoryId: this.newCategoryId, displayName: name }];
    this.newCategoryId = '';
    this.newDisplayName = '';
    this.error = '';
    this.message = '';
  }

  removeSection(id: string): void {
    this.sections = this.sections.filter(section => section.id !== id);
    this.message = '';
  }

  drop(event: CdkDragDrop<LandingSection[]>): void {
    moveItemInArray(this.sections, event.previousIndex, event.currentIndex);
    this.message = '';
  }

  save(): void {
    if (this.sections.some(section => !section.displayName.trim() || !this.isValidCategory(section.categoryId))) {
      this.error = 'Each section needs a display name and a valid category.';
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sections.map(section => ({
        ...section,
        displayName: section.displayName.trim(),
      }))));
      this.sections = this.sections.map(section => ({ ...section, displayName: section.displayName.trim() }));
      this.savedSnapshot = JSON.stringify(this.sections);
      this.error = '';
      this.message = 'Landing page sections saved in this browser.';
    } catch {
      this.error = 'Could not save changes in this browser.';
    }
  }

  private isValidCategory(id: string): boolean {
    return id === 'all' || this.categories.some(category => category.id === id);
  }

  private loadSections(): LandingSection[] {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(stored) && stored.every(item =>
        typeof item.id === 'string' && typeof item.displayName === 'string' &&
        typeof item.categoryId === 'string' && this.isValidCategory(item.categoryId))) {
        return stored;
      }
    } catch { /* Use the default storefront sections. */ }
    return DEFAULT_SECTIONS.map(section => ({ ...section }));
  }
}
