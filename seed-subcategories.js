const mariadb = require('mariadb');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const localConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '',
  database: 'multivendorecomm'
};

const localImagePaths = {
  colorLaser: 'C:\\Users\\Innometrics Software\\.gemini\antigravity-cli\\brain\\6d664cf2-5e0a-4ab5-839b-d12f1a44ce57\\color_laser_printer_1783973578143.jpg',
  barcode: 'C:\\Users\\Innometrics Software\\.gemini\antigravity-cli\\brain\\6d664cf2-5e0a-4ab5-839b-d12f1a44ce57\\barcode_printer_1783973589756.jpg',
  resin3D: 'C:\\Users\\Innometrics Software\\.gemini\antigravity-cli\\brain\\6d664cf2-5e0a-4ab5-839b-d12f1a44ce57\\resin_3d_printer_1783973600225.jpg',
  photoInkjet: 'C:\\Users\\Innometrics Software\\.gemini\antigravity-cli\\brain\\6d664cf2-5e0a-4ab5-839b-d12f1a44ce57\\photo_inkjet_printer_1783973611994.jpg'
};

async function uploadToCloudinary(filePath, folderName) {
  try {
    console.log(`Uploading ${filePath} to Cloudinary folder ${folderName}...`);
    const result = await cloudinary.uploader.upload(filePath, {
      folder: folderName
    });
    console.log(`Uploaded! URL: ${result.secure_url}`);
    return result.secure_url;
  } catch (err) {
    console.error(`Cloudinary Upload Failed for ${filePath}:`, err.message);
    return 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&q=80&w=600';
  }
}

