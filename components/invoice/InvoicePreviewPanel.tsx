"use client";

import InvoicePreview from "./Preview/InvoicePreview";

export default function InvoicePreviewPanel() {
  return (
    <div className="sticky top-20 xl:h-[calc(100vh-7rem)]">
      <InvoicePreview />
    </div>
  );
}
