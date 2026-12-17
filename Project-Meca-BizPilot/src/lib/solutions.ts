export interface IndustrySolution {
  slug: string;
  name: string;
  tagline: string;
  intro: string;
  challenges: string[];
  workflows: { title: string; text: string }[];
  features: string[];
  useCases: string[];
  faqs: { question: string; answer: string }[];
}

export const INDUSTRY_SOLUTIONS: IndustrySolution[] = [
  {
    slug: "retail",
    name: "Retail Shops & Dukas",
    tagline: "Sell faster, never lose track of stock, and know exactly what the day made.",
    intro:
      "Retail lives at the counter: fast sales, small margins, and shelves that quietly empty. BizPilot keeps sales, stock, customers and money in one mobile-first workspace — so the notebook totals you used to calculate at night calculate themselves.",
    challenges: [
      "Sales written down and totalled later — errors spotted days too late",
      "Stockouts discovered when a customer asks, not before",
      "Customer credit remembered as 'he usually pays on Friday'",
      "No clear picture of profit, only of money taken",
    ],
    workflows: [
      {
        title: "Record sales at counter speed",
        text: "Tap products or search by name/SKU, record cash, M-Pesa, card or cheque, and let customer balances update automatically. No connection? Sales queue on the device and sync when you are back online.",
      },
      {
        title: "See stock move itself",
        text: "Every sale reduces stock; purchases increase it. Set a reorder level per product and low-stock warnings appear on your dashboard and notifications.",
      },
      {
        title: "Know the day's profit",
        text: "Reports separate revenue from cost of goods, gross profit and net profit after expenses — per period and per product, correctly grouped by currency.",
      },
    ],
    features: ["Sales with offline queue", "Inventory & low-stock alerts", "Customer balances & statements", "Expenses & cash flow", "Profit reports", "PDF invoices"],
    useCases: [
      "A neighbourhood duka records every sale on one phone shared at the counter, and checks low-stock warnings each morning before ordering.",
      "A mini-mart owner reviews end-of-day profit by product to spot which lines earn their shelf space.",
    ],
    faqs: [
      {
        question: "Does BizPilot work on a basic smartphone?",
        answer:
          "Yes — BizPilot is mobile-first and runs in the browser on phones, tablets and desktops, so there is nothing to install from an app store.",
      },
      {
        question: "Can I track credit customers?",
        answer:
          "Yes. Record a sale on credit, record payments against it later, and each customer shows a live outstanding balance with CSV/PDF statements you can share.",
      },
    ],
  },
  {
    slug: "wholesale",
    name: "Wholesale & Distribution",
    tagline: "Bulk sales, supplier records and customer balances — without the paper chase.",
    intro:
      "Wholesale runs on volume, credit and relationships. BizPilot gives you one record for bulk sales, purchases from suppliers, what customers owe you, and what you owe suppliers — instead of separate books that never quite agree.",
    challenges: [
      "Large orders and part-payments scattered across notebooks",
      "Supplier balances tracked from memory and loose receipts",
      "Stock received from suppliers never reconciled with what was ordered",
      "Chasing overdue customer balances without a clear list",
    ],
    workflows: [
      {
        title: "Bulk sales with part-payments",
        text: "Record multi-item sales, take a deposit or part-payment, and carry the balance on the customer's account until they settle.",
      },
      {
        title: "Purchases that feed stock",
        text: "Record stock purchases from suppliers against products; stock levels update as goods arrive, with full movement history.",
      },
      {
        title: "Both sides of the balance book",
        text: "Log supplier payments against purchases and customer payments against sales, then export statements for either side (CSV & PDF).",
      },
    ],
    features: ["Multi-item sales & purchases", "Supplier records & payments", "Customer balances & statements", "Stock movement history", "Cash-flow overview", "CSV/PDF exports"],
    useCases: [
      "A wholesale shop records a bulk order to a retailer, takes a deposit by bank transfer, and follows the remaining balance from the customer's statement.",
      "A distributor checks supplier balances before the week's buying round so cash flow never surprises them.",
    ],
    faqs: [
      {
        question: "Can BizPilot handle many products?",
        answer:
          "Yes — products carry SKUs, sale and cost prices, quantities and reorder levels, and stock movements record every purchase, sale and adjustment.",
      },
      {
        question: "Is there multi-branch stock?",
        answer:
          "Not today: BizPilot currently runs one workspace per business with one stock list. If you operate several branches, talk to us — multi-branch support is on our roadmap, and we would rather say so plainly.",
      },
    ],
  },
  {
    slug: "fashion",
    name: "Fashion & Apparel",
    tagline: "A tidy catalogue, honest stock counts and customer records for clothing businesses.",
    intro:
      "Fashion stock turns fast and sizes matter. BizPilot keeps a clear product catalogue with SKUs, sale and cost prices, and live quantities — so you know what is on the rail, what has sold, and what each line actually earned.",
    challenges: [
      "New arrivals mixed with slow movers in one long notebook list",
      "Not knowing which designs earn their space until stocktake",
      "Regular customers' preferences and balances kept in memory",
      "Invoices that look improvised when a boutique customer asks for one",
    ],
    workflows: [
      {
        title: "Catalogue with SKUs",
        text: "List every item with a name, SKU, sale price and cost price. Search at the counter by name or SKU while serving.",
      },
      {
        title: "Stock that keeps up",
        text: "Sales reduce quantities automatically; adjust manually when counts change, with the adjustment recorded in movement history.",
      },
      {
        title: "Customers worth remembering",
        text: "Keep customer records, credit balances and purchase history, then share a statement or invoice PDF when needed.",
      },
    ],
    features: ["Product catalogue & SKUs", "Sales & stock tracking", "Customer records & balances", "Invoices (PDF)", "Product profit reports", "Expenses & cash flow"],
    useCases: [
      "A boutique uses product profit reports to reorder the lines that sell profitably and discount the rest deliberately.",
      "A fashion retailer issues PDF invoices for corporate/uniform orders and tracks payments against them.",
    ],
    faqs: [
      {
        question: "Does BizPilot support sizes and colour variants?",
        answer:
          "BizPilot tracks each product as its own line with quantity, price and SKU — many fashion businesses list each size/colour as a separate product. Dedicated variant matrices are not built in today, and we won't pretend otherwise.",
      },
      {
        question: "Can I see which items make money?",
        answer:
          "Yes. Reports calculate revenue, cost of goods and margin per product (cost is snapshotted at the time of each sale), so slow movers and winners are easy to distinguish.",
      },
    ],
  },
  {
    slug: "electronics",
    name: "Electronics & Gadgets",
    tagline: "High-value stock, clear records, and invoices customers can keep.",
    intro:
      "Electronics businesses carry valuable, fast-moving stock where one wrong count hurts. BizPilot records every sale, purchase and payment against named products and SKUs, so high-value lines stay accounted for from supplier to customer.",
    challenges: [
      "Expensive items where a single miscount wipes out a week's margin",
      "Supplier purchases and customer credit in separate books",
      "Warranty or repair conversations with no purchase record to refer to",
      "Invoices built by hand for business customers",
    ],
    workflows: [
      {
        title: "Record high-value sales cleanly",
        text: "Multi-item sales with discounts, tax fields and part-payments — each line keeps its price and cost snapshot for profit reporting.",
      },
      {
        title: "Purchases from suppliers, tracked",
        text: "Record purchases against supplier records, update stock on arrival, and log supplier payments against each purchase.",
      },
      {
        title: "Professional paperwork",
        text: "Issue numbered PDF invoices, record payments against them, and export customer statements when a business buyer asks for records.",
      },
    ],
    features: ["Sales with cost snapshots", "Purchases & suppliers", "Invoices & invoice payments", "Stock movement history", "Customer & supplier statements", "Profit by product"],
    useCases: [
      "An electronics shop traces a phone's sale through its customer record and invoice when a warranty question comes up.",
      "A gadget retailer reconciles supplier payments against purchases before ordering the next consignment.",
    ],
    faqs: [
      {
        question: "Can I track individual serial numbers?",
        answer:
          "BizPilot records sales against products and SKUs, quantities and customer records. Serialised unit tracking is not a built-in feature today — keep serials in the product description or notes field if you record them, and tell us if serial tracking matters to you.",
      },
      {
        question: "Does BizPilot verify M-Pesa payments automatically?",
        answer:
          "No — M-Pesa is recorded as a payment method against sales and payments. Automated M-Pesa verification/reconciliation is not integrated today; see our Integrations page for the honest status list.",
      },
    ],
  },
  {
    slug: "online-businesses",
    name: "Online & Social Commerce Businesses",
    tagline: "Orders from WhatsApp, Instagram and your DMs — with proper records behind them.",
    intro:
      "Online sellers take orders everywhere: chat threads, calls, a web store. BizPilot gives those orders a proper home — product stock, customer records, invoices and payments — so 'sold' in a chat becomes 'recorded, paid and accounted for' in your books.",
    challenges: [
      "Orders scattered across chat apps with no single list",
      "Stock sold online but not deducted until someone remembers",
      "Customers asking for invoices you have to build from scratch",
      "No clear view of profit once delivery and running costs are counted",
    ],
    workflows: [
      {
        title: "Turn chats into recorded sales",
        text: "Create the order as a sale against products, attach the customer, and stock updates immediately — no double-selling the last unit.",
      },
      {
        title: "Invoice and get paid properly",
        text: "Issue a numbered PDF invoice, record M-Pesa, bank transfer or other payments against it, and track who has settled.",
      },
      {
        title: "Count the real costs",
        text: "Log delivery, packaging, data and platform costs as expenses, then read true profit in Reports instead of guessing from till balance.",
      },
    ],
    features: ["Sales & customer records", "Invoices & payment tracking", "Inventory with alerts", "Expenses (incl. delivery costs)", "Cash flow & profit reports", "CSV/PDF statements"],
    useCases: [
      "An Instagram boutique converts each DM order into a recorded sale, sends the PDF invoice, and tracks payment before dispatch.",
      "A WhatsApp seller checks weekly profit after delivery expenses to price delivery correctly.",
    ],
    faqs: [
      {
        question: "Does BizPilot integrate with my store or WhatsApp Business?",
        answer:
          "Not automatically today — orders are recorded manually, which suits most chat-based sellers. We publish an honest integrations status page rather than implying connections that do not exist yet.",
      },
      {
        question: "Can customers pay part now and the rest on delivery?",
        answer:
          "Yes: record the sale or invoice with a part-payment, carry the balance on the customer record, and record the remainder when it arrives.",
      },
    ],
  },
];

export function solutionBySlug(slug: string): IndustrySolution | undefined {
  return INDUSTRY_SOLUTIONS.find((s) => s.slug === slug);
}
