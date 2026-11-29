/**
 * Everything you would change to make this yours lives here: the
 * brand, the navigation, the ingredients, the dishes on the table and
 * the words in every section below it.
 *
 * SAMPLE CONTENT: the dish descriptions, prices, hours, address,
 * phone and WhatsApp number below are placeholders. Replace them with the
 * restaurant's real details (and confirm the allergens with the kitchen)
 * before the site goes to a customer.
 *
 * Images are cut-outs photographed from directly above:
 *   /public/dishes  one square round image per dish
 *   the ingredient cut-outs are hosted by the template, see INGREDIENTS
 */

export const BRAND = {
  name: "MEZA",
  tagline: "Open kitchen · Nairobi",
  /** the words stitched in a ring at the middle of the table */
  ring: "MEZA · JIKO WAZI · KARIBU NYUMBANI · MEZA · MEZA KWA WOTE · ",
  currency: "KSh ",
};

/** Each label links to the section with the same name in lower case (#menu, #kitchen, #drinks, #visit). */
export const NAV = ["Menu", "Kitchen", "Drinks", "Visit"];

/** Ingredient cut-outs hosted by the template. `w`/`h` are the image's pixel size. */
export const INGREDIENTS = {
  tomato: { file: "ing-02.webp", name: "Tomato", w: 437, h: 440 },
  lemon: { file: "ing-03.webp", name: "Lemon", w: 433, h: 440 },
  chilli: { file: "ing-04.webp", name: "Red chilli", w: 440, h: 362 },
  garlic: { file: "ing-05.webp", name: "Garlic", w: 404, h: 440 },
  pomegranate: { file: "ing-07.webp", name: "Pomegranate", w: 440, h: 439 },
  mint: { file: "ing-09.webp", name: "Mint", w: 379, h: 440 },
  orange: { file: "ing-11.webp", name: "Orange", w: 433, h: 440 },
} as const;

export type IngredientKey = keyof typeof INGREDIENTS;

export type Dish = {
  file: string;
  course: string;
  /** shown large, one array item per line */
  name: [string, string];
  line: string;
  price: number;
  /** tablecloth tint and floor colour while this dish is at the front */
  linen: string;
  floor: string;
  accent: string;
  /** the four cut-outs that scatter round the plate in the detail view */
  ingredients: [IngredientKey, IngredientKey, IngredientKey, IngredientKey];
  onThePlate: string[];
  allergens: string;
  pairing: string;
};

export const DISHES: Dish[] = [
  { file: "dish-01.webp", course: "To start", name: ["Samosas,", "two chutneys"], price: 450,
    line: "Crisp, golden pastry triangles with a green coriander chutney and a dark tamarind one.",
    linen: "#f2dccb", floor: "#2c160d", accent: "#e2622c",
    ingredients: ["chilli", "mint", "pomegranate", "lemon"],
    onThePlate: ["Samosas, fried to order", "Green coriander chutney", "Tamarind chutney", "Green chilli, pomegranate seeds"],
    allergens: "Gluten", pairing: "Fresh passion juice" },
  { file: "dish-02.webp", course: "To start", name: ["Potato bhajia,", "chilli chutney"], price: 400,
    line: "Thin potato slices dipped in a spiced batter and fried until crisp.",
    linen: "#f5e6b8", floor: "#2a1f07", accent: "#e9a31f",
    ingredients: ["chilli", "garlic", "tomato", "lemon"],
    onThePlate: ["Potato, thinly sliced", "Spiced gram-flour batter", "Fresh coriander", "Chilli and tomato chutney"],
    allergens: "Gram flour (chickpea)", pairing: "Fresh lime soda" },
  { file: "dish-03.webp", course: "From the fire", name: ["Nyama choma,", "ugali & kachumbari"], price: 1400,
    line: "Meat roasted over charcoal, with firm ugali, sukuma wiki and a fresh kachumbari.",
    linen: "#ecdcc6", floor: "#2b1410", accent: "#e8553a",
    ingredients: ["tomato", "chilli", "garlic", "lemon"],
    onThePlate: ["Charcoal-grilled meat", "Ugali", "Sukuma wiki", "Kachumbari: tomato, onion, coriander"],
    allergens: "Ask the kitchen", pairing: "Fresh lime soda" },
  { file: "dish-04.webp", course: "From the pan", name: ["Beef pilau,", "kachumbari"], price: 800,
    line: "Spiced rice cooked with slow-cooked beef, with a cold tomato and onion kachumbari.",
    linen: "#efdcc0", floor: "#2a1814", accent: "#e8883a",
    ingredients: ["tomato", "garlic", "chilli", "orange"],
    onThePlate: ["Rice cooked in beef stock", "Slow-cooked beef", "Pilau masala", "Kachumbari"],
    allergens: "Ask the kitchen", pairing: "Tamarind juice" },
  { file: "dish-05.webp", course: "From the highlands", name: ["Mukimo,", "beef stew"], price: 750,
    line: "Potato, peas and sweetcorn mashed together under a slow-cooked beef stew.",
    linen: "#e1ecdd", floor: "#0f211b", accent: "#5fb38a",
    ingredients: ["tomato", "garlic", "mint", "chilli"],
    onThePlate: ["Mukimo: potato, peas, maize", "Slow-cooked beef stew", "Sukuma wiki", "Tomato, onion, coriander"],
    allergens: "Ask the kitchen", pairing: "Tangawizi (ginger) soda" },
  { file: "dish-06.webp", course: "From the lake", name: ["Whole fried", "tilapia"], price: 1200,
    line: "Tilapia scored and fried whole until crisp, with a wedge of lemon, ugali and kachumbari.",
    linen: "#dfe9e6", floor: "#0f2a2b", accent: "#4fb3b0",
    ingredients: ["lemon", "tomato", "garlic", "chilli"],
    onThePlate: ["Whole tilapia", "Ugali", "Kachumbari", "Lemon, fresh coriander"],
    allergens: "Fish", pairing: "Chilled white wine" },
  { file: "dish-07.webp", course: "From the coast", name: ["Samaki wa nazi,", "steamed rice"], price: 1100,
    line: "Fish simmered in a turmeric and coconut sauce, with rice, sautéed greens and lemon.",
    linen: "#f6ecc8", floor: "#2a2406", accent: "#f0d23a",
    ingredients: ["lemon", "chilli", "garlic", "tomato"],
    onThePlate: ["Fish fillet", "Coconut and turmeric sauce", "Steamed rice", "Greens, lemon"],
    allergens: "Fish, coconut", pairing: "Fresh coconut water" },
  { file: "dish-08.webp", course: "To finish", name: ["Mandazi &", "spiced chai"], price: 350,
    line: "Warm, lightly sweet mandazi with a pot of milky spiced tea.",
    linen: "#f1dcc4", floor: "#2b1a14", accent: "#d9a066",
    ingredients: ["orange", "lemon", "mint", "pomegranate"],
    onThePlate: ["Mandazi, fried to order", "Milky spiced tea (chai)", "Sugar on the side"],
    allergens: "Gluten, milk, eggs", pairing: "Kenyan coffee" },
];

