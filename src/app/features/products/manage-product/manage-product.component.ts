import { showSaveSuccess, showSaveValidation } from '@shared/utils/save-alert';
import { Component, OnInit, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductList, ProductType, RAINBOW_SUPERSTORE_BRANCHES, BranchStock, SUPERSTORE_COMPETITORS } from '../data';
import { MASTER_CATEGORIES, SUB_CATEGORIES, SUB_SUB_CATEGORIES, BRANDS, MasterCategory, SubCategory, SubSubCategory, Brand, getBrandsForCategoryAndSubCategory } from '../../category/data';
import { CATEGORY_ORDER_TYPE_OPTIONS, GalleryImageOption, generateCategorySeo, getCategoryGalleryImages } from '../../category/category-form.helpers';
import { ThemedSelectComponent, ThemedSelectOption } from '../themed-select/themed-select.component';

@Component({
  selector: 'app-manage-product',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './manage-product.component.html',
  styleUrl: './manage-product.component.scss',
})
export class ManageProductComponent implements OnInit {
  isEditMode: boolean = false;
  productId: string | null = null;
  pageTitle: string = 'Add New Product';

  masterCategories: MasterCategory[] = MASTER_CATEGORIES;
  allSubCategories: SubCategory[] = SUB_CATEGORIES;
  allSubSubCategories: SubSubCategory[] = SUB_SUB_CATEGORIES;
  branches = RAINBOW_SUPERSTORE_BRANCHES;
  competitors: string[] = SUPERSTORE_COMPETITORS;
  orderTypeOptions: ThemedSelectOption[] = CATEGORY_ORDER_TYPE_OPTIONS;
  quickCustomTags: string[] = ['Best Seller', 'Featured', 'Top Trending', 'Fresh Arrival', 'Halal Certified'];

  newLabelInput: string = '';
  showGallery: boolean = false;
  showFbtPicker: boolean = false;
  imageWarning: string = '';
  additionalImageWarning: string = '';
  selectedFileName: string = '';
  private slugTouched: boolean = false;

  get galleryImages(): GalleryImageOption[] {
    const seen = new Set<string>();
    const items: GalleryImageOption[] = [];
    for (const p of ProductList) {
      if (p.image && !seen.has(p.image)) {
        seen.add(p.image);
        items.push({ label: p.name, url: p.image });
      }
    }
    for (const c of getCategoryGalleryImages()) {
      if (!seen.has(c.url)) {
        seen.add(c.url);
        items.push(c);
      }
    }
    return items.slice(0, 12);
  }

  // Responsive row expand state (mobile child rows)
  expandedBranchIds = new Set<string>();

  toggleBranchExpand(id: string): void {
    if (this.expandedBranchIds.has(id)) {
      this.expandedBranchIds.delete(id);
    } else {
      this.expandedBranchIds.add(id);
    }
  }

  isBranchExpanded(id: string): boolean {
    return this.expandedBranchIds.has(id);
  }

