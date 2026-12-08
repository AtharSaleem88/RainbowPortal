import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgbActiveModal, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { MASTER_CATEGORIES, MasterCategory } from '../data';
import { ThemedSelectComponent, ThemedSelectOption } from '../../products/themed-select/themed-select.component';
import {
  CATEGORY_ORDER_TYPE_OPTIONS,
  GalleryImageOption,
  applyCategoryFormDefaults,
  generateCategorySeo,
  getCategoryGalleryImages,
} from '../category-form.helpers';

@Component({
  selector: 'app-category-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NgbTooltipModule, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './category-edit.component.html',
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
export class CategoryEditComponent implements OnInit {
  statusOptions: ThemedSelectOption[] = [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
  ];
  orderTypeOptions: ThemedSelectOption[] = CATEGORY_ORDER_TYPE_OPTIONS;
  galleryImages: GalleryImageOption[] = getCategoryGalleryImages();

  title = 'Edit Master Category';
  private route = inject(ActivatedRoute);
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

  category: MasterCategory = {
    id: 'CAT-02',
    name: 'Dairy, Bread & Eggs',
    slug: 'dairy-bread-eggs',
    skuPrefix: 'DBE',
    description: 'Fresh milk, farm fresh eggs, artisan bread, butter, cheese and dairy essentials.',
    metaTitle: '',
    metaDescription: '',
    priority: 1,
    orderType: 'Delivery & Take-Away',
    openingTime: '00:00',
    closingTime: '23:59',
    globalDeliveryOnly: false,
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=160&auto=format&fit=crop&q=80',
    icon: 'solar:cup-bold-duotone',
    subCategoryCount: 5,
    totalProducts: 342,
    createdBy: 'Admin'
  };

  ngOnInit(): void {
    if (this.activeModal) {
      applyCategoryFormDefaults(this.category);
      return;
    }
    this.route.queryParams.subscribe(params => {
      const catId = params['id'];
      if (catId) {
        const found = MASTER_CATEGORIES.find(c => c.id === catId);
        if (found) {
          this.category = { ...found };
        }
      }
      applyCategoryFormDefaults(this.category);
    });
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

    const index = MASTER_CATEGORIES.findIndex(c => c.id === this.category.id);
    if (index === -1) {
      void showSaveValidation('This category could not be found. Please reopen it from the category list.');
      return;
    }
    this.saving = true;
    const updatedCategory: MasterCategory = {
      ...this.category,
      name: this.category.name.trim(),
      priority: Number(this.category.priority) || 1,
    };
    MASTER_CATEGORIES[index] = updatedCategory;

    if (this.activeModal) {
      this.activeModal.close(updatedCategory);
      await showSaveSuccess('Master category saved successfully.');
      return;
    }

    await showSaveSuccess('Master category saved successfully.');
    this.router.navigate(['/category/list']);
  }
}

export { CategoryEditComponent as CategoryEdit };
