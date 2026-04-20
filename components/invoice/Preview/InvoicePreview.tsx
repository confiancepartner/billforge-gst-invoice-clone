"use client";

import dynamic from "next/dynamic";
import { Button } from "../../ui/button";
import useInvoiceStore, { useSafeInvoiceTotals } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { InvoiceDoc } from "../Templates/Invoice";

export default function InvoicePreview() {
  const business = useInvoiceStore((state) => state.business);
  const client = useInvoiceStore((state) => state.client);
  const items = useInvoiceStore((state) => state.items);
  const invoiceNumber = useInvoiceStore((state) => state.invoiceNumber);
  const invoiceDate = useInvoiceStore((state) => state.invoiceDate);
  const totals = useSafeInvoiceTotals();

  const PDFViewer = dynamic(() => import("../../pdf/PDFViewerWrapper"), {
    ssr: false,
  });
  const PDFDownloadLink = dynamic(
    () => import("../../pdf/PDFDownloadLinkWrapper"),
    { ssr: false }
  );

  const safeInvoiceNumber = invoiceNumber.trim() || "draft";
  const safeClientName = client.name.trim().replace(/\s+/g, "-") || "client";

  return (
    <div className="flex h-full flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-md">
      <Button className="w-full sm:w-fit">
        <PDFDownloadLink
          document={
            <InvoiceDoc
              business={business}
              client={client}
              items={items}
              invoiceNumber={invoiceNumber}
              invoiceDate={formatDate(invoiceDate)}
              totals={totals}
            />
          }
          fileName={`invoice-${safeInvoiceNumber}-${safeClientName}.pdf`}
        >
          {({ loading }) => (loading ? "Preparing PDF..." : "Download PDF")}
        </PDFDownloadLink>
      </Button>

      <PDFViewer className="min-h-[620px] w-full flex-1 rounded-md border border-gray-200">
        <InvoiceDoc
          business={business}
          client={client}
          items={items}
          invoiceNumber={invoiceNumber}
          invoiceDate={formatDate(invoiceDate)}
          totals={totals}
        />
      </PDFViewer>
    </div>
  );
}
