"use client";

import React, { useState, useTransition, useMemo } from "react";
import { deleteProductAction, toggleProductStatusAction, bulkImportProductsAction } from "@/actions/product";
import { 
  Plus, 
  Package, 
  Eye, 
  Trash2, 
  Search, 
  Filter, 
  Layers, 
  ToggleLeft, 
  ToggleRight, 
  Loader2,
  CheckCircle,
  AlertCircle,
  ShieldAlert,
  Edit
} from "lucide-react";

interface ProductItem {
  id: number;
  name: string;
  slug: string;
  price: string;
  comparePrice: string | null;
  sku: string;
  stock: number;
  status: "ACTIVE" | "DRAFT" | "SUSPENDED";
  images: string[];
  categoryName: string;
  vendorName: string;
  createdAt: string;
}

interface ProductsListDashboardProps {
  initialProducts: ProductItem[];
  portalType?: "admin" | "vendor";
}

export default function ProductsListDashboard({ initialProducts, portalType = "admin" }: ProductsListDashboardProps) {
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [isPending, startTransition] = useTransition();

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        const lines = text.split("\n").map(line => line.trim()).filter(line => line.length > 0);
        if (lines.length <= 1) {
          setErrorMsg("The uploaded CSV file is empty or missing data rows.");
          return;
        }

        // Parse headers: name,sku,price,stock,category,description,image_url
        const headers = lines[0].toLowerCase().split(",").map(h => h.trim());
        const nameIdx = headers.indexOf("name");
        const skuIdx = headers.indexOf("sku");
        const priceIdx = headers.indexOf("price");
        const stockIdx = headers.indexOf("stock");
        const categoryIdx = headers.indexOf("category");
        const descIdx = headers.indexOf("description");
        const imgIdx = headers.indexOf("image_url");

        if (nameIdx === -1 || skuIdx === -1 || priceIdx === -1 || stockIdx === -1 || categoryIdx === -1) {
          setErrorMsg("CSV must contain headers: name, sku, price, stock, category");
          return;
        }

        const parsedProducts: any[] = [];
        for (let i = 1; i < lines.length; i++) {
          // Splitting by comma, accounting for possible quotes is good, but simple splitting is standard for now
          const cols = lines[i].split(",").map(c => c.replace(/(^"|"$)/g, "").trim());
          if (cols.length < 5) continue;

          parsedProducts.push({
            name: cols[nameIdx],
            sku: cols[skuIdx],
            price: parseFloat(cols[priceIdx]) || 0,
            stock: parseInt(cols[stockIdx], 10) || 0,
            categoryName: cols[categoryIdx],
            description: descIdx !== -1 ? cols[descIdx] : undefined,
            imageUrl: imgIdx !== -1 ? cols[imgIdx] : undefined,
          });
        }

        if (parsedProducts.length === 0) {
          setErrorMsg("No valid product rows parsed from CSV.");
          return;
        }

        startTransition(async () => {
          const res = await bulkImportProductsAction(parsedProducts);
          if (res.error) {
            setErrorMsg(res.error);
          } else if (res.success) {
            setSuccessMsg(res.message || "Bulk upload completed.");
            // Refresh list or trigger page reload
            setTimeout(() => window.location.reload(), 2000);
          }
        });
      } catch (err: any) {
        setErrorMsg("Failed to parse CSV file: " + (err.message || err));
      }
    };
    reader.readAsText(file);
  };

  // Extract unique categories from product list dynamically
  const categoriesList = useMemo(() => {
    const list = products.map((p) => p.categoryName);
    return Array.from(new Set(list));
  }, [products]);

  // Client-side filtering logic
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.vendorName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory =
        selectedCategory === "all" || p.categoryName === selectedCategory;
      
      const matchesStatus =
        selectedStatus === "all" || p.status === selectedStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, searchQuery, selectedCategory, selectedStatus]);

  // Handle Deletion from DB & UI
  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this product?")) return;
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await deleteProductAction(id);
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Product deleted.");
        // Instantly update local state
        setProducts(products.filter((p) => p.id !== id));
      }
    });
  };

  // Check portal prefix via prop
  const isVendor = portalType === "vendor";

  // Handle Status Toggle (ACTIVE <-> SUSPENDED)
  const handleToggleStatus = (id: number, currentStatus: "ACTIVE" | "DRAFT" | "SUSPENDED") => {
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await toggleProductStatusAction(id, currentStatus);
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Status updated.");
        
        // Instantly update local status in UI list
        setProducts(
          products.map((p) => {
            if (p.id === id) {
              const nextStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
              return { ...p, status: nextStatus };
            }
            return p;
          })
        );
      }
    });
  };



  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Upper bar: Title & Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div>
          <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Products Catalog</h1>
          <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Manage, search, and toggle product listings.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* CSV Import File Button */}
          <label className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded border border-slate-200 hover:bg-slate-50 bg-white text-slate-700 text-xs 2xl:text-sm font-bold shadow-sm transition cursor-pointer">
            {isPending ? (
              <Loader2 size={14} className="animate-spin text-[#007e6f]" />
            ) : (
              <Plus size={14} className="text-[#007e6f]" />
            )}
            Import CSV Catalog
            <input
              type="file"
              accept=".csv"
              onChange={handleCSVUpload}
              disabled={isPending}
              className="hidden"
            />
          </label>

          <a
            href={isVendor ? "/vendor/dashboard/products/add" : "/admin/products/add"}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs 2xl:text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <Plus size={14} />
            Add New Product
          </a>
        </div>
      </div>

      {/* Action status banners */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top-1 duration-150">
          <CheckCircle size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* FILTER & SEARCH PANEL (Premium Row layout) */}
      <div className="bg-white border border-slate-200/60 rounded-md p-4 shadow-sm flex flex-col md:flex-row items-center gap-3 select-none">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product name, SKU, or seller..."
            className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-4 py-2 outline-none focus:border-indigo-500 transition placeholder-slate-400"
          />
        </div>

        {/* Category filter */}
        <div className="relative w-full md:w-48 flex items-center gap-1.5">
          <Filter size={13} className="text-slate-400 hidden sm:inline" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full text-xs 2xl:text-sm text-slate-700 bg-white border border-slate-200 rounded-md p-2 outline-none focus:border-indigo-500 transition"
          >
            <option value="all">All Categories</option>
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Status filter */}
        <div className="relative w-full md:w-44">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full text-xs 2xl:text-sm text-slate-700 bg-white border border-slate-200 rounded-md p-2 outline-none focus:border-indigo-500 transition"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {/* LIST TABLE PANEL */}
      <div className="bg-white border border-slate-200/60 rounded-md shadow-sm overflow-hidden relative">
        {/* Loading Spinner overlay during database transitions */}
        {isPending && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 transition">
            <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold bg-white px-4 py-2 border border-slate-200 rounded-md shadow-sm">
              <Loader2 size={14} className="animate-spin" />
              Syncing Inventory...
            </div>
          </div>
        )}

        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Inventory List</span>
          <span className="text-[10px] 2xl:text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded">
            {filteredProducts.length} Items Displayed
          </span>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pl-6">Product Details</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Category</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">SKU Code</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Seller / Source</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Price (INR)</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Stock</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Status</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                    {/* Image + Name */}
                    <td className="p-4 pl-6 flex items-center gap-3">
                      <div className="w-10 h-10 2xl:w-12 2xl:h-12 border border-slate-200 bg-slate-100 rounded-md overflow-hidden flex-shrink-0 shadow-sm">
                        <img 
                          src={p.images[0]} 
                          alt={p.name} 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800 truncate block max-w-xs">{p.name}</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                          Listed: {(() => {
                            const d = new Date(p.createdAt);
                            const day = String(d.getDate()).padStart(2, "0");
                            const month = String(d.getMonth() + 1).padStart(2, "0");
                            const year = d.getFullYear();
                            return `${day}/${month}/${year}`;
                          })()}
                        </span>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="p-4">
                      <span className="text-slate-600 font-medium">{p.categoryName}</span>
                    </td>

                    {/* SKU */}
                    <td className="p-4">
                      <span className="font-mono text-slate-500 font-medium">{p.sku}</span>
                    </td>

                    {/* Seller */}
                    <td className="p-4">
                      <span className="text-slate-500 font-medium">{p.vendorName}</span>
                    </td>

                    {/* Price */}
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800">₹{parseFloat(p.price).toLocaleString("en-IN")}</span>
                        {p.comparePrice && (
                          <span className="text-[10px] text-slate-400 line-through">₹{parseFloat(p.comparePrice).toLocaleString("en-IN")}</span>
                        )}
                      </div>
                    </td>

                    {/* Stock */}
                    <td className="p-4">
                      {p.stock > 0 ? (
                        <div className="flex flex-col">
                          <span className="text-slate-800 font-semibold">{p.stock} Units</span>
                          {p.stock <= 5 && (
                            <span className="text-[9px] text-amber-600 font-bold uppercase mt-0.5 flex items-center gap-0.5">
                              <ShieldAlert size={10} /> Low
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                          Out of Stock
                        </span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="p-4">
                      <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                        p.status === "ACTIVE" 
                          ? "bg-emerald-50 text-emerald-700" 
                          : p.status === "DRAFT"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-rose-50 text-rose-700"
                      }`}>
                        {p.status}
                      </span>
                    </td>

                    {/* Action buttons (Working) */}
                    <td className="p-4 pr-6 text-right">
                      <div className="flex items-center justify-end gap-1">
                        
                        {/* Toggle Status Action */}
                        <button
                          onClick={() => handleToggleStatus(p.id, p.status)}
                          className={`p-1.5 rounded transition cursor-pointer ${
                            p.status === "ACTIVE"
                              ? "text-emerald-500 hover:bg-emerald-50"
                              : "text-slate-400 hover:bg-slate-100"
                          }`}
                          title={p.status === "ACTIVE" ? "Suspend Listing" : "Activate Listing"}
                        >
                          {p.status === "ACTIVE" ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                        </button>

                        <a 
                          href={isVendor ? `/vendor/dashboard/products/edit/${p.id}` : `/admin/products/edit/${p.id}`}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition cursor-pointer" 
                          title="Edit Info"
                        >
                          <Edit size={14} />
                        </a>
                        
                        {/* Delete Action */}
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete Listing"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-16 text-center select-none">
            <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3 shadow-sm">
              <Package size={20} />
            </div>
            <h3 className="text-xs font-bold text-slate-700">No matching products</h3>
            <p className="text-slate-400 text-[10px] mt-0.5">We couldn't find any products matching your current filters or search terms.</p>
          </div>
        )}
      </div>

    </div>
  );
}
