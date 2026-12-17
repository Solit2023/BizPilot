
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { confirmAction } from "@/lib/toast";
import { PageHeader } from "@/components/ui";
import jsPDF from "jspdf";

type Business = {
  id: string;
  name: string;
  base_currency: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
};

type Product = {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  sale_price_minor: number;
  currency: string;
};

type Invoice = {
  id: string;
  invoice_number: string;
  status: string;
  issued_at: string;
  due_at: string | null;
  currency: string;
  subtotal_minor: number;
  tax_minor: number;
  total_minor: number;
  amount_paid_minor: number;
  customer_id: string | null;
  notes: string | null;
};

type DraftItem = {
  product_id: string;
  description: string;
  quantity: number | "";
  unit_price_minor: number;
  currency: string;
};

type InvoiceLine = {
  id: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price_minor: number;
  line_total_minor: number;
};

type InvoicePayment = {
  id: string;
  invoice_id: string;
  amount_minor: number;
  currency: string;
  payment_date: string;
  payment_method: string;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

export default function InvoicesPage() {
  const supabase = createClient();

  const [business, setBusiness] = useState<Business | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState("all");
  const [invoiceStartDate, setInvoiceStartDate] = useState("");
  const [invoiceEndDate, setInvoiceEndDate] = useState("");
  const filteredInvoices = invoices.filter((invoice) => {
  const search = invoiceSearch.trim().toLowerCase();

  const customerName =
    customers.find((customer) => customer.id === invoice.customer_id)?.name || "";

  const matchesSearch =
    !search ||
    invoice.invoice_number.toLowerCase().includes(search) ||
    customerName.toLowerCase().includes(search);

  const matchesStatus =
    invoiceStatusFilter === "all" ||
    invoice.status === invoiceStatusFilter;

  const matchesStartDate =
    !invoiceStartDate || invoice.issued_at >= invoiceStartDate;

  const matchesEndDate =
    !invoiceEndDate || invoice.issued_at <= invoiceEndDate;

  return (
    matchesSearch &&
    matchesStatus &&
    matchesStartDate &&
    matchesEndDate
  );
});
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedInvoiceItems, setSelectedInvoiceItems] = useState<InvoiceLine[]>([]);
  const [loadingInvoiceDetails, setLoadingInvoiceDetails] = useState(false);
  const [invoicePayments, setInvoicePayments] = useState<InvoicePayment[]>([]);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [customerId, setCustomerId] = useState("");
  const [issuedAt, setIssuedAt] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [dueAt, setDueAt] = useState("");
  const [taxPercentage, setTaxPercentage] = useState("0");
  const [notes, setNotes] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);

  async function loadInvoiceData() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please sign in to access Invoices.");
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
      .select("id, name, base_currency, phone, email, address")
      .eq("id", businessId)
      .single();

    if (businessError || !businessData) {
      setError(businessError?.message || "Could not load business.");
      setLoading(false);
      return;
    }

    setBusiness(businessData);

    const { data: customerData, error: customerError } = await supabase
      .from("customers")
      .select("id, name, phone, email")
      .eq("business_id", businessId)
      .order("name");

    if (customerError) {
      setError(customerError.message);
      setLoading(false);
      return;
    }

    setCustomers((customerData || []) as Customer[]);

    const { data: productData, error: productError } = await supabase
      .from("products")
      .select("id, name, sku, unit, sale_price_minor, currency")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("name");

    if (productError) {
      setError(productError.message);
      setLoading(false);
      return;
    }

    setProducts((productData || []) as Product[]);

    const { data: invoiceData, error: invoiceError } = await supabase
      .from("invoices")
      .select(
        "id, invoice_number, status, issued_at, due_at, currency, subtotal_minor, tax_minor, total_minor, amount_paid_minor, customer_id, notes"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (invoiceError) {
      setError(invoiceError.message);
    } else {
      setInvoices((invoiceData || []) as Invoice[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadInvoiceData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openInvoiceDetails(invoice: Invoice) {
  setSelectedInvoice(invoice);
  setSelectedInvoiceItems([]);
  setLoadingInvoiceDetails(true);
  setError("");
  setInvoicePayments([]);
  setPaymentAmount("");
  setPaymentDate(new Date().toLocaleDateString("en-CA"));
  setPaymentMethod("cash");
  setPaymentReference("");
  setPaymentNotes("");

  const { data, error } = await supabase
    .from("invoice_items")
    .select(
      "id, product_id, description, quantity, unit_price_minor, line_total_minor"
    )
    .eq("invoice_id", invoice.id)
    .order("id");

  if (error) {
    setError(error.message);
  } else {
    setSelectedInvoiceItems((data || []) as InvoiceLine[]);
  }
  const { data: paymentData, error: paymentError } = await supabase
  .from("invoice_payments")
  .select(
    "id, invoice_id, amount_minor, currency, payment_date, payment_method, reference, notes, created_at"
  )
  .eq("invoice_id", invoice.id)
  .order("payment_date", { ascending: false });

if (paymentError) {
  setError(paymentError.message);
} else {
  setInvoicePayments((paymentData || []) as InvoicePayment[]);
}
  setLoadingInvoiceDetails(false);
} 

const formatMoney = (minor: number, currency: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(minor / 100);

  const invoiceCurrency =
    draftItems.length > 0
      ? draftItems[0].currency
      : business?.base_currency || "KES";

  const subtotalMinor = draftItems.reduce(
    (sum, item) =>
      sum + Math.round(Number(item.quantity) * item.unit_price_minor),
    0
  );

  const taxMinor = Math.round(
    subtotalMinor * (Number(taxPercentage) || 0) / 100
  );

  const totalMinor = subtotalMinor + taxMinor;

  const totalInvoices = invoices.length;

  const outstandingInvoices = invoices.filter(
    (invoice) =>
      Number(invoice.total_minor) -
        Number(invoice.amount_paid_minor) >
      0
  ).length;

  const paidInvoices = invoices.filter(
    (invoice) =>
      Number(invoice.amount_paid_minor) >=
      Number(invoice.total_minor)
  ).length;

  function addProduct(productId: string) {
    if (!productId) return;

    const product = products.find(
      (item) => item.id === productId
    );

    if (!product) return;

    if (
      draftItems.length > 0 &&
      draftItems[0].currency !== product.currency
    ) {
      setError(
        "You cannot mix different currencies in one invoice."
      );
      return;
    }

    setError("");

    setDraftItems((current) => [
      ...current,
      {
        product_id: product.id,
        description: product.name,
        quantity: 1,
        unit_price_minor: Number(product.sale_price_minor),
        currency: product.currency,
      },
    ]);
  }

  async function startEditingInvoice(invoice: Invoice) {
  setError("");
  setSuccess("");

  if (invoice.status !== "draft") {
    setError("Only draft invoices can be edited.");
    return;
  }

  if (Number(invoice.amount_paid_minor) > 0) {
    setError("Invoices with payments cannot be edited.");
    return;
  }

  const { data, error: itemsError } = await supabase
    .from("invoice_items")
    .select(
      "id, product_id, description, quantity, unit_price_minor, line_total_minor"
    )
    .eq("invoice_id", invoice.id);

  if (itemsError) {
    setError(itemsError.message);
    return;
  }

  if (!data || data.length === 0) {
    setError("This invoice has no items to edit.");
    return;
  }

  setEditingInvoiceId(invoice.id);
  setCustomerId(invoice.customer_id || "");
  setIssuedAt(invoice.issued_at);
  setDueAt(invoice.due_at || "");
  setTaxPercentage(
    invoice.subtotal_minor > 0
      ? ((Number(invoice.tax_minor) / Number(invoice.subtotal_minor)) * 100).toFixed(2)
      : "0"
  );
  setNotes(invoice.notes || "");

  setDraftItems(
    data.map((item) => ({
      product_id: item.product_id || "",
      description: item.description,
      quantity: Number(item.quantity),
      unit_price_minor: Number(item.unit_price_minor),
      currency: invoice.currency,
    }))
  );

  setSelectedInvoice(null);

  setSuccess(`Editing invoice ${invoice.invoice_number}.`);
}

  async function recordInvoicePayment() {
  if (!selectedInvoice || !business) {
    setError("Please select an invoice first.");
    return;
  }

  const amount = Number(paymentAmount);
  const amountMinor = Math.round(amount * 100);

  const balance =
    Number(selectedInvoice.total_minor) -
    Number(selectedInvoice.amount_paid_minor);

  if (!Number.isFinite(amount) || amountMinor <= 0) {
    setError("Enter a valid payment amount.");
    return;
  }

  if (amountMinor > balance) {
    setError("Payment cannot exceed the outstanding balance.");
    return;
  }

  if (!paymentDate || !paymentMethod) {
    setError("Please provide the payment date and method.");
    return;
  }

  setSavingPayment(true);
  setError("");
  setSuccess("");

  try {
    const { data, error: paymentError } = await supabase.rpc(
      "record_invoice_payment",
      {
        p_business_id: business.id,
        p_invoice_id: selectedInvoice.id,
        p_amount_minor: amountMinor,
        p_payment_date: paymentDate,
        p_payment_method: paymentMethod,
        p_reference: paymentReference || null,
        p_notes: paymentNotes || null,
      }
    );

    if (paymentError) {
      setError(paymentError.message);
      return;
    }

    if (!data) {
      setError("Payment was not confirmed. Please check the invoice.");
      return;
    }

    const updatedInvoice: Invoice = {
      ...selectedInvoice,
      amount_paid_minor: Number(data.amount_paid_minor),
      status: String(data.status),
    };

    setInvoices((current) =>
      current.map((invoice) =>
        invoice.id === updatedInvoice.id
          ? updatedInvoice
          : invoice
      )
    );

    await openInvoiceDetails(updatedInvoice);

    setSuccess("Payment recorded successfully.");
  } finally {
    setSavingPayment(false);
  }
}

async function updateInvoiceStatus(
  invoice: Invoice,
  newStatus: "sent" | "void"
) {
  if (!business) return;

  const confirmed = await confirmAction(
    newStatus === "sent"
      ? `Mark invoice ${invoice.invoice_number} as sent?`
      : `Void invoice ${invoice.invoice_number}? This action cannot be undone.`
  );

  if (!confirmed) return;

  setError("");
  setSuccess("");

  const { error: statusError } = await supabase.rpc(
    "update_invoice_status",
    {
      p_business_id: business.id,
      p_invoice_id: invoice.id,
      p_new_status: newStatus,
    }
  );

  if (statusError) {
    setError(statusError.message);
    return;
  }

  setSuccess(
    newStatus === "sent"
      ? "Invoice marked as sent."
      : "Invoice voided successfully."
  );

  await loadInvoiceData();

  if (selectedInvoice?.id === invoice.id) {
    setSelectedInvoice({
      ...invoice,
      status: newStatus,
    });
  }
}

  /**
   * Open WhatsApp with a ready-to-send invoice summary. This uses the
   * ordinary wa.me share link (the user picks the contact and sends it
   * themselves) — BizPilot does not connect to the WhatsApp Business API
   * and cannot attach the PDF automatically; download the PDF first if
   * you want to attach it in the chat.
   */
  function shareInvoiceOnWhatsApp(invoice: Invoice) {
    const customer = customers.find((item) => item.id === invoice.customer_id);
    const money = (amount: number) =>
      new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: invoice.currency,
      }).format(amount / 100);
    const total = Number(invoice.total_minor);
    const paid = Number(invoice.amount_paid_minor);
    const balance = total - paid;
    const lines = [
      `Hello${customer?.name ? ` ${customer.name}` : ""}, this is ${business?.name || "us"}.`,
      `Invoice ${invoice.invoice_number} — Total: ${money(total)}.`,
      balance <= 0
        ? "This invoice has been paid in full. Thank you!"
        : `Amount paid so far: ${money(paid)}. Balance due: ${money(balance)}.${invoice.due_at ? ` Due date: ${invoice.due_at}.` : ""}`,
      "Please keep this message as your payment reference. Karibu sana!",
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  function downloadInvoicePDF(invoice: Invoice) {
  const doc = new jsPDF();

  const customer = customers.find(
    (item) => item.id === invoice.customer_id
  );

  const items =
    invoice.id === selectedInvoice?.id
      ? selectedInvoiceItems
      : [];

  const money = (amount: number) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: invoice.currency,
    }).format(amount / 100);

  let y = 20;

  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("INVOICE", 20, y);

  y += 12;

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");

  doc.text(business?.name || "Business", 20, y);
  y += 7;

  if (business?.phone) {
    doc.text(`Phone: ${business.phone}`, 20, y);
    y += 7;
  }

  if (business?.email) {
    doc.text(`Email: ${business.email}`, 20, y);
    y += 7;
  }

  if (business?.address) {
    doc.text(`Address: ${business.address}`, 20, y);
    y += 7;
  }

  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text(`Invoice Number: ${invoice.invoice_number}`, 20, y);

  y += 7;
  doc.setFont("helvetica", "normal");
  doc.text(`Date Issued: ${invoice.issued_at}`, 20, y);

  y += 7;
  doc.text(`Due Date: ${invoice.due_at || "Not specified"}`, 20, y);

  y += 7;
  doc.text(`Status: ${invoice.status.replace("_", " ")}`, 20, y);

  y += 12;

  doc.setFont("helvetica", "bold");
  doc.text("Bill To:", 20, y);

  y += 7;
  doc.setFont("helvetica", "normal");
  doc.text(customer?.name || "Walk-in customer", 20, y);

  y += 7;

  if (customer?.phone) {
    doc.text(`Phone: ${customer.phone}`, 20, y);
    y += 7;
  }

  if (customer?.email) {
    doc.text(`Email: ${customer.email}`, 20, y);
    y += 7;
  }

  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text("Description", 20, y);
  doc.text("Qty", 105, y);
  doc.text("Unit Price", 125, y);
  doc.text("Total", 165, y);

  y += 3;
  doc.line(20, y, 190, y);
  y += 8;

  doc.setFont("helvetica", "normal");

  items.forEach((item) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    const description = doc.splitTextToSize(
      item.description,
      75
    );

    doc.text(description, 20, y);
    doc.text(String(item.quantity), 105, y);
    doc.text(money(Number(item.unit_price_minor)), 125, y);
    doc.text(money(Number(item.line_total_minor)), 165, y);

    y += Math.max(description.length * 6, 8);
  });

  y += 8;

  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  doc.line(110, y, 190, y);
  y += 9;

  doc.text(`Subtotal: ${money(Number(invoice.subtotal_minor))}`, 115, y);
  y += 8;

  doc.text(`Tax: ${money(Number(invoice.tax_minor))}`, 115, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text(`Total: ${money(Number(invoice.total_minor))}`, 115, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.text(`Paid: ${money(Number(invoice.amount_paid_minor))}`, 115, y);
  y += 8;

  const balance =
    Number(invoice.total_minor) -
    Number(invoice.amount_paid_minor);

  doc.setFont("helvetica", "bold");
  doc.text(`Balance: ${money(balance)}`, 115, y);

  y += 15;

  if (invoice.notes) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "normal");
    doc.text("Notes:", 20, y);
    y += 7;

    const notesLines = doc.splitTextToSize(invoice.notes, 170);
    doc.text(notesLines, 20, y);
  }

  doc.save(`${invoice.invoice_number}.pdf`);
}

  function updateItem(
    index: number,
    field: "quantity" | "unit_price_minor" | "description",
    value: string
  ) {
    setDraftItems((current) =>
      current.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        if (field === "quantity") {
          return {
            ...item,
            quantity: Number(value),
          };
        }

        if (field === "unit_price_minor") {
          return {
            ...item,
            unit_price_minor: Math.round(
              (Number(value) || 0) * 100
            ),
          };
        }

        return {
          ...item,
          description: value,
        };
      })
    );
  }

  function removeItem(index: number) {
    setDraftItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  async function createInvoice() {
    setError("");
    setSuccess("");

    if (!business) {
      setError("Business workspace is not available.");
      return;
    }

    if (draftItems.length === 0) {
      setError("Please add at least one product.");
      return;
    }

    if (
      draftItems.some(
        (item) =>
          !item.description.trim() ||
          !Number.isFinite(item.quantity) ||
          (item.quantity === "" || item.quantity <= 0) ||
          !Number.isFinite(item.unit_price_minor) ||
          item.unit_price_minor < 0
      )
    ) {
      setError(
        "Check your item descriptions, quantities and prices."
      );
      return;
    }

    if (!issuedAt) {
      setError("Please select an issue date.");
      return;
    }

    if (dueAt && dueAt < issuedAt) {
      setError("Due date cannot be earlier than issue date.");
      return;
    }

    const taxPercentValue = Number(taxPercentage);
    if (
      !Number.isFinite(taxPercentValue) ||
      taxPercentValue < 0 ||
      taxPercentValue > 100
    ) {
      setError("Tax percentage must be between 0 and 100.");
      return;
    }

    if (!Number.isFinite(taxMinor) || taxMinor < 0) {
      setError("Please enter a valid tax amount.");
      return;
    }

    setSaving(true);

    const subtotal = subtotalMinor;
    const total = subtotal + taxMinor;
    const currency = invoiceCurrency;

    if (editingInvoiceId) {
      const { error: updateError } = await supabase.rpc(
        "update_draft_invoice",
        {
          p_business_id: business.id,
          p_invoice_id: editingInvoiceId,
          p_customer_id: customerId || null,
          p_issued_at: issuedAt,
          p_due_at: dueAt || null,
          p_currency: currency,
          p_subtotal_minor: subtotal,
          p_tax_minor: taxMinor,
          p_total_minor: total,
          p_notes: notes.trim() || null,
          p_items: draftItems.map((item) => ({
            product_id: item.product_id || null,
            description: item.description.trim(),
            quantity: item.quantity,
            unit_price_minor: item.unit_price_minor,
          })),
        }
      );

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }

      setSuccess("Invoice updated successfully.");
      setEditingInvoiceId(null);
      setCustomerId("");
      setIssuedAt(new Date().toLocaleDateString("en-CA"));
      setDueAt("");
      setTaxPercentage("0");
      setNotes("");
      setDraftItems([]);

      await loadInvoiceData();

      setSaving(false);
      return;
    }

    const invoiceNumber = `INV-${Date.now()}`;

    // Single transactional RPC: header + items are created together, so a
    // failure can no longer leave an orphan draft invoice behind (the old
    // two-insert flow did exactly that whenever the items insert failed).
    const { error: invoiceError } = await supabase.rpc("create_invoice", {
      p_business_id: business.id,
      p_customer_id: customerId || null,
      p_invoice_number: invoiceNumber,
      p_issued_at: issuedAt,
      p_due_at: dueAt || null,
      p_currency: currency,
      p_tax_minor: taxMinor,
      p_notes: notes.trim() || null,
      p_items: draftItems.map((item) => ({
        product_id: item.product_id || null,
        description: item.description.trim(),
        quantity: item.quantity,
        unit_price_minor: item.unit_price_minor,
      })),
    });

    if (invoiceError) {
      setError(invoiceError.message || "Could not create invoice.");
      setSaving(false);
      return;
    }

    setSuccess(`Invoice ${invoiceNumber} created successfully.`);

    setCustomerId("");
    setIssuedAt(new Date().toLocaleDateString("en-CA"));
    setDueAt("");
    setTaxPercentage("0");
    setNotes("");
    setDraftItems([]);

    await loadInvoiceData();

    setSaving(false);
  }

  return (
   <div className="space-y-6">
        <PageHeader eyebrow="BizPilot / Invoices" title="Invoice Management" subtitle={business?.name || "Your business"} />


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

          <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-purple-300">
            <p className="text-xs sm:text-sm font-semibold text-purple-700">
              Total invoices
            </p>
            <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-[#0B1730]">
              {totalInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-300">
            <p className="text-xs sm:text-sm font-semibold text-emerald-700">
              Paid invoices
            </p>
            <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-emerald-800">
              {paidInvoices}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300">
            <p className="text-xs sm:text-sm font-semibold text-amber-700">
              Outstanding invoices
            </p>
            <p className="mt-2 sm:mt-3 text-xl sm:text-3xl font-bold text-amber-800">
              {outstandingInvoices}
            </p>
          </div>
          </section>


        <section className="bg-white border rounded-xl p-6 mb-8">
          <h2 className="text-lg sm:text-xl font-bold mb-5">
            <h2>
            {editingInvoiceId ? "Edit Invoice" : "Create Invoice"}
          </h2>
          </h2>

          {loading ? (
            <p className="text-gray-500">
              Loading invoice workspace...
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Customer
                  </label>

                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full border rounded-lg p-3"
                  >
                    <option value="">Walk-in / No customer</option>

                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Issue date
                  </label>

                  <input
                    type="date"
                    value={issuedAt}
                    onChange={(e) => setIssuedAt(e.target.value)}
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Due date
                  </label>

                  <input
                    type="date"
                    value={dueAt}
                    min={issuedAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Currency
                  </label>

                  <div className="w-full border rounded-lg p-3 bg-gray-50">
                    {invoiceCurrency}
                  </div>
                </div>

              </div>

              <div className="border-t pt-5 mb-5">
                <h3 className="font-semibold mb-3">
                  Invoice items
                </h3>

                <div className="flex flex-wrap gap-3 mb-5">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      addProduct(e.target.value);
                      e.target.value = "";
                    }}
                    className="flex-1 min-w-[220px] border rounded-lg p-3"
                  >
                    <option value="">Select a product to add</option>

                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} — {formatMoney(
                          Number(product.sale_price_minor),
                          product.currency
                        )}
                      </option>
                    ))}
                  </select>
                </div>

                {draftItems.length === 0 ? (
                  <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-lg">
                    No products added yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-gray-500 border-b">
                        <tr>
                          <th className="text-left py-3 pr-3">
                            Description
                          </th>
                          <th className="text-left py-3 pr-3">
                            Quantity
                          </th>
                          <th className="text-left py-3 pr-3">
                            Unit price
                          </th>
                          <th className="text-left py-3 pr-3">
                            Total
                          </th>
                          <th className="py-3">Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {draftItems.map((item, index) => (
                          <tr key={`${item.product_id}-${index}`} className="border-b">
                            <td className="py-3 pr-3 min-w-[180px]">
                              <input
                                value={item.description}
                                onChange={(e) =>
                                  updateItem(index, "description", e.target.value)
                                }
                                className="w-full border rounded p-2"
                              />
                            </td>

                            <td className="py-3 pr-3">
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(index, "quantity", e.target.value)
                                }
                                className="w-24 border rounded p-2"
                              />
                            </td>

                            <td className="py-3 pr-3">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unit_price_minor / 100}
                                onChange={(e) =>
                                  updateItem(index, "unit_price_minor", e.target.value)
                                }
                                className="w-28 border rounded p-2"
                              />
                            </td>

                            <td className="py-3 pr-3 whitespace-nowrap">
                              {formatMoney(
                                Math.round(Number(item.quantity) * item.unit_price_minor),
                                item.currency
                              )}
                            </td>

                            <td className="py-3 text-center">
                              <button
                                type="button"
                                onClick={() => removeItem(index)}
                                className="text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t pt-5">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    placeholder="Additional invoice notes..."
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="font-medium">
                      {formatMoney(subtotalMinor, invoiceCurrency)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Tax rate (%)
                    </label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      placeholder="e.g. 16"
                      value={taxPercentage}
                      onChange={(e) => setTaxPercentage(e.target.value)}
                      className="w-full border rounded-lg p-3"
                    />
                  </div>

                  <div className="flex justify-between border-t pt-3">
                    <span className="font-bold">Invoice total</span>
                    <span className="text-lg sm:text-xl font-bold text-emerald-700">
                      {formatMoney(totalMinor, invoiceCurrency)}
                    </span>
                  </div>
                </div>

              </div>

              <button
                type="button"
                onClick={() => void createInvoice()}
                disabled={saving || draftItems.length === 0}
                className="mt-6 bg-[#0B1730] text-white rounded-lg px-6 py-3 font-semibold hover:bg-[#16294B] disabled:opacity-50"
              >
                {editingInvoiceId ? "Save Changes" : "Create Invoice"}
              </button>
              {editingInvoiceId && (
              <button
                type="button"
                  onClick={() => {
                    setEditingInvoiceId(null);
                    setCustomerId("");
                    setIssuedAt(new Date().toLocaleDateString("en-CA"));
                    setDueAt("");
                    setTaxPercentage("0");
                    setNotes("");
                    setDraftItems([]);
                    setError("");
                    setSuccess("Editing cancelled.");
                  }}
                className="ml-3 bg-gray-200 text-gray-800 px-5 py-2 rounded-lg hover:bg-gray-300"
              >
                Cancel Editing
              </button>
            )}
            </>
          )}
        </section>

        <section className="bg-white border rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">
                Invoice history
              </h2>

              <div className="mt-4 mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Search invoice or customer..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="border rounded-lg px-3 py-2"
                />

                <select
                  value={invoiceStatusFilter}
                  onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                  className="border rounded-lg px-3 py-2"
                >
                  <option value="all">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="partially_paid">Partially Paid</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                  <option value="void">Void</option>
                </select>

                <input
                  type="date"
                  value={invoiceStartDate}
                  onChange={(e) => setInvoiceStartDate(e.target.value)}
                  className="border rounded-lg px-3 py-2"
                  aria-label="Start date"
                />

                <input
                  type="date"
                  value={invoiceEndDate}
                  onChange={(e) => setInvoiceEndDate(e.target.value)}
                  className="border rounded-lg px-3 py-2"
                  aria-label="End date"
                />
              </div>

              <p className="text-sm text-gray-500 mt-1">
                Your 50 most recent invoices.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadInvoiceData()}
              disabled={loading}
              className="border rounded-lg px-4 py-2 text-sm hover:bg-gray-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-gray-500">Loading invoices...</p>
          ) : invoices.length === 0 ? (
            <p className="text-gray-500">
              No invoices created yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-gray-500 border-b">
                  <tr>
                    <th className="py-3 pr-4">Invoice number</th>
                    <th className="py-3 pr-4">Date issued</th>
                    <th className="py-3 pr-4">Due date</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Paid</th>
                    <th className="py-3 pr-4">Balance</th>
                    <th className="py-3">Status</th>
                    <th className="py-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredInvoices.map((invoice) => {
                    const balance = Math.max(
                      0,
                      Number(invoice.total_minor) -
                        Number(invoice.amount_paid_minor)
                    );

                    return (
                      <tr key={invoice.id} className="border-b">
                        <td className="py-4 pr-4 font-semibold">
                          {invoice.invoice_number}
                        </td>

                        <td className="py-4 pr-4 whitespace-nowrap">
                          {new Date(invoice.issued_at).toLocaleDateString(undefined)}
                        </td>

                        <td className="py-4 pr-4 whitespace-nowrap">
                          {invoice.due_at
                            ? new Date(invoice.due_at).toLocaleDateString(undefined)
                            : "—"}
                        </td>

                        <td className="py-4 pr-4">
                          {formatMoney(invoice.total_minor, invoice.currency)}
                        </td>

                        <td className="py-4 pr-4">
                          {formatMoney(invoice.amount_paid_minor, invoice.currency)}
                        </td>

                        <td className="py-4 pr-4 font-semibold text-amber-700">
                          {formatMoney(balance, invoice.currency)}
                        </td>

                        <td className="py-4 capitalize">
                          {invoice.status.replace("_", " ")}
                        </td>

                        <td className="py-4">
                          <button
                            type="button"
                            onClick={() => void openInvoiceDetails(invoice)}
                            className="text-emerald-700 font-medium hover:underline"
                          >
                            View invoice
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedInvoice && (
        <section className="bg-white border rounded-xl p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Invoice Details</h2>
              <button
                type="button"
                onClick={() => downloadInvoicePDF(selectedInvoice)}
                disabled={loadingInvoiceDetails || selectedInvoiceItems.length === 0}
                className="mt-3 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => shareInvoiceOnWhatsApp(selectedInvoice)}
                className="mt-3 ml-3 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700"
                aria-label={`Share invoice ${selectedInvoice.invoice_number} on WhatsApp`}
              >
                Share on WhatsApp
              </button>
              <p className="mt-2 text-xs text-gray-500">
                Opens WhatsApp with the invoice summary ready to send — attach the PDF above if your customer needs it. BizPilot does not send messages automatically.
              </p>

              {selectedInvoice.status === "draft" &&
        Number(selectedInvoice.amount_paid_minor) === 0 && (
          <button
            type="button"
            onClick={() => void startEditingInvoice(selectedInvoice)}
            className="mt-3 ml-3 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Edit Invoice
          </button>
        )}

        {selectedInvoice.status === "draft" &&
        Number(selectedInvoice.amount_paid_minor) === 0 && (
          <button
            type="button"
            onClick={() => void updateInvoiceStatus(selectedInvoice, "sent")}
            className="mt-3 ml-3 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
          >
            Mark as Sent
          </button>
        )}

        {["draft", "sent", "overdue"].includes(selectedInvoice.status) &&
          Number(selectedInvoice.amount_paid_minor) === 0 && (
            <button
              type="button"
              onClick={() => void updateInvoiceStatus(selectedInvoice, "void")}
              className="mt-3 ml-3 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              Void Invoice
            </button>
          )}

        <p className="text-gray-500">
          {selectedInvoice.invoice_number}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setSelectedInvoice(null)}
        className="text-gray-600 hover:text-red-600"
      >
        Close
      </button>
    </div>

    {loadingInvoiceDetails ? (
      <p>Loading invoice details...</p>
    ) : (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <h3 className="font-semibold mb-2">Business</h3>
            <p>{business?.name}</p>
            <p>{business?.phone || "No phone provided"}</p>
            <p>{business?.email || "No email provided"}</p>
            <p>{business?.address || "No address provided"}</p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Customer</h3>
            <p>
              {customers.find(
                (customer) => customer.id === selectedInvoice.customer_id
              )?.name || "Walk-in customer"}
            </p>
            <p>
              {customers.find(
                (customer) => customer.id === selectedInvoice.customer_id
              )?.phone || ""}
            </p>
            <p>
              {customers.find(
                (customer) => customer.id === selectedInvoice.customer_id
              )?.email || ""}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <p className="text-gray-500 text-sm">Date issued</p>
            <p className="font-medium">{selectedInvoice.issued_at}</p>
          </div>

          <div>
            <p className="text-gray-500 text-sm">Due date</p>
            <p className="font-medium">
              {selectedInvoice.due_at || "Not specified"}
            </p>
          </div>

          <div>
            <p className="text-gray-500 text-sm">Status</p>
            <p className="font-medium capitalize">
              {selectedInvoice.status.replace("_", " ")}
            </p>
          </div>
        </div>

        <h3 className="font-semibold mb-3">Invoice Items</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-3 border text-left">Description</th>
                <th className="p-3 border">Quantity</th>
                <th className="p-3 border">Unit Price</th>
                <th className="p-3 border">Total</th>
              </tr>
            </thead>

            <tbody>
              {selectedInvoiceItems.map((item) => (
                <tr key={item.id}>
                  <td className="p-3 border">{item.description}</td>
                  <td className="p-3 border text-center">
                    {Number(item.quantity)}
                  </td>
                  <td className="p-3 border text-right">
                    {new Intl.NumberFormat(undefined, {
                      style: "currency",
                      currency: selectedInvoice.currency,
                    }).format(Number(item.unit_price_minor) / 100)}
                  </td>
                  <td className="p-3 border text-right">
                    {new Intl.NumberFormat(undefined, {
                      style: "currency",
                      currency: selectedInvoice.currency,
                    }).format(Number(item.line_total_minor) / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 ml-auto max-w-sm space-y-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: selectedInvoice.currency,
              }).format(Number(selectedInvoice.subtotal_minor) / 100)}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Tax</span>
            <span>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: selectedInvoice.currency,
              }).format(Number(selectedInvoice.tax_minor) / 100)}
            </span>
          </div>

          <div className="flex justify-between font-bold border-t pt-2">
            <span>Total</span>
            <span>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: selectedInvoice.currency,
              }).format(Number(selectedInvoice.total_minor) / 100)}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Amount paid</span>
            <span>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: selectedInvoice.currency,
              }).format(Number(selectedInvoice.amount_paid_minor) / 100)}
            </span>
          </div>

          <div className="flex justify-between font-semibold text-red-600">
            <span>Outstanding balance</span>
            <span>
              {new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: selectedInvoice.currency,
              }).format(
                (Number(selectedInvoice.total_minor) -
                  Number(selectedInvoice.amount_paid_minor)) / 100
              )}
            </span>
          </div>
        </div>

        <div className="mt-8 border-t pt-6">
  <h3 className="text-lg font-bold mb-4">Record Invoice Payment</h3>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div>
      <label className="block text-sm font-medium mb-1">
        Payment Amount ({selectedInvoice.currency})
      </label>
      <input
        type="number"
        min="0.01"
        step="0.01"
        value={paymentAmount}
        onChange={(e) => setPaymentAmount(e.target.value)}
        placeholder="Enter amount"
        className="w-full border rounded-lg p-2"
      />
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">
        Payment Date
      </label>
      <input
        type="date"
        value={paymentDate}
        onChange={(e) => setPaymentDate(e.target.value)}
        className="w-full border rounded-lg p-2"
      />
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">
        Payment Method
      </label>
      <select
        value={paymentMethod}
        onChange={(e) => setPaymentMethod(e.target.value)}
        className="w-full border rounded-lg p-2"
      >
        <option value="cash">Cash</option>
        <option value="mpesa">M-Pesa</option>
        <option value="bank_transfer">Bank Transfer</option>
        <option value="card">Card</option>
        <option value="cheque">Cheque</option>
        <option value="other">Other</option>
      </select>
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">
        Payment Reference (Optional)
      </label>
      <input
        type="text"
        value={paymentReference}
        onChange={(e) => setPaymentReference(e.target.value)}
        placeholder="e.g. M-Pesa transaction code"
        className="w-full border rounded-lg p-2"
      />
    </div>

    <div className="md:col-span-2">
      <label className="block text-sm font-medium mb-1">
        Payment Notes (Optional)
      </label>
      <textarea
        value={paymentNotes}
        onChange={(e) => setPaymentNotes(e.target.value)}
        placeholder="Additional payment information"
        className="w-full border rounded-lg p-2"
        rows={3}
      />
    </div>
  </div>

    <button
      type="button"
      onClick={() => void recordInvoicePayment()}
      disabled={
        savingPayment ||
        selectedInvoice.status === "paid" ||
        selectedInvoice.status === "void"
      }
      className="mt-4 bg-emerald-600 text-white px-5 py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
    >
      {savingPayment ? "Recording Payment..." : "Record Payment"}
    </button>

    {selectedInvoice.status === "paid" && (
      <p className="text-emerald-700 mt-2 text-sm">
        This invoice has been fully paid.
      </p>
    )}
  </div>

<div className="mt-8 border-t pt-6">
  <h3 className="text-lg font-bold mb-4">Payment History</h3>

  {invoicePayments.length === 0 ? (
    <p className="text-gray-500">No payments recorded yet.</p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-100">
            <th className="p-3 border text-left">Date</th>
            <th className="p-3 border">Amount</th>
            <th className="p-3 border">Method</th>
            <th className="p-3 border">Reference</th>
          </tr>
        </thead>
        <tbody>
          {invoicePayments.map((payment) => (
            <tr key={payment.id}>
              <td className="p-3 border">{payment.payment_date}</td>
              <td className="p-3 border text-right">
                {new Intl.NumberFormat(undefined, {
                  style: "currency",
                  currency: payment.currency,
                }).format(Number(payment.amount_minor) / 100)}
              </td>
              <td className="p-3 border capitalize">
                {payment.payment_method.replace("_", " ")}
              </td>
              <td className="p-3 border">
                {payment.reference || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>

        {selectedInvoice.notes && (
          <div className="mt-6">
            <h3 className="font-semibold mb-2">Notes</h3>
            <p className="text-gray-600">{selectedInvoice.notes}</p>
          </div>
        )}
      </>
    )}
  </section>
)}

      </div>
  );
}