  // Product Model
  product: ProductType = {
    id: '',
    slug: '',
    sku: '',
    barcode: '',
    name: '',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    imageAltText: '',
    additionalImages: [],
    category: 'Frozen Food',
    subCategory: 'Frozen Chicken',
    subSubCategory: 'Shashlik & Skewers',
    brand: 'Rainbow Frozen',
    metaTitle: '',
    metaDescription: '',
    isDeal: false,
    isAvailable: true,
    promoCodeOnly: false,
    appOnly: false,
    onlinePaymentOnly: false,
    upsellingItem: false,
    priceType: 'Price',
    sellingPrice: 850,
    discountPrice: undefined,
    promoTaxPrice: 0,
    price: 850,
    priority: 1,
    orderType: 'Delivery & Take-Away',
    prepTimeMins: 0,
    calories: 0,
    uom: '500g',
    searchTags: '',
    customTag: '',
    frequentlyBoughtTogether: [],
    items_left: 250,
    description: 'Fresh quality supermarket item sourced carefully for Rainbow Superstore customers.',
    priceMatch: true,
    priceMatchCompetitors: ['Imtiaz Super Market', 'Chase Up'],
    labels: ['100% Halal', 'Pre-Cut & Cleaned', 'Fresh Arrival'],
    branchStock: RAINBOW_SUPERSTORE_BRANCHES.map(b => ({
      branchId: b.id,
      branchName: b.name,
      city: b.city,
      latitude: b.latitude,
      longitude: b.longitude,
      deliveryRadiusKm: b.deliveryRadiusKm,
      inStock: true,
      stockQty: 25
    }))
  };

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['id']) {
        this.loadProductForEdit(params['id']);
      } else {
        this.isEditMode = false;
        this.pageTitle = 'Add New Product';
        this.generateNewBarcode();
      }
    });
  }

  loadProductForEdit(id: string) {
    const existing = ProductList.find(p => p.id === id);
    if (existing) {
      this.isEditMode = true;
      this.productId = id;
      this.pageTitle = `Edit Product: ${existing.name}`;
      this.product = JSON.parse(JSON.stringify(existing));
      this.slugTouched = !!this.product.slug;
      if (!this.product.sellingPrice) {
        this.product.sellingPrice = this.product.mrp || this.product.price;
      }
      if (!this.product.barcode) {
        this.product.barcode = this.product.sku;
      }
      if (!this.product.labels) {
        this.product.labels = this.product.tags && this.product.tags.length > 0 ? [...this.product.tags] : ['100% Halal'];
      }
      if (!this.product.priceMatchCompetitors) {
        this.product.priceMatchCompetitors = ['Imtiaz Super Market', 'Chase Up'];
      }
      if (!this.product.slug) {
        this.product.slug = this.buildSlug(this.product.name);
      }
      if (!this.product.priceType) this.product.priceType = 'Price';
      if (this.product.isAvailable === undefined) this.product.isAvailable = this.product.items_left > 0;
      if (this.product.isDeal === undefined) this.product.isDeal = false;
      if (this.product.promoCodeOnly === undefined) this.product.promoCodeOnly = false;
      if (this.product.appOnly === undefined) this.product.appOnly = false;
      if (this.product.onlinePaymentOnly === undefined) this.product.onlinePaymentOnly = false;
      if (this.product.upsellingItem === undefined) this.product.upsellingItem = false;
      if (this.product.priority === undefined) this.product.priority = 1;
      if (!this.product.orderType) this.product.orderType = 'Delivery & Take-Away';
      if (this.product.prepTimeMins === undefined) this.product.prepTimeMins = 0;
      if (this.product.calories === undefined) this.product.calories = 0;
      if (this.product.promoTaxPrice === undefined) this.product.promoTaxPrice = 0;
      if (!this.product.uom) this.product.uom = this.product.weight || '';
      if (!this.product.additionalImages) this.product.additionalImages = [];
      if (!this.product.frequentlyBoughtTogether) this.product.frequentlyBoughtTogether = [];
    }
  }

  // Cascading Category -> Sub Category -> Sub Sub Category
  get filteredSubCategories(): SubCategory[] {
    const selectedCat = this.masterCategories.find(c => c.name === this.product.category);
    if (!selectedCat) return [];
    return this.allSubCategories.filter(s => s.parentCategoryId === selectedCat.id);
  }

  get filteredSubSubCategories(): SubSubCategory[] {
    const bySub = this.allSubSubCategories.filter(s => s.subCategoryName === this.product.subCategory);
    if (bySub.length > 0) return bySub;
    const byCat = this.allSubSubCategories.filter(s => s.parentCategoryName === this.product.category);
    return byCat.length > 0 ? byCat : this.allSubSubCategories;
  }

  get categoryOptions(): ThemedSelectOption[] {
    return this.masterCategories.map(category => ({ value: category.name, label: category.name }));
  }
  get subCategoryOptions(): ThemedSelectOption[] {
    return this.filteredSubCategories.map(category => ({ value: category.name, label: category.name }));
  }
  get subSubCategoryOptions(): ThemedSelectOption[] {
    const opts = this.filteredSubSubCategories.map(item => ({ value: item.name, label: item.name }));
    if (this.product.subSubCategory && !opts.some(o => o.value === this.product.subSubCategory)) {
      opts.unshift({ value: this.product.subSubCategory, label: this.product.subSubCategory });
    }
    return [{ value: '', label: 'Select Sub Sub Category' }, ...opts];
  }
  get brandOptions(): ThemedSelectOption[] {
    return this.availableBrands.map(brand => ({ value: brand.name, label: `${brand.name}${brand.isInHouse ? ' (In-House)' : ''}` }));
  }

  // Cascading Category + Sub Category -> Associated Brands
  get availableBrands(): Brand[] {
    const selectedCat = this.masterCategories.find(c => c.name === this.product.category);
    const catId = selectedCat ? selectedCat.id : undefined;
    const selectedSub = this.allSubCategories.find(s => s.name === this.product.subCategory && s.parentCategoryId === catId);
    const subId = selectedSub ? selectedSub.id : undefined;
    
    const matched = getBrandsForCategoryAndSubCategory(catId, subId);
    if (matched.length === 0) {
      return getBrandsForCategoryAndSubCategory(catId);
    }
    return matched;
  }

  onCategoryChange() {
    const subs = this.filteredSubCategories;
    if (subs.length > 0) {
      this.product.subCategory = subs[0].name;
    } else {
      this.product.subCategory = '';
    }
    this.onSubCategoryChange();
  }

  onSubCategoryChange() {
    const subSubs = this.filteredSubSubCategories;
    if (subSubs.length > 0 && !subSubs.some(s => s.name === this.product.subSubCategory)) {
      this.product.subSubCategory = subSubs[0].name;
    }
    const brands = this.availableBrands;
    if (brands.length > 0) {
      this.product.brand = brands[0].name;
    }
    this.generateNewBarcode();
  }

  private buildSlug(text?: string): string {
    return (text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onProductNameChange(val: string) {
    if (!this.slugTouched) {
      this.product.slug = this.buildSlug(val);
    }
  }

  onSlugInput() {
    this.slugTouched = true;
  }

  generateAiName() {
    const current = (this.product.name || '').trim();
    if (current) {
      const uomPart = this.product.uom ? ` (${this.product.uom})` : '';
      this.product.name = current.includes('(') ? current : `${current}${uomPart}`;
    } else {
      const subSub = this.product.subSubCategory || this.product.subCategory || this.product.category;
      this.product.name = `${this.product.brand} ${subSub}`.trim();
    }
    this.product.slug = this.buildSlug(this.product.name);
  }

  generateAiDescription() {
    const name = (this.product.name || this.product.subSubCategory || 'Quality Product').trim();
    const uom = this.product.uom ? ` (${this.product.uom})` : '';
    const brand = this.product.brand ? ` by ${this.product.brand}` : '';
    this.product.description = `Fresh ${name}${uom}${brand} sourced carefully for Rainbow Cash & Carry customers. Quality checked for freshness, authentic taste, and hygienic packaging with fast doorstep delivery.`;
  }

  generateAiSeo() {
    const seo = generateCategorySeo(this.product.name || this.product.subSubCategory || this.product.category, this.product.description);
    this.product.metaTitle = seo.metaTitle;
    this.product.metaDescription = seo.metaDescription;
  }

  selectQuickCustomTag(tag: string) {
    this.product.customTag = tag;
  }

  clearCustomTag() {
    this.product.customTag = '';
  }

  get frequentlyBoughtCandidates(): ProductType[] {
    return ProductList.filter(p => p.id !== this.product.id).slice(0, 12);
  }

  isFrequentlyBought(id: string): boolean {
    return !!this.product.frequentlyBoughtTogether?.includes(id);
  }

  toggleFrequentlyBought(id: string) {
    if (!this.product.frequentlyBoughtTogether) {
      this.product.frequentlyBoughtTogether = [];
    }
    const idx = this.product.frequentlyBoughtTogether.indexOf(id);
    if (idx > -1) {
      this.product.frequentlyBoughtTogether.splice(idx, 1);
    } else {
      this.product.frequentlyBoughtTogether.push(id);
    }
  }

  getFrequentlyBoughtName(id: string): string {
    return ProductList.find(p => p.id === id)?.name || id;
  }

  generateNewBarcode() {
    if (!this.isEditMode) {
      const prefix = this.product.category.substring(0, 3).toUpperCase();
      const subPrefix = this.product.subCategory ? this.product.subCategory.substring(0, 2).toUpperCase() : 'GN';
      this.product.sku = `RW-${prefix}-${subPrefix}${Math.floor(10 + Math.random() * 90)}`;
      this.product.barcode = `8964000${Math.floor(1000 + Math.random() * 9000)}`;
    }
  }

  // Custom Labels (for displaying in product card/cart)
  addLabel(event?: any) {
    if (event) {
      event.preventDefault();
    }
    const trimmed = this.newLabelInput.trim();
    if (!trimmed) return;
    if (!this.product.labels) {
      this.product.labels = [];
    }
    if (!this.product.labels.includes(trimmed)) {
      this.product.labels.push(trimmed);
    }
    this.newLabelInput = '';
  }

  removeLabel(label: string) {
    if (this.product.labels) {
      this.product.labels = this.product.labels.filter(l => l !== label);
    }
  }

  // Competitor Superstores
  isCompetitorSelected(comp: string): boolean {
    return !!this.product.priceMatchCompetitors?.includes(comp);
  }

  toggleCompetitor(comp: string) {
    if (!this.product.priceMatchCompetitors) {
      this.product.priceMatchCompetitors = [];
    }
    const idx = this.product.priceMatchCompetitors.indexOf(comp);
    if (idx > -1) {
      this.product.priceMatchCompetitors.splice(idx, 1);
    } else {
      this.product.priceMatchCompetitors.push(comp);
    }
  }

  toggleBranchAvailability(stock: BranchStock) {
    stock.inStock = !stock.inStock;
    if (!stock.inStock) {
      stock.stockQty = 0;
    } else if (stock.stockQty === 0) {
      stock.stockQty = 25;
    }
    this.recalculateTotalStock();
  }

  recalculateTotalStock() {
    this.product.items_left = this.product.branchStock.reduce((acc, curr) => acc + (curr.inStock ? curr.stockQty : 0), 0);
  }

  // Image Upload & File Handling
  isDraggingOver: boolean = false;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.readFile(input.files[0]);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;
  }

  onDropFile(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;
    if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
      this.readFile(event.dataTransfer.files[0]);
    }
  }

  readFile(file: File) {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, JPEG, WEBP).');
      return;
    }
    this.selectedFileName = file.name;
    this.imageWarning = file.size > 200 * 1024
      ? 'Selected file exceeds 200 KB. Recommended max size is 200 KB (800x800 px).'
      : '';
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      if (e.target?.result) {
        this.product.image = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  }

  selectGalleryImage(img: GalleryImageOption) {
    this.product.image = img.url;
    this.selectedFileName = `${img.label} (Gallery)`;
    this.imageWarning = '';
    this.showGallery = false;
  }

  onAdditionalFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    if (!this.product.additionalImages) {
      this.product.additionalImages = [];
    }
    this.additionalImageWarning = '';

    const remaining = 5 - this.product.additionalImages.length;
    if (remaining <= 0) {
      this.additionalImageWarning = 'Maximum 5 additional images allowed.';
      input.value = '';
      return;
    }

    const files = Array.from(input.files);
    if (files.length > remaining) {
      this.additionalImageWarning = 'Maximum 5 additional images allowed. Extra files were skipped.';
    }

    for (const file of files.slice(0, remaining)) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 200 * 1024) {
        this.additionalImageWarning = 'One or more images exceed 200 KB (recommended <= 800x800 px, <= 200 KB).';
      }
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        if (typeof e.target?.result === 'string' && (this.product.additionalImages?.length ?? 0) < 5) {
          this.product.additionalImages = [...(this.product.additionalImages || []), e.target.result];
        }
      };
      reader.readAsDataURL(file);
    }
    input.value = '';
  }

  removeAdditionalImage(index: number) {
    if (!this.product.additionalImages) return;
    this.product.additionalImages = this.product.additionalImages.filter((_, i) => i !== index);
    this.additionalImageWarning = '';
  }

  removeImage() {
    this.product.image = '';
    this.selectedFileName = '';
    this.imageWarning = '';
  }

  onImageError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80';
  }

  async saveProduct(): Promise<void> {
    if (!this.product.name.trim()) {
      void showSaveValidation('Please enter a Product Name.');
      return;
    }
    if (!this.product.sellingPrice || this.product.sellingPrice <= 0) {
      void showSaveValidation('Please enter a valid Selling Price.');
      return;
    }

    this.recalculateTotalStock();

    // Active price is discountPrice if defined, otherwise regular sellingPrice
    this.product.price = (this.product.discountPrice && this.product.discountPrice > 0)
      ? this.product.discountPrice
      : this.product.sellingPrice;

    if (!this.product.barcode) {
      this.product.barcode = this.product.sku || `8964000${Math.floor(1000 + Math.random() * 9000)}`;
    }
    if (!this.product.slug) {
      this.product.slug = this.buildSlug(this.product.name);
    }
    if (!this.product.sku) {
      this.product.sku = this.product.barcode;
    }
    if (!this.product.orderType) {
      this.product.orderType = 'Delivery & Take-Away';
    }
    if (!this.product.priceType) {
      this.product.priceType = 'Price';
    }

    if (this.isEditMode) {
      const idx = ProductList.findIndex(p => p.id === this.productId);
      if (idx > -1) {
        ProductList[idx] = JSON.parse(JSON.stringify(this.product));
      }
    } else {
      this.product.id = `PRD-RW-${Date.now().toString().slice(-4)}`;
      ProductList.unshift(JSON.parse(JSON.stringify(this.product)));
    }
    await showSaveSuccess('Product saved successfully.');
    this.router.navigate(['/product/list']);
  }
}

export { ManageProductComponent as ManageProduct };
