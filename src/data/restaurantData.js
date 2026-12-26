export const RESTAURANT_INFO = {
  name: 'Aurelia',
  tagline: 'Hearth & Table',
  established: '2014',
  addressLine1: '428 Mercer Street, Suite 2',
  addressLine2: 'SoHo, New York, NY 10013',
  fullAddress: '428 Mercer Street, Suite 2, SoHo, New York, NY 10013',
  phone: '+1 (212) 555-0194',
  phoneHref: 'tel:+12125550194',
  email: 'concierge@aureliadining.com',
  emailHref: 'mailto:concierge@aureliadining.com',
  hours: {
    dailyShort: 'Daily: 8:00 am to 11:00 pm',
    breakfast: 'Daily · 8:00 AM – 11:30 AM',
    lunch: 'Daily · 12:00 PM – 3:30 PM',
    dinner: 'Daily · 5:30 PM – 11:00 PM',
  },
  mapsEmbedUrl:
    'https://www.google.com/maps?q=Mercer+Street,+SoHo,+New+York,+NY&output=embed',
  mapsExternalUrl:
    'https://www.google.com/maps/search/?api=1&query=428+Mercer+Street+SoHo+New+York+NY+10013',
  socials: [
    { label: 'Instagram', href: 'https://instagram.com' },
    { label: 'Facebook', href: 'https://facebook.com' },
    { label: 'X / Twitter', href: 'https://x.com' },
    { label: 'YouTube', href: 'https://youtube.com' },
    { label: 'Google Maps', href: 'https://www.google.com/maps/search/?api=1&query=428+Mercer+Street+SoHo+New+York+NY+10013' },
  ],
};

export const HERO_SLIDES = [
  {
    id: 'slide-1',
    subtitle: 'Traditional & Wood-Fired',
    titleLine1: 'For the love of',
    titleLine2: 'exquisite dining',
    description:
      'Gather with the people you cherish and savor heirloom ingredients kissed by white-oak embers.',
    image: '/images/hero-steak.jpg',
    alt: 'Dry-aged prime ribeye carved with rosemary herb butter on matte dark stoneware',
  },
  {
    id: 'slide-2',
    subtitle: 'Seasonal Experience',
    titleLine1: 'Flavors inspired by',
    titleLine2: 'the harvest',
    description:
      'Hand-rolled pasta, coastal shellfish, and rare truffles arranged into timeless courses each evening.',
    image: '/images/hero-pasta.jpg',
    alt: 'Handmade saffron tagliolini pasta crowned with shaved black truffle',
  },
  {
    id: 'slide-3',
    subtitle: 'Candlelit Hospitality',
    titleLine1: 'Where every plate',
    titleLine2: 'tells a story',
    description:
      'Step beneath brushed-brass light for rare cellar pours, attentive service, and unforgettable nights.',
    image: '/images/hero-interior.jpg',
    alt: 'Intimate luxury dark fine dining room illuminated by brass sconces and candlelight',
  },
];

export const SERVICE_CATEGORIES = [
  {
    id: 'Breakfast',
    title: 'Breakfast',
    description: 'Artisanal brioche, poached eggs, and single-origin espresso.',
    image: '/images/service-breakfast.jpg',
    alt: 'Smoked salmon eggs royale over toasted brioche with golden hollandaise',
  },
  {
    id: 'Appetizers',
    title: 'Appetizers',
    description: 'Delicate crudo, seared scallops, and wood-roasted small plates.',
    image: '/images/service-appetizers.jpg',
    alt: 'Golden seared Hokkaido scallops in saffron velouté topped with caviar',
  },
  {
    id: 'Drinks',
    title: 'Drinks',
    description: 'Smoked botanicals, rare vintages, and cellar-aged spirits.',
    image: '/images/service-drinks.jpg',
    alt: 'Smoked amber gold old fashioned cocktail in hand-cut crystal glass',
  },
];

export const MENU_CATEGORIES = [
  'All',
  'Breakfast',
  'Appetizers',
  'Mains',
  'Desserts',
  'Drinks',
];

