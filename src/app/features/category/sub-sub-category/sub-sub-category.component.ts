import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgbModal, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { MASTER_CATEGORIES, SUB_CATEGORIES, SUB_SUB_CATEGORIES, SubSubCategory, SubCategory, MasterCategory } from '../data';
import { SubSubCategoryMetricsComponent } from './components/sub-sub-category-metrics/sub-sub-category-metrics.component';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';
import {
  CATEGORY_ORDER_TYPE_OPTIONS,
  GalleryImageOption,
  generateCategorySeo,
  getCategoryGalleryImages,
} from '../category-form.helpers';

@Component({
  selector: 'app-sub-sub-category',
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
    SubSubCategoryMetricsComponent
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './sub-sub-category.component.html',
  styleUrl: './sub-sub-category.component.scss',
})
export class SubSubCategoryComponent implements OnInit {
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
  readonly availableTags = ['Organic', 'Imported', 'Local Farm', 'Pre-Cut & Cleaned', 'Halal Certified'];
  get categoryOptions(): ThemedSelectOption[] {
    return this.masterCategories.map(category => ({ value: category.id, label: category.name }));
  }
  get subCategoryOptions(): ThemedSelectOption[] {
    return this.modalSubCategories.map(category => ({ value: category.id, label: category.name }));
  }
  get subCategoryFilterOptions(): ThemedSelectOption[] {
    return [{ value: 'all', label: 'All Subcategories' }, ...this.subCategories.map(category => ({ value: category.id, label: `${category.name} (${category.parentCategoryName})` }))];
  }
  title = 'Sub-Sub Categories';
  private route = inject(ActivatedRoute);
  private modalService = inject(NgbModal);

  masterCategories: MasterCategory[] = MASTER_CATEGORIES;
  subCategories: SubCategory[] = SUB_CATEGORIES;
  allSubSubCategories: SubSubCategory[] = SUB_SUB_CATEGORIES;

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

  selectedSubCategoryId: string = 'all';
  statusFilter: 'all' | 'active' | 'inactive' = 'all';
  searchTerm: string = '';
  sortBy: 'skus_desc' | 'skus_asc' | 'name_asc' = 'skus_desc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Selection
  selectedIds: Set<string> = new Set<string>();

  // Toast
  toastMessage: string | null = null;

