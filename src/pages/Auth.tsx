import { lazy, Suspense, useRef, useState } from 'react'
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { changePassword, login, sendRecovery, signup } from '@/services/auth'
import { ErrorBoundary, ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { phoneDigits } from '@/lib/format'

const Scene=lazy(()=>import('@/components/three/ConceptScene'))
type Mode='login'|'signup'|'forgot-password'|'reset-password'
const headlines={login:'Welcome back.',signup:'Create your account.','forgot-password':'Forgot your password?','reset-password':'Set a new password.'}
const schema=(mode:Mode)=>z.object({
  name:mode==='signup'?z.string().trim().min(2).max(120):z.string(),
  email:mode==='reset-password'?z.string():z.email().max(254),
  phone:mode==='signup'?z.string().refine(v=>/^[1-9][0-9]{9,14}$/.test(phoneDigits(v)),'Enter a valid phone number.'):z.string(),
  password:mode==='forgot-password'?z.string():z.string().min(mode==='login'?1:8,'Use at least 8 characters.').max(128),
  confirmation:z.string(),terms:z.boolean(),
}).superRefine((v,ctx)=>{
  if ((mode==='signup'||mode==='reset-password')&&v.confirmation!==v.password) ctx.addIssue({code:'custom',path:['confirmation'],message:'Passwords do not match.'})
  if (mode==='signup'&&!v.terms) ctx.addIssue({code:'custom',path:['terms'],message:'Accept the terms to continue.'})
})
type Values=z.infer<ReturnType<typeof schema>>

export default function AuthPage({mode}:{mode:Mode}) {
  const [show,setShow]=useState(false)
  const [notice,setNotice]=useState('')
  const [error,setError]=useState<Error>()
  const [ready,setReady]=useState(false)
  const {user,loading,recovery}=useAuth()
  const navigate=useNavigate()
  const {state,search}=useLocation()
  const progress=useRef(.04)
  const reduced=useReducedMotion()
  const from=typeof state?.from==='string'&&state.from.startsWith('/')&&!state.from.startsWith('//')?state.from:'/account'
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm<Values>({resolver:zodResolver(schema(mode)),defaultValues:{name:'',email:'',phone:'',password:'',confirmation:'',terms:false}})
  if (mode==='login'&&user) return <Navigate to={from} replace />
  const submit=handleSubmit(async values=>{
    setError(undefined);setNotice('')
    try {
      switch(mode) {
        case 'login': await login(values.email,values.password);navigate(from,{replace:true});break
        case 'signup': {
          const result=await signup(values.email,values.password,values.name,values.phone)
          if (result.session) navigate('/account',{replace:true})
          else setNotice('Check your email for a link to verify your account.')
          break
        }
        case 'forgot-password': await sendRecovery(values.email);setNotice('If this email has an account, a recovery link is on its way.');break
        case 'reset-password': await changePassword(values.password);sessionStorage.removeItem('cg-recovery');navigate('/account',{replace:true});break
      }
    } catch(e) {setError(e as Error)}
  })
  const field=(key: keyof Omit<Values,'terms'>, label:string,type:string,autoComplete:string)=><label>{label}
    <span className={key==='password'?'input-with-button':''}><input type={type} autoComplete={autoComplete} aria-invalid={Boolean(errors[key])} {...register(key)} />{key==='password'&&<button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={17} />:<Eye size={17} />}</button>}</span>
    {errors[key]&&<span className="field-error">{errors[key]?.message}</span>}</label>
  return <div className="shell page"><Seo title={headlines[mode]} privatePage /><div className="auth-layout"><div className="auth-visual">
    <div className="orbit orbit-one" /><div className="orbit orbit-two" /><img className="hero-poster" src="/images/hero.webp" alt="" />
    {!reduced&&<div className={`hero-canvas ${ready?'is-ready':''}`}><ErrorBoundary fallback={null}><Suspense fallback={null}><Scene finish="#607bb9" progress={progress} onReady={()=>setReady(true)} /></Suspense></ErrorBoundary></div>}
    <div><span className="eyebrow">CHILL GADGETS</span><h2>Premium gadgets.<br />Trusted deals.</h2></div>
  </div><div className="auth-form"><span className="auth-icon"><LockKeyhole size={22} /></span><h1>{headlines[mode]}</h1>
    {new URLSearchParams(search).has('error')&&<p role="alert">This link is invalid or has expired. Request a new email to continue.</p>}
    {mode==='reset-password'&&(loading||!user||!recovery)?loading?<Spinner />:<p>Open your recovery link first. <Link className="accent" to="/forgot-password">Request another link.</Link></p>:
      <form className="stack" onSubmit={submit}>
        {mode==='signup'&&field('name','Full name','text','name')}
        {mode!=='reset-password'&&field('email','Email','email','email')}
        {mode==='signup'&&field('phone','Phone number','tel','tel')}
        {mode!=='forgot-password'&&field('password','Password',show?'text':'password',mode==='login'?'current-password':'new-password')}
        {(mode==='signup'||mode==='reset-password')&&field('confirmation','Confirm password',show?'text':'password','new-password')}
        {mode==='signup'&&<><label className="check-field"><input type="checkbox" {...register('terms')} /><span>I accept the <Link to="/terms" target="_blank">terms of use</Link>.</span></label>{errors.terms&&<span className="field-error">{errors.terms.message}</span>}</>}
        {mode==='login'&&<Link className="text-link" to="/forgot-password">Forgot password?</Link>}
        {error&&<ErrorMessage error={error} />}{notice&&<p role="status">{notice}</p>}
        <button className="button primary" disabled={isSubmitting}>{({login:'SIGN IN',signup:'CREATE ACCOUNT','forgot-password':'SEND RECOVERY LINK','reset-password':'UPDATE PASSWORD'})[mode]} <ArrowRight size={16} /></button>
      </form>}
    <p>{mode==='login'?<>New to CHILL GADGETS? <Link className="accent" to="/signup">Create an account</Link></>:<Link className="accent" to="/login">Back to sign in</Link>}</p>
  </div></div></div>
}
