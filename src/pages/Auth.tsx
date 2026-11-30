import { useId, useState } from 'react'
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { changePassword, login, sendRecovery } from '@/services/auth'
import { ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'

type Mode = 'login' | 'forgot-password' | 'reset-password'

const copy = {
  login: { heading: 'Admin sign in.', action: 'Sign in' },
  'forgot-password': { heading: 'Forgot your password?', action: 'Send reset link' },
  'reset-password': { heading: 'Set a new password.', action: 'Update password' },
}

const schema = (mode: Mode) => z.object({
  email: mode === 'reset-password' ? z.string() : z.string().trim().pipe(z.email().max(254)),
  password: mode === 'forgot-password' ? z.string() : z.string().min(mode === 'login' ? 1 : 8, mode === 'login' ? 'Enter your password.' : 'Use at least 8 characters.').max(128),
  confirmation: z.string(),
  remember: z.boolean(),
}).refine(values => mode !== 'reset-password' || values.confirmation === values.password, {
  path: ['confirmation'], message: 'Passwords do not match.',
})

type Values = z.infer<ReturnType<typeof schema>>

function PasswordField({ label, autoComplete, field, error }: {
  label: string; autoComplete: string; field: UseFormRegisterReturn; error?: string
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return <div className="auth-password">
    <label htmlFor={id}>{label}</label>
    <div className="input-with-button">
      <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete}
        aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined} {...field} />
      <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()} aria-controls={id}
        onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
    </div>
    {error && <span className="field-error" id={id + '-error'}>{error}</span>}
  </div>
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const [notice, setNotice] = useState('')
  const [error, setError] = useState<Error>()
  const { user, loading, recovery, finishRecovery } = useAuth()
  const navigate = useNavigate()
  const { state, search } = useLocation()
  const from = typeof state?.from === 'string' && /^\/admin(?:\/|$)/.test(state.from) && !state.from.includes('\\')
    ? state.from : '/admin'
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema(mode)),
    defaultValues: { email: '', password: '', confirmation: '', remember: false },
  })

  if (mode === 'login' && user) return <Navigate to={recovery ? '/reset-password' : from} replace />

  const submit = handleSubmit(async values => {
    setError(undefined)
    setNotice('')
    try {
      if (mode === 'login') {
        await login(values.email, values.password, values.remember)
        navigate(from, { replace: true })
      } else if (mode === 'forgot-password') {
        await sendRecovery(values.email)
        setNotice('If this email has an admin account, a reset link is on its way. Open the link in this browser.')
      } else {
        await changePassword(values.password)
        finishRecovery()
        navigate('/admin', { replace: true })
      }
    } catch (failure) { setError(failure as Error) }
  })

  return <div className="shell page">
    <Seo title={copy[mode].heading} privatePage />
    <div className="auth-layout">
      <div className="auth-visual">
        <img className="hero-poster auth-phone" src="/images/showcase-glacier.webp" alt="" decoding="async" />
        <div><span className="eyebrow">CHILL GADGETS</span><h2>Store administration</h2></div>
      </div>
      <div className="auth-form">
        <span className="auth-icon"><LockKeyhole size={22} /></span>
        <h1>{copy[mode].heading}</h1>
        {mode === 'login' && <p>Sign in to manage the store.</p>}
        {new URLSearchParams(search).has('error') && <p role="alert">This link is invalid or has expired. Request a new reset link.</p>}
        {mode === 'reset-password' && (loading || !user || !recovery)
          ? loading ? <Spinner /> : <p>Open your reset link first. <Link className="accent" to="/forgot-password">Request another link.</Link></p>
          : <form className="stack" onSubmit={submit}>
            {mode !== 'reset-password' && <label>Email
              <input type="email" autoComplete={mode === 'login' ? 'username' : 'email'}
                aria-invalid={Boolean(errors.email)} {...register('email')} />
              {errors.email && <span className="field-error">{errors.email.message}</span>}
            </label>}
            {mode !== 'forgot-password' && <PasswordField label="Password" field={register('password')}
              error={errors.password?.message} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}
            {mode === 'reset-password' && <PasswordField label="Confirm password" field={register('confirmation')}
              error={errors.confirmation?.message} autoComplete="new-password" />}
            {mode === 'login' && <div className="auth-options">
              <label className="check-field"><input type="checkbox" {...register('remember')} /> Remember me</label>
              <Link className="text-link" to="/forgot-password">Forgot password?</Link>
            </div>}
            {error && <ErrorMessage error={error} />}
            {notice && <p role="status">{notice}</p>}
            <button className="button primary" disabled={isSubmitting || (mode === 'login' && loading)}>{copy[mode].action} <ArrowRight size={16} /></button>
          </form>}
        {mode !== 'login' && <p><Link className="accent" to="/login">Back to admin sign in</Link></p>}
      </div>
    </div>
  </div>
}
