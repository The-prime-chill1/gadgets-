import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowRight, Boxes, Clock3, Package, Plus, ReceiptText, ShoppingBag, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getOverview } from '@/services/admin'
import { Spinner } from '@/components/common/Feedback'
import { AdminDataError, AdminTitle } from '../components/AdminUI'
import { money, titleCase } from '@/lib/format'

const chartColors = ['#0065cc', '#16876b', '#945ad4']

export default function AdminOverview() {
  const overview = useQuery({ queryKey: ['admin-overview'], queryFn: getOverview })
  const data = overview.data
  const metrics = data ? [
    { label: 'Orders', value: data.orders, Icon: ShoppingBag },
    { label: 'Customers', value: data.customers, Icon: Users },
    { label: 'Products', value: data.products, Icon: Package },
    { label: 'Recorded revenue', value: data.revenue.map(row => money(row.amount, row.currency)).join(' / ') || 'No payments', Icon: ReceiptText },
  ] : []
  const charts = data ? [
    { title: 'Orders by status', rows: data.status.map(row => ({ ...row, name: titleCase(row.name) })), field: 'value', empty: 'Order statuses will appear here.' },
    { title: 'Best sellers', rows: data.best, field: 'units', empty: 'Delivered sales will appear here.' },
    { title: 'Popular categories', rows: data.categories, field: 'units', empty: 'Category sales will appear here after delivery.' },
  ] : []
  const trend = data?.trend ?? []
  const dates = [...new Set(trend.map(row => row.date))].map(date => ({
    date, ...Object.fromEntries(trend.filter(row => row.date === date).map(row => [row.currency, row.amount / 100])),
  }))
  const currencies = [...new Set(trend.map(row => row.currency))]

  return <div className="admin-overview">
    <AdminTitle title="Store overview">
      <div className="inline-fields overview-actions">
        <Link className="button subtle" to="/admin/products/new"><Plus size={16} /> Add product</Link>
        <Link className="button primary" to="/admin/orders/new"><Plus size={16} /> New order</Link>
      </div>
    </AdminTitle>
    {overview.isPending ? <div className="panel"><Spinner label="Loading store overview" /></div>
      : overview.isError ? <AdminDataError error={overview.error} retry={() => void overview.refetch()} feature="Store overview" />
      : data && <>
        <div className="metric-grid">{metrics.map(({ label, value, Icon }) => <article className="panel metric" key={label}>
          <span className="metric-icon" aria-hidden="true"><Icon size={19} /></span><span>{label}</span><strong>{value}</strong>
        </article>)}</div>
        <div className="overview-status" aria-label="Orders and stock">
          <Link to="/admin/orders"><Clock3 size={17} /><span><strong>{data.pending}</strong> pending orders</span><ArrowRight size={15} /></Link>
          <Link to="/admin/orders"><ReceiptText size={17} /><span><strong>{data.completed}</strong> delivered orders</span><ArrowRight size={15} /></Link>
          <Link to="/admin/inventory"><Boxes size={17} /><span><strong>{data.low}</strong> low-stock variants</span><ArrowRight size={15} /></Link>
          <Link to="/admin/inventory"><ArrowDownRight size={17} /><span><strong>{data.out}</strong> out of stock</span><ArrowRight size={15} /></Link>
        </div>
        <div className="overview-columns">
          <section className="panel overview-panel">
            <h2>Revenue trends</h2>
            {dates.length ? <ResponsiveContainer width="100%" height={225} minWidth={0}><LineChart data={dates}>
              <CartesianGrid stroke="#e7e7ec" strokeDasharray="4 4" /><XAxis dataKey="date" /><YAxis width={64} />
              <Tooltip formatter={(amount, currency) => money(Number(amount) * 100, String(currency))} />
              {currencies.map((currency, index) => <Line key={currency} type="monotone" dataKey={currency} stroke={chartColors[index % chartColors.length]} strokeWidth={2.5} />)}
            </LineChart></ResponsiveContainer> : <p className="overview-empty">Recorded payments will appear here.</p>}
          </section>
          <section className="panel overview-panel">
            <div className="overview-panel-heading"><h2>Recent orders</h2><Link className="text-link" to="/admin/orders">All orders <ArrowRight size={14} /></Link></div>
            {data.recent_orders.length ? <ul className="overview-list">
              {data.recent_orders.map(order => <li key={order.id}><Link to={'/admin/orders/' + order.id}>{order.reference}</Link><span className="badge">{titleCase(order.status)}</span></li>)}
            </ul> : <p className="overview-empty">No orders yet.</p>}
          </section>
          <section className="panel overview-panel">
            <div className="overview-panel-heading"><h2>Recent customers</h2><Link className="text-link" to="/admin/customers">All customers <ArrowRight size={14} /></Link></div>
            {data.recent_customers.length ? <ul className="overview-list">
              {data.recent_customers.map(customer => <li key={customer.id}>
                <strong>{customer.full_name || customer.email}</strong><time dateTime={customer.created_at}>{new Date(customer.created_at).toLocaleDateString('en-NG')}</time>
              </li>)}
            </ul> : <p className="overview-empty">Customers appear here after their first order.</p>}
          </section>
          {charts.map(chart => <section className="panel overview-panel" key={chart.title}>
            <h2>{chart.title}</h2>
            {chart.rows.length ? <ResponsiveContainer width="100%" height={225} minWidth={0}><BarChart data={chart.rows}>
              <CartesianGrid stroke="#e7e7ec" strokeDasharray="4 4" /><XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} /><Tooltip /><Bar dataKey={chart.field} fill={chartColors[0]} radius={[5, 5, 0, 0]} />
            </BarChart></ResponsiveContainer> : <p className="overview-empty">{chart.empty}</p>}
          </section>)}
        </div>
      </>}
  </div>
}
