import { useEffect, useRef } from 'react'

// Touch + mouse drag-and-drop using pointer events (the browser's built-in
// HTML drag-and-drop does not work with fingers on phones and tablets).
//
// Drag sources: spread getSourceProps(payload, label) on a button.
// Drop targets: give the element data-drop-target="<id>".
// A quick tap still works as a normal click (select, then tap a target).
// While dragging, the closest target within reach of the finger is highlighted,
// so the drop zones are effectively larger than the drawn circles/boxes.

const START_DISTANCE = 6
const EDGE = 48
const HOVER_CLASS = 'drop-target-hover'

function findDropTarget(x, y, root) {
  const scope = root ?? document
  let best = null
  let bestDistance = Infinity
  for (const target of scope.querySelectorAll('[data-drop-target]')) {
    if (target.getAttribute('aria-disabled') === 'true') continue
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const reach = Math.max(rect.width, rect.height) / 2 + Math.max(16, Math.min(rect.width, rect.height) * 0.35)
    const distance = Math.hypot(x - cx, y - cy)
    if (distance <= reach && distance < bestDistance) {
      best = target
      bestDistance = distance
    }
  }
  return best
}

function scrollableAncestor(element) {
  let node = element
  while (node && node !== document.body) {
    const style = getComputedStyle(node)
    if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1) return node
    node = node.parentElement
  }
  return null
}

export default function usePointerDrag({ onDrop, disabled = false, scopeRef }) {
  const drag = useRef(null)
  const suppressClick = useRef(false)
  const onDropRef = useRef(onDrop)
  onDropRef.current = onDrop

  function setHover(target) {
    const state = drag.current
    if (!state || state.hover === target) return
    state.hover?.classList.remove(HOVER_CLASS)
    target?.classList.add(HOVER_CLASS)
    state.hover = target
  }

  function cleanup() {
    const state = drag.current
    if (!state) return
    cancelAnimationFrame(state.frame)
    state.hover?.classList.remove(HOVER_CLASS)
    state.ghost?.remove()
    state.source?.classList.remove('drag-source-active')
    document.documentElement.classList.remove('is-pointer-dragging')
    drag.current = null
  }

  useEffect(() => cleanup, [])

  function autoScroll() {
    const state = drag.current
    if (!state?.dragging) return
    const { x, y } = state
    const viewportHeight = window.innerHeight
    if (y < EDGE) window.scrollBy({ top: -Math.ceil((EDGE - y) / 4), behavior: 'instant' })
    else if (y > viewportHeight - EDGE) window.scrollBy({ top: Math.ceil((y - (viewportHeight - EDGE)) / 4), behavior: 'instant' })
    const under = state.scroller
    if (under) {
      const rect = under.getBoundingClientRect()
      if (x < rect.left + EDGE) under.scrollLeft -= Math.ceil((rect.left + EDGE - x) / 4)
      else if (x > rect.right - EDGE) under.scrollLeft += Math.ceil((x - (rect.right - EDGE)) / 4)
    }
    setHover(findDropTarget(x, y, scopeRef?.current))
    state.frame = requestAnimationFrame(autoScroll)
  }

  function moveGhost(state) {
    const lift = state.pointerType === 'mouse' ? 0 : 36
    state.ghost.style.transform = `translate(${state.x}px, ${state.y - lift}px) translate(-50%, -50%)`
  }

  function getSourceProps(payload, label = payload) {
    return {
      'data-drag-source': '',
      draggable: false,
      onPointerDown(event) {
        if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return
        drag.current = {
          payload, label, pointerType: event.pointerType, pointerId: event.pointerId,
          startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY,
          source: event.currentTarget, dragging: false, hover: null, ghost: null, frame: 0, scroller: null,
        }
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* not supported */ }
      },
      onPointerMove(event) {
        const state = drag.current
        if (!state || state.pointerId !== event.pointerId) return
        state.x = event.clientX
        state.y = event.clientY
        if (!state.dragging) {
          if (Math.hypot(state.x - state.startX, state.y - state.startY) < START_DISTANCE) return
          state.dragging = true
          const ghost = document.createElement('div')
          ghost.className = 'drag-ghost'
          ghost.setAttribute('aria-hidden', 'true')
          ghost.textContent = state.label
          document.body.append(ghost)
          state.ghost = ghost
          state.source.classList.add('drag-source-active')
          document.documentElement.classList.add('is-pointer-dragging')
          state.frame = requestAnimationFrame(autoScroll)
        }
        event.preventDefault()
        moveGhost(state)
        state.ghost.style.visibility = 'hidden'
        const under = document.elementFromPoint(state.x, state.y)
        state.ghost.style.visibility = ''
        state.scroller = scrollableAncestor(under) ?? state.scroller
        setHover(findDropTarget(state.x, state.y, scopeRef?.current))
      },
      onPointerUp(event) {
        const state = drag.current
        if (!state || state.pointerId !== event.pointerId) return
        if (state.dragging) {
          suppressClick.current = true
          const target = state.hover ?? findDropTarget(event.clientX, event.clientY, scopeRef?.current)
          const payloadToDrop = state.payload
          cleanup()
          if (target) onDropRef.current?.(payloadToDrop, target.getAttribute('data-drop-target'))
          window.setTimeout(() => { suppressClick.current = false }, 0)
        } else {
          cleanup()
        }
      },
      onPointerCancel() { cleanup() },
      onLostPointerCapture(event) {
        if (drag.current && !drag.current.dragging && drag.current.pointerId === event.pointerId) cleanup()
      },
      onClickCapture(event) {
        if (suppressClick.current) {
          suppressClick.current = false
          event.preventDefault()
          event.stopPropagation()
        }
      },
    }
  }

  return { getSourceProps }
}
