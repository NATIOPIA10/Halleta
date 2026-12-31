export interface Category {
  id: number;
  name: string;
  slug: string;
  created_at: string;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  file_path: string;
  is_main: boolean;
  sort_order: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  wood_type: string;
  epoxy_color: string;
  materials: string;
  dimensions: string;
  video_url: string;
  is_featured: boolean;
  is_published: boolean;
  images: ProductImage[];
  main_image: string;
  review_count: number;
  average_rating: number;
  created_at: string;
  updated_at: string;
}

export interface ProductReview {
  id: number;
  product_id: number;
  product_name?: string;
  customer_name: string;
  rating: number;
  review_message: string;
  is_hidden: boolean;
  created_at: string;
}

export type InquiryType = 'contact' | 'custom_order';
export type InquiryStatus = 'new' | 'contacted' | 'completed' | 'cancelled';

export interface Inquiry {
  id: number;
  product_id: number | null;
  product_name?: string | null;
  inquiry_type: InquiryType;
  customer_name: string;
  phone: string;
  email: string;
  subject: string;
  product_type: string;
  wood_type: string;
  epoxy_color: string;
  dimensions: string;
  message: string;
  reference_image: string;
  preferred_channel: string;
  status: InquiryStatus;
  created_at: string;
}

export interface ContactMethod {
  id: number;
  type: string;
  value: string;
  is_enabled: boolean;
  is_primary: boolean;
  sort_order: number;
}

export interface WebsiteSettings {
  site_name: string;
  logo_url: string;
  hero_image: string;
  hero_headline: string;
  hero_slogan: string;
  workshop_intro: string;
  about_story: string;
  owner_background: string;
  philosophy: string;
  craftsmanship: string;
  about_image_main: string;
  about_image_secondary: string;
  footer_text: string;
  location_text: string;
  map_link: string;
  working_hours: string;
  [key: string]: string;
}

export interface BootstrapPayload {
  settings: WebsiteSettings;
  contact_methods: ContactMethod[];
  categories: Category[];
  products: Product[];
  has_admin: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
}

export interface OverviewStats {
  products_total: number;
  products_published: number;
  categories_total: number;
  featured_total: number;
  inquiries_total: number;
  inquiries_new: number;
  reviews_total: number;
  reviews_visible: number;
  average_rating: number;
}
