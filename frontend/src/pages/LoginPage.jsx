import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { AuthLayout } from '../components/auth/AuthLayout'
import { Button } from '../components/ui/Button'
import { FormAlert } from '../components/ui/FormAlert'
import { TextField } from '../components/ui/Field'
import { PasswordField } from '../components/ui/PasswordField'
import { useAuth } from '../auth/useAuth'
import { getErrorMessage, getFieldErrors } from '../lib/errors'
import { strings } from '../lib/strings'
import { usePageTitle } from '../hooks/usePageTitle'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const copy = strings.auth.login

export function LoginPage() {
  usePageTitle(copy.pageTitle)
  const { login, sessionExpired, clearSessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from
  const redirectTo = from ? `${from.pathname}${from.search || ''}` : '/'

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')
  }

  const validate = () => {
    const next = {}
    if (!form.email.trim()) next.email = copy.errors.emailRequired
    else if (!emailPattern.test(form.email.trim())) next.email = copy.errors.emailInvalid
    if (!form.password) next.password = copy.errors.passwordRequired
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting || !validate()) return

    setSubmitting(true)
    setFormError('')
    try {
      clearSessionExpired?.()
      await login({ email: form.email.trim(), password: form.password })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const details = getFieldErrors(error)
      if (Object.keys(details).length) setErrors((current) => ({ ...current, ...details }))
      setFormError(getErrorMessage(error, copy.errors.fallback))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div>
        <h1 className="text-[38px] leading-[1.02] tracking-[-0.04em] sm:text-[44px]">
          {copy.title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {copy.subtitle}
        </p>

        {sessionExpired ? (
          <div className="mt-6">
            <FormAlert tone="info">{copy.sessionExpired}</FormAlert>
          </div>
        ) : null}

        {formError ? (
          <div className="mt-6">
            <FormAlert>{formError}</FormAlert>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <TextField
            label={copy.email}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={copy.emailPlaceholder}
            icon={Mail}
            value={form.email}
            onChange={update('email')}
            error={errors.email}
            maxLength={255}
            required
          />
          <PasswordField
            label={copy.password}
            name="password"
            autoComplete="current-password"
            placeholder={copy.passwordPlaceholder}
            value={form.password}
            onChange={update('password')}
            error={errors.password}
            maxLength={1024}
          />
          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            {copy.submit}
          </Button>
        </form>

        <p className="mt-7 text-sm text-muted">
          {copy.newHere}{' '}
          <Link
            to="/register"
            className="font-semibold text-accent underline-offset-4 hover:underline"
          >
            {copy.createShop}
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
