"use client";

/**
 * Interactive BizPilot demo.
 *
 * ISOLATION CONTRACT: this component must never import the Supabase client
 * or any (app) page, and must never persist demo transactions anywhere.
 * All state is in-memory sample data, clearly labelled, and resettable.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  Users,
  Wallet,
  BarChart3,
  RotateCcw,
  Plus,
  Minus,
  ArrowRight,
  TriangleAlert,
} from "lucide-react";

type DemoProduct = {
  id: string;
  name: string;
  sku: string;
  priceMinor: number;
  costMinor: number;
  qty: number;
  reorderLevel: number;
};

type DemoCustomer = { id: string; name: string; phone: string };

type DemoSaleItem = {
  productId: string;
  name: string;
  qty: number;
  priceMinor: number;
  costMinor: number;
};

type DemoSale = {
  id: string;
  customerId: string | null;
  items: DemoSaleItem[];
  totalMinor: number;
  paidMinor: number;
  method: string;
  label: string;
};

type DemoExpense = {
  id: string;
  category: string;
  description: string;
  amountMinor: number;
  method: string;
};

const money = (minor: number) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(
    minor / 100,
  );

function seedProducts(): DemoProduct[] {
  return [
    { id: "p1", name: "Ugali flour 2kg", sku: "FLR-001", priceMinor: 14500, costMinor: 11000, qty: 42, reorderLevel: 10 },
    { id: "p2", name: "Cooking oil 1L", sku: "OIL-002", priceMinor: 28000, costMinor: 22000, qty: 18, reorderLevel: 8 },
    { id: "p3", name: "Sugar 1kg", sku: "SUG-003", priceMinor: 16000, costMinor: 12500, qty: 6, reorderLevel: 10 },
    { id: "p4", name: "Tea leaves 250g", sku: "TEA-004", priceMinor: 21000, costMinor: 16500, qty: 25, reorderLevel: 6 },
  ];
}

function seedCustomers(): DemoCustomer[] {
  return [
    { id: "c1", name: "Amina Otieno", phone: "0712 000 001" },
    { id: "c2", name: "Baraka Chemutai", phone: "0733 000 002" },
  ];
}

function seedSales(): DemoSale[] {
  return [
    {
      id: "s-seed-1",
      customerId: "c1",
      items: [{ productId: "p2", name: "Cooking oil 1L", qty: 2, priceMinor: 28000, costMinor: 22000 }],
      totalMinor: 56000,
      paidMinor: 56000,
      method: "M-Pesa",
      label: "Sample sale · paid in full",
    },
    {
      id: "s-seed-2",
      customerId: null,
      items: [{ productId: "p1", name: "Ugali flour 2kg", qty: 1, priceMinor: 14500, costMinor: 11000 }],
      totalMinor: 14500,
      paidMinor: 14500,
      method: "Cash",
      label: "Sample walk-in sale",
    },
  ];
}

function seedExpenses(): DemoExpense[] {
  return [
    { id: "e-seed-1", category: "Transport", description: "Sample stock run to wholesaler", amountMinor: 150000, method: "Cash" },
    { id: "e-seed-2", category: "Airtime & data", description: "Sample monthly airtime", amountMinor: 30000, method: "M-Pesa" },
  ];
}

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "sales", label: "Sales", icon: ShoppingCart },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "expenses", label: "Expenses", icon: Receipt },
  { id: "customers", label: "Customers", icon: Users },
  { id: "cashflow", label: "Cashflow", icon: Wallet },
  { id: "reports", label: "Reports", icon: BarChart3 },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function DemoExperience() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const [products, setProducts] = useState<DemoProduct[]>(seedProducts);
  const [customers, setCustomers] = useState<DemoCustomer[]>(seedCustomers);
  const [sales, setSales] = useState<DemoSale[]>(seedSales);
  const [expenses, setExpenses] = useState<DemoExpense[]>(seedExpenses);
  const [notice, setNotice] = useState("");

  // Sale form
  const [saleProductId, setSaleProductId] = useState("p1");
  const [saleQty, setSaleQty] = useState(1);
  const [saleCustomerId, setSaleCustomerId] = useState("");
  const [saleMethod, setSaleMethod] = useState("M-Pesa");
  const [saleOnCredit, setSaleOnCredit] = useState(false);

  // Product form
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductQty, setNewProductQty] = useState("");

  // Expense form
  const [expenseCategory, setExpenseCategory] = useState("Rent");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseMethod, setExpenseMethod] = useState("Cash");

  // Customer form
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");

  const totals = useMemo(() => {
    const revenueMinor = sales.reduce((sum, s) => sum + s.totalMinor, 0);
    const paidMinor = sales.reduce((sum, s) => sum + s.paidMinor, 0);
    const cogsMinor = sales.reduce(
      (sum, s) => sum + s.items.reduce((inner, item) => inner + item.qty * item.costMinor, 0),
      0,
    );
    const expensesMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);
    const outstandingMinor = revenueMinor - paidMinor;
    const grossProfitMinor = revenueMinor - cogsMinor;
    return {
      revenueMinor,
      paidMinor,
      cogsMinor,
      expensesMinor,
      outstandingMinor,
      grossProfitMinor,
      netProfitMinor: grossProfitMinor - expensesMinor,
      netCashMinor: paidMinor - expensesMinor,
    };
  }, [sales, expenses]);

  const lowStock = products.filter((p) => p.qty <= p.reorderLevel);

  const customerBalances = useMemo(() => {
    return customers.map((customer) => {
      const balanceMinor = sales
        .filter((s) => s.customerId === customer.id)
        .reduce((sum, s) => sum + (s.totalMinor - s.paidMinor), 0);
      const purchasesMinor = sales
        .filter((s) => s.customerId === customer.id)
        .reduce((sum, s) => sum + s.totalMinor, 0);
      return { customer, balanceMinor, purchasesMinor };
    });
  }, [customers, sales]);

  const bestSeller = useMemo(() => {
    const byProduct = new Map<string, { name: string; qty: number; revenueMinor: number }>();
    for (const sale of sales) {
      for (const item of sale.items) {
        const existing = byProduct.get(item.productId) ?? { name: item.name, qty: 0, revenueMinor: 0 };
        existing.qty += item.qty;
        existing.revenueMinor += item.qty * item.priceMinor;
        byProduct.set(item.productId, existing);
      }
    }
    return [...byProduct.values()].sort((a, b) => b.qty - a.qty)[0] ?? null;
  }, [sales]);

  function resetDemo() {
    setProducts(seedProducts());
    setCustomers(seedCustomers());
    setSales(seedSales());
    setExpenses(seedExpenses());
    setSaleProductId("p1");
    setSaleQty(1);
    setSaleCustomerId("");
    setSaleOnCredit(false);
    setNewProductName("");
    setNewProductPrice("");
    setNewProductQty("");
    setExpenseDescription("");
    setExpenseAmount("");
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNotice("Demo reset to its original sample data.");
  }

  function recordSale() {
    const product = products.find((p) => p.id === saleProductId);
    if (!product) return;
    const qty = Math.max(1, Math.floor(saleQty || 1));
    if (qty > product.qty) {
      setNotice(`Not enough sample stock for ${product.name} — only ${product.qty} available in the demo.`);
      return;
    }
    if (saleOnCredit && !saleCustomerId) {
      setNotice("Choose a sample customer to record a sale on credit, so the balance has somewhere to go.");
      return;
    }
    const totalMinor = qty * product.priceMinor;
    const sale: DemoSale = {
      id: `s-${Date.now()}`,
      customerId: saleCustomerId || null,
      items: [{ productId: product.id, name: product.name, qty, priceMinor: product.priceMinor, costMinor: product.costMinor }],
      totalMinor,
      paidMinor: saleOnCredit ? 0 : totalMinor,
      method: saleMethod,
      label: saleOnCredit ? "Sample sale on credit" : "Sample sale",
    };
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, qty: p.qty - qty } : p)));
    setSales((prev) => [sale, ...prev]);
    setNotice(
      saleOnCredit
        ? `Sample sale recorded on credit — ${money(totalMinor)} now outstanding for that customer.`
        : `Sample sale recorded — ${money(totalMinor)} via ${saleMethod}. Stock updated.`,
    );
  }

  function adjustStock(productId: string, delta: number) {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, qty: Math.max(0, p.qty + delta) } : p)),
    );
  }

  function addProduct() {
    const name = newProductName.trim();
    const price = Number(newProductPrice);
    const qty = Number(newProductQty);
    if (!name || !Number.isFinite(price) || price <= 0 || !Number.isFinite(qty) || qty < 0) {
      setNotice("Add a product name, a price above zero, and a starting quantity of zero or more.");
      return;
    }
    const product: DemoProduct = {
      id: `p-${Date.now()}`,
      name,
      sku: `DMO-${String(products.length + 1).padStart(3, "0")}`,
      priceMinor: Math.round(price * 100),
      costMinor: Math.round(price * 70),
      qty: Math.floor(qty),
      reorderLevel: 5,
    };
    setProducts((prev) => [...prev, product]);
    setNewProductName("");
    setNewProductPrice("");
    setNewProductQty("");
    setSaleProductId(product.id);
    setNotice(`Sample product “${name}” added to demo inventory.`);
  }

  function addExpense() {
    const amount = Number(expenseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("Enter a sample expense amount above zero.");
      return;
    }
    setExpenses((prev) => [
      {
        id: `e-${Date.now()}`,
        category: expenseCategory,
        description: expenseDescription.trim() || "Sample expense",
        amountMinor: Math.round(amount * 100),
        method: expenseMethod,
      },
      ...prev,
    ]);
    setExpenseAmount("");
    setExpenseDescription("");
    setNotice("Sample expense recorded — cashflow and reports updated.");
  }

  function addCustomer() {
    const name = newCustomerName.trim();
    if (!name) {
      setNotice("Enter a sample customer name.");
      return;
    }
    const customer: DemoCustomer = { id: `c-${Date.now()}`, name, phone: newCustomerPhone.trim() || "—" };
    setCustomers((prev) => [...prev, customer]);
    setNewCustomerName("");
    setNewCustomerPhone("");
    setNotice(`Sample customer “${name}” added.`);
  }

  const kpi = (label: string, value: string, note: string) => (
    <div className="bp-card p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1.5 text-xl font-bold text-navy-900 dark:text-white sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{note}</p>
    </div>
  );

  return (
    <div>
      {/* Sample-data banner */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-950/40" role="status">
        <p className="flex items-start gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Interactive demo with sample data only. Everything you do here stays in this browser tab —
            nothing is saved to a real BizPilot business, and resetting restores the original demo.
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={resetDemo} className="bp-btn-secondary min-h-10 px-4 py-2 text-sm">
            <RotateCcw size={15} className="mr-2" aria-hidden /> Reset demo
          </button>
          <Link href="/signup" className="bp-btn-primary min-h-10 px-4 py-2 text-sm">
            Create your free account <ArrowRight size={15} className="ml-2" aria-hidden />
          </Link>
        </div>
        {notice && <p className="mt-3 text-sm text-amber-900 dark:text-amber-100" role="status">{notice}</p>}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Demo sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-brand-500 text-white shadow-sm"
                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-600 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10"
            }`}
          >
            <t.icon size={16} aria-hidden /> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "dashboard" && (
          <div role="tabpanel" aria-label="Demo dashboard">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {kpi("Sample sales", money(totals.revenueMinor), `${sales.length} sample sales recorded`)}
              {kpi("Money received", money(totals.paidMinor), "Paid portion of sample sales")}
              {kpi("Sample expenses", money(totals.expensesMinor), `${expenses.length} sample expenses`)}
              {kpi("Outstanding", money(totals.outstandingMinor), "Owed by sample customers")}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="bp-card p-5">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white">Needs attention (sample)</h3>
                {lowStock.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">No sample stock is at or below its reorder level.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {lowStock.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-slate-700 dark:text-slate-200">{p.name}</span>
                        <span className="bp-chip bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                          {p.qty} left · reorder at {p.reorderLevel}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="bp-card p-5">
                <h3 className="text-sm font-bold text-navy-900 dark:text-white">Recent sample sales</h3>
                <ul className="mt-2 space-y-2">
                  {sales.slice(0, 4).map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-700 dark:text-slate-200">
                        {s.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                      </span>
                      <span className="shrink-0 font-medium text-navy-900 dark:text-white">{money(s.totalMinor)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  {bestSeller ? `Best-selling sample product: ${bestSeller.name} (${bestSeller.qty} sold).` : "Record a sample sale to see insights here."}
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "sales" && (
          <div role="tabpanel" aria-label="Demo sales">
            <div className="bp-card p-5 sm:p-6">
              <h3 className="text-base font-bold text-navy-900 dark:text-white">Record a sample sale</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="demo-sale-product" className="bp-label">Product</label>
                  <select id="demo-sale-product" className="bp-input" value={saleProductId} onChange={(e) => setSaleProductId(e.target.value)}>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {money(p.priceMinor)} ({p.qty} in sample stock)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="demo-sale-qty" className="bp-label">Quantity</label>
                  <input id="demo-sale-qty" type="number" min={1} className="bp-input" value={saleQty} onChange={(e) => setSaleQty(Number(e.target.value))} />
                </div>
                <div>
                  <label htmlFor="demo-sale-customer" className="bp-label">Customer (optional)</label>
                  <select id="demo-sale-customer" className="bp-input" value={saleCustomerId} onChange={(e) => setSaleCustomerId(e.target.value)}>
                    <option value="">Walk-in customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="demo-sale-method" className="bp-label">Payment method</label>
                  <select id="demo-sale-method" className="bp-input" value={saleMethod} onChange={(e) => setSaleMethod(e.target.value)} disabled={saleOnCredit}>
                    <option>M-Pesa</option>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Bank transfer</option>
                    <option>Cheque</option>
                  </select>
                </div>
              </div>
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input type="checkbox" checked={saleOnCredit} onChange={(e) => setSaleOnCredit(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
                Record on credit (customer pays later)
              </label>
              <button type="button" onClick={recordSale} className="bp-btn-primary mt-5">
                <ShoppingCart size={17} className="mr-2" aria-hidden /> Record sample sale
              </button>
            </div>
            <div className="bp-card mt-4 p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">Sample sales ({sales.length})</h3>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
                {sales.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-200">
                      {s.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {s.label} · {s.method}
                        {s.paidMinor < s.totalMinor ? ` · ${money(s.totalMinor - s.paidMinor)} outstanding` : " · paid in full"}
                      </span>
                    </span>
                    <span className="font-semibold text-navy-900 dark:text-white">{money(s.totalMinor)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "inventory" && (
          <div role="tabpanel" aria-label="Demo inventory">
            <div className="bp-card p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">Sample products</h3>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
                {products.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span className="text-sm">
                      <span className="font-medium text-navy-900 dark:text-white">{p.name}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        SKU {p.sku} · {money(p.priceMinor)} · reorder at {p.reorderLevel}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={`bp-chip ${p.qty <= p.reorderLevel ? "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>
                        {p.qty} in stock
                      </span>
                      <button type="button" onClick={() => adjustStock(p.id, -1)} aria-label={`Decrease sample stock of ${p.name}`} className="rounded-lg p-2 text-slate-500 ring-1 ring-slate-200 hover:text-brand-600 dark:ring-white/10">
                        <Minus size={15} aria-hidden />
                      </button>
                      <button type="button" onClick={() => adjustStock(p.id, 1)} aria-label={`Increase sample stock of ${p.name}`} className="rounded-lg p-2 text-slate-500 ring-1 ring-slate-200 hover:text-brand-600 dark:ring-white/10">
                        <Plus size={15} aria-hidden />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <form
              className="bp-card mt-4 p-5 sm:p-6"
              onSubmit={(e) => {
                e.preventDefault();
                addProduct();
              }}
            >
              <h3 className="text-base font-bold text-navy-900 dark:text-white">Add a sample product</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="demo-product-name" className="bp-label">Product name</label>
                  <input id="demo-product-name" className="bp-input" value={newProductName} onChange={(e) => setNewProductName(e.target.value)} placeholder="e.g. Maize meal 1kg" />
                </div>
                <div>
                  <label htmlFor="demo-product-price" className="bp-label">Sale price (KSh)</label>
                  <input id="demo-product-price" type="number" min={1} className="bp-input" value={newProductPrice} onChange={(e) => setNewProductPrice(e.target.value)} placeholder="e.g. 120" />
                </div>
                <div>
                  <label htmlFor="demo-product-qty" className="bp-label">Starting quantity</label>
                  <input id="demo-product-qty" type="number" min={0} className="bp-input" value={newProductQty} onChange={(e) => setNewProductQty(e.target.value)} placeholder="e.g. 20" />
                </div>
              </div>
              <button type="submit" className="bp-btn-primary mt-5">
                <Plus size={17} className="mr-2" aria-hidden /> Add sample product
              </button>
            </form>
          </div>
        )}

        {tab === "expenses" && (
          <div role="tabpanel" aria-label="Demo expenses">
            <form
              className="bp-card p-5 sm:p-6"
              onSubmit={(e) => {
                e.preventDefault();
                addExpense();
              }}
            >
              <h3 className="text-base font-bold text-navy-900 dark:text-white">Record a sample expense</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="demo-expense-category" className="bp-label">Category</label>
                  <select id="demo-expense-category" className="bp-input" value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value)}>
                    <option>Rent</option>
                    <option>Transport</option>
                    <option>Airtime &amp; data</option>
                    <option>Utilities</option>
                    <option>Wages</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="demo-expense-amount" className="bp-label">Amount (KSh)</label>
                  <input id="demo-expense-amount" type="number" min={1} className="bp-input" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} placeholder="e.g. 500" />
                </div>
                <div>
                  <label htmlFor="demo-expense-desc" className="bp-label">Description</label>
                  <input id="demo-expense-desc" className="bp-input" value={expenseDescription} onChange={(e) => setExpenseDescription(e.target.value)} placeholder="What was it for?" />
                </div>
                <div>
                  <label htmlFor="demo-expense-method" className="bp-label">Paid by</label>
                  <select id="demo-expense-method" className="bp-input" value={expenseMethod} onChange={(e) => setExpenseMethod(e.target.value)}>
                    <option>Cash</option>
                    <option>M-Pesa</option>
                    <option>Card</option>
                    <option>Bank transfer</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="bp-btn-primary mt-5">
                <Receipt size={17} className="mr-2" aria-hidden /> Record sample expense
              </button>
            </form>
            <div className="bp-card mt-4 p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">Sample expenses ({expenses.length}) · total {money(totals.expensesMinor)}</h3>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
                {expenses.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-200">
                      {e.category} — {e.description}
                      <span className="block text-xs text-slate-500 dark:text-slate-400">Paid by {e.method}</span>
                    </span>
                    <span className="font-semibold text-navy-900 dark:text-white">{money(e.amountMinor)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "customers" && (
          <div role="tabpanel" aria-label="Demo customers">
            <div className="bp-card p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">Sample customers</h3>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
                {customerBalances.map(({ customer, balanceMinor, purchasesMinor }) => (
                  <li key={customer.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="font-medium text-navy-900 dark:text-white">{customer.name}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {customer.phone} · sampled purchases {money(purchasesMinor)}
                      </span>
                    </span>
                    <span className={`bp-chip ${balanceMinor > 0 ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>
                      {balanceMinor > 0 ? `${money(balanceMinor)} outstanding` : "Settled"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <form
              className="bp-card mt-4 p-5 sm:p-6"
              onSubmit={(e) => {
                e.preventDefault();
                addCustomer();
              }}
            >
              <h3 className="text-base font-bold text-navy-900 dark:text-white">Add a sample customer</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="demo-customer-name" className="bp-label">Name</label>
                  <input id="demo-customer-name" className="bp-input" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="e.g. David Maina" />
                </div>
                <div>
                  <label htmlFor="demo-customer-phone" className="bp-label">Phone (optional)</label>
                  <input id="demo-customer-phone" className="bp-input" value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="07xx xxx xxx" />
                </div>
              </div>
              <button type="submit" className="bp-btn-primary mt-5">
                <Plus size={17} className="mr-2" aria-hidden /> Add sample customer
              </button>
            </form>
          </div>
        )}

        {tab === "cashflow" && (
          <div role="tabpanel" aria-label="Demo cashflow">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {kpi("Money in (sample)", money(totals.paidMinor), "Payments received on sample sales")}
              {kpi("Money out (sample)", money(totals.expensesMinor), "Sample expenses recorded")}
              {kpi("Net cash (sample)", money(totals.netCashMinor), "Money in minus money out")}
            </div>
            <div className="bp-card mt-4 p-5 sm:p-6" aria-hidden>
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">Sample cash flow shape</h3>
              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>Money in</span><span>{money(totals.paidMinor)}</span></div>
                  <div className="mt-1 h-3 rounded-full bg-slate-100 dark:bg-white/10">
                    <div className="h-3 rounded-full bg-brand-500" style={{ width: `${Math.min(100, totals.paidMinor / Math.max(1, Math.max(totals.paidMinor, totals.expensesMinor)) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>Money out</span><span>{money(totals.expensesMinor)}</span></div>
                  <div className="mt-1 h-3 rounded-full bg-slate-100 dark:bg-white/10">
                    <div className="h-3 rounded-full bg-blue-500" style={{ width: `${Math.min(100, totals.expensesMinor / Math.max(1, Math.max(totals.paidMinor, totals.expensesMinor)) * 100)}%` }} />
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Sample illustration based on the demo figures above — the real product shows dated cash-flow periods.
              </p>
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div role="tabpanel" aria-label="Demo reports">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {kpi("Sample revenue", money(totals.revenueMinor), "Total value of sample sales")}
              {kpi("Sample cost of goods", money(totals.cogsMinor), "Cost of items sold in demo")}
              {kpi("Sample gross profit", money(totals.grossProfitMinor), "Revenue minus cost of goods")}
              {kpi("Sample net profit", money(totals.netProfitMinor), "Gross profit minus sample expenses")}
            </div>
            <div className="bp-card mt-4 p-5">
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">What the real Reports screen adds</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                In BizPilot, Reports break revenue, cost of goods, gross profit, margins and net profit down
                by period and by product, grouped correctly by currency — because amounts in different
                currencies are never simply added together. Try the demo figures above: record a sale, add an
                expense, and watch gross vs net profit move separately. Revenue is never presented as profit.
              </p>
              {bestSeller && (
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">
                  Demo best seller so far: <strong>{bestSeller.name}</strong> — {bestSeller.qty} sold for {money(bestSeller.revenueMinor)}.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bp-card mt-8 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-navy-900 dark:text-white">Ready for your real numbers?</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Create a free account and add your own products — the demo data stays behind.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" className="bp-btn-primary">Start managing your business</Link>
          <Link href="/pricing" className="bp-btn-secondary">See pricing</Link>
        </div>
      </div>
    </div>
  );
}
