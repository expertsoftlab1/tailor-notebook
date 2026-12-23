import { Timestamp } from 'firebase/firestore';

export type LanguageCode = 'en' | 'ur';
export type MeasurementUnit = 'in' | 'cm';
export type OrderStatus = 'pending' | 'stitching' | 'ready' | 'delivered';
export type GarmentCategory = 'gents' | 'pant_shirt' | 'coat' | 'ladies';

export const LIMITS = {
  DISPLAY_NAME: 100,
  SHOP_NAME: 120,
  SHOP_SUB_NAME: 160,
  PHONE: 30,
  SERIAL_NUMBER: 30,
  CUSTOMER_NAME: 100,
  NICK: 80,
  ADDRESS: 200,
  MEASURE_VAL: 16,
  STYLE_OPT_VAL: 40,
  EXTRA_INFO: 1000,
  GARMENT_TYPE: 60,
  ORDER_NOTES: 1000,
  DELIVERY_DATE: 32,
  SCHEDULE_NOTES: 200,
} as const;

export const ADMIN_EMAIL = 'expertsoftlab1@gmail.com';
export const SUBSCRIPTION_WHATSAPP_NUMBER = '03367214805';
export const SUBSCRIPTION_WHATSAPP_E164 = '923367214805';
export const TRIAL_DAYS = 30;
export const MONTHLY_PRICE_RS = 100;
export const YEARLY_PRICE_RS = 1000;

export type SubscriptionPlan = 'trial' | 'paid' | 'lifetime';
export type SubscriptionStatus = 'trial' | 'active' | 'lifetime' | 'expired' | 'blocked';

