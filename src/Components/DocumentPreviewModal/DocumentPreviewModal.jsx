import { createPortal } from "react-dom";
import { useRef } from "react";
import html2pdf from "html2pdf.js";
import DocumentPDF from "../DocumentPDF";


export default function DocumentPreviewModal({ documentData, onClose }) {
    console.log(
        "PREVIEW MODAL documentData:",
        JSON.stringify(documentData, null, 2)
    );

    if (!documentData) return null;

    const pdfRef = useRef();

    console.log("PREVIEW DOCUMENT DATA", documentData);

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
                            <th>Impact</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lines.map((l, i) => (
                            <tr key={i}>
                                <td>{l.product?.name || "—"}</td>
                                <td>{l.quantity}</td>
                                <td>{l.product?.unit || "—"}</td>
                                <td>
                                    {l.stock_direction === "IN" && "In"}
                                    {l.stock_direction === "OUT" && "Out"}
                                    {l.stock_direction === "NONE" && "—"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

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