import { Timestamp } from 'firebase/firestore';

export type LanguageCode = 'en' | 'ur';
export type MeasurementUnit = 'in' | 'cm';
export type OrderStatus = 'pending' | 'stitching' | 'ready' | 'delivered';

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
  EXTRA_INFO: 1000,
  GARMENT_TYPE: 60,
  ORDER_NOTES: 1000,
  DELIVERY_DATE: 32,
  SCHEDULE_NOTES: 200,
} as const;

export interface Measurements {
  qameezLength: string;
  shirt: string;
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

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  shopName: string;
  shopSubName?: string;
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
  measurements: Measurements;
  styleFlags: StyleFlags;
  styleOptions: StyleOptions;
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
  shirt: '',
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

export const MEASUREMENT_KEYS: (keyof Measurements)[] = [
  'qameezLength',
  'shirt',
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
