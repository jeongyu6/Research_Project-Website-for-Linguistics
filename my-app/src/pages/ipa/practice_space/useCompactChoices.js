import { useLayoutEffect, useRef } from 'react'

// Measure the button layout each time, so a compact layout cannot cause
// the picker and buttons to alternate as their heights change.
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
      const availableHeight = (viewport?.height ?? window.innerHeight) - verticalPadding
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
