export const APP_CATEGORIES = [
  'Arcade & Physics',
  'Watercolour & Winter',
  'AI & Creative Tools',
] as const;

export type AppCategory = (typeof APP_CATEGORIES)[number];

export type FilterCategory = 'All' | AppCategory;

export type AppStatus = 'Published' | 'Prototype' | 'Tool' | 'In Progress' | 'Archived';

export const APP_STATUSES: AppStatus[] = [
  'Published',
  'Prototype',
  'Tool',
  'In Progress',
  'Archived',
];

export interface PortfolioApp {
  name: string;
  category: string;
  status: string;
  tags: string[];
  description: string;
  link: string;
}

export interface AppFormValues {
  name: string;
  category: string;
  status: string;
  tagsText: string;
  description: string;
  link: string;
}
