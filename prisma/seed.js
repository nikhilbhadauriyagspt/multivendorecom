const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const crypto = require('crypto');
require('dotenv').config({ override: true });

const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/multivendorecomm';
const url = new URL(dbUrl);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: url.port ? parseInt(url.port) : 3306,
  user: url.username,
  password: decodeURIComponent(url.password || ''),
  database: url.pathname.replace(/^\//, ''),
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('Seeding started...');

  // 1. Create Default Settings
  const settingsCount = await prisma.systemSettings.count();
  if (settingsCount === 0) {
    await prisma.systemSettings.create({
      data: {
        id: 1,
        isMultiVendor: true,
        siteName: 'Aesthetic E-Shop',
      },
    });
    console.log('Default settings created.');
  } else {
    console.log('Settings already exist.');
  }

  // 2. Create Default Super Admin
  const adminEmail = 'admin@shop.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = hashPassword('adminpassword');
    await prisma.user.create({
      data: {
        name: 'Super Admin',
        email: adminEmail,
        passwordHash: passwordHash,
        role: 'ADMIN',
        phone: '+919999999999',
      },
    });
    console.log('Default Admin user created: admin@shop.com / adminpassword');
  } else {
    console.log('Admin user already exists.');
  }

  console.log('Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
