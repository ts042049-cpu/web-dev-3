import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';

export default function CustomerLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar />
      <CartDrawer />
      <main className="flex-1">
        <div key={location.pathname} className="animate-tab-enter">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
