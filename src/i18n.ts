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
    profilePhoto: string;
    chooseFromGallery: string;
    takePhoto: string;
    removePhoto: string;
    cancel: string;
    photoError: string;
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
    sortSerial: string;
    optionalTag: string;
    categories: {
      gents: string;
      pant_shirt: string;
      coat: string;
      ladies: string;
    };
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
    deliveryDate: string;
    totalSuits: string;
    totalPayment: string;
    advancePayment: string;
    remainingPayment: string;
  };
  measurements: Record<Exclude<keyof Measurements, 'shirt'>, string>;
  extraMeasurements: Record<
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
    | 'pancha',
    string
  >;
  extraStyleLabels: Record<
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
    | 'ladiesInner',
    string
  >;
  extraStyleOptions: Record<string, string>;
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
    autoAddDaily: string;
    bookedUntilLabel: string;
    noBookedWork: string;
    useAutoDate: string;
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
    shopAddress: string;
    shopAddressPlaceholder: string;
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
    refreshApp: string;
    refreshAppDesc: string;
    refreshingApp: string;
    refreshOffline: string;
    bill: string;
    billDesc: string;
    notification: string;
    notificationDesc: string;
    contactUs: string;
    contactTeamTitle: string;
    contactTeamSubtitle: string;
    whatsappLabel: string;
    emailLabel: string;
    callLabel: string;
    logout: string;
  };
  bill: {
    title: string;
    subtitle: string;
    backToSettings: string;
    billNumber: string;
    billDate: string;
    billToName: string;
    billToNamePlaceholder: string;
    billToPhone: string;
    billToPhonePlaceholder: string;
    customerRow: string;
    pickCustomer: string;
    searchCustomer: string;
    orEnterManually: string;
    customerName: string;
    customerPhone: string;
    description: string;
    descriptionPlaceholder: string;
    useOrder: string;
    suits: string;
    ratePerSuit: string;
    rowTotal: string;
    amount: string;
    advance: string;
    balance: string;
    addCustomerRow: string;
    removeRow: string;
    notes: string;
    notesPlaceholder: string;
    summaryTitle: string;
    totalCustomers: string;
    totalSuits: string;
    grandTotal: string;
    totalAdvance: string;
    netBalance: string;
    clearBill: string;
    noSavedMatches: string;
    entryTab: string;
    parchiTab: string;
    whatsappBtn: string;
    printBtn: string;
    printPreviewTitle: string;
    printPreviewSub: string;
    printNowBtn: string;
    savePngBtn: string;
    pngReadyHint: string;
  };
  manualNotify: {
    backToSettings: string;
    customerInfoTitle: string;
    manualNamePlaceholder: string;
    phoneOptional: string;
    serialOptional: string;
    printBtn: string;
    savePngBtn: string;
    whatsappBtn: string;
  };
  driveSync: {
    confirmTitle: string;
    confirmBody: string;
    confirmButton: string;
    syncedSuccess: string;
    offlineError: string;
    authCancelled: string;
  };
  subscription: {
    trialBannerPrefix: string;
    daysLeft: string;
    dayLeft: string;
    expiresOn: string;
    planLabel: string;
    statusTrial: string;
    statusActive: string;
    statusLifetime: string;
    statusExpired: string;
    statusBlocked: string;
    lockTitleExpired: string;
    lockTitleBlocked: string;
    lockSubtitleExpired: string;
    lockSubtitleBlocked: string;
    clockTamperedNote: string;
    dataSafeNote: string;
    monthlyLabel: string;
    yearlyLabel: string;
    perMonth: string;
    perYear: string;
    whatsappCta: string;
    whatsappHint: string;
    checkStatus: string;
    checkingStatus: string;
    stillExpired: string;
    adminPanelTitle: string;
    adminPanelDesc: string;
    openAdminPanel: string;
    registeredUsers: string;
    searchPlaceholder: string;
    refreshList: string;
    loadingUsers: string;
    noUsersFound: string;
    loadError: string;
    actionError: string;
    lifetimeBadge: string;
    adminBadge: string;
    statTotal: string;
    statTrial: string;
    statActive: string;
    statLifetime: string;
    statExpired: string;
    btnPlus1Mo: string;
    btnPlus6Mo: string;
    btnPlus1Yr: string;
    btnLifetime: string;
    btnTrial7: string;
    btnTrial30: string;
    btnBlock: string;
    btnUnblock: string;
    filterAll: string;
    userSince: string;
    phoneLabel: string;
    noPhone: string;
    noShopName: string;
    backToSettings: string;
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
      profilePhoto: 'Profile Photo',
      chooseFromGallery: 'Choose from Gallery',
      takePhoto: 'Take Photo',
      removePhoto: 'Remove Photo',
      cancel: 'Cancel',
      photoError: 'Could not save photo. Please try a smaller image.',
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
      sortSerial: 'Sort: Serial #',
      optionalTag: 'Optional',
      categories: {
        gents: 'Shalwar Qameez',
        pant_shirt: 'Pant Shirt',
        coat: 'Coat',
        ladies: 'Ladies',
      },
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
      deliveryDate: 'Delivery Date',
      totalSuits: 'Total Suits',
      totalPayment: 'Total Payment',
      advancePayment: 'Advance Payment',
      remainingPayment: 'Balance Due',
    },
    measurements: {
      qameezLength: 'Qameez Length',
      arm: 'Arm',
      shoulder: 'Shoulder',
      throat: 'Throat',
      chest: 'Chest',
      fitting: 'Fitting',
      ghera: 'Ghera',
      shalwar: 'Shalwar',
      pancha: 'Pancha',
      cuffWidth: 'Cuff Width',
      cuffHeight: 'Cuff Length',
    },
    extraMeasurements: {
      shirtLength: 'Shirt Length',
      chest: 'Chest',
      waist: 'Waist',
      shoulder: 'Shoulder',
      sleeve: 'Sleeve',
      collar: 'Collar',
      cuff: 'Cuff',
      pantLength: 'Pant Length',
      pantWaist: 'Pant Waist',
      hip: 'Hip',
      thigh: 'Thigh',
      knee: 'Knee',
      bottom: 'Bottom',
      coatLength: 'Coat Length',
      halfBack: 'Half Back',
      crossFront: 'Cross Front',
      armhole: 'Armhole',
      kameezLength: 'Kameez Length',
      damman: 'Damman',
      chaak: 'Chaak',
      arm: 'Sleeve',
      mori: 'Sleeve Mori',
      neckFront: 'Front Neck',
      neckBack: 'Back Neck',
      shalwarLength: 'Shalwar / Trouser',
      pancha: 'Pancha',
    },
    extraStyleLabels: {
      psCollarType: 'Collar Type',
      psCuffStyle: 'Cuff Style',
      psShirtFitting: 'Shirt Fitting',
      psShirtPocket: 'Shirt Pocket',
      psPantPleats: 'Pant Pleats',
      psPantPocket: 'Pant Pocket',
      psBackPocket: 'Back Pocket',
      coatStyle: 'Coat Style',
      coatButtons: 'Buttons',
      coatLapel: 'Lapel Style',
      coatVent: 'Back Vent',
      ladiesNeck: 'Neck Style',
      ladiesBottom: 'Bottom Type',
      ladiesDupatta: 'Dupatta / Lace',
      ladiesZip: 'Zip',
      ladiesInner: 'Inner / Lining',
    },
    extraStyleOptions: {
      Simple: 'Simple',
      Cutaway: 'Cutaway',
      'Button Down': 'Button Down',
      'Single Cuff': 'Single Cuff',
      'Double Cuff': 'Double Cuff',
      'Cut Cuff': 'Cut Cuff',
      'Slim Fit': 'Slim Fit',
      'Regular Fit': 'Regular Fit',
      Yes: 'Yes',
      No: 'No',
      'No Pleats': 'No Pleats',
      'Single Pleat': 'Single Pleat',
      'Double Pleat': 'Double Pleat',
      'Cross Pocket': 'Cross Pocket',
      'Straight Pocket': 'Straight Pocket',
      One: 'One',
      Two: 'Two',
      'No Pocket': 'No Pocket',
      'Single Breasted': 'Single Breasted',
      'Double Breasted': 'Double Breasted',
      'Prince Coat': 'Prince Coat',
      Waistcoat: 'Waistcoat',
      'One Button': 'One Button',
      'Two Button': 'Two Button',
      'Three Button': 'Three Button',
      'Notch Lapel': 'Notch Lapel',
      'Peak Lapel': 'Peak Lapel',
      'Shawl Lapel': 'Shawl Lapel',
      'Center Vent': 'Center Vent',
      'Side Vent': 'Side Vent',
      'No Vent': 'No Vent',
      Round: 'Round',
      'V-Neck': 'V-Neck',
      Boat: 'Boat',
      Ban: 'Ban',
      'Simple Shalwar': 'Simple Shalwar',
      Trouser: 'Trouser',
      Capri: 'Capri',
      Plazo: 'Plazo',
      Picot: 'Picot',
      Lace: 'Lace',
      'Back Zip': 'Back Zip',
      'Side Zip': 'Side Zip',
      'No Zip': 'No Zip',
      'With Inner': 'With Inner',
      'No Inner': 'No Inner',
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
      autoAddDaily: 'Auto-add to Daily Register',
      bookedUntilLabel: 'Daily Register booked until',
      noBookedWork: 'Open today (no pending work)',
      useAutoDate: 'Use auto date',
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
      shopSubName: 'Shop Name',
      shopSubNamePlaceholder: 'Enter your tailor shop name',
      shopAddress: 'Shop Address',
      shopAddressPlaceholder: 'Shown below shop name on Parchi',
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
      refreshApp: 'Refresh App / Check Updates',
      refreshAppDesc: 'Load newly pushed changes & latest app version',
      refreshingApp: 'Updating...',
      refreshOffline: 'Connect to internet to check updates',
      bill: 'Bill',
      billDesc: 'Combine 2 or more customers into a single bill',
      notification: 'Notification',
      notificationDesc: 'Send or print manual notifications for unsaved customers',
      contactUs: 'Contact Us',
      contactTeamTitle: 'Contact Our Support Team',
      contactTeamSubtitle: 'If you have any question. Please feel free to contact us.',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'Email',
      callLabel: 'Call',
      logout: 'Logout',
    },
    bill: {
      title: 'Bill',
      subtitle: 'Create one combined bill for multiple customers on a single page.',
      backToSettings: 'Settings',
      billNumber: 'Bill No.',
      billDate: 'Date',
      billToName: 'Bill To (Name)',
      billToNamePlaceholder: 'Name on bill',
      billToPhone: 'Mobile Number',
      billToPhonePlaceholder: '+923...',
      customerRow: 'Customer',
      pickCustomer: 'Select Saved Customer',
      searchCustomer: 'Search name, serial or phone...',
      orEnterManually: 'Manual Entry',
      customerName: 'Customer Name',
      customerPhone: 'Phone (Optional)',
      description: 'Garment / Item Details',
      descriptionPlaceholder: 'e.g. Shalwar Qameez, Coat',
      useOrder: 'Fill from Order',
      suits: 'Suits',
      ratePerSuit: 'Silai / Suit',
      rowTotal: 'Total (Auto)',
      amount: 'Amount',
      advance: 'Advance',
      balance: 'Balance',
      addCustomerRow: 'Add Customer to Bill',
      removeRow: 'Remove',
      notes: 'Bill Notes (Optional)',
      notesPlaceholder: 'Extra note for this combined bill...',
      summaryTitle: 'Combined Bill Summary',
      totalCustomers: 'Customers',
      totalSuits: 'Total Suits',
      grandTotal: 'Grand Total',
      totalAdvance: 'Total Advance',
      netBalance: 'Balance Due',
      clearBill: 'Clear Bill',
      noSavedMatches: 'No matching saved customers',
      entryTab: 'Bill Details',
      parchiTab: 'Bill Parchi',
      whatsappBtn: 'WhatsApp',
      printBtn: 'Print',
      printPreviewTitle: 'Bill Print Preview (4.50" × 6.50")',
      printPreviewSub: 'Standard Parchi size — 4.50 in width × 6.50 in height.',
      printNowBtn: 'Print Now',
      savePngBtn: 'Save PNG',
      pngReadyHint: 'Bill Parchi PNG downloaded and ready — attach or paste in WhatsApp.',
    },
    manualNotify: {
      backToSettings: 'Settings',
      customerInfoTitle: 'Customer Details (Manual)',
      manualNamePlaceholder: 'Type customer name',
      phoneOptional: 'WhatsApp Number (Optional)',
      serialOptional: 'Serial # (Optional)',
      printBtn: 'Print',
      savePngBtn: 'Save PNG',
      whatsappBtn: 'WhatsApp',
    },
    driveSync: {
      confirmTitle: 'Sync Cloud Backup?',
      confirmBody:
        'Merge and save your latest customers, orders, and daily register securely to your private cloud account?',
      confirmButton: 'Sync Now',
      syncedSuccess: 'Synced to your private cloud backup',
      offlineError: 'Connect to the internet to sync your cloud backup.',
      authCancelled: 'Could not sync right now. Please check your internet and try again.',
    },
    subscription: {
      trialBannerPrefix: 'Free Trial',
      daysLeft: 'days left',
      dayLeft: 'day left',
      expiresOn: 'Valid until',
      planLabel: 'Subscription',
      statusTrial: 'Free Trial',
      statusActive: 'Active',
      statusLifetime: 'Lifetime Free',
      statusExpired: 'Expired',
      statusBlocked: 'Blocked',
      lockTitleExpired: 'Your Free Trial / Plan Has Ended',
      lockTitleBlocked: 'Your Account Is Blocked',
      lockSubtitleExpired:
        'To continue using Expert Tailor NoteBook, please contact us on WhatsApp to activate your plan.',
      lockSubtitleBlocked:
        'Access to this account has been paused. Please contact us on WhatsApp for assistance.',
      clockTamperedNote:
        'Phone date looks incorrect. Please turn on automatic date/time and connect to the internet.',
      dataSafeNote: 'All your customers, measurements, and orders are 100% safe.',
      monthlyLabel: 'Monthly Plan',
      yearlyLabel: 'Yearly Plan',
      perMonth: '/ month',
      perYear: '/ year',
      whatsappCta: 'Activate on WhatsApp',
      whatsappHint: 'Send a message on WhatsApp with your email to activate instantly.',
      checkStatus: 'Check Status / Unlock',
      checkingStatus: 'Checking...',
      stillExpired: 'Plan is still inactive. Contact us on WhatsApp.',
      adminPanelTitle: 'Admin Panel',
      adminPanelDesc: 'Manage user trials, paid subscriptions, and free access',
      openAdminPanel: 'Manage Users',
      registeredUsers: 'Registered Users',
      searchPlaceholder: 'Search name, email, shop or phone...',
      refreshList: 'Refresh',
      loadingUsers: 'Loading users...',
      noUsersFound: 'No users found',
      loadError: 'Could not load users. Check internet and try again.',
      actionError: 'Could not update user plan. Please try again.',
      lifetimeBadge: 'Lifetime',
      adminBadge: 'Admin',
      statTotal: 'Total',
      statTrial: 'Trial',
      statActive: 'Active',
      statLifetime: 'Free',
      statExpired: 'Expired',
      btnPlus1Mo: '+1 Mo',
      btnPlus6Mo: '+6 Mo',
      btnPlus1Yr: '+1 Yr',
      btnLifetime: 'Lifetime Free',
      btnTrial7: '+7d Trial',
      btnTrial30: '+30d Trial',
      btnBlock: 'Block',
      btnUnblock: 'Unblock',
      filterAll: 'All',
      userSince: 'Joined',
      phoneLabel: 'Phone',
      noPhone: 'No phone',
      noShopName: 'Shop name not set',
      backToSettings: 'Settings',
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
      profilePhoto: 'پروفائل تصویر',
      chooseFromGallery: 'گیلری سے منتخب کریں',
      takePhoto: 'کیمرہ سے تصویر لیں',
      removePhoto: 'تصویر ہٹائیں',
      cancel: 'بند کریں',
      photoError: 'تصویر محفوظ نہیں ہو سکی۔ براہ کرم دوسری تصویر آزمائیں۔',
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
      sortSerial: 'ترتیب: سیریل نمبر',
      optionalTag: 'اختیاری',
      categories: {
        gents: 'شلوار قمیض',
        pant_shirt: 'پینٹ شرٹ',
        coat: 'کوٹ',
        ladies: 'لیڈیز',
      },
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
      deliveryDate: 'واپسی کی تاریخ',
      totalSuits: 'کل سوٹ',
      totalPayment: 'کل ادائیگی',
      advancePayment: 'ایڈوانس ادائیگی',
      remainingPayment: 'بقایا ادائیگی',
    },
    measurements: {
      qameezLength: 'قمیض لمبائی',
      arm: 'بازو',
      shoulder: 'کندھا',
      throat: 'گلا',
      chest: 'چھاتی',
      fitting: 'فٹنگ',
      ghera: 'گھیرا',
      shalwar: 'شلوار',
      pancha: 'پائنچہ',
      cuffWidth: 'کف چوڑائی',
      cuffHeight: 'کف لمبائی',
    },
    extraMeasurements: {
      shirtLength: 'شرٹ لمبائی',
      chest: 'چھاتی',
      waist: 'کمر',
      shoulder: 'کندھا',
      sleeve: 'بازو',
      collar: 'کالر',
      cuff: 'کف',
      pantLength: 'پینٹ لمبائی',
      pantWaist: 'پینٹ کمر',
      hip: 'ہپ',
      thigh: 'ران',
      knee: 'گھٹنا',
      bottom: 'باٹم / موری',
      coatLength: 'کوٹ لمبائی',
      halfBack: 'ہاف بیک',
      crossFront: 'کراس فرنٹ',
      armhole: 'مونڈھا / آرم ہول',
      kameezLength: 'قمیض لمبائی',
      damman: 'دامن',
      chaak: 'چاک',
      arm: 'بازو',
      mori: 'بازو موری',
      neckFront: 'اگلا گلا',
      neckBack: 'پچھلا گلا',
      shalwarLength: 'شلوار / ٹراؤزر',
      pancha: 'پائنچہ',
    },
    extraStyleLabels: {
      psCollarType: 'کالر کی قسم',
      psCuffStyle: 'کف اسٹائل',
      psShirtFitting: 'شرٹ فٹنگ',
      psShirtPocket: 'شرٹ جیب',
      psPantPleats: 'پینٹ پلیٹ',
      psPantPocket: 'پینٹ جیب',
      psBackPocket: 'پچھلی جیب',
      coatStyle: 'کوٹ اسٹائل',
      coatButtons: 'بٹن',
      coatLapel: 'لیپل / کالر',
      coatVent: 'بیک چاک',
      ladiesNeck: 'گلے کا ڈیزائن',
      ladiesBottom: 'شلوار / ٹراؤزر',
      ladiesDupatta: 'دوپٹہ / لیس',
      ladiesZip: 'زپ',
      ladiesInner: 'انر / استر',
    },
    extraStyleOptions: {
      Simple: 'سادہ',
      Cutaway: 'کٹ اوے',
      'Button Down': 'بٹن ڈاؤن',
      'Single Cuff': 'سنگل کف',
      'Double Cuff': 'ڈبل کف',
      'Cut Cuff': 'کٹ کف',
      'Slim Fit': 'سلم فٹ',
      'Regular Fit': 'ریگولر فٹ',
      Yes: 'ہاں',
      No: 'نہیں',
      'No Pleats': 'بغیر پلیٹ',
      'Single Pleat': 'سنگل پلیٹ',
      'Double Pleat': 'ڈبل پلیٹ',
      'Cross Pocket': 'کراس جیب',
      'Straight Pocket': 'سیدھی جیب',
      One: 'ایک',
      Two: 'دو',
      'No Pocket': 'کوئی جیب نہیں',
      'Single Breasted': 'سنگل بریسٹ',
      'Double Breasted': 'ڈبل بریسٹ',
      'Prince Coat': 'پرنس کوٹ',
      Waistcoat: 'واسکٹ',
      'One Button': 'ایک بٹن',
      'Two Button': 'دو بٹن',
      'Three Button': 'تین بٹن',
      'Notch Lapel': 'نوچ لیپل',
      'Peak Lapel': 'پیک لیپل',
      'Shawl Lapel': 'شال لیپل',
      'Center Vent': 'سینٹر کٹ',
      'Side Vent': 'سائیڈ کٹ',
      'No Vent': 'بند بیک',
      Round: 'گول',
      'V-Neck': 'وی گلا',
      Boat: 'بوٹ گلا',
      Ban: 'بین',
      'Simple Shalwar': 'سادہ شلوار',
      Trouser: 'ٹراؤزر',
      Capri: 'کیپری',
      Plazo: 'پلازو',
      Picot: 'پیکو',
      Lace: 'لیس',
      'Back Zip': 'پیچھے زپ',
      'Side Zip': 'سائیڈ زپ',
      'No Zip': 'زپ نہیں',
      'With Inner': 'انر کے ساتھ',
      'No Inner': 'بغیر انر',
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
      autoAddDaily: 'روزانہ رجسٹر میں خودکار شامل کریں',
      bookedUntilLabel: 'روزانہ رجسٹر میں کام اس تاریخ تک ہے',
      noBookedWork: 'آج خالی ہے (کوئی زیرِ التواء کام نہیں)',
      useAutoDate: 'خودکار تاریخ لگائیں',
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
      shopSubName: 'دکان کا نام',
      shopSubNamePlaceholder: 'اپنی دکان کا نام لکھیں',
      shopAddress: 'دکان کا پتہ',
      shopAddressPlaceholder: 'پرچی پر دکان کے نام کے نیچے نظر آئے گا',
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
      refreshApp: 'ایپ ریفریش / نئی اپڈیٹ چیک کریں',
      refreshAppDesc: 'نئی تبدیلیاں اور تازہ ترین ورژن لوڈ کریں',
      refreshingApp: 'اپڈیٹ ہو رہا ہے...',
      refreshOffline: 'نئی اپڈیٹ کے لیے انٹرنیٹ آن کریں',
      bill: 'بل (Bill)',
      billDesc: '2 یا زیادہ گاہکوں کا ایک ہی صفحے پر مشترکہ بل بنائیں',
      notification: 'نوٹیفکیشن (Notification)',
      notificationDesc: 'بغیر سیو گاہک کا نام لکھ کر واٹس ایپ یا پرنٹ نکالیں',
      contactUs: 'ہم سے رابطہ کریں',
      contactTeamTitle: 'ہماری سپورٹ ٹیم سے رابطہ کریں',
      contactTeamSubtitle: 'اگر آپ کا کوئی سوال ہو تو بلا جھجھک ہم سے رابطہ کریں۔',
      whatsappLabel: 'واٹس ایپ',
      emailLabel: 'ای میل',
      callLabel: 'کال',
      logout: 'لاگ آؤٹ',
    },
    bill: {
      title: 'بل (Bill)',
      subtitle: 'ایک ہی صفحے پر 2 یا زیادہ گاہکوں کا مشترکہ بل تیار کریں۔',
      backToSettings: 'سیٹنگز',
      billNumber: 'بل نمبر',
      billDate: 'تاریخ',
      billToName: 'بل بنام (نام)',
      billToNamePlaceholder: 'جس کے نام پر بل بنانا ہے',
      billToPhone: 'موبائل نمبر',
      billToPhonePlaceholder: '+923...',
      customerRow: 'گاہک',
      pickCustomer: 'محفوظ گاہک منتخب کریں',
      searchCustomer: 'نام، سیریل یا فون نمبر تلاش کریں...',
      orEnterManually: 'خود لکھیں',
      customerName: 'گاہک کا نام',
      customerPhone: 'فون نمبر (اختیاری)',
      description: 'سوٹ / تفصیل',
      descriptionPlaceholder: 'مثلاً شلوار قمیض، کوٹ',
      useOrder: 'آرڈر سے پُر کریں',
      suits: 'تعداد (سوٹ)',
      ratePerSuit: 'سلائی فی سوٹ',
      rowTotal: 'کل رقم (خودکار)',
      amount: 'کل رقم',
      advance: 'ایڈوانس',
      balance: 'بقایا',
      addCustomerRow: 'مزید گاہک شامل کریں',
      removeRow: 'ہٹائیں',
      notes: 'بل نوٹ (اختیاری)',
      notesPlaceholder: 'اس مشترکہ بل کے لیے کوئی اضافی نوٹ...',
      summaryTitle: 'مشترکہ بل کا خلاصہ',
      totalCustomers: 'کل گاہک',
      totalSuits: 'کل سوٹ',
      grandTotal: 'کل رقم',
      totalAdvance: 'کل ایڈوانس',
      netBalance: 'باقی رقم',
      clearBill: 'نیا بل / صاف کریں',
      noSavedMatches: 'کوئی محفوظ گاہک نہیں ملا',
      entryTab: 'بل تفصیل',
      parchiTab: 'بل پرچی',
      whatsappBtn: 'واٹس ایپ',
      printBtn: 'پرنٹ',
      printPreviewTitle: 'بل پرنٹ پری ویو (4.50 × 6.50 انچ)',
      printPreviewSub: 'معیاری پرچی سائز — 4.50 انچ چوڑائی × 6.50 انچ لمبائی',
      printNowBtn: 'پرنٹ کریں',
      savePngBtn: 'تصویر محفوظ کریں',
      pngReadyHint: 'بل پرچی PNG ڈاؤن لوڈ ہو گئی ہے — واٹس ایپ چیٹ میں بھیجیں۔',
    },
    manualNotify: {
      backToSettings: 'سیٹنگز',
      customerInfoTitle: 'گاہک کی تفصیل (خود لکھیں)',
      manualNamePlaceholder: 'گاہک کا نام لکھیں',
      phoneOptional: 'واٹس ایپ نمبر (اختیاری)',
      serialOptional: 'سیریل نمبر (اختیاری)',
      printBtn: 'پرنٹ',
      savePngBtn: 'تصویر محفوظ',
      whatsappBtn: 'واٹس ایپ',
    },
    driveSync: {
      confirmTitle: 'کلاؤڈ بیک اپ سنک کریں؟',
      confirmBody:
        'کیا آپ اپنے تازہ کسٹمرز، آرڈرز اور روزانہ رجسٹر کو اپنے ذاتی کلاؤڈ اکاؤنٹ میں محفوظ اور اپڈیٹ کرنا چاہتے ہیں؟',
      confirmButton: 'ابھی سنک کریں',
      syncedSuccess: 'آپ کا ریکارڈ کلاؤڈ میں محفوظ ہو گیا',
      offlineError: 'کلاؤڈ بیک اپ سنک کرنے کے لیے انٹرنیٹ آن کریں۔',
      authCancelled: 'ابھی سنک نہیں ہو سکا، براہِ کرم انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔',
    },
    subscription: {
      trialBannerPrefix: 'فری ٹرائل',
      daysLeft: 'دن باقی',
      dayLeft: 'دن باقی',
      expiresOn: 'آخری تاریخ',
      planLabel: 'سبسکرپشن',
      statusTrial: 'فری ٹرائل',
      statusActive: 'فعال (Active)',
      statusLifetime: 'ہمیشہ کے لیے فری',
      statusExpired: 'ختم ہو گیا',
      statusBlocked: 'بلاک',
      lockTitleExpired: 'آپ کا فری ٹرائل / پلان ختم ہو گیا ہے',
      lockTitleBlocked: 'آپ کا اکاؤنٹ بلاک کر دیا گیا ہے',
      lockSubtitleExpired:
        'ایکسپرٹ ٹیلر نوٹ بک دوبارہ شروع کرنے کے لیے براہ کرم واٹس ایپ پر رابطہ کریں۔',
      lockSubtitleBlocked:
        'آپ کے اکاؤنٹ تک رسائی روک دی گئی ہے۔ مدد کے لیے واٹس ایپ پر رابطہ کریں۔',
      clockTamperedNote:
        'فون کی تاریخ درست نہیں لگ رہی۔ براہ کرم تاریخ درست کریں اور انٹرنیٹ آن کریں۔',
      dataSafeNote: 'آپ کے تمام گاہک، ناپ اور آرڈرز کا ریکارڈ 100% محفوظ ہے۔',
      monthlyLabel: 'ماہانہ پلان',
      yearlyLabel: 'سالانہ پلان',
      perMonth: '/ ماہ',
      perYear: '/ سال',
      whatsappCta: 'واٹس ایپ پر ایکٹیویٹ کریں',
      whatsappHint: 'فوری ایکٹیویشن کے لیے اپنا ای میل واٹس ایپ پر بھیجیں۔',
      checkStatus: 'اسٹیٹس چیک کریں / ان لاک',
      checkingStatus: 'چیک ہو رہا ہے...',
      stillExpired: 'پلان ابھی ایکٹیو نہیں ہوا۔ واٹس ایپ پر رابطہ کریں۔',
      adminPanelTitle: 'ایڈمن پینل',
      adminPanelDesc: 'یوزرز کے ٹرائل، فیس پلان اور فری ایکسیس کا انتظام کریں',
      openAdminPanel: 'یوزرز دیکھیں',
      registeredUsers: 'رجسٹرڈ یوزرز',
      searchPlaceholder: 'نام، ای میل، دکان یا فون نمبر تلاش کریں...',
      refreshList: 'ریفریش',
      loadingUsers: 'یوزرز لوڈ ہو رہے ہیں...',
      noUsersFound: 'کوئی یوزر نہیں ملا',
      loadError: 'یوزرز لوڈ نہیں ہو سکے۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔',
      actionError: 'یوزر کا پلان اپڈیٹ نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
      lifetimeBadge: 'لائف ٹائم',
      adminBadge: 'ایڈمن',
      statTotal: 'کل',
      statTrial: 'ٹرائل',
      statActive: 'فعال',
      statLifetime: 'فری',
      statExpired: 'ختم',
      btnPlus1Mo: '+1 ماہ',
      btnPlus6Mo: '+6 ماہ',
      btnPlus1Yr: '+1 سال',
      btnLifetime: 'لائف ٹائم فری',
      btnTrial7: '+7 دن ٹرائل',
      btnTrial30: '+30 دن ٹرائل',
      btnBlock: 'بلاک',
      btnUnblock: 'ان بلاک',
      filterAll: 'سب',
      userSince: 'شمولیت',
      phoneLabel: 'فون',
      noPhone: 'فون درج نہیں',
      noShopName: 'دکان کا نام درج نہیں',
      backToSettings: 'سیٹنگز',
    },
  },
};
