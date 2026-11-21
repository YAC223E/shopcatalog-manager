import { useMutation, useQueryClient } from '@tanstack/react-query'
import { productsApi } from '../api/products'

/**
 * Inventory mutations. Successful changes invalidate both the list and the
 * dashboard so counts never drift between screens.
 */
export function useInventoryMutations() {
  const queryClient = useQueryClient()

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['product'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['categories'] })
  }

  const adjustStock = useMutation({
    mutationFn: ({ id, delta }) => productsApi.adjustStock(id, { delta }),
    onSuccess: refresh,
  })

  const setAvailability = useMutation({
    mutationFn: ({ id, isAvailable }) => productsApi.setAvailability(id, isAvailable),
    onSuccess: refresh,
  })

  const removeProduct = useMutation({
    mutationFn: (id) => productsApi.remove(id),
    onSuccess: refresh,
  })

  return { adjustStock, setAvailability, removeProduct }
}
