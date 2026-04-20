"use client";

import { useEffect, useMemo, useState } from "react";
import BusinessInfoForm from "@/components/forms/BusinessInfoForm";
import ClientInfoForm from "@/components/forms/ClientInfoForm";
import InvoiceSummary from "@/components/forms/InvoiceSummary";
import LineItemsTable from "@/components/forms/LineItemsTable";
import InvoicePreviewPanel from "@/components/invoice/InvoicePreviewPanel";
import type {
  BranchRecord,
  CompanyRecord,
  InvoiceRecord,
  InvoiceSavePayload,
} from "@/lib/types";
import {
  calculateTotals,
  createInvoiceDraft,
  formatCurrency,
  formatDate,
  recalculateItems,
} from "@/lib/utils";

interface InvoicesModuleProps {
  invoices: InvoiceRecord[];
  company: CompanyRecord | null;
  branch: BranchRecord | null;
  onSave: (payload: InvoiceSavePayload) => Promise<void>;
}

function toDraft(record: InvoiceRecord): InvoiceSavePayload {
  return {
    id: record.id,
    companyId: record.companyId,
    branchId: record.branchId,
    invoiceNumber: record.invoiceNumber,
    invoiceDate: record.invoiceDate,
    status: record.status,
    business: record.business,
    client: record.client,
    items: record.items,
    notes: record.notes,
  };
}

export default function InvoicesModule({
  invoices,
  company,
  branch,
  onSave,
}: InvoicesModuleProps) {
  const [draft, setDraft] = useState<InvoiceSavePayload>(() =>
    createInvoiceDraft(company, branch)
  );
  const [sameGst, setSameGst] = useState(true);
  const [globalGst, setGlobalGst] = useState(18);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft((current) => {
      if (!current.id) {
        return createInvoiceDraft(company, branch);
      }
      return {
        ...current,
        companyId: company?.id || current.companyId,
        branchId: branch?.id || null,
      };
    });
  }, [branch, company]);

  useEffect(() => {
    const uniqueTaxes = Array.from(new Set(draft.items.map((item) => item.gst)));
    if (uniqueTaxes.length <= 1) {
      setSameGst(true);
      setGlobalGst(uniqueTaxes[0] ?? 18);
    } else {
      setSameGst(false);
    }
  }, [draft.items]);

  const normalizedItems = useMemo(
    () => recalculateItems(draft.items),
    [draft.items]
  );
  const totals = useMemo(
    () => calculateTotals(normalizedItems),
    [normalizedItems]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">
              Invoice Workspace
            </h2>
            <p className="text-sm text-gray-500">
              Build and save GST invoices for the selected company and branch.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              className="form-input w-40"
              value={draft.status}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  status: event.target.value as InvoiceSavePayload["status"],
                })
              }
            >
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              className="btn btn-secondary"
              onClick={() => setDraft(createInvoiceDraft(company, branch))}
            >
              New Invoice
            </button>
            <button
              className="btn btn-primary"
              disabled={saving || !draft.companyId}
              onClick={async () => {
                setSaving(true);
                try {
                  await onSave({
                    ...draft,
                    branchId: draft.branchId || null,
                    items: normalizedItems,
                  });
                  setDraft(createInvoiceDraft(company, branch));
                } finally {
                  setSaving(false);
                }
              }}
            >
              {saving ? "Saving..." : draft.id ? "Update Invoice" : "Save Invoice"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <BusinessInfoForm
            business={draft.business}
            documentNumber={draft.invoiceNumber}
            documentDate={draft.invoiceDate}
            onBusinessChange={(business) => setDraft({ ...draft, business })}
            onMetaChange={(meta) =>
              setDraft({
                ...draft,
                invoiceNumber: meta.documentNumber ?? draft.invoiceNumber,
                invoiceDate: meta.documentDate ?? draft.invoiceDate,
              })
            }
          />
          <ClientInfoForm
            title="Client Information"
            value={draft.client}
            onChange={(client) => setDraft({ ...draft, client })}
          />
          <LineItemsTable
            items={normalizedItems}
            sameGst={sameGst}
            globalGst={globalGst}
            onChange={(items) => setDraft({ ...draft, items })}
            onSameGstChange={setSameGst}
            onGlobalGstChange={setGlobalGst}
          />
          <div className="notion-style">
            <label className="form-label" htmlFor="invoiceNotes">
              Notes
            </label>
            <textarea
              id="invoiceNotes"
              className="form-input min-h-24"
              value={draft.notes}
              onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
              placeholder="Optional notes or payment terms"
            />
          </div>
          <InvoiceSummary totals={totals} />
        </div>

        <div className="space-y-6">
          <InvoicePreviewPanel
            business={draft.business}
            client={draft.client}
            items={normalizedItems}
            documentNumber={draft.invoiceNumber}
            documentDate={draft.invoiceDate}
            totals={totals}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Saved Invoices</h3>
          <span className="text-sm text-gray-500">{invoices.length} records</span>
        </div>
        <div className="space-y-3">
          {invoices.map((invoice) => (
            <button
              key={invoice.id}
              onClick={() => setDraft(toDraft(invoice))}
              className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-left transition hover:border-gray-200 hover:bg-white"
            >
              <div>
                <div className="font-semibold text-gray-900">
                  {invoice.invoiceNumber}
                </div>
                <div className="text-sm text-gray-500">
                  {invoice.client.company || invoice.client.name} •{" "}
                  {formatDate(invoice.invoiceDate)}
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-gray-900">
                  {formatCurrency(invoice.totals.total)}
                </div>
                <div className="text-xs uppercase tracking-wide text-gray-500">
                  {invoice.status}
                </div>
              </div>
            </button>
          ))}
          {invoices.length === 0 ? (
            <p className="text-sm text-gray-500">
              No invoices saved yet for this selection.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
