# Multi-Vendor E-Commerce Platform - Project Specification & Progress Log

This document serves as the single source of truth for the database architecture, server actions (APIs), frontend design implementations, and roadmap checkpoints. It provides all necessary technical context for ongoing development.

---

## 1. Project Overview & Tech Stack
A general-purpose, dynamic Multi-Vendor E-Commerce Marketplace supporting independent merchant storefronts, product category verticals, brand mapping, home promo sliders, user cart calculations, and SMTP verification protocols.

*   **Framework:** Next.js (App Router with Turbopack)
*   **Database ORM:** Prisma with MySQL database
*   **Asset Storage:** Cloudinary integration for product images and banners
*   **Styling:** Custom CSS, hardware-accelerated layouts, HSL dark-green theme (`#007e6f` base)

---

## 2. Work Accomplished (Progress Log)

### A. Customer Homepage & Header Layout (Sellzy Inspired)
*   **Hover Mega-Dropdowns:** Category selector expands automatically on hover (`onMouseEnter`/`onMouseLeave`). Renders secondary flyout subcategories cleanly on the right side.
*   **Dynamic Search Suggestions Box:** Global search matches input terms against Categories, Stores (Vendors), and Products in real-time, rendering custom matched tag buttons.
*   **Smooth-Cart Drawer:** Cart slides in from the right edge with smooth, hardware-accelerated CSS transitions (`translate-x-full` ➔ `translate-x-0`), supporting item additions, quantity modifications, GST tax rates, and checkout simulations.
*   **General E-Commerce Adaptability:** Eliminated all food-specific hardcoding. Added a smart key-value attribute renderer to render specs dynamically (e.g. *Color: Blue, Material: Cotton*) and generalized text tags.
*   **Highly Readable Typography:** Scaled up layout fonts to `text-sm`, `text-base`, and `text-lg` for clear, standard e-commerce visual layout.
*   **Trust badging & Newsletter Signup:** Added value propositions row (Free Shipping, Protected checkout) and dynamic email subscription cards.

### B. Dynamic Brands Management
*   Created `Brand` db model. Added dropdown menus to product upload forms with inline `+ Add New Brand` overlay forms (saves to database and updates selectors dynamically via state, eliminating reload lags).

### C. Promotional Banner Slider Management
*   Created `Banner` db model and migration schema.
*   Admin portal link `/admin/banners` with custom upload panel (Captions, redirects, Cloudinary upload) and active toggler switches.
*   Homepage retrieves active sliders from DB (with Unsplash defaults fallback).

### D. Vendor Offer badges
*   Created `offerText` (String) column on `Product` model.
*   Both Admin and Vendor product form general tabs now include **"Product Deal / Offer Badge (Optional)"** fields (e.g. "Buy 1 Get 1 Free").
*   Home product cards showcase dynamic discount tags; active deals automatically bubble up on the main vendor store cards.

---

## 3. Database Schema (`schema.prisma`)

