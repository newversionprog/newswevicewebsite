import {
  buildWhatsAppEnquiryUrl,
  formatEnquiryReference,
  formatWhatsAppPrefillText,
  getHotelPrefillFromParams,
  getNextSlideIndex,
  getSlideTrackTransform,
  validateEnquiry,
  type EnquiryPayload,
} from './concierge';

function initHeroCarousel(): void {
  const carousel = document.getElementById('hero-carousel');
  if (!carousel) return;

  const track = carousel.querySelector<HTMLElement>('[data-hero-track]');
  const slides = Array.from(carousel.querySelectorAll<HTMLElement>('[data-hero-slide]'));
  const dots = Array.from(carousel.querySelectorAll<HTMLButtonElement>('[data-hero-dot]'));
  const prevBtn = carousel.querySelector<HTMLButtonElement>('[data-hero-prev]');
  const nextBtn = carousel.querySelector<HTMLButtonElement>('[data-hero-next]');
  const controls = carousel.querySelector<HTMLElement>('.hero-carousel-controls');
  if (slides.length <= 1) return;

  let currentIndex = 0;
  let timerId: number | null = null;
  let touchStartX = 0;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setActiveSlide = (nextIndex: number) => {
    currentIndex = getNextSlideIndex(nextIndex, 0, slides.length);
    if (track) {
      track.style.transform = getSlideTrackTransform(currentIndex, slides.length);
    }
    slides.forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === currentIndex);
    });
    dots.forEach((dot, idx) => {
      dot.setAttribute('aria-pressed', String(idx === currentIndex));
    });
  };

  const stopAutoPlay = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const startAutoPlay = () => {
    if (prefersReduced) return;
    stopAutoPlay();
    timerId = window.setInterval(() => {
      setActiveSlide(getNextSlideIndex(currentIndex, 1, slides.length));
    }, 4500);
  };

  prevBtn?.addEventListener('click', () => {
    setActiveSlide(getNextSlideIndex(currentIndex, -1, slides.length));
    startAutoPlay();
  });

  nextBtn?.addEventListener('click', () => {
    setActiveSlide(getNextSlideIndex(currentIndex, 1, slides.length));
    startAutoPlay();
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      setActiveSlide(idx);
      startAutoPlay();
    });
  });

  carousel.addEventListener(
    'touchstart',
    (event) => {
      touchStartX = event.changedTouches[0]?.clientX ?? 0;
    },
    {passive: true}
  );

  carousel.addEventListener(
    'touchend',
    (event) => {
      const touchEndX = event.changedTouches[0]?.clientX ?? 0;
      const deltaX = touchEndX - touchStartX;
      if (Math.abs(deltaX) > 40) {
        setActiveSlide(getNextSlideIndex(currentIndex, deltaX < 0 ? 1 : -1, slides.length));
        startAutoPlay();
      }
    },
    {passive: true}
  );

  controls?.addEventListener('mouseenter', stopAutoPlay);
  controls?.addEventListener('mouseleave', startAutoPlay);

  setActiveSlide(0);
  startAutoPlay();
}

function initMobileNavigation(): void {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav');
  if (!toggleBtn || !drawer) return;

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    const nextState = !isExpanded;
    toggleBtn.setAttribute('aria-expanded', String(nextState));
    if (nextState) {
      drawer.removeAttribute('hidden');
    } else {
      drawer.setAttribute('hidden', '');
    }
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('hidden', '');
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('hidden', '');
      toggleBtn.focus();
    }
  });
}

function initScrollReveal(): void {
  const items = Array.from(document.querySelectorAll<HTMLElement>('.reveal-up'));
  if (items.length === 0) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {threshold: 0.1, rootMargin: '0px 0px -24px 0px'}
  );

  items.forEach((el) => observer.observe(el));
}

function initGalleryLightbox(): void {
  const dialog = document.getElementById('gallery-lightbox') as HTMLDialogElement | null;
  if (!dialog) return;

  const dialogImg = document.getElementById('lightbox-image') as HTMLImageElement | null;
  const dialogTitle = document.getElementById('lightbox-title');
  const dialogCaption = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');

  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-gallery-trigger]');
  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.dataset.src || '';
      const alt = btn.dataset.alt || '';
      const title = btn.dataset.title || '';
      const caption = btn.dataset.caption || '';

      if (dialogImg) {
        dialogImg.src = src;
        dialogImg.alt = alt;
      }
      if (dialogTitle) dialogTitle.textContent = title;
      if (dialogCaption) dialogCaption.textContent = caption;

      dialog.showModal();
    });
  });

  closeBtn?.addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

