import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, ImagePlus, UploadCloud, X } from 'lucide-react'
import clsx from 'clsx'
import { productsApi } from '../../api/products'
import { Button } from '../ui/Button'
import { DialogShell } from '../ui/DialogShell'
import { ErrorState } from '../ui/ErrorState'
import { FormAlert } from '../ui/FormAlert'
import { TextAreaField, TextField } from '../ui/Field'
import { ProductImage } from '../ui/ProductImage'
import { Skeleton } from '../ui/Skeleton'
import { useToast } from '../ui/useToast'
import { CURRENCY } from '../../lib/format'
import { getErrorMessage, getFieldErrors } from '../../lib/errors'
import { strings } from '../../lib/strings'

const MAX_IMAGE_MB = 5
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const TITLE_ID = 'product-form-title'

const copy = strings.form
const errors = copy.errors

function DrawerHeader({ onClose, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6 sm:py-5">
      <div>
        <h2 id={TITLE_ID} className="text-[24px]">
          {copy.title}
        </h2>
        <p className="mt-1 text-xs text-muted">
          {copy.subtitle}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        disabled={disabled}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-raised hover:text-cream disabled:opacity-50"
        aria-label={copy.close}
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  )
}

export function ProductFormDrawer({ productId, onClose }) {
  const isEdit = Boolean(productId)
  const productQuery = useQuery({
    queryKey: ['product', productId],
    queryFn: () => productsApi.get(productId),
    enabled: isEdit,
  })

  return (
    <DialogShell
      open
      onClose={onClose}
      labelledBy={TITLE_ID}
      variant="sheet"
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-[570px] overflow-hidden rounded-none border-y-0 border-r-0 bg-panel sm:rounded-l-[30px] sm:border-l"
    >
      {isEdit && productQuery.isLoading ? (
        <ProductDrawerSkeleton onClose={onClose} />
      ) : null}

      {isEdit && productQuery.isError ? (
        <div className="flex h-full flex-col">
          <DrawerHeader onClose={onClose} />
          <div className="flex flex-1 items-center p-5 sm:p-6">
            <ErrorState
              compact
              title={copy.loadErrorTitle}
              message={copy.loadErrorMessage}
              onRetry={() => productQuery.refetch()}
            />
          </div>
        </div>
      ) : null}

      {(!isEdit || productQuery.isSuccess) && (
        <ProductForm
          product={productQuery.data?.product || null}
          isEdit={isEdit}
          onClose={onClose}
        />
      )}
    </DialogShell>
  )
}