```prisma
model SystemSettings {
  id             Int      @id @default(1)
  isMultiVendor  Boolean  @default(true)
  siteName       String   @default("My Shop")
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}

enum Role {
  ADMIN
  VENDOR
  CUSTOMER
}

model User {
  id            Int      @id @default(autoincrement())
  name          String
  email         String   @unique
  passwordHash  String
  role          Role     @default(CUSTOMER)
  phone         String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  vendor        Vendor?
  orders        Order[]
}

model OtpVerification {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  otp       String
  expiresAt DateTime
  createdAt DateTime @default(now())
}

model Notification {
  id        Int      @id @default(autoincrement())
  title     String
  message   String
  type      String   @default("GENERAL")
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())
}

enum VendorStatus {
  PENDING
  APPROVED
  SUSPENDED
}

model Vendor {
  id             Int          @id @default(autoincrement())
  userId         Int          @unique
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  storeName      String       @unique
  description    String?      @db.Text
  logo           String?
  banner         String?
  status         VendorStatus @default(PENDING)
  commissionRate Decimal      @default(10.00) @db.Decimal(5, 2)
  bankDetails    String?      @db.Text
  taxId          String?
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  products       Product[]
  orderItems     OrderItem[]
  payoutRequests PayoutRequest[]
}

model Category {
  id            Int        @id @default(autoincrement())
  name          String     @unique
  slug          String     @unique
  description   String?    @db.Text
  image         String?    
  parentId      Int?       
  parent        Category?  @relation("CategoryToSub", fields: [parentId], references: [id], onDelete: Cascade)
  subCategories Category[] @relation("CategoryToSub")
  createdAt     DateTime   @updatedAt
  updatedAt     DateTime   @updatedAt

  products      Product[]
}

model Brand {
  id        Int       @id @default(autoincrement())
  name      String    @unique
  slug      String    @unique
  image     String?   
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  products  Product[]
}

model Banner {
  id        Int      @id @default(autoincrement())
  title     String
  subtitle  String?
  image     String   
  link      String?  @default("#")
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

enum ProductStatus {
  DRAFT
  ACTIVE
  SUSPENDED
}

model Product {
  id           Int           @id @default(autoincrement())
  vendorId     Int?          
  vendor       Vendor?       @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  categoryId   Int
  category     Category      @relation(fields: [categoryId], references: [id])
  brandId      Int?          
  brand        Brand?        @relation(fields: [brandId], references: [id], onDelete: SetNull)
  name         String
  slug         String        @unique
  description  String?       @db.Text
  price        Decimal       @db.Decimal(10, 2)
  comparePrice Decimal?      @db.Decimal(10, 2)
  sku          String        @unique
  stock        Int           @default(0)
  images       String        @db.Text 
  variants     String?       @db.Text 
  attributes   String?       @db.Text 
  offerText    String?       
  status       ProductStatus @default(DRAFT)
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  orderItems   OrderItem[]
}

enum OrderStatus {
  PENDING
  PAID
  SHIPPED
  DELIVERED
  CANCELLED
}

model Order {
  id              Int         @id @default(autoincrement())
  customerId      Int
  customer        User        @relation(fields: [customerId], references: [id])
  totalAmount     Decimal     @db.Decimal(10, 2)
  shippingAddress String      @db.Text
  status          OrderStatus @default(PENDING)
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  items           OrderItem[]
  transaction     Transaction?
}

model OrderItem {
  id         Int      @id @default(autoincrement())
  orderId    Int
  order      Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId  Int
  product    Product  @relation(fields: [productId], references: [id])
  vendorId   Int?     
  vendor     Vendor?  @relation(fields: [vendorId], references: [id])
  quantity   Int
  price      Decimal  @db.Decimal(10, 2)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}

enum TransactionStatus {
  PENDING
  SUCCESS
  FAILED
}

model Transaction {
  id            Int               @id @default(autoincrement())
  orderId       Int               @unique
  order         Order             @relation(fields: [orderId], references: [id], onDelete: Cascade)
  paymentId     String?           
  amount        Decimal           @db.Decimal(10, 2)
  status        TransactionStatus @default(PENDING)
  method        String
  createdAt     DateTime          @default(now())
  updatedAt     DateTime          @updatedAt
}

enum PayoutStatus {
  PENDING
  APPROVED
  REJECTED
}

model PayoutRequest {
  id              Int          @id @default(autoincrement())
  vendorId        Int
  vendor          Vendor       @relation(fields: [vendorId], references: [id], onDelete: Cascade)
  amount          Decimal      @db.Decimal(10, 2)
  status          PayoutStatus @default(PENDING)
  referenceNumber String?
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}
```

---

## 4. Server Actions API Specification

