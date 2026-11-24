import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { ensureSession } from '../api/index.js'
import { errorText } from './presentation.js'

export function usePageData(fetchData) {
  const data = ref(null)
  const busy = ref(true)
  const error = ref('')
  let requestId = 0

  async function reload({ background = false } = {}) {
    if (!ensureSession()) return
    const currentId = ++requestId
    busy.value = !background
    error.value = ''
    try {
      const next = await fetchData()
      if (currentId === requestId) data.value = next
    } catch (failure) {
      if (currentId === requestId) {
        data.value = null
        error.value = errorText(failure)
      }
    } finally {
      if (currentId === requestId) busy.value = false
    }
  }

  onShow(() => reload())
  return { data, busy, error, reload }
}