export const INITIAL_MENU_ITEMS = [
  {
    id: 'item-lobster-tortellini',
    name: 'Saffron Lobster & Truffle Tortellini',
    category: 'Mains',
    description:
      'Butter-poached Maine lobster tail medallion beside handmade black-truffle tortellini in velvet saffron bisque, finished with crispy basil tuile and gold flake.',
    price: 54.0,
    original_price: 68.0,
    badge: 'CHEF OFFER',
    image_url: '/images/special-lobster.jpg',
    dietary_tags: [],
    pairing_note: 'Pairs beautifully with 2020 Meursault Premier Cru or our Smoked Yuzu Spritz.',
    is_special: true,
    is_featured_dish: true,
    is_available: true,
    sort_order: 1,
  },
  {
    id: 'item-eggs-royale',
    name: 'Smoked Salmon Eggs Royale',
    category: 'Breakfast',
    description:
      'Toasted cultured-butter brioche, cold-smoked Atlantic salmon, soft-poached pasture eggs, champagne hollandaise, and cracked Tellicherry pepper.',
    price: 24.0,
    original_price: null,
    badge: 'SEASONAL',
    image_url: '/images/service-breakfast.jpg',
    dietary_tags: [],
    pairing_note: 'Served seamlessly alongside chilled Crémant or a double macchiato.',
    is_special: true,
    is_featured_dish: false,
    is_available: true,
    sort_order: 2,
  },
  {
    id: 'item-hearth-brioche',
    name: 'Truffle Brioche & Soft Scramble',
    category: 'Breakfast',
    description:
      'Griddled sourdough brioche layered with caramelized shallots, chive-infused folded eggs, shaved winter truffle, and aged Comté.',
    price: 22.0,
    original_price: null,
    badge: null,
    image_url: '/images/hero-pasta.jpg',
    dietary_tags: ['V'],
    pairing_note: 'Recommended with single-origin Ethiopian pour-over coffee.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 3,
  },
  {
    id: 'item-hokkaido-scallops',
    name: 'Seared Hokkaido Scallops',
    category: 'Appetizers',
    description:
      'Caramelized day-boat scallops resting in saffron velouté foam, crowned with Oscietra caviar pearls and fragrant chive blossoms.',
    price: 34.0,
    original_price: null,
    badge: 'SPECIAL',
    image_url: '/images/service-appetizers.jpg',
    dietary_tags: ['GF'],
    pairing_note: 'Best enjoyed with chilled Chablis Grand Cru.',
    is_special: true,
    is_featured_dish: false,
    is_available: true,
    sort_order: 4,
  },
  {
    id: 'item-burrata-figs',
    name: 'Burrata & Charred Black Figs',
    category: 'Appetizers',
    description:
      'Hand-pulled Pugliese burrata with fire-blistered black mission figs, 25-year balsamic pearls, toasted Bronte pistachios, and estate olive oil.',
    price: 26.0,
    original_price: null,
    badge: 'NEW',
    image_url: '/images/dish-burrata.jpg',
    dietary_tags: ['V', 'GF'],
    pairing_note: 'Elevated by a crisp glass of Alto Adige Pinot Bianco.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 5,
  },
  {
    id: 'item-prime-ribeye',
    name: 'Dry-Aged Hearth Ribeye',
    category: 'Mains',
    description:
      '45-day dry-aged prime ribeye seared over white oak embers, basted with smoked rosemary marrow butter, charred heirloom carrots, and black garlic jus.',
    price: 78.0,
    original_price: null,
    badge: "CHEF'S PICK",
    image_url: '/images/hero-steak.jpg',
    dietary_tags: ['GF'],
    pairing_note: 'Pairs seamlessly with 2018 Napa Valley Cabernet Sauvignon.',
    is_special: true,
    is_featured_dish: false,
    is_available: true,
    sort_order: 6,
  },
  {
    id: 'item-saffron-tagliolini',
    name: 'Saffron Tagliolini al Tartufo',
    category: 'Mains',
    description:
      'Silky handmade saffron egg ribbons folded with alpine cultured butter, 36-month Parmigiano-Reggiano, crispy sage, and table-shaved black Périgord truffle.',
    price: 42.0,
    original_price: null,
    badge: 'SEASONAL',
    image_url: '/images/hero-pasta.jpg',
    dietary_tags: ['V'],
    pairing_note: 'Classic alongside Barolo Serralunga d’Alba.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 7,
  },
  {
    id: 'item-rohan-duck',
    name: 'Crisp Rohan Duck Breast',
    category: 'Mains',
    description:
      'Dry-hung honey-lacquered duck breast over smoked parsnip purée, glazed chanterelle mushrooms, and velvety blackberry port reduction.',
    price: 52.0,
    original_price: null,
    badge: null,
    image_url: '/images/dish-duck.jpg',
    dietary_tags: ['GF'],
    pairing_note: 'Balanced wonderfully by Oregon Pinot Noir.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 8,
  },
  {
    id: 'item-gold-chocolate-dome',
    name: 'Valrhona Gold Chocolate Sphere',
    category: 'Desserts',
    description:
      'Mirror-gloss 70% dark chocolate ganache tart crowned with 24k gold leaf, roasted hazelnut praline tuile, espresso anglaise, and Madagascar vanilla gelato.',
    price: 21.0,
    original_price: null,
    badge: 'SIGNATURE',
    image_url: '/images/dessert-gold.jpg',
    dietary_tags: ['V'],
    pairing_note: 'Accompany with 20-year Tawny Port or Espresso Martini.',
    is_special: true,
    is_featured_dish: false,
    is_available: true,
    sort_order: 9,
  },
  {
    id: 'item-roasted-fig-tart',
    name: 'Warm Honey Fig & Mascarpone',
    category: 'Desserts',
    description:
      'Caramelized wildflower honey figs nestled in cardamom puff pastry, whipped orange-blossom mascarpone, and toasted pistachio dust.',
    price: 18.0,
    original_price: null,
    badge: null,
    image_url: '/images/dish-burrata.jpg',
    dietary_tags: ['V'],
    pairing_note: 'Lovely with chilled Sauternes.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 10,
  },
  {
    id: 'item-ember-old-fashioned',
    name: 'Aurelia Smoked Old Fashioned',
    category: 'Drinks',
    description:
      'Small-batch Kentucky bourbon stirred with roasted fig bitters, saffron demerara, sculpted orange twist, and aromatic cherrywood smoke.',
    price: 23.0,
    original_price: null,
    badge: 'SIGNATURE',
    image_url: '/images/service-drinks.jpg',
    dietary_tags: ['GF', 'VG'],
    pairing_note: 'Ideal apéritif before dry-aged cuts or duck breast.',
    is_special: true,
    is_featured_dish: false,
    is_available: true,
    sort_order: 11,
  },
  {
    id: 'item-cellar-bordeaux',
    name: 'Grand Cru Cellar Reserve Pour',
    category: 'Drinks',
    description:
      'Sommelier-selected Left Bank Bordeaux served via Coravin preservation system — notes of graphite, dark cassis, cedar, and velvet tannins.',
    price: 36.0,
    original_price: null,
    badge: 'CELLAR',
    image_url: '/images/about-table.jpg',
    dietary_tags: ['GF', 'VG'],
    pairing_note: 'Curated nightly by Head Sommelier Julian Mercer.',
    is_special: false,
    is_featured_dish: false,
    is_available: true,
    sort_order: 12,
  },
];

