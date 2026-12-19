/*
 * Homepage content and shop configuration.
 *
 * Everything marked PLACEHOLDER must be replaced with the shop's real details before launch.
 * Product cards are linked to the live catalogue by SKU: a card shows a price and an
 * "Add to cart" button only when its SKU exists in /api/products. Prices are never written here:
 * every chips pack is 250 g for ₹125 in the catalogue.
 */

export const SHOP = {
  name: 'Malabar Hot Chips',
  tagline: 'Traditional Tamil Nadu snacks, freshly made in Pallavaram.',
  // PLACEHOLDER contact details
  phone: '+91 00000 00000',
  email: 'hello@example.com',
  address: 'Shop address, Pallavaram, Chennai, Tamil Nadu',
  hours: 'Opening hours to be confirmed',
  // PLACEHOLDER social profiles: set a URL to turn the icon into a link
  social: { instagram: null, facebook: null, youtube: null, whatsapp: null },
};

/** Shown only for the confirmed product. Other products take their price from the catalogue. */
export const PREP_ESTIMATE_MINUTES = 15;

export const CATEGORIES = [
  { id: 'all', label: 'All snacks' },
  { id: 'chips', label: 'Chips' },
  { id: 'mixture', label: 'Mixture' },
  { id: 'sweets', label: 'Sweets' },
  { id: 'combos', label: 'Combo boxes' },
];

/**
 * Featured cards. `sku` links a card to the catalogue; leave it null until the product is
 * added to the shop's catalogue with a confirmed price.
 */
export const FEATURED = [
  {
    key: 'banana', sku: 'FRESH-BANANA-250', category: 'chips', label: 'Freshly prepared',
    name: 'Banana Chips', weight: '250 g', image: '/img/home/banana-chips.webp',
    blurb: 'Raw Nendran bananas sliced thin and fried golden after you order.', fresh: true,
  },
  {
    key: 'potato', sku: 'RM-POTATO-250', category: 'chips', label: 'Chips',
    name: 'Potato Chips', weight: '250 g', image: '/img/home/potato-chips.webp',
    blurb: 'Thin, crisp potato slices with a light chilli dusting.',
  },
  {
    key: 'tapioca', sku: 'RM-TAPIOCA-250', category: 'chips', label: 'Chips',
    name: 'Tapioca Chips', weight: '250 g', image: '/img/home/tapioca-chips.webp',
    blurb: 'Crunchy kappa chips tossed in red masala.',
  },
  {
    key: 'pepper', sku: 'RM-PEPPER-250', category: 'chips', label: 'Banana flavour',
    name: 'Kerala Pepper Banana Chips', weight: '250 g', image: '/img/home/pepper-chips.webp',
    blurb: 'A warm, slow heat from cracked black pepper.',
  },
  {
    key: 'chilli', sku: 'RM-CHILLI-250', category: 'chips', label: 'Banana flavour',
    name: 'Chilli Masala Banana Chips', weight: '250 g', image: '/img/home/chilli-chips.webp',
    blurb: 'Red chilli masala and curry leaf for a bold crunch.',
  },
  {
    key: 'jaggery', sku: 'RM-SHARKARA-250', category: 'chips', label: 'Sweet',
    name: 'Sharkara Varatti', weight: '250 g', image: '/img/home/jaggery-chips.webp',
    blurb: 'Thick-cut banana pieces glazed in jaggery with a hint of ginger.',
  },
  {
    key: 'onion', sku: 'RM-ONION-250', category: 'chips', label: 'Chips',
    name: 'Onion Chips', weight: '250 g', image: '/img/home/onion-chips.webp',
    blurb: 'A crisp crunch with a savoury onion seasoning.',
  },
  {
    key: 'bittergourd', sku: 'RM-BITTERGOURD-250', category: 'chips', label: 'Chips',
    name: 'Bitter Gourd Chips', weight: '250 g', image: '/img/home/bittergourd-chips.webp',
    blurb: 'Thin pavakka rings, fried until crisp.',
  },
  {
    key: 'mixture', sku: null, category: 'mixture', label: 'Mixture',
    name: 'Mixture', image: '/img/home/mixture.webp',
    blurb: 'Sev, boondi, peanuts and curry leaves, seasoned the South Indian way.',
  },
  {
    key: 'sweets', sku: null, category: 'sweets', label: 'Sweets',
    name: 'Traditional Sweets', image: '/img/home/traditional-sweets.webp',
    blurb: 'Festive favourites like laddoo and mysore pak.',
  },
  {
    key: 'combo', sku: null, category: 'combos', label: 'Combo box',
    name: 'Snack Combo Boxes', image: '/img/home/snack-combo.webp',
    blurb: 'An assortment of our snacks, packed for gifting and sharing.',
  },
];

