import { createPortal } from "react-dom";
import { useEffect } from "react";

export default function DateRangeModal({
  fromDate,
  toDate,
  onChange,
  onClose,
}) {
  useEffect(() => {
    const onEsc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onClose]);

  function applyPreset(days) {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);

    onChange(
      from.toISOString().slice(0, 10),
      to.toISOString().slice(0, 10)
    );
    onClose();
  }

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="bold">Select Date Range</h3>

        {/* Date inputs */}
        <label>From</label>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => onChange(e.target.value, toDate)}
        />

        <label>To</label>
        <input
          type="date"
          value={toDate}
          onChange={(e) => onChange(fromDate, e.target.value)}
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
          <button className="primary" onClick={onClose}>
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