export const CHEFS = [
  {
    id: 'chef-marcus',
    name: 'Marcus Sterling',
    role: 'Executive Chef & Founder',
    specialty: 'Wood-Fired Cuisine & Dry Aging',
    bio: 'With two decades leading Michelin-recognized kitchens across Lyon, Kyoto, and Manhattan, Marcus anchors Aurelia in open-hearth technique and quiet seasonal restraint.',
    accolade: 'Two Michelin Stars · Alum',
    image: '/images/about-chef.jpg',
    initials: 'MS',
  },
  {
    id: 'chef-elena',
    name: 'Elena Rostova',
    role: 'Executive Pastry Chef',
    specialty: 'Single-Origin Chocolate & Botanicals',
    bio: 'Trained in Paris and Zurich, Elena marries architectural patisserie with warm orchard aromatics—transforming honey, espresso, and dark cacao into unforgettable finales.',
    accolade: 'James Beard Finalist',
    image: '/images/dessert-gold.jpg',
    initials: 'ER',
  },
  {
    id: 'chef-julian',
    name: 'Julian Mercer',
    role: 'Head Sommelier & Beverage Director',
    specialty: 'Old-World Vintages & Smoked Cocktails',
    bio: 'Curator of Aurelia’s 1,400-bottle underground cellar, Julian crafts sensory pairings that bridge biodynamic growers with our bold ember-kissed tasting menu.',
    accolade: 'Master Sommelier Diploma',
    image: '/images/service-drinks.jpg',
    initials: 'JM',
  },
];

