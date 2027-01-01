(() => {
  const visit = document.querySelector('main.visit')
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
  if (!visit || !Element.prototype.animate || !window.IntersectionObserver) return

  const active = new Set()
  function reveal(element, offset, delay = 0, sideways = 0) {
    if (!motion.matches) return
    const animation = element.animate([
      { opacity: 0.22, transform: `translate3d(${sideways}px, ${offset}px, 0) scale(.98)` },
      { opacity: 1, transform: 'none' }
    ], {
      duration: 720,
      delay,
      easing: 'cubic-bezier(.16, 1, .3, 1)',
      fill: 'backwards'
    })
    active.add(animation)
    animation.onfinish = animation.oncancel = () => active.delete(animation)
    return animation
  }

  visit.querySelectorAll('.about-head .breadcrumb, .about-head h1, .about-head h1 + p')
    .forEach((element, index) => reveal(element, 34, index * 95, -14))

  const targets = visit.querySelectorAll(
    '.v-grid > article, .exhibition-map, .visit-listings, .shop-intro > *, ' +
    '.shop-category > h3, .shop-list .photo, #reservation > h2'
  )
  const observer = new IntersectionObserver(entries => {
    let order = 0
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (target.matches(':focus-within')) continue
      const sideways = target.matches('.v-grid > article, .shop-intro > *')
        ? (order % 2 ? 22 : -22)
        : 0
      const animation = reveal(target, 26, Math.min(order, 4) * 55, sideways)
      if (animation) {
        const finish = () => animation.finish()
        target.addEventListener('focusin', finish, { once: true })
        animation.onfinish = animation.oncancel = () => {
          active.delete(animation)
          target.removeEventListener('focusin', finish)
        }
      }
      order++
    }
  }, { threshold: 0.12 })

  function syncMotion() {
    observer.disconnect()
    if (motion.matches) targets.forEach(target => observer.observe(target))
    else active.forEach(animation => animation.cancel())
  }

  motion.addEventListener('change', syncMotion)
  syncMotion()
})()
