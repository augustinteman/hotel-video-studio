if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
  document.documentElement.classList.add('arriving')
  setTimeout(() => document.documentElement.classList.remove('arriving'), 2000)
}
