import { lazy,Suspense } from 'react'
import { Link,Route,Routes } from 'react-router-dom'
import { Empty,ErrorBoundary,Spinner } from '@/components/common/Feedback'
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
const Policy=lazy(()=>import('@/pages/Info').then(m=>({default:m.Policy})))
const AccountLayout=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountLayout})))
const AccountHome=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountHome})))
const AccountOrders=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountOrders})))
const AccountOrder=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountOrder})))
const AccountProfile=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountProfile})))
const AccountAddresses=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountAddresses})))
const AccountSecurity=lazy(()=>import('@/account/Account').then(m=>({default:m.AccountSecurity})))
const Wishlist=lazy(()=>import('@/account/Account').then(m=>({default:m.Wishlist})))
const AdminLayout=lazy(()=>import('@/admin/AdminLayout'))
const AdminOverview=lazy(()=>import('@/admin/pages/AdminOverview'))
const AdminProducts=lazy(()=>import('@/admin/pages/AdminProducts').then(m=>({default:m.AdminProducts})))
const AdminProduct=lazy(()=>import('@/admin/pages/AdminProducts').then(m=>({default:m.AdminProduct})))
const AdminOrders=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminOrders})))
const AdminOrder=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminOrder})))
const AdminCustomers=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminCustomers})))
const AdminInventory=lazy(()=>import('@/admin/pages/AdminOperations').then(m=>({default:m.AdminInventory})))
const AdminContent=lazy(()=>import('@/admin/pages/AdminContent').then(m=>({default:m.AdminContent})))
const AdminSettings=lazy(()=>import('@/admin/pages/AdminContent').then(m=>({default:m.AdminSettings})))

function Missing() {return <div className="shell page"><Empty title="Page unavailable"><Link className="button primary" to="/">Back to home</Link></Empty></div>}
export default function App() {
  return <ErrorBoundary fallback={<div className="shell page"><Empty title="The page could not load"><a href="/" className="button primary">Return home</a></Empty></div>}>
  <Suspense fallback={<div className="shell page"><Spinner /></div>}><Routes>
    <Route element={<StoreLayout />}>
      <Route index element={<Home />} />
      <Route path="shop" element={<Shop />} /><Route path="shop/:category" element={<Shop />} /><Route path="deals" element={<Shop deals />} />
      <Route path="product/:slug" element={<Product />} /><Route path="compare" element={<Compare />} />
      <Route path="cart" element={<Cart />} /><Route path="checkout" element={<Checkout />} /><Route path="order-success" element={<OrderSuccess />} /><Route path="track-order" element={<TrackOrder />} />
      <Route path="about" element={<About />} /><Route path="contact" element={<Contact />} /><Route path="faq" element={<Faq />} />
      {['delivery','returns','terms'].map(path=><Route key={path} path={path} element={<Policy />} />)}
      {(['login','signup','forgot-password','reset-password'] as const).map(mode=><Route key={mode} path={mode} element={<AuthPage key={mode} mode={mode} />} />)}
      <Route path="account/wishlist" element={<Wishlist standalone />} />
      <Route path="account" element={<AccountLayout />}>
        <Route index element={<AccountHome />} /><Route path="orders" element={<AccountOrders />} /><Route path="orders/:id" element={<AccountOrder />} /><Route path="profile" element={<AccountProfile />} /><Route path="addresses" element={<AccountAddresses />} /><Route path="security" element={<AccountSecurity />} />
      </Route>
      <Route path="*" element={<Missing />} />
    </Route>
    <Route path="admin" element={<AdminLayout />}>
      <Route index element={<AdminOverview />} /><Route path="products" element={<AdminProducts />} /><Route path="products/new" element={<AdminProduct key="new" />} /><Route path="products/:id" element={<AdminProduct />} />
      <Route path="orders" element={<AdminOrders />} /><Route path="orders/:id" element={<AdminOrder />} /><Route path="customers" element={<AdminCustomers />} /><Route path="inventory" element={<AdminInventory />} />
      {['categories','brands','reviews','promotions','delivery','faqs','messages','subscribers'].map(section=><Route key={section} path={section} element={<AdminContent section={section} />} />)}
      <Route path="settings" element={<AdminSettings />} /><Route path="*" element={<Missing />} />
    </Route>
  </Routes></Suspense></ErrorBoundary>
}
