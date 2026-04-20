"use client";

import type { InvoiceRecord, PurchaseRecord, ReportSummary } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OverviewModuleProps {
  reports: ReportSummary;
  invoices: InvoiceRecord[];
  purchases: PurchaseRecord[];
}

export default function OverviewModule({
  reports,
  invoices,
  purchases,
}: OverviewModuleProps) {
  const cards = [
    { label: "Sales", value: formatCurrency(reports.totalSales) },
    { label: "Purchases", value: formatCurrency(reports.totalPurchases) },
    { label: "Tax Collected", value: formatCurrency(reports.totalTaxCollected) },
    { label: "Net Tax Position", value: formatCurrency(reports.netTaxPosition) },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="text-sm font-medium text-gray-500">{card.label}</div>
            <div className="mt-3 text-2xl font-bold text-gray-900">
              {card.value}
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Recent Invoices</h3>
            <span className="text-sm text-gray-500">{invoices.length} records</span>
          </div>
          <div className="space-y-3">
            {invoices.slice(0, 5).map((invoice) => (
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
            {invoices.length === 0 ? (
              <p className="text-sm text-gray-500">No invoices yet.</p>
            ) : null}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Recent Purchases</h3>
            <span className="text-sm text-gray-500">{purchases.length} records</span>
          </div>
          <div className="space-y-3">
            {purchases.slice(0, 5).map((purchase) => (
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
            {purchases.length === 0 ? (
              <p className="text-sm text-gray-500">No purchases yet.</p>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
