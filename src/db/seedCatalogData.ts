export interface SeedCategoryDef {
  slug: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  imageUrl: string;
  displayOrder: number;
}

export interface SeedProductDef {
  slug: string;
  categorySlug: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  priceMinor: number;
  salePriceMinor: number | null;
  imageUrl: string;
  galleryUrls: string[];
  sizes: Array<{ id: string; nameEn: string; nameAr: string; deltaMinor: number }>;
  allergens: string[];
  badgeEn: string | null;
  badgeAr: string | null;
  prepTimeMinutes: number;
  calories: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  displayOrder: number;
}

export interface SeedIngredientGroupDef {
  slug: string;
  studioType: 'burger' | 'pizza';
  nameEn: string;
  nameAr: string;
  minSelect: number;
  maxSelect: number;
  displayOrder: number;
}

export interface SeedIngredientDef {
  slug: string;
  groupSlug: string;
  studioType: 'burger' | 'pizza';
  nameEn: string;
  nameAr: string;
  extraPriceMinor: number;
  calories: number;
  colorHex: string;
  layerType: string;
  finishType?: string;
  descriptionEn: string;
  descriptionAr: string;
  maxQty?: number;
  defaultQty?: number;
  isDefault?: boolean;
  stockQty?: number;
  allergens?: string[];
  displayOrder: number;
}

export const ALLERGEN_DEFS = [
  { slug: 'gluten', nameEn: 'Gluten', nameAr: 'جلوتين', iconKey: 'wheat' },
  { slug: 'dairy', nameEn: 'Dairy', nameAr: 'ألبان', iconKey: 'milk' },
  { slug: 'sesame', nameEn: 'Sesame', nameAr: 'سمسم', iconKey: 'seed' },
  { slug: 'egg', nameEn: 'Egg', nameAr: 'بيض', iconKey: 'egg' },
  { slug: 'soy', nameEn: 'Soy', nameAr: 'صويا', iconKey: 'bean' },
  { slug: 'tree-nuts', nameEn: 'Tree Nuts', nameAr: 'مكسرات', iconKey: 'nut' },
  { slug: 'mustard', nameEn: 'Mustard', nameAr: 'خردل', iconKey: 'spice' },
  { slug: 'fish', nameEn: 'Fish & Shellfish', nameAr: 'مأكولات بحرية', iconKey: 'fish' },
] as const;

export const IMG = {
  heroFeast: '/src/assets/images/hero_bitecraft_feast_1796732722793.jpg',
  burgerClassic: '/src/assets/images/product_signature_burger_1796732724394.jpg',
  burgerChicken: '/src/assets/images/product_crispy_chicken_burger_1796764855383.jpg',
  burgerWagyu: '/src/assets/images/product_wagyu_truffle_burger_1796764855804.jpg',
  pizzaPepperoni: '/src/assets/images/product_artisan_pizza_1796732724126.jpg',
  pizzaQuattro: '/src/assets/images/product_quattro_formaggi_pizza_1796764855697.jpg',
  friesLoaded: '/src/assets/images/product_loaded_fries_1796732725435.jpg',
  mozzSticks: '/src/assets/images/product_mozzarella_sticks_1796732724913.jpg',
  shakeDrink: '/src/assets/images/product_craft_dessert_shake_1796732724885.jpg',
  dessertsPlatter: '/src/assets/images/product_artisan_desserts_1796764856021.jpg',
};

export const CATEGORY_DEFS: SeedCategoryDef[] = [
  { slug: 'burgers', nameEn: 'Burgers', nameAr: 'برجر', descriptionEn: 'Dry-aged smashed beef, wagyu & buttermilk chicken burgers.', descriptionAr: 'برجر لحم واجيو طازج ودجاج مقرمش على خبز البريوش المحمص.', imageUrl: IMG.burgerWagyu, displayOrder: 1 },
  { slug: 'pizza', nameEn: 'Pizza', nameAr: 'بيتزا', descriptionEn: '48-hour fermented Neapolitan & stone-deck craft pizzas.', descriptionAr: 'عجينة مخمرة 48 ساعة مخبوزة في الفرن الحجري.', imageUrl: IMG.pizzaPepperoni, displayOrder: 2 },
  { slug: 'fries', nameEn: 'Fries', nameAr: 'بطاطس', descriptionEn: 'Hand-cut double-fried potatoes & loaded cheese bowls.', descriptionAr: 'بطاطس مقطعة يدوياً ومقلية مرتين مع الجبن الذائب.', imageUrl: IMG.friesLoaded, displayOrder: 3 },
  { slug: 'mozzarella-sticks', nameEn: 'Mozzarella Sticks', nameAr: 'أصابع الموزاريلا', descriptionEn: 'Crispy herb-crusted mozzarella with warm marinara.', descriptionAr: 'أصابع موزاريلا مقرمشة بالأعشاب مع صلصة المارينارا.', imageUrl: IMG.mozzSticks, displayOrder: 4 },
  { slug: 'sides', nameEn: 'Sides', nameAr: 'مقبلات جانبية', descriptionEn: 'Crispy onion rings, chicken tenders, mac bites & slaw.', descriptionAr: 'حلقات البصل المقرمشة وأطباق جانبية مميزة.', imageUrl: IMG.mozzSticks, displayOrder: 5 },
  { slug: 'extras', nameEn: 'Extras', nameAr: 'إضافات', descriptionEn: 'Craft dip trios, truffle aioli & warm aged cheddar cups.', descriptionAr: 'صلصات بايت كرافت الخاصة وإضافات الجبن.', imageUrl: IMG.friesLoaded, displayOrder: 6 },
  { slug: 'drinks', nameEn: 'Drinks', nameAr: 'مشروبات', descriptionEn: 'Sparkling blood orange, craft sodas & chilled espresso coolers.', descriptionAr: 'مشروبات غازية منعشة وعصائر حمضيات مثلجة.', imageUrl: IMG.shakeDrink, displayOrder: 7 },
  { slug: 'desserts', nameEn: 'Desserts', nameAr: 'حلويات', descriptionEn: 'Molten lava cakes, tiramisu, churros & salted caramel shakes.', descriptionAr: 'كيك الشوكولاتة الساخن والتيراميسو وتشيروز الكراميل.', imageUrl: IMG.dessertsPlatter, displayOrder: 8 },
  { slug: 'combos', nameEn: 'Combos', nameAr: 'كومبو وعروض', descriptionEn: 'Curated meal boxes & party feasts built for sharing.', descriptionAr: 'وجبات متكاملة تجمع البرجر والبيتزا مع البطاطس والمشروب.', imageUrl: IMG.heroFeast, displayOrder: 9 },
];