/** Ingredients lying on the cloth between the plates, purely for show. */
export const SCATTER: { ing: IngredientKey; angle: number; radius: number; size: number; turn: number }[] = [
  { ing: "tomato", angle: 22, radius: 410, size: 140, turn: 30 },
  { ing: "lemon", angle: 68, radius: 380, size: 120, turn: 0 },
  { ing: "chilli", angle: 112, radius: 420, size: 150, turn: 200 },
  { ing: "garlic", angle: 158, radius: 390, size: 110, turn: 80 },
  { ing: "mint", angle: 202, radius: 415, size: 130, turn: 140 },
  { ing: "orange", angle: 248, radius: 385, size: 130, turn: 310 },
  { ing: "pomegranate", angle: 292, radius: 410, size: 120, turn: 250 },
  { ing: "lemon", angle: 338, radius: 390, size: 110, turn: 0 },
];

/* ── the sections below the table ─────────────────────────────────── */

/** The kitchen: a statement, a paragraph, three numbers, four cut-outs at the edges. */
export const KITCHEN = {
  eyebrow: "The kitchen",
  /** words inside *stars* are set in italic and in the accent colour */
  title: "One fire, one kitchen, *open to everyone.* You watch your dinner being *made.*",
  text: "Meza means table, and that is how we cook: one room, one fire, and food made to be shared. There is no door between the pass and the tables, the menu is eight dishes long, and it changes with the season.",
  facts: [
    { n: "8", label: "Dishes, changed seasonally" },
    { n: "38", label: "Seats round the pass" },
    { n: "11–11", label: "Open daily" },
  ],
  cutouts: ["tomato", "chilli", "lemon", "garlic"] as IngredientKey[],
};

/** The strip of ingredients that runs across the page. */
export const MARKET = {
  title: "In this morning",
  items: [
    { ing: "tomato", from: "Kirinyaga" },
    { ing: "lemon", from: "The coast" },
    { ing: "chilli", from: "Kiambu" },
    { ing: "garlic", from: "Meru" },
    { ing: "mint", from: "The back garden" },
    { ing: "orange", from: "Embu" },
    { ing: "pomegranate", from: "Kitui" },
  ] as { ing: IngredientKey; from: string }[],
};