export interface SubscriptionRecord {
  uid: string;
  email: string;
  displayName: string;
  shopName: string;
  phone: string;
  plan: SubscriptionPlan;
  blocked: boolean;
  expiresAtMs: number;
  lastSeenAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SubscriptionAccessState {
  status: SubscriptionStatus;
  daysLeft: number;
  expiresAtMs: number;
  isAdmin: boolean;
  clockTampered: boolean;
  offlineFallback: boolean;
  record: SubscriptionRecord | null;
}

export interface Measurements {
  qameezLength: string;
  shirt?: string;
  arm: string;
  shoulder: string;
  throat: string;
  chest: string;
  fitting: string;
  ghera: string;
  shalwar: string;
  pancha: string;
  cuffWidth: string;
  cuffHeight: string;
}

export interface StyleFlags {
  doubleStitch: boolean;
  design: boolean;
  frontPocket: boolean;
  zipHip: boolean;
  qaf: boolean;
  roundArm: boolean;
  stud: boolean;
  chakStrip: boolean;
  trouserPocket: boolean;
  silkThread: boolean;
  netJali: boolean;
}

export interface StyleOptions {
  typeOfGala: '' | 'Collar' | 'Baan';
  typeOfGhara: '' | 'Round' | 'Choras';
  typeOfShalwar: '' | 'Shalwar Simple' | 'Shalwar Trouser';
  buttonType: '' | 'Simple' | 'Stylish';
  sidePockets: '' | 'One' | 'Two' | 'No Pocket';
  frontPocket: '' | 'Yes' | 'No';
  shalwarPocket: '' | 'Yes' | 'No';
  typeOfStitch: '' | 'Single Stitch' | 'Double Stitch';
  typeOfPancha: '' | 'Simple' | 'Jali' | 'Kanta' | 'Jali + Kanta';
}

export type ExtraMeasurementKey =
  | 'shirtLength'
  | 'chest'
  | 'waist'
  | 'shoulder'
  | 'sleeve'
  | 'collar'
  | 'cuff'
  | 'pantLength'
  | 'pantWaist'
  | 'hip'
  | 'thigh'
  | 'knee'
  | 'bottom'
  | 'coatLength'
  | 'halfBack'
  | 'crossFront'
  | 'armhole'
  | 'kameezLength'
  | 'damman'
  | 'chaak'
  | 'arm'
  | 'mori'
  | 'neckFront'
  | 'neckBack'
  | 'shalwarLength'
  | 'pancha';

export type ExtraMeasurements = Partial<Record<ExtraMeasurementKey, string>>;

export type ExtraStyleOptionKey =
  | 'psCollarType'
  | 'psCuffStyle'
  | 'psShirtFitting'
  | 'psShirtPocket'
  | 'psPantPleats'
  | 'psPantPocket'
  | 'psBackPocket'
  | 'coatStyle'
  | 'coatButtons'
  | 'coatLapel'
  | 'coatVent'
  | 'ladiesNeck'
  | 'ladiesBottom'
  | 'ladiesDupatta'
  | 'ladiesZip'
  | 'ladiesInner';

export type ExtraStyleOptions = Partial<Record<ExtraStyleOptionKey, string>>;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  shopName: string;
  shopSubName?: string;
  shopAddress?: string;
  phone: string;
  language: LanguageCode;
  unit: MeasurementUnit;
  keepScreenOn: boolean;
  dailySuitLimit?: number;
  nextCustomerSeq: number;
  nextOrderSeq: number;
  lastBackupAt: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyScheduleEntry {
  id: string;
  ownerId: string;
  date: string;
  customerName: string;
  suitCount: number;
  completed: boolean;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Customer {
  id: string;
  ownerId: string;
  customerNumber: number;
  serialNumber: string;
  name: string;
  nick: string;
  address: string;
  phone: string;
  avatarColor: string;
  garmentCategory?: GarmentCategory;
  measurements: Measurements;
  extraMeasurements?: ExtraMeasurements;
  styleFlags: StyleFlags;
  styleOptions: StyleOptions;
  extraStyleOptions?: ExtraStyleOptions;
  extraInfo: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Order {
  id: string;
  ownerId: string;
  orderNumber: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  garmentType: string;
  suitCount: number;
  totalAmount: number;
  advancePaid: number;
  status: OrderStatus;
  deliveryDate: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const EMPTY_MEASUREMENTS: Measurements = {
  qameezLength: '',
  arm: '',
  shoulder: '',
  throat: '',
  chest: '',
  fitting: '',
  ghera: '',
  shalwar: '',
  pancha: '',
  cuffWidth: '',
  cuffHeight: '',
};

export const EMPTY_STYLE_FLAGS: StyleFlags = {
  doubleStitch: false,
  design: false,
  frontPocket: false,
  zipHip: false,
  qaf: false,
  roundArm: false,
  stud: false,
  chakStrip: false,
  trouserPocket: false,
  silkThread: false,
  netJali: false,
};

export const EMPTY_STYLE_OPTIONS: StyleOptions = {
  typeOfGala: '',
  typeOfGhara: '',
  typeOfShalwar: '',
  buttonType: '',
  sidePockets: '',
  frontPocket: '',
  shalwarPocket: '',
  typeOfStitch: '',
  typeOfPancha: '',
};

export const AVATAR_COLORS = [
  '#2E3A78',
  '#15803D',
  '#0F766E',
  '#B45309',
  '#BE123C',
  '#4338CA',
] as const;

export const MEASUREMENT_KEYS: Exclude<keyof Measurements, 'shirt'>[] = [
  'qameezLength',
  'arm',
  'shoulder',
  'throat',
  'chest',
  'fitting',
  'ghera',
  'shalwar',
  'pancha',
  'cuffWidth',
  'cuffHeight',
];

export const OPTIONAL_GENTS_MEASUREMENT_KEYS = new Set<string>([
  'cuffWidth',
  'cuffHeight',
]);

export const PANT_SHIRT_MEASUREMENT_KEYS: ExtraMeasurementKey[] = [
  'shirtLength',
  'chest',
  'waist',
  'shoulder',
  'sleeve',
  'collar',
  'cuff',
  'pantLength',
  'pantWaist',
  'hip',
  'thigh',
  'knee',
  'bottom',
];

export const COAT_MEASUREMENT_KEYS: ExtraMeasurementKey[] = [
  'coatLength',
  'chest',
  'waist',
  'hip',
  'shoulder',
  'sleeve',
  'collar',
  'halfBack',
  'crossFront',
  'armhole',
];

export const LADIES_MEASUREMENT_KEYS: ExtraMeasurementKey[] = [
  'kameezLength',
  'shoulder',
  'chest',
  'waist',
  'hip',
  'damman',
  'chaak',
  'arm',
  'armhole',
  'mori',
  'neckFront',
  'neckBack',
  'shalwarLength',
  'pancha',
];

export const EXTRA_MEASUREMENT_KEYS: ExtraMeasurementKey[] = [
  'shirtLength',
  'chest',
  'waist',
  'shoulder',
  'sleeve',
  'collar',
  'cuff',
  'pantLength',
  'pantWaist',
  'hip',
  'thigh',
  'knee',
  'bottom',
  'coatLength',
  'halfBack',
  'crossFront',
  'armhole',
  'kameezLength',
  'damman',
  'chaak',
  'arm',
  'mori',
  'neckFront',
  'neckBack',
  'shalwarLength',
  'pancha',
];

export const PANT_SHIRT_STYLE_GROUPS: {
  key: ExtraStyleOptionKey;
  options: readonly string[];
}[] = [
  { key: 'psCollarType', options: ['Simple', 'Cutaway', 'Button Down'] },
  { key: 'psCuffStyle', options: ['Single Cuff', 'Double Cuff', 'Cut Cuff'] },
  { key: 'psShirtFitting', options: ['Slim Fit', 'Regular Fit'] },
  { key: 'psShirtPocket', options: ['Yes', 'No'] },
  { key: 'psPantPleats', options: ['No Pleats', 'Single Pleat', 'Double Pleat'] },
  { key: 'psPantPocket', options: ['Cross Pocket', 'Straight Pocket'] },
  { key: 'psBackPocket', options: ['One', 'Two', 'No Pocket'] },
];

export const COAT_STYLE_GROUPS: {
  key: ExtraStyleOptionKey;
  options: readonly string[];
}[] = [
  { key: 'coatStyle', options: ['Single Breasted', 'Double Breasted', 'Prince Coat', 'Waistcoat'] },
  { key: 'coatButtons', options: ['One Button', 'Two Button', 'Three Button'] },
  { key: 'coatLapel', options: ['Notch Lapel', 'Peak Lapel', 'Shawl Lapel'] },
  { key: 'coatVent', options: ['Center Vent', 'Side Vent', 'No Vent'] },
];

export const LADIES_STYLE_GROUPS: {
  key: ExtraStyleOptionKey;
  options: readonly string[];
}[] = [
  { key: 'ladiesNeck', options: ['Round', 'V-Neck', 'Boat', 'Ban'] },
  { key: 'ladiesBottom', options: ['Simple Shalwar', 'Trouser', 'Capri', 'Plazo'] },
  { key: 'ladiesDupatta', options: ['Picot', 'Lace', 'Simple'] },
  { key: 'ladiesZip', options: ['Back Zip', 'Side Zip', 'No Zip'] },
  { key: 'ladiesInner', options: ['With Inner', 'No Inner'] },
];

export const EXTRA_STYLE_OPTION_KEYS: ExtraStyleOptionKey[] = [
  'psCollarType',
  'psCuffStyle',
  'psShirtFitting',
  'psShirtPocket',
  'psPantPleats',
  'psPantPocket',
  'psBackPocket',
  'coatStyle',
  'coatButtons',
  'coatLapel',
  'coatVent',
  'ladiesNeck',
  'ladiesBottom',
  'ladiesDupatta',
  'ladiesZip',
  'ladiesInner',
];

export const STYLE_FLAG_KEYS: (keyof StyleFlags)[] = [
  'doubleStitch',
  'design',
  'frontPocket',
  'zipHip',
  'qaf',
  'roundArm',
  'stud',
  'chakStrip',
  'trouserPocket',
  'silkThread',
  'netJali',
];
