export type PerfumeAccent = 'espresso' | 'gold' | 'velvet' | 'rose' | 'sage';

export interface Perfume {
  id: string;
  slug: string;
  name: string;
  englishName: string;
  tagline: string;
  description: string;
  mood: string;
  category: string;
  accent: PerfumeAccent;
  price30ml: number;
  price50ml: number;
  oldPrice30ml: number | null;
  oldPrice50ml: number | null;
  available30ml: boolean;
  available50ml: boolean;
  topNote: string;
  heartNote: string;
  baseNote: string;
  concentration: string;
  longevity: string;
  sillage: string;
  imageUrl: string;
  isFeatured: boolean;
  isBestseller: boolean;
  inStock: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrustItem {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
}

export interface StoryPillar {
  number: string;
  title: string;
  description: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  perfumeName: string;
  rating: number;
  comment: string;
  imageUrl?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteSettings {
  // Brand & Contact
  brandName: string;
  brandArabic: string;
  brandTagline: string;
  currency: string;
  whatsappNumber: string;
  contactPhone: string;
  contactEmail: string;
  cityAddress: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  announcementEnabled: boolean;
  announcementText: string;

  // Hero
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  heroCardTitle: string;
  heroCardSubtitle: string;
  heroCardBadge: string;

  // Trust Strip
  trustItems: TrustItem[];

  // Collection
  collectionEyebrow: string;
  collectionTitle: string;
  collectionSubtitle: string;
  moods: string[];
  categories: string[];

  // Velvet Packaging Section
  packagingEnabled: boolean;
  packagingBadge: string;
  packagingTitle: string;
  packagingDescription: string;
  packagingBullets: string[];
  packagingImageUrl: string;
  packagingCta: string;

  // Story / Standards Section
  storyEyebrow: string;
  storyTitle: string;
  storySubtitle: string;
  storyPillars: StoryPillar[];

  // Testimonials
  testimonialsEnabled: boolean;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonials: TestimonialItem[];

  // FAQ
  faqEnabled: boolean;
  faqTitle: string;
  faqSubtitle: string;
  faqs: FaqItem[];

  // Footer & Checkout
  footerAbout: string;
  footerCopyright: string;
  whatsappGreeting: string;
  shippingNote: string;
  deliveryFeeText: string;

  // Theme & Behavior
  primaryColor: string;
  accentColor: string;
  velvetColor: string;
  enableGiftNote: boolean;

  // Luxury Splash Entry
  splashEnabled: boolean;
  splashSubtitle: string;

  // Custom Scent Request Section
  customRequestEnabled: boolean;
  customRequestBadge: string;
  customRequestTitle: string;
  customRequestSubtitle: string;
  customRequestCta: string;

  // Android App & Live Updates
  appEnabled: boolean;
  appName: string;
  appVersion: string;
  appBuildNumber: number;
  appApkUrl: string;
  appReleaseNotes: string;
  appForceUpdateBanner: boolean;
  appIconUrl: string;
  adminAppVersion: string;
  adminAppBuildNumber: number;
  adminAppApkUrl: string;
  adminAppReleaseNotes: string;
}

export type CustomRequestStatus =
  | 'new'
  | 'sourcing'
  | 'ready'
  | 'contacted'
  | 'completed'
  | 'unavailable';

export interface CustomScentRequest {
  id: string;
  requestCode: string;
  scentName: string;
  inspirationBrand: string;
  scentNotes: string;
  moodPreference: string;
  preferredSize: '30ml' | '50ml' | 'both';
  giftBoxRequested: boolean;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  notes: string;
  status: CustomRequestStatus;
  adminNote: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CartItem {
  perfumeId: string;
  name: string;
  englishName: string;
  size: '30ml' | '50ml';
  sizeLabel: string;
  unitPrice: number;
  qty: number;
  imageUrl: string;
  accent: PerfumeAccent;
}

export type OrderStatus = 'new' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  customerAddress: string;
  giftNote: string;
  giftBoxRequested: boolean;
  items: CartItem[];
  subtotal: number;
  status: OrderStatus;
  createdAt: string;
}
