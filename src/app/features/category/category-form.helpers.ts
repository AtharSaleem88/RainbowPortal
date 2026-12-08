import { ThemedSelectOption } from '../products/themed-select/themed-select.component';
import { MASTER_CATEGORIES, MasterCategory } from './data';

export const CATEGORY_ORDER_TYPE_OPTIONS: ThemedSelectOption[] = [
  { value: 'Delivery & Take-Away', label: 'Delivery & Take-Away' },
  { value: 'Delivery Only', label: 'Delivery Only' },
  { value: 'Take-Away Only', label: 'Take-Away Only' },
];

export interface GalleryImageOption {
  label: string;
  url: string;
}

export function getCategoryGalleryImages(): GalleryImageOption[] {
  const seen = new Set<string>();
  const items: GalleryImageOption[] = [];
  for (const cat of MASTER_CATEGORIES) {
    if (cat.image && !seen.has(cat.image)) {
      seen.add(cat.image);
      items.push({ label: cat.name, url: cat.image });
    }
  }
  return items.slice(0, 12);
}

export function applyCategoryFormDefaults(cat: Partial<MasterCategory>): void {
  if (cat.priority === undefined || cat.priority === null) {
    cat.priority = 1;
  }
  if (!cat.orderType) {
    cat.orderType = 'Delivery & Take-Away';
  }
  if (!cat.openingTime) {
    cat.openingTime = '00:00';
  }
  if (!cat.closingTime) {
    cat.closingTime = '23:59';
  }
  if (cat.globalDeliveryOnly === undefined) {
    cat.globalDeliveryOnly = false;
  }
  if (cat.metaTitle === undefined) {
    cat.metaTitle = '';
  }
  if (cat.metaDescription === undefined) {
    cat.metaDescription = '';
  }
}

export function generateCategorySeo(name?: string, description?: string): { metaTitle: string; metaDescription: string } {
  const cleanName = (name || 'Supermarket Category').trim();
  const cleanDesc = (description || '').trim();
  const metaTitle = `${cleanName} — Shop Online | Rainbow Cash & Carry`;
  const metaDescription = cleanDesc
    ? `${cleanName}: ${cleanDesc}`
    : `Explore fresh ${cleanName} essentials online at Rainbow Cash & Carry with fast doorstep delivery and in-store pickup.`;
  return { metaTitle, metaDescription };
}
