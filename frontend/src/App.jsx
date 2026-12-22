import { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType, Navigate, Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { CartProvider } from './context/CartContext';
import { CatalogProvider } from './context/CatalogContext';
import { JournalProvider } from './context/JournalContext';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import SearchOverlay from './components/SearchOverlay/SearchOverlay';
import Home from './pages/Home/Home';
import Shop from './pages/Shop/Shop';
import ProductDetails from './pages/ProductDetails/ProductDetails';
import Cart from './pages/Cart/Cart';
import Checkout from './pages/Checkout/Checkout';
import About from './pages/About/About';
import ClientServices from './pages/ClientServices/ClientServices';
import Journal from './pages/Journal/Journal';
import JournalArticle from './pages/JournalArticle/JournalArticle';
import Season from './pages/Season/Season';
import AdminLogin from './pages/Admin/AdminLogin';
import AdminLayout from './pages/Admin/AdminLayout';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminProductsList from './pages/Admin/AdminProductsList';
import AdminProductForm from './pages/Admin/AdminProductForm';
import AdminArticlesList from './pages/Admin/AdminArticlesList';
import AdminArticleForm from './pages/Admin/AdminArticleForm';
import AdminSeasonsList from './pages/Admin/AdminSeasonsList';
import AdminSeasonForm from './pages/Admin/AdminSeasonForm';
import AdminOrdersList from './pages/Admin/AdminOrdersList';
import AdminOrderShow from './pages/Admin/AdminOrderShow';
import AdminConfigEdit from './pages/Admin/AdminConfigEdit';
import AdminMessagesList from './pages/Admin/AdminMessagesList';
import AdminMessageShow from './pages/Admin/AdminMessageShow';
import RequireAdmin from './pages/Admin/RequireAdmin';
import { AdminAuthProvider } from './context/AdminAuthContext';
import './App.css';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (navType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    }
  }, [pathname, search, navType]);
  return null;
}

function AnimatedPage() {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="page-enter">
      <Outlet />
    </div>
  );
}

function PublicChrome({ overlayActive }) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (overlayActive) {
      document.body.classList.add('ui-overlay-active');
    } else {
      document.body.classList.remove('ui-overlay-active');
    }
    return () => document.body.classList.remove('ui-overlay-active');
  }, [overlayActive]);

  return (
    <>
      <div className={`ui-chrome ${overlayActive ? 'ui-chrome-hidden' : ''}`}>
        <Header onOpenSearch={() => setSearchOpen(true)} />
      </div>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ScrollToTop />
      <AnimatedPage />
      <div className={`ui-chrome ${overlayActive ? 'ui-chrome-hidden' : ''}`}>
        <Footer />
      </div>
    </>
  );
}

function App() {
  const [overlayActive, setOverlayActive] = useState(false);

  return (
    <CatalogProvider>
      <JournalProvider>
        <CartProvider>
          <BrowserRouter basename="/noir-form">
            <AdminAuthProvider>
              <Routes>
                <Route element={<PublicChrome overlayActive={overlayActive} onOverlayChange={setOverlayActive} />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/product/:slug" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/client-services" element={<ClientServices />} />
                  <Route path="/journal" element={<Journal />} />
                  <Route path="/journal/:slug" element={<JournalArticle />} />
                  <Route path="/season" element={<Season onOverlayChange={setOverlayActive} />} />
                  <Route path="*" element={<Home />} />
                </Route>

                <Route path="/admin/login" element={<AdminLogin />} />

                <Route element={<RequireAdmin />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/products" element={<AdminProductsList />} />
                    <Route path="/admin/products/new" element={<AdminProductForm mode="create" />} />
                    <Route path="/admin/products/:id/edit" element={<AdminProductForm mode="edit" />} />
                    <Route path="/admin/articles" element={<AdminArticlesList />} />
                    <Route path="/admin/articles/new" element={<AdminArticleForm mode="create" />} />
                    <Route path="/admin/articles/:id/edit" element={<AdminArticleForm mode="edit" />} />
                    <Route path="/admin/seasons" element={<AdminSeasonsList />} />
                    <Route path="/admin/seasons/new" element={<AdminSeasonForm mode="create" />} />
                    <Route path="/admin/seasons/:id/edit" element={<AdminSeasonForm mode="edit" />} />
                    <Route path="/admin/orders" element={<AdminOrdersList />} />
                    <Route path="/admin/orders/:orderNumber" element={<AdminOrderShow />} />
                    <Route path="/admin/config" element={<AdminConfigEdit />} />
                    <Route path="/admin/messages" element={<AdminMessagesList />} />
                    <Route path="/admin/messages/:ref" element={<AdminMessageShow />} />
                  </Route>
                </Route>
              </Routes>
            </AdminAuthProvider>
          </BrowserRouter>
        </CartProvider>
      </JournalProvider>
    </CatalogProvider>
  );
}

export default App;
