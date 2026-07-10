const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");
const mariadb = require("mariadb");

async function main() {
  const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/multivendorecomm';
  const url = new URL(dbUrl);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? parseInt(url.port) : 3306,
    user: url.username,
    password: decodeURIComponent(url.password || ''),
    database: url.pathname.replace(/^\//, ""),
    connectionLimit: 5
  });

  const prisma = new PrismaClient({ adapter });

  console.log("Seeding a premium food product under 'Biryani & Pulao' subcategory...");

  try {
    // 1. Ensure Parent Category "North Indian" exists
    let parentCategory = await prisma.category.findUnique({
      where: { slug: "north-indian" }
    });

    if (!parentCategory) {
      parentCategory = await prisma.category.create({
        data: {
          name: "North Indian",
          slug: "north-indian",
          description: "Traditional, rich North Indian curries, tandoor items, and premium biryanis.",
          image: "https://images.unsplash.com/photo-1585938338392-50a59970d8ee?w=800&auto=format&fit=crop&q=80"
        }
      });
      console.log("Created Top Category: North Indian");
    }

    // 2. Ensure Subcategory "Biryani & Pulao" exists
    let subCategory = await prisma.category.findUnique({
      where: { slug: "biryani-pulao" }
    });

    if (!subCategory) {
      subCategory = await prisma.category.create({
        data: {
          name: "Biryani & Pulao",
          slug: "biryani-pulao",
          parentId: parentCategory.id,
          description: "Slow-cooked fragrant basmati rice dishes with premium spices and meat/veg options.",
          image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80"
        }
      });
      console.log("Created Subcategory: Biryani & Pulao");
    }

    // 3. Create the Premium Product
    const productName = "Special Paneer Tikka Biryani";
    const productSlug = "special-paneer-tikka-biryani";

    // Check existing test product if any
    const existing = await prisma.product.findUnique({
      where: { slug: productSlug }
    });

    if (existing) {
      console.log("Product 'Special Paneer Tikka Biryani' already exists. Skipping creation.");
    } else {
      // Dynamic specs
      const attributes = {
        dietaryTag: "Veg",
        spiceLevel: "Medium",
        cookingTime: "25 mins"
      };

      // Variants pricing matrix
      const variants = [
        { size: "Half", sku: "BIRY-PAN-HALF", price: "199", comparePrice: "249", stock: "30" },
        { size: "Full", sku: "BIRY-PAN-FULL", price: "299", comparePrice: "349", stock: "30" },
        { size: "Family Pack", sku: "BIRY-PAN-FAM", price: "599", comparePrice: "699", stock: "10" }
      ];

      const product = await prisma.product.create({
        data: {
          name: productName,
          slug: productSlug,
          description: "Slow-cooked long-grain fragrant basmati rice layered with marinated charcoal-grilled cottage cheese (paneer tikka) cubes, aromatic saffron, and fresh coriander mint. Served with cooling vegetable cucumber raita.",
          price: 299.00, // base price maps to Full portion
          comparePrice: 349.00,
          sku: "BIRY-PAN-FULL",
          stock: 70, // total sum of variant stocks
          images: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800&auto=format&fit=crop&q=80,https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=800&auto=format&fit=crop&q=80",
          attributes: JSON.stringify(attributes),
          variants: JSON.stringify(variants),
          categoryId: subCategory.id,
          status: "ACTIVE"
        }
      });

      console.log("Successfully seeded premium product:", product.name);
    }
  } catch (err) {
    console.error("Error seeding product details:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
