"use client";

import type { InvoiceRecord, PurchaseRecord, ReportSummary } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ReportsModuleProps {
  reports: ReportSummary;
  invoices: InvoiceRecord[];
  purchases: PurchaseRecord[];
}

export default function ReportsModule({
  reports,
  invoices,
  purchases,
}: ReportsModuleProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-900">Reports</h2>
        <p className="mt-1 text-sm text-gray-500">
          Simple launch-ready reporting for revenue, purchases, and GST position.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          ["Invoices", String(reports.invoiceCount)],
          ["Purchases", String(reports.purchaseCount)],
          ["Total Sales", formatCurrency(reports.totalSales)],
          ["Total Purchases", formatCurrency(reports.totalPurchases)],
          ["Tax Collected", formatCurrency(reports.totalTaxCollected)],
          ["Tax Paid", formatCurrency(reports.totalTaxPaid)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="text-sm font-medium text-gray-500">{label}</div>
            <div className="mt-3 text-2xl font-bold text-gray-900">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">Invoice Register</h3>
          <div className="mt-4 space-y-3">
            {invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-gray-900">
                      {invoice.invoiceNumber}
                    </div>
                    <div className="text-sm text-gray-500">
                      {invoice.client.company || invoice.client.name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {formatCurrency(invoice.totals.total)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(invoice.invoiceDate)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">Purchase Register</h3>
          <div className="mt-4 space-y-3">
            {purchases.map((purchase) => (
              <div
                key={purchase.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-gray-900">
                      {purchase.purchaseNumber}
                    </div>
                    <div className="text-sm text-gray-500">
                      {purchase.vendor.company || purchase.vendor.name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {formatCurrency(purchase.totals.total)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(purchase.purchaseDate)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
