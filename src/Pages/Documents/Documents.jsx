import React, { useEffect, useState } from 'react'
import './documents.css'
import { supabase } from '../../lib/supabase';
import DocumentPreviewModal from '../../Components/DocumentPreviewModal/DocumentPreviewModal';
import NewDocumentModal from '../../Components/NewDocumentModal/NewDocumentModal';
import { LuPlus } from 'react-icons/lu';

function Documents() {
  /* =========================================================
     STATE
  ========================================================= */
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [newDocOpen, setNewDocOpen] = useState(false);

  /* =========================================================
     LOAD DOCUMENT LIST (LIGHTWEIGHT)
  ========================================================= */
  async function loadDocuments() {
    setLoading(true);

    const { data, error } = await supabase
      .from("documents")
      .select(`
        id,
        document_number,
        document_type,
        document_date,
        party_name,
        document_lines (
          id,
          stock_direction
        )
      `)
      .order("document_date", { ascending: false });

    if (error) {
      console.error("Failed to load documents", error);
    } else {
      setDocuments(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  /* =========================================================
     LOAD FULL DOCUMENT FOR PREVIEW (IMPORTANT)
  ========================================================= */
  async function openPreview(documentId) {
    const { data, error } = await supabase
      .from("documents")
      .select(`
      id,
      document_number,
      document_type,
      document_date,
      party_name,
      reference_number,
      document_lines (
        id,
        quantity,
        unit_price,
        line_total,
        stock_direction,
        products (
          name,
          unit
        )
      )
    `)
      .eq("id", documentId)
      .single();

    if (error) {
      console.error("Failed to load document preview", error);
      alert("Failed to load document");
      return;
    }

    setPreviewDoc(data);
  }


  /* =========================================================
     FILTERING + DERIVED DATA
  ========================================================= */
  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.document_number
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      doc.party_name?.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      !typeFilter || doc.document_type === typeFilter;

    return matchesSearch && matchesType;
  });

  function getStockImpact(lines) {
    if (!lines || lines.length === 0) return "—";

    const hasOut = lines.some((l) => l.stock_direction === "OUT");
    const hasIn = lines.some((l) => l.stock_direction === "IN");

    if (hasIn && hasOut) return "Mixed";
    if (hasOut) return "Out";
    if (hasIn) return "In";
    return "None";
  }

  /* =========================================================
     RENDER
  ========================================================= */
  return (
    <div className="home documents-page">
      {/* HEADER */}
      <div className="header-container flex space-btw align-center mb-2">
        <div>
          <h3 className="bold">Documents</h3>
          <p>Manage invoices, delivery orders, and stock documents</p>
        </div>

        <button className="primary" onClick={() => setNewDocOpen(true)}>
          <LuPlus /> New Document
        </button>
      </div>

      {/* SEARCH + FILTER */}
      <div className="search-container flex gap-1 mb-2">
        <input
          className="w-100"
          type="text"
          placeholder="Search by document no or party..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="INVOICE">Invoice</option>
          <option value="DELIVERY_ORDER">Delivery Order</option>
          <option value="RECEIPT">Receipt</option>
          <option value="PURCHASE_ORDER">Purchase Order</option>
          <option value="STOCK_ADJUSTMENT">Stock Adjustment</option>
          <option value="CONSIGNMENT_NOTE">Consignment Note</option>
          <option value="INTERNAL_REQUEST">Internal Request</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Document No.</th>
              <th>Type</th>
              <th>Date</th>
              <th>Party</th>
              <th>Items</th>
              <th>Stock Impact</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan="6">Loading documents...</td>
              </tr>
            )}
            {!loading && filteredDocuments.length === 0 && (
              <tr>
                <td colSpan="6">No documents found</td>
              </tr>
            )}
            {!loading &&
              filteredDocuments.map((doc) => (
                <tr
                  key={doc.id}
                  className="clickable"
                  onClick={() => openPreview(doc.id)}
                >
                  <td>{doc.document_number}</td>
                  <td>{doc.document_type}</td>
                  <td>
                    {new Date(doc.document_date).toLocaleDateString()}
                  </td>
                  <td>{doc.party_name || "-"}</td>
                  <td>{doc.document_lines.length}</td>
                  <td>{getStockImpact(doc.document_lines)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* PREVIEW MODAL */}
      {previewDoc && (
        <DocumentPreviewModal
          documentData={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {/* NEW DOCUMENT MODAL */}
      {newDocOpen && (
        <NewDocumentModal
          onClose={() => setNewDocOpen(false)}
          onSuccess={loadDocuments}
        />
      )}
    </div>
  );
}

export default Documents;