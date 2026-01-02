import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../../lib/supabase";
import "./stock-history-modal.css";

/**
 * StockHistoryModal
 *
 * Read-only stock movement log for a single product
 */
export default function StockHistoryModal({ product, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [product.id]);

  async function loadHistory() {
    setLoading(true);

    const { data, error } = await supabase
      .from("stock_movements")
      .select(`
        id,
        direction,
        quantity,
        before_stock,
        after_stock,
        created_at,
        documents (
          document_number,
          document_type
        )
      `)
      .eq("product_id", product.id)
      .order("created_at", { ascending: false });

    if (!error) {
      setRows(data || []);
    } else {
      console.error(error);
    }

    setLoading(false);
  }

  return createPortal(
    <div className="modal-backdrop stock-history-modal" onClick={onClose}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <h3 className="bold">Stock History</h3>
        <p className="muted mb-2">
          {product.name} · {product.code}
        </p>

        <div className="table-container">
          {loading && <p>Loading history...</p>}

          {!loading && rows.length === 0 && (
            <p>No stock movements found.</p>
          )}

          {!loading && rows.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Document</th>
                  <th>Type</th>
                  <th>Direction</th>
                  <th>Qty</th>
                  <th>Before</th>
                  <th>After</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {new Date(r.created_at).toLocaleString()}
                    </td>
                    <td>{r.documents?.document_number}</td>
                    <td>{r.documents?.document_type}</td>
                    <td
                      className={
                        r.direction === "IN" ? "in" : "out"
                      }
                    >
                      {r.direction}
                    </td>
                    <td>{r.quantity}</td>
                    <td>{r.before_stock}</td>
                    <td>{r.after_stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex justify-end mt-2">
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