async function seedSubcategories() {
  let conn;
  try {
    console.log('--- Printer Subcategories Seeder ---');
    
    // 1. Upload Images
    const colorLaserUrl = await uploadToCloudinary(localImagePaths.colorLaser, 'categories');
    const barcodeUrl = await uploadToCloudinary(localImagePaths.barcode, 'categories');
    const resin3DUrl = await uploadToCloudinary(localImagePaths.resin3D, 'categories');
    const photoInkjetUrl = await uploadToCloudinary(localImagePaths.photoInkjet, 'categories');

    // 2. Connect to DB
    conn = await mariadb.createConnection(localConfig);
    console.log('Connected to Local DB.');

    // Get Vendor ID
    const vendors = await conn.query('SELECT id FROM Vendor LIMIT 1');
    const vendorId = vendors.length > 0 ? vendors[0].id : null;

    // Get Brands
    const brandRows = await conn.query('SELECT id, name FROM Brand');
    const brandIds = {};
    for (const b of brandRows) {
      brandIds[b.name] = b.id;
    }

    // Get Parent Categories
    const parentRows = await conn.query('SELECT id, name, image FROM Category WHERE parentId IS NULL');
    const parentIds = {};
    const parentImages = {};
    for (const p of parentRows) {
      parentIds[p.name] = p.id;
      parentImages[p.name] = p.image;
    }

    // Disable foreign key checks
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // 3. Create Subcategories
    console.log('Inserting Subcategories...');
    const subcategories = [
      { name: 'Monochrome Laser Printers', slug: 'monochrome-laser-printers', desc: 'Single-color high-speed laser printers for documents.', image: parentImages['Laser Printers'], parentId: parentIds['Laser Printers'] },
      { name: 'Color Laser Printers', slug: 'color-laser-printers', desc: 'High-speed professional color laser printers.', image: colorLaserUrl, parentId: parentIds['Laser Printers'] },
      { name: 'Ink Tank Printers', slug: 'ink-tank-printers', desc: 'Economical high-volume refillable ink tank printers.', image: parentImages['Inkjet Printers'], parentId: parentIds['Inkjet Printers'] },
      { name: 'Photo Inkjet Printers', slug: 'photo-inkjet-printers', desc: 'Specialized photographic high-end inkjet printers.', image: photoInkjetUrl, parentId: parentIds['Inkjet Printers'] },
      { name: 'POS Receipt Printers', slug: 'pos-receipt-printers', desc: 'Thermal POS printers for supermarkets and retail.', image: parentImages['Thermal Printers'], parentId: parentIds['Thermal Printers'] },
      { name: 'Barcode & Label Printers', slug: 'barcode-label-printers', desc: 'Thermal transfer barcode and label printers.', image: barcodeUrl, parentId: parentIds['Thermal Printers'] },
      { name: 'FDM 3D Printers', slug: 'fdm-3d-printers', desc: 'Filament-based FDM 3D printers for DIY and prototyping.', image: parentImages['3D Printers'], parentId: parentIds['3D Printers'] },
      { name: 'Resin 3D Printers', slug: 'resin-3d-printers', desc: 'High-detail Stereolithography liquid resin 3D printers.', image: resin3DUrl, parentId: parentIds['3D Printers'] }
    ];

    const subIds = {};
    for (const sub of subcategories) {
      await conn.query(
        'INSERT INTO Category (name, slug, description, image, parentId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, NOW(), NOW()) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',
        [sub.name, sub.slug, sub.desc, sub.image, sub.parentId]
      );
      const res = await conn.query('SELECT id FROM Category WHERE slug = ?', [sub.slug]);
      subIds[sub.name] = res[0].id;
    }
    console.log('Subcategories inserted successfully!');

    // 4. Create Products under Subcategories
    console.log('Inserting New Products...');
    const products = [
      {
        categoryId: subIds['Color Laser Printers'],
        brandId: brandIds['HP'],
        name: 'HP Color LaserJet Pro M255dw Wireless Printer',
        slug: 'hp-color-laserjet-pro-m255dw',
        description: 'Get high-quality color, automatic two-sided printing, and smart mobility and security options with this professional color laser printer. Ideal for micro teams.',
        price: 26999.00,
        comparePrice: 31999.00,
        sku: 'HP-CLJ-M255DW',
        stock: 20,
        images: colorLaserUrl,
        variants: null,
        attributes: JSON.stringify({ 'Print Speed': '22 ppm (Color / Mono)', 'Connectivity': 'Wi-Fi, USB, Ethernet', 'Duplex': 'Automatic' }),
        offerText: 'Includes 1 Set of Toner Cartridges',
        status: 'ACTIVE',
        discountPct: 15,
        isFeatured: true
      },
      {
        categoryId: subIds['Photo Inkjet Printers'],
        brandId: brandIds['Epson'],
        name: 'Epson SureColor SC-P900 A3+ Photographic Printer',
        slug: 'epson-surecolor-sc-p900',
        description: 'A professional photographic printer designed for photographers, artists, and print studios. Supports up to A3+ sheets and rolls. Utilizes 10-color UltraChrome PRO10 inks for exceptional depth, rich blacks, and a wide color gamut.',
        price: 68999.00,
        comparePrice: 74999.00,
        sku: 'EPS-SC-P900',
        stock: 10,
        images: photoInkjetUrl,
        variants: null,
        attributes: JSON.stringify({ 'Print Size': 'Up to A3+', 'Ink Set': '10-color UltraChrome PRO10', 'Connectivity': 'Wi-Fi, Ethernet, USB' }),
        offerText: 'Special Professional Edition Bundle',
        status: 'ACTIVE',
        discountPct: 8,
        isFeatured: true
      },
      {
        categoryId: subIds['Barcode & Label Printers'],
        brandId: brandIds['Canon'], // Using Canon as placeholder brand
        name: 'TSC TE244 Desktop Thermal Barcode Printer',
        slug: 'tsc-te244-barcode-printer',
        description: 'High-performance desktop thermal transfer barcode printer. Features a fast 400 MHz processor, 16 MB SDRAM, and printing speeds up to 5 inches per second. Ideal for warehouse inventory, shipping labels, and retail product tags.',
        price: 11499.00,
        comparePrice: 13999.00,
        sku: 'TSC-TE244',
        stock: 45,
        images: barcodeUrl,
        variants: null,
        attributes: JSON.stringify({ 'Print Method': 'Thermal Transfer & Direct Thermal', 'Resolution': '203 dpi', 'Print Speed': '5 ips' }),
        offerText: 'Free Roll of 1000 Labels',
        status: 'ACTIVE',
        discountPct: 17,
        isFeatured: false
      },
      {
        categoryId: subIds['Resin 3D Printers'],
        brandId: brandIds['HP'], // Using HP as placeholder brand
        name: 'Anycubic Photon Mono X 6K Resin 3D Printer',
        slug: 'anycubic-photon-mono-x-6k',
        description: 'Large-format high-detail liquid resin 3D printer. Features a 9.25-inch 6K monochrome screen, fast printing speeds up to 8cm/hour, and a powerful parallel light matrix. Perfect for miniatures, jewelry design, and dental prototyping.',
        price: 34999.00,
        comparePrice: 42999.00,
        sku: 'ANY-PHOTON-6K',
        stock: 12,
        images: resin3DUrl,
        variants: null,
        attributes: JSON.stringify({ 'Screen': '9.25-inch 6K Mono LCD', 'Build Volume': '197 x 122 x 245 mm', 'Light Source': 'Matrix UV Light Source' }),
        offerText: '10% Launch Offer',
        status: 'ACTIVE',
        discountPct: 18,
        isFeatured: true
      },
      {
        categoryId: subIds['Monochrome Laser Printers'],
        brandId: brandIds['Canon'],
        name: 'Brother HL-L2321D Single Function Monochrome Laser Printer',
        slug: 'brother-hl-l2321d-monochrome',
        description: 'Reliable and affordable single function monochrome laser printer for home and office. Features automatic two-sided printing, high-speed output, and high-yield replacement toner cartridges to lower printing costs.',
        price: 9999.00,
        comparePrice: 11999.00,
        sku: 'BRO-HL-L2321D',
        stock: 40,
        images: parentImages['Laser Printers'],
        variants: null,
        attributes: JSON.stringify({ 'Print Speed': '30 ppm', 'Connectivity': 'USB', 'Duplex': 'Automatic' }),
        offerText: 'Top Selling Budget Mono Printer',
        status: 'ACTIVE',
        discountPct: 16,
        isFeatured: false
      },
      {
        categoryId: subIds['Ink Tank Printers'],
        brandId: brandIds['HP'],
        name: 'HP Smart Tank 580 All-in-One Wireless Color Printer',
        slug: 'hp-smart-tank-580',
        description: 'Get everyday reliability and outstanding print quality with the HP Smart Tank 580. Includes up to 2 years of ink for high-volume, low-cost color and black & white printing. Fast setup using HP Smart App.',
        price: 13499.00,
        comparePrice: 15499.00,
        sku: 'HP-ST-580',
        stock: 25,
        images: parentImages['Inkjet Printers'],
        variants: null,
        attributes: JSON.stringify({ 'Functionality': 'Print, Scan, Copy', 'Connectivity': 'Wi-Fi, USB, HP Smart App', 'Yield': 'Up to 6,000 Black / 6,000 Color Pages' }),
        offerText: '2 Years Extended Warranty',
        status: 'ACTIVE',
        discountPct: 12,
        isFeatured: false
      }
    ];

    for (const p of products) {
      await conn.query(
        `INSERT INTO Product (
          vendorId, categoryId, brandId, name, slug, description, price, comparePrice, 
          sku, stock, images, variants, attributes, offerText, status, 
          discountPct, isFeatured, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          vendorId, p.categoryId, p.brandId, p.name, p.slug, p.description, p.price, p.comparePrice,
          p.sku, p.stock, p.images, p.variants, p.attributes, p.offerText, p.status,
          p.discountPct, p.isFeatured ? 1 : 0
        ]
      );
    }
    console.log('All new products inserted under subcategories successfully!');

    // Re-enable foreign keys
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('\n🎉 SUCCESS: Database populated with nested printer subcategories and additional products!');

  } catch (err) {
    console.error('\n❌ ERROR during subcategory seeding:', err.message);
  } finally {
    if (conn) {
      await conn.end();
      console.log('Database connection closed.');
    }
  }
}

seedSubcategories();
