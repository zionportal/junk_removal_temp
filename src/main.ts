import './style.css'

type LeadRecord = {
  submittedAt: string
  sourceUrl: string
  data: Record<string, string>
}

const phoneDisplay = '(208) 555-0147'
const phoneHref = 'tel:+12085550147'
const leadEndpoint = import.meta.env.VITE_LEAD_ENDPOINT?.trim()
const leadThrottleKey = 'tvhc-last-lead-submission'
const minimumHumanSubmitDelayMs = 1200
const submissionCooldownMs = 15000
const requestTimeoutMs = 10000
const defaultFieldMaxLength = 160
const fieldLengthLimits: Record<string, number> = {
  name: 80,
  phone: 32,
  email: 120,
  service: 80,
  location: 120,
  zip: 12,
  city: 80,
  business: 120,
  timeline: 120,
  preferred_date: 24,
  details: 900,
  page: 120,
}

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

const sanitizeLeadValue = (rawValue: string, fieldName: string): string => {
  const maxLength = fieldLengthLimits[fieldName] ?? defaultFieldMaxLength

  return rawValue
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

const getPhoneDigits = (value: string): string => value.replace(/\D/g, '')

const isSecureLeadEndpoint = (endpoint: string): boolean => {
  try {
    const parsed = new URL(endpoint)
    if (parsed.protocol === 'https:') {
      return true
    }

    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    )
  } catch {
    return false
  }
}

const getSourceUrl = (): string =>
  `${window.location.origin}${normalizePath(window.location.pathname)}`

const showStatusMessage = (
  statusNode: HTMLElement | null,
  message: string,
  isError: boolean,
): void => {
  if (!statusNode) {
    return
  }

  statusNode.textContent = message
  statusNode.classList.toggle('text-brand-teal', !isError)
  statusNode.classList.toggle('text-red-700', isError)
}

const isSubmissionThrottled = (): boolean => {
  try {
    const lastSubmission = Number(sessionStorage.getItem(leadThrottleKey) ?? '0')
    return Date.now() - lastSubmission < submissionCooldownMs
  } catch {
    return false
  }
}

const setSubmissionTimestamp = (): void => {
  try {
    sessionStorage.setItem(leadThrottleKey, String(Date.now()))
  } catch {
    // no-op: session storage may be disabled
  }
}

const validateLeadData = (data: Record<string, string>): string | null => {
  if (!data.name || data.name.length < 2) {
    return 'Please enter your full name.'
  }

  const phoneDigits = getPhoneDigits(data.phone ?? '')
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return 'Please enter a valid phone number.'
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return 'Please enter a valid email address.'
  }

  return null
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

const sendLeadToEndpoint = async (record: LeadRecord): Promise<void> => {
  if (!leadEndpoint || !isSecureLeadEndpoint(leadEndpoint)) {
    throw new Error('Lead endpoint is missing or insecure')
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs)

  const response = await fetch(leadEndpoint, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'strict-origin-when-cross-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(record),
    signal: controller.signal,
  }).finally(() => {
    window.clearTimeout(timeoutId)
  })

  if (!response.ok) {
    throw new Error('Lead endpoint rejected the submission')
  }
}

const attachLeadForms = (): void => {
  document.querySelectorAll<HTMLFormElement>('[data-lead-form]').forEach((form) => {
    form.dataset.startedAt = String(Date.now())

    form.addEventListener('submit', async (event) => {
      event.preventDefault()

      const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]')
      const status = form.querySelector<HTMLElement>('[data-form-status]')

      if (!form.reportValidity()) {
        return
      }

      const startedAt = Number(form.dataset.startedAt ?? '0')
      if (Date.now() - startedAt < minimumHumanSubmitDelayMs) {
        showStatusMessage(status, 'Please wait a second, then submit your request.', true)
        return
      }

      if (isSubmissionThrottled()) {
        showStatusMessage(status, 'Please wait a few seconds before submitting again.', true)
        return
      }

      const formData = new FormData(form)
      const honeypotValue = String(formData.get('company') ?? '').trim()
      if (honeypotValue.length > 0) {
        window.location.href = '/thank-you.html'
        return
      }

      const normalizedData: Record<string, string> = {}
      formData.forEach((value, key) => {
        if (key === 'company') {
          return
        }

        normalizedData[key] = sanitizeLeadValue(String(value), key)
      })

      const validationError = validateLeadData(normalizedData)
      if (validationError) {
        showStatusMessage(status, validationError, true)
        return
      }

      submitButton?.setAttribute('disabled', 'true')
      submitButton?.classList.add('opacity-70', 'cursor-not-allowed')

      const record: LeadRecord = {
        submittedAt: new Date().toISOString(),
        sourceUrl: getSourceUrl(),
        data: normalizedData,
      }

      try {
        await sendLeadToEndpoint(record)
        setSubmissionTimestamp()

        showStatusMessage(
          status,
          'Thanks. Your quote request is in. We will call shortly.',
          false,
        )

        form.reset()
        form.dataset.startedAt = String(Date.now())
        window.setTimeout(() => {
          window.location.href = '/thank-you.html'
        }, 520)
      } catch {
        showStatusMessage(
          status,
          'We could not submit online securely right now. Please call us at (208) 555-0147.',
          true,
        )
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
