import { useState,type FormEvent } from 'react'
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query'
import { Link,useNavigate,useParams } from 'react-router-dom'
import { ArrowLeft,Copy,Plus,Trash2 } from 'lucide-react'
import { AdminTitle,Pages,MediaField,formText,optional,majorToMinor,mapText,stringMap,requireMedia,useAdminRefresh } from '../components/AdminUI'
import { Dialog,Empty,ErrorMessage,Spinner } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'
import { addProductBrand,cloneProduct,deleteImage,deleteProduct,deleteVariant,getAdminProduct,getAdminProducts,saveImage,saveProduct,saveVariant } from '@/services/admin'
import { getBrands,getCategories } from '@/services/store'
import { conditionLabel,money,slugify } from '@/lib/format'
import { useSettings } from '@/hooks/useCatalogue'
import type { Brand,Product,Variant } from '@/types/store'

export function AdminProducts() {
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  const query=useQuery({queryKey:['admin-products',search,page],queryFn:()=>getAdminProducts(search,page)})
  const navigate=useNavigate()
  const refresh=useAdminRefresh()
  const clone=useMutation({mutationFn:cloneProduct,onSuccess:id=>{refresh();navigate('/admin/products/'+id)}})
  return <><AdminTitle title="Products"><Link className="button primary" to="/admin/products/new"><Plus size={17} /> Add product</Link></AdminTitle>
    <section className="panel stack"><label>Search products<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} /></label>
    {clone.isError&&<ErrorMessage error={clone.error} />}
    {query.isPending?<Spinner />:query.isError?<ErrorMessage error={query.error} />:!query.data.rows.length?<Empty title="No products found" />:<div className="table-wrap"><table><thead><tr><th>Product</th><th>Brand</th><th>Variants</th><th>Publication</th><th>Actions</th></tr></thead><tbody>
      {query.data.rows.map(p=><tr key={p.id}><td><Link to={'/admin/products/'+p.id}>{p.name}</Link>{p.demo&&<small> · Demo</small>}</td><td>{p.brands.name}</td><td>{p.product_variants.length}</td><td>{p.published?'Published':'Draft'}</td><td><button className="button subtle" onClick={()=>clone.mutate(p.id)} disabled={clone.isPending}><Copy size={15} /> Duplicate</button></td></tr>)}
    </tbody></table></div>}<Pages page={page} count={query.data?.count??0} setPage={setPage} /></section></>
}

function VariantEditor({ product, variant, close }: {product: Product;variant?: Variant;close:()=>void}) {
  const refresh=useAdminRefresh()
  const [error,setError]=useState<Error>()
  const save=useMutation({mutationFn:async (data:FormData)=>saveVariant(product.id,variant?.id??null,{
    sku:formText(data,'sku'),price:majorToMinor(formText(data,'price')),previous_price:optional(data,'previous_price')?majorToMinor(formText(data,'previous_price')):null,
    ...(variant ? {} : { stock:Number(formText(data,'stock')) }),low_stock_at:Number(formText(data,'low_stock_at')),condition:formText(data,'condition'),active:data.has('active'),
    options:stringMap(formText(data,'options')),color_hex:optional(data,'color_hex'),image_url:requireMedia(optional(data,'image_url')),model_url:requireMedia(optional(data,'model_url')),
  }),onSuccess:()=>{refresh();close()},onError:e=>setError(e)})
  return <Dialog title={variant?'Edit variant':'Add variant'} close={close} className="admin-dialog"><form className="stack" onSubmit={e=>{e.preventDefault();save.mutate(new FormData(e.currentTarget))}}>
    <div className="form-grid">
      <label>SKU<input name="sku" defaultValue={variant?.sku} required maxLength={100} /></label><label>Condition<select name="condition" defaultValue={variant?.condition??'new'}>{['new','uk-used','used'].map(c=><option value={c} key={c}>{conditionLabel(c)}</option>)}</select></label>
      <label>Price<input name="price" type="number" min={0} step=".01" defaultValue={variant?variant.price/100:undefined} required /></label><label>Previous price<input name="previous_price" type="number" min={0} step=".01" defaultValue={variant?.previous_price?variant.previous_price/100:undefined} /></label>
      {!variant&&<label>Starting stock<input name="stock" type="number" min={0} defaultValue={0} required /></label>}<label>Low-stock threshold<input name="low_stock_at" type="number" min={0} defaultValue={variant?.low_stock_at??3} required /></label><label>Colour hex<input name="color_hex" pattern="#[a-fA-F0-9]{6}" placeholder="#4D8DFF" defaultValue={variant?.color_hex??''} /></label>
    </div>
    {variant&&<Link className="text-link" to={'/admin/inventory?sku='+encodeURIComponent(variant.sku)}>Adjust stock in inventory</Link>}
    <label>Configuration<textarea rows={6} name="options" placeholder={'model = Model name\nstorage = 256GB\ncolour = Blue\nbattery-health = 90%'} defaultValue={mapText(variant?.options)} /><small>Use one Key = Value per line. Supported keys include RAM, processor, graphics, screen size, compatibility, cosmetic-condition, physical-defects, included-accessories and warranty.</small></label>
    <div className="form-grid"><MediaField name="image_url" label="Variant image" value={variant?.image_url??''} /><MediaField name="model_url" label="Variant GLB" kind="model" value={variant?.model_url??''} /></div>
    <label className="check-field"><input name="active" type="checkbox" defaultChecked={variant?.active??true} /> Available in catalogue</label>
    {error&&<ErrorMessage error={error} />}<button className="button primary" disabled={save.isPending}>Save variant</button>
  </form></Dialog>
}