export const INGREDIENT_GROUP_DEFS: SeedIngredientGroupDef[] = [
  // Burger groups
  { slug: 'buns', studioType: 'burger', nameEn: 'Artisan Buns', nameAr: 'أنواع الخبز', minSelect: 1, maxSelect: 1, displayOrder: 1 },
  { slug: 'patties', studioType: 'burger', nameEn: 'Protein & Patties', nameAr: 'البروتين والشرائح', minSelect: 1, maxSelect: 3, displayOrder: 2 },
  { slug: 'cheeses', studioType: 'burger', nameEn: 'Melted Cheeses', nameAr: 'الأجبان الذائبة', minSelect: 0, maxSelect: 3, displayOrder: 3 },
  { slug: 'toppings', studioType: 'burger', nameEn: 'Fresh Vegetables', nameAr: 'الخضروات الطازجة', minSelect: 0, maxSelect: 7, displayOrder: 4 },
  { slug: 'sauces', studioType: 'burger', nameEn: 'Craft Sauces', nameAr: 'الصلصات الخاصة', minSelect: 0, maxSelect: 3, displayOrder: 5 },
  { slug: 'extras', studioType: 'burger', nameEn: 'Gourmet Extras', nameAr: 'الإضافات الفاخرة', minSelect: 0, maxSelect: 4, displayOrder: 6 },
  // Pizza groups
  { slug: 'crusts', studioType: 'pizza', nameEn: 'Dough & Crust', nameAr: 'العجينة والأطراف', minSelect: 1, maxSelect: 1, displayOrder: 7 },
  { slug: 'crust-finishes', studioType: 'pizza', nameEn: 'Crust Finish', nameAr: 'لمسة الأطراف', minSelect: 0, maxSelect: 1, displayOrder: 8 },
  { slug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Base Sauce', nameAr: 'صلصة القاعدة', minSelect: 1, maxSelect: 1, displayOrder: 9 },
  { slug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Artisan Cheeses', nameAr: 'الأجبان', minSelect: 1, maxSelect: 1, displayOrder: 10 },
  { slug: 'pizza-meats', studioType: 'pizza', nameEn: 'Meats & Seafood', nameAr: 'اللحوم والمأكولات البحرية', minSelect: 0, maxSelect: 6, displayOrder: 11 },
  { slug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Farm Vegetables', nameAr: 'الخضروات الطازجة', minSelect: 0, maxSelect: 8, displayOrder: 12 },
  { slug: 'pizza-premium', studioType: 'pizza', nameEn: 'Premium & Glazes', nameAr: 'مكونات فاخرة', minSelect: 0, maxSelect: 4, displayOrder: 13 },
  { slug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Final Seasonings', nameAr: 'التوابل النهائية', minSelect: 0, maxSelect: 4, displayOrder: 14 },
];

export const INGREDIENT_DEFS: SeedIngredientDef[] = [
  // ==========================================
  // BURGER BUNS (8)
  // ==========================================
  { slug: 'sesame-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Classic Sesame', nameAr: 'خبز سمسم كلاسيك', extraPriceMinor: 0, calories: 150, colorHex: '#C97B2D', layerType: 'bun', finishType: 'sesame', descriptionEn: 'Soft toasted golden bun dusted with white & black sesame seeds.', descriptionAr: 'خبز ذهبي محمص مغطى بحبوب السمسم الأبيض والأسود.', maxQty: 1, defaultQty: 0, isDefault: false, allergens: ['gluten', 'sesame'], displayOrder: 1 },
  { slug: 'brioche-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Toasted Brioche', nameAr: 'بريوش محمص بالزبدة', extraPriceMinor: 500, calories: 165, colorHex: '#D88A38', layerType: 'bun', finishType: 'brioche', descriptionEn: 'Rich French-style butter brioche glazed golden and toasted crisp.', descriptionAr: 'خبز بريوش فرنسي غني بالزبدة محمص بعناية.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: ['gluten', 'dairy', 'egg'], displayOrder: 2 },
  { slug: 'potato-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Potato Bun', nameAr: 'خبز البطاطس الطري', extraPriceMinor: 600, calories: 155, colorHex: '#DEB264', layerType: 'bun', finishType: 'potato', descriptionEn: 'Pillow-soft Martin-style potato roll that hugs juicy patties.', descriptionAr: 'خبز بطاطس فائق النعومة يحافظ على عصارة البرجر.', maxQty: 1, allergens: ['gluten', 'dairy'], displayOrder: 3 },
  { slug: 'pretzel-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Pretzel Bun', nameAr: 'خبز بريتزل مملح', extraPriceMinor: 1000, calories: 175, colorHex: '#7A3E1D', layerType: 'bun', finishType: 'pretzel', descriptionEn: 'Deep mahogany lye-washed pretzel bun topped with flaky sea salt.', descriptionAr: 'خبز بريتزل غامق مقرمش من الخارج برشة ملح بحري.', maxQty: 1, allergens: ['gluten'], displayOrder: 4 },
  { slug: 'charcoal-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Black Brioche', nameAr: 'بريوش الفحم الأسود', extraPriceMinor: 1200, calories: 155, colorHex: '#2C2826', layerType: 'bun', finishType: 'charcoal', descriptionEn: 'Activated charcoal butter brioche crowned with golden sesame.', descriptionAr: 'خبز بريوش أسود فاخر مع رشة سمسم ذهبي.', maxQty: 1, allergens: ['gluten', 'dairy', 'sesame'], displayOrder: 5 },
  { slug: 'wheat-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Whole Wheat', nameAr: 'خبز القمح الكامل', extraPriceMinor: 400, calories: 140, colorHex: '#9C6B3B', layerType: 'bun', finishType: 'wheat', descriptionEn: 'Nutty stone-ground whole grain bun topped with rolled oats.', descriptionAr: 'خبز قمح كامل مغذي مغطى برقائق الشوفان.', maxQty: 1, allergens: ['gluten'], displayOrder: 6 },
  { slug: 'gluten-free-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Gluten-Free', nameAr: 'خبز خالٍ من الجلوتين', extraPriceMinor: 1500, calories: 145, colorHex: '#CCA063', layerType: 'bun', finishType: 'gluten-free', descriptionEn: 'Dedicated rice-and-tapioca artisan bun baked gluten-free.', descriptionAr: 'خبز محمص خالٍ من الجلوتين بمذاق رائع.', maxQty: 1, allergens: ['egg'], displayOrder: 7 },
  { slug: 'milk-bread-bun', groupSlug: 'buns', studioType: 'burger', nameEn: 'Milk Bread', nameAr: 'خبز الحليب الياباني', extraPriceMinor: 800, calories: 165, colorHex: '#E8B872', layerType: 'bun', finishType: 'milk', descriptionEn: 'Cloud-light Hokkaido milk bread roll with delicate sweet crumb.', descriptionAr: 'خبز حليب ياباني خفيف وهش كالسحاب.', maxQty: 1, allergens: ['gluten', 'dairy'], displayOrder: 8 },

  // ==========================================
  // BURGER PROTEINS (9)
  // ==========================================
  { slug: 'classic-beef-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Classic Beef', nameAr: 'برجر لحم كلاسيك', extraPriceMinor: 5500, calories: 270, colorHex: '#633522', layerType: 'patty', finishType: 'beef', descriptionEn: '150g thick-grilled chuck & brisket beef patty seared over open flame.', descriptionAr: 'شريحة لحم بقري مشوية على اللهب بوزن 150 جم.', maxQty: 3, allergens: [], displayOrder: 10 },
  { slug: 'beef-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Smashed Beef', nameAr: 'لحم سماش مقرمش', extraPriceMinor: 6000, calories: 290, colorHex: '#5C311E', layerType: 'patty', finishType: 'smashed', descriptionEn: 'Lacy-edged smashed beef patty seared on cast-iron at 260C.', descriptionAr: 'لحم بقري سماش بحواف مقرمشة مشوي على صاج ساخن.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 11 },
  { slug: 'dry-aged-beef-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Dry-Aged Beef', nameAr: 'لحم بقري معتق', extraPriceMinor: 7500, calories: 300, colorHex: '#4E2918', layerType: 'patty', finishType: 'dry-aged', descriptionEn: '28-day dry-aged ribeye & chuck patty with deep nutty umami crust.', descriptionAr: 'لحم بقري معتق 28 يوماً بنكهة غنية وقوام عصاري.', maxQty: 3, allergens: [], displayOrder: 12 },
  { slug: 'wagyu-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Wagyu Beef', nameAr: 'لحم واجيو فاخر', extraPriceMinor: 9000, calories: 335, colorHex: '#462112', layerType: 'patty', finishType: 'wagyu', descriptionEn: 'High-marbling A5-inspired wagyu blend seared with sea salt.', descriptionAr: 'شريحة لحم واجيو غنية بالرخامية والذوبان.', maxQty: 3, allergens: [], displayOrder: 13 },
  { slug: 'crispy-chicken-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Crispy Chicken', nameAr: 'دجاج مقرمش', extraPriceMinor: 5200, calories: 265, colorHex: '#C97A34', layerType: 'patty', finishType: 'crispy-chicken', descriptionEn: 'Buttermilk-brined chicken thigh fried golden in spiced crunch.', descriptionAr: 'صدر دجاج متبل ومقرمش بخلطة الأعشاب والتوابل.', maxQty: 3, allergens: ['gluten', 'dairy'], displayOrder: 14 },
  { slug: 'grilled-chicken-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Grilled Chicken', nameAr: 'دجاج مشوي بالأعشاب', extraPriceMinor: 5000, calories: 195, colorHex: '#BA7E43', layerType: 'patty', finishType: 'grilled-chicken', descriptionEn: 'Char-grilled herb-marinated chicken breast with smoky grill marks.', descriptionAr: 'فيليه دجاج مشوي متبل بالروزماري والليمون.', maxQty: 3, allergens: [], displayOrder: 15 },
  { slug: 'spicy-chicken-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Spicy Chicken', nameAr: 'دجاج سبايسي مقرمش', extraPriceMinor: 5500, calories: 275, colorHex: '#B84B24', layerType: 'patty', finishType: 'spicy-chicken', descriptionEn: 'Nashville-style cayenne glazed crispy chicken crunch.', descriptionAr: 'دجاج مقرمش حار بلمسة توابل ناشفيل الحارة.', maxQty: 3, allergens: ['gluten', 'dairy'], displayOrder: 16 },
  { slug: 'smoked-beef-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Smoked Beef', nameAr: 'لحم مدخن على الخشب', extraPriceMinor: 7800, calories: 310, colorHex: '#522619', layerType: 'patty', finishType: 'smoked-beef', descriptionEn: 'Hickory-smoked beef patty with rich bark and tender center.', descriptionAr: 'لحم بقري مدخن ببطء بنكهة خشب الجوز.', maxQty: 3, allergens: [], displayOrder: 17 },
  { slug: 'plant-patty', groupSlug: 'patties', studioType: 'burger', nameEn: 'Plant-Based', nameAr: 'برجر نباتي مشوي', extraPriceMinor: 5500, calories: 210, colorHex: '#6F4A33', layerType: 'patty', finishType: 'plant', descriptionEn: 'Savory grilled pea-and-mushroom plant protein patty.', descriptionAr: 'برجر نباتي مشوي من الفطر والبروتين النباتي.', maxQty: 3, allergens: ['soy'], displayOrder: 18 },

  // ==========================================
  // BURGER CHEESES (10)
  // ==========================================
  { slug: 'american-cheddar', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'American Cheddar', nameAr: 'شيدر أمريكي', extraPriceMinor: 1200, calories: 95, colorHex: '#FFB732', layerType: 'cheese', descriptionEn: 'Velvety quick-melt classic American cheddar slice.', descriptionAr: 'جبن شيدر أمريكي كريمي سريع الذوبان.', maxQty: 3, allergens: ['dairy'], displayOrder: 20 },
  { slug: 'cheddar', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Mature Cheddar', nameAr: 'شيدر معتق', extraPriceMinor: 1500, calories: 110, colorHex: '#FFA828', layerType: 'cheese', descriptionEn: '12-month aged sharp cheddar draped hot over seared beef.', descriptionAr: 'جبن شيدر معتق 12 شهراً بنكهة حادة وغنية.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: ['dairy'], displayOrder: 21 },
  { slug: 'swiss-cheese', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Swiss', nameAr: 'جبن سويسري', extraPriceMinor: 1800, calories: 105, colorHex: '#F3E3B2', layerType: 'cheese', descriptionEn: 'Nutty melted Emmental Swiss cheese ideal for mushroom melts.', descriptionAr: 'جبن إمنتال سويسري ذائب مثالي مع المشروم.', maxQty: 3, allergens: ['dairy'], displayOrder: 22 },
  { slug: 'burger-mozzarella', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Mozzarella', nameAr: 'موزاريلا', extraPriceMinor: 1500, calories: 95, colorHex: '#FFF1CA', layerType: 'cheese', descriptionEn: 'Milky stretchy fior di latte mozzarella melt.', descriptionAr: 'جبن موزاريلا طازج مطاطي القوام.', maxQty: 3, allergens: ['dairy'], displayOrder: 23 },
  { slug: 'gouda', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Gouda', nameAr: 'جودة هولندي', extraPriceMinor: 1800, calories: 110, colorHex: '#F2BF5E', layerType: 'cheese', descriptionEn: 'Creamy Dutch Gouda with gentle caramel sweetness.', descriptionAr: 'جبن جودة هولندي كريمي بمذاق غني.', maxQty: 3, allergens: ['dairy'], displayOrder: 24 },
  { slug: 'smoked-gouda', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Smoked Gouda', nameAr: 'جودة مدخن', extraPriceMinor: 2000, calories: 115, colorHex: '#D8963A', layerType: 'cheese', descriptionEn: 'Applewood-smoked Gouda slice with amber rind edge.', descriptionAr: 'جبن جودة مدخن بنكهة خشب التفاح.', maxQty: 3, allergens: ['dairy'], displayOrder: 25 },
  { slug: 'blue-cheese', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Blue Cheese', nameAr: 'جبن أزرق', extraPriceMinor: 2200, calories: 100, colorHex: '#DCE3E8', layerType: 'cheese', descriptionEn: 'Bold creamy Gorgonzola & Stilton crumbles.', descriptionAr: 'جبن أزرق كريمي بنكهة جريئة ومميزة.', maxQty: 2, allergens: ['dairy'], displayOrder: 26 },
  { slug: 'monterey-jack', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Monterey Jack', nameAr: 'مونتيري جاك', extraPriceMinor: 1600, calories: 105, colorHex: '#FCECC2', layerType: 'cheese', descriptionEn: 'Silky semi-soft California-style white melting cheese.', descriptionAr: 'جبن مونتيري جاك أبيض ناعم الذوبان.', maxQty: 3, allergens: ['dairy'], displayOrder: 27 },
  { slug: 'pepper-jack', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Pepper Jack', nameAr: 'بيبر جاك حار', extraPriceMinor: 1800, calories: 105, colorHex: '#F7E2B8', layerType: 'cheese', descriptionEn: 'Monterey Jack studded with fiery green & red jalapeño flecks.', descriptionAr: 'جبن مونتيري جاك ممزوج بقطع الهالبينو الحارة.', maxQty: 3, allergens: ['dairy'], displayOrder: 28 },
  { slug: 'burger-four-cheese', groupSlug: 'cheeses', studioType: 'burger', nameEn: 'Four-Cheese Blend', nameAr: 'مزيج الأجبان الأربعة', extraPriceMinor: 2400, calories: 130, colorHex: '#FFCD56', layerType: 'cheese', descriptionEn: 'Cheddar, Swiss, Gouda & Mozzarella melted together.', descriptionAr: 'خليط متجانس من الشيدر والسويسري والجودة والموزاريلا.', maxQty: 2, allergens: ['dairy'], displayOrder: 29 },

  // ==========================================
  // BURGER VEGETABLES (13)
  // ==========================================
  { slug: 'lettuce', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Iceberg Lettuce', nameAr: 'خس آيسبيرج مقرمش', extraPriceMinor: 500, calories: 8, colorHex: '#63AC4C', layerType: 'lettuce', descriptionEn: 'Chilled ruffled iceberg leaves with crisp fresh crunch.', descriptionAr: 'أوراق خس آيسبيرج باردة ومقرمشة.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 30 },
  { slug: 'romaine', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Romaine', nameAr: 'خس روماني طازج', extraPriceMinor: 500, calories: 9, colorHex: '#4B8E3D', layerType: 'lettuce', descriptionEn: 'Sweet crisp romaine heart leaves with ribbed texture.', descriptionAr: 'قلب خس روماني طازج بقرمشة غنية.', maxQty: 3, allergens: [], displayOrder: 31 },
  { slug: 'tomato', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Fresh Tomato', nameAr: 'طماطم طازجة', extraPriceMinor: 500, calories: 15, colorHex: '#E03926', layerType: 'tomato', descriptionEn: 'Thick-sliced vine-ripened heirloom beefsteak tomatoes.', descriptionAr: 'شرائح طماطم طازجة ناضجة.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 32 },
  { slug: 'red-onion', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Red Onion', nameAr: 'بصل أحمر طازج', extraPriceMinor: 400, calories: 18, colorHex: '#9E3E6B', layerType: 'onion', descriptionEn: 'Crisp concentric purple-red onion rings.', descriptionAr: 'حلقات بصل أحمر طازجة ومقرمشة.', maxQty: 3, allergens: [], displayOrder: 33 },
  { slug: 'white-onion', groupSlug: 'toppings', studioType: 'burger', nameEn: 'White Onion', nameAr: 'بصل أبيض', extraPriceMinor: 400, calories: 16, colorHex: '#EFE8D5', layerType: 'onion', descriptionEn: 'Sharp classic diced & ringed sweet white onion.', descriptionAr: 'حلقات بصل أبيض كلاسيكية مقرمشة.', maxQty: 3, allergens: [], displayOrder: 34 },
  { slug: 'caramelized-onion', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Caramelized Onion', nameAr: 'بصل مكرمل', extraPriceMinor: 1000, calories: 45, colorHex: '#733D1A', layerType: 'caramelized-onion', descriptionEn: 'Slow-cooked 45-minute balsamic sweet caramelized onions.', descriptionAr: 'بصل مطهو ببطء ومكرمل بنكهة غنية وحلوة.', maxQty: 3, allergens: [], displayOrder: 35 },
  { slug: 'pickles', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Pickles', nameAr: 'خيار مخلل', extraPriceMinor: 500, calories: 8, colorHex: '#64856A', layerType: 'pickles', descriptionEn: 'Brined crunchy kosher dill pickle chips.', descriptionAr: 'شرائح خيار مخلل بالشبت.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: ['mustard'], displayOrder: 36 },
  { slug: 'jalapenos', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Jalapeños', nameAr: 'فلفل هالبينو', extraPriceMinor: 700, calories: 10, colorHex: '#35792E', layerType: 'jalapeno', descriptionEn: 'Fiery pickled & fresh green jalapeño rings.', descriptionAr: 'حلقات فلفل هالبينو حارة ومنعشة.', maxQty: 3, allergens: [], displayOrder: 37 },
  { slug: 'fresh-mushrooms', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Fresh Mushrooms', nameAr: 'مشروم طازج', extraPriceMinor: 1000, calories: 18, colorHex: '#B6A28E', layerType: 'mushroom', descriptionEn: 'Clean-sliced crisp white button mushrooms.', descriptionAr: 'شرائح فطر أبيض طازج.', maxQty: 3, allergens: [], displayOrder: 38 },
  { slug: 'caramelized-mushrooms', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Grilled Mushrooms', nameAr: 'مشروم مشوي بالزبدة', extraPriceMinor: 1500, calories: 35, colorHex: '#6F523B', layerType: 'mushroom', descriptionEn: 'Thyme-butter seared cremini mushrooms.', descriptionAr: 'فطر كريميني مشوي مع الزبدة والزعتر.', maxQty: 3, allergens: ['dairy'], displayOrder: 39 },
  { slug: 'avocado', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Avocado', nameAr: 'شرائح أفوكادو', extraPriceMinor: 1800, calories: 85, colorHex: '#789C3C', layerType: 'avocado', descriptionEn: 'Creamy ripe Hass avocado fans with sea salt.', descriptionAr: 'شرائح أفوكادو طازجة ناضجة.', maxQty: 2, allergens: [], displayOrder: 40 },
  { slug: 'crispy-onion', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Crispy Onion', nameAr: 'بصل مقرمش ذهبي', extraPriceMinor: 900, calories: 65, colorHex: '#B87633', layerType: 'crispy-onion', descriptionEn: 'Golden fried shallot & sweet onion crunch strands.', descriptionAr: 'شرائط بصل مقلية ذهبية ومقرمشة.', maxQty: 3, allergens: ['gluten'], displayOrder: 41 },
  { slug: 'coleslaw', groupSlug: 'toppings', studioType: 'burger', nameEn: 'Coleslaw', nameAr: 'سلطة كول سلو', extraPriceMinor: 800, calories: 70, colorHex: '#DCE5C8', layerType: 'coleslaw', descriptionEn: 'Crisp shredded cabbage tossed in creamy tangy slaw.', descriptionAr: 'ملفوف وجزر طازج بصلصة الكول سلو الكريمية.', maxQty: 2, allergens: ['egg', 'mustard'], displayOrder: 42 },

  // ==========================================
  // BURGER SAUCES (13)
  // ==========================================
  { slug: 'classic-burger-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Classic Burger Sauce', nameAr: 'صلصة البرجر الكلاسيكية', extraPriceMinor: 400, calories: 65, colorHex: '#E57435', layerType: 'sauce', descriptionEn: 'Tangy golden mayo-relish blend with pickled relish & paprika.', descriptionAr: 'صلصة البرجر الكلاسيكية بالمخلل والبابريكا.', maxQty: 1, allergens: ['egg', 'mustard'], displayOrder: 50 },
  { slug: 'craft-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'House Secret Sauce', nameAr: 'صلصة بايت كرافت السرية', extraPriceMinor: 500, calories: 70, colorHex: '#F15A3B', layerType: 'sauce', descriptionEn: 'Signature smoky charred-tomato & garlic aioli house glaze.', descriptionAr: 'صلصة بايت كرافت السرية بالطماطم المشوية والثوم.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: ['egg', 'mustard'], displayOrder: 51 },
  { slug: 'garlic-aioli', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Garlic Aioli', nameAr: 'أيولي الثوم المشوي', extraPriceMinor: 600, calories: 80, colorHex: '#F2E7CA', layerType: 'sauce', descriptionEn: 'Velvety roasted garlic emulsion with lemon zest.', descriptionAr: 'صلصة أيولي غنية بالثوم المشوي والليمون.', maxQty: 1, allergens: ['egg'], displayOrder: 52 },
  { slug: 'truffle-aioli', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Truffle Mayo', nameAr: 'مايونيز الكمأة السوداء', extraPriceMinor: 1200, calories: 90, colorHex: '#E5D8B8', layerType: 'sauce', descriptionEn: 'Black Périgord truffle oil whipped with creamy herb mayo.', descriptionAr: 'مايونيز فاخر بزيت الكمأة السوداء والأعشاب.', maxQty: 1, allergens: ['egg'], displayOrder: 53 },
  { slug: 'smoky-bbq', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Smoky BBQ', nameAr: 'باربكيو مدخن', extraPriceMinor: 500, calories: 55, colorHex: '#5E2016', layerType: 'sauce', descriptionEn: 'Deep molasses & hickory smoke barbecue glaze.', descriptionAr: 'صلصة باربكيو داكنة بنكهة التدخين.', maxQty: 1, allergens: ['mustard'], displayOrder: 54 },
  { slug: 'honey-mustard', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Honey Mustard', nameAr: 'خردل بالعسل', extraPriceMinor: 500, calories: 60, colorHex: '#D8A236', layerType: 'sauce', descriptionEn: 'Wildflower honey balanced with stone-ground Dijon.', descriptionAr: 'مزيج العسل الطبيعي والخردل الديجون.', maxQty: 1, allergens: ['mustard'], displayOrder: 55 },
  { slug: 'spicy-mayo', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Spicy Mayo', nameAr: 'مايونيز حار', extraPriceMinor: 500, calories: 80, colorHex: '#DF5935', layerType: 'sauce', descriptionEn: 'Chili-infused whipped mayonnaise with cayenne kick.', descriptionAr: 'مايونيز كريمي حار بلمسة الفلفل الأحمر.', maxQty: 1, allergens: ['egg'], displayOrder: 56 },
  { slug: 'chipotle-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Chipotle', nameAr: 'صلصة شيبوتلي المدخنة', extraPriceMinor: 600, calories: 70, colorHex: '#B64424', layerType: 'sauce', descriptionEn: 'Smoked jalapeño adobo crema with warm spice.', descriptionAr: 'صلصة شيبوتلي حارة ومدخنة.', maxQty: 1, allergens: ['egg', 'dairy'], displayOrder: 57 },
  { slug: 'buffalo-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Buffalo', nameAr: 'صلصة بافلو الحارة', extraPriceMinor: 500, calories: 45, colorHex: '#C83B1F', layerType: 'sauce', descriptionEn: 'Tangy cayenne butter buffalo wing glaze.', descriptionAr: 'صلصة بافلو الحارة الكلاسيكية.', maxQty: 1, allergens: ['dairy'], displayOrder: 58 },
  { slug: 'sriracha', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Sriracha', nameAr: 'سيراتشا حار', extraPriceMinor: 500, calories: 30, colorHex: '#C92519', layerType: 'sauce', descriptionEn: 'Sun-ripened red chili & garlic sriracha drizzle.', descriptionAr: 'صلصة سيراتشا بالفلفل الأحمر الحار والثوم.', maxQty: 1, allergens: [], displayOrder: 59 },
  { slug: 'ranch-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Ranch', nameAr: 'صلصة رانش بالأعشاب', extraPriceMinor: 500, calories: 75, colorHex: '#F4F1E4', layerType: 'sauce', descriptionEn: 'Buttermilk dill & chive ranch dressing.', descriptionAr: 'صلصة رانش كريمية بالشبت والأعشاب الطازجة.', maxQty: 1, allergens: ['dairy', 'egg'], displayOrder: 60 },
  { slug: 'thousand-island', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Thousand Island', nameAr: 'ثاوزند آيلاند', extraPriceMinor: 500, calories: 70, colorHex: '#E08862', layerType: 'sauce', descriptionEn: 'Sweet-tangy tomato relish diner dressing.', descriptionAr: 'صلصة ثاوزند آيلاند الكريمية الكلاسيكية.', maxQty: 1, allergens: ['egg'], displayOrder: 61 },
  { slug: 'hot-sauce', groupSlug: 'sauces', studioType: 'burger', nameEn: 'Hot Sauce', nameAr: 'صلصة حارة جداً', extraPriceMinor: 400, calories: 15, colorHex: '#A81C13', layerType: 'sauce', descriptionEn: 'Aged habanero & chili pepper hot sauce.', descriptionAr: 'صلصة فلفل حار معتقة لمحبي التوابل القوية.', maxQty: 1, allergens: [], displayOrder: 62 },

  // ==========================================
  // BURGER EXTRAS (8)
  // ==========================================
  { slug: 'beef-bacon', groupSlug: 'extras', studioType: 'burger', nameEn: 'Beef Bacon', nameAr: 'بيكون لحم بقري مقرمش', extraPriceMinor: 2500, calories: 140, colorHex: '#7A2D1E', layerType: 'bacon', descriptionEn: 'Smoky oak-cured beef bacon strips crisped golden.', descriptionAr: 'شرائح بيكون لحم بقري مدخن ومقرمش.', maxQty: 3, allergens: [], displayOrder: 70 },
  { slug: 'crispy-beef', groupSlug: 'extras', studioType: 'burger', nameEn: 'Crispy Beef', nameAr: 'شرائح لحم مقرمشة', extraPriceMinor: 2400, calories: 130, colorHex: '#63281A', layerType: 'bacon', descriptionEn: 'Thinly shaved smoked brisket crisped in beef tallow.', descriptionAr: 'شرائح لحم بريسكت مدخن ومقرمش.', maxQty: 3, allergens: [], displayOrder: 71 },
  { slug: 'fried-egg', groupSlug: 'extras', studioType: 'burger', nameEn: 'Fried Egg', nameAr: 'بيض مقلي عيون', extraPriceMinor: 1500, calories: 95, colorHex: '#F7C948', layerType: 'egg', descriptionEn: 'Sunny-side-up farm egg with rich golden yolk.', descriptionAr: 'بيضة مقلية بصفار ذهبي غني.', maxQty: 2, allergens: ['egg'], displayOrder: 72 },
  { slug: 'extra-patty', groupSlug: 'extras', studioType: 'burger', nameEn: 'Extra Patty', nameAr: 'شريحة لحم إضافية', extraPriceMinor: 5500, calories: 280, colorHex: '#592E1C', layerType: 'patty', descriptionEn: 'Bonus seared smashed beef patty stacked right in.', descriptionAr: 'شريحة لحم بقري سماش إضافية.', maxQty: 2, allergens: [], displayOrder: 73 },
  { slug: 'extra-cheese-slice', groupSlug: 'extras', studioType: 'burger', nameEn: 'Extra Cheese', nameAr: 'طبقة جبن مضاعفة', extraPriceMinor: 1500, calories: 110, colorHex: '#FFB938', layerType: 'cheese', descriptionEn: 'Extra melted cheddar drape over every patty.', descriptionAr: 'شريحة جبن شيدر ذائبة إضافية.', maxQty: 3, allergens: ['dairy'], displayOrder: 74 },
  { slug: 'onion-rings-topping', groupSlug: 'extras', studioType: 'burger', nameEn: 'Onion Rings', nameAr: 'حلقات بصل مقرمشة', extraPriceMinor: 1400, calories: 120, colorHex: '#C78A3E', layerType: 'onion-ring', descriptionEn: 'Golden beer-style batter crispy onion rings inside the stack.', descriptionAr: 'حلقات بصل ذهبية مقرمشة داخل البرجر.', maxQty: 2, allergens: ['gluten'], displayOrder: 75 },
  { slug: 'fried-mozzarella', groupSlug: 'extras', studioType: 'burger', nameEn: 'Mozzarella', nameAr: 'قرص موزاريلا مقرمش', extraPriceMinor: 2200, calories: 185, colorHex: '#DDA54B', layerType: 'mozzarella-disc', descriptionEn: 'Herb-crusted fried molten mozzarella patty.', descriptionAr: 'قرص جبن موزاريلا مقرمش ومذوب.', maxQty: 2, allergens: ['gluten', 'dairy', 'egg'], displayOrder: 76 },
  { slug: 'jalapeno-poppers', groupSlug: 'extras', studioType: 'burger', nameEn: 'Jalapeño Poppers', nameAr: 'كرات هالبينو بالجبن', extraPriceMinor: 2000, calories: 150, colorHex: '#4E7D34', layerType: 'popper', descriptionEn: 'Cream-cheese stuffed breaded jalapeño poppers.', descriptionAr: 'فلفل هالبينو محشو بالجبن ومقلي مقرمش.', maxQty: 2, allergens: ['gluten', 'dairy'], displayOrder: 77 },

  // ==========================================
  // PIZZA DOUGH & CRUST (10)
  // ==========================================
  { slug: 'neapolitan-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Neapolitan', nameAr: 'نابوليتان أصلي', extraPriceMinor: 0, calories: 175, colorHex: '#DDA662', layerType: 'crust', finishType: 'neapolitan', descriptionEn: 'Airy blistered cornicione baked hot with authentic leopard spotting.', descriptionAr: 'عجينة نابولي هوائية بأطراف محمصة تقليدية.', maxQty: 1, allergens: ['gluten'], displayOrder: 100 },
  { slug: 'classic-hand-tossed', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Hand-Tossed', nameAr: 'عجينة يدوية كلاسيك', extraPriceMinor: 0, calories: 185, colorHex: '#D89B56', layerType: 'crust', finishType: 'hand-tossed', descriptionEn: 'Balanced artisan hand-stretched dough, crisp base & chewy rim.', descriptionAr: 'عجينة يدوية متوازنة بقاع مقرمش وحواف طرية.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: ['gluten'], displayOrder: 101 },
  { slug: 'ny-style-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'New York Style', nameAr: 'نيويورك ستايل', extraPriceMinor: 500, calories: 195, colorHex: '#D2924C', layerType: 'crust', finishType: 'ny', descriptionEn: 'Wide foldable crisp slices with golden stone-baked undercarriage.', descriptionAr: 'شرائح واسعة رفيعة ومقرمشة على طريقة نيويورك.', maxQty: 1, allergens: ['gluten'], displayOrder: 102 },
  { slug: 'thin-crispy', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Roman Thin & Crispy', nameAr: 'روماني رفيع مقرمش', extraPriceMinor: 0, calories: 145, colorHex: '#C98A42', layerType: 'crust', finishType: 'thin', descriptionEn: 'Cracker-thin Roman tonda crunch from edge to center.', descriptionAr: 'عجينة رومانية رفيعة ومقرمشة من الحافة للمركز.', maxQty: 1, allergens: ['gluten'], displayOrder: 103 },
  { slug: 'pan-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Pan Pizza', nameAr: 'بان بيتزا سميكة', extraPriceMinor: 1500, calories: 235, colorHex: '#CA8439', layerType: 'crust', finishType: 'pan', descriptionEn: 'Golden olive-oil seared cast-iron crust with caramelized edge.', descriptionAr: 'عجينة مقرمشة سميكة مطهوة في مقلاة زيت الزيتون.', maxQty: 1, allergens: ['gluten'], displayOrder: 104 },
  { slug: 'sourdough-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Sourdough', nameAr: 'عجينة ساوردو مخمرة', extraPriceMinor: 1200, calories: 175, colorHex: '#C58644', layerType: 'crust', finishType: 'sourdough', descriptionEn: '48-hour naturally fermented wild yeast sourdough.', descriptionAr: 'عجينة ساوردو مخمرة طبيعياً لمدة 48 ساعة.', maxQty: 1, allergens: ['gluten'], displayOrder: 105 },
  { slug: 'whole-wheat-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Whole Wheat', nameAr: 'عجينة قمح كامل', extraPriceMinor: 800, calories: 165, colorHex: '#A67240', layerType: 'crust', finishType: 'wheat', descriptionEn: 'Wholesome stone-milled whole grain pizza base.', descriptionAr: 'عجينة قمح كامل صحية وغنية بالألياف.', maxQty: 1, allergens: ['gluten'], displayOrder: 106 },
  { slug: 'gluten-free-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Gluten-Free', nameAr: 'عجينة خالية من الجلوتين', extraPriceMinor: 2500, calories: 155, colorHex: '#CFA169', layerType: 'crust', finishType: 'gluten-free', descriptionEn: 'Crisp rice-flour & olive oil gluten-free artisan dough.', descriptionAr: 'عجينة مقرمشة خالية تماماً من الجلوتين.', maxQty: 1, allergens: [], displayOrder: 107 },
  { slug: 'deep-dish-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Deep Dish', nameAr: 'ديب ديش عميقة', extraPriceMinor: 3000, calories: 280, colorHex: '#BC7731', layerType: 'crust', finishType: 'deep-dish', descriptionEn: 'Tall butter-pastry walled deep dish baked rich.', descriptionAr: 'عجينة عميقة بحواف مرتفعة وغنية بالزبدة.', maxQty: 1, allergens: ['gluten', 'dairy'], displayOrder: 108 },
  { slug: 'stuffed-crust', groupSlug: 'crusts', studioType: 'pizza', nameEn: 'Stuffed Crust', nameAr: 'أطراف محشوة بالجبن', extraPriceMinor: 3500, calories: 295, colorHex: '#E09F50', layerType: 'crust', finishType: 'stuffed', descriptionEn: 'Rolled outer crust packed with molten fior di latte mozzarella.', descriptionAr: 'أطراف ملفوفة محشوة بجبن الموزاريلا الذائب.', maxQty: 1, allergens: ['gluten', 'dairy'], displayOrder: 109 },

  // ==========================================
  // PIZZA CRUST FINISHES (6)
  // ==========================================
  { slug: 'finish-classic', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Classic', nameAr: 'تحميص كلاسيك', extraPriceMinor: 0, calories: 0, colorHex: '#D89B56', layerType: 'crust-finish', finishType: 'classic', descriptionEn: 'Clean stone-baked semolina dusted crust.', descriptionAr: 'أطراف مخبوزة بدقيق السيمولينا الكلاسيكي.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 115 },
  { slug: 'finish-garlic-butter', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Garlic Butter', nameAr: 'دهنة زبدة الثوم', extraPriceMinor: 800, calories: 55, colorHex: '#E8B84B', layerType: 'crust-finish', finishType: 'garlic-butter', descriptionEn: 'Brushed out of the oven with warm roasted garlic butter.', descriptionAr: 'أطراف مدهونة بزبدة الثوم الدافئة فور خروجها من الفرن.', maxQty: 1, allergens: ['dairy'], displayOrder: 116 },
  { slug: 'finish-parmesan', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Parmesan', nameAr: 'قشرة بارميزان محمصة', extraPriceMinor: 1000, calories: 50, colorHex: '#EBD38F', layerType: 'crust-finish', finishType: 'parmesan', descriptionEn: 'Crispy golden Parmigiano-Reggiano baked right into the rim.', descriptionAr: 'أطراف مغطاة بجبن البارميزان المقرمش.', maxQty: 1, allergens: ['dairy'], displayOrder: 117 },
  { slug: 'finish-sesame', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Sesame', nameAr: 'أطراف بالسمسم المحمص', extraPriceMinor: 700, calories: 40, colorHex: '#D8BA80', layerType: 'crust-finish', finishType: 'sesame', descriptionEn: 'Toasted sesame crust rim for extra nutty crunch.', descriptionAr: 'أطراف مرشوشة بالسمسم المحمص المقرمش.', maxQty: 1, allergens: ['sesame'], displayOrder: 118 },
  { slug: 'finish-herb', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Herb', nameAr: 'أعشاب إيطالية', extraPriceMinor: 700, calories: 25, colorHex: '#638C4D', layerType: 'crust-finish', finishType: 'herb', descriptionEn: 'Oregano, rosemary & thyme olive oil crust glaze.', descriptionAr: 'أطراف مدهونة بزيت الزيتون والأعشاب الإيطالية.', maxQty: 1, allergens: [], displayOrder: 119 },
  { slug: 'finish-cheese-stuffed', groupSlug: 'crust-finishes', studioType: 'pizza', nameEn: 'Cheese-Stuffed', nameAr: 'حشوة جبن للأطراف', extraPriceMinor: 2500, calories: 145, colorHex: '#F3CF6B', layerType: 'crust-finish', finishType: 'cheese-stuffed', descriptionEn: 'Extra mozzarella string cheese rolled inside the crust.', descriptionAr: 'أطراف محشوة بإضافات الموزاريلا الذائبة.', maxQty: 1, allergens: ['dairy'], displayOrder: 120 },

  // ==========================================
  // PIZZA BASE SAUCES (10)
  // ==========================================
  { slug: 'san-marzano-tomato', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'San Marzano Tomato', nameAr: 'طماطم سان مارزانو', extraPriceMinor: 0, calories: 40, colorHex: '#C92B1E', layerType: 'sauce', descriptionEn: 'Hand-crushed DOP Italian San Marzano tomatoes & sea salt.', descriptionAr: 'طماطم سان مارزانو الإيطالية المهروسة مع ملح البحر.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 125 },
  { slug: 'classic-tomato', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Classic Tomato', nameAr: 'طماطم كلاسيك بالأوريجانو', extraPriceMinor: 0, calories: 42, colorHex: '#B9291E', layerType: 'sauce', descriptionEn: 'Slow-simmered pizza marinara with sweet basil & oregano.', descriptionAr: 'صلصة مارينارا مطهوة ببطء مع الريحان والأوريجانو.', maxQty: 1, allergens: [], displayOrder: 126 },
  { slug: 'spicy-arrabbiata', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Spicy Arrabbiata', nameAr: 'أرابياتا حارة', extraPriceMinor: 500, calories: 45, colorHex: '#A81C13', layerType: 'sauce', descriptionEn: 'Calabrian chili & roasted garlic fiery tomato sauce.', descriptionAr: 'صلصة طماطم حارة بالفلفل الكالابري والثوم.', maxQty: 1, allergens: [], displayOrder: 127 },
  { slug: 'bbq-sauce', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Smoky BBQ', nameAr: 'باربكيو مدخن', extraPriceMinor: 500, calories: 60, colorHex: '#632116', layerType: 'sauce', descriptionEn: 'Rich hickory-smoked sweet barbecue base glaze.', descriptionAr: 'قاعدة باربكيو مدخنة غنية.', maxQty: 1, allergens: ['mustard'], displayOrder: 128 },
  { slug: 'white-garlic-cream', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Garlic Cream', nameAr: 'كريمة الثوم الأبيض', extraPriceMinor: 1000, calories: 95, colorHex: '#F3E8D2', layerType: 'sauce', descriptionEn: 'Silky roasted garlic & sweet cream white pizza base.', descriptionAr: 'صلصة بيضاء بكريمة الثوم المشوي.', maxQty: 1, allergens: ['dairy'], displayOrder: 129 },
  { slug: 'alfredo-sauce', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Alfredo', nameAr: 'ألفريدو بالبارميزان', extraPriceMinor: 1200, calories: 110, colorHex: '#EFE2C3', layerType: 'sauce', descriptionEn: 'Parmesan cream Alfredo sauce with cracked pepper.', descriptionAr: 'صلصة ألفريدو كريمية بالبارميزان والفلفل الأسود.', maxQty: 1, allergens: ['dairy'], displayOrder: 130 },
  { slug: 'pesto-sauce', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Pesto', nameAr: 'بيستو الريحان والصنوبر', extraPriceMinor: 1500, calories: 120, colorHex: '#467D35', layerType: 'sauce', descriptionEn: 'Fresh basil, pine nut & Parmigiano Genovese pesto base.', descriptionAr: 'صلصة بيستو الريحان الطازج وزيت الزيتون والصنوبر.', maxQty: 1, allergens: ['dairy', 'tree-nuts'], displayOrder: 131 },
  { slug: 'truffle-cream', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Truffle Cream', nameAr: 'كريمة الكمأة الفاخرة', extraPriceMinor: 1800, calories: 115, colorHex: '#D8CCB2', layerType: 'sauce', descriptionEn: 'Velvety porcini & black truffle cream base.', descriptionAr: 'صلصة كريمة الكمأة السوداء والفطر.', maxQty: 1, allergens: ['dairy'], displayOrder: 132 },
  { slug: 'buffalo-pizza-sauce', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'Buffalo', nameAr: 'صلصة بافلو الحارة', extraPriceMinor: 800, calories: 65, colorHex: '#C93A1D', layerType: 'sauce', descriptionEn: 'Tangy spicy buffalo hot glaze base.', descriptionAr: 'صلصة بافلو حارة ومقرمشة النكهة.', maxQty: 1, allergens: ['dairy'], displayOrder: 133 },
  { slug: 'no-sauce', groupSlug: 'pizza-sauces', studioType: 'pizza', nameEn: 'No Sauce (Bianca)', nameAr: 'بدون صلصة (بيانكا)', extraPriceMinor: 0, calories: 10, colorHex: '#EBD9B7', layerType: 'sauce', descriptionEn: 'Extra virgin olive oil brush only — classic Italian pizza bianca.', descriptionAr: 'دهنة زيت زيتون بكر فقط لعشاق الأجبان النقية.', maxQty: 1, allergens: [], displayOrder: 134 },

  // ==========================================
  // PIZZA CHEESES (14)
  // ==========================================
  { slug: 'mozzarella', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Fior di Latte', nameAr: 'موزاريلا فيور دي لاتيه', extraPriceMinor: 0, calories: 180, colorHex: '#FFF0C6', layerType: 'cheese', descriptionEn: 'Artisan cow-milk fior di latte sliced fresh for clean melt.', descriptionAr: 'موزاريلا إيطالية طازجة تذوب بانسيابية.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: ['dairy'], displayOrder: 140 },
  { slug: 'fresh-mozzarella', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Fresh Mozzarella', nameAr: 'كرات موزاريلا طازجة', extraPriceMinor: 1200, calories: 175, colorHex: '#FFF7E0', layerType: 'cheese', descriptionEn: 'Hand-pulled medallions of creamy high-moisture fresh mozzarella.', descriptionAr: 'ميداليات موزاريلا طازجة مقطعة باليد.', maxQty: 1, allergens: ['dairy'], displayOrder: 141 },
  { slug: 'low-moisture-mozzarella', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Low-Moisture Mozzarella', nameAr: 'موزاريلا نيويورك الذهبية', extraPriceMinor: 0, calories: 205, colorHex: '#FCE6A4', layerType: 'cheese', descriptionEn: 'Classic blistered golden brown New York pizzeria stretch.', descriptionAr: 'موزاريلا كلاسيكية تحمر وتنتج فقاعات ذهبية.', maxQty: 1, allergens: ['dairy'], displayOrder: 142 },
  { slug: 'buffalo-mozzarella', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Buffalo Mozzarella', nameAr: 'موزاريلا جاموس إيطالية', extraPriceMinor: 2500, calories: 195, colorHex: '#FAF6E8', layerType: 'cheese', descriptionEn: 'Campania DOP Mozzarella di Bufala with delicate sweet creaminess.', descriptionAr: 'موزاريلا جاموس فاخرة غنية بالكريمة.', maxQty: 1, allergens: ['dairy'], displayOrder: 143 },
  { slug: 'provolone', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Provolone', nameAr: 'بروفولون', extraPriceMinor: 1200, calories: 190, colorHex: '#F2DEAA', layerType: 'cheese', descriptionEn: 'Smooth savory aged Provolone mixed with mozzarella.', descriptionAr: 'جبن بروفولون إيطالي معتق ناعم المذاق.', maxQty: 1, allergens: ['dairy'], displayOrder: 144 },
  { slug: 'parmesan', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Parmesan', nameAr: 'بارميزان ريجيانو', extraPriceMinor: 1500, calories: 165, colorHex: '#EED694', layerType: 'cheese', descriptionEn: '24-month aged Parmigiano-Reggiano crystal shave blend.', descriptionAr: 'جبن بارميزان معتق لمدة 24 شهراً.', maxQty: 1, allergens: ['dairy'], displayOrder: 145 },
  { slug: 'pecorino-romano', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Pecorino Romano', nameAr: 'بيكورينو رومانو', extraPriceMinor: 1600, calories: 170, colorHex: '#EDE0AE', layerType: 'cheese', descriptionEn: 'Sharp aged sheep-milk Roman cheese blend.', descriptionAr: 'جبن بيكورينو رومانو حاد ومالح النكهة.', maxQty: 1, allergens: ['dairy'], displayOrder: 146 },
  { slug: 'gorgonzola', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Gorgonzola', nameAr: 'جورجونزولا', extraPriceMinor: 2200, calories: 190, colorHex: '#DDE4E6', layerType: 'cheese', descriptionEn: 'Creamy Dolcelatte Gorgonzola blue pockets over mozzarella.', descriptionAr: 'جيوب جبن جورجونزولا الأزرق الكريمي.', maxQty: 1, allergens: ['dairy'], displayOrder: 147 },
  { slug: 'ricotta', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Ricotta', nameAr: 'ريكوتا مخفوقة', extraPriceMinor: 1500, calories: 145, colorHex: '#FCF9EE', layerType: 'cheese', descriptionEn: 'Whipped lemon-herb whole milk ricotta dollops.', descriptionAr: 'جبن ريكوتا طازج مخفوق بالأعشاب.', maxQty: 1, allergens: ['dairy'], displayOrder: 148 },
  { slug: 'pizza-gouda', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Gouda', nameAr: 'جودة ذائبة', extraPriceMinor: 1400, calories: 195, colorHex: '#F5CB6C', layerType: 'cheese', descriptionEn: 'Nutty creamy smoked & young Gouda blend.', descriptionAr: 'جبن جودة كريمي يذوب بلون ذهبي دافئ.', maxQty: 1, allergens: ['dairy'], displayOrder: 149 },
  { slug: 'pizza-cheddar', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Cheddar', nameAr: 'شيدر أحمر', extraPriceMinor: 1200, calories: 205, colorHex: '#FFC145', layerType: 'cheese', descriptionEn: 'Sharp golden cheddar + mozzarella pull blend.', descriptionAr: 'خليط الشيدر الذهبي الحاد والموزاريلا.', maxQty: 1, allergens: ['dairy'], displayOrder: 150 },
  { slug: 'goat-cheese', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Goat Cheese', nameAr: 'جبن ماعز فرنسي', extraPriceMinor: 2400, calories: 165, colorHex: '#F9F6EE', layerType: 'cheese', descriptionEn: 'Tangy soft French chèvre medallions over mozzarella.', descriptionAr: 'قطع جبن ماعز ناعمة لاذعة النكهة.', maxQty: 1, allergens: ['dairy'], displayOrder: 151 },
  { slug: 'vegan-cheese', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Vegan Cheese', nameAr: 'جبن نباتي (خالي ألبان)', extraPriceMinor: 2000, calories: 150, colorHex: '#F7E7B8', layerType: 'cheese', descriptionEn: 'Dairy-free cashew & coconut melting mozzarella alternative.', descriptionAr: 'جبن نباتي 100% يذوب كالموزاريلا.', maxQty: 1, allergens: ['tree-nuts'], displayOrder: 152 },
  { slug: 'four-cheese', groupSlug: 'pizza-cheeses', studioType: 'pizza', nameEn: 'Four-Cheese Blend', nameAr: 'خلطة الأجبان الأربعة', extraPriceMinor: 2500, calories: 240, colorHex: '#FFD56B', layerType: 'cheese', descriptionEn: 'Mozzarella, Gorgonzola, Parmigiano & Provolone harmony.', descriptionAr: 'تناغم الموزاريلا والجورجونزولا والبارميزان والبروفولون.', maxQty: 1, allergens: ['dairy'], displayOrder: 153 },

  // ==========================================
  // PIZZA MEATS (13)
  // ==========================================
  { slug: 'pepperoni', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Beef Pepperoni', nameAr: 'بيبروني مقرمش', extraPriceMinor: 2500, calories: 135, colorHex: '#B92922', layerType: 'pepperoni', descriptionEn: 'Artisan beef pepperoni cupping crisp with spiced oil edges.', descriptionAr: 'شرائح بيبروني لحم بقري تتحمص بحواف مقرمشة.', maxQty: 3, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 160 },
  { slug: 'turkey-ham', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Smoked Turkey Ham', nameAr: 'تركي مدخن', extraPriceMinor: 2000, calories: 95, colorHex: '#C97B76', layerType: 'ham', descriptionEn: 'Tender hickory-smoked turkey ham ribbons.', descriptionAr: 'شرائح ديك رومي مدخن طرية.', maxQty: 2, allergens: [], displayOrder: 161 },
  { slug: 'italian-sausage', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Italian Sausage', nameAr: 'سجق إيطالي متبل', extraPriceMinor: 2600, calories: 145, colorHex: '#7A422B', layerType: 'sausage', descriptionEn: 'Fennel & sweet paprika crumbled artisan beef sausage.', descriptionAr: 'سجق إيطالي بالشمر والبابريكا المشوية.', maxQty: 2, allergens: [], displayOrder: 162 },
  { slug: 'pizza-grilled-chicken', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Grilled Chicken', nameAr: 'دجاج مشوي', extraPriceMinor: 2200, calories: 115, colorHex: '#C48A4E', layerType: 'chicken', descriptionEn: 'Herb-seared sliced chicken breast strips.', descriptionAr: 'شرائح صدور دجاج مشوية بالأعشاب.', maxQty: 2, allergens: [], displayOrder: 163 },
  { slug: 'bbq-chicken', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'BBQ Chicken', nameAr: 'دجاج باربكيو', extraPriceMinor: 2400, calories: 130, colorHex: '#8C3B22', layerType: 'chicken', descriptionEn: 'Hickory-glazed grilled chicken cubes.', descriptionAr: 'مكعبات دجاج مشوي مغطاة بصلصة الباربكيو.', maxQty: 2, allergens: ['mustard'], displayOrder: 164 },
  { slug: 'pizza-spicy-chicken', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Spicy Chicken', nameAr: 'دجاج حار متبل', extraPriceMinor: 2400, calories: 125, colorHex: '#B84725', layerType: 'chicken', descriptionEn: 'Cayenne & smoked chili tossed roast chicken.', descriptionAr: 'دجاج متبل بالفلفل الحار والكمون.', maxQty: 2, allergens: [], displayOrder: 165 },
  { slug: 'pizza-smoked-beef', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Smoked Beef', nameAr: 'لحم مدخن', extraPriceMinor: 2800, calories: 140, colorHex: '#6E2B22', layerType: 'meat', descriptionEn: 'Slow-smoked brisket slices caramelized in the wood oven.', descriptionAr: 'شرائح لحم مدخن تطهى داخل الفرن الحجري.', maxQty: 2, allergens: [], displayOrder: 166 },
  { slug: 'pizza-beef-bacon', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Beef Bacon', nameAr: 'بيكون لحم بقري', extraPriceMinor: 2600, calories: 150, colorHex: '#823121', layerType: 'bacon', descriptionEn: 'Crispy smoked beef bacon lardons.', descriptionAr: 'قطع بيكون لحم بقري مقرمشة.', maxQty: 2, allergens: [], displayOrder: 167 },
  { slug: 'salami', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Genoa Salami', nameAr: 'سلامي إيطالي', extraPriceMinor: 2600, calories: 140, colorHex: '#9C2D2B', layerType: 'pepperoni', descriptionEn: 'Cured garlic & black peppercraft beef salami.', descriptionAr: 'شرائح سلامي بقري بالثوم والفلفل الأسود.', maxQty: 2, allergens: [], displayOrder: 168 },
  { slug: 'ground-beef', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Ground Beef', nameAr: 'لحم مفروم متبل', extraPriceMinor: 2200, calories: 135, colorHex: '#5D3524', layerType: 'sausage', descriptionEn: 'Seared spiced beef crumbles.', descriptionAr: 'لحم بقري مفروم ومشوح بالتوابل.', maxQty: 2, allergens: [], displayOrder: 169 },
  { slug: 'anchovies', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Anchovies', nameAr: 'أنشوجة إيطالية', extraPriceMinor: 2200, calories: 70, colorHex: '#6F5852', layerType: 'anchovy', descriptionEn: 'Mediterranean cured anchovy fillets with briny depth.', descriptionAr: 'فيليه أنشوجة بحرية متبلة.', maxQty: 2, allergens: ['fish'], displayOrder: 170 },
  { slug: 'tuna', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Flaked Tuna', nameAr: 'تونة متوسطية', extraPriceMinor: 2200, calories: 95, colorHex: '#C9988A', layerType: 'tuna', descriptionEn: 'Olive-oil packed solid white tuna flakes.', descriptionAr: 'قطع تونة متوسطية في زيت الزيتون.', maxQty: 2, allergens: ['fish'], displayOrder: 171 },
  { slug: 'shrimp', groupSlug: 'pizza-meats', studioType: 'pizza', nameEn: 'Garlic Shrimp', nameAr: 'روبيان بالثوم', extraPriceMinor: 3500, calories: 90, colorHex: '#EB8258', layerType: 'shrimp', descriptionEn: 'Plump garlic-butter seared jumbo shrimp.', descriptionAr: 'جمبري مشوي بزبدة الثوم والأعشاب.', maxQty: 2, allergens: ['fish'], displayOrder: 172 },

  // ==========================================
  // PIZZA VEGETABLES (21)
  // ==========================================
  { slug: 'mushroom', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Cremini Mushrooms', nameAr: 'فطر كريميني طازج', extraPriceMinor: 1500, calories: 25, colorHex: '#8E735B', layerType: 'mushroom', descriptionEn: 'Sliced earthy brown cremini mushrooms.', descriptionAr: 'شرائح فطر كريميني طازجة.', maxQty: 2, allergens: [], displayOrder: 180 },
  { slug: 'portobello', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Portobello', nameAr: 'فطر بورتوبيللو مشوي', extraPriceMinor: 1800, calories: 30, colorHex: '#5E493A', layerType: 'mushroom', descriptionEn: 'Meaty wood-roasted portobello mushroom strips.', descriptionAr: 'شرائح فطر بورتوبيللو مشوي بالفرن.', maxQty: 2, allergens: [], displayOrder: 181 },
  { slug: 'pizza-red-onions', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Red Onions', nameAr: 'بصل أحمر', extraPriceMinor: 800, calories: 18, colorHex: '#9E4770', layerType: 'onion', descriptionEn: 'Thin sweet crimson onion rings.', descriptionAr: 'حلقات بصل أحمر رفيعة.', maxQty: 2, allergens: [], displayOrder: 182 },
  { slug: 'pizza-white-onions', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'White Onions', nameAr: 'بصل أبيض', extraPriceMinor: 700, calories: 16, colorHex: '#EFE8D5', layerType: 'onion', descriptionEn: 'Shaved blistered white onion rings.', descriptionAr: 'شرائح بصل أبيض محمصة.', maxQty: 2, allergens: [], displayOrder: 183 },
  { slug: 'pizza-caramelized-onions', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Caramelized Onions', nameAr: 'بصل مكرمل', extraPriceMinor: 1200, calories: 40, colorHex: '#733D1A', layerType: 'caramelized-onion', descriptionEn: 'Sweet jammy slow-caramelized onion ribbons.', descriptionAr: 'شرائط بصل مكرمل مطهو ببطء.', maxQty: 2, allergens: [], displayOrder: 184 },
  { slug: 'bell-pepper', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Green Peppers', nameAr: 'فلفل أخضر حلو', extraPriceMinor: 1000, calories: 15, colorHex: '#4E8D45', layerType: 'pepper', descriptionEn: 'Crisp green bell pepper rings.', descriptionAr: 'شرائح فلفل أخضر حلو طازج.', maxQty: 2, allergens: [], displayOrder: 185 },
  { slug: 'red-bell-pepper', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Red Peppers', nameAr: 'فلفل أحمر حلو', extraPriceMinor: 1000, calories: 18, colorHex: '#D83D28', layerType: 'pepper', descriptionEn: 'Sweet ruby bell pepper slices.', descriptionAr: 'شرائح فلفل أحمر حلو.', maxQty: 2, allergens: [], displayOrder: 186 },
  { slug: 'roasted-peppers', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Roasted Peppers', nameAr: 'فلفل مشوي على الفحم', extraPriceMinor: 1400, calories: 22, colorHex: '#C64026', layerType: 'pepper', descriptionEn: 'Flame-charred peeled sweet bell pepper strips.', descriptionAr: 'فلفل حلو مشوي على اللهب.', maxQty: 2, allergens: [], displayOrder: 187 },
  { slug: 'pizza-jalapenos', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Jalapeños', nameAr: 'هالبينو', extraPriceMinor: 900, calories: 12, colorHex: '#35792E', layerType: 'jalapeno', descriptionEn: 'Bright spicy pickled & fresh jalapeño rings.', descriptionAr: 'حلقات فلفل هالبينو حارة.', maxQty: 2, allergens: [], displayOrder: 188 },
  { slug: 'cherry-tomatoes', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Cherry Tomatoes', nameAr: 'طماطم كرزية', extraPriceMinor: 1200, calories: 20, colorHex: '#E03421', layerType: 'tomato', descriptionEn: 'Halved sweet blistered cherry tomatoes.', descriptionAr: 'أنصاف طماطم كرزية حلوة محمصة.', maxQty: 2, allergens: [], displayOrder: 189 },
  { slug: 'sun-dried-tomatoes', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Sun-Dried Tomatoes', nameAr: 'طماطم مجففة بالشمس', extraPriceMinor: 1500, calories: 45, colorHex: '#9C2119', layerType: 'tomato', descriptionEn: 'Herb-marinated intense sun-dried tomato strips.', descriptionAr: 'شرائط طماطم مجففة متبلة بزيت الزيتون.', maxQty: 2, allergens: [], displayOrder: 190 },
  { slug: 'olives', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Black Olives', nameAr: 'زيتون أسود كلاماتا', extraPriceMinor: 1000, calories: 35, colorHex: '#25211E', layerType: 'olive', descriptionEn: 'Sliced briny Kalamata black olive rings.', descriptionAr: 'حلقات زيتون أسود كلاماتا.', maxQty: 2, allergens: [], displayOrder: 191 },
  { slug: 'green-olives', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Green Olives', nameAr: 'زيتون أخضر إسباني', extraPriceMinor: 1000, calories: 32, colorHex: '#7A8C3C', layerType: 'olive', descriptionEn: 'Crisp Manzanilla green olive rings.', descriptionAr: 'حلقات زيتون أخضر إسباني.', maxQty: 2, allergens: [], displayOrder: 192 },
  { slug: 'spinach', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Baby Spinach', nameAr: 'سبانخ صغيرة', extraPriceMinor: 1000, calories: 10, colorHex: '#336B2C', layerType: 'basil', descriptionEn: 'Tender wilted garlic baby spinach leaves.', descriptionAr: 'أوراق سبانخ صغيرة طازجة.', maxQty: 2, allergens: [], displayOrder: 193 },
  { slug: 'arugula', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Wild Arugula', nameAr: 'جرجير بري (روكا)', extraPriceMinor: 1200, calories: 10, colorHex: '#47823B', layerType: 'basil', descriptionEn: 'Peppery fresh wild rocket leaves added post-oven.', descriptionAr: 'أوراق جرجير بري طازجة تضاف بعد الخبز.', maxQty: 2, allergens: [], displayOrder: 194 },
  { slug: 'sweet-corn', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Sweet Corn', nameAr: 'ذرة حلوة مشوية', extraPriceMinor: 900, calories: 40, colorHex: '#F2C94C', layerType: 'corn', descriptionEn: 'Oven-blistered golden sweet corn kernels.', descriptionAr: 'حبات ذرة حلوة ذهبية محمصة.', maxQty: 2, allergens: [], displayOrder: 195 },
  { slug: 'artichoke', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Artichoke Hearts', nameAr: 'قلوب خرشوف إيطالي', extraPriceMinor: 1800, calories: 30, colorHex: '#8BA46B', layerType: 'artichoke', descriptionEn: 'Marinated Roman artichoke heart quarters.', descriptionAr: 'قلوب خرشوف متبلة بزيت الزيتون والليمون.', maxQty: 2, allergens: [], displayOrder: 196 },
  { slug: 'broccoli', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Roasted Broccoli', nameAr: 'زهرات بروكلي محمصة', extraPriceMinor: 1000, calories: 20, colorHex: '#3E7B34', layerType: 'broccoli', descriptionEn: 'Charred tender baby broccoli florets.', descriptionAr: 'زهرات بروكلي مشوية بلمسة ثوم.', maxQty: 2, allergens: [], displayOrder: 197 },
  { slug: 'zucchini', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Grilled Zucchini', nameAr: 'كوسة مشوية رفيعة', extraPriceMinor: 1000, calories: 15, colorHex: '#6F9C48', layerType: 'zucchini', descriptionEn: 'Paper-thin charred garden zucchini medallions.', descriptionAr: 'شرائح كوسة رفيعة مشوية.', maxQty: 2, allergens: [], displayOrder: 198 },
  { slug: 'pineapple', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Caramelized Pineapple', nameAr: 'أناناس مشوي مكرمل', extraPriceMinor: 1200, calories: 35, colorHex: '#F3C738', layerType: 'pineapple', descriptionEn: 'Sweet caramelized pineapple tidbits.', descriptionAr: 'قطع أناناس ذهبية مكرملة.', maxQty: 2, allergens: [], displayOrder: 199 },
  { slug: 'fresh-garlic', groupSlug: 'pizza-veggies', studioType: 'pizza', nameEn: 'Shaved Garlic', nameAr: 'ثوم طازج مقطع رفيع', extraPriceMinor: 600, calories: 12, colorHex: '#F2EAD3', layerType: 'garlic', descriptionEn: 'Paper-thin shaved garlic toasted crisp in the oven.', descriptionAr: 'شرائح ثوم طازج رفيعة تتحمص مع الجبن.', maxQty: 2, allergens: [], displayOrder: 200 },

  // ==========================================
  // PIZZA PREMIUM INGREDIENTS (12)
  // ==========================================
  { slug: 'basil-leaves', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Fresh Sweet Basil', nameAr: 'أوراق ريحان طازجة', extraPriceMinor: 800, calories: 5, colorHex: '#4E8248', layerType: 'basil', descriptionEn: 'Aromatic whole garden basil leaves.', descriptionAr: 'أوراق ريحان حلوة عطرية.', maxQty: 2, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 210 },
  { slug: 'burrata', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Creamy Burrata', nameAr: 'بوراتا إيطالية طازجة', extraPriceMinor: 4200, calories: 195, colorHex: '#FAF7ED', layerType: 'burrata', descriptionEn: 'Whole creamy stracciatella-filled burrata crown.', descriptionAr: 'كرة جبن بوراتا طازجة غنية بالكريمة.', maxQty: 1, allergens: ['dairy'], displayOrder: 211 },
  { slug: 'truffle-oil', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Black Truffle Oil', nameAr: 'رذاذ زيت الكمأة', extraPriceMinor: 2500, calories: 60, colorHex: '#D1AA45', layerType: 'drizzle', descriptionEn: 'Cold-pressed black truffle olive oil finish.', descriptionAr: 'رذاذ زيت الزيتون بالكمأة السوداء.', maxQty: 1, allergens: [], displayOrder: 212 },
  { slug: 'balsamic-glaze', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Balsamic Glaze', nameAr: 'صوص بلسمك مركز', extraPriceMinor: 1200, calories: 35, colorHex: '#3B1E1A', layerType: 'drizzle', descriptionEn: 'Aged Modena balsamic vinegar reduction swirl.', descriptionAr: 'تخفيض خل البلسمك الإيطالي المعتق.', maxQty: 1, allergens: [], displayOrder: 213 },
  { slug: 'hot-honey', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Chili Hot Honey', nameAr: 'عسل حار بالفلفل', extraPriceMinor: 1600, calories: 65, colorHex: '#E09222', layerType: 'drizzle', descriptionEn: 'Wildflower honey infused with Calabrian chili heat.', descriptionAr: 'عسل طبيعي منقوع بالفلفل الحار.', maxQty: 1, allergens: [], displayOrder: 214 },
  { slug: 'roasted-garlic-confit', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Roasted Garlic Confit', nameAr: 'ثوم كونفي مشوي', extraPriceMinor: 1400, calories: 45, colorHex: '#DBB778', layerType: 'garlic', descriptionEn: 'Buttery slow-poached whole garlic cloves.', descriptionAr: 'فصوص ثوم كاملة مطهوة ببطء في زيت الزيتون.', maxQty: 2, allergens: [], displayOrder: 215 },
  { slug: 'pine-nuts', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Toasted Pine Nuts', nameAr: 'صنوبر محمص', extraPriceMinor: 2200, calories: 85, colorHex: '#E5CA94', layerType: 'pine-nuts', descriptionEn: 'Golden toasted Mediterranean pine nuts.', descriptionAr: 'حبات صنوبر متوسطي محمصة ذهبية.', maxQty: 2, allergens: ['tree-nuts'], displayOrder: 216 },
  { slug: 'capers', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Mediterranean Capers', nameAr: 'كبر متوسطي', extraPriceMinor: 1200, calories: 10, colorHex: '#596F3C', layerType: 'capers', descriptionEn: 'Tangy brined Pantelleria caper buds.', descriptionAr: 'براعم كبر إيطالية لاذعة النكهة.', maxQty: 2, allergens: [], displayOrder: 217 },
  { slug: 'smoked-salmon', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Smoked Salmon', nameAr: 'سلمون مدخن فاخر', extraPriceMinor: 4500, calories: 120, colorHex: '#E58062', layerType: 'salmon', descriptionEn: 'Silky cold-smoked Atlantic salmon ribbons.', descriptionAr: 'شرائح سلمون أطلسي مدخن.', maxQty: 1, allergens: ['fish'], displayOrder: 218 },
  { slug: 'shaved-parmesan', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Shaved Parmesan', nameAr: 'رقائق بارميزان', extraPriceMinor: 1800, calories: 75, colorHex: '#F1DF9F', layerType: 'parmesan-shave', descriptionEn: 'Delicate curls of 24-month Parmigiano.', descriptionAr: 'رقائق جبن بارميزان معتق.', maxQty: 2, allergens: ['dairy'], displayOrder: 219 },
  { slug: 'oregano-leaf', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Fresh Wild Oregano', nameAr: 'أوريجانو بري طازج', extraPriceMinor: 700, calories: 5, colorHex: '#557A42', layerType: 'basil', descriptionEn: 'Fragrant fresh mountain oregano sprigs.', descriptionAr: 'أغصان أوريجانو طازجة عطرية.', maxQty: 2, allergens: [], displayOrder: 220 },
  { slug: 'extra-olive-oil', groupSlug: 'pizza-premium', studioType: 'pizza', nameEn: 'Extra Virgin Olive Oil', nameAr: 'زيت زيتون بكر ممتاز', extraPriceMinor: 800, calories: 80, colorHex: '#B6AD3C', layerType: 'drizzle', descriptionEn: 'First-press Sicilian extra virgin olive oil drizzle.', descriptionAr: 'رذاذ زيت زيتون بكر عصر أول.', maxQty: 1, allergens: [], displayOrder: 221 },

  // ==========================================
  // PIZZA FINAL SEASONINGS (6)
  // ==========================================
  { slug: 'seasoning-oregano', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Dried Oregano', nameAr: 'أوريجانو مجفف', extraPriceMinor: 0, calories: 2, colorHex: '#5B7444', layerType: 'seasoning', descriptionEn: 'Aromatic Sicilian oregano dust.', descriptionAr: 'رشة أوريجانو إيطالي مجفف.', maxQty: 1, defaultQty: 1, isDefault: true, allergens: [], displayOrder: 230 },
  { slug: 'seasoning-chili-flakes', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Chili Flakes', nameAr: 'رقائق فلفل حار', extraPriceMinor: 0, calories: 3, colorHex: '#B8291E', layerType: 'seasoning', descriptionEn: 'Crushed red pepper flakes.', descriptionAr: 'رقائق فلفل أحمر مجروشة.', maxQty: 1, allergens: [], displayOrder: 231 },
  { slug: 'seasoning-garlic-herb', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Garlic Herb', nameAr: 'توابل الثوم والأعشاب', extraPriceMinor: 300, calories: 5, colorHex: '#C7B887', layerType: 'seasoning', descriptionEn: 'Toasted garlic, parsley & rosemary dust.', descriptionAr: 'مزيج الثوم والبقدونس وإكليل الجبل.', maxQty: 1, allergens: [], displayOrder: 232 },
  { slug: 'seasoning-black-pepper', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Cracked Black Pepper', nameAr: 'فلفل أسود مجروش', extraPriceMinor: 0, calories: 2, colorHex: '#2C2725', layerType: 'seasoning', descriptionEn: 'Coarse Tellicherry black pepper crack.', descriptionAr: 'فلفل أسود خشن مطحون طازجاً.', maxQty: 1, allergens: [], displayOrder: 233 },
  { slug: 'seasoning-sea-salt', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Sea Salt Flakes', nameAr: 'رقائق ملح البحر', extraPriceMinor: 200, calories: 0, colorHex: '#F4F1EA', layerType: 'seasoning', descriptionEn: 'Crisp flaky Maldon finishing salt.', descriptionAr: 'رقائق ملح بحري نقي.', maxQty: 1, allergens: [], displayOrder: 234 },
  { slug: 'seasoning-basil', groupSlug: 'pizza-seasonings', studioType: 'pizza', nameEn: 'Fresh Basil Finish', nameAr: 'لمسة ريحان طازج', extraPriceMinor: 400, calories: 3, colorHex: '#4E8248', layerType: 'seasoning', descriptionEn: 'Chiffonade of fresh sweet basil.', descriptionAr: 'شرائط ريحان طازج عطرية.', maxQty: 1, allergens: [], displayOrder: 235 },
];

// ==========================================
// 51 EXPANDED MENU PRODUCTS
// (10 Burgers + 12 Pizzas + 10 Sides/Fries/Mozz/Extras + 6 Desserts + 7 Drinks + 6 Combos)
// ==========================================
export const PRODUCT_DEFS: SeedProductDef[] = [
  // 10 BURGERS
  {
    slug: 'classic-craft-smash', categorySlug: 'burgers',
    nameEn: 'Classic Craft Smash', nameAr: 'كلاسيك كرافت سماش',
    descriptionEn: 'Double dry-aged beef smash patties, aged cheddar, butter lettuce, heirloom tomato, dill pickles & Craft House sauce on toasted brioche.',
    descriptionAr: 'شريحتان من اللحم البقري المعتق مع شيدر معتق وخس وطماطم ومخلل وصلصة كرافت الخاصة.',
    priceMinor: 18500, salePriceMinor: null, imageUrl: IMG.burgerClassic, galleryUrls: [IMG.burgerClassic, IMG.heroFeast],
    sizes: [{ id: 'single', nameEn: 'Single (150g)', nameAr: 'سنجل', deltaMinor: -3500 }, { id: 'double', nameEn: 'Double (240g)', nameAr: 'دوبل', deltaMinor: 0 }, { id: 'triple', nameEn: 'Triple (360g)', nameAr: 'تربل', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy', 'Sesame', 'Egg'], badgeEn: 'Best Seller', badgeAr: 'الأكثر مبيعاً', prepTimeMinutes: 14, calories: 740, isBestSeller: true, isNewArrival: false, displayOrder: 1,
  },
  {
    slug: 'smoky-truffle-melt', categorySlug: 'burgers',
    nameEn: 'Smoky Truffle Swiss Burger', nameAr: 'برجر الكمأة والجبن السويسري',
    descriptionEn: 'Double wagyu beef smash patties, melted Swiss Emmental, caramelized onions, wild cremini mushrooms & roasted garlic truffle aioli.',
    descriptionAr: 'دوبل واجيو مع جبن سويسري ذائب وبصل مكرمل ومشروم بري وصلصة الكمأة بالثوم المشوي.',
    priceMinor: 24500, salePriceMinor: 21500, imageUrl: IMG.burgerWagyu, galleryUrls: [IMG.burgerWagyu],
    sizes: [{ id: 'regular', nameEn: 'Regular (180g)', nameAr: 'عادي', deltaMinor: 0 }, { id: 'double', nameEn: 'Double Wagyu (320g)', nameAr: 'دوبل واجيو', deltaMinor: 6500 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Chef Pick', badgeAr: 'اختيار الشيف', prepTimeMinutes: 16, calories: 890, isBestSeller: true, isNewArrival: true, displayOrder: 2,
  },
  {
    slug: 'crispy-herb-chicken', categorySlug: 'burgers',
    nameEn: 'Crispy Herb Chicken Burger', nameAr: 'برجر الدجاج المقرمش بالأعشاب',
    descriptionEn: 'Buttermilk-brined chicken thigh fried crisp with aged cheddar, dill pickles, shredded lettuce & herb ranch drizzle on brioche.',
    descriptionAr: 'دجاج مقرمش متبل باللبن والاعشاب مع شيدر ومخلل وصلصة الرانش الطازجة.',
    priceMinor: 16500, salePriceMinor: null, imageUrl: IMG.burgerChicken, galleryUrls: [IMG.burgerChicken],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'spicy', nameEn: 'Nashville Spicy', nameAr: 'حار مقرمش', deltaMinor: 1000 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Crispy', badgeAr: 'مقرمش', prepTimeMinutes: 15, calories: 690, isBestSeller: true, isNewArrival: true, displayOrder: 3,
  },
  {
    slug: 'cairo-wagyu-reserve', categorySlug: 'burgers',
    nameEn: 'Cairo Wagyu Reserve', nameAr: 'كايرو واجيو ريزيرف',
    descriptionEn: 'Prime wagyu patty, smoked Gouda, crispy beef bacon, caramelized shallots & black truffle mayo on a potato roll.',
    descriptionAr: 'لحم واجيو فاخر مع جودة مدخنة وبيكون بقري مقرمش وبصل مكرمل ومايونيز الكمأة.',
    priceMinor: 26500, salePriceMinor: null, imageUrl: IMG.burgerWagyu, galleryUrls: [IMG.burgerWagyu],
    sizes: [{ id: 'regular', nameEn: 'Single (200g)', nameAr: 'سنجل', deltaMinor: 0 }, { id: 'double', nameEn: 'Double (360g)', nameAr: 'دوبل', deltaMinor: 8000 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Premium', badgeAr: 'فاخر', prepTimeMinutes: 18, calories: 920, isBestSeller: false, isNewArrival: true, displayOrder: 4,
  },
  {
    slug: 'double-bacon-bbq-smash', categorySlug: 'burgers',
    nameEn: 'Double Bacon BBQ Smash', nameAr: 'دوبل بيكون باربكيو سماش',
    descriptionEn: 'Two smashed beef patties, smoky beef bacon, double cheddar, crispy onion strands & hickory BBQ glaze.',
    descriptionAr: 'شريحتا لحم سماش مع بيكون مقرمش وشيدر مضاعف وبصل مقرمش وصلصة الباربكيو.',
    priceMinor: 21500, salePriceMinor: null, imageUrl: IMG.burgerClassic, galleryUrls: [IMG.burgerClassic],
    sizes: [{ id: 'double', nameEn: 'Double', nameAr: 'دوبل', deltaMinor: 0 }, { id: 'triple', nameEn: 'Triple', nameAr: 'تربل', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy', 'Mustard'], badgeEn: 'Smoky', badgeAr: 'مدخن', prepTimeMinutes: 15, calories: 870, isBestSeller: true, isNewArrival: false, displayOrder: 5,
  },
  {
    slug: 'black-brioche-jalapeno', categorySlug: 'burgers',
    nameEn: 'Midnight Jalapeño Fire', nameAr: 'برجر منتصف الليل الحار',
    descriptionEn: 'Activated charcoal black brioche, pepper jack cheese, fiery jalapeños, crispy beef & chipotle crema.',
    descriptionAr: 'خبز بريوش أسود مع جبن بيبر جاك وهالبينو حار ولحم مقرمش وصلصة شيبوتلي.',
    priceMinor: 19500, salePriceMinor: null, imageUrl: IMG.burgerClassic, galleryUrls: [IMG.burgerClassic],
    sizes: [{ id: 'single', nameEn: 'Single', nameAr: 'سنجل', deltaMinor: 0 }, { id: 'double', nameEn: 'Double', nameAr: 'دوبل', deltaMinor: 5000 }],
    allergens: ['Gluten', 'Dairy', 'Sesame', 'Egg'], badgeEn: 'Spicy', badgeAr: 'حار', prepTimeMinutes: 15, calories: 760, isBestSeller: false, isNewArrival: true, displayOrder: 6,
  },
  {
    slug: 'nashville-hot-crunch', categorySlug: 'burgers',
    nameEn: 'Nashville Hot Crunch', nameAr: 'ناشفيل هوت كرانش',
    descriptionEn: 'Cayenne-glazed crispy buttermilk chicken, creamy coleslaw, kosher dill pickles & spicy honey mayo on milk bread.',
    descriptionAr: 'دجاج مقرمش حار مع كول سلو كريمي ومخلل ومايونيز العسل الحار على خبز الحليب.',
    priceMinor: 17500, salePriceMinor: null, imageUrl: IMG.burgerChicken, galleryUrls: [IMG.burgerChicken],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'double', nameEn: 'Double Fillet', nameAr: 'دوبل فيليه', deltaMinor: 5000 }],
    allergens: ['Gluten', 'Dairy', 'Egg', 'Mustard'], badgeEn: 'Hot Hit', badgeAr: 'حار ومقرمش', prepTimeMinutes: 15, calories: 780, isBestSeller: false, isNewArrival: false, displayOrder: 7,
  },
  {
    slug: 'pretzel-beer-cheese-melt', categorySlug: 'burgers',
    nameEn: 'Pretzel Gouda & Onion Ring', nameAr: 'بريتزل جودة وحلقات البصل',
    descriptionEn: 'Sea-salt pretzel bun, 28-day dry-aged patty, smoked Gouda, golden onion ring & honey mustard.',
    descriptionAr: 'خبز بريتزل مملح مع لحم معتق وجبن جودة مدخن وحلقة بصل مقرمشة وخردل بالعسل.',
    priceMinor: 20500, salePriceMinor: null, imageUrl: IMG.burgerWagyu, galleryUrls: [IMG.burgerWagyu],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'large', nameEn: 'Double', nameAr: 'دوبل', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy', 'Mustard'], badgeEn: null, badgeAr: null, prepTimeMinutes: 16, calories: 820, isBestSeller: false, isNewArrival: false, displayOrder: 8,
  },
  {
    slug: 'sunny-brunch-burger', categorySlug: 'burgers',
    nameEn: 'Sunny Mornings Bacon Egg', nameAr: 'برجر البيض والبيكون الذهبي',
    descriptionEn: 'Classic beef patty, sunny-side fried egg, crispy beef bacon, American cheddar & garlic aioli on toasted brioche.',
    descriptionAr: 'برجر لحم بقري مع بيضة مقلية وبيكون مقرمش وشيدر أمريكي وأيولي الثوم.',
    priceMinor: 19000, salePriceMinor: null, imageUrl: IMG.burgerClassic, galleryUrls: [IMG.burgerClassic],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'double', nameEn: 'Double', nameAr: 'دوبل', deltaMinor: 5000 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: null, badgeAr: null, prepTimeMinutes: 15, calories: 810, isBestSeller: false, isNewArrival: false, displayOrder: 9,
  },
  {
    slug: 'garden-avocado-plant-burger', categorySlug: 'burgers',
    nameEn: 'Avocado Herb Plant Burger', nameAr: 'برجر أفوكادو نباتي',
    descriptionEn: 'Grilled plant-based mushroom patty, sliced Hass avocado, romaine, heirloom tomato & whole-wheat bun.',
    descriptionAr: 'برجر نباتي مشوي مع شرائح أفوكادو وخس روماني وطماطم طازجة في خبز قمح كامل.',
    priceMinor: 17000, salePriceMinor: null, imageUrl: IMG.burgerChicken, galleryUrls: [IMG.burgerChicken],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }],
    allergens: ['Gluten', 'Soy'], badgeEn: 'Plant-Based', badgeAr: 'نباتي', prepTimeMinutes: 14, calories: 540, isBestSeller: false, isNewArrival: true, displayOrder: 10,
  },

  // 12 PIZZAS
  {
    slug: 'wood-fired-pepperoni', categorySlug: 'pizza',
    nameEn: 'Wood-Fired Pepperoni', nameAr: 'بيتزا بيبروني بالفرن الحجري',
    descriptionEn: 'Blistered 48h sourdough crust, San Marzano tomato sauce, fior di latte mozzarella, crispy beef pepperoni cups & sweet basil.',
    descriptionAr: 'عجينة ساوردو مخمرة وصلصة سان مارزانو وموزاريلا طازجة مع شرائح البيبروني المقرمش والريحان.',
    priceMinor: 22000, salePriceMinor: null, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni, IMG.heroFeast],
    sizes: [{ id: 'small', nameEn: 'Small 10"', nameAr: 'صغير', deltaMinor: -3500 }, { id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4500 }, { id: 'xlarge', nameEn: 'XL 16"', nameAr: 'جامبو', deltaMinor: 8500 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Best Seller', badgeAr: 'الأكثر مبيعاً', prepTimeMinutes: 18, calories: 760, isBestSeller: true, isNewArrival: false, displayOrder: 11,
  },
  {
    slug: 'quattro-formaggi-artisan', categorySlug: 'pizza',
    nameEn: 'Quattro Formaggi Bianca', nameAr: 'كواترو فورماجي الأربعة أجبان',
    descriptionEn: 'Garlic cream base, buffalo mozzarella, creamy Gorgonzola, 24-month Parmigiano, Provolone & fresh basil leaves.',
    descriptionAr: 'كريمة الثوم مع موزاريلا الجاموس وجبن الجورجونزولا والبارميزان المعتق والريحان الطازج.',
    priceMinor: 23000, salePriceMinor: 20500, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'small', nameEn: 'Small 10"', nameAr: 'صغير', deltaMinor: -3500 }, { id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Chef Pick', badgeAr: 'اختيار الشيف', prepTimeMinutes: 17, calories: 820, isBestSeller: true, isNewArrival: true, displayOrder: 12,
  },
  {
    slug: 'margherita-bufala', categorySlug: 'pizza',
    nameEn: 'Margherita Bufala DOP', nameAr: 'مارغريتا بوفالا الأصلية',
    descriptionEn: 'Crushed San Marzano tomato sauce, Campania buffalo mozzarella medallions, cold-pressed olive oil & fresh basil.',
    descriptionAr: 'صلصة طماطم سان مارزانو وموزاريلا جاموس إيطالية وزيت زيتون بكر وأوراق الريحان.',
    priceMinor: 18500, salePriceMinor: null, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'small', nameEn: 'Small 10"', nameAr: 'صغير', deltaMinor: -3000 }, { id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4000 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Vegetarian', badgeAr: 'نباتي', prepTimeMinutes: 15, calories: 640, isBestSeller: false, isNewArrival: false, displayOrder: 13,
  },
  {
    slug: 'smoked-bbq-chicken-pizza', categorySlug: 'pizza',
    nameEn: 'Smoky BBQ Chicken Pizza', nameAr: 'بيتزا دجاج باربكيو المدخن',
    descriptionEn: 'Hickory BBQ glaze, grilled chicken strips, red onion rings, smoked cheddar-mozzarella blend & fresh herbs.',
    descriptionAr: 'صلصة الباربكيو المدخنة مع قطع الدجاج المشوي والبصل الأحمر ومزيج الشيدر والموزاريلا.',
    priceMinor: 23500, salePriceMinor: 21000, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy', 'Mustard'], badgeEn: 'New', badgeAr: 'جديد', prepTimeMinutes: 18, calories: 790, isBestSeller: false, isNewArrival: true, displayOrder: 14,
  },
  {
    slug: 'diavola-hot-honey', categorySlug: 'pizza',
    nameEn: 'Diavola & Chili Hot Honey', nameAr: 'ديافولا بالعسل الحار',
    descriptionEn: 'Spicy arrabbiata base, Genoa salami, beef pepperoni, jalapeños, mozzarella & Calabrian chili hot honey.',
    descriptionAr: 'صلصة أرابياتا حارة مع سلامي وبيبروني وهالبينو ورذاذ العسل الحار.',
    priceMinor: 24500, salePriceMinor: null, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Spicy', badgeAr: 'حار', prepTimeMinutes: 18, calories: 840, isBestSeller: true, isNewArrival: true, displayOrder: 15,
  },
  {
    slug: 'truffle-wild-mushroom-pizza', categorySlug: 'pizza',
    nameEn: 'Truffle & Wild Mushroom Pizza', nameAr: 'بيتزا الكمأة والمشروم البري',
    descriptionEn: 'Black truffle cream base, portobello & cremini mushrooms, roasted garlic confit, fior di latte & shaved Parmigiano.',
    descriptionAr: 'كريمة الكمأة السوداء مع فطر البورتوبيللو والكريميني والثوم المشوي ورقائق البارميزان.',
    priceMinor: 25500, salePriceMinor: null, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 5000 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Gourmet', badgeAr: 'ذواقة', prepTimeMinutes: 18, calories: 780, isBestSeller: false, isNewArrival: true, displayOrder: 16,
  },
  {
    slug: 'burrata-pesto-cherry', categorySlug: 'pizza',
    nameEn: 'Burrata Pesto & Cherry Tomato', nameAr: 'بوراتا بيستو وطماطم كرزية',
    descriptionEn: 'Genovese basil pesto base, fresh burrata crown, blistered cherry tomatoes, toasted pine nuts & arugula.',
    descriptionAr: 'صلصة بيستو الريحان مع كرة بوراتا طازجة وطماطم كرزية وصنوبر محمص وجرجير بري.',
    priceMinor: 26500, salePriceMinor: null, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 5000 }],
    allergens: ['Gluten', 'Dairy', 'Tree Nuts'], badgeEn: 'Signature', badgeAr: 'مميز', prepTimeMinutes: 19, calories: 810, isBestSeller: false, isNewArrival: true, displayOrder: 17,
  },
  {
    slug: 'supreme-wood-oven', categorySlug: 'pizza',
    nameEn: 'The BiteCraft Supreme', nameAr: 'سوبريم بايت كرافت',
    descriptionEn: 'Classic tomato, Italian beef sausage, pepperoni, cremini mushrooms, sweet peppers & Kalamata black olives.',
    descriptionAr: 'سجق إيطالي وبيبروني ومشروم وفلفل حلو وزيتون كلاماتا على عجينة الفرن الحجري.',
    priceMinor: 24000, salePriceMinor: null, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4500 }, { id: 'family', nameEn: 'Family 18"', nameAr: 'عائلي', deltaMinor: 11000 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Family Hit', badgeAr: 'محبوب العائلة', prepTimeMinutes: 20, calories: 870, isBestSeller: true, isNewArrival: false, displayOrder: 18,
  },
  {
    slug: 'ny-double-cheese-fold', categorySlug: 'pizza',
    nameEn: 'New York Classic Cheese', nameAr: 'نيويورك تشيز الكلاسيكية',
    descriptionEn: 'Crisp foldable NY crust, crushed Roma marinara, low-moisture mozzarella, aged Pecorino & dried Sicilian oregano.',
    descriptionAr: 'عجينة نيويورك رفيعة ومقرمشة مع موزاريلا ذهبية وبيكورينو وأوريجانو صقلي.',
    priceMinor: 17500, salePriceMinor: null, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'large', nameEn: 'NY 14"', nameAr: '14 بوصة', deltaMinor: 0 }, { id: 'xlarge', nameEn: 'NY XL 16"', nameAr: '16 بوصة', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: null, badgeAr: null, prepTimeMinutes: 16, calories: 690, isBestSeller: false, isNewArrival: false, displayOrder: 19,
  },
  {
    slug: 'garlic-shrimp-scampi-pizza', categorySlug: 'pizza',
    nameEn: 'Garlic Butter Shrimp Pizza', nameAr: 'بيتزا الروبيان بزبدة الثوم',
    descriptionEn: 'Roasted garlic cream base, plump seared shrimp, spinach, shaved garlic, mozzarella & fresh lemon parsley.',
    descriptionAr: 'كريمة الثوم المشوي مع الجمبري المتبل والسبانخ والموزاريلا والبقدونس الطازج.',
    priceMinor: 27500, salePriceMinor: null, imageUrl: IMG.pizzaQuattro, galleryUrls: [IMG.pizzaQuattro],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy', 'Fish & Shellfish'], badgeEn: 'Seafood', badgeAr: 'مأكولات بحرية', prepTimeMinutes: 19, calories: 740, isBestSeller: false, isNewArrival: true, displayOrder: 20,
  },
  {
    slug: 'mediterranean-harvest-vegan', categorySlug: 'pizza',
    nameEn: 'Mediterranean Roasted Harvest', nameAr: 'بيتزا الخضار المتوسطية المشوية',
    descriptionEn: 'San Marzano tomato, artichoke hearts, roasted peppers, Kalamata olives, zucchini, cherry tomatoes & balsamic glaze.',
    descriptionAr: 'خرشوف وفلفل مشوي وزيتون كلاماتا وكوسة مشوية مع صلصة البلسمك المركزة.',
    priceMinor: 19500, salePriceMinor: null, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 4000 }],
    allergens: ['Gluten'], badgeEn: 'Plant-Friendly', badgeAr: 'نباتي', prepTimeMinutes: 16, calories: 560, isBestSeller: false, isNewArrival: false, displayOrder: 21,
  },
  {
    slug: 'stuffed-crust-carnivore', categorySlug: 'pizza',
    nameEn: 'Stuffed Crust Meat Feast', nameAr: 'بيتزا اللحوم بأطراف محشوة',
    descriptionEn: 'Mozzarella-stuffed crust finished in garlic butter, layered with beef pepperoni, Italian sausage, smoked beef & beef bacon.',
    descriptionAr: 'أطراف محشوة بالموزاريلا ومدهونة بزبدة الثوم مع بيبروني وسجق إيطالي ولحم مدخن وبيكون.',
    priceMinor: 28500, salePriceMinor: null, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium 12"', nameAr: 'وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large 14"', nameAr: 'كبير', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Loaded', badgeAr: 'مشبع', prepTimeMinutes: 21, calories: 1020, isBestSeller: true, isNewArrival: false, displayOrder: 22,
  },

  // 10 SIDES (3 fries, 2 mozzarella sticks, 3 sides, 2 extras)
  {
    slug: 'cheddar-jalapeno-loaded-fries', categorySlug: 'fries',
    nameEn: 'Cheddar & Jalapeño Loaded Fries', nameAr: 'بطاطس محملة بالشيدر والهالبينو',
    descriptionEn: 'Skin-on double-fried hand-cut potatoes drenched in aged cheddar cheese sauce, jalapeño coins & crispy shallots.',
    descriptionAr: 'بطاطس مقرمشة مغطاة بصلصة الشيدر الذائبة والهالبينو والبصل المقرمش.',
    priceMinor: 9500, salePriceMinor: null, imageUrl: IMG.friesLoaded, galleryUrls: [IMG.friesLoaded],
    sizes: [{ id: 'regular', nameEn: 'Regular Share', nameAr: 'عادي', deltaMinor: 0 }, { id: 'family', nameEn: 'XL Feast Bowl', nameAr: 'حجم عائلي', deltaMinor: 3500 }],
    allergens: ['Dairy'], badgeEn: 'Best Seller', badgeAr: 'الأكثر مبيعاً', prepTimeMinutes: 10, calories: 520, isBestSeller: true, isNewArrival: false, displayOrder: 23,
  },
  {
    slug: 'truffle-parmesan-fries', categorySlug: 'fries',
    nameEn: 'Truffle & Parmesan Herb Fries', nameAr: 'بطاطس الكمأة والبارميزان',
    descriptionEn: 'Crisp golden fries tossed in black truffle oil, aged Parmigiano snow & fresh rosemary.',
    descriptionAr: 'بطاطس ذهبية مقرمشة ممزوجة بزيت الكمأة السوداء وجبن البارميزان وإكليل الجبل.',
    priceMinor: 8900, salePriceMinor: null, imageUrl: IMG.friesLoaded, galleryUrls: [IMG.friesLoaded],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'large', nameEn: 'Large Share', nameAr: 'كبير', deltaMinor: 3000 }],
    allergens: ['Dairy'], badgeEn: 'Gourmet', badgeAr: 'فاخر', prepTimeMinutes: 10, calories: 460, isBestSeller: false, isNewArrival: true, displayOrder: 24,
  },
  {
    slug: 'classic-sea-salt-fries', categorySlug: 'fries',
    nameEn: 'Hand-Cut Sea Salt Fries', nameAr: 'بطاطس يدوية بملح البحر',
    descriptionEn: 'Double-cooked Belgian-style russet fries finished with flaky Maldon salt & garlic herb dip.',
    descriptionAr: 'بطاطس مقلية مرتين بملح البحر وتقدم مع صلصة الثوم بالأعشاب.',
    priceMinor: 5800, salePriceMinor: null, imageUrl: IMG.friesLoaded, galleryUrls: [IMG.friesLoaded],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }, { id: 'large', nameEn: 'Large', nameAr: 'كبير', deltaMinor: 2000 }],
    allergens: [], badgeEn: null, badgeAr: null, prepTimeMinutes: 9, calories: 380, isBestSeller: false, isNewArrival: false, displayOrder: 25,
  },
  {
    slug: 'crispy-herb-mozzarella-sticks', categorySlug: 'mozzarella-sticks',
    nameEn: 'Artisan Mozzarella Sticks (6 pcs)', nameAr: 'أصابع موزاريلا بالأعشاب (6 قطع)',
    descriptionEn: 'Golden panko-and-oregano breaded mozzarella sticks with warm basil marinara dip.',
    descriptionAr: 'ست قطع من أصابع الموزاريلا المقرمشة بالأوريجانو مع صلصة المارينارا الدافئة.',
    priceMinor: 8900, salePriceMinor: null, imageUrl: IMG.mozzSticks, galleryUrls: [IMG.mozzSticks],
    sizes: [{ id: '6pcs', nameEn: '6 Pieces', nameAr: '6 قطع', deltaMinor: 0 }, { id: '10pcs', nameEn: '10 Pieces', nameAr: '10 قطع', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Best Seller', badgeAr: 'الأكثر مبيعاً', prepTimeMinutes: 10, calories: 480, isBestSeller: true, isNewArrival: false, displayOrder: 26,
  },
  {
    slug: 'jalapeno-cheddar-poppers-box', categorySlug: 'mozzarella-sticks',
    nameEn: 'Stuffed Jalapeño Cheese Poppers', nameAr: 'كرات هالبينو محشوة بالجبن',
    descriptionEn: 'Crisp golden jalapeño shells stuffed with melted cream cheese & sharp cheddar with ranch dip.',
    descriptionAr: 'فلفل هالبينو مقرمش محشو بالجبن الكريمي والشيدر مع صلصة الرانش.',
    priceMinor: 9200, salePriceMinor: null, imageUrl: IMG.mozzSticks, galleryUrls: [IMG.mozzSticks],
    sizes: [{ id: '6pcs', nameEn: '6 Pieces', nameAr: '6 قطع', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Spicy Crunch', badgeAr: 'حار ومقرمش', prepTimeMinutes: 11, calories: 440, isBestSeller: false, isNewArrival: true, displayOrder: 27,
  },
  {
    slug: 'golden-onion-rings', categorySlug: 'sides',
    nameEn: 'Craft Crispy Onion Rings', nameAr: 'حلقات البصل المقرمشة',
    descriptionEn: 'Thick-cut sweet onion rings dipped in seasoned batter & fried crisp with smoky chipotle dip.',
    descriptionAr: 'حلقات بصل ذهبية مقرمشة تقدم مع صلصة الشيبوتلي المدخنة.',
    priceMinor: 7200, salePriceMinor: null, imageUrl: IMG.friesLoaded, galleryUrls: [IMG.friesLoaded],
    sizes: [{ id: 'regular', nameEn: 'Regular', nameAr: 'عادي', deltaMinor: 0 }],
    allergens: ['Gluten'], badgeEn: null, badgeAr: null, prepTimeMinutes: 10, calories: 410, isBestSeller: false, isNewArrival: false, displayOrder: 28,
  },
  {
    slug: 'buttermilk-chicken-tenders', categorySlug: 'sides',
    nameEn: 'Buttermilk Chicken Tenders (5 pcs)', nameAr: 'تندرز دجاج مقرمش (5 قطع)',
    descriptionEn: 'Juicy buttermilk-marinated chicken breast strips fried crunch-gold with honey mustard & house sauce.',
    descriptionAr: 'خمس قطع فيليه دجاج مقرمش تقدم مع صلصة العسل بالخردل وصلصة بايت كرافت.',
    priceMinor: 11500, salePriceMinor: null, imageUrl: IMG.burgerChicken, galleryUrls: [IMG.burgerChicken],
    sizes: [{ id: '5pcs', nameEn: '5 Pieces', nameAr: '5 قطع', deltaMinor: 0 }, { id: '8pcs', nameEn: '8 Pieces', nameAr: '8 قطع', deltaMinor: 5500 }],
    allergens: ['Gluten', 'Dairy', 'Mustard'], badgeEn: 'Crispy', badgeAr: 'مقرمش', prepTimeMinutes: 12, calories: 510, isBestSeller: true, isNewArrival: false, displayOrder: 29,
  },
  {
    slug: 'garlic-parmesan-knots', categorySlug: 'sides',
    nameEn: 'Wood-Fired Garlic Knots (6 pcs)', nameAr: 'عقد خبز الثوم بالبارميزان',
    descriptionEn: 'Hand-tied sourdough knots brushed with warm garlic herb butter, Parmigiano & marinara cup.',
    descriptionAr: 'عقد عجينة ساوردو دافئة مدهونة بزبدة الثوم والبارميزان مع صلصة المارينارا.',
    priceMinor: 6800, salePriceMinor: null, imageUrl: IMG.mozzSticks, galleryUrls: [IMG.mozzSticks],
    sizes: [{ id: '6pcs', nameEn: '6 Knots', nameAr: '6 قطع', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy'], badgeEn: 'Oven Fresh', badgeAr: 'طازج من الفرن', prepTimeMinutes: 11, calories: 420, isBestSeller: false, isNewArrival: true, displayOrder: 30,
  },
  {
    slug: 'craft-sauce-trio', categorySlug: 'extras',
    nameEn: 'Signature Dip Trio', nameAr: 'ثلاثي الصلصات الخاصة',
    descriptionEn: 'House Secret Sauce, Smoked Truffle Mayo & Warm Aged Cheddar Cheese Cup.',
    descriptionAr: 'صلصة كرافت الخاصة ومايونيز الكمأة المدخن وكوب شيدر دافئ.',
    priceMinor: 4500, salePriceMinor: null, imageUrl: IMG.mozzSticks, galleryUrls: [IMG.mozzSticks],
    sizes: [{ id: 'trio', nameEn: '3 Dip Cups', nameAr: '3 أكواب', deltaMinor: 0 }],
    allergens: ['Dairy', 'Egg', 'Mustard'], badgeEn: null, badgeAr: null, prepTimeMinutes: 3, calories: 290, isBestSeller: false, isNewArrival: false, displayOrder: 31,
  },
  {
    slug: 'warm-cheddar-fondue-cup', categorySlug: 'extras',
    nameEn: 'Warm Smoked Cheddar Dip Cup', nameAr: 'كوب شيدر مدخن دافئ',
    descriptionEn: 'Generous dipping cup of silky aged smoked cheddar for pouring over fries or burgers.',
    descriptionAr: 'كوب صوص شيدر معتق دافئ للغمس مع البرجر والبطاطس.',
    priceMinor: 3200, salePriceMinor: null, imageUrl: IMG.friesLoaded, galleryUrls: [IMG.friesLoaded],
    sizes: [{ id: 'cup', nameEn: '90ml Cup', nameAr: 'كوب 90 مل', deltaMinor: 0 }],
    allergens: ['Dairy'], badgeEn: null, badgeAr: null, prepTimeMinutes: 3, calories: 210, isBestSeller: false, isNewArrival: false, displayOrder: 32,
  },

  // 6 DESSERTS
  {
    slug: 'salted-caramel-brownie-shake', categorySlug: 'desserts',
    nameEn: 'Salted Caramel Brownie Shake', nameAr: 'ميلك شيك الكراميل والبراونيز',
    descriptionEn: 'Hand-spun dark chocolate & salted caramel gelato shake crowned with warm fudge brownie chunks.',
    descriptionAr: 'ميلك شيك الشوكولاتة الداكنة والكراميل المملح مزين بقطع البراونيز الطازجة.',
    priceMinor: 11500, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: 'Classic Glass', nameAr: 'كوب كلاسيك', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Sweet Hit', badgeAr: 'تحلية مميزة', prepTimeMinutes: 8, calories: 640, isBestSeller: true, isNewArrival: false, displayOrder: 33,
  },
  {
    slug: 'molten-dark-chocolate-lava', categorySlug: 'desserts',
    nameEn: 'Molten Dark Chocolate Lava Cake', nameAr: 'كيك لافا الشوكولاتة الداكنة',
    descriptionEn: 'Warm 70% dark Belgian chocolate cake with flowing ganache center, sea salt & whipped vanilla cream.',
    descriptionAr: 'كيك شوكولاتة بلجيكية داكنة ساخن بحشوة جاناش سائلة وكريمة الفانيليا.',
    priceMinor: 11000, salePriceMinor: null, imageUrl: IMG.dessertsPlatter, galleryUrls: [IMG.dessertsPlatter],
    sizes: [{ id: 'single', nameEn: 'Single Cake', nameAr: 'قطعة واحدة', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Best Seller', badgeAr: 'الأكثر مبيعاً', prepTimeMinutes: 12, calories: 560, isBestSeller: true, isNewArrival: true, displayOrder: 34,
  },
  {
    slug: 'espresso-mascarpone-tiramisu', categorySlug: 'desserts',
    nameEn: 'Classic Espresso Tiramisu', nameAr: 'تيراميسو الإسبريسو الإيطالي',
    descriptionEn: 'Savoiardi soaked in double espresso layered with whipped mascarpone & dark cocoa dusting.',
    descriptionAr: 'بسكويت سافوياردي بالإسبريسو مع كريمة الماسكاربوني والكاكاو الداكن.',
    priceMinor: 10500, salePriceMinor: null, imageUrl: IMG.dessertsPlatter, galleryUrls: [IMG.dessertsPlatter],
    sizes: [{ id: 'cup', nameEn: 'Artisan Cup', nameAr: 'كوب', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Italian Craft', badgeAr: 'إيطالي أصيل', prepTimeMinutes: 5, calories: 470, isBestSeller: false, isNewArrival: true, displayOrder: 35,
  },
  {
    slug: 'cinnamon-salted-caramel-churros', categorySlug: 'desserts',
    nameEn: 'Cinnamon Churros & Caramel Dip', nameAr: 'تشيروز بالقرفة مع الكراميل المملح',
    descriptionEn: 'Crisp fried pastry sticks dusted in cinnamon sugar with warm salted butterscotch dip.',
    descriptionAr: 'أصابع تشيروز مقرمشة بالسكر والقرفة تقدم مع صوص الكراميل الدافئ.',
    priceMinor: 8500, salePriceMinor: null, imageUrl: IMG.dessertsPlatter, galleryUrls: [IMG.dessertsPlatter],
    sizes: [{ id: '4pcs', nameEn: '4 Churros', nameAr: '4 قطع', deltaMinor: 0 }, { id: '8pcs', nameEn: '8 Churros Share', nameAr: '8 قطع', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: null, badgeAr: null, prepTimeMinutes: 9, calories: 490, isBestSeller: false, isNewArrival: true, displayOrder: 36,
  },
  {
    slug: 'skillet-chocolate-chip-cookie', categorySlug: 'desserts',
    nameEn: 'Warm Skillet Brownie Cookie', nameAr: 'كوكيز الطاسة الدافئة بالشوكولاتة',
    descriptionEn: 'Gooey browned-butter chocolate chunk cookie baked warm with flaky sea salt.',
    descriptionAr: 'كوكيز طازجة مخبوزة بقطع الشوكولاتة ورشة ملح البحر.',
    priceMinor: 9500, salePriceMinor: null, imageUrl: IMG.dessertsPlatter, galleryUrls: [IMG.dessertsPlatter],
    sizes: [{ id: 'skillet', nameEn: 'Mini Skillet', nameAr: 'حجم شخصي', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: null, badgeAr: null, prepTimeMinutes: 11, calories: 580, isBestSeller: false, isNewArrival: false, displayOrder: 37,
  },
  {
    slug: 'lotus-pistachio-creme-jar', categorySlug: 'desserts',
    nameEn: 'Pistachio & Speculoos Cheesecake', nameAr: 'تشيز كيك الفستق واللوتس',
    descriptionEn: 'Velvety baked cheesecake crowned with roasted pistachio praline & spiced speculoos.',
    descriptionAr: 'تشيز كيك كريمي مغطى بصوص الفستق المحمص وبسكويت اللوتس.',
    priceMinor: 12000, salePriceMinor: null, imageUrl: IMG.dessertsPlatter, galleryUrls: [IMG.dessertsPlatter],
    sizes: [{ id: 'slice', nameEn: 'Slice', nameAr: 'قطعة', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Tree Nuts'], badgeEn: 'New', badgeAr: 'جديد', prepTimeMinutes: 5, calories: 530, isBestSeller: false, isNewArrival: true, displayOrder: 38,
  },

  // 7 DRINKS
  {
    slug: 'sparkling-blood-orange', categorySlug: 'drinks',
    nameEn: 'Sparkling Blood Orange & Mint', nameAr: 'برتقال دموي فوار بالنعناع',
    descriptionEn: 'Pressed Sicilian-style blood orange cooler with crushed garden mint & sparkling mineral water.',
    descriptionAr: 'عصير برتقال دموي منعش مع أوراق النعناع والمياه الفوارة.',
    priceMinor: 5500, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: '350ml', nameAr: '350 مل', deltaMinor: 0 }, { id: 'large', nameEn: '500ml', nameAr: '500 مل', deltaMinor: 1500 }],
    allergens: [], badgeEn: 'Refreshing', badgeAr: 'منعش', prepTimeMinutes: 4, calories: 110, isBestSeller: true, isNewArrival: true, displayOrder: 39,
  },
  {
    slug: 'craft-cola-zero', categorySlug: 'drinks',
    nameEn: 'Craft Spiced Cola', nameAr: 'كولا كرافت بالتوابل الطبيعية',
    descriptionEn: 'Small-batch kola nut & vanilla bean craft soda served chilled over crystal ice.',
    descriptionAr: 'مشروب كولا طبيعي بنكهة الفانيليا والحمضيات مثلج.',
    priceMinor: 4200, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: 'Classic 330ml', nameAr: '330 مل', deltaMinor: 0 }, { id: 'zero', nameEn: 'Zero Sugar 330ml', nameAr: 'خالي سكر', deltaMinor: 0 }],
    allergens: [], badgeEn: null, badgeAr: null, prepTimeMinutes: 2, calories: 130, isBestSeller: false, isNewArrival: false, displayOrder: 40,
  },
  {
    slug: 'passionfruit-ginger-fizz', categorySlug: 'drinks',
    nameEn: 'Passionfruit Ginger Fizz', nameAr: 'باشن فروت بالزنجبيل الفوار',
    descriptionEn: 'Bright tart passionfruit puree lifted with house ginger beer & lime wheel.',
    descriptionAr: 'مزيج الباشن فروت المنعش مع الزنجبيل الفوار والليمون.',
    priceMinor: 6200, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: '400ml', nameAr: '400 مل', deltaMinor: 0 }],
    allergens: [], badgeEn: 'New', badgeAr: 'جديد', prepTimeMinutes: 4, calories: 135, isBestSeller: false, isNewArrival: true, displayOrder: 41,
  },
  {
    slug: 'iced-peach-hibiscus-tea', categorySlug: 'drinks',
    nameEn: 'Iced Peach Hibiscus Tea', nameAr: 'شاي مثلج بالخوخ والكركديه',
    descriptionEn: 'Cold-brewed hibiscus flower tea steeped with ripe orchard peach.',
    descriptionAr: 'شاي كركديه بارد منقوع بالخوخ الطازج.',
    priceMinor: 5200, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: '400ml', nameAr: '400 مل', deltaMinor: 0 }],
    allergens: [], badgeEn: null, badgeAr: null, prepTimeMinutes: 3, calories: 95, isBestSeller: false, isNewArrival: false, displayOrder: 42,
  },
  {
    slug: 'fresh-mint-lemonade', categorySlug: 'drinks',
    nameEn: 'Crushed Mint Lemonade', nameAr: 'ليمون بالنعناع الطازج',
    descriptionEn: 'Zesty freshly squeezed Egyptian lemons blended over crushed mint & cane syrup.',
    descriptionAr: 'عصير ليمون طازج مضروب مع أوراق النعناع الطازجة.',
    priceMinor: 4800, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: '400ml', nameAr: '400 مل', deltaMinor: 0 }],
    allergens: [], badgeEn: 'House Favorite', badgeAr: 'المفضل لدينا', prepTimeMinutes: 4, calories: 120, isBestSeller: true, isNewArrival: false, displayOrder: 43,
  },
  {
    slug: 'iced-vanilla-latte', categorySlug: 'drinks',
    nameEn: 'Iced Salted Vanilla Latte', nameAr: 'آيس فانيليا لاتيه',
    descriptionEn: 'Double artisan roast espresso poured over cold milk & Madagascar vanilla.',
    descriptionAr: 'إسبريسو مزدوج بارد مع الحليب وفانيليا مدغشقر.',
    priceMinor: 6800, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: 'regular', nameEn: '350ml', nameAr: '350 مل', deltaMinor: 0 }, { id: 'large', nameEn: '480ml', nameAr: '480 مل', deltaMinor: 1500 }],
    allergens: ['Dairy'], badgeEn: null, badgeAr: null, prepTimeMinutes: 5, calories: 165, isBestSeller: false, isNewArrival: false, displayOrder: 44,
  },
  {
    slug: 'sparkling-mineral-water', categorySlug: 'drinks',
    nameEn: 'Chilled Sparkling Mineral Water', nameAr: 'مياه معدنية فوارة',
    descriptionEn: 'Crisp glass-bottled sparkling spring water with fresh lime slice.',
    descriptionAr: 'مياه معدنية فوارة باردة مع شريحة ليمون.',
    priceMinor: 3500, salePriceMinor: null, imageUrl: IMG.shakeDrink, galleryUrls: [IMG.shakeDrink],
    sizes: [{ id: '500ml', nameEn: '500ml Glass', nameAr: '500 مل', deltaMinor: 0 }],
    allergens: [], badgeEn: null, badgeAr: null, prepTimeMinutes: 2, calories: 0, isBestSeller: false, isNewArrival: false, displayOrder: 45,
  },

  // 6 COMBOS
  {
    slug: 'creator-duo-feast-combo', categorySlug: 'combos',
    nameEn: 'The Creator Duo Feast Combo', nameAr: 'كومبو المبدعين المزدوج',
    descriptionEn: 'Classic Craft Smash Burger + Medium Wood-Fired Pepperoni Pizza + Loaded Cheddar Fries + 2 Craft Drinks.',
    descriptionAr: 'برجر كرافت سماش + بيتزا بيبروني وسط + بطاطس شيدر محملة + 2 مشروب.',
    priceMinor: 49500, salePriceMinor: 43900, imageUrl: IMG.heroFeast, galleryUrls: [IMG.heroFeast],
    sizes: [{ id: 'duo', nameEn: 'Serves 2–3', nameAr: 'يكفي 2-3 أفراد', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Sesame'], badgeEn: 'Save 12%', badgeAr: 'وفر 12%', prepTimeMinutes: 22, calories: 1980, isBestSeller: true, isNewArrival: true, displayOrder: 46,
  },
  {
    slug: 'smash-burger-solo-box', categorySlug: 'combos',
    nameEn: 'Smash Burger & Fries Meal', nameAr: 'وجبة سماش برجر والبطاطس',
    descriptionEn: 'Classic Craft Smash Burger + Sea Salt Hand-Cut Fries + Signature Dip + Craft Drink.',
    descriptionAr: 'برجر كرافت سماش + بطاطس يدوية + صلصة خاصة + مشروب منعش.',
    priceMinor: 25500, salePriceMinor: 22900, imageUrl: IMG.burgerClassic, galleryUrls: [IMG.burgerClassic],
    sizes: [{ id: 'single', nameEn: 'Single Patty Meal', nameAr: 'وجبة سنجل', deltaMinor: -2500 }, { id: 'double', nameEn: 'Double Smash Meal', nameAr: 'وجبة دوبل', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Sesame', 'Egg'], badgeEn: 'Best Value', badgeAr: 'أفضل قيمة', prepTimeMinutes: 16, calories: 1210, isBestSeller: true, isNewArrival: false, displayOrder: 47,
  },
  {
    slug: 'wagyu-truffle-luxury-box', categorySlug: 'combos',
    nameEn: 'Wagyu Truffle Luxury Box', nameAr: 'بوكس الواجيو والكمأة الفاخر',
    descriptionEn: 'Smoky Truffle Swiss Burger + Truffle Parmesan Fries + Sparkling Blood Orange Drink.',
    descriptionAr: 'برجر الكمأة السويسري + بطاطس الكمأة والبارميزان + برتقال دموي فوار.',
    priceMinor: 33500, salePriceMinor: 29900, imageUrl: IMG.burgerWagyu, galleryUrls: [IMG.burgerWagyu],
    sizes: [{ id: 'regular', nameEn: 'Chef Box', nameAr: 'بوكس الشيف', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Chef Box', badgeAr: 'بوكس الشيف', prepTimeMinutes: 18, calories: 1410, isBestSeller: false, isNewArrival: true, displayOrder: 48,
  },
  {
    slug: 'pizza-mozz-night-box', categorySlug: 'combos',
    nameEn: 'Wood-Oven Pizza & Mozz Box', nameAr: 'بوكس البيتزا وأصابع الموزاريلا',
    descriptionEn: 'Any Medium Signature Pizza + 6 Artisan Mozzarella Sticks + 2 Chilled Drinks.',
    descriptionAr: 'بيتزا وسط مميزة + 6 أصابع موزاريلا مقرمشة + 2 مشروب.',
    priceMinor: 36500, salePriceMinor: 32500, imageUrl: IMG.pizzaPepperoni, galleryUrls: [IMG.pizzaPepperoni],
    sizes: [{ id: 'medium', nameEn: 'Medium Pizza Box', nameAr: 'بوكس وسط', deltaMinor: 0 }, { id: 'large', nameEn: 'Large Pizza Box', nameAr: 'بوكس كبير', deltaMinor: 4500 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: 'Share Box', badgeAr: 'بوكس مشاركة', prepTimeMinutes: 20, calories: 1480, isBestSeller: false, isNewArrival: false, displayOrder: 49,
  },
  {
    slug: 'crispy-chicken-crunch-meal', categorySlug: 'combos',
    nameEn: 'Crispy Chicken Crunch Box', nameAr: 'بوكس الدجاج المقرمش',
    descriptionEn: 'Crispy Herb Chicken Burger + Garlic Knots + Loaded Cheddar Fries + Mint Lemonade.',
    descriptionAr: 'برجر الدجاج المقرمش + عقد الثوم + بطاطس الشيدر + ليمون بالنعناع.',
    priceMinor: 29500, salePriceMinor: 26500, imageUrl: IMG.burgerChicken, galleryUrls: [IMG.burgerChicken],
    sizes: [{ id: 'regular', nameEn: 'Regular Box', nameAr: 'بوكس عادي', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Egg'], badgeEn: null, badgeAr: null, prepTimeMinutes: 17, calories: 1490, isBestSeller: false, isNewArrival: true, displayOrder: 50,
  },
  {
    slug: 'bitecraft-squad-party-pack', categorySlug: 'combos',
    nameEn: 'BiteCraft Squad Party Pack', nameAr: 'باقة الحفلات الكبيرة (4-6 أفراد)',
    descriptionEn: '2 Classic Smash Burgers + 2 Crispy Chicken Burgers + 2 Large Pizzas + 2 Loaded Fries + 4 Drinks.',
    descriptionAr: '2 برجر سماش + 2 برجر دجاج مقرمش + 2 بيتزا كبيرة + 2 بطاطس محملة + 4 مشروبات.',
    priceMinor: 112000, salePriceMinor: 96000, imageUrl: IMG.heroFeast, galleryUrls: [IMG.heroFeast],
    sizes: [{ id: 'party', nameEn: 'Serves 4–6', nameAr: 'يكفي 4-6 أفراد', deltaMinor: 0 }],
    allergens: ['Gluten', 'Dairy', 'Sesame', 'Egg'], badgeEn: 'Party 15% Off', badgeAr: 'خصم 15% للحفلات', prepTimeMinutes: 28, calories: 4200, isBestSeller: true, isNewArrival: false, displayOrder: 51,
  },
];
