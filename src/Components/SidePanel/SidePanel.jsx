import React from 'react'
import './sidepanel.css'
import logo from '../../assets/logo.png'
import { LuChartColumn, LuFile, LuPackage } from 'react-icons/lu'
import { supabase } from '../../lib/supabase'

function SidePanel({ currentView, onNavigate }) {
  return (
    <div className="side-panel-container">
      {/* Header */}
      <div className="panel-header flex gap-1">
        <div className="logo-wrapper flex">
          <img src={logo} alt="Logo" />
        </div>
        <div className="heading-wrapper">
          <h6 className="bold">BajaMineral</h6>
          <small>Inventory system</small>
        </div>
      </div>

      {/* Navigation */}
      <ul className="side-panel-list mt-2">
        <li
          className={`side-panel-item mb-1 ${currentView === "stock" ? "active" : "" }`}
          onClick={() => onNavigate("stock")}>
          <LuPackage /> Stock
        </li>

        <li
          className={`side-panel-item mb-1 ${currentView === "documents" ? "active" : "" }`}
          onClick={() => onNavigate("documents")}>
          <LuFile /> Documents
        </li>

        <li
          className={`side-panel-item mb-1 ${currentView === "reports" ? "active" : "" }`}
          onClick={() => onNavigate("reports")}>
          <LuChartColumn /> Reports
        </li>
      </ul>

      {/* Footer */}
      <button
        className="logout-btn"
        onClick={() => supabase.auth.signOut()}
      >
        Logout
      </button>
    </div>
  );
}

export default SidePanel