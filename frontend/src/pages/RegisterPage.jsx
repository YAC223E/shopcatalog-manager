import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Store } from 'lucide-react'
import { AuthLayout } from '../components/auth/AuthLayout'
import { Button } from '../components/ui/Button'
import { FormAlert } from '../components/ui/FormAlert'
import { TextField } from '../components/ui/Field'
import { PasswordField } from '../components/ui/PasswordField'
import { PasswordStrengthMeter } from '../components/ui/PasswordStrengthMeter'
import { useToast } from '../components/ui/useToast'
import { useAuth } from '../auth/useAuth'
import { getErrorMessage, getFieldErrors } from '../lib/errors'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_POLICY_HINT,
  validatePassword,
} from '../lib/passwordPolicy'
import { strings } from '../lib/strings'
import { usePageTitle } from '../hooks/usePageTitle'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const copy = strings.auth.register

export function RegisterPage() {
  usePageTitle(copy.pageTitle)
  const { register } = useAuth()
  const navigate = useNavigate()
  const { push } = useToast()
  const [form, setForm] = useState({
    shop_name: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')
  }

  const validate = () => {
    const next = {}
    if (form.shop_name.trim().length < 2) next.shop_name = copy.errors.shopNameMin
    else if (form.shop_name.trim().length > 120) {
      next.shop_name = copy.errors.shopNameMax
    }
    if (!form.email.trim()) next.email = copy.errors.emailRequired
    else if (form.email.trim().length > 255) next.email = copy.errors.emailMax
    else if (!emailPattern.test(form.email.trim())) next.email = copy.errors.emailInvalid

    const passwordError = validatePassword(form.password)
    if (passwordError) next.password = passwordError

    if (!form.confirm) next.confirm = copy.errors.confirmRequired
    else if (form.confirm !== form.password) next.confirm = copy.errors.confirmMismatch
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting || !validate()) return

    setSubmitting(true)
    setFormError('')
    try {
      const user = await register({
        shop_name: form.shop_name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      push({
        title: copy.welcomeTitle(user.shop_name),
        description: copy.welcomeDescription,
        tone: 'success',
      })
      navigate('/', { replace: true })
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

        {formError ? (
          <div className="mt-6">
            <FormAlert>{formError}</FormAlert>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <TextField
            label={copy.shopName}
            name="shop_name"
            type="text"
            autoComplete="organization"
            placeholder={copy.shopNamePlaceholder}
            icon={Store}
            value={form.shop_name}
            onChange={update('shop_name')}
            error={errors.shop_name}
            maxLength={120}
            required
          />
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
          <div>
            <PasswordField
              label={copy.password}
              name="password"
              autoComplete="new-password"
              placeholder={copy.passwordPlaceholder}
              value={form.password}
              onChange={update('password')}
              error={errors.password}
              hint={!errors.password ? PASSWORD_POLICY_HINT : undefined}
              maxLength={PASSWORD_MAX_LENGTH}
            />
            <PasswordStrengthMeter password={form.password} />
          </div>
          <PasswordField
            label={copy.confirm}
            name="confirm"
            autoComplete="new-password"
            placeholder={copy.confirmPlaceholder}
            value={form.confirm}
            onChange={update('confirm')}
            error={errors.confirm}
            maxLength={PASSWORD_MAX_LENGTH}
          />
          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            {copy.submit}
          </Button>
        </form>

        <p className="mt-7 text-sm text-muted">
          {copy.haveAccount}{' '}
          <Link
            to="/login"
            className="font-semibold text-accent underline-offset-4 hover:underline"
          >
            {copy.signIn}
          </Link>
        </p>

        <p className="mt-8 text-xs leading-relaxed text-faint">
          {copy.privacy}
        </p>
      </div>
    </AuthLayout>
  )
}
