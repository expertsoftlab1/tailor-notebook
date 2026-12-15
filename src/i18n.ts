import { LanguageCode, Measurements, OrderStatus, StyleFlags } from './types';

export interface Translations {
  appName: string;
  nav: {
    home: string;
    daily: string;
    customers: string;
    orders: string;
    settings: string;
  };
  home: {
    welcome: string;
    totalCustomers: string;
    newCustomers: string;
    activeOrders: string;
    readyOrders: string;
    lastBackup: string;
    never: string;
    syncNow: string;
    synced: string;
    quickActions: string;
    newCustomer: string;
    newOrder: string;
    allCustomers: string;
    allOrders: string;
    recentOrders: string;
    viewAll: string;
    noOrdersYet: string;
    createFirstOrder: string;
  };
  customers: {
    title: string;
    searchPlaceholder: string;
    searchHint: string;
    countLabel: string;
    noCustomers: string;
    noMatches: string;
    addCustomer: string;
    editCustomer: string;
    contactDetails: string;
    serialNumber: string;
    name: string;
    nick: string;
    address: string;
    phone: string;
    phoneHint: string;
    measurement: string;
    fractionNote: string;
    moreInfo: string;
    extraInfo: string;
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    confirmDelete: string;
    avatarColor: string;
    typeOfGala: string;
    typeOfGhara: string;
    typeOfShalwar: string;
    button: string;
    sidePockets: string;
    frontPocket: string;
    shalwarPocket: string;
    typeOfStitch: string;
    typeOfPancha: string;
    fieldRequired: string;
    shareSlip: string;
    newOrderForCustomer: string;
    measurementsRecorded: string;
    customerDetails: string;
    whatsapp: string;
    call: string;
    print: string;
    notify: string;
    edit: string;
    sortAZ: string;
    sortZA: string;
    sortNewest: string;
  };
  print: {
    title: string;
    subtitle: string;
    measureAndDetails: string;
    measureOnly: string;
    detailsOnly: string;
    templateBoth: string;
    printNow: string;
    whatsappPng: string;
    downloadPng: string;
    editSlipValues: string;
    selectOrder: string;
    pngReadyHint: string;
    back: string;
  };
  notify: {
    title: string;
    subtitle: string;
    newOrder: string;
    orderReady: string;
    pendingPayment: string;
    thankYou: string;
    pendingAmount: string;
    amount: string;
  };
  measurements: Record<keyof Measurements, string>;
  flags: Record<keyof StyleFlags, string>;
  options: {
    Collar: string;
    Baan: string;
    Round: string;
    Choras: string;
    'Shalwar Simple': string;
    'Shalwar Trouser': string;
    Simple: string;
    Stylish: string;
    One: string;
    Two: string;
    'No Pocket': string;
    Yes: string;
    No: string;
    'Single Stitch': string;
    'Double Stitch': string;
    Jali: string;
    Kanta: string;
    'Jali + Kanta': string;
  };
  orders: {
    title: string;
    newOrder: string;
    editOrder: string;
    filterAll: string;
    customer: string;
    selectCustomer: string;
    garmentType: string;
    suitCount: string;
    totalAmount: string;
    advancePaid: string;
    balanceDue: string;
    deliveryDate: string;
    status: string;
    notes: string;
    emptyTitle: string;
    emptyDesc: string;
    shareReceipt: string;
    deliveredLocked: string;
    statuses: Record<OrderStatus, string>;
  };
  daily: {
    title: string;
    subtitle: string;
    addSuit: string;
    editEntry: string;
    dailyLimit: string;
    suitsPerDay: string;
    bookedUntil: string;
    nextFreeDay: string;
    freeSlots: string;
    pendingSuits: string;
    completedSuits: string;
    noPendingWork: string;
    fridayHoliday: string;
    fridaySkippedNote: string;
    todayBadge: string;
    showPastDays: string;
    hidePastDays: string;
    customerName: string;
    customerPlaceholder: string;
    suitCount: string;
    startFromDate: string;
    notes: string;
    notesPlaceholder: string;
    autoSplitPreview: string;
    existingCount: string;
    addingCount: string;
    totalCount: string;
    emptyDay: string;
    tapToCrossOut: string;
    saveSuits: string;
    saveChanges: string;
    confirmDelete: string;
  };
  settings: {
    title: string;
    shopProfile: string;
    editProfile: string;
    displayName: string;
    shopName: string;
    shopSubName: string;
    shopSubNamePlaceholder: string;
    language: string;
    unit: string;
    inches: string;
    centimeters: string;
    backupRecords: string;
    exportJson: string;
    importJson: string;
    importing: string;
    importSuccess: string;
    importInvalid: string;
    personalize: string;
    keepScreenOn: string;
    keepScreenOnDesc: string;
    support: string;
    shareApp: string;
    privacyPolicy: string;
    terms: string;
    logout: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    appName: 'Expert Tailor NoteBook',
    nav: {
      home: 'Home',
      daily: 'Daily Work',
      customers: 'All Customers',
      orders: 'All Orders',
      settings: 'Settings',
    },
    home: {
      welcome: 'Welcome',
      totalCustomers: 'Total Customers',
      newCustomers: 'New This Month',
      activeOrders: 'Active Orders',
      readyOrders: 'Ready for Pickup',
      lastBackup: 'Last backup',
      never: 'Never',
      syncNow: 'Sync Now',
      synced: 'Cloud Synced',
      quickActions: 'Quick Actions',
      newCustomer: 'New Customer',
      newOrder: 'New Order',
      allCustomers: 'All Customers',
      allOrders: 'All Orders',
      recentOrders: 'Upcoming & Active Orders',
      viewAll: 'View all',
      noOrdersYet: 'No orders recorded yet',
      createFirstOrder: 'Create First Order',
    },
    customers: {
      title: 'All Customers',
      searchPlaceholder: 'Search by Name, ID or Phone Number',
      searchHint: 'Search by Name, ID or Phone Number',
      countLabel: 'customers',
      noCustomers: 'No customers added yet',
      noMatches: 'No matching customers found',
      addCustomer: 'Add Customer',
      editCustomer: 'Edit Customer',
      contactDetails: 'Contact Details',
      serialNumber: 'Serial Number',
      name: 'Name',
      nick: 'Nick',
      address: 'Address',
      phone: 'Phone',
      phoneHint: 'Enter phone number with country code, e.g. +92333XXXXXXX',
      measurement: 'Measurement',
      fractionNote: 'Note: (¼ = 0.25)   (½ = 0.5)   (¾ = 0.75)',
      moreInfo: 'More Information',
      extraInfo: 'Extra Information',
      save: 'Save',
      saving: 'Saving...',
      cancel: 'Cancel',
      delete: 'Delete',
      confirmDelete: 'Delete this customer record?',
      avatarColor: 'Badge Color',
      typeOfGala: 'Type of Gala',
      typeOfGhara: 'Type of Ghara',
      typeOfShalwar: 'Type of Shalwar',
      button: 'Button',
      sidePockets: 'Side Pockets',
      frontPocket: 'Front Pocket',
      shalwarPocket: 'Shalwar Pocket',
      typeOfStitch: 'Type of Stitch',
      typeOfPancha: 'Type of Panch',
      fieldRequired: 'Please fill in',
      shareSlip: 'Share Slip',
      newOrderForCustomer: 'New Order',
      measurementsRecorded: 'measurements saved',
      customerDetails: 'Customer Details',
      whatsapp: 'WhatsApp',
      call: 'Call',
      print: 'Print',
      notify: 'Notification',
      edit: 'Edit',
      sortAZ: 'Sort: A–Z',
      sortZA: 'Sort: Z–A',
      sortNewest: 'Sort: Newest',
    },
    print: {
      title: 'Tailor Parchi (Print & Share)',
      subtitle: 'Print receipt or send Parchi PNG directly via WhatsApp.',
      measureAndDetails: 'Measurement + Stitching Details',
      measureOnly: 'Measurement',
      detailsOnly: 'Stitching Details',
      templateBoth: 'Template: Measurement + Stitching Details',
      printNow: 'Print Parchi',
      whatsappPng: 'WhatsApp (PNG)',
      downloadPng: 'Save PNG',
      editSlipValues: 'Order / Payment Details',
      selectOrder: 'Linked Order',
      pngReadyHint: 'Parchi PNG downloaded and ready — attach or paste in WhatsApp.',
      back: 'Back',
    },
    notify: {
      title: 'Choose Notification Type',
      subtitle: 'Send customers notifications based on their order status.',
      newOrder: 'New Order Confirmation',
      orderReady: 'Order Ready',
      pendingPayment: 'Pending Payment',
      thankYou: 'Thank You For Order',
      pendingAmount: 'Pending Amount',
      amount: 'Amount',
    },
    measurements: {
      qameezLength: 'Qameez Length',
      shirt: 'Shirt',
      arm: 'Arm',
      shoulder: 'Shoulder',
      throat: 'Throat',
      chest: 'Chest',
      fitting: 'Fitting',
      ghera: 'Ghera',
      shalwar: 'Shalwar',
      pancha: 'Pancha',
      cuffWidth: 'Cuff Width',
      cuffHeight: 'Cuff Height',
    },
    flags: {
      doubleStitch: 'Double stitch',
      design: 'Design',
      frontPocket: 'Front Pocket',
      zipHip: 'Zip/Hip',
      qaf: 'Qaf',
      roundArm: 'Round Arm',
      stud: 'Stud',
      chakStrip: 'Chak Strip',
      trouserPocket: 'Trouser Pocket',
      silkThread: 'Silk Thread',
      netJali: 'Net (Jali)',
    },
    options: {
      Collar: 'Collar',
      Baan: 'Baan',
      Round: 'Round',
      Choras: 'Choras',
      'Shalwar Simple': 'Shalwar Simple',
      'Shalwar Trouser': 'Shalwar Trouser',
      Simple: 'Simple',
      Stylish: 'Stylish',
      One: 'One',
      Two: 'Two',
      'No Pocket': 'No Pocket',
      Yes: 'Yes',
      No: 'No',
      'Single Stitch': 'Single Stitch',
      'Double Stitch': 'Double Stitch',
      Jali: 'Jali',
      Kanta: 'Kanta',
      'Jali + Kanta': 'Jali + Kanta',
    },
    orders: {
      title: 'All Orders',
      newOrder: 'New Order',
      editOrder: 'Edit Order',
      filterAll: 'All',
      customer: 'Customer',
      selectCustomer: 'Select a customer',
      garmentType: 'Garment Type',
      suitCount: 'Suits',
      totalAmount: 'Total Amount',
      advancePaid: 'Advance Paid',
      balanceDue: 'Balance Due',
      deliveryDate: 'Delivery Date',
      status: 'Status',
      notes: 'Stitching Notes',
      emptyTitle: 'No tailoring orders yet',
      emptyDesc: 'Book a stitching order for any customer to track progress, delivery dates, and balances.',
      shareReceipt: 'Share Receipt',
      deliveredLocked: 'Delivered orders are finalized and locked.',
      statuses: {
        pending: 'Pending',
        stitching: 'Stitching',
        ready: 'Ready',
        delivered: 'Delivered',
      },
    },
    daily: {
      title: 'Daily Register',
      subtitle: 'Auto-schedules daily suits & skips Friday holidays.',
      addSuit: 'Add Suit',
      editEntry: 'Edit Entry',
      dailyLimit: 'Daily Limit',
      suitsPerDay: 'suits/day',
      bookedUntil: 'Work Booked Until',
      nextFreeDay: 'Next Open Slot',
      freeSlots: 'free',
      pendingSuits: 'Pending Suits',
      completedSuits: 'Completed',
      noPendingWork: 'Clear — Open today',
      fridayHoliday: 'Friday Holiday',
      fridaySkippedNote: 'Fridays are skipped automatically',
      todayBadge: 'Today',
      showPastDays: 'Show Past Days',
      hidePastDays: 'Hide Past Days',
      customerName: 'Customer Name',
      customerPlaceholder: 'Type or pick customer name',
      suitCount: 'Number of Suits',
      startFromDate: 'Start From Date',
      notes: 'Note (Optional)',
      notesPlaceholder: 'e.g. Urgent, Eid, Shalwar Kameez',
      autoSplitPreview: 'Auto-Schedule Preview',
      existingCount: 'Existing',
      addingCount: 'Adding',
      totalCount: 'Total',
      emptyDay: 'No suits added yet',
      tapToCrossOut: 'Tap any name to mark stitched (cross out)',
      saveSuits: 'Add to Register',
      saveChanges: 'Save Changes',
      confirmDelete: 'Remove this entry from the daily register?',
    },
    settings: {
      title: 'Settings',
      shopProfile: 'Tailor Shop Profile',
      editProfile: 'Edit Profile',
      displayName: 'Tailor Name',
      shopName: 'Shop Name',
      shopSubName: 'Parchi Shop Name / Address (Below Title)',
      shopSubNamePlaceholder: 'Shown below Expert Tailor NoteBook on Parchi',
      language: 'Language',
      unit: 'Measurement Unit',
      inches: 'Inches (in)',
      centimeters: 'Centimeters (cm)',
      backupRecords: 'Backup Records',
      exportJson: 'Export Backup (JSON)',
      importJson: 'Import Backup (JSON)',
      importing: 'Importing backup...',
      importSuccess: 'Backup restored:',
      importInvalid: 'Please select a valid Tailor NoteBook JSON backup file.',
      personalize: 'Personalize',
      keepScreenOn: 'Keep Screen On',
      keepScreenOnDesc: 'Prevent screen timeout while taking measurements',
      support: 'Support & Info',
      shareApp: 'Share App',
      privacyPolicy: 'Privacy Policy',
      terms: 'Terms and Conditions',
      logout: 'Logout',
    },
  },
  ur: {
    appName: 'ایکسپرٹ ٹیلر نوٹ بک',
    nav: {
      home: 'ہوم',
      daily: 'روزانہ کام',
      customers: 'تمام گاہک',
      orders: 'تمام آرڈرز',
      settings: 'سیٹنگز',
    },
    home: {
      welcome: 'خوش آمدید',
      totalCustomers: 'کل گاہک',
      newCustomers: 'اس ماہ نئے',
      activeOrders: 'جاری آرڈرز',
      readyOrders: 'تیار سوٹ',
      lastBackup: 'آخری بیک اپ',
      never: 'ابھی نہیں',
      syncNow: 'ابھی محفوظ کریں',
      synced: 'کلاؤڈ سے منسلک',
      quickActions: 'فوری عمل',
      newCustomer: 'نیا گاہک',
      newOrder: 'نیا آرڈر',
      allCustomers: 'تمام گاہک',
      allOrders: 'تمام آرڈرز',
      recentOrders: 'حالیہ اور جاری آرڈرز',
      viewAll: 'سب دیکھیں',
      noOrdersYet: 'ابھی کوئی آرڈر درج نہیں ہے',
      createFirstOrder: 'پہلا آرڈر بنائیں',
    },
    customers: {
      title: 'تمام گاہک',
      searchPlaceholder: 'نام، آئی ڈی یا فون نمبر سے تلاش کریں',
      searchHint: 'نام، آئی ڈی یا فون نمبر سے تلاش کریں',
      countLabel: 'گاہک',
      noCustomers: 'ابھی کوئی گاہک شامل نہیں کیا گیا',
      noMatches: 'کوئی گاہک نہیں ملا',
      addCustomer: 'گاہک شامل کریں',
      editCustomer: 'گاہک میں ترمیم',
      contactDetails: 'رابطہ کی تفصیلات',
      serialNumber: 'سیریل نمبر',
      name: 'نام',
      nick: 'عرفی نام',
      address: 'پتہ',
      phone: 'فون نمبر',
      phoneHint: 'ملکی کوڈ کے ساتھ نمبر درج کریں، مثلاً +92333XXXXXXX',
      measurement: 'ناپ کی تفصیل',
      fractionNote: 'نوٹ: (¼ = 0.25)   (½ = 0.5)   (¾ = 0.75)',
      moreInfo: 'مزید معلومات',
      extraInfo: 'اضافی ہدایات',
      save: 'محفوظ کریں',
      saving: 'محفوظ ہو رہا ہے...',
      cancel: 'منسوخ',
      delete: 'حذف کریں',
      confirmDelete: 'کیا آپ اس گاہک کا ریکارڈ حذف کرنا چاہتے ہیں؟',
      avatarColor: 'رنگ منتخب کریں',
      typeOfGala: 'گلے کی قسم',
      typeOfGhara: 'گھیرا کی قسم',
      typeOfShalwar: 'شلوار کی قسم',
      button: 'بٹن',
      sidePockets: 'سائیڈ جیب',
      frontPocket: 'سامنے جیب',
      shalwarPocket: 'شلوار جیب',
      typeOfStitch: 'سلائی کی قسم',
      typeOfPancha: 'پائنچہ کی قسم',
      fieldRequired: 'براہ کرم یہ خانہ پُر کریں',
      shareSlip: 'پرچی شیئر کریں',
      newOrderForCustomer: 'نیا آرڈر',
      measurementsRecorded: 'ناپ محفوظ ہیں',
      customerDetails: 'گاہک کی تفصیلات',
      whatsapp: 'واٹس ایپ',
      call: 'کال',
      print: 'پرنٹ',
      notify: 'اطلاع',
      edit: 'ترمیم',
      sortAZ: 'ترتیب: A–Z',
      sortZA: 'ترتیب: Z–A',
      sortNewest: 'ترتیب: نیا پہلے',
    },
    print: {
      title: 'ٹیلر پرچی (پرنٹ اور شیئر)',
      subtitle: 'پرچی پرنٹ کریں یا واٹس ایپ پر PNG تصویر بھیجیں۔',
      measureAndDetails: 'ناپ + سلائی کی تفصیلات',
      measureOnly: 'صرف ناپ',
      detailsOnly: 'سلائی کی تفصیلات',
      templateBoth: 'ٹیمپلیٹ: ناپ + سلائی کی تفصیلات',
      printNow: 'پرچی پرنٹ کریں',
      whatsappPng: 'واٹس ایپ (PNG)',
      downloadPng: 'تصویر محفوظ کریں',
      editSlipValues: 'آرڈر اور ادائیگی کی تفصیل',
      selectOrder: 'آرڈر منتخب کریں',
      pngReadyHint: 'پرچی PNG ڈاؤن لوڈ ہو گئی ہے — واٹس ایپ چیٹ میں بھیجیں۔',
      back: 'واپس',
    },
    notify: {
      title: 'اطلاع کی قسم منتخب کریں',
      subtitle: 'آرڈر کی حالت کے مطابق گاہک کو اطلاع بھیجیں۔',
      newOrder: 'نئے آرڈر کی تصدیق',
      orderReady: 'آرڈر تیار ہے',
      pendingPayment: 'بقایا ادائیگی',
      thankYou: 'آرڈر کا شکریہ',
      pendingAmount: 'بقایا رقم',
      amount: 'رقم',
    },
    measurements: {
      qameezLength: 'قمیض لمبائی',
      shirt: 'شرٹ',
      arm: 'بازو',
      shoulder: 'کندھا',
      throat: 'گلا',
      chest: 'چھاتی',
      fitting: 'فٹنگ',
      ghera: 'گھیرا',
      shalwar: 'شلوار',
      pancha: 'پائنچہ',
      cuffWidth: 'کف چوڑائی',
      cuffHeight: 'کف اونچائی',
    },
    flags: {
      doubleStitch: 'ڈبل سلائی',
      design: 'ڈیزائن',
      frontPocket: 'سامنے جیب',
      zipHip: 'زپ / ہپ',
      qaf: 'کف',
      roundArm: 'گول بازو',
      stud: 'سٹیڈ بٹن',
      chakStrip: 'چاک پٹی',
      trouserPocket: 'ٹراؤزر جیب',
      silkThread: 'ریشمی دھاگہ',
      netJali: 'جالی',
    },
    options: {
      Collar: 'کالر',
      Baan: 'بین',
      Round: 'گول',
      Choras: 'چورس',
      'Shalwar Simple': 'سادہ شلوار',
      'Shalwar Trouser': 'شلوار ٹراؤزر',
      Simple: 'سادہ',
      Stylish: 'اسٹائلش',
      One: 'ایک',
      Two: 'دو',
      'No Pocket': 'کوئی جیب نہیں',
      Yes: 'ہاں',
      No: 'نہیں',
      'Single Stitch': 'سنگل سلائی',
      'Double Stitch': 'ڈبل سلائی',
      Jali: 'جالی',
      Kanta: 'کانٹا',
      'Jali + Kanta': 'جالی + کانٹا',
    },
    orders: {
      title: 'تمام آرڈرز',
      newOrder: 'نیا آرڈر',
      editOrder: 'آرڈر میں ترمیم',
      filterAll: 'سب',
      customer: 'گاہک',
      selectCustomer: 'گاہک منتخب کریں',
      garmentType: 'سوٹ کی قسم',
      suitCount: 'تعداد',
      totalAmount: 'کل رقم',
      advancePaid: 'ایڈوانس',
      balanceDue: 'بقایا رقم',
      deliveryDate: 'واپسی کی تاریخ',
      status: 'حالت',
      notes: 'سلائی نوٹس',
      emptyTitle: 'ابھی کوئی آرڈر موجود نہیں',
      emptyDesc: 'کسی بھی گاہک کے لیے نیا آرڈر درج کریں تاکہ سلائی اور ادائیگی کا ریکارڈ رہے۔',
      shareReceipt: 'رسید شیئر کریں',
      deliveredLocked: 'مکمل شدہ آرڈر لاک ہو چکے ہیں۔',
      statuses: {
        pending: 'زیر التواء',
        stitching: 'سلائی جاری',
        ready: 'تیار',
        delivered: 'حوالے کر دیا',
      },
    },
    daily: {
      title: 'روزانہ رجسٹر',
      subtitle: 'روزانہ کے سوٹ خودکار تاریخوں میں تقسیم ہوں گے (جمعہ چھٹی)۔',
      addSuit: 'سوٹ شامل کریں',
      editEntry: 'ترمیم کریں',
      dailyLimit: 'روزانہ کی حد',
      suitsPerDay: 'سوٹ روزانہ',
      bookedUntil: 'کام کس تاریخ تک ہے',
      nextFreeDay: 'اگلا خالی دن',
      freeSlots: 'خالی',
      pendingSuits: 'باقی سوٹ',
      completedSuits: 'مکمل شدہ',
      noPendingWork: 'کام مکمل — آج خالی ہے',
      fridayHoliday: 'جمعہ — چھٹی',
      fridaySkippedNote: 'جمعہ کی چھٹی خودکار چھوڑ دی جاتی ہے',
      todayBadge: 'آج',
      showPastDays: 'پچھلے دن دکھائیں',
      hidePastDays: 'پچھلے دن چھپائیں',
      customerName: 'گاہک کا نام',
      customerPlaceholder: 'نام لکھیں یا فہرست سے منتخب کریں',
      suitCount: 'سوٹ کی تعداد',
      startFromDate: 'کس تاریخ سے شروع کریں',
      notes: 'نوٹ (اختیاری)',
      notesPlaceholder: 'مثلاً ارجنٹ، عید، شلوار قمیض',
      autoSplitPreview: 'خودکار تقسیم کا نقشہ',
      existingCount: 'پہلے سے',
      addingCount: 'نئے',
      totalCount: 'کل',
      emptyDay: 'ابھی کوئی سوٹ درج نہیں',
      tapToCrossOut: 'جو سوٹ سلائی ہو جائے اس کے نام پر کلک کر کے کاٹ دیں',
      saveSuits: 'رجسٹر میں محفوظ کریں',
      saveChanges: 'تبدیلیاں محفوظ کریں',
      confirmDelete: 'کیا آپ اس اندراج کو روزانہ رجسٹر سے حذف کرنا چاہتے ہیں؟',
    },
    settings: {
      title: 'سیٹنگز',
      shopProfile: 'درزی شاپ پروفائل',
      editProfile: 'پروفائل ترمیم',
      displayName: 'نام',
      shopName: 'دکان کا نام',
      shopSubName: 'پرچی شاپ کا نام / پتہ (عنوان کے نیچے)',
      shopSubNamePlaceholder: 'پرچی پر ایکسپرٹ ٹیلر نوٹ بک کے نیچے نظر آئے گا',
      language: 'زبان',
      unit: 'ناپ کی اکائی',
      inches: 'انچ (in)',
      centimeters: 'سینٹی میٹر (cm)',
      backupRecords: 'ریکارڈ بیک اپ',
      exportJson: 'بیک اپ ڈاؤن لوڈ (JSON)',
      importJson: 'بیک اپ واپس لائیں (JSON)',
      importing: 'ریکارڈ منتقل ہو رہا ہے...',
      importSuccess: 'ریکارڈ منتقل ہو گیا:',
      importInvalid: 'براہ کرم درست JSON بیک اپ فائل منتخب کریں۔',
      personalize: 'ذاتی ترجیحات',
      keepScreenOn: 'اسکرین آن رکھیں',
      keepScreenOnDesc: 'ناپ لیتے وقت اسکرین بند نہ ہو',
      support: 'مدد اور معلومات',
      shareApp: 'ایپ شیئر کریں',
      privacyPolicy: 'پرائیویسی پالیسی',
      terms: 'شرائط و ضوابط',
      logout: 'لاگ آؤٹ',
    },
  },
};
