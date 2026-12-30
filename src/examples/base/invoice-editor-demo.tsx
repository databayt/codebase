"use client"

import { useParams } from "next/navigation"

import {
  Invoice,
  type InvoiceData,
  type PaymentResult,
  type SaveResult,
} from "@/registry/bases/base/blocks/invoice-editor/components/invoice-editor"

const TEXT = {
  en: {
    seller: { name: "Cedar Print Studio", details: "Unit 4, Orchard Yard\nTax number 100-200-300" },
    customer: { name: "Blue Kite Bakery", details: "8 Mill Lane\nAccounts desk" },
    lines: ["Menu boards, painted by hand", "Window lettering, per metre", "Delivery and fitting"],
    tax: "Sales tax",
    notes: "Please quote the invoice number with your transfer.",
  },
  ar: {
    seller: { name: "مرسم الأرز للطباعة", details: "الوحدة ٤، ساحة البستان\nالرقم الضريبي 100-200-300" },
    customer: { name: "مخبز الطائرة الزرقاء", details: "٨ شارع الطاحونة\nقسم الحسابات" },
    lines: ["لوحات قوائم مرسومة يدويًا", "كتابة على الواجهة، للمتر", "التوصيل والتركيب"],
    tax: "ضريبة المبيعات",
    notes: "يرجى ذكر رقم الفاتورة مع التحويل.",
  },
}

function demoInvoice(t: (typeof TEXT)["en"]): InvoiceData {
  const quantities = [3000, 4500, 1000]
  const prices = [8500, 2400, 6000]
  return {
    status: "draft",
    number: "",
    issueDate: "2026-03-02",
    dueDate: "2026-03-16",
    seller: t.seller,
    customer: t.customer,
    lines: t.lines.map((description, i) => ({
      id: `line-${i}`,
      description,
      quantity: quantities[i],
      unitPrice: prices[i],
    })),
    discount: 2000,
    taxes: [{ id: "tax", name: t.tax, rate: 1500 }],
    taxMode: "exclusive",
    notes: t.notes,
  }
}

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 700))

async function save(): Promise<SaveResult> {
  await wait()
  return { ok: true, id: "demo-invoice", number: "INV-0042" }
}

async function pay(): Promise<PaymentResult> {
  await wait()
  return { ok: true, id: `payment-${Date.now()}` }
}

export default function InvoiceDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"

  return (
    <Invoice
      invoice={demoInvoice(TEXT[lang])}
      currency="USD"
      timeZone="UTC"
      onSave={save}
      onRecordPayment={pay}
    />
  )
}
