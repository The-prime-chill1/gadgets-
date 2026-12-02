import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Upload, X } from 'lucide-react'
import { AdminTitle, formText, useAdminRefresh } from '../components/AdminUI'
import { Dialog, ErrorMessage, Spinner } from '@/components/common/Feedback'
import { createStaffOrder, findOrderVariants } from '@/services/admin'
import { deleteOrderPhoto, getOrderPhotos, uploadOrderPhoto } from '@/services/media'

type Line = { variant_id: string; label: string; quantity: number; stock: number }
const deliveryFields = [
  ['name', 'Customer name', 'text', 120],
  ['email', 'Customer email', 'email', 254],
  ['phone', 'Phone number', 'tel', 30],
  ['whatsapp', 'WhatsApp number (optional)', 'tel', 30],
  ['state', 'State', 'text', 100],
  ['city', 'City', 'text', 100],
] as const

export default function StaffOrder() {
  const navigate = useNavigate()
  const refresh = useAdminRefresh()
  const request = useRef(crypto.randomUUID())
  const [sku, setSku] = useState('')
  const [selected, setSelected] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const products = useQuery({ queryKey: ['staff-order-variants', sku], queryFn: () => findOrderVariants(sku) })
  const save = useMutation({
    mutationFn: (fields: FormData) => {
      const text = (key: string) => formText(fields, key)
      return createStaffOrder(request.current, {
        name: text('name'), email: text('email'), phone: text('phone'), whatsapp: text('whatsapp'),
        state: text('state'), city: text('city'), address: text('address'), instructions: text('instructions'),
      }, lines.map(({ variant_id, quantity }) => ({ variant_id, quantity })))
    },
    onSuccess: (id) => { refresh(); navigate('/admin/orders/' + id + '#order-photos', { replace: true }) },
  })

  function addLine() {
    const variant = products.data?.find(item => item.id === selected)
    if (!variant || lines.some(line => line.variant_id === selected)) return
    setLines([...lines, {
      variant_id: variant.id, label: variant.products.name + ' · ' + variant.sku, quantity: 1, stock: variant.stock,
    }])
    setSelected('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (lines.length && !save.isPending) save.mutate(new FormData(event.currentTarget))
  }

  return <><AdminTitle title="New order"><Link className="button subtle" to="/admin/orders">All orders</Link></AdminTitle>
    <form className="panel stack" onSubmit={submit}>
      <h2>Customer and delivery</h2>
      <div className="form-grid">{deliveryFields.map(([key, label, type, maxLength]) => <label key={key}>{label}
        <input name={key} type={type} maxLength={maxLength} required={key !== 'whatsapp'} />
      </label>)}</div>
      <label>Delivery address<textarea name="address" rows={3} minLength={6} maxLength={500} required /></label>
      <label>Delivery instructions (optional)<textarea name="instructions" rows={2} maxLength={1000} /></label>
      <h2>Items</h2>
      <div className="form-grid">
        <label>Find item by SKU<input type="search" value={sku} onChange={event => { setSku(event.target.value); setSelected('') }} /></label>
        <label>In-stock variant<select value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">{products.isPending ? 'Loading inventory…' : 'Select an item'}</option>
          {products.data?.filter(item => !lines.some(line => line.variant_id === item.id)).map(item =>
            <option key={item.id} value={item.id}>{item.products.name} · {item.sku} · {item.stock} in stock</option>)}
        </select></label>
      </div>
      {products.isError && <ErrorMessage error={products.error} />}
      <button className="button subtle" type="button" disabled={!selected} onClick={addLine}><Plus size={15} /> Add item</button>
      {lines.map(line => <div className="staff-order-line" key={line.variant_id}>
        <strong>{line.label}</strong>
        <label>Quantity<input type="number" min={1} max={Math.min(20, line.stock)} required value={line.quantity || ''}
          onChange={event => {
            const quantity = event.currentTarget.valueAsNumber || 0
            setLines(items => items.map(item => item.variant_id === line.variant_id ? { ...item, quantity } : item))
          }} /></label>
        <button className="icon-button" type="button" aria-label={'Remove ' + line.label} onClick={() =>
          setLines(items => items.filter(item => item.variant_id !== line.variant_id))}><X size={17} /></button>
      </div>)}
      <p className="muted">Prices, delivery fees and stock are verified when the order is saved. You can upload photos on the saved order.</p>
      <button className="button primary" disabled={!lines.length || save.isPending}>{save.isPending ? 'Saving order…' : 'Save order'}</button>
      {save.isError && <ErrorMessage error={save.error} />}
    </form>
  </>
}

export function OrderPhotos({ id }: { id: string }) {
  const client = useQueryClient()
  const key = ['admin-order-photos', id]
  const [progress, setProgress] = useState(0)
  const [deleting, setDeleting] = useState<string>()
  const photos = useQuery({ queryKey: key, queryFn: () => getOrderPhotos(id), refetchInterval: 240_000 })
  const upload = useMutation({
    mutationFn: (file: File) => { setProgress(0); return uploadOrderPhoto(id, file, setProgress) },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  })
  const remove = useMutation({
    mutationFn: deleteOrderPhoto,
    onSuccess: () => { setDeleting(undefined); return client.invalidateQueries({ queryKey: key }) },
  })

  return <section className="panel stack" id="order-photos" aria-labelledby="order-photos-title">
    <h2 id="order-photos-title">Order photos</h2>
    <p className="muted">These photos are available to administrators.</p>
    {photos.isPending && <Spinner />}
    {photos.isError && <ErrorMessage error={photos.error} />}
    {photos.data?.length === 0 && <p className="muted">No photos have been added.</p>}
    {Boolean(photos.data?.length) && <div className="order-photo-grid">{photos.data?.map((photo, index) =>
      <div className="stack" key={photo.path}>
        <a href={photo.url} target="_blank" rel="noreferrer" aria-label={`Open order photo ${index+1}`}>
          <img src={photo.url} alt={`Order photo ${index+1}`} loading="lazy" />
        </a>
        <button className="button subtle" type="button" aria-label={`Delete order photo ${index+1}`} onClick={() => { remove.reset(); setDeleting(photo.path) }}>Remove photo</button>
      </div>)}</div>}
    <label><span><Upload size={15} /> Upload photo</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={upload.isPending}
        onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) upload.mutate(file) }} />
    </label>
    {upload.isPending && <progress aria-label="Photo upload progress" value={progress} max={100} />}
    {upload.isError && <ErrorMessage error={upload.error} />}
    {upload.isSuccess && <p role="status">Photo added.</p>}
    {deleting && <Dialog title="Remove order photo?" close={() => { if (!remove.isPending) setDeleting(undefined) }}><div className="stack">
      <p>This permanently removes the attachment from the order.</p>
      <button className="button danger" type="button" disabled={remove.isPending} onClick={() => remove.mutate(deleting)}>{remove.isPending ? 'Removing…' : 'Remove photo permanently'}</button>
      {remove.isError && <ErrorMessage error={remove.error} />}
    </div></Dialog>}
  </section>
}
