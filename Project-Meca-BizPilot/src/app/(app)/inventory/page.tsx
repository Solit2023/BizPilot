"use client";

import { PageHeader, SkeletonPanel } from "@/components/ui";
import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import BarcodeScanner from "@/components/BarcodeScanner";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  sale_price_minor: number;
  cost_price_minor: number;
  currency: string;
  quantity_on_hand: number;
  reorder_level: number;
  target_stock_level: number;
  is_active: boolean;
};

type Business = {
  id: string;
  name: string;
  base_currency: string;
};

type StockMovement = {
  id: string;
  product_id: string;
  movement_type: string;
  quantity_delta: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "low" | "out">("all");
  const [saving, setSaving] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [unit, setUnit] = useState("piece");
  const [salePrice, setSalePrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");

  const [selectedProductId, setSelectedProductId] = useState("");
  const [direction, setDirection] = useState<"increase" | "decrease">("increase");
  const [adjustmentQuantity, setAdjustmentQuantity] = useState("");
  const [adjustmentNotes, setAdjustmentNotes] = useState("");
  const [adjustmentReference, setAdjustmentReference] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editSku, setEditSku] = useState("");
  const [editBarcode, setEditBarcode] = useState("");
  const [editSalePrice, setEditSalePrice] = useState("");
  const [editCostPrice, setEditCostPrice] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [editReorderLevel, setEditReorderLevel] = useState("");
  const [editTargetStock, setEditTargetStock] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [updatingProduct, setUpdatingProduct] = useState(false);

  const supabase = createClient();

  async function loadInventory() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please sign in to view inventory.");
      setLoading(false);
      return;
    }

    const { data: memberships, error: memberError } = await supabase
      .from("business_members")
      .select("business_id")
      .eq("user_id", user.id)
      .limit(1);

    if (memberError || !memberships?.length) {
      setError(memberError?.message || "No business workspace found.");
      setLoading(false);
      return;
    }

    const businessId = memberships[0].business_id;

    const { data: businessData, error: businessError } = await supabase
      .from("businesses")
      .select("id, name, base_currency")
      .eq("id", businessId)
      .single();

    if (businessError || !businessData) {
      setError(businessError?.message || "Could not load business.");
      setLoading(false);
      return;
    }

    setBusiness(businessData);

    const { data, error: productError } = await supabase
      .from("products")
      .select("*")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (productError) {
      setError(productError.message);
    } else {
      const loadedProducts = (data || []) as Product[];
      setProducts(loadedProducts);
      setSelectedProductId((current) =>
        current && loadedProducts.some((product) => product.id === current)
          ? current
          : loadedProducts[0]?.id || ""
      );
    }

    const { data: movementData, error: movementError } = await supabase
      .from("stock_movements")
      .select(
        "id, product_id, movement_type, quantity_delta, reference, notes, created_at"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (movementError) {
      setError((current) =>
        current
          ? `${current} Stock history: ${movementError.message}`
          : `Could not load stock history: ${movementError.message}`
      );
    } else {
      setMovements((movementData || []) as StockMovement[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadInventory();
    // The page loads the signed-in user's inventory once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!business) {
      setError("Business workspace not found.");
      return;
    }

    const values = [
      Number(salePrice),
      Number(costPrice),
      Number(quantity),
      Number(reorderLevel),
    ];

    if (
      values.some((value) => !Number.isFinite(value) || value < 0) ||
      !name.trim()
    ) {
      setError("Enter valid product details and non-negative numbers.");
      return;
    }

    const toMinorUnits = (value: number) => Math.round(value * 100);

    const cleanBarcode = barcode.trim();
    if (
      cleanBarcode &&
      products.some((p) => (p.barcode ?? "") === cleanBarcode)
    ) {
      setError("That barcode is already used by another product in this business. Barcodes must be unique — check the existing product or enter a different barcode.");
      return;
    }

    setSaving(true);

    const { data: newProductId, error: createError } = await supabase.rpc(
      "create_inventory_product",
      {
        p_business_id: business.id,
        p_name: name.trim(),
        p_sku: sku.trim() || null,
        p_description: null,
        p_unit: unit,
        p_sale_price_minor: toMinorUnits(values[0]),
        p_cost_price_minor: toMinorUnits(values[1]),
        p_currency: business.base_currency,
        p_quantity: values[2],
        p_reorder_level: values[3],
      }
    );

    if (createError) {
      setError(createError.message);
    } else if (cleanBarcode && newProductId) {
      // Barcode column is written directly (the RPC predates it); the
      // unique index is the backstop if two staff race the same code.
      const { error: barcodeError } = await supabase
        .from("products")
        .update({ barcode: cleanBarcode })
        .eq("id", newProductId as string)
        .eq("business_id", business.id);
      if (barcodeError) {
        setError(
          barcodeError.code === "23505"
            ? "Product was added, but that barcode is already used by another product. Open the product in the list and fix its barcode."
            : `Product was added, but saving its barcode failed: ${barcodeError.message}`,
        );
        await loadInventory();
      } else {
        setSuccess("Product added successfully.");
        setName("");
        setSku("");
        setBarcode("");
        setSalePrice("");
        setCostPrice("");
        setQuantity("0");
        setReorderLevel("0");
        await loadInventory();
      }
    } else {
      setSuccess("Product added successfully.");
      setName("");
      setSku("");
      setBarcode("");
      setSalePrice("");
      setCostPrice("");
      setQuantity("0");
      setReorderLevel("0");
      await loadInventory();
    }

    setSaving(false);
  }

  async function adjustStock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!business) {
      setError("Business workspace not found.");
      return;
    }

    const amount = Number(adjustmentQuantity);

    if (
      !selectedProductId ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      Math.abs(amount * 1000 - Math.round(amount * 1000)) > 1e-8
    ) {
      setError("Choose a product and enter a quantity greater than zero with up to 3 decimal places.");
      return;
    }

    if (direction === "decrease") {
      const product = products.find((p) => p.id === selectedProductId);
      if (product && amount > Number(product.quantity_on_hand)) {
        setError(
          `Cannot decrease by ${amount}: only ${product.quantity_on_hand} ${product.unit} in stock.`
        );
        return;
      }
    }

    setAdjusting(true);

    const { data, error: adjustmentError } = await supabase.rpc(
      "adjust_inventory_stock",
      {
        p_business_id: business.id,
        p_product_id: selectedProductId,
        p_direction: direction,
        p_quantity: amount,
        p_notes: adjustmentNotes.trim() || null,
        p_reference: adjustmentReference.trim() || null,
      }
    );

    if (adjustmentError) {
      setError(adjustmentError.message);
    } else {
      setSuccess(
        `Stock ${direction === "increase" ? "increased" : "decreased"} successfully. New quantity: ${data}`
      );
      setAdjustmentQuantity("");
      setAdjustmentNotes("");
      setAdjustmentReference("");
      await loadInventory();
    }

    setAdjusting(false);
  }

