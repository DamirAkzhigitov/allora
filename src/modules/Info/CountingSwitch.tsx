import { useSyncExternalStore } from 'react'
import { countingIsOff, setCountingOff } from '../../api/counts.ts'

function subscribe(update: () => void) {
  window.addEventListener('storage', update)
  return () => window.removeEventListener('storage', update)
}

/** For anyone who wants to be left out, and for our own browsers. */
export function CountingSwitch() {
  const off = useSyncExternalStore(subscribe, countingIsOff, () => false)
  return (
    <label className="privacy-switch">
      <input
        type="checkbox"
        checked={off}
        onChange={(event) => {
          setCountingOff(event.target.checked)
          // Browsers send this event to other tabs only
          window.dispatchEvent(new Event('storage'))
        }}
      />
      Do not count my visits in this browser
    </label>
  )
}