function initContactEnquiryForm(): void {
  const form = document.getElementById('concierge-enquiry-form') as HTMLFormElement | null;
  if (!form) return;

  const statusBanner = document.getElementById('enquiry-status-banner');
  const errorSummary = document.getElementById('enquiry-error-summary');
  const fieldNames: Array<keyof EnquiryPayload> = [
    'fullName',
    'email',
    'phone',
    'district',
    'preferredDate',
    'serviceType',
    'notes',
  ];

  const hotelPrefill = getHotelPrefillFromParams(window.location.search);
  if (hotelPrefill) {
    const districtEl = form.elements.namedItem('district') as HTMLSelectElement | null;
    const notesEl = form.elements.namedItem('notes') as HTMLTextAreaElement | null;
    if (districtEl && hotelPrefill.district) {
      districtEl.value = hotelPrefill.district;
    }
    if (notesEl && !notesEl.value.trim()) {
      notesEl.value = hotelPrefill.notes;
    }
  }

  const clearFieldErrors = () => {
    fieldNames.forEach((name) => {
      const input = form.elements.namedItem(name) as HTMLElement | null;
      const errEl = document.getElementById(`error-${name}`);
      input?.removeAttribute('aria-invalid');
      if (errEl) {
        errEl.textContent = '';
        errEl.setAttribute('hidden', '');
      }
    });
    if (errorSummary) {
      errorSummary.textContent = '';
      errorSummary.setAttribute('hidden', '');
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFieldErrors();
    if (statusBanner) {
      statusBanner.setAttribute('hidden', '');
      statusBanner.innerHTML = '';
    }

    const formData = new FormData(form);
    const payload: EnquiryPayload = {
      fullName: String(formData.get('fullName') || ''),
      email: String(formData.get('email') || ''),
      phone: String(formData.get('phone') || ''),
      district: String(formData.get('district') || ''),
      preferredDate: String(formData.get('preferredDate') || ''),
      serviceType: String(formData.get('serviceType') || ''),
      notes: String(formData.get('notes') || ''),
    };

    const result = validateEnquiry(payload);
    if (!result.valid) {
      let firstInvalidName: keyof EnquiryPayload | null = null;
      fieldNames.forEach((name) => {
        const message = result.errors[name];
        if (!message) return;
        const input = form.elements.namedItem(name) as HTMLElement | null;
        const errEl = document.getElementById(`error-${name}`);
        input?.setAttribute('aria-invalid', 'true');
        if (!firstInvalidName) firstInvalidName = name;
        if (errEl) {
          errEl.textContent = message;
          errEl.removeAttribute('hidden');
        }
      });

      if (errorSummary) {
        errorSummary.textContent = 'Please review the highlighted fields before submitting your enquiry.';
        errorSummary.removeAttribute('hidden');
      }
      if (firstInvalidName) {
        const target = form.elements.namedItem(firstInvalidName) as HTMLElement | null;
        target?.focus();
      }
      return;
    }

    const {referenceCode, summaryLine} = formatEnquiryReference(payload);
    const whatsappUrl = buildWhatsAppEnquiryUrl(payload, referenceCode);
    const prefillPreview = formatWhatsAppPrefillText(payload, referenceCode);

    if (statusBanner) {
      statusBanner.removeAttribute('hidden');
      statusBanner.innerHTML = `
        <p class="font-display text-base font-semibold text-[#d1ab30] mb-1">Opening WhatsApp · Reference ${referenceCode}</p>
        <p class="text-sm text-[#d2d2d2] mb-3">Thank you, ${escapeHtml(payload.fullName.trim())}. Your enquiry for <strong>${escapeHtml(summaryLine)}</strong> is ready to send to WhatsApp (+92 307 4277717).</p>
        <pre class="text-xs text-[#a3a3a3] whitespace-pre-wrap bg-[#0d0d0d] border border-white/10 p-3 mb-4 font-mono">${escapeHtml(prefillPreview)}</pre>
        <a
          id="whatsapp-direct-link"
          href="${escapeHtml(whatsappUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-gold-solid"
        >
          Open WhatsApp Chat
        </a>
      `;
    }

    form.reset();

    const launcher = document.createElement('a');
    launcher.href = whatsappUrl;
    launcher.target = '_blank';
    launcher.rel = 'noopener noreferrer';
    launcher.style.display = 'none';
    document.body.appendChild(launcher);
    launcher.click();
    launcher.remove();
  });
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroCarousel();
  initMobileNavigation();
  initScrollReveal();
  initGalleryLightbox();
  initContactEnquiryForm();
});
 
