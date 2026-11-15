// Keep the optional font stylesheet off the initial rendering path.
function loadFonts() {
  if (document.querySelector('[data-lingolab-fonts]')) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Lobster&family=Open+Sans:wght@400;600;700;800&display=optional'
  link.dataset.lingolabFonts = ''
  document.head.append(link)
}

if (document.readyState === 'complete') loadFonts()
else window.addEventListener('load', loadFonts, { once: true })
