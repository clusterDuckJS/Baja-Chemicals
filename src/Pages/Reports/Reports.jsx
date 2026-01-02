import React, { useEffect, useState } from 'react'
import './reports.css'
import { LuArrowDownToLine, LuArrowUpFromLine, LuCalendar, LuTrendingUp } from 'react-icons/lu'
import { supabase } from '../../lib/supabase';
import DateRangeModal from '../../Components/DateRangeModal/DateRangeModal';

function Reports() {
  const [loading, setLoading] = useState(false);
  const [productRows, setProductRows] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  const [dateModalOpen, setDateModalOpen] = useState(false);

  const [fromDate, setFromDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10)
  );
  const [toDate, setToDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [summary, setSummary] = useState({
    in: 0,
    out: 0,
    net: 0,
  });

  /* =========================================================
     LOAD REPORT
     ========================================================= */
  async function loadReport() {
    setLoading(true);

    // 🔥 CRITICAL: convert UI dates → real UTC timestamps
    const fromISO = new Date(`${fromDate}T00:00:00`).toISOString();
    const toISO = new Date(`${toDate}T23:59:59`).toISOString();

    try {
      /* ---------- PRODUCTS ---------- */
      const { data: products, error: prodErr } = await supabase
        .from("products")
        .select("id, name, code, unit, current_stock")
        .eq("is_active", true);

      if (prodErr) throw prodErr;

      /* ---------- STOCK MOVEMENTS (PRODUCT SUMMARY) ---------- */
      const { data: movements, error: movErr } = await supabase
        .from("stock_movements")
        .select(`
        quantity,
        direction,
        products (
          id
        )
      `)
        .gte("created_at", fromISO)
        .lte("created_at", toISO);

      if (movErr) throw movErr;

      /* ---------- AGGREGATE PER PRODUCT ---------- */
      const map = {};
      products.forEach((p) => {
        map[p.id] = {
          product: p,
          in: 0,
          out: 0,
        };
      });

      movements.forEach((m) => {
        const pid = m.products?.id;
        if (!pid || !map[pid]) return;

        if (m.direction === "IN") map[pid].in += m.quantity;
        if (m.direction === "OUT") map[pid].out += m.quantity;
      });

      setProductRows(Object.values(map));

      /* ---------- MONEY MOVEMENTS (TRANSACTIONS) ---------- */
      const { data: moneyTx, error: moneyErr } = await supabase
        .from("money_movements")
        .select(`
        amount,
        direction,
        created_at,
        documents (
          document_number,
          document_type
        )
      `)
        .gte("created_at", fromISO)
        .lte("created_at", toISO)
        .order("created_at", { ascending: false });

      if (moneyErr) throw moneyErr;

      const txRows = moneyTx.map((tx) => ({
        date: new Date(tx.created_at).toLocaleDateString(),
        document: tx.documents?.document_number || "—",
        type: tx.documents?.document_type || "—",
        amount: Number(tx.amount),
        direction: tx.direction,
      }));

      setRecentTx(txRows);

      /* ---------- MONEY SUMMARY ---------- */
      const totalIn = moneyTx
        .filter((t) => t.direction === "IN")
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const totalOut = moneyTx
        .filter((t) => t.direction === "OUT")
        .reduce((sum, t) => sum + Number(t.amount), 0);

      setSummary({
        in: totalIn,
        out: totalOut,
        net: totalIn - totalOut,
      });
    } catch (err) {
      console.error("REPORT LOAD FAILED:", err);
      alert("Failed to load report");
    } finally {
      setLoading(false);
    }
  }


  /* =========================================================
     CSV EXPORTS
     ========================================================= */
  function exportProductCSV() {
    if (!productRows.length) return;

    const headers = [
      "Product Code",
      "Product Name",
      "Stock In",
      "Stock Out",
      "Net Change",
      "Current Stock",
      "Unit",
    ];

    const rows = productRows.map((r) => [
      r.product.code,
      r.product.name,
      r.in,
      r.out,
      r.in - r.out,
      r.product.current_stock,
      r.product.unit,
    ]);

    downloadCSV(headers, rows, "product_report.csv");
  }

  function exportTransactionsCSV() {
    if (!recentTx.length) return;

    const headers = ["Date", "Document", "Type", "Amount", "Direction"];

    const rows = recentTx.map((r) => [
      r.date,
      r.document,
      r.type,
      r.amount,
      r.direction,
    ]);

    downloadCSV(headers, rows, "money_transactions.csv");
  }

  function downloadCSV(headers, rows, filename) {
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${v}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    loadReport();
  }, [fromDate, toDate]);


  /* =========================================================
     RENDER
     ========================================================= */
  return (
    <div className="home reports-page">
      <div className="header-container flex space-btw align-center mb-2">
        <div>
          <h3 className="bold">Reports</h3>
          <p>Stock and money movement summary</p>
        </div>
        <button className="primary" onClick={() => setDateModalOpen(true)}>
          <LuCalendar /> {fromDate} → {toDate}
        </button>
      </div>

      {/* MONEY SUMMARY */}
      <div className="card-container mb-2">
        <div className="card flex space-btw">
          <div>
            <p>Total Money In</p>
            <h4 className="bold">₹ {summary.in}</h4>
          </div>
          <div className="icon-wrapper stock">
            <LuArrowDownToLine />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Total Money Out</p>
            <h4 className="bold">₹ {summary.out}</h4>
          </div>
          <div className="icon-wrapper out">
            <LuArrowUpFromLine />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Net</p>
            <h4 className="bold">
              {summary.net >= 0 ? "+" : ""}₹ {summary.net}
            </h4>
          </div>
          <div className="icon-wrapper low">
            <LuTrendingUp />
          </div>
        </div>
      </div>

      {/* PRODUCT SUMMARY */}
      <div className="table-container mb-2">
        <div className="table-header flex space-btw align-center mb-1">
          <h3>Product Movement Summary</h3>
          <button className="secondary" onClick={exportProductCSV}>
            Export CSV
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Stock In</th>
              <th>Stock Out</th>
              <th>Net</th>
              <th>Current Stock</th>
            </tr>
          </thead>
          <tbody>
            {productRows.map((r) => (
              <tr key={r.product.id}>
                <td>{r.product.code} — {r.product.name}</td>
                <td>{r.in}</td>
                <td>{r.out}</td>
                <td>{r.in - r.out}</td>
                <td>{r.product.current_stock} {r.product.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MONEY TRANSACTIONS */}
      <div className="table-container">
        <div className="table-header flex space-btw align-center mb-1">
          <h3>Money Transactions</h3>
          <button className="secondary" onClick={exportTransactionsCSV}>
            Export CSV
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Document</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Direction</th>
            </tr>
          </thead>
          <tbody>
            {recentTx.map((tx, i) => (
              <tr key={i}>
                <td>{tx.date}</td>
                <td>{tx.document}</td>
                <td>{tx.type}</td>
                <td>MYR {tx.amount}</td>
                <td>{tx.direction === "IN" ? "Money In" : "Money Out"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dateModalOpen && (
        <DateRangeModal
          fromDate={fromDate}
          toDate={toDate}
          onClose={() => setDateModalOpen(false)}
          onChange={(from, to) => {
            setFromDate(from);
            setToDate(to);
            loadReport();
          }}
        />
      )}
    </div>
  );
}

export default Reports