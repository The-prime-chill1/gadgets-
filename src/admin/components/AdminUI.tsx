import { useRef,useState,type ReactNode } from 'react'
import { ArrowLeft,ArrowRight,Upload } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { ErrorMessage } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'
import { uploadMedia,type MediaKind } from '@/services/media'
import { StoreSetupError } from '@/services/store'

export function AdminTitle({title,children}:{title:string;children?:ReactNode}) {
  return <div className="admin-title"><h1>{title}</h1>{children}</div>
}
export function AdminDataError({ error, retry, feature }: { error: Error; retry: () => void; feature: string }) {
  if (!(error instanceof StoreSetupError)) return <ErrorMessage error={error} retry={retry} />
  return <ErrorMessage error={new Error(`${feature} is unavailable. Run the dashboard repair in Supabase, then try again.`)} retry={retry} />
}
export function Pages({page,count,setPage}:{page:number;count:number;setPage:(number:number)=>void}) {
  if(!page&&count<=30) return null
  return <div className="pagination"><button className="button subtle" disabled={!page} onClick={()=>setPage(page-1)}><ArrowLeft size={16} /> Previous</button><span>Page {page+1}</span><button className="button subtle" disabled={(page+1)*30>=count} onClick={()=>setPage(page+1)}>Next <ArrowRight size={16} /></button></div>
}
export function useAdminRefresh() {
  const client=useQueryClient()
  return ()=>void client.invalidateQueries({predicate:q=>q.queryKey[0]!=='admin-role'})
}
export function MediaField({name,label,value = '',kind='image'}:{name:string;label:string;value?:string;kind?:MediaKind}) {
  const [url,setUrl]=useState(value)
  const [progress,setProgress]=useState<number>()
  const [error,setError]=useState<Error>()
  const ref=useRef<HTMLInputElement>(null)
  async function choose(file?:File) {
    if(!file) return
    setError(undefined);setProgress(0)
    try {setUrl(await uploadMedia(file,kind,setProgress))}
    catch(e){setError(e as Error)}
    finally{setProgress(undefined);if(ref.current)ref.current.value=''}
  }
  return <div className="media-field">
    <label>{label}<input name={name} value={url} placeholder={kind==='image'?'https://… or upload an image':'https://… or upload a GLB'} onChange={e=>setUrl(e.target.value)} /></label>
    {kind==='image'&&url&&<div className="media-preview"><Image src={url} alt={label+' preview'} /></div>}
    <input hidden type="file" accept={kind==='image'?'.jpg,.jpeg,.png,.webp,.avif':'.glb'} ref={ref} onChange={e=>void choose(e.target.files?.[0])} />
    <button type="button" className="button subtle" onClick={()=>ref.current?.click()} disabled={progress!==undefined}><Upload size={15} />{progress===undefined?'Upload '+(kind==='image'?'image':'3D model'):'Uploading '+progress+'%'}</button>
    {progress!==undefined&&<progress value={progress} max={100} aria-label="Upload progress" />}
    {error&&<ErrorMessage error={error} />}
  </div>
}
export const formText=(data:FormData,key:string)=>String(data.get(key)??'').trim()
export const optional=(data:FormData,key:string)=>formText(data,key)||null
export function majorToMinor(value:string) {
  const result=Math.round(Number(value)*100)
  if(!value||!Number.isSafeInteger(result)||result<0||result>2147483647)throw new Error('Enter a valid amount.')
  return result
}
export function stringMap(value:string) {
  if(!value.trim()) return {}
  const rows=value.split('\n').map(line=>line.trim()).filter(Boolean)
  return Object.fromEntries(rows.map(line=>{const sep=line.indexOf('=');if(sep<1)throw new Error('Enter each specification as Key = Value.');return [line.slice(0,sep).trim().toLowerCase(),line.slice(sep+1).trim()]}))
}
export const mapText=(values:Record<string,string>={})=>Object.entries(values).map(([k,v])=>k+' = '+v).join('\n')
export function requireMedia(value:string|null) {
  if(value&&!/^https:\/\/[^\s]+$/i.test(value)&&!/^\/(?!\/)[^\s]+$/.test(value)) throw new Error('Use an HTTPS media URL or a local asset path.')
  return value
}
