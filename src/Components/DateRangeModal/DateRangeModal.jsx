import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import "./date-range-modal.css";

export default function DateRangeModal({
  fromDate,
  toDate,
  onChange,
  onClose,
}) {
  /* =========================================================
     LOCAL STATE (IMPORTANT)
     ========================================================= */
  const [localFrom, setLocalFrom] = useState(fromDate);
  const [localTo, setLocalTo] = useState(toDate);
  const [activePreset, setActivePreset] = useState(null);

  /* =========================================================
     ESC TO CLOSE (NO APPLY)
     ========================================================= */
  useEffect(() => {
    const onEsc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onClose]);

  /* =========================================================
     PRESET HANDLER
     ========================================================= */
  function applyPreset(days) {
    setActivePreset(days);
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);

    setLocalFrom(from.toISOString().slice(0, 10));
    setLocalTo(to.toISOString().slice(0, 10));
  }

  /* =========================================================
     APPLY
     ========================================================= */
  function handleApply() {
    onChange(localFrom, localTo);
    onClose();
  }

  /* =========================================================
     RENDER
     ========================================================= */
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal date-range" onClick={(e) => e.stopPropagation()}>
        <h3 className="bold">Select Date Range</h3>

        {/* Date inputs */}
        <div className="fieldset flex-column mb-1">
          <label>From</label>
          <input
            type="date"
            value={localFrom}
            onChange={(e) => setLocalFrom(e.target.value)}
          />
        </div>
        <div className="fieldset flex-column mb-1">
        <label>To</label>
        <input
          type="date"
          value={localTo}
          onChange={(e) => setLocalTo(e.target.value)}
        />
        </div>

        {/* Presets */}
        <div className="flex gap-1 mt-2">
         <div
    className={`tag ${activePreset === 7 ? "active" : ""}`}
    onClick={() => applyPreset(7)}
  >
    Last 7 days
  </div>

  <div
    className={`tag ${activePreset === 30 ? "active" : ""}`}
    onClick={() => applyPreset(30)}
  >
    Last 30 days
  </div>

  <div
    className={`tag ${activePreset === 90 ? "active" : ""}`}
    onClick={() => applyPreset(90)}
  >
    Last 3 months
  </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-1 mt-2">
          <button className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary" onClick={handleApply}>
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
