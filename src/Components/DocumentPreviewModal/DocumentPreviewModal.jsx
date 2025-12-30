import { createPortal } from "react-dom";
import { useRef } from "react";
import html2pdf from "html2pdf.js";
import DocumentPDF from "../DocumentPDF";

export default function DocumentPreviewModal({ documentData, onClose }) {
  if (!documentData) return null;

  const pdfRef = useRef();

  const isInvoice = documentData.document_type === "INVOICE";
  const lines = documentData.document_lines || [];
  const totalItems = lines.length;

  function downloadPDF() {
    html2pdf()
      .set({
        margin: 10,
        filename: `${documentData.document_number}.pdf`,
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(pdfRef.current)
      .save();
  }

  const invoiceTotal = isInvoice
    ? lines.reduce(
        (sum, l) =>
          sum +
          Number(l.quantity || 0) *
            Number(l.unit_price || 0),
        0
      )
    : 0;

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal wide"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="bold">Document Preview</h3>

        {/* HEADER */}
        <div className="card soft mb-2">
          <p><b>Type:</b> {documentData.document_type}</p>
          <p><b>No:</b> {documentData.document_number}</p>
          <p><b>Date:</b> {documentData.document_date}</p>
          <p><b>Party:</b> {documentData.party_name || "—"}</p>
          {documentData.reference_number && (
            <p><b>Ref:</b> {documentData.reference_number}</p>
          )}
        </div>

        {/* LINE ITEMS */}
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Qty</th>
              <th>Unit</th>

              {isInvoice ? (
                <>
                  <th>Unit Price</th>
                  <th>Line Total</th>
                </>
              ) : (
                <th>Impact</th>
              )}
            </tr>
          </thead>

          <tbody>
            {lines.map((l, i) => {
              const qty = Number(l.quantity) || 0;
              const unitPrice = Number(l.unit_price) || 0;
              const lineTotal = qty * unitPrice;

              return (
                <tr key={i}>
                  <td>{l.products?.name || "—"}</td>
                  <td>{qty}</td>
                  <td>{l.products?.unit || "—"}</td>

                  {isInvoice ? (
                    <>
                      <td>₹ {unitPrice.toFixed(2)}</td>
                      <td>₹ {lineTotal.toFixed(2)}</td>
                    </>
                  ) : (
                    <td>
                      {l.stock_direction === "IN" && "In"}
                      {l.stock_direction === "OUT" && "Out"}
                      {l.stock_direction === "NONE" && "—"}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* INVOICE TOTAL */}
        {isInvoice && (
          <div className="flex justify-end mt-2">
            <div className="card soft">
              <b>Total: ₹ {invoiceTotal.toFixed(2)}</b>
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="flex space-btw mt-2">
          <div className="muted">
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </div>

          <div className="flex gap-1">
            <button onClick={onClose}>Close</button>
            <button className="primary" onClick={downloadPDF}>
              Download PDF
            </button>
          </div>
        </div>
      </div>

      {/* HIDDEN PDF CONTENT */}
      <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
        <DocumentPDF ref={pdfRef} document={documentData} />
      </div>
    </div>,
    document.body
  );
}
