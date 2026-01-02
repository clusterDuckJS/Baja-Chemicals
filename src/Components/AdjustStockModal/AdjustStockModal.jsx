import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../../lib/supabase";
import "./adjust-stock-modal.css";
import { LuCircleAlert } from "react-icons/lu";


export default function AdjustStockModal({
  product,
  onClose,
  onOptimistic,
  onRollback,
}) {
  /* ================= STATE ================= */
  const [type, setType] = useState("IN");
  const [quantity, setQuantity] = useState("");
  const [remark, setRemark] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  /* ================= DERIVED ================= */
  const currentStock = Number(product.current_stock);
  const qty = Number(quantity);
  const isStockOut = type === "OUT";
  const delta = type === "IN" ? qty : -qty;

  const exceedsStock = isStockOut && qty > currentStock;
  const isLargeQty = qty > currentStock * 5;
  const isInvalid = !qty || qty <= 0 || exceedsStock;

  /* ================= FOCUS ================= */
  const qtyRef = useRef(null);

  useEffect(() => {
    qtyRef.current?.focus();
  }, []);

  /* ================= ESC CLOSE ================= */
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* ================= SAVE ================= */
  async function handleSave() {
    setError(null);

    if (isInvalid) {
      setError("Invalid quantity");
      return;
    }

    setSaving(true);

    // Optimistic update
    onOptimistic({
      productId: product.id,
      delta,
    });

    onClose();

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Not authenticated");
      }

      const payload = {
        document_type: "STOCK_ADJUSTMENT",
        document_date: new Date().toISOString().slice(0, 10),
        party_name: "Internal Adjustment",
        reference_number: remark || null,
        lines: [
          {
            product_id: product.id,
            quantity: qty,
            direction: type,
          },
        ],
      };

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-document-and-move-stock`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${session.access_token}`, // ✅ FIXED
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        throw new Error(await res.text());
      }
    } catch (err) {
      console.error(err);

      // Rollback optimistic update
      onRollback({
        productId: product.id,
        delta,
      });

      alert("Adjustment failed. Changes were rolled back.");
    } finally {
      setSaving(false);
    }
  }

  /* ================= RENDER ================= */
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal adjust-stock-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="bold">Quick Stock Adjustment</h3>

        <h4 className="mb-1">
          Adjust stock level for <b>{product.name}</b>
        </h4>

        <div className="card bg-light mb-2">
          <p className="bold">{product.name}</p>
          <p className="muted">
            {product.code} · Current: {currentStock} {product.unit}
          </p>
        </div>

        <p className="bold mb-05">Adjustment Type</p>
        <div className="flex gap-1 mb-1">
          <div
            className={`tag ${type === "IN" ? "active" : ""}`}
            onClick={() => setType("IN")}
          >
            Stock In
          </div>

          <div
            className={`tag ${type === "OUT" ? "active" : ""}`}
            onClick={() => setType("OUT")}
          >
            Stock Out
          </div>
        </div>



        <div className="fieldset flex-column mb-1">
          <label className="bold mb-05">
            Quantity ({product.unit})
          </label>
          <input
            ref={qtyRef}
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          {isLargeQty && !exceedsStock && (
            <small className="color-error flex align-center gap-05">
              <LuCircleAlert />
              This is a large adjustment. Please double-check!
            </small>
          )}
          {exceedsStock && (
            <small className="color-error flex align-center gap-05">
              <LuCircleAlert />
              Cannot stock out more than current stock ({currentStock})
            </small>
          )}
        </div>

        <div className="fieldset flex-column mb-1">
          <label className="bold mb-05">Remark (optional)</label>
          <textarea
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
        </div>

        {error && <p className="error">{error}</p>}

        <div className="flex justify-end gap-1 mt-2">
          <button className="secondary" onClick={onClose}>Cancel</button>
          <button
            className="primary"
            onClick={handleSave}
            disabled={saving || isInvalid}
          >
            {saving ? "Saving..." : "Save Adjustment"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}