### A. Authentication & Sessions (`src/actions/auth.ts`)
*   `sendOtp(email: string)`
    *   **Description:** Generates a 6-digit OTP code, stores it in `OtpVerification` model (valid for 10 minutes), and sends it to user's mail via SMTP.
    *   **Returns:** `{ success: boolean, message?: string, error?: string }`
*   `verifyOtpAction(email: string, otp: string)`
    *   **Description:** Performs instant verification of OTP code without completing registration.
    *   **Returns:** `{ success: true } or { error: string }`
*   `userRegister(prevState: any, formData: FormData)`
    *   **Form inputs:** `name`, `email`, `phone`, `password`, `otp`
    *   **Description:** Verifies OTP and creates a `CUSTOMER` account, initializing encrypted passwords.
    *   **Returns:** `{ success: boolean, error?: string }`
*   `userLogin(prevState: any, formData: FormData)`
    *   **Form inputs:** `email`, `password`
    *   **Description:** Verifies password hashes and stores user session parameters inside cookie `user_session`.
    *   **Returns:** `{ success: boolean, error?: string }`
*   `userLogout()`
    *   **Description:** Completely clears active cookie session.
*   `getUserSession()`
    *   **Returns:** Decoded object containing `{ id: number, name: string, email: string, role: Role }` or `null`.
*   `adminLogin(prevState: any, formData: FormData)`
    *   **Form inputs:** `email`, `password`
    *   **Description:** Verifies admin credentials and sets a secure cookie `admin_session`.
    *   **Returns:** `{ success: true } or { error: string }`
*   `adminLogout()`
    *   **Description:** Clears active cookie session `admin_session`.
*   `getAdminSession()`
    *   **Returns:** Decoded object containing `{ id: number, email: string, name: string, role: Role }` or `null`.

### B. Category Management (`src/actions/category.ts`)
*   `createCategory(prevState: any, formData: FormData)` *(Note: Mismapped in previous docs as `createCategoryAction`)*
    *   **Form inputs:** `name`, `description`, `parentId` (optional), `image` (File)
    *   **Description:** Uploads file to Cloudinary and saves item inside category model.
    *   **Returns:** `{ success: true, message: string } or { error: string }`
*   `getTopLevelCategories()`
    *   **Description:** Fetches only top-level categories (where `parentId` is null) sorted by name.
    *   **Returns:** Array of category items.
*   `getAllCategories()`
    *   **Returns:** Structured list of all categories including parent mappings and subcategory counts.
*   `deleteCategoryAction(id: number)`
    *   **Description:** Deletes category from DB.
    *   **Returns:** `{ success: true, message: string } or { error: string }`

### C. Brand Management (`src/actions/brand.ts`)
*   `createBrandAction(prevState: any, formData: FormData)`
    *   **Form inputs:** `name`, `image` (optional File)
    *   **Returns:** `{ success: boolean, brand?: Brand, error?: string }`
*   `getAllBrands()`
    *   **Returns:** Array containing `{ id: number, name: string, slug: string }`.

### D. Banner Promos Management (`src/actions/banner.ts`)
*   `createBannerAction(prevState: any, formData: FormData)`
    *   **Form inputs:** `title`, `subtitle`, `link`, `image` (File)
    *   **Description:** Saves promo banner link configurations and uploads target visual asset to Cloudinary.
*   `getBanners()`
    *   **Returns:** Chronological list of all banners.
*   `getActiveBanners()`
    *   **Returns:** Filtered array of banners where `isActive: true`.
*   `toggleBannerStatusAction(id: number, currentStatus: boolean)`
    *   **Description:** Switches active status for customer homepage rendering.
*   `deleteBannerAction(id: number)`
    *   **Description:** Permanently deletes a promotional slider entry.

### E. Product Inventory Management (`src/actions/product.ts`)
*   `createProduct(prevState: any, formData: FormData)`
    *   **Form inputs:** `name`, `description`, `categoryId`, `brandId`, `price`, `comparePrice`, `sku`, `stock`, `variants` (JSON), `attributes` (JSON), `offerText` (optional String), `images` (FileList)
    *   **Description:** Uploads image gallery files to Cloudinary, generates search slugs, and inserts product data.
