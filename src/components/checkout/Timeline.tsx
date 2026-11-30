import { Check, Clock3, X } from 'lucide-react'
import { statuses, type Status, type TimelineEntry } from '@/types/store'
import { titleCase } from '@/lib/format'

export default function Timeline({ status, history }: { status: Status; history: TimelineEntry[] }) {
  const entries = [...history].sort((a,b) => a.created_at.localeCompare(b.created_at))
  const current = statuses.indexOf(status)
  const steps = status === 'cancelled' ? [...new Set<Status>(['pending',...entries.map(e=>e.status),'cancelled'])] : statuses.filter(s=>s!=='cancelled')
  return <ol className="timeline">{steps.map(step => {
    const event = entries.find(e=>e.status===step)
    const passed=Boolean(event) || status !== 'cancelled' && statuses.indexOf(step)<=current
    return <li key={step} className={passed?'passed':''} aria-current={step===status?'step':undefined}>
      <span>{step==='cancelled'?<X size={15} />:passed?<Check size={15} />:<Clock3 size={15} />}</span><div><strong>{titleCase(step)}</strong>{event && <small>{new Date(event.created_at).toLocaleString('en-NG')}</small>}</div>
    </li>
  })}</ol>
}
