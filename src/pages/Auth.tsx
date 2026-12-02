import { useId, useState } from 'react'
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { isAuthApiError } from '@supabase/supabase-js'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { readPasswordLink, resetPasswordPath } from '@/lib/passwordLinks'
import { resetCallbackResult, type ResetCallbackResult } from '@/lib/supabase'
import { changePassword, login, logout, recoveryUrl, sendRecovery, verifyPasswordLink, verifyRecoveryCode } from '@/services/auth'
import { ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'

type Mode = 'login' | 'forgot-password' | 'reset-password'

const copy = {
  login: { heading: 'Admin sign in.', action: 'Sign in' },
  'forgot-password': { heading: 'Forgot your password?', action: 'Send reset link' },
  'reset-password': { heading: 'Set a new password.', action: 'Update password' },
}

const schema = (mode: Mode, needsCode: boolean) => z.object({
  email: mode === 'reset-password' && !needsCode ? z.string() : z.string().trim().pipe(z.email().max(254)),
  code: needsCode ? z.string().trim().regex(/^\d{6}$/, 'Enter the six-digit code from your reset email.') : z.string(),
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
  const [invalidLink, setInvalidLink] = useState<string>()
  const [leaving, setLeaving] = useState(false)
  const [callbackState, setCallbackState] = useState<ResetCallbackResult | 'pending' | undefined>(resetCallbackResult ? 'pending' : undefined)
  const { user, loading, recovery, startRecovery, finishRecovery } = useAuth()
  const navigate = useNavigate()
  const { state, search, hash } = useLocation()
  const fragment = new URLSearchParams(hash.slice(1))
  const query = new URLSearchParams(search)
  const passwordLink = mode === 'reset-password' ? readPasswordLink(fragment, 'recovery') ?? readPasswordLink(query, 'recovery') : null
  const linkLocation = search + hash
  const resetError = invalidLink === linkLocation || [query, fragment].some(params => params.has('error') || params.has('error_code'))
  const usableLink = resetError ? null : passwordLink
  const needsCode = mode === 'reset-password' && !usableLink && !(user && recovery && !resetError)
  const checkingLegacyLink = !passwordLink && callbackState === 'pending'
  const resetHelp = resetError || callbackState === 'failed'
    ? 'This reset link is invalid, expired, or already used.'
    : callbackState === 'wrong-browser'
      ? 'This older link only works in the browser that requested it.'
      : 'The reset link did not include a valid reset token.'
  const onRecoveryOrigin = window.location.origin === new URL(recoveryUrl).origin
  const from = typeof state?.from === 'string' && /^\/admin(?:\/|$)/.test(state.from) && !state.from.includes('\\')
    ? state.from : '/admin'
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema(mode, needsCode)),
    defaultValues: { email: '', code: '', password: '', confirmation: '', remember: false },
  })

  useEffect(() => {
    if (mode !== 'reset-password' || !resetCallbackResult) return
    let active = true
    void resetCallbackResult.then(result => {
      if (!active) return
      if (result === 'verified') startRecovery()
      setCallbackState(result)
    })
    return () => { active = false }
  }, [mode, startRecovery])

  if (mode === 'login' && user) return <Navigate to={recovery ? resetPasswordPath : from} replace />

  const submit = handleSubmit(async values => {
    setError(undefined)
    setNotice('')
    try {
      if (mode === 'login') {
        await login(values.email, values.password, values.remember)
        navigate(from, { replace: true })
      } else if (mode === 'forgot-password') {
        await sendRecovery(values.email)
        setNotice('If this email has an admin account, a reset email is on its way. Open its link or use the code in the email.')
      } else {
        if (loading || checkingLegacyLink) return
        if (usableLink || needsCode) {
          try {
            if (usableLink) await verifyPasswordLink(usableLink.token, usableLink.type)
            else await verifyRecoveryCode(values.email, values.code)
          } catch (failure) {
            if (isAuthApiError(failure) && (failure.status === 401 || failure.status === 403 || ['otp_expired', 'access_denied'].includes(failure.code ?? ''))) {
              if (usableLink) {
                setInvalidLink(linkLocation)
                return
              }
              throw new Error('That code is incorrect, expired, or already used. Check your latest reset email.')
            }
            throw failure
          }
          startRecovery()
          navigate(resetPasswordPath, { replace: true })
        }
        await changePassword(values.password)
        finishRecovery()
        navigate('/admin', { replace: true })
      }
    } catch (failure) {
      setError(mode === 'forgot-password' && isAuthApiError(failure) && failure.status === 429
        ? new Error('No new email was sent. Use your latest reset email if you have one, or wait before trying again.')
        : failure as Error)
    }
  })

  async function cancelRecovery() {
    setError(undefined)
    setLeaving(true)
    try {
      await logout()
      finishRecovery()
      navigate('/login', { replace: true })
    } catch (failure) {
      setError(failure as Error)
    } finally {
      setLeaving(false)
    }
  }

  return <div className="shell page">
    <Seo title={copy[mode].heading} privatePage />
    <div className="auth-layout">
      <div className="auth-visual">
        <img className="auth-phone" src="/images/showcase-glacier.webp" alt="" decoding="async" />
        <div><span className="eyebrow">CHILL GADGETS</span><h2>Store administration</h2></div>
      </div>
      <div className="auth-form">
        <span className="auth-icon"><LockKeyhole size={22} /></span>
        <h1>{copy[mode].heading}</h1>
        {mode === 'login' && <p>Sign in to manage the store.</p>}
        {mode === 'forgot-password' && !onRecoveryOrigin
          ? <a className="button primary" href={recoveryUrl}>Continue to password recovery <ArrowRight size={16} /></a>
          : mode === 'reset-password' && checkingLegacyLink ? <Spinner />
          : <form className="stack" onSubmit={submit}>
            {needsCode && <p>{resetHelp} Enter the six-digit code from your latest reset email below. <Link className="accent" to="/forgot-password">Request a new email</Link> only if you don’t have a usable code.</p>}
            {(mode !== 'reset-password' || needsCode) && <label>Email
              <input type="email" autoComplete={mode === 'login' ? 'username' : 'email'}
                aria-invalid={Boolean(errors.email)} {...register('email')} />
              {errors.email && <span className="field-error">{errors.email.message}</span>}
            </label>}
            {needsCode && <label>Reset code
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-invalid={Boolean(errors.code)} {...register('code')} />
              {errors.code && <span className="field-error">{errors.code.message}</span>}
            </label>}
            {mode !== 'forgot-password' && <PasswordField label={mode === 'reset-password' ? 'New password' : 'Password'} field={register('password')}
              error={errors.password?.message} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}
            {mode === 'reset-password' && <PasswordField label="Confirm password" field={register('confirmation')}
              error={errors.confirmation?.message} autoComplete="new-password" />}
            {mode === 'login' && <div className="auth-options">
              <label className="check-field"><input type="checkbox" {...register('remember')} /> Remember me</label>
              <Link className="text-link" to="/forgot-password">Forgot password?</Link>
            </div>}
            {notice && <p role="status">{notice}</p>}
            <button className="button primary" disabled={isSubmitting || leaving || (mode !== 'forgot-password' && loading)}>{isSubmitting && mode === 'reset-password' ? 'Updating password…' : copy[mode].action} <ArrowRight size={16} /></button>
          </form>}
        {error && <ErrorMessage error={error} />}
        {mode === 'forgot-password' && onRecoveryOrigin && <p>Already have a reset code? <Link className="accent" to={resetPasswordPath}>Enter it here.</Link></p>}
        {mode === 'reset-password' && recovery
          ? <button className="button subtle auth-cancel" type="button" disabled={leaving || isSubmitting} onClick={() => void cancelRecovery()}>Cancel and sign out</button>
          : mode !== 'login' && <p><Link className="accent" to="/login">Back to admin sign in</Link></p>}
      </div>
    </div>
  </div>
}
