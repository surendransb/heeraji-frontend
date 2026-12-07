import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ToastContainer from './components/Toast';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Variants from './pages/Variants';
import StockIn from './pages/StockIn';
import StockOut from './pages/StockOut';
import Movements from './pages/Movements';
import AvailableStock from './pages/AvailableStock';
import LowStockAlerts from './pages/LowStockAlerts';

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <Layout>
        <Routes>
          <Route path="/"                   element={<Dashboard />} />
          <Route path="/products"           element={<Products />} />
          <Route path="/variants"           element={<Variants />} />
          <Route path="/stock/receive"      element={<StockIn />} />
          <Route path="/stock/issue"        element={<StockOut />} />
          <Route path="/stock/movements"    element={<Movements />} />
          <Route path="/stock/available"    element={<AvailableStock />} />
          <Route path="/stock/low-stock"    element={<LowStockAlerts />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