export const TESTIMONIALS = [
  {
    id: 'rev-1',
    quote:
      'I wanted to thank you for inviting me down for that extraordinary dinner. The saffron lobster tortellini and smoky ambiance were unlike anything I have experienced in Manhattan.',
    author: 'Eleanor Vance',
    role: 'Architectural Digest Contributor',
    rating: 5,
    avatarInitials: 'EV',
  },
  {
    id: 'rev-2',
    quote:
      'Every detail whispers precision—from the warm beeswax glow to the dry-aged ribeye carved tableside. Aurelia has set a breathtaking standard for contemporary fine dining.',
    author: 'Arthur Pendelton',
    role: 'Verified Guest · OpenTable',
    rating: 5,
    avatarInitials: 'AP',
  },
  {
    id: 'rev-3',
    quote:
      'The chef’s tasting menu paired with Julian’s Bordeaux flights made our tenth anniversary unforgettable. Unhurried pacing, warm hospitality, and flavors that linger all week.',
    author: 'Camille Laurent',
    role: 'Culinary Writer',
    rating: 5,
    avatarInitials: 'CL',
  },
];

export const WHY_CHOOSE_US = [
  {
    id: 'hygienic',
    title: 'Hygienic Food',
    description:
      'Impeccable open-kitchen sanitation, strict temperature traceability, and daily culinary quality audits ensure absolute peace of mind.',
    icon: 'ShieldCheck',
  },
  {
    id: 'fresh',
    title: 'Fresh Ingredients',
    description:
      'Morning deliveries from Hudson Valley organic farms, day-boat coastal fishermen, and heritage mills guarantee peak seasonal purity.',
    icon: 'Leaf',
  },
  {
    id: 'chefs',
    title: 'Professional Chefs',
    description:
      'An acclaimed brigade led by Michelin-trained artisans united by precision fire-cooking, refined sauce craft, and gracious presentation.',
    icon: 'ChefHat',
  },
  {
    id: 'atmosphere',
    title: 'Premium Atmosphere',
    description:
      'Sculpted charcoal plaster, curved velvet banquettes, bespoke brass illumination, and curated acoustic warmth for intimate conversation.',
    icon: 'Sparkles',
  },
];

