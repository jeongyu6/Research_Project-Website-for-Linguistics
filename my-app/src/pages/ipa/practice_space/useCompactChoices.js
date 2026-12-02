import { useLayoutEffect, useRef } from 'react'

// Measure the button layout each time, so a compact layout cannot cause
// the picker and buttons to alternate as their heights change.
// On phones the visible height changes every time the browser's address bar
// slides in or out (and when the on-screen keyboard opens). Deciding the layout
// from that height made the activity switch between buttons and dropdowns over
// and over while scrolling, which looked like shaking. On touch screens, use
// the small viewport height (100svh) instead: it does not change with the
// address bar. Desktop behaviour is unchanged (returns null there).
function stableTouchViewportHeight() {
  if (typeof window.matchMedia !== 'function') return null
  if (!window.matchMedia('(pointer: coarse)').matches) return null
  if (typeof CSS === 'undefined' || !CSS.supports?.('height', '100svh')) return null
  const ruler = document.createElement('div')
  Object.assign(ruler.style, {
    position: 'fixed', top: '0', left: '0', width: '0', height: '100svh',
    visibility: 'hidden', pointerEvents: 'none',
  })
  document.body.append(ruler)
  const height = ruler.getBoundingClientRect().height
  ruler.remove()
  return height > 0 ? height : null
}

export default function useCompactChoices() {
  const workspaceRef = useRef(null)

  useLayoutEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace) return
    let frame
    let disposed = false
    const measure = () => {
      // Preserve the current controls between choosing an answer and placing or
      // submitting it. Reconsider the layout after focus leaves the activity.
      if (workspace.contains(document.activeElement)) return
      // Never hide or reflow the live controls: native select menus can close
      // when their display changes, including during a countdown tick.
      const probe = workspace.cloneNode(true)
      probe.removeAttribute('data-compact-choices')
      probe.removeAttribute('id')
      probe.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
      probe.setAttribute('aria-hidden', 'true')
      probe.inert = true
      Object.assign(probe.style, {
        position: 'absolute', visibility: 'hidden', pointerEvents: 'none',
        width: `${workspace.getBoundingClientRect().width}px`,
        boxSizing: 'border-box', top: '0', left: '0',
      })
      workspace.parentElement.append(probe)
      const viewport = window.visualViewport
      const screen = workspace.closest('.ipa-screen')
      const screenStyle = screen && getComputedStyle(screen)
      const verticalPadding = screenStyle
        ? parseFloat(screenStyle.paddingTop) + parseFloat(screenStyle.paddingBottom)
        : 0
      const availableHeight = (stableTouchViewportHeight() ?? viewport?.height ?? window.innerHeight) - verticalPadding
      const bounds = probe.getBoundingClientRect()
      const overflows = bounds.height > availableHeight + 1 || probe.scrollWidth > probe.clientWidth + 1
      probe.remove()
      if (workspace.hasAttribute('data-compact-choices') !== overflows) {
        workspace.toggleAttribute('data-compact-choices', overflows)
      }
    }
    const schedule = () => {
      if (disposed) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    resize?.observe(workspace)
    const mutations = new MutationObserver((records) => {
      const contentChanged = records.some(({ target }) => {
        const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement
        return !element?.closest('.question-timer')
      })
      if (contentChanged) schedule()
    })
    mutations.observe(workspace, { childList: true, characterData: true, subtree: true })
    workspace.addEventListener('focusout', schedule)
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    document.fonts?.ready.then(schedule)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      resize?.disconnect()
      mutations.disconnect()
      workspace.removeEventListener('focusout', schedule)
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
    }
  }, [])

  return workspaceRef
}
