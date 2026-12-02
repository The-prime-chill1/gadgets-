import { supabase } from '@/lib/supabase'
import { checked } from './store'
export type MediaKind = 'image' | 'model'
const imageTypes: Record<string,string> = { jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',avif:'image/avif' }
const catalogueBucket = 'store-media'
const orderBucket = 'order-photos'

async function uploadFile(file: File, kind: MediaKind, bucket: string, prefix: string, progress: (value:number)=>void) {
  const extension=file.name.split('.').pop()?.toLowerCase() ?? ''
  const type=kind==='image'?imageTypes[extension]:extension==='glb'?'model/gltf-binary':''
  if(!type) throw new Error(kind==='image'?'Choose a JPEG, PNG, WebP or AVIF image.':'Choose a self-contained GLB model.')
  if(file.size===0 || file.size>(kind==='image'?8:24)*1024*1024) throw new Error(kind==='image'?'Images must be under 8 MB.':'3D models must be under 24 MB.')
  if(kind==='image'){
    const bitmap=await createImageBitmap(file).catch(()=>null)
    if(!bitmap) throw new Error('The image could not be decoded.')
    bitmap.close()
  } else {
    const signature=new Uint8Array(await file.slice(0,12).arrayBuffer())
    if(signature.length<12 || String.fromCharCode(...signature.slice(0,4))!=='glTF' || new DataView(signature.buffer).getUint32(4,true)!==2 || new DataView(signature.buffer).getUint32(8,true)!==file.size) throw new Error('Choose a valid glTF 2.0 binary model.')
  }
  const {data:{session}}=await supabase.auth.getSession()
  if(!session) throw new Error('Sign in again to upload assets.')
  const path=`${prefix}/${crypto.randomUUID()}.${extension}`
  const base=import.meta.env.VITE_SUPABASE_URL.replace(/\/$/,'')
  await new Promise<void>((resolve,reject)=>{
    const request=new XMLHttpRequest()
    request.open('POST',`${base}/storage/v1/object/${bucket}/${path}`)
    request.setRequestHeader('apikey',import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    request.setRequestHeader('Authorization','Bearer '+session.access_token)
    request.setRequestHeader('Content-Type',type)
    request.setRequestHeader('cache-control',bucket===orderBucket?'private, max-age=60':'public, max-age=31536000, immutable')
    request.upload.onprogress=event=>{if(event.lengthComputable)progress(Math.round(event.loaded/event.total*100))}
    request.timeout=90000
    request.onload=()=>request.status>=200&&request.status<300?resolve():reject(new Error(`Upload failed (${request.status}).`))
    request.onerror=()=>reject(new Error('The upload connection failed.'))
    request.ontimeout=()=>reject(new Error('The upload timed out.'))
    request.send(file)
  })
  return path
}

export async function uploadMedia(file: File, kind: MediaKind, progress: (value:number)=>void) {
  const path = await uploadFile(file, kind, catalogueBucket, kind, progress)
  return supabase.storage.from(catalogueBucket).getPublicUrl(path).data.publicUrl
}

export const uploadOrderPhoto = (order: string, file: File, progress: (value:number)=>void) =>
  uploadFile(file, 'image', orderBucket, order, progress)

export const deleteOrderPhoto = async (path: string) =>
  checked(await supabase.storage.from(orderBucket).remove([path]))

export async function getOrderPhotos(order: string) {
  const bucket = supabase.storage.from(orderBucket)
  const objects = checked(await bucket.list(order, {limit: 100, sortBy: {column:'created_at',order:'asc'}})) ?? []
  const paths = objects.filter(file => file.id).map(file => order + '/' + file.name)
  if (!paths.length) return []
  const photos = checked(await bucket.createSignedUrls(paths, 300)) ?? []
  return photos.flatMap(photo => photo.path && photo.signedUrl ? [{ path: photo.path, url: photo.signedUrl }] : [])
}
