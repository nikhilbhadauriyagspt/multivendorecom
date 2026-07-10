"use client";

import React, { useState, useTransition, useRef, useMemo } from "react";
import { createCategory, deleteCategoryAction } from "@/actions/category";
import { 
  FolderPlus, 
  Folder, 
  Layers, 
  Image as ImageIcon, 
  Loader2, 
  Info, 
  CheckCircle,
  AlertCircle,
  Search,
  Filter,
  Trash2
} from "lucide-react";

interface TopCategory {
  id: number;
  name: string;
}

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: number | null;
  parentName: string | null;
  subCategoryCount: number;
}

interface CategoryDashboardProps {
  initialTopCategories: TopCategory[];
  initialAllCategories: CategoryRow[];
}

export default function CategoryDashboard({
  initialTopCategories,
  initialAllCategories
}: CategoryDashboardProps) {
  const [topCategories, setTopCategories] = useState<TopCategory[]>(initialTopCategories);
  const [allCategories, setAllCategories] = useState<CategoryRow[]>(initialAllCategories);
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("all"); // all, top, sub

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState("none");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Status state
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter Categories client-side
  const filteredCategories = useMemo(() => {
    return allCategories.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesLevel =
        selectedLevel === "all" ||
        (selectedLevel === "top" && !c.parentId) ||
        (selectedLevel === "sub" && c.parentId);

      return matchesSearch && matchesLevel;
    });
  }, [allCategories, searchQuery, selectedLevel]);

  // Handle file preview change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedFile(null);
      setImagePreview(null);
    }
  };

  // Submit Handler to create Category
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!name) {
      setErrorMsg("Please enter a category name.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("parentId", parentId);
      
      if (selectedFile) {
        formData.append("image", selectedFile);
      }

      const result = await createCategory(null, formData);

      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Category saved successfully!");
        
        // Reset inputs
        setName("");
        setDescription("");
        setParentId("none");
        setSelectedFile(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";

        // Reload page to refresh all server arrays
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    });
  };

  // Delete Category Action
  const handleDeleteCategory = (id: number) => {
    if (!confirm("Are you sure? Deleting a parent category will also delete all of its subcategories!")) return;
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Category deleted successfully.");
        
        // Instantly update local client list states
        setAllCategories(allCategories.filter((c) => c.id !== id && c.parentId !== id));
        setTopCategories(topCategories.filter((c) => c.id !== id));
      }
    });
  };

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      
      {/* Title Header */}
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Categories & Structure</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Define core business verticals, subcategories, and visual icons.</p>
      </div>

      {/* Grid: Form on Left, Catalog list on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 2xl:gap-8">
        
        {/* Form Column */}
        <div className="bg-white border border-slate-200/60 shadow-sm rounded-md p-6 h-fit space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <div className="p-1.5 rounded bg-indigo-50 text-indigo-600">
              <FolderPlus size={16} />
            </div>
            <h2 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Create New Vertical</h2>
          </div>

          {/* Feedback alerts */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-start gap-2">
              <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-start gap-2">
              <CheckCircle size={15} className="mt-0.5 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Category Name */}
            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Vertical Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. North Indian, Desserts"
                className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>

            {/* Parent Category Selection (for subcategories) */}
            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Hierarchy Level</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              >
                <option value="none">None (Create as Top-Level Category)</option>
                {topCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    Subcategory of: {c.name}
                  </option>
                ))}
              </select>
              <p className="text-[9px] 2xl:text-[10px] text-slate-400">Select parent category to create a nested sub-vertical.</p>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary explaining what kinds of products go here..."
                rows={3}
                className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>

            {/* Cloudinary Image Upload */}
            <div className="space-y-2">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Category Image (Cloudinary)</label>
              
              <div className="flex items-center gap-4">
                {/* Preview Thumbnail */}
                <div className="w-14 h-14 2xl:w-16 2xl:h-16 border border-slate-200 bg-slate-50 rounded-md flex items-center justify-center overflow-hidden flex-shrink-0">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={20} className="text-slate-400" />
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-[10px] 2xl:text-xs font-bold rounded-md transition cursor-pointer shadow-sm text-slate-700 bg-white"
                  >
                    Select File
                  </button>
                  <p className="text-[9px] text-slate-400">Supported formats: JPG, PNG, WEBP.</p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs 2xl:text-sm font-bold transition shadow-sm cursor-pointer mt-2"
            >
              {isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Saving details...
                </>
              ) : (
                "Save Category vertical"
              )}
            </button>
          </form>
        </div>

        {/* List Catalog Column (2 columns span) */}
        <div className="lg:col-span-2 bg-white border border-slate-200/60 shadow-sm rounded-md overflow-hidden relative">
          
          {/* Transition Loader overlay */}
          {isPending && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 transition">
              <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold bg-white px-4 py-2 border border-slate-200 rounded-md shadow-sm">
                <Loader2 size={14} className="animate-spin" />
                Updating Catalog...
              </div>
            </div>
          )}

          {/* Header info */}
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white">
            <div>
              <h2 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Vertical Layout Catalog</h2>
              <p className="text-slate-400 text-[10px] 2xl:text-xs mt-0.5">Overview of registered e-commerce structures.</p>
            </div>
            <span className="text-[10px] 2xl:text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded self-start sm:self-auto">
              {filteredCategories.length} Displayed
            </span>
          </div>

          {/* SEARCH & FILTERS BAR */}
          <div className="p-4 bg-slate-50 border-b border-slate-200/60 flex flex-col sm:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Search size={13} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category name or slug..."
                className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-4 py-1.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
              />
            </div>

            {/* Level Filter Dropdown */}
            <div className="relative w-full sm:w-44 flex items-center gap-1.5">
              <Filter size={12} className="text-slate-450 hidden xs:inline" />
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-md p-1.5 outline-none focus:border-indigo-500 transition"
              >
                <option value="all">All Levels</option>
                <option value="top">Top-Level Only</option>
                <option value="sub">Subcategories Only</option>
              </select>
            </div>
          </div>

          {/* List Content */}
          {filteredCategories.length > 0 ? (
            <div className="divide-y divide-slate-150 max-h-[600px] 2xl:max-h-[800px] overflow-y-auto">
              {filteredCategories.map((c) => (
                <div key={c.id} className="p-4 2xl:p-5 flex items-center gap-4 hover:bg-slate-50/40 transition">
                  {/* Category Image */}
                  <div className="w-10 h-10 2xl:w-12 2xl:h-12 border border-slate-200 bg-slate-100 rounded-md overflow-hidden flex-shrink-0 shadow-sm">
                    {c.image ? (
                      <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Folder size={16} />
                      </div>
                    )}
                  </div>

                  {/* Text Description */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs 2xl:text-sm text-slate-800">{c.name}</span>
                      <span className="text-[9px] 2xl:text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-slate-100 text-slate-500 font-mono">
                        {c.slug}
                      </span>

                      {/* Parent indicator badge */}
                      {c.parentName ? (
                        <span className="text-[9px] 2xl:text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 flex items-center gap-0.5">
                          <Layers size={10} />
                          Sub of {c.parentName}
                        </span>
                      ) : (
                        <span className="text-[9px] 2xl:text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-600 uppercase">
                          Top Level
                        </span>
                      )}
                    </div>

                    <p className="text-slate-400 text-[10px] 2xl:text-xs truncate pr-4">
                      {c.description || "No description provided."}
                    </p>
                  </div>

                  {/* Right hand side action and counts */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {/* Sub-verticals count */}
                    {!c.parentId && (
                      <span className="text-[9px] 2xl:text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-200/50 px-2 py-1 rounded hidden xs:inline">
                        {c.subCategoryCount} sub-categories
                      </span>
                    )}

                    {/* Delete Category Button */}
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-16 text-center select-none bg-white">
              <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3 shadow-sm">
                <Folder size={20} />
              </div>
              <h3 className="text-xs font-bold text-slate-700">No matching categories</h3>
              <p className="text-slate-400 text-[10px] mt-0.5">Adjust your search parameters or select a different hierarchy filter level.</p>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