  // Modal Model
  modalMode: 'add' | 'edit' = 'add';
  modalCategoryId: string = 'CAT-01';
  showGallery = false;
  selectedFileName = '';
  imageWarning = '';
  subSubForm: Partial<SubSubCategory> & { tags: string[] } = {
    name: '',
    subCategoryId: 'SUB-01-01',
    status: 'Active',
    metaTitle: '',
    metaDescription: '',
    allDiscountedItems: false,
    priority: 1,
    orderType: 'Delivery & Take-Away',
    image: '',
    tags: [],
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['subcategory']) {
        this.selectedSubCategoryId = params['subcategory'];
      }
    });
  }

  get modalSubCategories(): SubCategory[] {
    return this.subCategories.filter(s => s.parentCategoryId === this.modalCategoryId);
  }

  onModalCategoryChange(): void {
    const subs = this.modalSubCategories;
    this.subSubForm.subCategoryId = subs[0]?.id || '';
  }

  get totalProducts(): number {
    return this.allSubSubCategories.reduce((acc, item) => acc + (item.totalProducts || 0), 0);
  }

  get subSubCategoryCounts() {
    return {
      all: this.allSubSubCategories.length,
      active: this.allSubSubCategories.filter(s => s.status === 'Active').length,
      inactive: this.allSubSubCategories.filter(s => s.status === 'Inactive').length
    };
  }

  get activeSubSubCount(): number {
    return this.allSubSubCategories.filter(s => s.status === 'Active').length;
  }

  get filteredList(): SubSubCategory[] {
    const term = this.searchTerm.trim().toLowerCase();
    let result = this.allSubSubCategories.filter(item => {
      const matchesSub = this.selectedSubCategoryId === 'all' || item.subCategoryId === this.selectedSubCategoryId;
      const matchesSearch = !term ||
        item.name.toLowerCase().includes(term) ||
        item.subCategoryName.toLowerCase().includes(term) ||
        item.slug.toLowerCase().includes(term);

      const matchesStatus =
        this.statusFilter === 'all' ||
        item.status.toLowerCase() === this.statusFilter;

      return matchesSub && matchesSearch && matchesStatus;
    });

    result = [...result].sort((a, b) => {
      if (this.sortBy === 'skus_desc') return (b.totalProducts || 0) - (a.totalProducts || 0);
      if (this.sortBy === 'skus_asc') return (a.totalProducts || 0) - (b.totalProducts || 0);
      if (this.sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }

  get paginatedList(): SubSubCategory[] {
    const list = this.filteredList;
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return list.slice(startIndex, startIndex + this.pageSize);
  }

  get currentEndIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredList.length);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredList.length / this.pageSize) || 1;
  }

  get isAllSelected(): boolean {
    const visible = this.paginatedList;
    if (visible.length === 0) return false;
    return visible.every(i => this.selectedIds.has(i.id));
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  // Filter & Search Controls
  setStatusFilter(status: 'all' | 'active' | 'inactive') {
    this.statusFilter = status;
    this.currentPage = 1;
  }

  onSubCategoryFilterChange() {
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
    this.selectedSubCategoryId = 'all';
    this.sortBy = 'skus_desc';
    this.currentPage = 1;
  }

  onSortChange() {
    this.currentPage = 1;
  }

  onPageChange(page: number) {
    this.currentPage = page;
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
  }

  // Selection
  toggleSelectAll(event: any): void {
    const checked = event.target.checked;
    const visible = this.paginatedList;
    if (checked) {
      visible.forEach(i => this.selectedIds.add(i.id));
    } else {
      visible.forEach(i => this.selectedIds.delete(i.id));
    }
  }

  toggleSelect(id: string): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isSelected(id: string): boolean {
    return this.selectedIds.has(id);
  }

  toggleStatus(item: SubSubCategory) {
    item.status = item.status === 'Active' ? 'Inactive' : 'Active';
    this.triggerToast(`"${item.name}" status updated to ${item.status}`);
  }

  async deleteSubSub(item: SubSubCategory): Promise<void> {
    if (await confirmAction(`Are you sure you want to delete "${item.name}"?`)) {
      this.allSubSubCategories = this.allSubSubCategories.filter(i => i.id !== item.id);
      this.triggerToast(`"${item.name}" deleted successfully`);
    }
  }

  // Modal
  openAddModal(content: any) {
    this.modalMode = 'add';
    this.showGallery = false;
    this.selectedFileName = '';
    this.imageWarning = '';
    if (this.selectedSubCategoryId !== 'all') {
      const sub = this.subCategories.find(s => s.id === this.selectedSubCategoryId);
      this.modalCategoryId = sub?.parentCategoryId || this.masterCategories[0]?.id || 'CAT-01';
      this.subSubForm = {
        name: '',
        subCategoryId: this.selectedSubCategoryId,
        status: 'Active',
        metaTitle: '',
        metaDescription: '',
        allDiscountedItems: false,
        priority: 1,
        orderType: 'Delivery & Take-Away',
        image: '',
        tags: [],
      };
    } else {
      this.modalCategoryId = this.masterCategories[0]?.id || 'CAT-01';
      this.subSubForm = {
        name: '',
        subCategoryId: this.modalSubCategories[0]?.id || '',
        status: 'Active',
        metaTitle: '',
        metaDescription: '',
        allDiscountedItems: false,
        priority: 1,
        orderType: 'Delivery & Take-Away',
        image: '',
        tags: [],
      };
    }
    this.modalService.open(content, { size: 'lg', centered: true, scrollable: true, backdrop: 'static' });
  }

  openEditModal(item: SubSubCategory, content: any) {
    this.modalMode = 'edit';
    this.showGallery = false;
    this.selectedFileName = '';
    this.imageWarning = '';
    const sub = this.subCategories.find(s => s.id === item.subCategoryId);
    this.modalCategoryId = sub?.parentCategoryId || item.parentCategoryId || this.masterCategories[0]?.id || 'CAT-01';
    this.subSubForm = {
      id: item.id,
      name: item.name,
      subCategoryId: item.subCategoryId,
      status: item.status,
      metaTitle: item.metaTitle || '',
      metaDescription: item.metaDescription || '',
      allDiscountedItems: !!item.allDiscountedItems,
      priority: item.priority ?? 1,
      orderType: item.orderType || 'Delivery & Take-Away',
      image: item.image || '',
      tags: [...(item.tags || [])],
    };
    this.modalService.open(content, { size: 'lg', centered: true, scrollable: true, backdrop: 'static' });
  }

  toggleFormTag(tag: string): void {
    const idx = this.subSubForm.tags.indexOf(tag);
    if (idx === -1) {
      this.subSubForm.tags = [...this.subSubForm.tags, tag];
    } else {
      this.subSubForm.tags = this.subSubForm.tags.filter(t => t !== tag);
    }
  }

  generateAiSeo(): void {
    const seo = generateCategorySeo(this.subSubForm.name);
    this.subSubForm.metaTitle = seo.metaTitle;
    this.subSubForm.metaDescription = seo.metaDescription;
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
        this.subSubForm.image = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  selectGalleryImage(item: GalleryImageOption): void {
    this.subSubForm.image = item.url;
    this.selectedFileName = `${item.label} (Gallery)`;
    this.imageWarning = '';
    this.showGallery = false;
  }

  saveSubSub(modal: any) {
    if (!this.subSubForm.name?.trim()) {
      void showSaveValidation('Please enter a sub-sub category name.');
      return;
    }
    const trimmedName = this.subSubForm.name.trim();
    const parentSub = this.subCategories.find(s => s.id === this.subSubForm.subCategoryId);
    const parentSubName = parentSub ? parentSub.name : 'Subcategory';
    const parentCat = this.masterCategories.find(c => c.id === this.modalCategoryId) ||
                      this.masterCategories.find(c => c.id === parentSub?.parentCategoryId);
    const parentCatId = parentCat ? parentCat.id : (parentSub ? parentSub.parentCategoryId : 'CAT-01');
    const parentCatName = parentCat ? parentCat.name : (parentSub ? parentSub.parentCategoryName : 'Master Category');

    if (this.modalMode === 'add') {
      const newEntry: SubSubCategory = {
        id: `SSC-${Date.now().toString().slice(-4)}`,
        name: trimmedName,
        slug: trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        parentCategoryId: parentCatId,
        parentCategoryName: parentCatName,
        subCategoryId: this.subSubForm.subCategoryId || parentSub?.id || 'SUB-01-01',
        subCategoryName: parentSubName,
        tags: [...this.subSubForm.tags],
        totalProducts: 0,
        status: (this.subSubForm.status as 'Active' | 'Inactive') || 'Active',
        metaTitle: this.subSubForm.metaTitle || '',
        metaDescription: this.subSubForm.metaDescription || '',
        allDiscountedItems: !!this.subSubForm.allDiscountedItems,
        priority: Number(this.subSubForm.priority) || 1,
        orderType: this.subSubForm.orderType || 'Delivery & Take-Away',
        image: this.subSubForm.image || '',
      };
      this.allSubSubCategories.unshift(newEntry);
      void showSaveSuccess(`"${newEntry.name}" created successfully`);
    } else {
      const index = this.allSubSubCategories.findIndex(i => i.id === this.subSubForm.id);
      if (index !== -1) {
        this.allSubSubCategories[index] = {
          ...this.allSubSubCategories[index],
          name: trimmedName,
          slug: trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          subCategoryId: this.subSubForm.subCategoryId || this.allSubSubCategories[index].subCategoryId,
          subCategoryName: parentSubName,
          parentCategoryId: parentCatId,
          parentCategoryName: parentCatName,
          tags: [...this.subSubForm.tags],
          status: (this.subSubForm.status as 'Active' | 'Inactive') || 'Active',
          metaTitle: this.subSubForm.metaTitle || '',
          metaDescription: this.subSubForm.metaDescription || '',
          allDiscountedItems: !!this.subSubForm.allDiscountedItems,
          priority: Number(this.subSubForm.priority) || 1,
          orderType: this.subSubForm.orderType || 'Delivery & Take-Away',
          image: this.subSubForm.image || '',
        };
        void showSaveSuccess(`"${trimmedName}" updated successfully`);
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
}

export { SubSubCategoryComponent as SubSubCategoryList, SubSubCategoryComponent as SubSubCategory };
