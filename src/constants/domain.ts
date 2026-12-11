import type {
  AccountType,
  AdvertiserType,
  GovernorateLocation,
  PlatformSettings,
  PropertyStatus,
  PropertyType,
  TransactionType,
} from '../types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'yvv6056vv@gmail.com';

export const BRAND_IMAGES = {
  hero: '/src/assets/images/hero_mareb_palace_1797028099844.jpg',
  villas: '/src/assets/images/category_villas_mareb_1797028100321.jpg',
  apartments: '/src/assets/images/category_apartments_interior_1797028100380.jpg',
  commercial: '/src/assets/images/category_commercial_plaza_1797028101262.jpg',
  land: '/src/assets/images/category_land_development_1797028101641.jpg',
} as const;

export interface PropertyTypeMeta {
  value: PropertyType;
  label: string;
  pluralLabel: string;
  slug: string;
  hasRooms: boolean;
  hasBathrooms: boolean;
  description: string;
}

export const PROPERTY_TYPES: PropertyTypeMeta[] = [
  {
    value: 'house',
    label: 'منزل',
    pluralLabel: 'منازل',
    slug: 'houses-villas',
    hasRooms: true,
    hasBathrooms: true,
    description: 'منازل سكنية مستقلة وشعبية وعصرية في أحياء مأرب.',
  },
  {
    value: 'villa',
    label: 'فيلا',
    pluralLabel: 'فلل',
    slug: 'houses-villas',
    hasRooms: true,
    hasBathrooms: true,
    description: 'فلل فاخرة بمساحات واسعة وتصميمات معمارية راقية.',
  },
  {
    value: 'apartment',
    label: 'شقة',
    pluralLabel: 'شقق',
    slug: 'apartments',
    hasRooms: true,
    hasBathrooms: true,
    description: 'شقق سكنية للعائلات والأفراد بمواقع حيوية ومخدومة.',
  },
  {
    value: 'land',
    label: 'أرض',
    pluralLabel: 'أراضٍ',
    slug: 'lands',
    hasRooms: false,
    hasBathrooms: false,
    description: 'أراضٍ سكنية وتجارية وزراعية بوثائق واضحة ومواقع واعدة.',
  },
  {
    value: 'residential_plan',
    label: 'مخطط سكني',
    pluralLabel: 'مخططات سكنية',
    slug: 'lands',
    hasRooms: false,
    hasBathrooms: false,
    description: 'قطع أراضٍ ضمن مخططات سكنية منظمة وشوارع واسعة.',
  },
  {
    value: 'shop',
    label: 'محل تجاري',
    pluralLabel: 'محلات تجارية',
    slug: 'shops',
    hasRooms: false,
    hasBathrooms: true,
    description: 'فتحات ومعارض تجارية على الشوارع الرئيسية والأسواق.',
  },
  {
    value: 'office',
    label: 'مكتب',
    pluralLabel: 'مكاتب',
    slug: 'offices',
    hasRooms: true,
    hasBathrooms: true,
    description: 'مكاتب إدارية ومقرات للشركات والمنظمات والأعمال.',
  },
  {
    value: 'warehouse',
    label: 'مستودع',
    pluralLabel: 'مستودعات',
    slug: 'warehouses',
    hasRooms: false,
    hasBathrooms: false,
    description: 'هناجر ومستودعات تخزين بمساحات تجارية ولوجستية.',
  },
  {
    value: 'investment',
    label: 'عقار استثماري',
    pluralLabel: 'عقارات استثمارية',
    slug: 'all',
    hasRooms: true,
    hasBathrooms: true,
    description: 'عمائر سكنية وتجارية وفنادق ومشاريع ذات عائد استثماري.',
  },
  {
    value: 'commercial_other',
    label: 'عقار تجاري آخر',
    pluralLabel: 'عقارات تجارية أخرى',
    slug: 'all',
    hasRooms: false,
    hasBathrooms: true,
    description: 'محطات ومجمعات ومرافق تجارية وخدمية متنوعة.',
  },
];

export const PROPERTY_TYPE_MAP: Record<PropertyType, PropertyTypeMeta> = PROPERTY_TYPES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<PropertyType, PropertyTypeMeta>
);

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  sale: 'للبيع',
  rent: 'للإيجار',
};

