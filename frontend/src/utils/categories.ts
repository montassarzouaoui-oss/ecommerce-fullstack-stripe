import type { IconName } from '../components/Icon';
import type { Category } from '../types';
import { CATEGORY_LABELS } from './format';

const ICONS: Record<Category, IconName> = {
  laptops: 'laptop',
  monitors: 'monitor',
  peripherals: 'keyboard',
  components: 'chip',
  accessories: 'bag',
  digital: 'gift',
  packs: 'box',
};

/** Where a category is browsed: gift cards and subscriptions have their own page. */
export const categoryPath = (category: string) => {
  if (!category) return '/';
  return category === 'digital' ? '/digital' : `/?category=${category}`;
};

/** "Everything" then each category, with its icon. The empty value means no filter. */
export const categoryOptions = (allLabel: string) => [
  { value: '', label: allLabel, icon: 'grid' as IconName },
  ...(Object.keys(ICONS) as Category[]).map((value) => ({
    value,
    label: CATEGORY_LABELS[value],
    icon: ICONS[value],
  })),
];