async function updateProductLevels(
  e: React.FormEvent<HTMLFormElement>
) {
  e.preventDefault();
  setError("");
  setSuccess("");

  if (!business || !editingProduct) {
    setError("Select a product to edit.");
    return;
  }

  const current = Number(editQuantity);
  const reorder = Number(editReorderLevel);
  const target = Number(editTargetStock);
  const salePrice = Number(editSalePrice);
  const costPrice = Number(editCostPrice);

  const values = [current, reorder, target];

  if (
    values.some(
      (value) =>
        !Number.isFinite(value) ||
        value < 0 ||
        Math.abs(value * 1000 - Math.round(value * 1000)) > 1e-8
    )
  ) {
    setError(
      "Enter valid non-negative quantities with up to 3 decimal places."
    );
    return;
  }

  if (
    !Number.isFinite(salePrice) ||
    !Number.isFinite(costPrice) ||
    salePrice < 0 ||
    costPrice < 0 ||
    Math.abs(salePrice * 100 - Math.round(salePrice * 100)) > 1e-8 ||
    Math.abs(costPrice * 100 - Math.round(costPrice * 100)) > 1e-8 ||
    !Number.isSafeInteger(Math.round(salePrice * 100)) ||
    !Number.isSafeInteger(Math.round(costPrice * 100))
  ) {
    setError(
      "Enter valid non-negative selling and buying prices with up to 2 decimal places."
    );
    return;
  }

  setUpdatingProduct(true);

  try {
    const { error: detailsError } = await supabase.rpc(
      "update_inventory_product_details",
      {
        p_business_id: business.id,
        p_product_id: editingProduct.id,
        p_sku: editSku.trim() || null,
        p_sale_price_minor: Math.round(salePrice * 100),
        p_cost_price_minor: Math.round(costPrice * 100),
      }
    );

    if (detailsError) {
      setError(detailsError.message);
      return;
    }

    const cleanEditBarcode = editBarcode.trim();
    if (
      cleanEditBarcode &&
      products.some(
        (p) => p.id !== editingProduct.id && (p.barcode ?? "") === cleanEditBarcode,
      )
    ) {
      setError("That barcode is already used by another product in this business. Barcodes must be unique.");
      return;
    }

    const { error: barcodeError } = await supabase
      .from("products")
      .update({ barcode: cleanEditBarcode || null })
      .eq("id", editingProduct.id)
      .eq("business_id", business.id);
    if (barcodeError) {
      setError(
        barcodeError.code === "23505"
          ? "That barcode is already used by another product in this business. Barcodes must be unique."
          : `Saving the barcode failed: ${barcodeError.message}`,
      );
      return;
    }

    const { error: levelsError } = await supabase.rpc(
      "update_inventory_product_levels",
      {
        p_business_id: business.id,
        p_product_id: editingProduct.id,
        p_quantity: current,
        p_reorder_level: reorder,
        p_target_stock_level: target,
        p_notes: editNotes.trim() || "Manual inventory update",
      }
    );

    if (levelsError) {
      setError(levelsError.message);
      return;
    }

    setSuccess(`${editingProduct.name} updated successfully.`);
    setEditingProduct(null);
    setEditSku("");
    setEditSalePrice("");
    setEditCostPrice("");
    setEditNotes("");

    await loadInventory();
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "An unexpected error occurred."
    );
  } finally {
    setUpdatingProduct(false);
  }
}


  const formatMoney = (minor: number, currency: string) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).format(minor / 100);

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  const lowStock = products.filter(
    (product) =>
      Number(product.quantity_on_hand) <= Number(product.reorder_level)
  ).length;

  const filteredProducts = products.filter((product) => {
    const term = productSearch.trim().toLowerCase();
    const matchesSearch =
      !term ||
      product.name.toLowerCase().includes(term) ||
      (product.sku ?? "").toLowerCase().includes(term) ||
      (product.barcode ?? "").toLowerCase().includes(term);
    const qty = Number(product.quantity_on_hand);
    const reorder = Number(product.reorder_level);
    const matchesFilter =
      stockFilter === "all" ||
      (stockFilter === "in" && qty > reorder) ||
      (stockFilter === "low" && qty > 0 && qty <= reorder) ||
      (stockFilter === "out" && qty <= 0);
    return matchesSearch && matchesFilter;
  });
    const restockSuggestions = products
    .filter(
      (product) =>
        Number(product.quantity_on_hand) <= Number(product.reorder_level) &&
        Number(product.target_stock_level) > Number(product.quantity_on_hand)
    )
    .map((product) => {
      const quantityToBuy =
        Number(product.target_stock_level) -
        Number(product.quantity_on_hand);

      const estimatedCost =
        quantityToBuy * (Number(product.cost_price_minor) / 100);

      return {
        ...product,
        quantityToBuy,
        estimatedCost,
      };
    });

  const totalRestockCost = restockSuggestions.reduce(
    (total, product) => total + product.estimatedCost,
    0
  );

  const productName = (productId: string) =>
    products.find((product) => product.id === productId)?.name ||
    "Product no longer active";

  return (
   <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Inventory" title="Inventory Management" subtitle={business?.name || "Your business"} />


        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 text-emerald-700 p-4 rounded-lg mb-5">
            {success}
          </div>
        )}


          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          <ScrollReveal delay={0}>
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
              <p className="text-xs sm:text-sm font-semibold text-emerald-700">
                Active products
              </p>
              <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730]">
                {products.length}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
              <p className="text-xs sm:text-sm font-semibold text-amber-700">
                Low-stock products
              </p>
              <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-amber-800">
                {lowStock}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.16}>
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-blue-300">
              <p className="text-xs sm:text-sm font-semibold text-blue-700">
                Business currency
              </p>
              <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730] break-words">
                {business?.base_currency || "—"}
              </p>
            </div>
          </ScrollReveal>
          </section>


        <ScrollReveal>
        <section className="bg-white border rounded-xl p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Low-stock alerts</h2>
              <p className="text-sm text-gray-500 mt-1">
                Products at or below their reorder level.
              </p>
            </div>
            <span className="rounded-full bg-amber-50 text-amber-800 px-3 py-1 text-sm font-semibold">
              {products.filter(
                (product) =>
                  Number(product.quantity_on_hand) <= Number(product.reorder_level)
              ).length} alerts
            </span>
          </div>

  {loading ? (
    <p className="text-gray-500">Checking stock levels...</p>
  ) : products.filter(
      (product) =>
        Number(product.quantity_on_hand) <= Number(product.reorder_level)
    ).length === 0 ? (
    <p className="rounded-lg bg-emerald-50 text-emerald-800 p-4">
      All products are above their reorder levels. No restocking is needed right now.
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-gray-500 border-b">
          <tr>
            <th className="py-3 pr-4">Product</th>
            <th className="py-3 pr-4">Current stock</th>
            <th className="py-3 pr-4">Reorder level</th>
            <th className="py-3 pr-4">Target stock</th>
            <th className="py-3 pr-4">Suggested restock</th>
            <th className="py-3 pr-4">Status</th>
          </tr>
        </thead>
        <tbody>
          {products
            .filter(
              (product) =>
                Number(product.quantity_on_hand) <= Number(product.reorder_level)
            )
            .map((product) => {
              const current = Number(product.quantity_on_hand);
              const reorder = Number(product.reorder_level);
              const target = Number(product.target_stock_level ?? 0);
              const restock = Math.max(0, target - current);
              const outOfStock = current <= 0;

              return (
                <tr key={product.id} className="border-b">
                  <td className="py-3 pr-4 font-medium">{product.name}</td>
                  <td className="py-3 pr-4">
                    {current} {product.unit}
                  </td>
                  <td className="py-3 pr-4">
                    {reorder} {product.unit}
                  </td>
                  <td className="py-3 pr-4">
                    {target} {product.unit}
                  </td>
                  <td className="py-3 pr-4">
                    {restock} {product.unit}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={
                      outOfStock
                        ? "rounded bg-red-50 px-2 py-1 text-red-700"
                        : "rounded bg-amber-50 px-2 py-1 text-amber-800"
                    }>
                      {outOfStock ? "Out of stock" : "Low stock"}
                    </span>
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  )}
</section>
        </ScrollReveal>

        <ScrollReveal>
        <section className="bg-white border rounded-xl p-6 mb-8">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Restock Suggestions</h2>
              <p className="text-sm text-gray-500 mt-1">
                Products that need replenishment to reach their target stock.
              </p>
              <Link
                href="/purchases"
                className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm text-sm sm:text-base font-semibold text-white transition hover:bg-brand-600"
              >
                Create a purchase to restock →
              </Link>
            </div>
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">
              {restockSuggestions.length} products
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">Products to restock</p>
              <p className="text-2xl font-bold mt-1">
                {restockSuggestions.length}
              </p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">Estimated purchase budget</p>
              <p className="text-2xl font-bold mt-1">
                {business
                  ? formatMoney(
                      Math.round(totalRestockCost * 100),
                      business.base_currency
                    )
                  : "—"}
              </p>
            </div>
          </div>

          {loading ? (
            <p className="text-gray-500">Calculating restock suggestions...</p>
          ) : restockSuggestions.length === 0 ? (
            <p className="bg-emerald-50 text-emerald-800 rounded-lg p-4">
              No restocking suggestions right now. Your products with configured
              targets are at their desired levels.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-gray-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Current stock</th>
                    <th className="py-3 pr-4">Target stock</th>
                    <th className="py-3 pr-4">Quantity to buy</th>
                    <th className="py-3 pr-4">Buying cost</th>
                    <th className="py-3 pr-4">Estimated cost</th>
                  </tr>
                </thead>
                <tbody>
                  {restockSuggestions.map((product) => (
                    <tr key={product.id} className="border-b">
                      <td className="py-3 pr-4 font-medium">
                        {product.name}
                      </td>
                      <td className="py-3 pr-4">
                        {product.quantity_on_hand} {product.unit}
                      </td>
                      <td className="py-3 pr-4">
                        {product.target_stock_level} {product.unit}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-blue-700">
                        {product.quantityToBuy} {product.unit}
                      </td>
                      <td className="py-3 pr-4">
                        {formatMoney(
                          product.cost_price_minor,
                          product.currency
                        )}
                      </td>
                      <td className="py-3 pr-4 font-semibold">
                        {formatMoney(
                          Math.round(product.estimatedCost * 100),
                          product.currency
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        </ScrollReveal>

        <ScrollReveal>
        <section className="bg-white border rounded-xl p-6 mb-8">
          <h2 className="text-lg sm:text-xl font-bold mb-5">Add a product</h2>

          <form
            onSubmit={addProduct}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <input
              required
              placeholder="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border rounded-lg p-3"
            />

            <input
              placeholder="SKU (optional)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="border rounded-lg p-3"
            />

            <div className="flex items-center gap-2">
              <input
                placeholder="Barcode (optional)"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="border rounded-lg p-3 w-full"
                aria-label="Barcode (optional)"
              />
              <BarcodeScanner label="Scan" onDetected={(code) => setBarcode(code)} />
            </div>

            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="border rounded-lg p-3 bg-white"
            >
              <option value="piece">Piece</option>
              <option value="pack">Pack</option>
              <option value="box">Box</option>
              <option value="kg">Kilogram</option>
              <option value="litre">Litre</option>
              <option value="metre">Metre</option>
            </select>

            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Selling price"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              className="border rounded-lg p-3"
            />

            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Buying cost"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className="border rounded-lg p-3"
            />

            <input
              required
              type="number"
              min="0"
              step="0.001"
              placeholder="Opening stock quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="border rounded-lg p-3"
            />

            <input
              required
              type="number"
              min="0"
              step="0.001"
              placeholder="Low-stock alert level"
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              className="border rounded-lg p-3"
            />

            <button
              disabled={saving || loading}
              className="md:col-span-2 bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
            >
              {saving ? "Saving product..." : "Add product"}
            </button>
          </form>

          <p className="text-xs text-gray-500 mt-3">
            Prices use your business currency. Enter normal amounts, for
            example 150.00, not minor units.
          </p>
        </section>
        </ScrollReveal>

        <ScrollReveal>
        <section className="bg-white border rounded-xl p-6 mb-8">
          <h2 className="text-lg sm:text-xl font-bold mb-2">Adjust stock</h2>
          <p className="text-sm text-gray-500 mb-5">
            Record stock received or stock removed. Every adjustment is saved
            in the movement history.
          </p>

          {products.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400">
              Add a product before making a stock adjustment.
            </p>
          ) : (
            <form
              onSubmit={adjustStock}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Product
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {product.quantity_on_hand} {product.unit} available
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Adjustment
                <select
                  value={direction}
                  onChange={(e) =>
                    setDirection(e.target.value as "increase" | "decrease")
                  }
                  className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                >
                  <option value="increase">Increase stock</option>
                  <option value="decrease">Decrease stock</option>
                </select>
              </label>

              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Quantity
                <input
                  required
                  type="number"
                  min="0.001"
                  step="0.001"
                  placeholder="e.g. 5"
                  value={adjustmentQuantity}
                  onChange={(e) => setAdjustmentQuantity(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                />
              </label>

              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Reference (optional)
                <input
                  value={adjustmentReference}
                  onChange={(e) => setAdjustmentReference(e.target.value)}
                  placeholder="e.g. Invoice or delivery number"
                  className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                />
              </label>

              <label className="text-sm font-medium text-slate-700 dark:text-slate-200 md:col-span-2">
                Reason / notes
                <textarea
                  value={adjustmentNotes}
                  onChange={(e) => setAdjustmentNotes(e.target.value)}
                  placeholder="e.g. New stock received, damaged goods, or stock count correction"
                  rows={3}
                  className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white dark:border-white/15 dark:bg-navy-900 dark:text-white"
                />
              </label>

              <button
                type="submit"
                disabled={adjusting || loading || !selectedProductId}
                className="md:col-span-2 bg-[#0B1730] hover:bg-slate-800 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
              >
                {adjusting ? "Saving adjustment..." : "Save stock adjustment"}
              </button>
            </form>
          )}
        </section>
        </ScrollReveal>
                {editingProduct && (
        <ScrollReveal>
          <section className="bg-white border rounded-xl p-6 mb-8">
            <h2 className="text-lg sm:text-xl font-bold mb-2">
              Edit product: {editingProduct.name}
            </h2>

            <p className="text-sm text-gray-500 mb-5">
              Update current stock, reorder level, and target stock level.
            </p>

            <form
              onSubmit={updateProductLevels}
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <label className="text-sm font-medium text-gray-700">
                SKU
                <input
                  type="text"
                  value={editSku}
                  onChange={(e) => setEditSku(e.target.value)}
                  placeholder="Enter product SKU"
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Barcode (unique in this business)
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={editBarcode}
                    onChange={(e) => setEditBarcode(e.target.value)}
                    placeholder="Leave blank for none"
                    className="w-full border rounded-lg p-3"
                  />
                  <BarcodeScanner label="Scan" onDetected={(code) => setEditBarcode(code)} />
                </div>
              </label>

              <label className="text-sm font-medium text-gray-700">
                Selling price ({editingProduct.currency})
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={editSalePrice}
                  onChange={(e) => setEditSalePrice(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Buying price ({editingProduct.currency})
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={editCostPrice}
                  onChange={(e) => setEditCostPrice(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Current stock ({editingProduct.unit})
                <input
                  required
                  type="number"
                  min="0"
                  step="0.001"
                  value={editQuantity}
                  onChange={(e) => setEditQuantity(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Reorder level ({editingProduct.unit})
                <input
                  required
                  type="number"
                  min="0"
                  step="0.001"
                  value={editReorderLevel}
                  onChange={(e) => setEditReorderLevel(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700 md:col-span-2">
                Target stock level ({editingProduct.unit})
                <input
                  required
                  type="number"
                  min="0"
                  step="0.001"
                  value={editTargetStock}
                  onChange={(e) => setEditTargetStock(e.target.value)}
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700 md:col-span-2">
                Reason for changes (optional)
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="e.g. Physical stock count correction"
                  className="mt-1 w-full border rounded-lg p-3"
                />
              </label>

              <button
                type="submit"
                disabled={updatingProduct}
                className="bg-[#10B981] hover:bg-emerald-600 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
              >
                {updatingProduct ? "Saving changes..." : "Save changes"}
              </button>

              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                disabled={updatingProduct}
                className="border rounded-lg p-3 font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
            </form>
          </section>
        </ScrollReveal>
        )}

        <ScrollReveal>
        <section className="bp-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-navy-900 dark:text-white">Product list</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Showing {filteredProducts.length} of {products.length}
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
            <div>
              <label htmlFor="inventory-search" className="bp-label">Search products</label>
              <input
                id="inventory-search"
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search by name or SKU…"
                className="bp-input"
              />
            </div>
            <div>
              <label htmlFor="inventory-stock-filter" className="bp-label">Stock status</label>
              <select
                id="inventory-stock-filter"
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as "all" | "in" | "low" | "out")}
                className="bp-input"
              >
                <option value="all">All products</option>
                <option value="in">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="mt-5"><SkeletonPanel rows={4} /></div>
          ) : products.length === 0 ? (
            <p className="mt-5 text-gray-500">
              No products yet. Add your first product above.
            </p>
          ) : filteredProducts.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-slate-50 px-4 py-8 text-center text-xs sm:text-xs sm:text-sm text-slate-500 dark:bg-white/5">
              No products match your search and filters. Try clearing them.
            </p>
          ) : (
            <>
            <div className="mt-5 space-y-3 lg:hidden">
              {filteredProducts.map((product) => {
                const isLow = Number(product.quantity_on_hand) <= Number(product.reorder_level);
                return (
                  <article key={product.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm sm:text-base font-semibold text-navy-900 dark:text-white">{product.name}</p>
                        <p className="text-xs text-slate-400">{product.sku || "No SKU"} · {product.quantity_on_hand} {product.unit} on hand</p>
                      </div>
                      <span className={`bp-chip shrink-0 ${isLow ? "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>
                        {isLow ? "Low stock" : "In stock"}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="text-xs sm:text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        Selling <span className="font-bold text-navy-900 dark:text-white">{formatMoney(product.sale_price_minor, product.currency)}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setEditSku(product.sku ?? ""); setEditBarcode(product.barcode ?? "");
                          setEditSalePrice(String(product.sale_price_minor / 100));
                          setEditCostPrice(String(product.cost_price_minor / 100));
                          setEditQuantity(String(product.quantity_on_hand));
                          setEditReorderLevel(String(product.reorder_level));
                          setEditTargetStock(String(product.target_stock_level ?? 0));
                          setEditNotes("");
                          setError("");
                          setSuccess("");
                        }}
                        className="bp-btn-secondary min-h-11 px-4"
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="overflow-x-auto mt-5 hidden lg:block">
              <table className="w-full text-sm text-left">
                <thead className="text-gray-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">SKU</th>
                    <th className="py-3 pr-4">Selling price</th>
                    <th className="py-3 pr-4">Buying cost</th>
                    <th className="py-3 pr-4">Stock</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const isLow =
                      Number(product.quantity_on_hand) <=
                      Number(product.reorder_level);

                    return (
                      <tr key={product.id} className="border-b">
                        <td className="py-4 pr-4 font-medium">
                          {product.name}
                        </td>
                        <td className="py-4 pr-4">{product.sku || "—"}</td>
                        <td className="py-4 pr-4">
                          {formatMoney(
                            product.sale_price_minor,
                            product.currency
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          {formatMoney(
                            product.cost_price_minor,
                            product.currency
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          {product.quantity_on_hand} {product.unit}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={
                              isLow
                                ? "text-amber-700 bg-amber-50 px-2 py-1 rounded"
                                : "text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                            }
                          >
                            {isLow ? "Low stock" : "In stock"}
                          </span>
                        </td>
                        <td className="py-4 pr-4">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setEditSku(product.sku ?? ""); setEditBarcode(product.barcode ?? "");
                              setEditSalePrice(String(product.sale_price_minor / 100));
                              setEditCostPrice(String(product.cost_price_minor / 100));
                              setEditQuantity(String(product.quantity_on_hand));
                              setEditReorderLevel(String(product.reorder_level));
                              setEditTargetStock(String(product.target_stock_level ?? 0));
                              setEditNotes("");
                              setError("");
                              setSuccess("");
                            }}
                            className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-100 font-medium"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
        </ScrollReveal>

        <ScrollReveal>
        <section className="bp-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-navy-900 dark:text-white">Stock movement history</h2>
              <p className="text-sm text-gray-500 mt-1">
                The 50 most recent movements for this business.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadInventory()}
              disabled={loading}
              className="border rounded-lg px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-gray-500">Loading stock history...</p>
          ) : movements.length === 0 ? (
            <p className="text-gray-500">No stock movements recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-gray-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4">Quantity change</th>
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => {
                    const delta = Number(movement.quantity_delta);
                    const isIncrease = delta > 0;

                    return (
                      <tr key={movement.id} className="border-b">
                        <td className="py-3 pr-4 whitespace-nowrap">
                          {formatDate(movement.created_at)}
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          {productName(movement.product_id)}
                        </td>
                        <td className="py-3 pr-4 capitalize">
                          {movement.movement_type}
                        </td>
                        <td
                          className={`py-3 pr-4 font-semibold ${
                            isIncrease ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          {isIncrease ? "+" : ""}
                          {delta}
                        </td>
                        <td className="py-3 pr-4">
                          {movement.reference || "—"}
                        </td>
                        <td className="py-3 pr-4">
                          {movement.notes || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        </ScrollReveal>
      </div>
  );
}
