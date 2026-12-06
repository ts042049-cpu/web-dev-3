require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Newsletter = require('../models/Newsletter');

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing ShopSphere collections...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
    Newsletter.deleteMany({}),
  ]);

  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
  const customerPasswordHash = await bcrypt.hash('Customer@123', salt);

  // 1. Seed 1 Admin + 5 Customer Accounts (deterministic IDs for primary demo accounts)
  const users = await User.insertMany([
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000001'),
      name: 'Elena Vance',
      email: 'admin@shopsphere.com',
      passwordHash: adminPasswordHash,
      role: 'admin',
      accountSource: 'admin',
      phone: '+1 (415) 890-2100',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000001'),
          label: 'Studio HQ',
          fullName: 'Elena Vance',
          phone: '+1 (415) 890-2100',
          street: '450 Howard Street, Suite 300',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'United States',
          isDefault: true,
        },
      ],
    },
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000002'),
      name: 'Marcus Sterling',
      email: 'customer@shopsphere.com',
      passwordHash: customerPasswordHash,
      role: 'customer',
      accountSource: 'seed',
      phone: '+1 (212) 555-0148',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000002'),
          label: 'Home',
          fullName: 'Marcus Sterling',
          phone: '+1 (212) 555-0148',
          street: '284 Mercer Street, Apt 6B',
          city: 'New York',
          state: 'NY',
          postalCode: '10003',
          country: 'United States',
          isDefault: true,
        },
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000003'),
          label: 'Office',
          fullName: 'Marcus Sterling',
          phone: '+1 (212) 555-0192',
          street: '100 Crosby Street, Floor 4',
          city: 'New York',
          state: 'NY',
          postalCode: '10012',
          country: 'United States',
          isDefault: false,
        },
      ],
    },
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000003'),
      name: 'Aria Chen',
      email: 'aria.chen@example.com',
      passwordHash: customerPasswordHash,
      role: 'customer',
      accountSource: 'seed',
      phone: '+1 (310) 555-0183',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000004'),
          label: 'Home',
          fullName: 'Aria Chen',
          phone: '+1 (310) 555-0183',
          street: '1420 Abbot Kinney Blvd',
          city: 'Venice',
          state: 'CA',
          postalCode: '90291',
          country: 'United States',
          isDefault: true,
        },
      ],
    },
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000004'),
      name: 'Liam Patel',
      email: 'liam.patel@example.com',
      passwordHash: customerPasswordHash,
      role: 'customer',
      accountSource: 'seed',
      phone: '+1 (512) 555-0161',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000005'),
          label: 'Home',
          fullName: 'Liam Patel',
          phone: '+1 (512) 555-0161',
          street: '710 South Congress Ave',
          city: 'Austin',
          state: 'TX',
          postalCode: '78704',
          country: 'United States',
          isDefault: true,
        },
      ],
    },
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000005'),
      name: 'Sofia Rossi',
      email: 'sofia.rossi@example.com',
      passwordHash: customerPasswordHash,
      role: 'customer',
      accountSource: 'seed',
      phone: '+1 (312) 555-0124',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000006'),
          label: 'Loft',
          fullName: 'Sofia Rossi',
          phone: '+1 (312) 555-0124',
          street: '912 W Fulton Market, Unit 8A',
          city: 'Chicago',
          state: 'IL',
          postalCode: '60607',
          country: 'United States',
          isDefault: true,
        },
      ],
    },
    {
      _id: new mongoose.Types.ObjectId('650000000000000000000006'),
      name: 'Noah Kim',
      email: 'noah.kim@example.com',
      passwordHash: customerPasswordHash,
      role: 'customer',
      accountSource: 'seed',
      phone: '+1 (206) 555-0177',
      isActive: true,
      addresses: [
        {
          _id: new mongoose.Types.ObjectId('650100000000000000000007'),
          label: 'Apartment',
          fullName: 'Noah Kim',
          phone: '+1 (206) 555-0177',
          street: '2150 Western Ave, Apt 402',
          city: 'Seattle',
          state: 'WA',
          postalCode: '98121',
          country: 'United States',
          isDefault: true,
        },
      ],
    },
  ]);

  const customers = users.filter((u) => u.role === 'customer');

  // 2. Seed 8 Product Categories
  const categoryDefinitions = [
    {
      name: 'Audio & Sound',
      slug: 'audio-sound',
      description: 'Wireless ANC headphones, spatial earbuds, and smart home speakers.',
      image: '/uploads/products/prod-amz-airpods-max.jpg',
    },
    {
      name: 'Wearables & Watches',
      slug: 'wearables-watches',
      description: 'Smartwatches, Swiss automatic chronographs, and luxury timepieces.',
      image: '/uploads/products/prod-amz-applewatch.jpg',
    },
    {
      name: 'Apparel & Outerwear',
      slug: 'apparel-outerwear',
      description: 'Everyday cotton knits, wool coats, and structured field jackets.',
      image: '/uploads/products/prod-apparel-trench.jpg',
    },
    {
      name: 'Footwear',
      slug: 'footwear',
      description: 'Iconic basketball sneakers, performance runners, and everyday leather shoes.',
      image: '/uploads/products/prod-amz-jordan1.jpg',
    },
    {
      name: 'Bags & Carry',
      slug: 'bags-carry',
      description: 'Laptop daypacks, designer leather handbags, and travel carry essentials.',
      image: '/uploads/products/prod-bag-backpack.jpg',
    },
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Kitchen blenders, ergonomic seating, hardwood furniture, and planters.',
      image: '/uploads/products/prod-home-chair.jpg',
    },
    {
      name: 'Electronics & Tech',
      slug: 'workspace-tech',
      description: 'Laptops, smartphones, tablets, curved monitors, and high-speed storage.',
      image: '/uploads/products/prod-tech-laptop.jpg',
    },
    {
      name: 'Skincare & Fragrances',
      slug: 'skincare-grooming',
      description: 'Luxury perfumes, daily body washes, and dermatologist-tested lotions.',
      image: '/uploads/products/prod-care-parfum.jpg',
    },
  ];

  const categories = await Category.insertMany(
    categoryDefinitions.map((cat, idx) => ({
      ...cat,
      _id: new mongoose.Types.ObjectId(
        `6510000000000000000000${(idx + 1).toString(16).padStart(2, '0')}`
      ),
    }))
  );
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  // 3. Seed 36 Real-Brand Amazon & Flipkart Catalog Products (each image matches its exact product)
  const rawProducts = [
    // Audio & Sound (5)
    {
      name: 'Apple AirPods Max Wireless Over-Ear Headphones (Silver)',
      slug: 'apple-airpods-max-silver',
      description:
        'Apple-designed dynamic driver delivering high-fidelity audio, Active Noise Cancellation, Transparency mode, personalized Spatial Audio with dynamic head tracking, and anodized aluminum cups.',
      price: 54900,
      originalPrice: 59900,
      images: [
        '/uploads/products/prod-amz-airpods-max.jpg',
        '/uploads/products/prod-amz-airpods-max-alt.jpg',
      ],
      category: catMap['audio-sound'],
      brand: 'Apple',
      stock: 28,
      variants: {
        sizes: ['One Size'],
        colors: [
          { name: 'Silver', hex: '#D1D5DB' },
          { name: 'Space Grey', hex: '#374151' },
        ],
      },
      soldCount: 245,
      isFeatured: true,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Apple AirPods (3rd Generation) with MagSafe Charging Case',
      slug: 'apple-airpods-3rd-generation',
      description:
        'Personalized Spatial Audio with dynamic head tracking, Adaptive EQ, force sensor controls, IPX4 sweat and water resistance, and up to 30 hours of total listening time.',
      price: 17900,
      originalPrice: 19900,
      images: [
        '/uploads/products/prod-amz-airpods.jpg',
        '/uploads/products/prod-amz-airpods-alt.jpg',
      ],
      category: catMap['audio-sound'],
      brand: 'Apple',
      stock: 64,
      variants: {
        sizes: ['One Size'],
        colors: [{ name: 'White', hex: '#F9FAFB' }],
      },
      soldCount: 312,
      isFeatured: false,
      isTrending: true,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Apple HomePod Mini Smart Speaker (Space Grey)',
      slug: 'apple-homepod-mini-space-grey',
      description:
        '360-degree computational audio speaker with Siri voice intelligence, seamless iPhone handoff, multi-room intercom, and Thread smart home hub support.',
      price: 9490,
      originalPrice: 10900,
      images: [
        '/uploads/products/prod-amz-homepod.jpg',
        '/uploads/products/prod-amz-homepod-alt.jpg',
      ],
      category: catMap['audio-sound'],
      brand: 'Apple',
      stock: 42,
      variants: {
        sizes: ['Compact'],
        colors: [{ name: 'Space Grey', hex: '#1F2937' }],
      },
      soldCount: 168,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Amazon Echo Plus (2nd Gen) Smart Speaker with Zigbee Hub',
      slug: 'amazon-echo-plus-smart-speaker',
      description:
        'Premium Dolby-powered 360-degree speaker featuring a built-in Zigbee smart home hub, Alexa far-field voice recognition, and fabric acoustic finish.',
      price: 9999,
      originalPrice: 14999,
      images: [
        '/uploads/products/prod-amz-echo.jpg',
        '/uploads/products/prod-amz-echo-alt.jpg',
      ],
      category: catMap['audio-sound'],
      brand: 'Amazon',
      stock: 33,
      variants: {
        sizes: ['Standard'],
        colors: [{ name: 'Heather Grey', hex: '#9CA3AF' }],
      },
      soldCount: 184,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Beats Flex Wireless Magnetic Earphones (Yuzu Yellow)',
      slug: 'beats-flex-wireless-earphones',
      description:
        'All-day wireless neckband earphones powered by the Apple W1 chip, featuring magnetic auto-play/pause earbuds, 12-hour battery life, and USB-C Fast Fuel charging.',
      price: 4990,
      originalPrice: 5990,
      images: [
        '/uploads/products/prod-amz-beats.jpg',
        '/uploads/products/prod-amz-beats-alt.jpg',
      ],
      category: catMap['audio-sound'],
      brand: 'Beats',
      stock: 51,
      variants: {
        sizes: ['One Size'],
        colors: [
          { name: 'Yuzu Yellow', hex: '#D9E838' },
          { name: 'Beats Black', hex: '#111111' },
        ],
      },
      soldCount: 204,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },

    // Wearables & Watches (4)
    {
      name: 'Apple Watch Series 4 GPS + Cellular (44mm Gold Aluminum)',
      slug: 'apple-watch-series-4-gold',
      description:
        'Edge-to-edge Retina OLED display, electrical heart sensor, fall detection, swim-proof 50m casing, and pink sand sport loop for all-day fitness and notifications.',
      price: 32900,
      originalPrice: 40900,
      images: [
        '/uploads/products/prod-amz-applewatch.jpg',
        '/uploads/products/prod-amz-applewatch-alt.jpg',
      ],
      category: catMap['wearables-watches'],
      brand: 'Apple',
      stock: 21,
      variants: {
        sizes: ['40mm', '44mm'],
        colors: [{ name: 'Gold Aluminum', hex: '#D4AF7A' }],
      },
      soldCount: 229,
      isFeatured: true,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Longines Master Collection Chronograph Moonphase Watch',
      slug: 'longines-master-collection-watch',
      description:
        'Swiss-made self-winding mechanical movement inside a 42mm stainless steel case with black barleycorn dial, moonphase indicator, and sapphire exhibition caseback.',
      price: 215000,
      originalPrice: 245000,
      images: [
        '/uploads/products/prod-watch-master.jpg',
        '/uploads/products/prod-watch-master-alt.jpg',
      ],
      category: catMap['wearables-watches'],
      brand: 'Longines',
      stock: 7,
      variants: {
        sizes: ['42mm'],
        colors: [{ name: 'Stainless Steel', hex: '#9CA3AF' }],
      },
      soldCount: 64,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Rolex Submariner Date Oystersteel & Yellow Gold',
      slug: 'rolex-submariner-date-watch',
      description:
        'Iconic 41mm Cerachrom ceramic bezel dive watch waterproof to 300 meters, powered by perpetual self-winding caliber 3235 with Cyclops date lens.',
      price: 895000,
      originalPrice: 945000,
      images: [
        '/uploads/products/prod-amz-rolex-sub.jpg',
        '/uploads/products/prod-amz-rolex-sub-alt.jpg',
      ],
      category: catMap['wearables-watches'],
      brand: 'Rolex',
      stock: 5,
      variants: {
        sizes: ['41mm'],
        colors: [{ name: 'Two-Tone Steel & Gold', hex: '#CA8A04' }],
      },
      soldCount: 48,
      isFeatured: true,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Rolex Cellini Date Black Guilloche Rose Gold Watch',
      slug: 'rolex-cellini-date-black-dial',
      description:
        '18k Everose gold 39mm dress timepiece featuring fluted double bezel, black radial guilloche dial, date sub-dial at 3 o’clock, and alligator leather strap.',
      price: 745000,
      originalPrice: 795000,
      images: [
        '/uploads/products/prod-amz-rolex-cellini.jpg',
        '/uploads/products/prod-amz-rolex-cellini-alt.jpg',
      ],
      category: catMap['wearables-watches'],
      brand: 'Rolex',
      stock: 6,
      variants: {
        sizes: ['39mm'],
        colors: [{ name: 'Everose Gold / Black', hex: '#B45309' }],
      },
      soldCount: 39,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },

    // Apparel & Outerwear (4)
    {
      name: 'Levi’s Men’s Washed Cotton Canvas Field Jacket',
      slug: 'levis-mens-cotton-canvas-jacket',
      description:
        'Two-pocket washed cotton utility field jacket with snap storm placket, stand collar, warm flannel lining, and breathable everyday fit.',
      price: 4999,
      originalPrice: 6499,
      images: [
        '/uploads/products/prod-apparel-overshirt.jpg',
        '/uploads/products/prod-apparel-overshirt-alt.jpg',
      ],
      category: catMap['apparel-outerwear'],
      brand: "Levi's",
      stock: 29,
      variants: {
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [{ name: 'Khaki Tan', hex: '#B89F80' }],
      },
      soldCount: 158,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Marks & Spencer Tailored Wool-Blend Trench Coat',
      slug: 'ms-tailored-wool-blend-trench-coat',
      description:
        'Structured stone-beige longline coat crafted from soft brushed wool-blend twill with concealed placket and clean tailored drape.',
      price: 8999,
      originalPrice: 11999,
      images: [
        '/uploads/products/prod-apparel-trench.jpg',
        '/uploads/products/prod-apparel-trench-alt.jpg',
      ],
      category: catMap['apparel-outerwear'],
      brand: 'Marks & Spencer',
      stock: 16,
      variants: {
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [{ name: 'Stone Beige', hex: '#C8BFB0' }],
      },
      soldCount: 92,
      isFeatured: true,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Uniqlo Extra Fine Merino Crewneck Sweater',
      slug: 'uniqlo-merino-crewneck-sweater',
      description:
        '100% 19.5-micron ultra-fine Australian merino wool sweater with ribbed cuffs and machine-washable anti-pilling finish.',
      price: 2990,
      originalPrice: 3990,
      images: [
        '/uploads/products/prod-apparel-sweater.jpg',
        '/uploads/products/prod-apparel-sweater-alt.jpg',
      ],
      category: catMap['apparel-outerwear'],
      brand: 'Uniqlo',
      stock: 54,
      variants: {
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [{ name: 'Heather Charcoal', hex: '#4B5563' }],
      },
      soldCount: 215,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'U.S. Polo Assn. Slim-Fit Long Sleeve Crew Tee',
      slug: 'us-polo-slim-fit-long-sleeve-tee',
      description:
        'Combed organic cotton jersey pullover with clean crew neckline, articulated shoulder fit, and soft garment-washed slate finish.',
      price: 1699,
      originalPrice: 2299,
      images: [
        '/uploads/products/prod-apparel-henley.jpg',
        '/uploads/products/prod-apparel-henley-alt.jpg',
      ],
      category: catMap['apparel-outerwear'],
      brand: 'U.S. Polo Assn.',
      stock: 75,
      variants: {
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [{ name: 'Slate Blue', hex: '#475569' }],
      },
      soldCount: 264,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },

    // Footwear (4)
    {
      name: 'Nike Air Jordan 1 Retro High OG (Chicago Red & Black)',
      slug: 'nike-air-jordan-1-retro-high',
      description:
        'Iconic full-grain leather high-top silhouette with encapsulated Air-Sole heel cushioning, padded collar, and rubber cupsole traction.',
      price: 16995,
      originalPrice: 18995,
      images: [
        '/uploads/products/prod-amz-jordan1.jpg',
        '/uploads/products/prod-amz-jordan1-alt.jpg',
      ],
      category: catMap['footwear'],
      brand: 'Nike',
      stock: 24,
      variants: {
        sizes: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12'],
        colors: [{ name: 'Varsity Red / Black', hex: '#B91C1C' }],
      },
      soldCount: 289,
      isFeatured: true,
      isTrending: true,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Puma Future Rider Play On Casual Sneakers',
      slug: 'puma-future-rider-play-on-sneakers',
      description:
        'Ultra-lightweight nylon and suede overlays mounted on Puma Federbein shock-absorbing corrugated outsoles for retro street comfort.',
      price: 5499,
      originalPrice: 6999,
      images: [
        '/uploads/products/prod-footwear-runner.jpg',
        '/uploads/products/prod-footwear-runner-alt.jpg',
      ],
      category: catMap['footwear'],
      brand: 'Puma',
      stock: 46,
      variants: {
        sizes: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11'],
        colors: [{ name: 'Cobalt / Yellow', hex: '#2563EB' }],
      },
      soldCount: 194,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Adidas Grand Court Minimalist White Leather Sneakers',
      slug: 'adidas-grand-court-white-sneakers',
      description:
        'Clean court-inspired low-top sneakers with smooth white leather upper, Cloudfoam Comfort sockliner, and cushioned natural rubber cup sole.',
      price: 6499,
      originalPrice: 7999,
      images: [
        '/uploads/products/prod-footwear-sneaker.jpg',
        '/uploads/products/prod-footwear-sneaker-alt.jpg',
      ],
      category: catMap['footwear'],
      brand: 'Adidas',
      stock: 52,
      variants: {
        sizes: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11'],
        colors: [{ name: 'Cloud White', hex: '#F3F4F6' }],
      },
      soldCount: 231,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Nike Court Vision Low Sneakers (White / University Red)',
      slug: 'nike-court-vision-low-white-red',
      description:
        '80s basketball-inspired low-top leather sneaker featuring perforated toe box ventilation, padded low collar, and contrast crimson outsole.',
      price: 4995,
      originalPrice: 5995,
      images: [
        '/uploads/products/prod-footwear-court.jpg',
        '/uploads/products/prod-footwear-court-alt.jpg',
      ],
      category: catMap['footwear'],
      brand: 'Nike',
      stock: 38,
      variants: {
        sizes: ['US 8', 'US 9', 'US 10', 'US 11', 'US 12'],
        colors: [{ name: 'White / Red', hex: '#DC2626' }],
      },
      soldCount: 162,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },

    // Bags & Carry (4)
    {
      name: 'Fjallraven Foldsack No. 1 15" Laptop Backpack',
      slug: 'fjallraven-foldsack-no1-backpack',
      description:
        'Water-resistant G-1000 HeavyDuty Eco fabric commuter pack with fold-over leather buckle closure, padded 15-inch laptop sleeve, and zippered front pocket.',
      price: 7499,
      originalPrice: 8999,
      images: [
        '/uploads/products/prod-bag-backpack.jpg',
        '/uploads/products/prod-bag-backpack-alt.jpg',
      ],
      category: catMap['bags-carry'],
      brand: 'Fjallraven',
      stock: 31,
      variants: {
        sizes: ['16L'],
        colors: [{ name: 'Deep Navy', hex: '#1E3A5F' }],
      },
      soldCount: 196,
      isFeatured: true,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Prada Galleria Saffiano Leather Tote Handbag',
      slug: 'prada-galleria-saffiano-leather-tote',
      description:
        'Structured crosshatched Saffiano calf leather bag with double top handles, signature enamel triangle plaque, and dual zippered side pockets.',
      price: 155000,
      originalPrice: 175000,
      images: [
        '/uploads/products/prod-bag-sky.jpg',
        '/uploads/products/prod-bag-sky.jpg',
      ],
      category: catMap['bags-carry'],
      brand: 'Prada',
      stock: 8,
      variants: {
        sizes: ['Medium'],
        colors: [{ name: 'Glacier Blue', hex: '#7DD3FC' }],
      },
      soldCount: 44,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Heshe Genuine Vegetable-Tanned Leather Shoulder Bag',
      slug: 'heshe-genuine-leather-shoulder-bag',
      description:
        'Full-grain vintage cowhide handbag with antique brass hardware, top zip closure, exterior back pocket, and detachable crossbody strap.',
      price: 6999,
      originalPrice: 8499,
      images: [
        '/uploads/products/prod-bag-tote.jpg',
        '/uploads/products/prod-bag-tote-alt.jpg',
      ],
      category: catMap['bags-carry'],
      brand: 'Heshe',
      stock: 23,
      variants: {
        sizes: ['Standard'],
        colors: [{ name: 'Cognac Brown', hex: '#8B5A2B' }],
      },
      soldCount: 147,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Coach Minimalist Structured Top-Handle Satchel (Black)',
      slug: 'coach-structured-top-handle-satchel',
      description:
        'Refined pebble-grain leather satchel featuring dual carry handles, metallic clasp hardware, protective bottom feet, and spacious organized interior.',
      price: 24500,
      originalPrice: 29500,
      images: [
        '/uploads/products/prod-bag-satchel.jpg',
        '/uploads/products/prod-bag-satchel-alt.jpg',
      ],
      category: catMap['bags-carry'],
      brand: 'Coach',
      stock: 19,
      variants: {
        sizes: ['Medium'],
        colors: [{ name: 'Noir Black', hex: '#111111' }],
      },
      soldCount: 132,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },

    // Home & Living (4)
    {
      name: 'NutriBlend 900W Glass Jar Countertop Blender',
      slug: 'nutriblend-900w-countertop-blender',
      description:
        'High-torque stainless steel motor base paired with a 1.5L thermal-shock resistant borosilicate glass pitcher and 6-fin ice-crushing blades.',
      price: 4499,
      originalPrice: 5999,
      images: [
        '/uploads/products/prod-amz-blender.jpg',
        '/uploads/products/prod-amz-blender-alt.jpg',
      ],
      category: catMap['home-living'],
      brand: 'NutriBlend',
      stock: 34,
      variants: {
        sizes: ['1.5L'],
        colors: [{ name: 'Brushed Steel', hex: '#6B7280' }],
      },
      soldCount: 173,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Knoll Saarinen Executive Swivel Conference Chair',
      slug: 'knoll-saarinen-executive-chair',
      description:
        'Mid-century sculpted contour shell upholstered in commercial wool fabric with contoured armrests and smooth five-star cast aluminum caster base.',
      price: 38900,
      originalPrice: 44900,
      images: [
        '/uploads/products/prod-home-chair.jpg',
        '/uploads/products/prod-home-chair-alt.jpg',
      ],
      category: catMap['home-living'],
      brand: 'Knoll',
      stock: 9,
      variants: {
        sizes: ['Standard'],
        colors: [{ name: 'Crimson Red', hex: '#DC2626' }],
      },
      soldCount: 88,
      isFeatured: true,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'IKEA African Cherry Curved Wood Bedside Table',
      slug: 'african-cherry-wood-bedside-table',
      description:
        'Solid hardwood nightstand featuring soft-close utility drawer, open lower storage bay, and rounded contemporary profile.',
      price: 14990,
      originalPrice: 18490,
      images: [
        '/uploads/products/prod-home-table.jpg',
        '/uploads/products/prod-home-table-alt.jpg',
      ],
      category: catMap['home-living'],
      brand: 'HomeCraft',
      stock: 14,
      variants: {
        sizes: ['55 x 42 cm'],
        colors: [{ name: 'African Cherry', hex: '#5C2C1D' }],
      },
      soldCount: 72,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Ceramic Indoor Matte Charcoal Plant Pot',
      slug: 'ceramic-matte-charcoal-plant-pot',
      description:
        'Minimalist matte stoneware tabletop planter designed for indoor succulents, herbs, and foliage with hidden drainage saucer.',
      price: 1299,
      originalPrice: 1799,
      images: [
        '/uploads/products/prod-home-planter.jpg',
        '/uploads/products/prod-home-planter-alt.jpg',
      ],
      category: catMap['home-living'],
      brand: 'HomeCraft',
      stock: 58,
      variants: {
        sizes: ['18 cm'],
        colors: [{ name: 'Matte Charcoal', hex: '#27272A' }],
      },
      soldCount: 195,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },

    // Electronics & Tech (9 - Flagship Amazon/Flipkart Tech Section)
    {
      name: 'Apple MacBook Pro 14-Inch (Space Grey, 16GB/512GB)',
      slug: 'apple-macbook-pro-14-space-grey',
      description:
        'Liquid Retina XDR display with ProMotion 120Hz, Apple silicon pro chip, 1080p FaceTime HD camera, MagSafe 3 fast charging, and up to 18 hours battery life.',
      price: 154900,
      originalPrice: 169900,
      images: [
        '/uploads/products/prod-tech-laptop.jpg',
        '/uploads/products/prod-tech-laptop-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Apple',
      stock: 18,
      variants: {
        sizes: ['16GB / 512GB', '32GB / 1TB'],
        colors: [{ name: 'Space Grey', hex: '#4B5563' }],
      },
      soldCount: 274,
      isFeatured: true,
      isTrending: true,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Apple iPhone 13 Pro (Sierra Blue, 256GB)',
      slug: 'apple-iphone-13-pro-sierra-blue',
      description:
        '6.1-inch Super Retina XDR ProMotion display, Pro 12MP triple camera system with macro and Night mode, A15 Bionic chip, and Ceramic Shield surgical-grade steel design.',
      price: 84900,
      originalPrice: 99900,
      images: [
        '/uploads/products/prod-amz-iphone13.jpg',
        '/uploads/products/prod-amz-iphone13-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Apple',
      stock: 27,
      variants: {
        sizes: ['128GB', '256GB', '512GB'],
        colors: [{ name: 'Sierra Blue', hex: '#93C5FD' }],
      },
      soldCount: 348,
      isFeatured: true,
      isTrending: true,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Samsung Galaxy S10 (Prism Black, 128GB)',
      slug: 'samsung-galaxy-s10-prism-black',
      description:
        '6.1-inch Quad HD+ Dynamic AMOLED Infinity-O display, Ultrasonic in-display fingerprint sensor, triple pro-grade rear cameras, and Wireless PowerShare.',
      price: 39999,
      originalPrice: 49999,
      images: [
        '/uploads/products/prod-amz-galaxys10.jpg',
        '/uploads/products/prod-amz-galaxys10-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Samsung',
      stock: 32,
      variants: {
        sizes: ['128GB', '512GB'],
        colors: [{ name: 'Prism Black', hex: '#1F2937' }],
      },
      soldCount: 226,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Apple iPad Mini (6th Gen, Starlight, 64GB Wi-Fi)',
      slug: 'apple-ipad-mini-starlight',
      description:
        '8.3-inch Liquid Retina display with True Tone, A15 Bionic chip, USB-C connectivity, 12MP Ultra Wide front camera with Center Stage, and Apple Pencil 2 support.',
      price: 44900,
      originalPrice: 49900,
      images: [
        '/uploads/products/prod-amz-ipadmini.jpg',
        '/uploads/products/prod-amz-ipadmini-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Apple',
      stock: 29,
      variants: {
        sizes: ['64GB Wi-Fi', '256GB Wi-Fi'],
        colors: [{ name: 'Starlight', hex: '#E5E7EB' }],
      },
      soldCount: 192,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Dell XPS 13 9300 4K InfinityEdge Laptop',
      slug: 'dell-xps-13-9300-laptop',
      description:
        '13.4-inch 4-sided InfinityEdge UHD+ touch display machined from CNC aluminum and woven carbon fiber with Intel Core i7 performance.',
      price: 109990,
      originalPrice: 129990,
      images: [
        '/uploads/products/prod-tech-ultrabook.jpg',
        '/uploads/products/prod-tech-ultrabook-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Dell',
      stock: 15,
      variants: {
        sizes: ['16GB / 512GB'],
        colors: [{ name: 'Platinum Silver', hex: '#9CA3AF' }],
      },
      soldCount: 141,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'ASUS Zenbook Pro Duo Dual-Screen Creator Laptop',
      slug: 'asus-zenbook-pro-duo-laptop',
      description:
        '4K OLED HDR NanoEdge main display paired with interactive 14-inch ScreenPad Plus secondary touchscreen for video editing, CAD, and coding multitasking.',
      price: 164990,
      originalPrice: 189990,
      images: [
        '/uploads/products/prod-amz-zenbook.jpg',
        '/uploads/products/prod-amz-zenbook-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'ASUS',
      stock: 8,
      variants: {
        sizes: ['32GB / 1TB RTX'],
        colors: [{ name: 'Celestial Blue', hex: '#1E3A8A' }],
      },
      soldCount: 94,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: 'Samsung 49-Inch CHG90 144Hz Curved QLED Gaming Monitor',
      slug: 'samsung-49-inch-curved-qled-monitor',
      description:
        '32:9 Super Ultra-Wide 49-inch QLED curved monitor with 144Hz refresh rate, 1ms response time, HDR support, and dual-PC Picture-by-Picture multitasking.',
      price: 84990,
      originalPrice: 99990,
      images: [
        '/uploads/products/prod-amz-samsung-mon.jpg',
        '/uploads/products/prod-amz-samsung-mon-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Samsung',
      stock: 9,
      variants: {
        sizes: ['49-Inch Curved'],
        colors: [{ name: 'Charcoal Black', hex: '#18181B' }],
      },
      soldCount: 117,
      isFeatured: true,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'WD 2TB Elements Portable USB 3.0 External Hard Drive',
      slug: 'wd-2tb-elements-portable-hdd',
      description:
        'Compact high-capacity USB 3.0 external hard drive offering fast data transfers, plug-and-play Windows/Mac compatibility, and durable matte casing.',
      price: 5499,
      originalPrice: 6799,
      images: [
        '/uploads/products/prod-amz-wdhdd.jpg',
        '/uploads/products/prod-amz-wdhdd-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'Western Digital',
      stock: 84,
      variants: {
        sizes: ['2TB', '4TB'],
        colors: [{ name: 'Matte Black', hex: '#111111' }],
      },
      soldCount: 412,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'SanDisk SSD PLUS 1TB Internal SATA III Solid State Drive',
      slug: 'sandisk-ssd-plus-1tb-internal',
      description:
        'Boosts boot-up, shutdown, and application load times with sequential read speeds up to 535MB/s and shock-resistant solid-state reliability.',
      price: 5999,
      originalPrice: 7999,
      images: [
        '/uploads/products/prod-amz-sandisk.jpg',
        '/uploads/products/prod-amz-sandisk-alt.jpg',
      ],
      category: catMap['workspace-tech'],
      brand: 'SanDisk',
      stock: 67,
      variants: {
        sizes: ['1TB'],
        colors: [{ name: 'Black / Red', hex: '#DC2626' }],
      },
      soldCount: 365,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },

    // Skincare & Fragrances (6)
    {
      name: 'Chanel Coco Noir Eau de Parfum (100 ml)',
      slug: 'chanel-coco-noir-eau-de-parfum',
      description:
        'Luminous nocturnal oriental fragrance opening with grapefruit and Calabrian bergamot over rose, narcissus, Indonesian patchouli, and warm tonka bean.',
      price: 13500,
      originalPrice: 15200,
      images: [
        '/uploads/products/prod-care-parfum.jpg',
        '/uploads/products/prod-care-parfum-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Chanel',
      stock: 25,
      variants: {
        sizes: ['50 ml', '100 ml'],
        colors: [{ name: 'Eau de Parfum', hex: '#111111' }],
      },
      soldCount: 187,
      isFeatured: true,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
    {
      name: "Dior J'adore Eau de Parfum (100 ml)",
      slug: 'dior-jadore-eau-de-parfum',
      description:
        'Iconic floral bouquet blending Ylang-Ylang essence, Damascus Rose, and Grasse Jasmine Sambac inside the sculpted golden amphora flacon.',
      price: 12800,
      originalPrice: 14500,
      images: [
        '/uploads/products/prod-amz-dior.jpg',
        '/uploads/products/prod-amz-dior-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Dior',
      stock: 29,
      variants: {
        sizes: ['50 ml', '100 ml'],
        colors: [{ name: 'Gold Edition', hex: '#D4AF37' }],
      },
      soldCount: 204,
      isFeatured: false,
      isTrending: true,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Calvin Klein CK One Eau de Toilette (200 ml)',
      slug: 'calvin-klein-ck-one-edt',
      description:
        'Timeless crisp unisex citrus fragrance balancing bergamot, cardamom, green tea accord, papaya, and clean musk in frosted glass.',
      price: 3950,
      originalPrice: 5200,
      images: [
        '/uploads/products/prod-care-cologne.jpg',
        '/uploads/products/prod-care-cologne-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Calvin Klein',
      stock: 48,
      variants: {
        sizes: ['100 ml', '200 ml'],
        colors: [{ name: 'Frosted Bottle', hex: '#E5E7EB' }],
      },
      soldCount: 259,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Olay Ultra Moisture Shea Butter Body Wash (650 ml)',
      slug: 'olay-ultra-moisture-shea-body-wash',
      description:
        'Vitamin B3 complex and rich shea butter body cleanser clinically formulated to lock in 24-hour moisture while gently washing away impurities.',
      price: 699,
      originalPrice: 899,
      images: [
        '/uploads/products/prod-amz-olay.jpg',
        '/uploads/products/prod-amz-olay-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Olay',
      stock: 92,
      variants: {
        sizes: ['650 ml'],
        colors: [{ name: 'Shea Butter', hex: '#F59E0B' }],
      },
      soldCount: 334,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Vaseline Men Fast Absorbing Body & Face Lotion',
      slug: 'vaseline-men-body-face-lotion',
      description:
        'Non-greasy hydrating lotion enriched with micro-droplets of Vaseline Jelly for instant absorption and 48-hour dry skin relief.',
      price: 449,
      originalPrice: 599,
      images: [
        '/uploads/products/prod-care-lotion.jpg',
        '/uploads/products/prod-care-lotion-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Vaseline',
      stock: 86,
      variants: {
        sizes: ['400 ml'],
        colors: [{ name: 'Fast Absorbing', hex: '#1E3A8A' }],
      },
      soldCount: 298,
      isFeatured: false,
      isTrending: false,
      isNewArrival: false,
      status: 'active',
    },
    {
      name: 'Attitude Super Leaves Natural Hand Wash (Lemon Leaves)',
      slug: 'attitude-super-leaves-hand-wash',
      description:
        'EWG-verified plant-derived foaming hand soap infused with white tea and lemon leaf antioxidants in a clean pump bottle.',
      price: 799,
      originalPrice: 999,
      images: [
        '/uploads/products/prod-care-cleanser.jpg',
        '/uploads/products/prod-care-cleanser-alt.jpg',
      ],
      category: catMap['skincare-grooming'],
      brand: 'Attitude',
      stock: 71,
      variants: {
        sizes: ['473 ml'],
        colors: [{ name: 'Lemon Leaves', hex: '#D9E5B2' }],
      },
      soldCount: 221,
      isFeatured: false,
      isTrending: false,
      isNewArrival: true,
      status: 'active',
    },
  ];

  const VARIANT_SIZE_WEIGHT_PRICING = {
    'apple-airpods-max-silver': [
      { label: 'Standard Edition', weight: '384 g', price: 54900, originalPrice: 59900 },
      { label: 'With AppleCare+', weight: '384 g', price: 59800, originalPrice: 64900 },
    ],
    'apple-airpods-3rd-generation': [
      { label: 'MagSafe Case', weight: '40 g', price: 17900, originalPrice: 19900 },
      { label: 'Lightning Case', weight: '38 g', price: 16400, originalPrice: 18900 },
    ],
    'apple-homepod-mini-space-grey': [
      { label: 'Compact Single', weight: '345 g', price: 9490, originalPrice: 10900 },
      { label: 'Stereo Pair (x2)', weight: '690 g', price: 18490, originalPrice: 21800 },
    ],
    'amazon-echo-plus-smart-speaker': [
      { label: 'Standard Speaker', weight: '780 g', price: 9999, originalPrice: 14999 },
      { label: 'Smart Bulb Bundle', weight: '920 g', price: 11499, originalPrice: 16999 },
    ],
    'beats-flex-wireless-earphones': [
      { label: 'Standard Fit', weight: '18 g', price: 4990, originalPrice: 5990 },
      { label: 'Twin Pack', weight: '36 g', price: 9490, originalPrice: 11980 },
    ],
    'apple-watch-series-4-gold': [
      { label: '44mm', weight: '36 g', price: 32900, originalPrice: 40900 },
      { label: '40mm', weight: '30 g', price: 29900, originalPrice: 37900 },
    ],
    'longines-master-collection-watch': [
      { label: '42mm', weight: '158 g', price: 215000, originalPrice: 245000 },
      { label: '40mm', weight: '142 g', price: 199000, originalPrice: 229000 },
    ],
    'rolex-submariner-date-watch': [
      { label: '41mm', weight: '155 g', price: 895000, originalPrice: 945000 },
      { label: '40mm Collector', weight: '148 g', price: 845000, originalPrice: 895000 },
    ],
    'rolex-cellini-date-black-dial': [
      { label: '39mm', weight: '96 g', price: 745000, originalPrice: 795000 },
      { label: '36mm', weight: '84 g', price: 695000, originalPrice: 745000 },
    ],
    'levis-mens-cotton-canvas-jacket': [
      { label: 'S', weight: '620 g', price: 4799, originalPrice: 6299 },
      { label: 'M', weight: '660 g', price: 4999, originalPrice: 6499 },
      { label: 'L', weight: '710 g', price: 5199, originalPrice: 6799 },
      { label: 'XL', weight: '760 g', price: 5499, originalPrice: 6999 },
    ],
    'ms-tailored-wool-blend-trench-coat': [
      { label: 'S', weight: '980 g', price: 8699, originalPrice: 11499 },
      { label: 'M', weight: '1.05 kg', price: 8999, originalPrice: 11999 },
      { label: 'L', weight: '1.12 kg', price: 9399, originalPrice: 12499 },
      { label: 'XL', weight: '1.20 kg', price: 9799, originalPrice: 12999 },
    ],
    'uniqlo-merino-crewneck-sweater': [
      { label: 'XS', weight: '260 g', price: 2790, originalPrice: 3790 },
      { label: 'S', weight: '285 g', price: 2990, originalPrice: 3990 },
      { label: 'M', weight: '310 g', price: 2990, originalPrice: 3990 },
      { label: 'L', weight: '335 g', price: 3190, originalPrice: 4290 },
      { label: 'XL', weight: '360 g', price: 3390, originalPrice: 4490 },
    ],
    'us-polo-slim-fit-long-sleeve-tee': [
      { label: 'S', weight: '210 g', price: 1599, originalPrice: 2199 },
      { label: 'M', weight: '230 g', price: 1699, originalPrice: 2299 },
      { label: 'L', weight: '250 g', price: 1799, originalPrice: 2399 },
      { label: 'XL', weight: '275 g', price: 1899, originalPrice: 2499 },
    ],
    'nike-air-jordan-1-retro-high': [
      { label: 'US 7', weight: '780 g', price: 16495, originalPrice: 18495 },
      { label: 'US 8', weight: '810 g', price: 16995, originalPrice: 18995 },
      { label: 'US 9', weight: '840 g', price: 16995, originalPrice: 18995 },
      { label: 'US 10', weight: '875 g', price: 17495, originalPrice: 19495 },
      { label: 'US 11', weight: '910 g', price: 17995, originalPrice: 19995 },
      { label: 'US 12', weight: '945 g', price: 18495, originalPrice: 20495 },
    ],
    'puma-future-rider-play-on-sneakers': [
      { label: 'US 7', weight: '620 g', price: 5299, originalPrice: 6799 },
      { label: 'US 8', weight: '650 g', price: 5499, originalPrice: 6999 },
      { label: 'US 9', weight: '680 g', price: 5499, originalPrice: 6999 },
      { label: 'US 10', weight: '710 g', price: 5799, originalPrice: 7299 },
      { label: 'US 11', weight: '745 g', price: 5999, originalPrice: 7499 },
    ],
    'adidas-grand-court-white-sneakers': [
      { label: 'US 7', weight: '710 g', price: 6199, originalPrice: 7699 },
      { label: 'US 8', weight: '740 g', price: 6499, originalPrice: 7999 },
      { label: 'US 9', weight: '770 g', price: 6499, originalPrice: 7999 },
      { label: 'US 10', weight: '800 g', price: 6799, originalPrice: 8299 },
      { label: 'US 11', weight: '835 g', price: 6999, originalPrice: 8499 },
    ],
    'nike-court-vision-low-white-red': [
      { label: 'US 8', weight: '690 g', price: 4795, originalPrice: 5795 },
      { label: 'US 9', weight: '720 g', price: 4995, originalPrice: 5995 },
      { label: 'US 10', weight: '750 g', price: 5195, originalPrice: 6195 },
      { label: 'US 11', weight: '785 g', price: 5395, originalPrice: 6495 },
      { label: 'US 12', weight: '820 g', price: 5595, originalPrice: 6695 },
    ],
    'fjallraven-foldsack-no1-backpack': [
      { label: '16L', weight: '590 g', price: 7499, originalPrice: 8999 },
      { label: '22L Travel', weight: '740 g', price: 8999, originalPrice: 10999 },
    ],
    'prada-galleria-saffiano-leather-tote': [
      { label: 'Medium', weight: '780 g', price: 155000, originalPrice: 175000 },
      { label: 'Large', weight: '940 g', price: 178000, originalPrice: 199000 },
    ],
    'heshe-genuine-leather-shoulder-bag': [
      { label: 'Standard', weight: '540 g', price: 6999, originalPrice: 8499 },
      { label: 'Oversize Carryall', weight: '710 g', price: 8299, originalPrice: 9999 },
    ],
    'coach-structured-top-handle-satchel': [
      { label: 'Medium', weight: '620 g', price: 24500, originalPrice: 29500 },
      { label: 'Mini Crossbody', weight: '460 g', price: 19900, originalPrice: 24500 },
    ],
    'nutriblend-900w-countertop-blender': [
      { label: '1.5L Glass Jar', weight: '2.4 kg', price: 4499, originalPrice: 5999 },
      { label: '2.0L Twin Jar', weight: '3.1 kg', price: 5499, originalPrice: 6999 },
    ],
    'knoll-saarinen-executive-chair': [
      { label: 'Standard Height', weight: '14.2 kg', price: 38900, originalPrice: 44900 },
      { label: 'High-Back Studio', weight: '15.4 kg', price: 42900, originalPrice: 49900 },
    ],
    'african-cherry-wood-bedside-table': [
      { label: '55 x 42 cm', weight: '8.5 kg', price: 14990, originalPrice: 18490 },
      { label: '65 x 48 cm', weight: '10.6 kg', price: 17990, originalPrice: 21990 },
    ],
    'ceramic-matte-charcoal-plant-pot': [
      { label: '18 cm', weight: '1.1 kg', price: 1299, originalPrice: 1799 },
      { label: '24 cm', weight: '1.9 kg', price: 1899, originalPrice: 2499 },
      { label: '30 cm', weight: '2.8 kg', price: 2499, originalPrice: 3199 },
    ],
    'apple-macbook-pro-14-space-grey': [
      { label: '16GB / 512GB', weight: '1.60 kg', price: 154900, originalPrice: 169900 },
      { label: '32GB / 1TB', weight: '1.62 kg', price: 194900, originalPrice: 214900 },
    ],
    'apple-iphone-13-pro-sierra-blue': [
      { label: '256GB', weight: '204 g', price: 84900, originalPrice: 99900 },
      { label: '128GB', weight: '204 g', price: 74900, originalPrice: 89900 },
      { label: '512GB', weight: '204 g', price: 102900, originalPrice: 119900 },
    ],
    'samsung-galaxy-s10-prism-black': [
      { label: '128GB', weight: '157 g', price: 39999, originalPrice: 49999 },
      { label: '512GB', weight: '157 g', price: 49999, originalPrice: 59999 },
    ],
    'apple-ipad-mini-starlight': [
      { label: '64GB Wi-Fi', weight: '293 g', price: 44900, originalPrice: 49900 },
      { label: '256GB Wi-Fi', weight: '293 g', price: 59900, originalPrice: 64900 },
    ],
    'dell-xps-13-9300-laptop': [
      { label: '16GB / 512GB', weight: '1.27 kg', price: 109990, originalPrice: 129990 },
      { label: '32GB / 1TB', weight: '1.29 kg', price: 134990, originalPrice: 154990 },
    ],
    'asus-zenbook-pro-duo-laptop': [
      { label: '32GB / 1TB RTX', weight: '2.34 kg', price: 164990, originalPrice: 189990 },
      { label: '64GB / 2TB RTX', weight: '2.38 kg', price: 199990, originalPrice: 229990 },
    ],
    'samsung-49-inch-curved-qled-monitor': [
      { label: '49-Inch Curved', weight: '15.0 kg', price: 84990, originalPrice: 99990 },
      { label: '34-Inch Ultrawide', weight: '9.8 kg', price: 59990, originalPrice: 72990 },
    ],
    'wd-2tb-elements-portable-hdd': [
      { label: '2TB', weight: '230 g', price: 5499, originalPrice: 6799 },
      { label: '4TB', weight: '234 g', price: 8999, originalPrice: 10999 },
      { label: '1TB', weight: '130 g', price: 3999, originalPrice: 4999 },
    ],
    'sandisk-ssd-plus-1tb-internal': [
      { label: '1TB', weight: '42 g', price: 5999, originalPrice: 7999 },
      { label: '500GB', weight: '38 g', price: 3699, originalPrice: 4999 },
      { label: '2TB', weight: '45 g', price: 10999, originalPrice: 13999 },
    ],
    'chanel-coco-noir-eau-de-parfum': [
      { label: '100 ml', weight: '310 g', price: 13500, originalPrice: 15200 },
      { label: '50 ml', weight: '210 g', price: 9800, originalPrice: 11200 },
    ],
    'dior-jadore-eau-de-parfum': [
      { label: '100 ml', weight: '305 g', price: 12800, originalPrice: 14500 },
      { label: '50 ml', weight: '205 g', price: 9200, originalPrice: 10800 },
    ],
    'calvin-klein-ck-one-edt': [
      { label: '200 ml', weight: '390 g', price: 3950, originalPrice: 5200 },
      { label: '100 ml', weight: '240 g', price: 2850, originalPrice: 3950 },
    ],
    'olay-ultra-moisture-shea-body-wash': [
      { label: '650 ml', weight: '710 g', price: 699, originalPrice: 899 },
      { label: '250 ml', weight: '290 g', price: 349, originalPrice: 449 },
    ],
    'vaseline-men-body-face-lotion': [
      { label: '400 ml', weight: '450 g', price: 449, originalPrice: 599 },
      { label: '200 ml', weight: '235 g', price: 269, originalPrice: 349 },
    ],
    'attitude-super-leaves-hand-wash': [
      { label: '473 ml', weight: '530 g', price: 799, originalPrice: 999 },
      { label: '250 ml', weight: '285 g', price: 479, originalPrice: 599 },
    ],
  };

  rawProducts.forEach((p, idx) => {
    p._id = new mongoose.Types.ObjectId(
      `6520000000000000000000${(idx + 1).toString(16).padStart(2, '0')}`
    );
    const opts = VARIANT_SIZE_WEIGHT_PRICING[p.slug];
    if (opts && opts.length > 0) {
      p.variants.sizeOptions = opts;
      p.variants.sizes = opts.map((o) => o.label);
      p.price = opts[0].price;
      p.originalPrice = opts[0].originalPrice;
    }
  });

  const products = await Product.insertMany(rawProducts);
  const prodBySlug = Object.fromEntries(products.map((p) => [p.slug, p]));

  // 4. Seed Verified Customer Reviews across products
  const reviewSamples = [
    {
      userId: customers[0]._id,
      productId: prodBySlug['apple-airpods-max-silver']._id,
      rating: 5,
      title: 'Incredible spatial soundstage and ANC isolation',
      comment:
        'Aluminum cups feel super premium and Transparency mode sounds completely natural during office conversations.',
      verifiedPurchase: true,
    },
    {
      userId: customers[1]._id,
      productId: prodBySlug['apple-airpods-max-silver']._id,
      rating: 5,
      title: 'Seamless Apple ecosystem switching',
      comment:
        'Switches instantly between MacBook Pro and iPhone with zero latency. Worth every penny.',
      verifiedPurchase: true,
    },
    {
      userId: customers[0]._id,
      productId: prodBySlug['apple-airpods-3rd-generation']._id,
      rating: 5,
      title: 'Lightweight comfort with punchy bass',
      comment:
        'MagSafe charging case is compact and battery easily gets me through an entire work week.',
      verifiedPurchase: true,
    },
    {
      userId: customers[2]._id,
      productId: prodBySlug['apple-iphone-13-pro-sierra-blue']._id,
      rating: 5,
      title: '120Hz ProMotion display & cinematic camera',
      comment:
        'Sierra Blue stainless finish looks stunning and low-light macro photography is razor sharp.',
      verifiedPurchase: true,
    },
    {
      userId: customers[3]._id,
      productId: prodBySlug['apple-macbook-pro-14-space-grey']._id,
      rating: 5,
      title: 'Silent thermals and unmatched XDR screen',
      comment:
        'Compiles massive TypeScript & React builds effortlessly on battery without ever spinning up the fans.',
      verifiedPurchase: true,
    },
    {
      userId: customers[1]._id,
      productId: prodBySlug['nike-air-jordan-1-retro-high']._id,
      rating: 5,
      title: 'Classic Chicago colorway, authentic tumbled leather',
      comment:
        'True to size fit with crisp stitching and clean packaging straight out of the box.',
      verifiedPurchase: true,
    },
    {
      userId: customers[4]._id,
      productId: prodBySlug['apple-watch-series-4-gold']._id,
      rating: 5,
      title: 'Accurate workout tracking & sleek gold finish',
      comment:
        'Display is bright outdoors and the sport loop fits comfortably during long runs.',
      verifiedPurchase: true,
    },
    {
      userId: customers[2]._id,
      productId: prodBySlug['fjallraven-foldsack-no1-backpack']._id,
      rating: 5,
      title: 'Weatherproof daily laptop commuter',
      comment:
        'Holds my 15-inch laptop and water bottle easily and shrugs off heavy rain.',
      verifiedPurchase: true,
    },
    {
      userId: customers[3]._id,
      productId: prodBySlug['chanel-coco-noir-eau-de-parfum']._id,
      rating: 5,
      title: 'Rich, long-lasting evening scent',
      comment:
        'Warm amber and patchouli linger cleanly for over 8 hours without being overpowering.',
      verifiedPurchase: true,
    },
    {
      userId: customers[4]._id,
      productId: prodBySlug['wd-2tb-elements-portable-hdd']._id,
      rating: 5,
      title: 'Fast USB 3.0 backups, super reliable',
      comment:
        'Plugged straight into my Mac and backed up 400GB of photos without any hiccups.',
      verifiedPurchase: true,
    },
  ];

  // Give remaining products at least 1 realistic review so ratings populate across the catalog
  products.forEach((prod, idx) => {
    const alreadyReviewed = reviewSamples.some(
      (r) => String(r.productId) === String(prod._id) && String(r.userId) === String(customers[idx % customers.length]._id)
    );
    if (!alreadyReviewed) {
      reviewSamples.push({
        userId: customers[idx % customers.length]._id,
        productId: prod._id,
        rating: idx % 4 === 0 ? 4 : 5,
        title: idx % 2 === 0 ? 'Genuine product & fast delivery' : 'Great quality for the price',
        comment:
          'Arrived factory sealed in original brand packaging. Exactly matches specifications and works reliably out of the box.',
        verifiedPurchase: true,
      });
    }
  });

  await Review.insertMany(reviewSamples);
  await Promise.all(products.map((p) => Review.recalculateProductRatings(p._id)));

  // 5. Seed Sample Orders across past 10 days for customer tracking & admin analytics
  const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

  const sampleOrders = [
    {
      orderNumber: 'SS-2026-100142',
      userId: customers[0]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['apple-airpods-max-silver']._id,
          name: prodBySlug['apple-airpods-max-silver'].name,
          image: prodBySlug['apple-airpods-max-silver'].images[0],
          brand: prodBySlug['apple-airpods-max-silver'].brand,
          price: 54900,
          originalPrice: 59900,
          quantity: 1,
          selectedSize: 'One Size',
          selectedColor: 'Silver',
        },
        {
          productId: prodBySlug['wd-2tb-elements-portable-hdd']._id,
          name: prodBySlug['wd-2tb-elements-portable-hdd'].name,
          image: prodBySlug['wd-2tb-elements-portable-hdd'].images[0],
          brand: prodBySlug['wd-2tb-elements-portable-hdd'].brand,
          price: 5499,
          originalPrice: 6799,
          quantity: 1,
          selectedSize: '2TB',
          selectedColor: 'Matte Black',
        },
      ],
      addressSnapshot: customers[0].addresses[0],
      subtotal: 60399,
      shipping: 0,
      discount: 6039.9,
      promoCode: 'WELCOME10',
      total: 54359.1,
      paymentMethod: 'mock_card',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(9) },
        { status: 'confirmed', note: 'Payment authorized', updatedAt: daysAgo(9) },
        { status: 'shipped', note: 'Dispatched via Express Courier', updatedAt: daysAgo(7) },
        { status: 'delivered', note: 'Delivered to front desk', updatedAt: daysAgo(5) },
      ],
      createdAt: daysAgo(9),
      updatedAt: daysAgo(5),
    },
    {
      orderNumber: 'SS-2026-100189',
      userId: customers[0]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['apple-airpods-3rd-generation']._id,
          name: prodBySlug['apple-airpods-3rd-generation'].name,
          image: prodBySlug['apple-airpods-3rd-generation'].images[0],
          brand: prodBySlug['apple-airpods-3rd-generation'].brand,
          price: 17900,
          originalPrice: 19900,
          quantity: 1,
          selectedSize: 'One Size',
          selectedColor: 'White',
        },
      ],
      addressSnapshot: customers[0].addresses[1],
      subtotal: 17900,
      shipping: 0,
      discount: 0,
      promoCode: '',
      total: 17900,
      paymentMethod: 'mock_upi',
      paymentStatus: 'paid',
      orderStatus: 'shipped',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(3) },
        { status: 'confirmed', note: 'Mock payment authorized', updatedAt: daysAgo(3) },
        { status: 'shipped', note: 'In transit with courier', updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      orderNumber: 'SS-2026-100205',
      userId: customers[0]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['nike-air-jordan-1-retro-high']._id,
          name: prodBySlug['nike-air-jordan-1-retro-high'].name,
          image: prodBySlug['nike-air-jordan-1-retro-high'].images[0],
          brand: prodBySlug['nike-air-jordan-1-retro-high'].brand,
          price: 16995,
          originalPrice: 18995,
          quantity: 1,
          selectedSize: 'US 10',
          selectedColor: 'Varsity Red / Black',
        },
      ],
      addressSnapshot: customers[0].addresses[0],
      subtotal: 16995,
      shipping: 0,
      discount: 0,
      promoCode: '',
      total: 16995,
      paymentMethod: 'mock_card',
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(1) },
        { status: 'confirmed', note: 'Payment authorized', updatedAt: daysAgo(1) },
      ],
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      orderNumber: 'SS-2026-100156',
      userId: customers[1]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['apple-watch-series-4-gold']._id,
          name: prodBySlug['apple-watch-series-4-gold'].name,
          image: prodBySlug['apple-watch-series-4-gold'].images[0],
          brand: prodBySlug['apple-watch-series-4-gold'].brand,
          price: 32900,
          originalPrice: 40900,
          quantity: 1,
          selectedSize: '44mm',
          selectedColor: 'Gold Aluminum',
        },
      ],
      addressSnapshot: customers[1].addresses[0],
      subtotal: 32900,
      shipping: 0,
      discount: 0,
      promoCode: '',
      total: 32900,
      paymentMethod: 'mock_card',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(8) },
        { status: 'confirmed', note: 'Payment authorized', updatedAt: daysAgo(8) },
        { status: 'delivered', note: 'Delivered', updatedAt: daysAgo(4) },
      ],
      createdAt: daysAgo(8),
      updatedAt: daysAgo(4),
    },
    {
      orderNumber: 'SS-2026-100174',
      userId: customers[2]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['apple-iphone-13-pro-sierra-blue']._id,
          name: prodBySlug['apple-iphone-13-pro-sierra-blue'].name,
          image: prodBySlug['apple-iphone-13-pro-sierra-blue'].images[0],
          brand: prodBySlug['apple-iphone-13-pro-sierra-blue'].brand,
          price: 84900,
          originalPrice: 99900,
          quantity: 1,
          selectedSize: '256GB',
          selectedColor: 'Sierra Blue',
        },
      ],
      addressSnapshot: customers[2].addresses[0],
      subtotal: 84900,
      shipping: 0,
      discount: 16980,
      promoCode: 'SPHERE20',
      total: 67920,
      paymentMethod: 'mock_card',
      paymentStatus: 'paid',
      orderStatus: 'processing',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(5) },
        { status: 'confirmed', note: 'Payment authorized', updatedAt: daysAgo(5) },
        { status: 'processing', note: 'Preparing shipment', updatedAt: daysAgo(4) },
      ],
      createdAt: daysAgo(5),
      updatedAt: daysAgo(4),
    },
    {
      orderNumber: 'SS-2026-100192',
      userId: customers[3]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['dell-xps-13-9300-laptop']._id,
          name: prodBySlug['dell-xps-13-9300-laptop'].name,
          image: prodBySlug['dell-xps-13-9300-laptop'].images[0],
          brand: prodBySlug['dell-xps-13-9300-laptop'].brand,
          price: 109990,
          originalPrice: 129990,
          quantity: 1,
          selectedSize: '16GB / 512GB',
          selectedColor: 'Platinum Silver',
        },
      ],
      addressSnapshot: customers[3].addresses[0],
      subtotal: 109990,
      shipping: 0,
      discount: 0,
      promoCode: '',
      total: 109990,
      paymentMethod: 'mock_upi',
      paymentStatus: 'paid',
      orderStatus: 'delivered',
      statusHistory: [
        { status: 'pending', note: 'Order placed', updatedAt: daysAgo(6) },
        { status: 'confirmed', note: 'Payment authorized', updatedAt: daysAgo(6) },
        { status: 'delivered', note: 'Delivered', updatedAt: daysAgo(2) },
      ],
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
    },
    {
      orderNumber: 'SS-2026-100211',
      userId: customers[4]._id,
      itemsSnapshot: [
        {
          productId: prodBySlug['samsung-49-inch-curved-qled-monitor']._id,
          name: prodBySlug['samsung-49-inch-curved-qled-monitor'].name,
          image: prodBySlug['samsung-49-inch-curved-qled-monitor'].images[0],
          brand: prodBySlug['samsung-49-inch-curved-qled-monitor'].brand,
          price: 84990,
          originalPrice: 99990,
          quantity: 1,
          selectedSize: '49-Inch Curved',
          selectedColor: 'Charcoal Black',
        },
      ],
      addressSnapshot: customers[4].addresses[0],
      subtotal: 84990,
      shipping: 0,
      discount: 0,
      promoCode: '',
      total: 84990,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'pending',
      statusHistory: [
        { status: 'pending', note: 'Order placed with Cash on Delivery', updatedAt: daysAgo(0) },
      ],
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];

  await Order.insertMany(sampleOrders);

  // 6. Seed starter wishlist for demo customer
  await Wishlist.create({
    userId: customers[0]._id,
    productIds: [
      prodBySlug['apple-iphone-13-pro-sierra-blue']._id,
      prodBySlug['apple-watch-series-4-gold']._id,
    ],
  });

  console.log('--- ShopSphere Database Seeded Successfully ---');
  console.log(`Users created: ${users.length} (1 Admin, ${customers.length} Sample Customer Profiles)`);
  console.log(`Categories created: ${categories.length}`);
  console.log(`Products created: ${products.length}`);
  console.log(`Reviews created: ${reviewSamples.length}`);
  console.log(`Orders created: ${sampleOrders.length}`);
  console.log('Seeded Admin email: admin@shopsphere.com (use /register for new customer accounts)');
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding error:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
