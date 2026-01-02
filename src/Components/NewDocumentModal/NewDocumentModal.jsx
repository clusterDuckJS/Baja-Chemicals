import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DOCUMENT_TYPES } from "../../constants/documentTypes";
import { supabase } from "../../lib/supabase";
import "./new-document-modal.css";
import { LuTrash, LuTrash2 } from "react-icons/lu";

const DOCUMENT_RULES = {
    INVOICE: "OUT",
    DELIVERY_ORDER: "OUT",
    RECEIPT: "NONE",
    PURCHASE_ORDER: "NONE",
    STOCK_ADJUSTMENT: "MANUAL",
    CONSIGNMENT_NOTE: "OUT",
    INTERNAL_REQUEST: "OUT",
};

export default function NewDocumentModal({ onClose, onSuccess }) {
    /* ================= STEP ================= */
    const [step, setStep] = useState(1);

    /* ================= HEADER ================= */
    const [documentType, setDocumentType] = useState("INVOICE");
    const [documentDate, setDocumentDate] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [partyName, setPartyName] = useState("");
    const [referenceNumber, setReferenceNumber] = useState("");

    const isManualAdjustment = documentType === "STOCK_ADJUSTMENT";

    /* ================= LINES ================= */
    const [products, setProducts] = useState([]);
    const [saving, setSaving] = useState(false);

    const [lines, setLines] = useState([
        { product_id: "", quantity: "", direction: "IN", unit_price: "" },
    ]);


    /* ================= LOAD PRODUCTS ================= */
    useEffect(() => {
        loadProducts();
    }, []);

    async function loadProducts() {
        const { data, error } = await supabase
            .from("products")
            .select("id, name, code, unit, current_stock")
            .eq("is_active", true)
            .order("code");

        if (!error) setProducts(data || []);
    }

    /* ================= RESET LINES ON TYPE CHANGE ================= */
    useEffect(() => {
        setLines([{ product_id: "", quantity: "", direction: "IN" }]);
    }, [documentType]);

    /* ================= HELPERS ================= */
    const selectedProductIds = lines.map(l => l.product_id).filter(Boolean);

    function updateLine(index, field, value) {
        setLines(prev =>
            prev.map((l, i) =>
                i === index ? { ...l, [field]: value } : l
            )
        );
    }

    function addLine() {
        setLines(prev => [
            ...prev,
            { product_id: "", quantity: "", direction: "IN", unit_price: "" },
        ]);
    }


    function removeLine(index) {
        setLines(prev => prev.filter((_, i) => i !== index));
    }

    /* ================= VALIDATION ================= */
    const validLines = lines.filter(
        l => l.product_id && Number(l.quantity) > 0
    );

    const totalQty = validLines.reduce(
        (sum, l) => sum + Number(l.quantity),
        0
    );

    const canProceedStep1 = !!documentType;
    const canProceedStep2 = !!documentDate;
    const canProceedStep3 = validLines.length > 0;

    /* ================= STOCK VALIDATION (UX) ================= */
    const stockIssues =
        products.length === 0
            ? []
            : validLines
                .map(l => {
                    const p = products.find(x => x.id === l.product_id);
                    if (!p) return null;

                    const rule = DOCUMENT_RULES[documentType];
                    const direction =
                        rule === "MANUAL" ? l.direction : rule;

                    if (
                        direction === "OUT" &&
                        Number(l.quantity) > Number(p.current_stock)
                    ) {
                        return {
                            productName: p.name,
                            requested: Number(l.quantity),
                            available: Number(p.current_stock),
                        };
                    }

                    return null;
                })
                .filter(Boolean);

    const hasInsufficientStock = stockIssues.length > 0;

    /* ================= SAVE DOCUMENT ================= */
    async function handleSaveDocument() {
        try {
            setSaving(true);

            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                alert("Not authenticated");
                return;
            }

            const payload = {
                document_type: documentType,
                document_date: documentDate,
                party_name: partyName || "Internal",
                reference_number: referenceNumber || null,
                lines: validLines.map(l => ({
                    product_id: l.product_id,
                    quantity: Number(l.quantity),

                    // REQUIRED FOR INVOICE
                    ...(documentType === "INVOICE" && {
                        unit_price: Number(l.unit_price),
                    }),

                    // REQUIRED FOR MANUAL ADJUSTMENT
                    ...(isManualAdjustment && {
                        direction: l.direction,
                    }),
                })),

            };

            const res = await fetch(
                `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-document-and-move-stock`,
                {
                    method: "POST",
                    headers: {
                        authorization: `Bearer ${session.access_token}`,
                        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                }
            );

            if (!res.ok) {
                const text = await res.text();
                throw new Error(text);
            }

            await res.json();
            onSuccess();
            onClose();
        } catch (err) {
            console.error(err);
            alert(err.message || "Failed to save document");
        } finally {
            setSaving(false);
        }
    }

    /* ================= RENDER ================= */
    return createPortal(
        <div className="modal-backdrop new-doc" onClick={onClose}>
            <div className="modal wide" onClick={e => e.stopPropagation()}>
                <h3 className="bold">New Document</h3>

                {/* STEP 1 */}
                {step === 1 && (
                    <div className="new-doc step-1">
                        <h4>Select Document Type</h4>
                        <div className="tags-container">
                            {DOCUMENT_TYPES.map(t => (
                                <div
                                    key={t.value}
                                    className={`tag ${documentType === t.value ? "active" : ""}`}
                                    onClick={() => setDocumentType(t.value)}
                                >
                                    {t.label}
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end mt-2">
                            <button
                                className="primary"
                                disabled={!canProceedStep1}
                                onClick={() => setStep(2)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                    <div className="new-doc step-2">
                        <h4 className="mb-1">Document Details</h4>

                        <div className="flex gap-2 space-btw">
                            <div className="fieldset flex-column mb-1">
                                <label>Date</label>
                                <input type="date" value={documentDate}
                                    onChange={e => setDocumentDate(e.target.value)} />
                            </div>
                            <div className="fieldset flex-column mb-1 flex-1">
                                <label>Party Name</label>
                                <input value={partyName}
                                    onChange={e => setPartyName(e.target.value)} />
                            </div>
                        </div>
                        <div className="fieldset flex-column mb-1">
                            <label>Reference Number (optional)</label>
                            <input value={referenceNumber}
                                onChange={e => setReferenceNumber(e.target.value)} />
                        </div>
                        <div className="flex space-btw mt-2">
                            <button className="secondary" onClick={() => setStep(1)}>Back</button>
                            <button
                                className="primary"
                                disabled={!canProceedStep2}
                                onClick={() => setStep(3)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                    <div className="new-doc step-3">
                        <h4 className="mb-1">Line Items</h4>

                        {lines.map((line, index) => {
                            const product = products.find(p => p.id === line.product_id);

                            const qty = Number(line.quantity) || 0;
                            const unitPrice = Number(line.unit_price) || 0;
                            const lineTotal = qty * unitPrice;

                            return (
                                <div
                                    key={index}
                                    className="mb-05 flex gap-1 align-center"
                                >
                                    {/* PRODUCT */}
                                    <div className="fieldset flex-column mb-1">
                                        <label>Select Product</label>
                                        <select
                                            value={line.product_id}
                                            onChange={e =>
                                                updateLine(index, "product_id", e.target.value)
                                            }
                                        >
                                            <option value="">Select product</option>
                                            {products.map(p => (
                                                <option
                                                    key={p.id}
                                                    value={p.id}
                                                    disabled={
                                                        selectedProductIds.includes(p.id) &&
                                                        line.product_id !== p.id
                                                    }
                                                >
                                                    {p.code} — {p.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* QTY */}
                                    <div className="fieldset flex-column mb-1">
                                        <label>Quantity {product && `(${product.unit})`}</label>
                                        <input
                                            type="number"
                                            min="1"
                                            placeholder="Qty"
                                            value={line.quantity}
                                            onChange={e =>
                                                updateLine(index, "quantity", e.target.value)
                                            }
                                        />
                                    </div>

                                    {/* {product && <span className="muted">{product.unit}</span>} */}

                                    {/* UNIT PRICE — ONLY FOR INVOICE */}
                                    {documentType === "INVOICE" && (
                                        <div className="fieldset flex-column mb-1">
                                            <label>Unit price</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="Unit price"
                                                value={line.unit_price || ""}
                                                onChange={e =>
                                                    updateLine(index, "unit_price", e.target.value)
                                                }
                                            />
                                        </div>
                                    )}

                                    {/* LINE TOTAL — ONLY FOR INVOICE */}
                                    {documentType === "INVOICE" && (
                                        <span className="bold color-success">
                                            MYR {lineTotal.toFixed(2)}
                                        </span>
                                    )}

                                    {/* DIRECTION — ONLY FOR MANUAL */}
                                    {isManualAdjustment && (
                                        <select
                                            value={line.direction}
                                            onChange={e =>
                                                updateLine(index, "direction", e.target.value)
                                            }
                                        >
                                            <option value="IN">Stock In</option>
                                            <option value="OUT">Stock Out</option>
                                        </select>
                                    )}

                                    {/* REMOVE */}
                                    {lines.length > 1 && (
                                        <LuTrash2 className="color-error" onClick={() => removeLine(index)} />
                                        // <button
                                        //     className="danger"
                                        //     onClick={() => removeLine(index)}
                                        // >
                                        //     ✕
                                        // </button>
                                    )}
                                </div>
                            );
                        })}

                        <button className="primary" onClick={addLine}>+ Add Line</button>

                        {/* SUMMARY */}
                        <div className="mt-2 muted">
                            <p>{validLines.length} Items</p> 
                            <p>Total Quantity: {totalQty}</p>
                            {documentType === "INVOICE" && (
                                <div className="color-error bold">
                                    {"Total MYR "}
                                    {validLines
                                        .reduce(
                                            (sum, l) =>
                                                sum +
                                                Number(l.quantity || 0) *
                                                Number(l.unit_price || 0),
                                            0
                                        )
                                        .toFixed(2)}
                                </div>
                            )}
                        </div>

                        {/* STOCK WARNING */}
                        {hasInsufficientStock && (
                            <div className="color-error mt-1">
                                <p><b>Insufficient stock:</b></p>
                                <ul>
                                    {stockIssues.map((i, idx) => (
                                        <li key={idx}>
                                            {i.productName}: requested {i.requested}, available {i.available}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* NAV */}
                        <div className="flex space-btw mt-2">
                            <button className="secondary" onClick={() => setStep(2)}>Back</button>
                            <button
                                className="primary"
                                disabled={
                                    !canProceedStep3 ||
                                    hasInsufficientStock ||
                                    (documentType === "INVOICE" &&
                                        validLines.some(
                                            l => !l.unit_price || Number(l.unit_price) <= 0
                                        ))
                                }
                                onClick={() => setStep(4)}
                            >
                                Review
                            </button>
                        </div>
                    </div>
                )}


                {/* STEP 4 */}
                {step === 4 && (
                    <div className="new-doc step-4">
                        <h4 className="mb-1">Review Document</h4>

                        {/* HEADER */}
                        <div className="mb-1">
                            <p className="bold">Type: {documentType}</p>
                            <p className="bold">Date: {documentDate}</p>
                            <p className="bold">Party: {partyName || "—"}</p>
                            {referenceNumber && <p>Ref: {referenceNumber}</p>}
                        </div>

                        {/* LINE ITEMS */}
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Qty</th>
                                    <th>Unit</th>

                                    {documentType === "INVOICE" && (
                                        <>
                                            <th>Unit Price</th>
                                            <th>Line Total</th>
                                        </>
                                    )}
                                </tr>
                            </thead>

                            <tbody>
                                {validLines.map((l, i) => {
                                    const p = products.find(x => x.id === l.product_id);
                                    const qty = Number(l.quantity) || 0;
                                    const unitPrice = Number(l.unit_price) || 0;
                                    const lineTotal = qty * unitPrice;

                                    return (
                                        <tr key={i}>
                                            <td>{p?.name || "—"}</td>
                                            <td>{qty}</td>
                                            <td>{p?.unit || "—"}</td>

                                            {documentType === "INVOICE" && (
                                                <>
                                                    <td>₹ {unitPrice.toFixed(2)}</td>
                                                    <td>₹ {lineTotal.toFixed(2)}</td>
                                                </>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>

                        {/* TOTAL (INVOICE ONLY) */}
                        {documentType === "INVOICE" && (
                            <div className="flex justify-end mt-2">
                               
                                    <p className="bold color-error">
                                        Total: MYR{" "}
                                        {validLines
                                            .reduce(
                                                (sum, l) =>
                                                    sum +
                                                    Number(l.quantity || 0) *
                                                    Number(l.unit_price || 0),
                                                0
                                            )
                                            .toFixed(2)}
                                    </p>
                        
                            </div>
                        )}

                        {/* ACTIONS */}
                        <div className="flex space-btw mt-2">
                            <button className="secondary" onClick={() => setStep(3)}>Back</button>
                            <button
                                className="primary"
                                onClick={handleSaveDocument}
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save Document"}
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>,
        document.body
    );
}