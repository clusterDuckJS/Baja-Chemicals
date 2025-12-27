import { useState } from 'react'
import Home from './Pages/Home/Home'
import SidePanel from "./Components/SidePanel/SidePanel";
import AuthGate from './Components/AuthGate';
import Documents from './Pages/Documents/Documents';
import Reports from './Pages/Reports/Reports';

function App() {
  const [view, setView] = useState("stock");


  return (
    <AuthGate>
      <div className="main-container flex">
        <SidePanel currentView={view} onNavigate={setView} />
        <div className="content-container">
          {view === "stock" && <Home />}
          {view === "documents" && <Documents />}
          {view === "reports" && <Reports />}
        </div>
      </div>
    </AuthGate>
  )
}

export default App