*   `updateProduct(productId: number, prevState: any, formData: FormData)`
    *   **Description:** Updates item details, stock counts, attributes, and appends new gallery files.
*   `getProductsList()`
    *   **Returns:** Maps product entries from DB to plain e-commerce JSON rows.
*   `getProductById(id: number)`
    *   **Returns:** Single product metadata details.
*   `deleteProductAction(id: number)`
    *   **Description:** Deletes a product from the database catalog and revalidates relevant paths.
    *   **Returns:** `{ success: boolean, message?: string, error?: string }`
*   `toggleProductStatusAction(id: number, currentStatus: ProductStatus)`
    *   **Description:** Toggles active states between `ACTIVE` ➔ `SUSPENDED` ➔ `DRAFT`.
*   `getVendorProducts()`
    *   **Returns:** Filtered products list matching the current vendor session ID.

### F. Vendor Actions & Platform Settings (`src/actions/vendor.ts`)
*   `registerVendor(prevState: any, formData: FormData)`
    *   **Form inputs:** `storeName`, `description`, `taxId`, `bankDetails`
    *   **Description:** Registers a user as a pending VENDOR, triggers an admin notification.
    *   **Returns:** `{ success: boolean, message?: string, error?: string }`
*   `getPendingVendors()`
    *   **Description:** Fetches all vendor profiles with `PENDING` status for admin approval.
    *   **Returns:** Array of vendor records.
*   `updateVendorStatus(vendorId: number, status: VendorStatus)` *(Note: Mismapped in previous docs as `toggleVendorStatusAction`)*
    *   **Description:** Approves or suspends vendor profile, adjusts user roles, and sends verification/approval emails.
    *   **Returns:** `{ success: boolean, message?: string, error?: string }`
*   `getPlatformStats()`
    *   **Description:** Calculates numbers of active/pending vendors, active products, and calculates total GMV + platform commission.
    *   **Returns:** Stats summary object.
*   `getSystemSettings()`
    *   **Description:** Fetches global configuration (Multi-Vendor vs. Single-Vendor toggle).
    *   **Returns:** System settings details.
*   `toggleSystemMode(isMultiVendor: boolean)`
    *   **Description:** Updates site operations mode in database.
    *   **Returns:** `{ success: true, message: string } or { error: string }`
*   `getSystemNotifications()`
    *   **Description:** Retrieves recent unread system alerts for admin dashboard.
    *   **Returns:** Array of notifications.
*   `markAllNotificationsAsRead()`
    *   **Description:** Updates all unread notifications to read state.
    *   **Returns:** `{ success: true } or { error: string }`
*   `getAllVendors()`
    *   **Description:** Lists all onboarding records (both active, pending and suspended) for administration auditing.
    *   **Returns:** Array of all vendor profiles.
*   `getApprovedVendors()`
    *   **Returns:** Lists all vendor merchant storefront profiles marked `APPROVED`.

---

## 5. Next Phase Roadmap
The following core commerce features are scheduled for development in the next sprint:

1.  **Order Placement & Split Item Routing:**
    *   *Path:* `/admin/orders` and `/vendor/dashboard/orders`
    *   *Workflow:* Customer checkout creates an `Order` entry. The system parses order items. If products belong to different vendors, the order is split-routed dynamically. Each vendor only views their respective items in their dashboard, while Admins view the master invoice details.
2.  **Wallet Balances & Payout Withdrawals:**
    *   *Path:* `/admin/payouts` and `/vendor/dashboard/payouts`
    *   *Workflow:* Vendors earn dynamic commissions on products. Withdrawals create a `PayoutRequest` in database for Admin approval.
3.  **Payment Gateway Integration:**
    *   *Workflow:* Replacing simulated alert gates with active Stripe or Razorpay checkout pages.