/** The full menu lists every dish above, grouped by course, then these. */
export const MENU = {
  eyebrow: "The menu",
  title: "Set your own table",
  note: "A 10% service charge is added for tables of six or more. Tell us about allergies before you order. Prices in Kenyan shillings.",
  /** your table: the round table beside the menu that fills as dishes are added */
  table: {
    title: "Your table",
    /** leave empty to draw a plain round cloth; or name a photo of a round table in /public */
    image: "",
    top: 0.85,
    ring: "YOUR TABLE · MEZA YAKO · YOUR TABLE · MEZA YAKO · ",
    empty: "Tap a dish to set it down here",
    none: "Nothing on the table yet.",
    clear: "Clear table",
    send: "Send to the kitchen",
    sentEye: "One more tap",
    sentTitle: "Press *send.*",
    sent: "WhatsApp has opened with your order ready. Press send there and we will reply with a collection time.",
  },
  /**
   * More to add, listed under the dishes: sides, drinks, anything.
   * `file` is a round cut-out in /public/dishes or /public/drinks, e.g. "drink-01.webp" (leave "" to draw a plain bowl).
   */
  more: [
    {
      course: "On the side",
      items: [
        { file: "", name: "Ugali", line: "Firm maize meal, made fresh.", price: 150 },
        { file: "", name: "Sukuma wiki", line: "Sautéed greens with onion and tomato.", price: 200 },
        { file: "", name: "Chapati", line: "Soft, layered, cooked on the flat pan.", price: 120 },
        { file: "", name: "Kachumbari", line: "Tomato, onion and coriander, with lime.", price: 200 },
      ],
    },
    {
      course: "To drink",
      items: [
        { file: "drink-01.webp", name: "Fresh passion juice", line: "Pressed to order, no added sugar.", price: 350 },
        { file: "drink-03.webp", name: "Tamarind juice", line: "Sweet and sharp, served cold.", price: 300 },
        { file: "drink-04.webp", name: "Tangawizi soda", line: "Ginger, lime and soda.", price: 250 },
        { file: "drink-07.webp", name: "Kenyan coffee", line: "A medium roast, from a Kenyan farm.", price: 300 },
        { file: "drink-08.webp", name: "Chai", line: "Milky spiced tea.", price: 250 },
      ],
    },
  ],
};

/** `with` is the position of a dish in DISHES, counting from 0. */
export const DRINKS = {
  eyebrow: "The bar",
  title: "Kenyan, *mostly.*",
  text: "Fresh juices pressed to order, Kenyan coffee, cold beer and a short list of cocktails, each picked to go with a dish on the menu.",
  colDrink: "Drink",
  colWith: "Goes with",
  colGlass: "Glass",
  colJug: "Jug / pot",
  note: "Prices in Kenyan shillings.",
  list: [
    { name: "Fresh passion juice", from: "Pressed to order", kind: "Juice", glass: 350, jug: 1200, with: 0, file: "drink-01.webp" },
    { name: "Fresh lime soda", from: "Sweet or salted", kind: "Soft", glass: 300, jug: 1000, with: 1, file: "drink-02.webp" },
    { name: "Tamarind juice", from: "House recipe", kind: "Juice", glass: 300, jug: 1000, with: 3, file: "drink-03.webp" },
    { name: "Tangawizi soda", from: "Ginger, lime, soda", kind: "Soft", glass: 250, jug: 900, with: 4, file: "drink-04.webp" },
    { name: "Dawa", from: "Vodka, honey, lime", kind: "Cocktail", glass: 700, jug: 2600, with: 5, file: "drink-05.webp" },
    { name: "Fresh coconut water", from: "The coast", kind: "Juice", glass: 300, jug: 0, with: 6, file: "drink-06.webp" },
    { name: "Kenyan coffee", from: "Medium roast", kind: "Coffee", glass: 300, jug: 900, with: 7, file: "drink-07.webp" },
    { name: "Chai", from: "Milky spiced tea", kind: "Tea", glass: 250, jug: 0, with: 7, file: "drink-08.webp" },
  ],
};

export const VISIT = {
  eyebrow: "Visit",
  title: "A table for",
  text: "We hold a table for fifteen minutes. Parties of nine or more, please telephone.",
  maxGuests: 8,
  times: ["12:30", "13:30", "18:30", "19:00", "19:30", "20:00", "20:30"],
  hours: [
    { days: "Monday to Thursday", open: "11:00 – 22:00" },
    { days: "Friday and Saturday", open: "11:00 – 23:30" },
    { days: "Sunday", open: "12:00 – 21:00" },
  ],
  address: ["Your street address", "Nairobi, Kenya"],
  mapsQuery: "Nairobi, Kenya",
  phone: "+254 700 000000",
  /** international format, digits only, no "+": bookings and orders are sent to this WhatsApp number */
  whatsapp: "254700000000",
  email: "hello@meza.example",
  /** the plate that turns slowly at the edge of this section: a position in DISHES */
  plate: 4,
};

export const FOOTER = {
  links: [
    { label: "Menu", href: "#menu" },
    { label: "Kitchen", href: "#kitchen" },
    { label: "Drinks", href: "#drinks" },
    { label: "Book a table", href: "#visit" },
  ],
  small: "© MEZA. A sample restaurant site by KINGCORTEX AI Systems.",
};
