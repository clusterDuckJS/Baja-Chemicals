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
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="bold">Select Date Range</h3>

        {/* Date inputs */}
        <label>From</label>
        <input
          type="date"
          value={localFrom}
          onChange={(e) => setLocalFrom(e.target.value)}
        />

        <label>To</label>
        <input
          type="date"
          value={localTo}
          onChange={(e) => setLocalTo(e.target.value)}
        />

        {/* Presets */}
        <div className="flex gap-1 mt-2">
          <button onClick={() => applyPreset(7)}>Last 7 days</button>
          <button onClick={() => applyPreset(30)}>Last 30 days</button>
          <button onClick={() => applyPreset(90)}>Last 3 months</button>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-1 mt-2">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={handleApply}>
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
