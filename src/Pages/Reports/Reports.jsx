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
    new Date(new Date().setDate(new Date().getDate() - 30))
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

  async function loadReport() {
    setLoading(true);

    try {
      /* ---------- PRODUCTS ---------- */
      const { data: products, error: prodErr } = await supabase
        .from("products")
        .select("id, name, code, unit, current_stock")
        .eq("is_active", true);

      if (prodErr) throw prodErr;

      /* ---------- STOCK MOVEMENTS ---------- */
      const { data: movements, error: movErr } = await supabase
        .from("stock_movements")
        .select(`
        id,
        quantity,
        direction,
        created_at,
        products (
          id,
          code,
          name,
          unit
        ),
        documents (
          document_number
        )
      `)
        .gte("created_at", fromDate)
        .lte("created_at", `${toDate}T23:59:59`)
        .order("created_at", { ascending: false });

      if (movErr) throw movErr;

      /* ---------- AGGREGATE PER PRODUCT ---------- */
      const map = {};
      let totalIn = 0;
      let totalOut = 0;

      products.forEach((p) => {
        map[p.id] = {
          product: p,
          in: 0,
          out: 0,
          net: 0,
        };
      });

      movements.forEach((m) => {
        const pid = m.products?.id;
        if (!pid || !map[pid]) return; // hard guard

        if (m.direction === "IN") {
          map[pid].in += m.quantity;
          totalIn += m.quantity;
        }

        if (m.direction === "OUT") {
          map[pid].out += m.quantity;
          totalOut += m.quantity;
        }
      });

      Object.values(map).forEach((row) => {
        row.net = row.in - row.out;
      });

      /* ---------- SUMMARY ---------- */
      setSummary({
        in: totalIn,
        out: totalOut,
        net: totalIn - totalOut,
      });

      /* ---------- PRODUCT TABLE ---------- */
      setProductRows(Object.values(map));

      /* ---------- TRANSACTIONS (CSV-READY) ---------- */
      const txRows = movements
        .filter((m) => m.products) // drop broken rows
        .map((m) => ({
          date: new Date(m.created_at).toLocaleDateString(),
          document: m.documents?.document_number || "—",
          product: `${m.products.code} — ${m.products.name}`,
          quantity: m.quantity,
          type: m.direction,
        }));

      setRecentTx(txRows);
    } catch (err) {
      console.error("REPORT LOAD FAILED:", err);
      alert("Failed to load report");
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!productRows.length) {
      alert("No data to export");
      return;
    }

    // CSV header
    const headers = [
      "Product Code",
      "Product Name",
      "Stock In",
      "Stock Out",
      "Net Change",
      "Current Stock",
      "Unit",
    ];

    const rows = productRows.map(r => {
      const net = r.in - r.out;

      return [
        r.product.code,
        r.product.name,
        r.in,
        r.out,
        net,
        r.product.current_stock,
        r.product.unit,
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row =>
        row.map(v => `"${v}"`).join(",")
      ),
    ].join("\n");

    downloadCSV(csvContent);
  }


  function exportTransactionsCSV(rows) {
    if (!rows || rows.length === 0) {
      alert("No transactions to export");
      return;
    }

    const headers = ["Date", "Document", "Product", "Quantity", "Type"];

    const csvRows = [
      headers.join(","), // header row
      ...rows.map(r =>
        [
          `"${r.date}"`,
          `"${r.document}"`,
          `"${r.product}"`,
          r.quantity,
          r.type,
        ].join(",")
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }


  function downloadCSV(content, filename) {
    const blob = new Blob([content], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }


  useEffect(() => {
    loadReport();
  }, []);



  return (
    <div className="home reports-page">
      {/* HEADER */}
      <div className="header-container flex space-btw align-center mb-2">
        <div>
          <h3 className="bold">Reports</h3>
          <p>Stock movement summary and transaction history</p>
        </div>
        <button className="primary" onClick={() => setDateModalOpen(true)}>
          <LuCalendar /> {fromDate} → {toDate}
        </button>
      </div>

      {/* =======================SUMMARY CARDS======================= */}
      <div className="card-container">
        <div className="card flex space-btw">
          <div>
            <p>Total Stock In</p>
            <h4 className="bold">{summary.in}</h4>
          </div>
          <div className="icon-wrapper stock">
            <LuArrowDownToLine />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Total Stock Out</p>
            <h4 className="bold">{summary.out}</h4>
          </div>
          <div className="icon-wrapper out">
            <LuArrowUpFromLine />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Net Change</p>
            <h4 className="bold">{summary.net > 0 ? "+" : ""}
              {summary.net}</h4>
          </div>
          <div className="icon-wrapper low">
            <LuTrendingUp />
          </div>
        </div>
      </div>
      {/* =======================product table======================= */}
      <div className="table-container">
        <div className="table-header">
          <h3>Product Movement Summary</h3>
          <button className="secondary" onClick={exportCSV}>
            Export CSV
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Stock In</th>
              <th>Stock Out</th>
              <th>Net Change</th>
              <th>Current Stock</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="5">Loading…</td>
              </tr>
            )}

            {!loading &&
              productRows.map(r => (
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
      {/* ===========================transaction=========================== */}
      <div className="table-container">
        <div className="table-header">
          <h3>Recent Transactions</h3>
          <button className="secondary" onClick={() => exportTransactionsCSV(recentTx)}>
            Export Transactions CSV
          </button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Document</th>
              <th>Product</th>
              <th>Quantity</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {recentTx.map((tx, idx) => (
              <tr key={idx}>
                <td>{tx.date}</td>
                <td>{tx.document}</td>
                <td>{tx.product}</td>
                <td>{tx.quantity}</td>
                <td>{tx.type === "IN" ? "In" : "Out"}</td>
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
            loadReport(from, to);
          }}
        />
      )}

    </div>
  )
}

export default Reports