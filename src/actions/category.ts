"use server";

import { db } from "@/lib/db";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { revalidatePath } from "next/cache";

// Generate clean URL slug from name
function generateSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w\-]+/g, "") // Remove all non-word chars
    .replace(/\-\-+/g, "-"); // Replace multiple - with single -
}

/* =========================================================================
   1. CREATE CATEGORY OR SUBCATEGORY
   ========================================================================= */

export async function createCategory(prevState: any, formData: FormData) {
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const parentIdStr = formData.get("parentId") as string; // Optional parent category
  const imageFile = formData.get("image") as File;

  if (!name) {
    return { error: "Category name is required." };
  }

  try {
    // 1. Generate slug and check duplicates
    const slug = generateSlug(name);
    const existingCategory = await db.category.findUnique({
      where: { slug },
    });

    if (existingCategory) {
      return { error: `Category/Subcategory with name "${name}" already exists.` };
    }

    // 2. Handle Cloudinary Image Upload
    let imageUrl = null;
    if (imageFile && imageFile.size > 0 && imageFile.name !== "undefined") {
      try {
        imageUrl = await uploadToCloudinary(imageFile);
      } catch (uploadErr) {
        console.error("Cloudinary upload failure inside Category Action:", uploadErr);
        return { error: "Failed to upload category image to Cloudinary. Please try again." };
      }
    }

    // 3. Parse parentId if creating a subcategory
    let parentId: number | null = null;
    if (parentIdStr && parentIdStr !== "none") {
      parentId = parseInt(parentIdStr);
    }

    // 4. Save into Database via Prisma
    const category = await db.category.create({
      data: {
        name,
        slug,
        description: description || null,
        image: imageUrl,
        parentId,
      },
    });

    revalidatePath("/admin/categories");
    return { success: true, message: `Category "${name}" created successfully!` };
  } catch (err: any) {
    console.error("Category creation error:", err);
    return { error: "Failed to save category in the database. Please try again." };
  }
}

/* =========================================================================
   2. READ ACTIONS (FETCH CATEGORIES)
   ========================================================================= */

// Fetch only top-level categories (parentId: null)
export async function getTopLevelCategories() {
  try {
    const list = await db.category.findMany({
      where: { parentId: null },
      orderBy: { name: "asc" },
    });
    return list.map(c => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      image: c.image,
      description: c.description,
    }));
  } catch (err) {
    console.error("Error fetching top-level categories:", err);
    return [];
  }
}

// Fetch all categories structured with their parent info
export async function getAllCategories() {
  try {
    const list = await db.category.findMany({
      include: {
        parent: {
          select: {
            name: true,
          },
        },
        subCategories: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return list.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      parentId: c.parentId,
      parentName: c.parent ? c.parent.name : null,
      subCategoryCount: c.subCategories.length,
    }));
  } catch (err) {
    console.error("Error fetching categories:", err);
    return [];
  }
}

/* =========================================================================
   3. DELETE CATEGORY ACTION
   ========================================================================= */

export async function deleteCategoryAction(id: number) {
  try {
    await db.category.delete({
      where: { id }
    });
    revalidatePath("/admin/categories");
    return { success: true, message: "Category deleted successfully." };
  } catch (err) {
    console.error("Error deleting category:", err);
    return { error: "Failed to delete category. Verify it is not linked to active products." };
  }
}
