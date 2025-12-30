import React from "react";


const DocumentPDF = React.forwardRef(({ document }, ref) => {
  if (!document) return null;

  const {
    document_type = "",
    document_number = "",
    document_date = "",
    party_name = "",
    reference_number = "",
    document_lines = [],
    lines = [],
  } = document;

  const isInvoice = document_type === "INVOICE";

  // Support both shapes safely
  const rows = document_lines.length ? document_lines : lines;

  const safeTypeLabel =
    typeof document_type === "string"
      ? document_type.replace(/_/g, " ")
      : "";

  const totalAmount = isInvoice
    ? rows.reduce(
        (sum, l) =>
          sum +
          Number(l.quantity || 0) * Number(l.unit_price || 0),
        0
      )
    : 0;

  return (
    <div
      ref={ref}
      style={{
        width: "100%",
        maxWidth: "190mm",          // ✅ SAFE PRINT WIDTH
        padding: "16mm",            // ✅ PRINT-FRIENDLY PADDING
        boxSizing: "border-box",    // ✅ CRITICAL
        fontFamily: "Arial, Helvetica, sans-serif",
        color: "#000",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderBottom: "2px solid #000",
          marginBottom: 16,
          paddingBottom: 8,
        }}
      >
        <h2 style={{ margin: 0 }}>{safeTypeLabel}</h2>
        <div style={{ textAlign: "right", fontSize: 12 }}>
          <div><b>No:</b> {document_number}</div>
          <div><b>Date:</b> {document_date}</div>
        </div>
      </div>

      {/* META */}
      <div style={{ marginBottom: 16, fontSize: 12 }}>
        <div><b>Party:</b> {party_name || "—"}</div>
        {reference_number && (
          <div><b>Ref:</b> {reference_number}</div>
        )}
      </div>

      {/* TABLE */}
      <table
        width="100%"
        border="1"
        cellPadding="8"
        style={{
          borderCollapse: "collapse",
          fontSize: 12,
        }}
      >
        <thead>
          <tr>
            <th align="left">Product</th>
            <th align="right">Qty</th>
            <th align="left">Unit</th>

            {isInvoice && (
              <>
                <th align="right">Unit Price</th>
                <th align="right">Line Total</th>
              </>
            )}
          </tr>
        </thead>

        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={isInvoice ? 5 : 3} align="center">
                No items
              </td>
            </tr>
          )}

          {rows.map((l, i) => {
            const qty = Number(l.quantity) || 0;
            const unitPrice = Number(l.unit_price) || 0;
            const lineTotal = qty * unitPrice;

            const productName =
              l.product?.name ||
              l.products?.name ||
              "—";

            const productUnit =
              l.product?.unit ||
              l.products?.unit ||
              "—";

            return (
              <tr key={i}>
                <td>{productName}</td>
                <td align="right">{qty}</td>
                <td>{productUnit}</td>

                {isInvoice && (
                  <>
                    <td align="right">
                      ₹ {unitPrice.toFixed(2)}
                    </td>
                    <td align="right">
                      ₹ {lineTotal.toFixed(2)}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* TOTAL */}
      {isInvoice && (
        <div
          style={{
            marginTop: 16,
            textAlign: "right",
            fontSize: 14,
          }}
        >
          <b>Total: ₹ {totalAmount.toFixed(2)}</b>
        </div>
      )}

      {/* FOOTER */}
      <div
        style={{
          marginTop: 24,
          fontSize: 10,
          textAlign: "right",
          color: "#555",
        }}
      >
        Generated on {new Date().toLocaleString()}
      </div>
    </div>
  );
});

export default DocumentPDF;

