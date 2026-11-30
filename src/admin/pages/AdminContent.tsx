import { useState,type FormEvent } from 'react'
import { useMutation,useQuery } from '@tanstack/react-query'
import { Plus,Trash2 } from 'lucide-react'
import { AdminTitle,Pages,MediaField,formText,majorToMinor,requireMedia,useAdminRefresh } from '../components/AdminUI'
import { Dialog,Empty,ErrorMessage,Spinner } from '@/components/common/Feedback'
import { getAdminRows,saveAdminRow,deleteAdminRow,type AdminTable } from '@/services/admin'

type Field = { key:string; label:string; kind?:'text'|'textarea'|'checkbox'|'price'|'number'|'date'|'media'|'link'; required?:boolean }
type Config = { title:string; table:AdminTable; fields:Field[]; columns:string[]; readonly?:boolean; deletable?:boolean }
const textField=(key:string,label:string,required=false):Field=>({key,label,required})
const image:Field={key:'image_url',label:'Image',kind:'media'}
const active:Field={key:'active',label:'Active',kind:'checkbox'}
const slug=textField('slug','Slug',true), name=textField('name','Name',true)
const description:Field={key:'description',label:'Description',kind:'textarea'}
const start:Field={key:'starts_at',label:'Starts',kind:'date'}, end:Field={key:'ends_at',label:'Ends',kind:'date'}
export const content:Record<string,Config>={
  categories:{title:'Categories',table:'categories',fields:[name,slug,description,image],columns:['name','slug','description']},
  brands:{title:'Brands',table:'brands',fields:[name,slug],columns:['name','slug']},
  promotions:{title:'Promotional banners',table:'promotions',fields:[textField('title','Title',true),description,image,{key:'link',label:'Store link',kind:'link'},start,end,active],columns:['title','active','starts_at','ends_at']},
  coupons:{title:'Coupons',table:'coupons',fields:[textField('code','Code',true),{key:'percent',label:'Discount percent',kind:'number',required:true},start,end,active],columns:['code','percent','active']},
  delivery:{title:'Delivery zones',table:'delivery_zones',fields:[name,textField('state','State',true),textField('city','City (blank for state-wide)'),{key:'fee',label:'Delivery fee in store currency (blank for manual arrangement)',kind:'price'},active],columns:['name','state','city','fee','active']},
  faqs:{title:'FAQs',table:'faqs',fields:[textField('question','Question',true),{key:'answer',label:'Answer',kind:'textarea',required:true},{key:'position',label:'Display position',kind:'number'},active],columns:['question','position','active']},
  reviews:{title:'Reviews',table:'reviews',fields:[{key:'approved',label:'Published',kind:'checkbox'}],columns:['display_name','rating','body','approved']},
  messages:{title:'Contact messages',table:'contact_messages',fields:[],columns:['name','email','message','created_at'],readonly:true,deletable:true},
  subscribers:{title:'Newsletter subscribers',table:'newsletter_subscribers',fields:[],columns:['email','created_at'],readonly:true,deletable:true},
}
const labelOf=(s:string)=>s.replaceAll('_',' ').replace(/^./,x=>x.toUpperCase())
function show(value:unknown,key:string) {
  if(typeof value==='boolean') return value?'Yes':'No'
  if(key==='fee')return value===null?'Manual':String(Number(value)/100)
  if(typeof value==='string'&&key.endsWith('_at'))return new Date(value).toLocaleString('en-NG')
  return value===null||value===undefined||value===''?'—':String(value)
}
function localTime(raw:string) {
  if(!raw)return ''
  const time=new Date(raw)
  return new Date(time.getTime()-time.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function Fields({fields,row}:{fields:Field[];row?:Record<string,unknown>}) {
  return <div className="form-grid">{fields.map(field=>{
    const value=row?.[field.key]
    const str=value===null||value===undefined?'':String(value)
    if(field.kind==='media')return <MediaField key={field.key} name={field.key} label={field.label} value={str} />
    if(field.kind==='checkbox')return <label className="check-field" key={field.key}><input type="checkbox" name={field.key} defaultChecked={value===true} />{field.label}</label>
    if(field.kind==='textarea')return <label key={field.key}>{field.label}<textarea rows={4} name={field.key} defaultValue={str} required={field.required} /></label>
    return <label key={field.key}>{field.label}<input name={field.key} type={field.kind==='date'?'datetime-local':field.kind==='price'||field.kind==='number'?'number':'text'}
      step={field.kind==='price'?'.01':field.kind==='number'?'1':undefined} min={field.kind==='price'||field.kind==='number'?0:undefined} max={field.key==='percent'?100:undefined}
      defaultValue={field.kind==='date'?localTime(str):field.kind==='price'&&str?Number(str)/100:str} required={field.required} /></label>
  })}</div>
}
function collect(fields:Field[],data:FormData) {
  return Object.fromEntries(fields.map(f=>{
    const v=formText(data,f.key)
    if(f.kind==='checkbox')return [f.key,data.has(f.key)]
    if(f.kind==='number')return [f.key,Number(v)]
    if(f.kind==='price')return [f.key,v?majorToMinor(v):null]
    if(f.kind==='date')return [f.key,v?new Date(v).toISOString():null]
    if(f.kind==='media')return [f.key,requireMedia(v)||'']
    if(f.kind==='link'&&v) {
      if(f.key==='link'&&!/^\/(?!\/)[^\s]*$/.test(v))throw new Error('Use a store path such as /deals.')
      if(f.key!=='link'&&!/^https:\/\/[^\s]+$/.test(v))throw new Error('Use an HTTPS link for '+f.label+'.')
    }
    if(f.key==='currency'&&v){try{new Intl.NumberFormat('en-NG',{style:'currency',currency:v}).format(1)}catch{throw new Error('Enter a valid currency code.')};return [f.key,v.toUpperCase()]}
    return [f.key,f.key==='code'?v.toUpperCase():v]
  }))
}
function ContentTable({config,withPromotions=false}:{config:Config;withPromotions?:boolean}) {
  const [page,setPage]=useState(0)
  const [editing,setEditing]=useState<Record<string,unknown>|null>()
  const [deleting,setDeleting]=useState<string>()
  const q=useQuery({queryKey:['admin-content',config.table,page],queryFn:()=>getAdminRows(config.table,page)})
  const refresh=useAdminRefresh()
  const save=useMutation({mutationFn:async(data:FormData)=>saveAdminRow(config.table,editing?String(editing.id):null,collect(config.fields,data)),onSuccess:()=>{setEditing(undefined);refresh()}})
  const remove=useMutation({mutationFn:(id:string)=>deleteAdminRow(config.table,id),onSuccess:()=>{
    if (q.data?.rows.length === 1 && page > 0) setPage(page - 1)
    setDeleting(undefined)
    refresh()
  }})
  const showActions = !config.readonly || config.deletable
  return <section className="panel stack"><div className="admin-title">{withPromotions?<h2>{config.title}</h2>:<h1>{config.title}</h1>}{!config.readonly&&config.table!=='reviews'&&<button className="button subtle" onClick={()=>{save.reset();setEditing(null)}}><Plus size={16} /> Add entry</button>}</div>
    {q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:!q.data.rows.length?<Empty title="No entries yet" />:<div className="table-wrap"><table><thead><tr>{config.columns.map(col=><th key={col}>{labelOf(col)}</th>)}{showActions&&<th>Actions</th>}</tr></thead><tbody>
    {q.data.rows.map(row => <tr key={String(row.id ?? row.email)}>
      {config.columns.map(col => <td key={col}>{show(row[col], col)}</td>)}
      {showActions && <td><div className="inline-fields">
        {!config.readonly && <button type="button" className="button subtle" onClick={() => { save.reset(); setEditing(row) }}>{config.table === 'reviews' ? 'Moderate' : 'Edit'}</button>}
        <button type="button" className="icon-button" aria-label="Delete entry" onClick={() => { remove.reset(); setDeleting(String(row.id ?? row.email)) }}><Trash2 size={16} /></button>
      </div></td>}
    </tr>)}
    </tbody></table></div>}<Pages page={page} count={q.data?.count??0} setPage={setPage} />
    {editing!==undefined&&<Dialog title={editing?'Edit entry':'Add entry'} close={()=>setEditing(undefined)} className="admin-dialog"><form className="stack" onSubmit={e=>{e.preventDefault();save.mutate(new FormData(e.currentTarget))}}>
      {config.table==='reviews'&&<p>{String(editing?.body??'')}</p>}<Fields fields={config.fields} row={editing??undefined} />
      {save.isError&&<ErrorMessage error={save.error} />}<button className="button primary" disabled={save.isPending}>Save entry</button></form></Dialog>}
    {deleting&&<Dialog title="Delete this entry?" close={()=>setDeleting(undefined)}><div className="stack"><p>Confirm to remove this entry.</p>{remove.isError&&<ErrorMessage error={remove.error} />}<button className="button danger" disabled={remove.isPending} onClick={()=>remove.mutate(deleting)}>Delete entry</button></div></Dialog>}
  </section>
}
export function AdminContent({section}:{section:string}) {
  if(section==='promotions')return <div className="stack"><AdminTitle title="Promotions" /><ContentTable config={content.promotions} withPromotions /><ContentTable config={content.coupons} withPromotions /></div>
  return <ContentTable key={section} config={content[section]} />
}

const settingsFields:Field[]=[
  textField('store_name','Store name',true),{key:'logo_url',label:'Logo',kind:'media'},textField('whatsapp','WhatsApp number'),textField('phone','Store phone'),
  textField('email','Store email'),textField('address','Business address'),textField('hours','Business hours'),textField('currency','Currency code',true),
  ...['instagram','facebook','tiktok','map_url'].map((key):Field=>({key,label:labelOf(key),kind:'link'})),
  textField('hero_title','Homepage hero headline'),{key:'hero_description',label:'Homepage hero description',kind:'textarea'},textField('hero_product_slug','Featured phone slug'),
  {key:'delivery_text',label:'Delivery information',kind:'textarea'},{key:'returns_text',label:'Returns policy',kind:'textarea'},{key:'terms_text',label:'Terms of use',kind:'textarea'},
]
export function AdminSettings() {
  const q=useQuery({queryKey:['admin-content','site_settings'],queryFn:()=>getAdminRows('site_settings')})
  const refresh=useAdminRefresh()
  const save=useMutation({mutationFn:async(data:FormData)=>saveAdminRow('site_settings',true,collect(settingsFields,data)),onSuccess:refresh})
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();save.mutate(new FormData(e.currentTarget))}
  return <><AdminTitle title="Site settings" />{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:<form className="panel stack" onSubmit={submit}>
    <Fields fields={settingsFields} row={q.data.rows[0]} /><button className="button primary" disabled={save.isPending}>Save settings</button>{save.isSuccess&&<p role="status">Settings saved.</p>}{save.isError&&<ErrorMessage error={save.error} />}
  </form>}</>
}
