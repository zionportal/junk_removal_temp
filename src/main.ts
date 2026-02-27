import './style.css'

type LeadRecord = {
  submittedAt: string
  sourceUrl: string
  data: Record<string, string>
}

const phoneDisplay = '(208) 555-0147'
const phoneHref = 'tel:+12085550147'
const leadStorageKey = 'treasure-valley-junk-leads'
const leadEndpoint = import.meta.env.VITE_LEAD_ENDPOINT?.trim()

const normalizePath = (path: string): string => {
  const noIndex = path.replace(/index\.html$/, '')
  if (noIndex === '') {
    return '/'
  }

  if (noIndex.length > 1 && noIndex.endsWith('/')) {
    return noIndex.slice(0, -1)
  }

  return noIndex
}

const applyPhoneNumber = (): void => {
  document.querySelectorAll<HTMLAnchorElement>('[data-phone-link]').forEach((link) => {
    link.href = phoneHref
    if (link.dataset.phoneText === 'true') {
      link.textContent = phoneDisplay
    }
  })

  document
    .querySelectorAll<HTMLElement>('[data-phone-text]:not([data-phone-link])')
    .forEach((node) => {
      node.textContent = phoneDisplay
    })
}

const markCurrentNavigation = (): void => {
  const current = normalizePath(window.location.pathname)

  document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]').forEach((link) => {
    const href = new URL(link.href, window.location.origin)
    const linkPath = normalizePath(href.pathname)
    if (linkPath === current) {
      link.setAttribute('aria-current', 'page')
    }
  })
}

const attachMobileMenu = (): void => {
  const trigger = document.querySelector<HTMLButtonElement>('[data-menu-toggle]')
  const panel = document.querySelector<HTMLElement>('[data-mobile-menu]')
  if (!trigger || !panel) {
    return
  }

  const closeMenu = (): void => {
    panel.classList.add('hidden')
    trigger.setAttribute('aria-expanded', 'false')
  }

  trigger.addEventListener('click', () => {
    const isHidden = panel.classList.toggle('hidden')
    trigger.setAttribute('aria-expanded', String(!isHidden))
  })

  panel.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
    link.addEventListener('click', closeMenu)
  })

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) {
      closeMenu()
    }
  })
}

const attachRevealAnimations = (): void => {
  const sections = document.querySelectorAll<HTMLElement>('[data-reveal]')
  if (sections.length === 0) {
    return
  }

  if (!('IntersectionObserver' in window)) {
    sections.forEach((section) => section.classList.add('is-visible'))
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.18, rootMargin: '0px 0px -40px 0px' },
  )

  sections.forEach((section) => {
    const delay = section.dataset.revealDelay
    if (delay) {
      section.style.setProperty('--reveal-delay', `${delay}ms`)
    }
    observer.observe(section)
  })
}

const setFooterYear = (): void => {
  document.querySelectorAll<HTMLElement>('[data-year]').forEach((year) => {
    year.textContent = String(new Date().getFullYear())
  })
}

const preselectService = (): void => {
  const requestedService = new URLSearchParams(window.location.search).get('service')
  const normalizedRequest = requestedService?.trim().toLowerCase()

  document.querySelectorAll<HTMLSelectElement>('select[name="service"]').forEach((select) => {
    const explicitDefault = select.dataset.serviceDefault
    if (explicitDefault) {
      select.value = explicitDefault
    }

    if (!normalizedRequest) {
      return
    }

    const match = Array.from(select.options).find(
      (option) => option.value.trim().toLowerCase() === normalizedRequest,
    )

    if (match) {
      select.value = match.value
    }
  })
}

const persistLeadLocally = (record: LeadRecord): void => {
  try {
    const existingRaw = localStorage.getItem(leadStorageKey)
    const existing: LeadRecord[] = existingRaw ? (JSON.parse(existingRaw) as LeadRecord[]) : []
    existing.unshift(record)
    localStorage.setItem(leadStorageKey, JSON.stringify(existing.slice(0, 50)))
  } catch {
    // no-op: local storage may be disabled
  }
}

const sendLeadToEndpoint = async (record: LeadRecord): Promise<void> => {
  if (!leadEndpoint) {
    return
  }

  const response = await fetch(leadEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(record),
  })

  if (!response.ok) {
    throw new Error('Lead endpoint rejected the submission')
  }
}

const attachLeadForms = (): void => {
  document.querySelectorAll<HTMLFormElement>('[data-lead-form]').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault()

      const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]')
      const status = form.querySelector<HTMLElement>('[data-form-status]')

      submitButton?.setAttribute('disabled', 'true')
      submitButton?.classList.add('opacity-70', 'cursor-not-allowed')

      const formData = new FormData(form)
      const normalizedData: Record<string, string> = {}
      formData.forEach((value, key) => {
        normalizedData[key] = String(value).trim()
      })

      if (normalizedData.company) {
        window.location.href = '/thank-you.html'
        return
      }

      delete normalizedData.company

      const record: LeadRecord = {
        submittedAt: new Date().toISOString(),
        sourceUrl: window.location.href,
        data: normalizedData,
      }

      try {
        persistLeadLocally(record)
        await sendLeadToEndpoint(record)

        if (status) {
          status.textContent = 'Thanks. Your quote request is in. We will call shortly.'
          status.classList.remove('text-red-700')
          status.classList.add('text-brand-teal')
        }

        form.reset()
        window.setTimeout(() => {
          window.location.href = '/thank-you.html'
        }, 520)
      } catch {
        if (status) {
          status.textContent =
            'We could not submit online right now. Please call us at (208) 555-0147.'
          status.classList.remove('text-brand-teal')
          status.classList.add('text-red-700')
        }
      } finally {
        submitButton?.removeAttribute('disabled')
        submitButton?.classList.remove('opacity-70', 'cursor-not-allowed')
      }
    })
  })
}

applyPhoneNumber()
markCurrentNavigation()
attachMobileMenu()
attachRevealAnimations()
setFooterYear()
preselectService()
attachLeadForms()
