// Keep only explicitly requested MP3s in this browser. No remote lookups.
function library(action, id, value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('riff-music-mp3', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('tracks')
    open.onerror = open.onblocked = () => reject(new Error('Storage unavailable'))
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('tracks', action === 'get' ? 'readonly' : 'readwrite')
        const store = tx.objectStore('tracks')
        const req = action === 'put' ? store.put(value, id) :
                    action === 'get' ? store.get(id) :
                    action === 'delete' ? store.delete(id) : store.clear()
        tx.oncomplete = () => resolve(req.result)
        tx.onabort = () => reject(tx.error)
      } catch(e) { reject(e) }
      finally { db.close() }
    }
  })
}
