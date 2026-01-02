import React, { useEffect, useState } from 'react'
import './home.css'
import { LuCircleAlert, LuCircleCheckBig, LuPackage, LuTriangleAlert } from 'react-icons/lu'
import { supabase } from '../../lib/supabase';
import AdjustStockModal from '../../Components/AdjustStockModal/AdjustStockModal';
import StockHistoryModal from '../../Components/StockHistoryModal/StockHistoryModal';


function Home() {
  /* =========================================================
     STATE
     ========================================================= */

  // Master product list shown in UI
  const [products, setProducts] = useState([]);
  // Initial page loading state
  const [loading, setLoading] = useState(true);
  // Product currently being adjusted in modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  // Product whose history is being viewed
  const [historyProduct, setHistoryProduct] = useState(null);


  /* =========================================================
     DATA FETCH
     ========================================================= */

  // Loads products from Supabase (source of truth)
  const loadProducts = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        name,
        code,
        unit,
        current_stock,
        min_stock
      `)
      .eq("is_active", true)
      .order("code");

    if (!error) {
      setProducts(data || []);
    } else {
      console.error("Failed to load products", error);
    }

    setLoading(false);
  };

  // Load once on mount
  useEffect(() => {
    loadProducts();
  }, []);

  /* =========================================================
     OPTIMISTIC UI HANDLERS
     ========================================================= */

  /**
   * Applies optimistic stock change immediately
   * Called BEFORE backend request completes
   */
  function applyOptimisticUpdate({ productId, delta }) {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
            ...p,
            current_stock: p.current_stock + delta,
            __optimistic: true, // internal flag (safety)
          }
          : p
      )
    );
  }

  /**
   * Rolls back optimistic change if backend fails
   */
  function rollbackUpdate({ productId, delta }) {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
            ...p,
            current_stock: p.current_stock - delta,
            __optimistic: false,
          }
          : p
      )
    );
  }

  /* =========================================================
     DERIVED METRICS (AUTO-UPDATE FROM STATE)
     ========================================================= */

  const totalProducts = products.length;

  const inStock = products.filter(
    (p) => p.current_stock > p.min_stock
  ).length;

  const lowStock = products.filter(
    (p) => p.current_stock > 0 && p.current_stock <= p.min_stock
  ).length;

  const critical = products.filter(
    (p) => p.current_stock === 0
  ).length;

  /* =========================================================
     HELPERS
     ========================================================= */

  function getStatus(product) {
    if (product.current_stock === 0) return "Critical";
    if (product.current_stock <= product.min_stock) return "Low Stock";
    return "In Stock";
  }

  /* =========================================================
     RENDER
     ========================================================= */

  if (loading) {
    return <div className="home">Loading stock...</div>;
  }

  return (
    <div className="home">
      <h3 className="bold">Stock Overview</h3>
      <p className="mb-2">
        Monitor inventory levels and make quick adjustments
      </p>

      {/* =======================
          SUMMARY CARDS
         ======================= */}
      <div className="card-container">
        <div className="card flex space-btw">
          <div>
            <p>Total Products</p>
            <h4 className="bold">{totalProducts}</h4>
          </div>
          <div className="icon-wrapper total">
            <LuPackage />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>In Stock</p>
            <h4 className="bold">{inStock}</h4>
          </div>
          <div className="icon-wrapper stock">
            <LuCircleCheckBig />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Low Stock</p>
            <h4 className="bold">{lowStock}</h4>
          </div>
          <div className="icon-wrapper low">
            <LuTriangleAlert />
          </div>
        </div>

        <div className="card flex space-btw">
          <div>
            <p>Critical</p>
            <h4 className="bold">{critical}</h4>
          </div>
          <div className="icon-wrapper out">
            <LuCircleAlert />
          </div>
        </div>
      </div>

      {/* =======================
          STOCK TABLE
         ======================= */}
      <table className="table mt-2">
        <thead>
          <tr>
            <th>Product Name</th>
            <th>Code</th>
            <th>Unit</th>
            <th>Current Stock</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {products.map((p) => (
            <tr className='pointer' key={p.id} onClick={() => setHistoryProduct(p)}>
              <td>{p.name}</td>
              <td>{p.code}</td>
              <td>{p.unit}</td>
              <td>{p.current_stock}</td>
              <td>{getStatus(p)}</td>
              <td>
                <button className='primary' onClick={(e) => {
                  e.stopPropagation(); // to stop row click
                  setSelectedProduct(p);
                }}>
                  Adjust
                </button>
              </td>
            </tr>
          ))}

          {products.length === 0 && (
            <tr>
              <td colSpan="6" style={{ textAlign: "center" }}>
                No products found
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* =======================
          ADJUST STOCK MODAL
         ======================= */}
      {selectedProduct && (
        <AdjustStockModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onOptimistic={applyOptimisticUpdate}
          onRollback={rollbackUpdate}
        />
      )}
      {historyProduct && (
        <StockHistoryModal
          product={historyProduct}
          onClose={() => setHistoryProduct(null)}
        />
      )}

    </div>
  );
}

export default Home;