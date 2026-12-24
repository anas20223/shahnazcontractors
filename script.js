(() => {
  'use strict';

  const WHATSAPP_NUMBER = '923302738197';

  // Indicative 2026 Karachi Rate Catalog (PKR / sqft)
  const SCOPES = {
    house: [
      { id: 'foundation', label: 'Foundation / Excavation', rate: 500, group: 'grey' },
      { id: 'grey', label: 'Grey Structure (RCC)', rate: 4000, group: 'grey' },
      { id: 'brick', label: 'Brick Work', rate: 180, group: 'grey' },
      { id: 'plaster', label: 'Plaster Work', rate: 120, group: 'grey' },
      { id: 'roof', label: 'Roof Casting', rate: 360, group: 'grey' },
      { id: 'floor', label: 'Flooring / Tiles', rate: 400, group: 'finish' },
      { id: 'paint', label: 'Paint & Finish', rate: 96, group: 'finish' },
      { id: 'ceiling', label: 'False Ceiling', rate: 400, group: 'finish' },
      { id: 'lighting', label: 'Lighting & Fixtures', rate: 300, group: 'finish' },
      { id: 'decor', label: 'Decorative / Accessories', rate: 350, group: 'finish' },
      { id: 'partition', label: 'Partitions / Cabinets', rate: 1380, group: 'interior' },
      { id: 'aluminum', label: 'Aluminum & Glass', rate: 2000, group: 'interior' },
      { id: 'wood', label: 'Custom Wood Work', rate: 2500, group: 'interior' }
    ],
    factory: [
      { id: 'foundation', label: 'Foundation / Excavation', rate: 600, group: 'grey' },
      { id: 'steel', label: 'Steel Structure', rate: 5000, group: 'grey' },
      { id: 'brick', label: 'Brick Work', rate: 200, group: 'grey' },
      { id: 'plaster', label: 'Plaster Work', rate: 150, group: 'grey' },
      { id: 'roofing', label: 'Industrial Roofing', rate: 500, group: 'grey' },
      { id: 'floor', label: 'Flooring / Tiles', rate: 450, group: 'finish' },
      { id: 'paint', label: 'Paint Work', rate: 100, group: 'finish' },
      { id: 'doors', label: 'Doors / Windows', rate: 1800, group: 'interior' },
      { id: 'aluminum', label: 'Aluminum / Glass Panels', rate: 2200, group: 'interior' },
      { id: 'ceiling', label: 'False Ceiling', rate: 500, group: 'finish' },
      { id: 'lighting', label: 'Lighting / Electrical', rate: 400, group: 'finish' }
    ]
  };

  // Standard 2026 Karachi daily labour crew rate
  const CREW_DAY_RATE = 800 + 1200 + 700 + 1000 + 1000 + 500; // PKR 5,200/day full 6-trade crew

  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Quotation Calculator
  const typeSelect = document.getElementById('calc-type');
  const areaInput = document.getElementById('calc-area');
  const extraInput = document.getElementById('calc-extra');
  const labourInput = document.getElementById('calc-labour');
  const scopeContainer = document.getElementById('calc-scopes');
  const totalEl = document.getElementById('estimate-total');
  const breakdownEl = document.getElementById('estimate-breakdown');
  const waQuoteBtn = document.getElementById('btn-wa-quote');

  function formatPKR(num) {
    return `PKR ${Math.round(num).toLocaleString('en-PK')}`;
  }

  function renderScopes(defaultGroup = 'grey') {
    const type = typeSelect.value;
    const list = SCOPES[type];
    scopeContainer.innerHTML = list.map((item) => {
      const checked = defaultGroup === 'all' || item.group === defaultGroup || (defaultGroup === 'grey-finish' && item.group !== 'interior');
      return `
        <label class="scope-check" for="scope-${item.id}">
          <span class="name">
            <input type="checkbox" id="scope-${item.id}" data-rate="${item.rate}" data-label="${item.label}" ${checked ? 'checked' : ''} />
            ${item.label}
          </span>
          <span class="rate">${item.rate.toLocaleString('en-PK')}/sqft</span>
        </label>
      `;
    }).join('');

    scopeContainer.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', calculate);
    });
    calculate();
  }

  function calculate() {
    const typeLabel = typeSelect.value === 'house' ? 'House / Residential' : 'Factory / Industrial';
    const area = Math.max(0, parseFloat(areaInput.value) || 0);
    const extraPerSqft = Math.max(0, parseFloat(extraInput.value) || 0);
    const labourDays = Math.max(0, parseFloat(labourInput.value) || 0);

    const selected = Array.from(scopeContainer.querySelectorAll('input[type="checkbox"]:checked'));
    const rateSum = selected.reduce((acc, el) => acc + Number(el.dataset.rate || 0), 0);
    const scopeCost = rateSum * area;
    const extraCost = extraPerSqft * area;
    const labourCost = labourDays * CREW_DAY_RATE;
    const total = scopeCost + extraCost + labourCost;

    totalEl.textContent = formatPKR(total);

    if (area === 0 && labourDays === 0) {
      breakdownEl.textContent = 'Enter area (sqft) or labour days to see an indicative estimate.';
    } else {
      const names = selected.map((s) => s.dataset.label).join(', ') || 'No scope selected';
      breakdownEl.innerHTML = `
        <div><strong>Project:</strong> ${typeLabel} (${area.toLocaleString('en-PK')} sqft)</div>
        <div><strong>Selected Rate:</strong> PKR ${rateSum.toLocaleString('en-PK')}/sqft (${selected.length} items)</div>
        <div><strong>Scope Subtotal:</strong> ${formatPKR(scopeCost)}</div>
        ${extraCost > 0 ? `<div><strong>Safety / Site Extras:</strong> ${formatPKR(extraCost)}</div>` : ''}
        ${labourCost > 0 ? `<div><strong>Crew Labour (${labourDays} days):</strong> ${formatPKR(labourCost)}</div>` : ''}
      `;
      const waText = [
        'Assalam-o-Alaikum Shahnaz Co., I would like a formal BOQ quote:',
        `Project Type: ${typeLabel}`,
        `Area: ${area} sqft`,
        `Scopes: ${names}`,
        extraPerSqft > 0 ? `Site/Safety Extra: PKR ${extraPerSqft}/sqft` : null,
        labourDays > 0 ? `Labour Days: ${labourDays}` : null,
        `Website Estimate: ${formatPKR(total)}`
      ].filter(Boolean).join('\n');
      waQuoteBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;
    }
  }

  if (typeSelect && scopeContainer) {
    typeSelect.addEventListener('change', () => renderScopes('grey'));
    [areaInput, extraInput, labourInput].forEach((el) => el.addEventListener('input', calculate));

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        const list = SCOPES[typeSelect.value];
        list.forEach((item) => {
          const cb = document.getElementById(`scope-${item.id}`);
          if (!cb) return;
          if (preset === 'grey') cb.checked = item.group === 'grey';
          else if (preset === 'grey-finish') cb.checked = item.group !== 'interior';
          else if (preset === 'all') cb.checked = true;
          else if (preset === 'clear') cb.checked = false;
        });
        calculate();
      });
    });

    renderScopes('grey');
  }

  // Lightbox for Project Gallery
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  function openLightbox(src, alt) {
    lightboxImg.src = src;
    lightboxImg.alt = alt || 'Shahnaz Co. project photo';
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox-src]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      openLightbox(trigger.dataset.lightboxSrc, trigger.dataset.lightboxAlt);
    });
  });

  if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
    });
  }

  // Contact Inquiry Form -> WhatsApp
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cf-name').value.trim();
      const phone = document.getElementById('cf-phone').value.trim();
      const service = document.getElementById('cf-service').value;
      const details = document.getElementById('cf-details').value.trim();
      const msg = [
        'Assalam-o-Alaikum Shahnaz Co.,',
        `Name: ${name}`,
        phone ? `Phone: ${phone}` : null,
        `Service Needed: ${service}`,
        details ? `Details: ${details}` : null
      ].filter(Boolean).join('\n');
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  }

  // Subtle reveal on scroll
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveals.forEach((el) => el.classList.add('will-reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }
})();
