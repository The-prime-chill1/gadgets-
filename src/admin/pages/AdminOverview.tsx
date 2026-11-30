import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis } from 'recharts'
import { getOverview } from '@/services/admin'
import { ErrorMessage,Spinner } from '@/components/common/Feedback'
import { AdminTitle } from '../components/AdminUI'
import { money,titleCase } from '@/lib/format'

export default function AdminOverview() {
  const q=useQuery({queryKey:['admin-overview'],queryFn:getOverview})
  if(q.isPending)return <Spinner />
  if(q.isError)return <ErrorMessage error={q.error} retry={()=>void q.refetch()} />
  const d=q.data
  const metrics=[['Products',d.products],['Orders',d.orders],['Customers',d.customers],['Recorded revenue',d.revenue.length?d.revenue.map(r=>money(r.amount,r.currency)).join(' / '):'No payments recorded'],['Pending orders',d.pending],['Completed orders',d.completed],['Low-stock variants',d.low],['Out-of-stock variants',d.out]]
  const charts=[{title:'Order statistics',data:d.status.map(row=>({...row,name:titleCase(row.name)})),field:'value'},{title:'Sales performance',data:d.best,field:'units'},{title:'Popular categories',data:d.categories,field:'units'}]
  const dateRows=[...new Set(d.trend.map(r=>r.date))].map(date=>({date,...Object.fromEntries(d.trend.filter(r=>r.date===date).map(r=>[r.currency,r.amount/100]))}))
  return <><AdminTitle title="Store overview" /><div className="metric-grid">{metrics.map(([label,value])=><article className="panel metric" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    <div className="admin-order-grid">
      <section className="panel"><h2>Revenue trends</h2>{dateRows.length?<ResponsiveContainer width="100%" height={240}><LineChart data={dateRows}><CartesianGrid strokeDasharray="4 4" /><XAxis dataKey="date" /><YAxis /><Tooltip />{d.revenue.map((r,i)=><Line key={r.currency} type="monotone" dataKey={r.currency} stroke={['#285cf7','#1e8861','#945ad4'][i%3]} strokeWidth={2} />)}</LineChart></ResponsiveContainer>:<p className="muted">Verified payments will appear here.</p>}</section>
      {charts.map(chart=><section className="panel" key={chart.title}><h2>{chart.title}</h2>{chart.data.length?<ResponsiveContainer width="100%" height={240}><BarChart data={chart.data}><CartesianGrid strokeDasharray="4 4" /><XAxis dataKey="name" tick={{fontSize:11}} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey={chart.field} fill="#285cf7" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer>:<p className="muted">No data yet.</p>}</section>)}
      <section className="panel"><h2>Recent orders</h2>{d.recent_orders.length?<ul className="clean-list">{d.recent_orders.map(o=><li key={o.id}><Link to={'/admin/orders/'+o.id}>{o.reference}</Link><small>{titleCase(o.status)}</small></li>)}</ul>:<p className="muted">No orders yet.</p>}</section>
      <section className="panel"><h2>Recent customers</h2>{d.recent_customers.length?<ul className="clean-list">{d.recent_customers.map(c=><li key={c.id}><strong>{c.full_name||c.email}</strong><small>{new Date(c.created_at).toLocaleDateString('en-NG')}</small></li>)}</ul>:<p className="muted">No customers yet.</p>}</section>
      <section className="panel"><h2>Best sellers</h2>{d.best.length?<ul className="clean-list">{d.best.map(product=><li key={product.name}>{product.name}<small>{product.units} sold</small></li>)}</ul>:<p className="muted">Delivered sales will appear here.</p>}</section>
    </div></>
}