export const ADVERTISER_TYPE_LABELS: Record<AdvertiserType, string> = {
  owner: 'مالك العقار',
  agent: 'معلن نيابة عن المالك',
  office: 'مكتب عقاري',
};

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  visitor: 'باحث عن عقار (زائر مسجل)',
  advertiser_owner: 'معلن – مالك عقار',
  advertiser_agent: 'معلن – نيابة عن المالك',
  advertiser_office: 'معلن – مكتب عقاري',
  premium: 'مستخدم مميز (باحث ومستثمر)',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  available: 'متاح',
  rented: 'مؤجر',
  sold: 'مباع',
  hidden_by_admin: 'مخفي من الإدارة',
  suspended_by_admin: 'موقوف من الإدارة',
  subscription_expired: 'منتهي الاشتراك',
};

export const REPORT_REASONS = [
  'بيانات غير صحيحة أو مضللة',
  'صور لا تطابق العقار الفعلي',
  'سعر وهمي أو تلاعب',
  'إعلان مكرر',
  'عقار مباع أو مؤجر مسبقاً',
  'محتوى مخالف لشروط المنصة',
];

export const DEFAULT_GOVERNORATES: GovernorateLocation[] = [
  {
    name: 'مأرب',
    districts: [
      {
        name: 'مدينة مأرب',
        neighborhoods: [
          'المجمع',
          'الروضة',
          'الزراعة',
          'حي المطار',
          'حي الشركة',
          'حي الجامعة',
          'حي السلام',
          'شارع صنعاء',
          'شارع الأربعين',
          'مأرب القديم',
          'الحصون',
          'المنين',
          'صافر',
        ],
      },
      {
        name: 'مأرب الوادي',
        neighborhoods: [
          'الحصون',
          'آل شبوان',
          'العرقين',
          'الخشعة',
          'آل فجيج',
          'الروض',
          'صافر',
          'منين الوادي',
        ],
      },
      {
        name: 'صرواح',
        neighborhoods: ['مركز صرواح', 'وادي ذنة', 'المشجح', 'هيلان'],
      },
      {
        name: 'حريب',
        neighborhoods: ['مدينة حريب', 'العين', 'آل غانم', 'ملعا'],
      },
      {
        name: 'الجوبة',
        neighborhoods: ['الجديدة', 'يعرة', 'نجا', 'العمود'],
      },
      {
        name: 'رغوان',
        neighborhoods: ['مركز رغوان', 'وادي رغوان'],
      },
      {
        name: 'مدغل الجدعان',
        neighborhoods: ['مركز مدغل', 'الجدعان'],
      },
      {
        name: 'مجزر',
        neighborhoods: ['مركز مجزر', 'مفرق الجوف'],
      },
    ],
  },
  {
    name: 'الجوف',
    districts: [
      {
        name: 'الحزم',
        neighborhoods: ['مركز الحزم', 'السوق العام', 'الشرقي'],
      },
      {
        name: 'خب والشعف',
        neighborhoods: ['اليتمة', 'الشعف'],
      },
    ],
  },
  {
    name: 'شبوة',
    districts: [
      {
        name: 'عتق',
        neighborhoods: ['مركز عتق', 'شارع الدرهمي', 'المخطط الجديد', 'النجد'],
      },
      {
        name: 'بيحان',
        neighborhoods: ['العليا', 'النقوب'],
      },
    ],
  },
];

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  adminWhatsapp: '967718799857',
  advertiserPriceYemeniRial: 20000,
  premiumPriceYemeniRial: 10000,
  subscriptionDurationDays: 30,
  siteName: 'عقار مأرب',
  siteTagline: 'المنصة العقارية الفاخرة في محافظة مأرب واليمن – تواصل مباشر بدون عمولة',
  contactEmail: BOOTSTRAPPED_ADMIN_EMAIL,
  governorates: DEFAULT_GOVERNORATES,
  enabledPropertyTypes: PROPERTY_TYPES.map((t) => t.value),
};

export const FIELD_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 120,
  phoneMax: 30,
  titleMin: 5,
  titleMax: 160,
  descriptionMin: 15,
  descriptionMax: 4000,
  governorateMax: 80,
  districtMax: 80,
  neighborhoodMax: 100,
  streetMax: 120,
  locationNotesMax: 400,
  maxImages: 15,
  maxImageBytes: 5 * 1024 * 1024,
} as const;
