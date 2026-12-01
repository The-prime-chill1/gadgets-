import { lazy,Suspense } from 'react'
import { Link,Navigate,Route,Routes } from 'react-router-dom'
import { Empty,ErrorBoundary,Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import StoreLayout from '@/layouts/StoreLayout'
import Home from '@/pages/Home'

const Shop=lazy(()=>import('@/pages/Shop'))
const Product=lazy(()=>import('@/pages/Product'))
const Cart=lazy(()=>import('@/pages/Cart'))
const Checkout=lazy(()=>import('@/pages/Checkout'))
const Compare=lazy(()=>import('@/pages/Compare'))
const AuthPage=lazy(()=>import('@/pages/Auth'))
const OrderSuccess=lazy(()=>import('@/pages/OrderPages').then(m=>({default:m.OrderSuccess})))
const TrackOrder=lazy(()=>import('@/pages/OrderPages').then(m=>({default:m.TrackOrder})))
const About=lazy(()=>import('@/pages/Info').then(m=>({default:m.About})))
const Contact=lazy(()=>import('@/pages/Info').then(m=>({default:m.Contact})))
const Faq=lazy(()=>import('@/pages/Info').then(m=>({default:m.Faq})))
const Policy=lazy(()=>import('@/pages/Privacy').then(m=>({default:m.Policy})))
const Privacy=lazy(()=>import('@/pages/Privacy').then(m=>({default:m.Privacy})))
const Policies=lazy(()=>import('@/pages/Privacy').then(m=>({default:m.Policies})))
const Wishlist=lazy(()=>import('@/pages/Wishlist'))
const AdminLayout=lazy(()=>import('@/admin/AdminLayout'))
const AdminOverview=lazy(()=>import('@/admin/pages/AdminOverview'))
const AdminProducts=lazy(()=>import('@/admin/pages/AdminProducts').then(m=>({default:m.AdminProducts})))
const AdminProduct=lazy(()=>import('@/admin/pages/AdminProducts').then(m=>({default:m.AdminProduct})))
const AdminOrders=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminOrders})))
const AdminOrder=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminOrder})))
const StaffOrder=lazy(()=>import('@/admin/pages/StaffOrder'))
const AdminCustomers=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminCustomers})))
const AdminInventory=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminInventory})))
const AdminContent=lazy(()=>import('@/admin/pages/AdminContent').then(m=>({default:m.AdminContent})))
const AdminSettings=lazy(()=>import('@/admin/pages/AdminContent').then(m=>({default:m.AdminSettings})))

function Missing() {
  return <div className="shell page">
    <Seo title="Page unavailable" privatePage />
    <div className="page-intro"><h1>Page unavailable<span>.</span></h1><p>This page may have moved or the address may be incorrect.</p></div>
    <Link className="button primary" to="/">Back to home</Link>
  </div>
}
export default function App() {
  return <ErrorBoundary fallback={<div className="shell page"><Empty title="The page could not load"><a href="/" className="button primary">Return home</a></Empty></div>}>
  <Suspense fallback={<div className="shell page"><Spinner /></div>}><Routes>
    <Route element={<StoreLayout />}>
      <Route index element={<Home />} />
      <Route path="shop" element={<Shop />} /><Route path="shop/:category" element={<Shop />} /><Route path="deals" element={<Shop deals />} />
      <Route path="product/:slug" element={<Product />} /><Route path="compare" element={<Compare />} />
      <Route path="cart" element={<Cart />} /><Route path="checkout" element={<Checkout />} /><Route path="order-success" element={<OrderSuccess />} /><Route path="track-order" element={<TrackOrder />} />
      <Route path="about" element={<About />} /><Route path="contact" element={<Contact />} /><Route path="faq" element={<Faq />} />
      <Route path="privacy-policy" element={<Privacy />} /><Route path="privacy" element={<Navigate to="/privacy-policy" replace />} />
      <Route path="policies" element={<Policies />} /><Route path="policy" element={<Navigate to="/policies" replace />} />
      {(['delivery','returns','terms'] as const).map(path=><Route key={path} path={path} element={<Policy kind={path} />} />)}
      {(['login','forgot-password','reset-password'] as const).map(mode=><Route key={mode} path={mode} element={<AuthPage key={mode} mode={mode} />} />)}
      <Route path="wishlist" element={<Wishlist />} />
      <Route path="account/wishlist" element={<Navigate to="/wishlist" replace />} />
      <Route path="account/orders/*" element={<Navigate to="/track-order" replace />} />
      <Route path="account/*" element={<Navigate to="/" replace />} />
      <Route path="signup" element={<Navigate to="/shop" replace />} />
      <Route path="*" element={<Missing />} />
    </Route>
    <Route path="admin" element={<AdminLayout />}>
      <Route index element={<AdminOverview />} /><Route path="products" element={<AdminProducts />} /><Route path="products/new" element={<AdminProduct key="new" />} /><Route path="products/:id" element={<AdminProduct />} />
      <Route path="orders" element={<AdminOrders />} /><Route path="orders/new" element={<StaffOrder />} /><Route path="orders/:id" element={<AdminOrder />} /><Route path="customers" element={<AdminCustomers />} /><Route path="inventory" element={<AdminInventory />} />
      {['categories','brands','reviews','promotions','delivery','faqs','messages','subscribers'].map(section=><Route key={section} path={section} element={<AdminContent section={section} />} />)}
      <Route path="settings" element={<AdminSettings />} /><Route path="*" element={<Missing />} />
    </Route>
  </Routes></Suspense></ErrorBoundary>
}