function GalleryEditor({product}:{product:Product}) {
  const refresh=useAdminRefresh()
  const [add,setAdd]=useState(false)
  const save=useMutation({mutationFn:async (data:FormData)=>{
    const url=requireMedia(optional(data,'url'))
    if(!url) throw new Error('Add a gallery image.')
    return saveImage(product.id,{url,alt:formText(data,'alt'),label:formText(data,'label'),position:Number(formText(data,'position'))})
  },onSuccess:()=>{setAdd(false);refresh()}})
  const remove=useMutation({mutationFn:deleteImage,onSuccess:refresh})
  return <section className="panel stack"><div className="admin-title"><h2>Image gallery</h2><button className="button subtle" type="button" onClick={()=>setAdd(true)}><Plus size={16} /> Add image</button></div>
    {remove.isError&&<ErrorMessage error={remove.error} />}
    {!product.product_images.length&&<p className="muted">Add views of the front, back, side and included accessories.</p>}
    <div className="gallery-admin">{[...product.product_images].sort((a,b)=>a.position-b.position).map(i=><article key={i.id}><Image src={i.url} alt={i.alt} /><span>{i.label||'Image '+i.position}</span><button className="icon-button" aria-label="Remove image" onClick={()=>remove.mutate(i.id)} disabled={remove.isPending}><Trash2 size={16} /></button></article>)}</div>
    {add&&<Dialog title="Add gallery image" close={()=>setAdd(false)}><form className="stack" onSubmit={e=>{e.preventDefault();save.mutate(new FormData(e.currentTarget))}}><MediaField name="url" label="Image" /><label>Alt text<input name="alt" required /></label><label>Angle or label<input name="label" placeholder="e.g. Front" /></label><label>Position<input name="position" type="number" min={0} defaultValue={product.product_images.length} /></label>{save.isError&&<ErrorMessage error={save.error} />}<button className="button primary" disabled={save.isPending}>Save image</button></form></Dialog>}
  </section>
}

