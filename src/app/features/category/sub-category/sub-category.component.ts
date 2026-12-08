import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgbModal, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { MASTER_CATEGORIES, SUB_CATEGORIES, SubCategory, SubCategoryDays, MasterCategory } from '../data';
import { SubCategoryMetricsComponent } from './components/sub-category-metrics/sub-category-metrics.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';
import {
  CATEGORY_ORDER_TYPE_OPTIONS,
  GalleryImageOption,
  generateCategorySeo,
  getCategoryGalleryImages,
} from '../category-form.helpers';

@Component({
  selector: 'app-sub-category',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    FormsModule,
    RouterLink,
    NgbModalModule,
    NgbPaginationModule,
    NgbTooltipModule,
    ThemedSelectComponent,
    SubCategoryMetricsComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './sub-category.component.html',
  styleUrl: './sub-category.component.scss',
})
export class SubCategoryComponent implements OnInit {
  pageSizeOptions: ThemedSelectOption[] = [10, 20, 50].map(size => ({ value: size, label: `${size} / pg` }));
  sortOptions: ThemedSelectOption[] = [
    { value: 'skus_desc', label: 'Products: High to Low' },
    { value: 'skus_asc', label: 'Products: Low to High' },
    { value: 'name_asc', label: 'Name: A to Z' },
  ];
  statusOptions: ThemedSelectOption[] = [
    { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' },
  ];
  orderTypeOptions: ThemedSelectOption[] = CATEGORY_ORDER_TYPE_OPTIONS;
  galleryImages: GalleryImageOption[] = getCategoryGalleryImages();
  readonly weekDays: Array<{ key: keyof SubCategoryDays; label: string }> = [
    { key: 'sunday', label: 'Sunday' },
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
  ];
  get categoryOptions(): ThemedSelectOption[] {
    return this.masterCategories.map(category => ({ value: category.id, label: category.name }));
  }
  get categoryFilterOptions(): ThemedSelectOption[] {
    return [{ value: 'all', label: 'All Master Categories (20)' }, ...this.masterCategories.map(category => ({ value: category.id, label: `${category.name} (${category.subCategoryCount})` }))];
  }
  title = 'Sub Categories';
  private route = inject(ActivatedRoute);
  private modalService = inject(NgbModal);

  masterCategories: MasterCategory[] = MASTER_CATEGORIES;
  allSubCategories: SubCategory[] = SUB_CATEGORIES;
  
  // Responsive row expand state (mobile child rows)
  expandedRowIds = new Set<string>();

  toggleRowExpand(id: string): void {
    if (this.expandedRowIds.has(id)) {
      this.expandedRowIds.delete(id);
    } else {
      this.expandedRowIds.add(id);
    }
  }

  isRowExpanded(id: string): boolean {
    return this.expandedRowIds.has(id);
  }

  selectedCategoryId: string = 'all';
  searchTerm: string = '';
  statusFilter: 'all' | 'active' | 'inactive' = 'all';
  sortBy: 'skus_desc' | 'skus_asc' | 'name_asc' = 'skus_desc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Toast
  toastMessage: string | null = null;

  // Add/Edit SubCategory Model
  modalMode: 'add' | 'edit' = 'add';
  showGallery = false;
  selectedFileName = '';
  imageWarning = '';
  subCategoryForm: Partial<SubCategory> & { activeDays: SubCategoryDays } = {
    name: '',
    parentCategoryId: 'CAT-02',
    status: 'Active',
    description: '',
    metaTitle: '',
    metaDescription: '',
    priority: 1,
    orderType: 'Delivery & Take-Away',
    availableFrom: '00:00',
    availableTo: '23:59',
    appOnly: false,
    customLabel: '',
    activeDays: this.createDefaultDays(),
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=160&auto=format&fit=crop&q=80'
  };

  private createDefaultDays(): SubCategoryDays {
    return {
      sunday: true,
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: true,
    };
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['category']) {
        this.selectedCategoryId = params['category'];
      }
    });
  }

  get totalProducts(): number {
    return this.allSubCategories.reduce((acc, sub) => acc + (sub.totalProducts || 0), 0);
  }

  get subCategoryCounts() {
    return {
      all: this.allSubCategories.length,
      active: this.allSubCategories.filter(s => s.status === 'Active').length,
      inactive: this.allSubCategories.filter(s => s.status === 'Inactive').length
    };
  }

  get activeSubCount(): number {
    return this.allSubCategories.filter(s => s.status === 'Active').length;
  }

  get filteredSubCategories(): SubCategory[] {
    const term = this.searchTerm.trim().toLowerCase();
    let result = this.allSubCategories.filter(sub => {
      const matchesCategory = this.selectedCategoryId === 'all' || sub.parentCategoryId === this.selectedCategoryId;
      const matchesSearch = !term ||
        sub.name.toLowerCase().includes(term) ||
        sub.parentCategoryName.toLowerCase().includes(term) ||
        sub.slug.toLowerCase().includes(term);

      const matchesStatus =
        this.statusFilter === 'all' ||
        sub.status.toLowerCase() === this.statusFilter;

      return matchesCategory && matchesSearch && matchesStatus;
    });

    result = [...result].sort((a, b) => {
      if (this.sortBy === 'skus_desc') return (b.totalProducts || 0) - (a.totalProducts || 0);
      if (this.sortBy === 'skus_asc') return (a.totalProducts || 0) - (b.totalProducts || 0);
      if (this.sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }

  get paginatedSubCategories(): SubCategory[] {
    const list = this.filteredSubCategories;
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return list.slice(startIndex, startIndex + this.pageSize);
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredSubCategories.length);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredSubCategories.length / this.pageSize) || 1;
  }

  get isAllSelected(): boolean {
    const visible = this.paginatedSubCategories;
    if (visible.length === 0) return false;
    return visible.every(s => this.selectedIds.has(s.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  // Filter & Search Controls
  setStatusFilter(status: 'all' | 'active' | 'inactive') {
    this.statusFilter = status;
    this.currentPage = 1;
  }

  onCategoryFilterChange() {
    this.currentPage = 1;
  }

  onSearchChange() {
    this.currentPage = 1;
  }

  clearSearch() {
    this.searchTerm = '';
    this.currentPage = 1;
  }

  resetFilters() {
    this.searchTerm = '';
    this.statusFilter = 'all';
    this.selectedCategoryId = 'all';
    this.sortBy = 'skus_desc';
    this.currentPage = 1;
  }

  onSortChange() {
    this.currentPage = 1;
  }

  onPageChange(page: number) {
    this.currentPage = page;
  }

  onPageSizeChange(size: number) {
    this.pageSize = size;
    this.currentPage = 1;
  }

  // Selection Handlers
  toggleSelectAll(event: any) {
    const checked = event.target.checked;
    const visible = this.paginatedSubCategories;
    if (checked) {
      visible.forEach(s => this.selectedIds.add(s.id));
    } else {
      visible.forEach(s => this.selectedIds.delete(s.id));
    }
  }

  toggleSelect(id: string) {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isSelected(id: string): boolean {
    return this.selectedIds.has(id);
  }

  clearSelection() {
    this.selectedIds.clear();
  }

  toggleStatus(sub: SubCategory) {
    sub.status = sub.status === 'Active' ? 'Inactive' : 'Active';
    this.triggerToast(`"${sub.name}" status updated to ${sub.status}`);
  }

  async deleteSubCategory(sub: SubCategory): Promise<void> {
    if (await confirmAction(`Are you sure you want to delete subcategory "${sub.name}"?`)) {
      this.allSubCategories = this.allSubCategories.filter(s => s.id !== sub.id);
      this.triggerToast(`"${sub.name}" deleted successfully`);
    }
  }

  // Modal Handlers
  openAddModal(content: any) {
    this.modalMode = 'add';
    this.showGallery = false;
    this.selectedFileName = '';
    this.imageWarning = '';
    this.subCategoryForm = {
      name: '',
      parentCategoryId: this.selectedCategoryId !== 'all' ? this.selectedCategoryId : 'CAT-02',
      status: 'Active',
      description: '',
      metaTitle: '',
      metaDescription: '',
      priority: 1,
      orderType: 'Delivery & Take-Away',
      availableFrom: '00:00',
      availableTo: '23:59',
      appOnly: false,
      customLabel: '',
      activeDays: this.createDefaultDays(),
      image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=160&auto=format&fit=crop&q=80'
    };
    this.modalService.open(content, { size: 'lg', centered: true, scrollable: true, backdrop: 'static' });
  }

  openEditModal(sub: SubCategory, content: any) {
    this.modalMode = 'edit';
    this.showGallery = false;
    this.selectedFileName = '';
    this.imageWarning = '';
    this.subCategoryForm = {
      id: sub.id,
      name: sub.name,
      parentCategoryId: sub.parentCategoryId,
      status: sub.status,
      description: sub.description || '',
      metaTitle: sub.metaTitle || '',
      metaDescription: sub.metaDescription || '',
      priority: sub.priority ?? 1,
      orderType: sub.orderType || 'Delivery & Take-Away',
      availableFrom: sub.availableFrom || '00:00',
      availableTo: sub.availableTo || '23:59',
      appOnly: !!sub.appOnly,
      customLabel: sub.customLabel || '',
      activeDays: sub.activeDays ? { ...sub.activeDays } : this.createDefaultDays(),
      image: sub.image
    };
    this.modalService.open(content, { size: 'lg', centered: true, scrollable: true, backdrop: 'static' });
  }

  generateAiSeo(): void {
    const seo = generateCategorySeo(this.subCategoryForm.name, this.subCategoryForm.description);
    this.subCategoryForm.metaTitle = seo.metaTitle;
    this.subCategoryForm.metaDescription = seo.metaDescription;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.selectedFileName = file.name;
    this.imageWarning = file.size > 200 * 1024
      ? 'Selected file exceeds 200 KB. Recommended max size is 200 KB (400x400 px).'
      : '';

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.subCategoryForm.image = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  selectGalleryImage(item: GalleryImageOption): void {
    this.subCategoryForm.image = item.url;
    this.selectedFileName = `${item.label} (Gallery)`;
    this.imageWarning = '';
    this.showGallery = false;
  }

  saveSubCategory(modal: any) {
    if (!this.subCategoryForm.name?.trim()) {
      void showSaveValidation('Please enter a subcategory name.');
      return;
    }
    const parentCat = this.masterCategories.find(c => c.id === this.subCategoryForm.parentCategoryId);
    const parentName = parentCat ? parentCat.name : 'Master Department';
    const trimmedName = this.subCategoryForm.name.trim();

    if (this.modalMode === 'add') {
      const newEntry: SubCategory = {
        id: `SUB-${Date.now().toString().slice(-4)}`,
        name: trimmedName,
        slug: trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        parentCategoryId: this.subCategoryForm.parentCategoryId || 'CAT-02',
        parentCategoryName: parentName,
        image: this.subCategoryForm.image || 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=160&auto=format&fit=crop&q=80',
        icon: 'solar:box-bold-duotone',
        subSubCategoryCount: 0,
        totalProducts: 0,
        status: (this.subCategoryForm.status as 'Active' | 'Inactive') || 'Active',
        description: this.subCategoryForm.description || '',
        metaTitle: this.subCategoryForm.metaTitle || '',
        metaDescription: this.subCategoryForm.metaDescription || '',
        priority: Number(this.subCategoryForm.priority) || 1,
        orderType: this.subCategoryForm.orderType || 'Delivery & Take-Away',
        availableFrom: this.subCategoryForm.availableFrom || '00:00',
        availableTo: this.subCategoryForm.availableTo || '23:59',
        appOnly: !!this.subCategoryForm.appOnly,
        customLabel: this.subCategoryForm.customLabel || '',
        activeDays: { ...this.subCategoryForm.activeDays },
      };
      this.allSubCategories.unshift(newEntry);
      void showSaveSuccess(`Subcategory "${newEntry.name}" created successfully`);
    } else {
      const index = this.allSubCategories.findIndex(s => s.id === this.subCategoryForm.id);
      if (index !== -1) {
        this.allSubCategories[index] = {
          ...this.allSubCategories[index],
          name: trimmedName,
          slug: trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          parentCategoryId: this.subCategoryForm.parentCategoryId || this.allSubCategories[index].parentCategoryId,
          parentCategoryName: parentName,
          image: this.subCategoryForm.image || this.allSubCategories[index].image,
          status: (this.subCategoryForm.status as 'Active' | 'Inactive') || 'Active',
          description: this.subCategoryForm.description || '',
          metaTitle: this.subCategoryForm.metaTitle || '',
          metaDescription: this.subCategoryForm.metaDescription || '',
          priority: Number(this.subCategoryForm.priority) || 1,
          orderType: this.subCategoryForm.orderType || 'Delivery & Take-Away',
          availableFrom: this.subCategoryForm.availableFrom || '00:00',
          availableTo: this.subCategoryForm.availableTo || '23:59',
          appOnly: !!this.subCategoryForm.appOnly,
          customLabel: this.subCategoryForm.customLabel || '',
          activeDays: { ...this.subCategoryForm.activeDays },
        };
        void showSaveSuccess(`Subcategory "${trimmedName}" updated successfully`);
      }
    }

    modal.close();
  }

  triggerToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => {
      if (this.toastMessage === msg) this.toastMessage = null;
    }, 3000);
  }

  onImageError(event: any): void {
    event.target.style.display = 'none';
  }
}

export { SubCategoryComponent as SubCategoryList, SubCategoryComponent as SubCategory };