export const STEPS = [
  { title: 'Choose your favourite snacks', text: 'Browse chips, mixture, sweets and combo boxes, and add what you like to your cart.' },
  { title: 'Select ready-made or freshly prepared', text: 'Ready-made snacks ship from stock. Fresh items are made only after the shop confirms your order.' },
  { title: 'Get snacks delivered to your doorstep', text: 'Local delivery around Pallavaram, or courier to serviceable PIN codes across Tamil Nadu.' },
];

export const FRESH_STAGES = [
  { key: 'slice', label: 'Peel & slice', title: 'Bananas peeled and sliced', text: 'Raw bananas are peeled and sliced thin by hand, only for your order.', ms: 4600 },
  { key: 'pan', label: 'Into the pan', title: 'Slices slide into hot oil', text: 'The slices go straight into hot coconut oil.', ms: 2600 },
  { key: 'golden', label: 'Turning golden', title: 'Frying to a golden crunch', text: 'They’re fried until pale turns to golden.', ms: 6800 },
  { key: 'season', label: 'Seasoning', title: 'Drained and seasoned', text: 'Excess oil drains away before a light sprinkle of seasoning.', ms: 4600 },
  { key: 'pack', label: 'Packing', title: 'Packed while fresh', text: 'Your chips are packed and sealed while still fresh.', ms: 5200 },
];

export const FEATURES = [
  { icon: 'leaf', title: 'Authentic South Indian taste', text: 'Recipes and seasoning rooted in Tamil Nadu and Kerala snack traditions.' },
  { icon: 'flame', title: 'Freshly prepared snacks', text: 'Fresh items are fried after your order is confirmed, never sitting on a shelf.' },
  { icon: 'sparkle', title: 'Quality ingredients', text: 'Good produce, clean oil and simple spices.' },
  { icon: 'truck', title: 'Convenient home delivery', text: 'From our Pallavaram shop to your door.' },
  { icon: 'card', title: 'Secure payments', text: 'Pay online or cash on delivery. You’re never charged more than the amount you approve.' },
];

/**
 * PLACEHOLDER testimonials: samples only, shown with a "Sample review" label.
 * Replace with genuine customer reviews (with permission) before launch.
 */
export const TESTIMONIALS = [
  { name: 'Customer name', place: 'Chromepet', text: 'The banana chips arrived warm and crisp, just like the ones from a tea shop back home.' },
  { name: 'Customer name', place: 'Tambaram', text: 'Loved being able to choose freshly made chips. The shop kept us updated at every step.' },
  { name: 'Customer name', place: 'Coimbatore', text: 'The mixture tasted homemade and the courier packing kept everything crunchy.' },
  { name: 'Customer name', place: 'Madurai', text: 'Ordered a combo box for a family function and everyone asked where it was from.' },
];

export const POLICIES = [
  { key: 'shipping', title: 'Shipping & delivery policy' },
  { key: 'refunds', title: 'Cancellation & refund policy' },
  { key: 'privacy', title: 'Privacy policy' },
  { key: 'terms', title: 'Terms of service' },
];
