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

  // Support both shapes just in case
  const rows = document_lines.length ? document_lines : lines;

  return (
    <div ref={ref} style={{ padding: 24, fontFamily: "Arial", color: "#000" }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderBottom: "2px solid #000",
          marginBottom: 16,
        }}
      >
        <h2>{document_type.replace(/_/g, " ")}</h2>
        <div style={{ textAlign: "right" }}>
          <div><b>No:</b> {document_number}</div>
          <div><b>Date:</b> {document_date}</div>
        </div>
      </div>

      {/* META */}
      <div style={{ marginBottom: 16 }}>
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
        style={{ borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            <th align="left">Product</th>
            <th align="right">Qty</th>
            <th align="left">Unit</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan="3" align="center">
                No items
              </td>
            </tr>
          )}

          {rows.map((l, i) => (
            <tr key={i}>
              <td>{l.product?.name || "—"}</td>
              <td align="right">{l.quantity}</td>
              <td>{l.product?.unit || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* FOOTER */}
      <div style={{ marginTop: 24, fontSize: 12, textAlign: "right" }}>
        Generated on {new Date().toLocaleString()}
      </div>
    </div>
  );
});

export default DocumentPDF;