export function AdminProduct() {
  const {id}=useParams()
  const current=useQuery({queryKey:['admin-product',id],queryFn:()=>getAdminProduct(id!),enabled:!!id})
  const categories=useQuery({queryKey:['categories'],queryFn:getCategories})
  const brands=useQuery({queryKey:['brands'],queryFn:getBrands})
  const cache = useQueryClient()
  const currency=useSettings().data?.currency
  const navigate=useNavigate()
  const refresh=useAdminRefresh()
  const [variant,setVariant]=useState<Variant|null>()
  const [confirm,setConfirm]=useState<{kind:'product'|'variant';id:string}>()
  const [saved,setSaved]=useState(false)
  const [addingBrand, setAddingBrand] = useState(false)
  const [brandChoice, setBrandChoice] = useState<string>()
  const p=current.data
  const brand = useMutation({
    mutationFn: async (form: FormData) => {
      const name = formText(form, 'name')
      const slug = slugify(name)
      if (!name || !slug) throw new Error('Enter a brand name with letters or numbers.')
      const existing = brands.data?.find(item => item.slug === slug)
      return existing ?? await addProductBrand(name, slug)
    },
    onSuccess: item => {
      cache.setQueryData<Brand[]>(['brands'], previous =>
        [...(previous ?? []).filter(brand => brand.id !== item.id), item].sort((a, b) => a.name.localeCompare(b.name)))
      setBrandChoice(item.id)
      setAddingBrand(false)
      refresh()
    },
  })
  const save=useMutation({mutationFn:async (data:FormData)=>{
    const slug=formText(data,'slug')||slugify(formText(data,'name'))
    if(slug==='iphone-18-concept')throw new Error('This slug is reserved for the homepage design study.')
    return saveProduct(id??null,{slug,name:formText(data,'name'),description:formText(data,'description'),category_id:formText(data,'category_id'),brand_id:formText(data,'brand_id'),
    cover_url:requireMedia(optional(data,'cover_url')),model_url:requireMedia(optional(data,'model_url')),warranty:formText(data,'warranty'),delivery_info:formText(data,'delivery_info'),specifications:stringMap(formText(data,'specifications')),
    featured:data.has('featured'),bestseller:data.has('bestseller'),published:data.has('published')})
  },onSuccess:key=>{setSaved(true);refresh();if(!id)navigate('/admin/products/'+key,{replace:true})}})
  const remove=useMutation({mutationFn:async ()=>{if(!confirm)return
    if(confirm.kind==='product')await deleteProduct(confirm.id);else await deleteVariant(confirm.id)
  },onSuccess:()=>{if(confirm?.kind==='product')navigate('/admin/products',{replace:true});setConfirm(undefined);refresh()}})
  if(categories.isPending||brands.isPending||id&&current.isPending)return <Spinner />
  if(categories.isError||brands.isError||current.isError)return <ErrorMessage error={categories.error??brands.error??current.error} />
  if(id&&!p)return <Empty title="Product unavailable" />
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setSaved(false);save.mutate(new FormData(e.currentTarget))}
  return <><AdminTitle title={id?'Edit product':'Add product'}><Link className="button subtle" to="/admin/products"><ArrowLeft size={16} /> Products</Link></AdminTitle>
    <div className="stack"><form className="panel stack" key={id??'new'} onSubmit={submit}>
      <div className="form-grid"><label>Name<input name="name" defaultValue={p?.name} required maxLength={120} /></label><label>Slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={p?.slug} placeholder="Created from the name when blank" /></label>
      <label>Category<select required name="category_id" defaultValue={p?.category_id??''}><option value="">Select category</option>{categories.data?.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <div className="product-brand-field"><label>Brand<select required name="brand_id" value={brandChoice ?? p?.brand_id ?? ''} onChange={event => setBrandChoice(event.target.value)}><option value="">Select brand</option>{brands.data?.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <button className="button subtle" type="button" onClick={() => { brand.reset(); setAddingBrand(true) }}><Plus size={16} /> Add brand</button>
      </div></div>
      {!categories.data?.length && <p>Add a <Link to="/admin/categories" className="accent">category</Link> before saving.</p>}
      <label>Description<textarea name="description" rows={4} defaultValue={p?.description} /></label>
      <div className="form-grid"><label>Warranty<textarea name="warranty" defaultValue={p?.warranty} /></label><label>Delivery information<textarea name="delivery_info" defaultValue={p?.delivery_info} /></label></div>
      <label>Specifications<textarea name="specifications" rows={5} defaultValue={mapText(p?.specifications)} placeholder={'Display = …\nProcessor = …\nBattery = …'} /><small>One Key = Value per line.</small></label>
      <div className="form-grid"><MediaField name="cover_url" label="Cover image" value={p?.cover_url??''} /><MediaField name="model_url" label="Product GLB" kind="model" value={p?.model_url??''} /></div>
      <div className="inline-fields">{([['featured','Featured'],['bestseller','Best seller'],['published','Published']] as const).map(([key,label])=><label className="check-field" key={key}><input type="checkbox" name={key} defaultChecked={p?.[key]??false} />{label}</label>)}</div>
      {save.isError&&<ErrorMessage error={save.error} />}{saved&&<p role="status">Product saved.</p>}
      <div className="inline-fields"><button className="button primary" disabled={save.isPending}>Save product</button>{p&&<button className="button danger" type="button" onClick={()=>setConfirm({kind:'product',id:p.id})}><Trash2 size={16} /> Delete product</button>}</div>
    </form>
    {p&&<><section className="panel stack"><div className="admin-title"><h2>Variants and pricing</h2><button type="button" className="button subtle" onClick={()=>setVariant(null)}><Plus size={16} /> Add variant</button></div>
      {!p.product_variants.length?<p className="muted">Add a variant to set price, stock and configurations.</p>:<div className="table-wrap"><table><thead><tr><th>SKU</th><th>Condition</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{p.product_variants.map(v=><tr key={v.id}><td>{v.sku}</td><td>{conditionLabel(v.condition)}</td><td>{money(v.price,currency)}</td><td>{v.stock}</td><td><div className="inline-fields"><button className="button subtle" onClick={()=>setVariant(v)}>Edit</button><button className="icon-button" aria-label={'Delete '+v.sku} onClick={()=>setConfirm({kind:'variant',id:v.id})}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>}
    </section><GalleryEditor product={p} /></>}
    </div>
    {addingBrand && <Dialog title="Add brand" close={() => setAddingBrand(false)}><form className="stack" onSubmit={event => {
      event.preventDefault(); brand.mutate(new FormData(event.currentTarget))
    }}>
      <label>Brand name<input name="name" required maxLength={100} placeholder="e.g. Apple" /></label>
      {brand.isError && <ErrorMessage error={brand.error} />}
      <button className="button primary" disabled={brand.isPending}>Save brand</button>
    </form></Dialog>}
    {p&&variant!==undefined&&<VariantEditor product={p} variant={variant??undefined} close={()=>setVariant(undefined)} />}
    {confirm&&<Dialog title={'Delete '+confirm.kind+'?'} close={()=>setConfirm(undefined)}><div className="stack"><p>The listing will be removed. Existing order receipts will retain their saved details.</p>{remove.isError&&<ErrorMessage error={remove.error} />}<button className="button danger" disabled={remove.isPending} onClick={()=>remove.mutate()}>Confirm deletion</button></div></Dialog>}
  </>
}