export const EVENTS_AND_OFFERS = [
  {
    id: 'evt-wine-dinner',
    dateBadge: '18 JAN 2027',
    category: 'CELLAR SERIES',
    title: 'Rare Bordeaux & Black Truffle Tasting Evening',
    shortDesc:
      'An intimate five-course pairing dinner featuring aged Left Bank vintages and freshly shaved Périgord truffles.',
    fullDesc:
      'Join Executive Chef Marcus Sterling and Head Sommelier Julian Mercer inside our candlelit cellar room for an exclusive five-course tasting built around freshly harvested winter Périgord truffles. Each plate is matched with library pours from Pauillac and Saint-Julien.',
    price: '$245 per guest',
    time: '7:00 PM · Limited to 18 guests',
    highlights: [
      'Welcome Champagne reception with truffle gougères',
      'Seared Hokkaido Scallop with Oscietra Caviar',
      'Library Bordeaux vertical flight (1998, 2005, 2016)',
      'Signed tasting menu keepsake card',
    ],
    image: '/images/about-table.jpg',
  },
  {
    id: 'evt-jazz-nights',
    dateBadge: 'EVERY FRIDAY',
    category: 'LIVE SUPPER CLUB',
    title: 'Velvet & Brass: Late-Night Candlelit Jazz',
    shortDesc:
      'Unwind after dinner with live acoustic saxophone trios, smoked botanical cocktails, and midnight tasting plates.',
    fullDesc:
      'Every Friday evening from 9:00 PM until midnight, our lounge transforms into an intimate New York jazz salon. Reserve a velvet banquette to enjoy classic vinyl-inspired quartets alongside our signature Aurelia Smoked Old Fashioned and late-night raw bar.',
    price: 'Complimentary entry with dining reservation',
    time: 'Fridays · 9:00 PM – 12:00 AM',
    highlights: [
      'Live trio performing cool jazz & bossa nova',
      'Exclusive late-night caviar & oyster service',
      '20% privilege on reserve cocktails after 10 PM',
    ],
    image: '/images/hero-interior.jpg',
  },
  {
    id: 'evt-chefs-table',
    dateBadge: 'SEASONAL OFFER',
    category: 'PRIVATE EXPERIENCE',
    title: 'Seven-Course Winter Hearth Chef’s Counter',
    shortDesc:
      'Front-row culinary theater beside the white-oak embers with bespoke courses crafted before your eyes.',
    fullDesc:
      'Reserve our four-seat limestone counter directly facing the wood-fired hearth. Enjoy seven spontaneous courses—including dry-aged ribeye, butter-poached lobster, and tableside gold-leaf chocolate—narrated by the chefs who prepare them.',
    price: '$190 per guest · Wine pairing +$95',
    time: 'Tue – Sun · 6:00 PM & 8:45 PM seatings',
    highlights: [
      'Direct interaction with Executive Chef Marcus Sterling',
      'Off-menu seasonal micro-courses & rare garnishes',
      'Complimentary welcome apéritif upon arrival',
    ],
    image: '/images/hero-steak.jpg',
  },
];

export const INITIAL_DEMO_RESERVATIONS = [
  {
    id: 'demo-res-1',
    confirmation_code: 'AUR-2026-4108',
    name: 'Sophia Bennett',
    phone: '+1 (212) 555-0142',
    email: 'sophia.bennett@example.com',
    reservation_date: '2026-12-28',
    reservation_time: '7:30 PM',
    guests: 4,
    seating: 'Main Dining',
    special_requests: 'Celebrating an anniversary — quiet corner booth if possible.',
    status: 'confirmed',
    created_at: '2026-12-25T14:20:00Z',
  },
  {
    id: 'demo-res-2',
    confirmation_code: 'AUR-2026-4192',
    name: 'Daniel Park',
    phone: '+1 (917) 555-0188',
    email: 'dpark@example.com',
    reservation_date: '2026-12-29',
    reservation_time: '8:00 PM',
    guests: 2,
    seating: "Chef's Counter",
    special_requests: 'Interested in the Seven-Course Winter Hearth menu. One guest is gluten-free.',
    status: 'pending',
    created_at: '2026-12-26T09:15:00Z',
  },
  {
    id: 'demo-res-3',
    confirmation_code: 'AUR-2026-4215',
    name: 'Isabella Morales',
    phone: '+1 (646) 555-0129',
    email: 'isabella.m@example.com',
    reservation_date: '2026-12-27',
    reservation_time: '10:00 AM',
    guests: 3,
    seating: 'Private Booth',
    special_requests: 'Breakfast meeting — oat milk cappuccinos on arrival.',
    status: 'confirmed',
    created_at: '2026-12-26T11:40:00Z',
  },
];

export const TIME_SLOTS = [
  '8:30 AM',
  '9:30 AM',
  '10:30 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
];

export const SEATING_OPTIONS = [
  'Main Dining',
  "Chef's Counter",
  'Private Booth',
  'Cellar Lounge',
];
