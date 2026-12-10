import { warmPublic, warmMedia } from '../utils/warm'

export default defineNitroPlugin(() => {
  // Pages tout de suite (le cache des pages se remplit), images plus tard et une à une
  setTimeout(() => { warmPublic().catch(() => {}) }, 10000)
  setTimeout(() => { warmMedia().catch(() => {}) }, 120000)
})
