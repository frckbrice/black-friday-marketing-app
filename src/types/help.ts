export interface HelpArticle {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  content: string; // Markdown or HTML content
  readTime: string;
  lastUpdated: string;
  author?: string;
  tags?: string[];
  featured?: boolean;
}

export interface HelpCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

export type HelpCategoryId =
  | 'getting-started'
  | 'payments'
  | 'prizes'
  | 'security'
  | 'account'
  | 'technical';