function ProductDrawerSkeleton({ onClose }) {
  return (
    <div className="flex h-full flex-col" aria-busy="true">
      <DrawerHeader onClose={onClose} />
      <div className="flex-1 space-y-6 p-5 sm:p-6">
        <span className="sr-only">{copy.loading}</span>
        <Skeleton className="aspect-[2/1] w-full rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  )
}

function ProductForm({ product, isEdit, onClose }) {
  const queryClient = useQueryClient()
  const { push } = useToast()
  const fileInputRef = useRef(null)
  const contentRef = useRef(null)

  const [values, setValues] = useState(() => ({
    name: product?.name || '',
    price: product?.price !== undefined && product?.price !== null ? String(product.price) : '',
    stock: product?.stock !== undefined ? String(product.stock) : '0',
    category: product?.category || '',
    description: product?.description || '',
  }))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [dragging, setDragging] = useState(false)

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: productsApi.categories,
    staleTime: 60_000,
  })

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  const mutation = useMutation({
    mutationFn: (formData) =>
      isEdit ? productsApi.update(product.id, formData) : productsApi.create(formData),
    onSuccess: ({ product: saved }) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product', saved.id] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      push({
        title: isEdit ? copy.toasts.savedTitle : copy.toasts.addedTitle,
        description: isEdit
          ? copy.toasts.savedDescription(saved.name)
          : copy.toasts.addedDescription(saved.name),
        tone: 'success',
      })
      onClose()
    },
  })

  const update = (field) => (event) => {
    const value = event.target.value
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  const scrollToTop = () => {
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const validateImage = (file) => {
    if (!file) return errors.imageFile
    if (!ACCEPTED_TYPES.includes(file.type)) return errors.imageType
    if (file.size > MAX_IMAGE_BYTES) return errors.imageSize(MAX_IMAGE_MB)
    return ''
  }

  const chooseFile = (file) => {
    if (!file) return
    const error = validateImage(file)
    if (error) {
      setFieldErrors((current) => ({ ...current, image: error }))
      return
    }
    setFieldErrors((current) => ({ ...current, image: undefined }))
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleFileInput = (event) => {
    chooseFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    chooseFile(event.dataTransfer.files?.[0])
  }

  const validate = () => {
    const next = {}

    if (values.name.trim().length < 2) {
      next.name = errors.nameMin
    } else if (values.name.trim().length > 160) {
      next.name = errors.nameMax
    }

    const priceText = values.price.trim()
    const priceValue = Number(priceText)
    if (!priceText) {
      next.price = errors.priceRequired
    } else if (!Number.isFinite(priceValue) || priceValue < 0) {
      next.price = errors.priceInvalid
    } else if (priceValue > 99_999_999.99) {
      next.price = errors.priceMax
    }

    const stockText = values.stock.trim()
    if (!/^\d+$/.test(stockText)) {
      next.stock = errors.stockWhole
    } else if (Number(stockText) > 1_000_000) {
      next.stock = errors.stockMax
    }

    if (values.category.trim().length > 80) {
      next.category = errors.categoryMax
    }
    if (values.description.trim().length > 2000) {
      next.description = errors.descriptionMax
    }

    if (imageFile) {
      const imageError = validateImage(imageFile)
      if (imageError) next.image = imageError
    }

    setFieldErrors((current) => ({ ...current, ...next }))
    if (Object.keys(next).length) scrollToTop()
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (mutation.isPending) return
    if (!validate()) return

    setFormError('')
    const formData = new FormData()
    formData.append('name', values.name.trim())
    formData.append('price', values.price.trim())
    formData.append('stock', values.stock.trim())
    formData.append('category', values.category.trim() || copy.defaultCategory)
    formData.append('description', values.description.trim())
    if (imageFile) formData.append('image', imageFile)

    try {
      await mutation.mutateAsync(formData)
    } catch (error) {
      const details = getFieldErrors(error)
      if (Object.keys(details).length) {
        setFieldErrors((current) => ({ ...current, ...details }))
        scrollToTop()
      } else {
        setFormError(getErrorMessage(error, errors.fallback))
      }
    }
  }

  const existingImage = product?.image_url
  const previewSrc = imagePreview || existingImage
  const imageError = fieldErrors.image
  const busy = mutation.isPending

  return (
    <div className="flex h-full flex-col">
      <DrawerHeader onClose={onClose} disabled={busy} />

      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div
          ref={contentRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-cream">{copy.photo}</p>
            <p className="text-[11px] text-faint">{copy.optional}</p>
          </div>

          <div className="mt-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileInput}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />

            {previewSrc ? (
              <div className="relative overflow-hidden rounded-2xl border border-line bg-inset">
                <ProductImage
                  src={previewSrc}
                  alt={copy.photoAlt(values.name)}
                  category={values.category}
                  className="aspect-[2/1] w-full"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-10">
                  <p className="min-w-0 truncate text-xs font-medium text-cream/85">
                    {imageFile ? imageFile.name : copy.currentPhoto}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.change}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={clsx(
                  'group flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-8 text-center transition-colors',
                  dragging
                    ? 'border-accent/60 bg-accent/[0.06]'
                    : imageError
                      ? 'border-coral/40 bg-coral/[0.03]'
                      : 'border-line-strong bg-inset/60 hover:border-accent/40 hover:bg-accent/[0.03]',
                )}
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-line bg-raised text-accent transition-transform group-hover:-translate-y-0.5">
                  <UploadCloud className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-3 text-sm font-semibold text-cream">
                  {copy.addPhoto}
                </span>
                <span className="mt-1 text-xs text-faint">
                  {copy.photoFormats(MAX_IMAGE_MB)}
                </span>
              </button>
            )}

            {imageError ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-coral" role="alert">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {imageError}
              </p>
            ) : null}
          </div>

          <div className="mt-6 space-y-5">
            {formError ? <FormAlert>{formError}</FormAlert> : null}

            <TextField
              label={copy.name}
              name="name"
              value={values.name}
              onChange={update('name')}
              error={fieldErrors.name}
              placeholder={copy.namePlaceholder}
              maxLength={160}
              autoFocus
              data-autofocus="true"
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <TextField
                label={copy.price}
                name="price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={values.price}
                onChange={update('price')}
                error={fieldErrors.price}
                placeholder="18500"
                suffix={CURRENCY}
                required
              />
              <TextField
                label={copy.stock}
                name="stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={values.stock}
                onChange={update('stock')}
                error={fieldErrors.stock}
                placeholder="0"
                required
              />
            </div>

            <TextField
              label={copy.category}
              name="category"
              value={values.category}
              onChange={update('category')}
              error={fieldErrors.category}
              placeholder={copy.categoryPlaceholder}
              list="product-category-options"
              maxLength={80}
              hint={copy.categoryHint}
            />
            <datalist id="product-category-options">
              {(categoriesQuery.data?.categories || []).map((category) => (
                <option key={category.name} value={category.name} />
              ))}
            </datalist>

            <TextAreaField
              label={copy.description}
              name="description"
              value={values.description}
              onChange={update('description')}
              error={fieldErrors.description}
              placeholder={copy.descriptionPlaceholder}
              rows={4}
              maxLength={2000}
              hint={copy.descriptionHint(values.description.length)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-line bg-panel px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-6">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={busy}
            className="flex-1 sm:flex-none"
          >
            {copy.cancel}
          </Button>
          <Button type="submit" loading={busy} className="flex-1 sm:flex-none">
            {isEdit ? copy.save : copy.create}
          </Button>
        </div>
      </form>
    </div>
  )
}
