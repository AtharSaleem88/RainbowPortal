import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgbActiveModal, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { MASTER_CATEGORIES, MasterCategory } from '../data';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';
import {
  CATEGORY_ORDER_TYPE_OPTIONS,
  GalleryImageOption,
  generateCategorySeo,
  getCategoryGalleryImages,
} from '../category-form.helpers';

@Component({
  selector: 'app-category-add',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NgbTooltipModule, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './category-add.component.html',
  styles: [`
    .modal-body {
      max-height: calc(100dvh - 140px);
      overflow-y: auto;
    }
    .cat-form-card {
      background: #ffffff;
      border: 1px solid #eaedf1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
    }
    .cursor-pointer {
      cursor: pointer;
    }
    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .cat-input {
      height: 36px;
      border-color: #cbd5e1;
      border-radius: 8px;
      font-size: 12.5px;
      color: #1e293b;
      &:focus {
        border-color: #0351bd;
        box-shadow: 0 0 0 3px rgba(46, 49, 146, 0.09);
      }
    }
    .cat-textarea {
      border-color: #cbd5e1;
      border-radius: 8px;
      font-size: 12.5px;
      color: #1e293b;
      padding: 7px 11px;
      &:focus {
        border-color: #0351bd;
        box-shadow: 0 0 0 3px rgba(46, 49, 146, 0.09);
      }
    }
    .cat-input-group {
      height: 36px;
      .form-control,
      .btn,
      label.btn {
        height: 36px;
        display: inline-flex;
        align-items: center;
        font-size: 12px;
      }
      .form-control {
        border-color: #cbd5e1;
        color: #475569;
      }
    }
    .choose-file-btn {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #334155;
      font-weight: 600;
      &:hover {
        background: #f1f5f9;
        border-color: #94a3b8;
        color: #0f172a;
      }
    }
    .ai-generate-btn {
      background: rgba(37, 170, 225, 0.14);
      border: 1px solid rgba(37, 170, 225, 0.45);
      color: #0e7490;
      font-weight: 600;
      white-space: nowrap;
      transition: all 0.15s ease;
      &:hover {
        background: rgba(37, 170, 225, 0.24);
        border-color: #25aae1;
        color: #0c4a6e;
      }
    }
    .gallery-select-btn {
      border: 1px dashed #25aae1;
      background: rgba(37, 170, 225, 0.08);
      color: #0284c7;
      font-weight: 600;
      white-space: nowrap;
      &:hover {
        background: rgba(37, 170, 225, 0.16);
        color: #0369a1;
      }
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
      gap: 8px;
      padding: 8px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #f8fafc;
    }
    .gallery-thumb-btn {
      border: 2px solid transparent;
      border-radius: 8px;
      padding: 3px;
      background: #ffffff;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: center;
      &.selected, &:hover {
        border-color: #0351bd;
      }
      img {
        width: 100%;
        height: 50px;
        object-fit: cover;
        border-radius: 6px;
        display: block;
      }
    }
    .toggle-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      height: 36px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
    }
  `]
})
export class CategoryAddComponent {
  statusOptions: ThemedSelectOption[] = [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
  ];
  orderTypeOptions: ThemedSelectOption[] = CATEGORY_ORDER_TYPE_OPTIONS;
  galleryImages: GalleryImageOption[] = getCategoryGalleryImages();

  title = 'Create Master Category';
  private router = inject(Router);
  activeModal = inject(NgbActiveModal, { optional: true });
  saving = false;
  showGallery = false;
  selectedFileName = '';
  imageWarning = '';

  cancel(): void {
    if (this.activeModal) {
      this.activeModal.dismiss();
    } else {
      void this.router.navigate(['/category/list']);
    }
  }

  category: Partial<MasterCategory> = {
    id: `CAT-${(MASTER_CATEGORIES.length + 1).toString().padStart(2, '0')}`,
    name: '',
    slug: '',
    skuPrefix: '',
    description: '',
    metaTitle: '',
    metaDescription: '',
    priority: 1,
    orderType: 'Delivery & Take-Away',
    openingTime: '00:00',
    closingTime: '23:59',
    globalDeliveryOnly: false,
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&auto=format&fit=crop&q=80',
    icon: 'solar:box-minimalistic-bold-duotone',
    subCategoryCount: 0,
    totalProducts: 0,
    createdBy: 'Admin'
  };

  onNameChange(): void {
    if (this.category.name) {
      this.category.slug = this.category.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (!this.category.skuPrefix) {
        const words = this.category.name.trim().split(/\s+/);
        if (words.length >= 2) {
          this.category.skuPrefix = words.map(w => w[0]).join('').toUpperCase().slice(0, 4);
        } else {
          this.category.skuPrefix = this.category.name.slice(0, 3).toUpperCase();
        }
      }
    }
  }

  generateAiSeo(): void {
    const seo = generateCategorySeo(this.category.name, this.category.description);
    this.category.metaTitle = seo.metaTitle;
    this.category.metaDescription = seo.metaDescription;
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
        this.category.image = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  selectGalleryImage(item: GalleryImageOption): void {
    this.category.image = item.url;
    this.selectedFileName = `${item.label} (Gallery)`;
    this.imageWarning = '';
    this.showGallery = false;
  }

  async saveCategory(): Promise<void> {
    if (this.saving) return;
    if (!this.category.name?.trim()) {
      void showSaveValidation('Please fill in Name (English).');
      return;
    }

    const words = this.category.name.trim().split(/\s+/);
    const generatedPrefix = words.length >= 2
      ? words.map(w => w[0]).join('').toUpperCase().slice(0, 4)
      : this.category.name.slice(0, 3).toUpperCase();

    const newCat: MasterCategory = {
      id: this.category.id || `CAT-${(MASTER_CATEGORIES.length + 1).toString().padStart(2, '0')}`,
      name: this.category.name.trim(),
      slug: this.category.slug || this.category.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      skuPrefix: (this.category.skuPrefix || generatedPrefix).toUpperCase(),
      description: this.category.description || 'Master supermarket department.',
      metaTitle: this.category.metaTitle || '',
      metaDescription: this.category.metaDescription || '',
      priority: Number(this.category.priority) || 1,
      orderType: this.category.orderType || 'Delivery & Take-Away',
      openingTime: this.category.openingTime || '00:00',
      closingTime: this.category.closingTime || '23:59',
      globalDeliveryOnly: !!this.category.globalDeliveryOnly,
      status: this.category.status as 'Active' | 'Inactive',
      image: this.category.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&auto=format&fit=crop&q=80',
      icon: 'solar:box-minimalistic-bold-duotone',
      subCategoryCount: 0,
      totalProducts: 0,
      createdBy: 'Admin'
    };

    this.saving = true;
    MASTER_CATEGORIES.unshift(newCat);
    if (this.activeModal) {
      this.activeModal.close(newCat);
      await showSaveSuccess('Master category saved successfully.');
      return;
    }
    await showSaveSuccess('Master category saved successfully.');
    this.router.navigate(['/category/list']);
  }
}

export { CategoryAddComponent as CategoryAdd };
