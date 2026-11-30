import { useLayoutEffect, useRef } from 'react'

export default function FitWordSelect({ value, children, ...props }) {
  const selectRef = useRef(null)

  useLayoutEffect(() => {
    const select = selectRef.current
    let disposed = false
    const fit = () => {
      if (disposed || !select.clientWidth) return
      const style = getComputedStyle(select)
      const baseSize = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.75
      const probe = document.createElement('span')
      Object.assign(probe.style, {
        position: 'fixed', visibility: 'hidden', whiteSpace: 'pre',
        fontFamily: style.fontFamily, fontWeight: style.fontWeight,
        fontSize: `${baseSize}px`, letterSpacing: style.letterSpacing,
      })
      probe.textContent = select.selectedOptions[0]?.textContent ?? ''
      document.body.append(probe)
      const textWidth = probe.getBoundingClientRect().width
      probe.remove()
      const available = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4
      if (textWidth > 0 && available > 0) {
        select.style.fontSize = `${Math.min(baseSize, baseSize * available / textWidth)}px`
      }
    }
    fit()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    observer?.observe(select)
    document.fonts?.ready.then(fit)
    return () => { disposed = true; observer?.disconnect() }
  }, [value])

  return <select {...props} ref={selectRef} value={value}>{children}</select>
}
