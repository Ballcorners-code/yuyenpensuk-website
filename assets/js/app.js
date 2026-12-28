/* ==================== UX HELPERS: TOAST, CONFIRM, PROMPT, CLIPBOARD & SANITIZERS ==================== */
function safeImgSrc(src, fallback = '') {
    const s = String(src || '').trim();
    if (!s) return fallback;
    if (/^(?:https?:\/\/|data:image\/|\.?\/?assets\/images\/)/i.test(s)) {
        return escapeHtml(s);
    }
    return fallback;
}

function safeHref(url, fallback = '#') {
    const u = String(url || '').trim();
    if (!u) return fallback;
    if (/^(?:https?:\/\/|tel:|mailto:|#)/i.test(u)) {
        return escapeHtml(u);
    }
    return fallback;
}

function showToast(message, type = 'success', duration = 3800) {
    const stack = document.getElementById('yuyen-toast-stack');
    if (!stack) return;
    const palette = {
        success: 'bg-[#042B16] text-white border-yuyen-lime/80',
        info: 'bg-sky-950 text-sky-50 border-sky-400/70',
        warning: 'bg-amber-950 text-amber-50 border-amber-400/80',
        error: 'bg-rose-950 text-rose-50 border-rose-400/80'
    };
    const iconColor = {
        success: 'text-yuyen-bright',
        info: 'text-sky-300',
        warning: 'text-amber-300',
        error: 'text-rose-300'
    };
    const toast = document.createElement('div');
    toast.className = 'yuyen-toast rounded-2xl border-2 px-4 py-3 shadow-2xl flex items-start gap-2.5 text-xs font-semibold leading-relaxed ' + (palette[type] || palette.success);
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
        <span class="shrink-0 mt-0.5 font-extrabold ${iconColor[type] || iconColor.success}">${type === 'warning' || type === 'error' ? '⚠' : '✓'}</span>
        <div class="flex-1 min-w-0 break-words">${escapeHtml(String(message || ''))}</div>
        <button type="button" class="shrink-0 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold flex items-center justify-center" aria-label="ปิดการแจ้งเตือน">✕</button>
    `;
    const closeBtn = toast.querySelector('button');
    const removeToast = () => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    closeBtn.addEventListener('click', removeToast);
    stack.appendChild(toast);
    while (stack.children.length > 4) {
        stack.removeChild(stack.firstChild);
    }
    if (duration > 0) {
        setTimeout(removeToast, duration);
    }
}

let _confirmResolver = null;
function showConfirmModal(message, options = {}) {
    const modal = document.getElementById('yuyen-confirm-modal');
    const msgEl = document.getElementById('yuyen-confirm-msg');
    const titleEl = document.getElementById('yuyen-confirm-title');
    const okBtn = document.getElementById('yuyen-confirm-ok');
    if (!modal || !msgEl || !okBtn) {
        return Promise.resolve(window.confirm(message));
    }
    titleEl.textContent = options.title || 'ยืนยันการดำเนินการ';
    msgEl.textContent = String(message || '');
    okBtn.textContent = options.confirmText || 'ยืนยัน';
    modal.classList.remove('hidden');
    setTimeout(() => okBtn.focus(), 30);
    return new Promise((resolve) => {
        _confirmResolver = resolve;
    });
}

function resolveConfirmModal(accepted) {
    const modal = document.getElementById('yuyen-confirm-modal');
    if (modal) modal.classList.add('hidden');
    if (_confirmResolver) {
        const fn = _confirmResolver;
        _confirmResolver = null;
        fn(!!accepted);
    }
}

let _promptResolver = null;
function showPromptModal(message, defaultVal = '', options = {}) {
    const modal = document.getElementById('yuyen-prompt-modal');
    const msgEl = document.getElementById('yuyen-prompt-msg');
    const titleEl = document.getElementById('yuyen-prompt-title');
    const inputEl = document.getElementById('yuyen-prompt-input');
    if (!modal || !msgEl || !inputEl) {
        return Promise.resolve(window.prompt(message, defaultVal));
    }
    titleEl.textContent = options.title || 'ระบุข้อมูล';
    msgEl.textContent = String(message || '');
    inputEl.value = String(defaultVal || '');
    inputEl.placeholder = options.placeholder || '';
    modal.classList.remove('hidden');
    setTimeout(() => { inputEl.focus(); inputEl.select(); }, 30);
    return new Promise((resolve) => {
        _promptResolver = resolve;
    });
}

function resolvePromptModal(submitted) {
    const modal = document.getElementById('yuyen-prompt-modal');
    const inputEl = document.getElementById('yuyen-prompt-input');
    const val = submitted && inputEl ? inputEl.value : null;
    if (modal) modal.classList.add('hidden');
    if (_promptResolver) {
        const fn = _promptResolver;
        _promptResolver = null;
        fn(val);
    }
}

async function copyTextWithFallback(text) {
    const str = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(str);
            return true;
        } catch (e) {}
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = str;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return !!ok;
    } catch (e) {
        return false;
    }
}


        function saveState(skipAutoCloud = false) {
            appState._lastSavedAt = Date.now();
            // 1. Always persist full HD data to IndexedDB (hundreds of MB capacity - never loses HD photos!)
            saveStateToIDB(appState);
            if (!skipAutoCloud && typeof scheduleAutoDriveBackupIfEnabled === 'function') {
                scheduleAutoDriveBackupIfEnabled();
            }
            // 2. Also sync to localStorage for instant synchronous startup when under 5MB quota
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(stripSensitiveState(appState)));
            } catch (err) {
                console.warn('LocalStorage quota reached; full HD data safely persisted in IndexedDB:', err);
            }
            applyBrandingToDOM(true);
            renderHeroSlideshow();
            renderBrandSelects();
            renderCategorySelects();

            const adminPanel = document.getElementById('admin-panel-modal');
            const heroSlidesListEl = document.getElementById('admin-hero-slides-list');
            if (heroSlidesListEl && adminPanel && !adminPanel.classList.contains('hidden')) {
                const slides = getHeroSlides();
                heroSlidesListEl.innerHTML = slides.map((s, idx) => `
                    <div class="p-2.5 rounded-xl bg-emerald-50/50 border ${idx === 0 ? 'border-yuyen-lime' : 'border-emerald-200'} space-y-2 text-xs">
                        <div class="relative h-24 rounded-lg overflow-hidden bg-emerald-950">
                            <img src="${safeImgSrc(s.img, DEFAULT_HERO_DATA)}" alt="${escapeHtml(s.label || '')}" loading="lazy" decoding="async" class="w-full h-full object-cover">
                            <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-yuyen-dark/85 text-yuyen-bright text-[10px] font-bold">ภาพที่ ${idx + 1}</span>
                        </div>
                        <div class="flex items-center justify-between gap-1">
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="moveHeroSlide(${idx}, -1)" class="w-6 h-6 rounded-md bg-white hover:bg-emerald-100 border border-emerald-200 text-yuyen-dark font-bold" title="เลื่อนไปก่อนหน้า">←</button>
                                <button type="button" onclick="moveHeroSlide(${idx}, 1)" class="w-6 h-6 rounded-md bg-white hover:bg-emerald-100 border border-emerald-200 text-yuyen-dark font-bold" title="เลื่อนไปถัดไป">→</button>
                            </div>
                            <button type="button" onclick="deleteHeroSlide(${s.id})" class="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px]">ลบ</button>
                        </div>
                    </div>
                `).join('');
            }
            if (!appState.autoRepairedCategoriesV308 && typeof autoFixAllProductCategories === 'function') {
                autoFixAllProductCategories(true);
            }
            renderProducts();
            renderServiceRates();
            renderGalleries();
            renderClientsMarquee();
            renderNews();
            renderPromoUI();
            if (typeof updateNotificationUI === 'function') updateNotificationUI();
        }

        function formatTrustValHtml(valStr) {
            const s = String(valStr || '');
            if (s.endsWith('+')) {
                return s.slice(0, -1) + '<span class="text-yuyen-bright text-xl align-top">+</span>';
            }
            return s;
        }

        function setText(id, val) {
            const el = document.getElementById(id);
            if (el) el.textContent = val || '';
        }

        function applyBrandingToDOM(skipCatalogRender = false) {
            // Header & Utility Bar
            setText('hdr-slogan-th', appState.sloganTh);
            setText('hdr-slogan-en', appState.sloganEn);
            setText('hdr-company-name', appState.companyName);
            setText('hdr-company-address', appState.address);
            setText('hdr-company-tax', 'เลขประจำตัวผู้เสียภาษี ' + appState.taxId);
            setText('hdr-phone-text', appState.phone);
            document.getElementById('hdr-phone-link').href = 'tel:' + (appState.phone || '').replace(/[^0-9]/g, '');
            document.getElementById('hdr-fb-link').href = appState.fbUrl;
            document.getElementById('contact-fb-btn').href = appState.fbUrl;
            document.getElementById('line-qr-display').src = appState.lineQr || defaultState.lineQr;
            const qrPrevDom = document.getElementById('admin-line-qr-preview');
            if (qrPrevDom) qrPrevDom.src = appState.lineQr || defaultState.lineQr;
            const legacyHeroImg = document.getElementById('hero-bg-img'); if (legacyHeroImg) legacyHeroImg.src = appState.heroBg || DEFAULT_HERO_DATA;

            // Hero Banner & Slogan Badge
            setText('hero-badge-text', appState.heroBadge);
            setText('hero-title-1', appState.heroTitle1);
            setText('hero-title-2', appState.heroTitle2);
            setText('hero-desc', appState.heroDesc);
            setText('hero-slogan-1', appState.heroSlogan1);
            setText('hero-slogan-2', appState.heroSlogan2);

            // 4 Floating Feature Cards
            (appState.features || []).slice(0, 4).forEach((f, i) => {
                setText(`feat-${i+1}-title`, f.title);
                setText(`feat-${i+1}-sub`, f.sub);
            });

            // Bottom Trust Bar (Circled Stats + Right Quote Banner)
            (appState.trustStats || []).slice(0, 3).forEach((st, i) => {
                const vEl = document.getElementById(`trust-${i+1}-val`);
                if (vEl) vEl.innerHTML = formatTrustValHtml(st.val);
                setText(`trust-${i+1}-title`, st.title);
                setText(`trust-${i+1}-sub`, st.sub);
            });
            setText('trust-quote', appState.trustQuote);
            const warrantyVal = (appState.trustStats && appState.trustStats[2] && appState.trustStats[2].val) ? appState.trustStats[2].val : '1 ปี';
            setText('catalog-warranty-text', warrantyVal);
            setText('print-warranty-text', warrantyVal);

            // Contact Section, LINE Modal, Footer & A4 Print Quotation
            setText('contact-company-full', appState.companyFullName);
            setText('contact-slogan-th', appState.sloganTh);
            setText('contact-slogan-en', appState.sloganEn);
            setText('contact-full-address', appState.fullAddress);
            setText('contact-tax-id', appState.taxId);
            setText('contact-person-name', appState.contactPerson);
            setText('contact-phone-main', appState.phone);
            setText('contact-phone-alt', appState.phoneAlt);
            setText('contact-email', appState.email);
            if (!skipCatalogRender && document.getElementById('products-grid') && document.getElementById('filter-brand')) {
                try { renderProducts(); } catch (e) {}
            }

            setText('line-modal-phone', appState.phone);
            setText('line-modal-person', appState.contactPerson);

            const cleanFullName = (appState.companyFullName || '').replace('(สำนักงานใหญ่)', '').trim() || ('บริษัท ' + appState.companyName);
            setText('footer-company-name', cleanFullName);
            setText('footer-copy-company', cleanFullName);
            setText('footer-tax-id', appState.taxId);
            setText('footer-phone', appState.phone);
            setText('rates-section-badge', appState.ratesSectionBadge || defaultState.ratesSectionBadge);
            setText('rates-section-title', appState.ratesSectionTitle || defaultState.ratesSectionTitle);
            setText('rates-section-subtitle', appState.ratesSectionSubtitle || defaultState.ratesSectionSubtitle);
            setText('rates-clean-title', appState.ratesCleanTitle || defaultState.ratesCleanTitle);
            setText('rates-clean-sub', appState.ratesCleanSub || defaultState.ratesCleanSub);
            setText('rates-clean-badge', appState.ratesCleanBadge || defaultState.ratesCleanBadge);
            setText('rates-install-title', appState.ratesInstallTitle || defaultState.ratesInstallTitle);
            setText('rates-install-sub', appState.ratesInstallSub || defaultState.ratesInstallSub);
            setText('rates-install-badge', appState.ratesInstallBadge || defaultState.ratesInstallBadge);
            setText('rates-note-text', appState.ratesNoteText || defaultState.ratesNoteText);
            setText('rates-survey-btn', appState.ratesSurveyBtn || defaultState.ratesSurveyBtn);
            const rOrd = Array.isArray(appState.ratesGroupOrder) && appState.ratesGroupOrder.length >= 2 ? appState.ratesGroupOrder : ['cleaning', 'install'];
            const cleanCardEl = document.getElementById('rates-card-cleaning');
            const instCardEl = document.getElementById('rates-card-install');
            if (cleanCardEl && instCardEl) {
                cleanCardEl.style.order = rOrd[0] === 'cleaning' ? '1' : '2';
                instCardEl.style.order = rOrd[0] === 'install' ? '1' : '2';
            }
            renderServicesGrid();
            applyPaymentAndFabToDOM();

            setText('print-company-full', appState.companyFullName);
            setText('print-full-address', appState.fullAddress);
            setText('print-tax-id', appState.taxId);
            setText('print-phone', appState.phone);
            setText('print-email', (appState.email || '').split('/')[0].trim());
            setText('print-note-phone', appState.phone);
            setText('print-note-person', appState.contactPerson);

            // Logos
            const logoSrc = appState.customLogo || DEFAULT_LOGO_DATA;
            const blendCls = appState.customLogo ? 'mix-blend-multiply' : '';
            document.getElementById('header-logo-wrap').innerHTML = `<img src="${safeImgSrc(logoSrc, DEFAULT_LOGO_DATA)}" alt="โลโก้บริษัท" class="w-full h-full object-contain ${blendCls}">`;
            const printLogo = document.getElementById('print-logo-img');
            if (printLogo) printLogo.src = logoSrc;
            const loginLogo = document.getElementById('login-modal-logo');
            if (loginLogo) loginLogo.src = logoSrc;
        }

        function adjustRateRowQty(grp, id, delta) {
            const inp = document.getElementById(`rate-qty-${grp}-${id}`);
            if (!inp) return;
            const cur = parseInt(inp.value) || 1;
            inp.value = Math.max(1, cur + delta);
        }

        function addRateItemToCart(grp, id) {
            const list = getRateGroupList(grp);
            const r = (list || []).find(x => x.id === id);
            if (!r) return;
            const inp = document.getElementById(`rate-qty-${grp}-${id}`);
            const qty = Math.max(1, parseInt(inp ? inp.value : '1') || 1);
            const unit = (r.unit || 'รายการ').trim() || 'รายการ';
            addServiceToCart(r.title, 0, qty, unit);
            if (inp) inp.value = 1;
        }

        function renderServiceRates() {
            const cleanEl = document.getElementById('rates-cleaning-list');
            const instEl = document.getElementById('rates-install-list');

            const rowTpl = (r, grp, bgClass = '') => {
                const unitLabel = (r.unit || 'รายการ').trim() || 'รายการ';
                return `
                    <div class="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-emerald-50/70 transition-colors ${bgClass}">
                        <div class="min-w-0 flex-1">
                            <div class="font-bold text-sm text-yuyen-dark leading-snug">${escapeHtml(r.title)}</div>
                            <div class="text-xs text-slate-700 mt-0.5 leading-relaxed">${escapeHtml(r.desc || '')}</div>
                        </div>
                        <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                            <div class="inline-flex items-center rounded-xl border border-emerald-200 bg-[#F7FCF9] p-0.5">
                                <button type="button" onclick="adjustRateRowQty('${grp}', ${r.id}, -1)" class="w-7 h-7 rounded-lg hover:bg-emerald-100 text-yuyen-dark font-extrabold text-sm flex items-center justify-center" title="ลดจำนวน">-</button>
                                <input id="rate-qty-${grp}-${r.id}" type="number" min="1" value="1" class="w-11 text-center bg-transparent text-xs font-extrabold text-yuyen-dark focus:outline-none">
                                <button type="button" onclick="adjustRateRowQty('${grp}', ${r.id}, 1)" class="w-7 h-7 rounded-lg hover:bg-emerald-100 text-yuyen-dark font-extrabold text-sm flex items-center justify-center" title="เพิ่มจำนวน">+</button>
                            </div>
                            <span class="text-xs font-bold text-yuyen-emerald min-w-[38px] text-center whitespace-nowrap">${escapeHtml(unitLabel)}</span>
                            <button type="button" onclick="addRateItemToCart('${grp}', ${r.id})" class="px-3 py-1.5 rounded-xl bg-yuyen-dark hover:bg-yuyen-emerald text-white text-[11px] font-bold whitespace-nowrap transition-colors shadow-sm">+ เพิ่มรายการ</button>
                        </div>
                    </div>
                `;
            };
            if (cleanEl) cleanEl.innerHTML = (appState.ratesCleaning || []).map(r => rowTpl(r, 'cleaning')).join('') || '<div class="p-5 text-xs text-slate-600 text-center">ยังไม่มีรายการ</div>';
            if (instEl) instEl.innerHTML = (appState.ratesInstall || []).map(r => rowTpl(r, 'install')).join('') || '<div class="p-5 text-xs text-slate-600 text-center">ยังไม่มีรายการ</div>';
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function renderNews() {
            const el = document.getElementById('news-grid');
            if (!el) return;
            el.innerHTML = (appState.news || []).map(n => {
                const hasLong = (n.content || '').trim().length > 0;
                const previewText = n.desc || (n.content || '').slice(0, 140);
                return `
                <article onclick="openNewsModal(${n.id})" class="card-luxury group rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer">
                    <div class="relative h-44 overflow-hidden bg-emerald-950">
                        <img src="${safeImgSrc(n.img)}" alt="${escapeHtml(n.title)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        <span class="absolute top-3 left-3 text-[11px] font-bold bg-white/95 text-yuyen-dark px-2.5 py-0.5 rounded-full shadow-sm">${escapeHtml(n.cat || 'ข่าวสาร')}</span>
                    </div>
                    <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div class="space-y-2">
                            ${n.date ? `<div class="text-[11px] text-slate-600 font-medium">${escapeHtml(n.date)}</div>` : ''}
                            <h3 class="font-bold text-base text-yuyen-dark group-hover:text-yuyen-emerald transition-colors leading-snug">${escapeHtml(n.title)}</h3>
                            <p class="text-xs text-slate-600 leading-relaxed line-clamp-3">${escapeHtml(previewText)}</p>
                        </div>
                        <div class="pt-2 border-t border-emerald-100 flex items-center justify-between">
                            <span class="inline-flex items-center gap-1 text-xs font-bold text-yuyen-emerald group-hover:text-yuyen-dark transition-colors">
                                <span>${hasLong ? 'อ่านรายละเอียดฉบับเต็ม' : 'เปิดอ่านบทความ'}</span>
                                <span>→</span>
                            </span>
                            ${hasLong ? '<span class="text-[10px] font-semibold bg-emerald-50 text-yuyen-emerald border border-emerald-200 px-2 py-0.5 rounded-full">บทความเต็ม</span>' : ''}
                        </div>
                    </div>
                </article>`;
            }).join('') || '<div class="col-span-full text-center py-8 text-xs text-slate-600">ยังไม่มีบทความข่าวสาร</div>';
        }

        function openNewsModal(id) {
            const item = (appState.news || []).find(n => n.id === id);
            if (!item) return;
            document.getElementById('news-modal-cat').textContent = item.cat || 'ข่าวสาร';
            document.getElementById('news-modal-date').textContent = item.date ? ('เผยแพร่: ' + item.date) : '';
            document.getElementById('news-modal-img').src = item.img || '';
            document.getElementById('news-modal-title').textContent = item.title || '';

            const summaryWrap = document.getElementById('news-modal-summary-wrap');
            const summaryEl = document.getElementById('news-modal-summary');
            const contentEl = document.getElementById('news-modal-content');
            const fullText = (item.content || '').trim();
            const shortText = (item.desc || '').trim();

            if (fullText && shortText && fullText !== shortText) {
                summaryEl.textContent = shortText;
                summaryWrap.classList.remove('hidden');
                contentEl.textContent = fullText;
            } else {
                summaryWrap.classList.add('hidden');
                contentEl.textContent = fullText || shortText || 'ไม่มีรายละเอียดเพิ่มเติม';
            }
            document.getElementById('news-reader-modal').classList.remove('hidden');
        }

        function closeNewsModal() {
            document.getElementById('news-reader-modal').classList.add('hidden');
        }

        function calcBTU() {
            const w = parseFloat(document.getElementById('btu-width').value) || 0;
            const l = parseFloat(document.getElementById('btu-length').value) || 0;
            const f = parseFloat(document.getElementById('btu-factor').value) || 850;
            const hMult = parseFloat((document.getElementById('btu-height') || {}).value) || 1.0;
            const sqm = w * l;
            const rawBtu = Math.round(sqm * f * hMult);
            const tr = (rawBtu / 12000).toFixed(2);
            const sizes = [9000, 12000, 15000, 18000, 24000, 30000, 36000, 42000, 48000, 60000];
            const rec = sizes.find(s => s >= rawBtu) || (Math.ceil(rawBtu / 6000) * 6000);
            document.getElementById('btu-sqm').textContent = sqm.toFixed(1);
            document.getElementById('btu-result').textContent = rec.toLocaleString() + ' BTU';
            document.getElementById('btu-result').dataset.rec = rec;
            const subEl = document.getElementById('btu-load-sub');
            if (subEl) {
                subEl.textContent = `ภาระความเย็นจริง ~${rawBtu.toLocaleString()} BTU (${tr} ตันความเย็น)`;
            }
        }

        function applyBTUFilter() {
            const recNum = parseInt(document.getElementById('btu-result').dataset.rec) || 18000;
            const sel = document.getElementById('filter-btu');
            if (recNum <= 10500) sel.value = '9000';
            else if (recNum <= 13500) sel.value = '12000';
            else if (recNum <= 16500) sel.value = '15000';
            else if (recNum <= 21000) sel.value = '18000';
            else if (recNum <= 27000) sel.value = '24000';
            else if (recNum <= 33000) sel.value = '30000';
            else sel.value = '36000';
            switchCatalogGroup('ac', true);
            document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
        }

        function setPriceMode() {
            priceMode = 'unit';
            renderProducts();
        }

        function filterCategory(cat) {
            selectedCategory = cat;
            document.querySelectorAll('.cat-btn').forEach(btn => {
                btn.className = btn.dataset.cat === cat
                    ? 'cat-btn px-4 py-1.5 rounded-full text-xs font-bold bg-yuyen-emerald text-white whitespace-nowrap'
                    : 'cat-btn px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-yuyen-dark hover:bg-emerald-100 whitespace-nowrap';
            });
            renderProducts();
        }

        function getVrvContactMeta() {
            const phone = (appState.phone || '097-428-9224').trim();
            const telHref = 'tel:' + phone.replace(/[^0-9+]/g, '');
            const person = (appState.contactPerson || 'ฝ่ายขายและวิศวกรรม').trim();
            const email = (appState.email || 'yuyenpensuk.th@gmail.com').trim();
            return { phone, telHref, person, email };
        }

        function openVrvInquiryForm(brandHint) {
            const topicSel = document.getElementById('inq-topic');
            const detailEl = document.getElementById('inq-detail');
            const nameEl = document.getElementById('inq-name');
            const contactSec = document.getElementById('contact');

            if (topicSel) topicSel.value = 'ขอใบเสนอราคางานระบบ M&E / HVAC';
            if (detailEl) {
                const brandNote = (brandHint && brandHint !== 'all') ? ` (แบรนด์ที่สนใจ: ${brandHint})` : '';
                const cur = (detailEl.value || '').trim();
                if (!cur || cur.includes('สนใจแอร์ระบบ VRV / VRF')) {
                    detailEl.value = [
                        `สนใจแอร์ระบบ VRV / VRF${brandNote} — ขอติดต่อสอบถาม / ประเมินราคาโครงการ`,
                        '• ประเภทอาคาร / พื้นที่ใช้งาน:',
                        '• ขนาดพื้นที่โดยประมาณ (ตร.ม.) หรือจำนวนชั้น/ห้อง:',
                        '• สถานที่ติดตั้งหน้างาน:',
                        '• รายละเอียดเพิ่มเติม (เช่น มีแบบแปลน PDF / CAD):'
                    ].join('\n');
                }
            }
            if (contactSec) {
                contactSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            setTimeout(() => {
                if (nameEl && !(nameEl.value || '').trim()) {
                    nameEl.focus();
                } else if (detailEl) {
                    detailEl.focus();
                }
                const formCard = detailEl ? detailEl.closest('.bg-\\[\\#F8FDFA\\]') : null;
                if (formCard) {
                    formCard.classList.add('ring-4', 'ring-yuyen-lime/80', 'transition-all');
                    setTimeout(() => formCard.classList.remove('ring-4', 'ring-yuyen-lime/80'), 2200);
                }
            }, 550);
        }

        function buildVrvShowcaseCardHtml(brandHint) {
            const { phone, telHref, person, email } = getVrvContactMeta();
            const safeBrand = (brandHint && brandHint !== 'all') ? escapeHtml(brandHint) : '';
            const brandLabel = safeBrand ? ` (${safeBrand})` : '';
            const brandArg = (brandHint && brandHint !== 'all')
                ? `'${String(brandHint).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
                : `''`;

            return `
            <div class="col-span-full card-luxury rounded-3xl overflow-hidden border-2 border-emerald-200/90 shadow-lg max-w-full">
                <div class="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    <div class="lg:col-span-5 relative bg-gradient-to-br from-emerald-50 via-white to-yuyen-mint flex items-center justify-center p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-emerald-100 min-w-0">
                        <img src="${PROD_IMG_VRV_SYSTEM}" alt="แอร์ระบบ VRV / VRF ออกแบบเฉพาะโครงการ" class="w-full h-60 lg:h-full object-cover rounded-2xl shadow-sm">
                        <span class="absolute top-3.5 left-3.5 text-[11px] font-bold bg-yuyen-dark text-white px-3 py-1 rounded-full shadow-sm">งานระบบส่วนกลาง</span>
                        <span class="absolute bottom-3.5 right-3.5 text-[10px] sm:text-[11px] font-extrabold bg-yuyen-lime text-yuyen-dark px-3 py-1 rounded-full shadow-sm">ประเมินราคาตามหน้างานจริง</span>
                    </div>
                    <div class="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between space-y-5 min-w-0">
                        <div class="space-y-3">
                            <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-yuyen-emerald bg-emerald-100/80 px-3 py-1 rounded-full">
                                <span class="w-2 h-2 rounded-full bg-yuyen-lime animate-pulse shrink-0"></span>
                                ติดต่อสอบถามเฉพาะโครงการ
                            </span>
                            <h3 class="text-xl sm:text-2xl font-extrabold text-yuyen-dark leading-snug break-words">
                                แอร์ระบบ VRV / VRF${brandLabel} — โทรติดต่อสอบถาม หรือส่งข้อมูลมาสอบถาม
                            </h3>
                            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                สำหรับระบบปรับอากาศขนาดใหญ่ VRV / VRF อาคารสำนักงาน โชว์รูม โรงแรม คลินิก โรงงาน และบ้านขนาดใหญ่ ระบบต้องออกแบบคำนวณภาระความเย็น (Cooling Load) และแนวท่อให้ตรงกับหน้างานจริง จึงไม่มีราคาตายตัวหน้าเว็บ — สามารถ<strong>โทรติดต่อสอบถาม</strong> หรือ<strong>ส่งข้อมูล/แบบแปลนมาให้ทีมวิศวกรประเมินราคา</strong>ได้ทันทีครับ
                            </p>

                            <div class="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/85 border border-emerald-200/80 space-y-1.5 text-xs text-slate-700">
                                <div class="font-extrabold text-yuyen-dark">ข้อมูลที่แนะนำให้ส่งมาสอบถามเพื่อประเมินราคาได้รวดเร็ว:</div>
                                <ul class="list-disc list-inside space-y-1 text-[11px] sm:text-xs text-slate-600">
                                    <li>ขนาดพื้นที่โดยประมาณ (ตร.ม.) จำนวนชั้น หรือไฟล์แบบแปลน (PDF / CAD)</li>
                                    <li>ประเภทการใช้งานอาคาร และสถานที่ตั้งหน้างาน (เขต / จังหวัด)</li>
                                    <li>แบรนด์ที่ต้องการพิจารณา หรือช่วงเวลาที่ต้องการเข้าติดตั้ง</li>
                                </ul>
                            </div>

                            <div class="p-3.5 rounded-2xl bg-white border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                <div class="min-w-0">
                                    <span class="text-slate-700">โทรฝ่ายขายและวิศวกรรม:</span>
                                    <a href="${telHref}" class="font-extrabold text-yuyen-dark hover:text-yuyen-emerald ml-1 whitespace-nowrap">${escapeHtml(phone)}</a>
                                    <span class="text-yuyen-emerald font-semibold ml-1">(${escapeHtml(person)})</span>
                                </div>
                                <div class="text-[11px] text-slate-600 break-all sm:text-right">
                                    อีเมล: <span class="font-semibold text-yuyen-dark">${escapeHtml(email)}</span>
                                </div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            <a href="${telHref}" class="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-yuyen-dark hover:bg-yuyen-primary text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors text-center">
                                <svg class="w-4 h-4 text-yuyen-bright fill-current shrink-0" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                                <span>โทรติดต่อสอบถาม ${escapeHtml(phone)}</span>
                            </a>
                            <button type="button" onclick="openVrvInquiryForm(${brandArg})" class="btn-lime-glow inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-yuyen-deep text-xs sm:text-sm font-extrabold shadow-sm transition-all">
                                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                <span>ส่งข้อมูลมาสอบถามออนไลน์</span>
                            </button>
                            <button type="button" onclick="openLineModal()" class="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#06C755] hover:bg-[#05B04B] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors">
                                <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24"><path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg>
                                <span>แอด LINE ส่งแบบ / สอบถาม</span>
                            </button>
                            <button type="button" onclick="addServiceToCart('ขอสำรวจหน้างานและเสนอราคาโครงการแอร์ระบบ VRV / VRF${brandLabel}', 0, 1, 'โครงการ')" class="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white hover:bg-emerald-50 border border-yuyen-primary text-yuyen-primary text-xs sm:text-sm font-bold transition-colors">
                                <span>+ ใส่ลงใบเสนอราคาโครงการ</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;
        }

        function buildVrvCompactStripHtml() {
            const { phone, telHref } = getVrvContactMeta();
            return `
            <div class="col-span-full card-luxury rounded-3xl p-4 sm:p-5 border border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-yuyen-mint/70 flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-full">
                <div class="flex items-center gap-4 min-w-0">
                    <img src="${PROD_IMG_VRV_SYSTEM}" alt="แอร์ระบบ VRV / VRF" class="w-20 h-16 sm:w-28 sm:h-20 object-contain rounded-xl bg-white border border-emerald-100 shrink-0">
                    <div class="space-y-1 min-w-0">
                        <div class="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-yuyen-emerald bg-emerald-100/90 px-2.5 py-0.5 rounded-full">งานระบบโครงการขนาดใหญ่</div>
                        <h3 class="text-sm sm:text-base font-extrabold text-yuyen-dark leading-snug break-words">แอร์ระบบ VRV / VRF — โทรติดต่อสอบถาม หรือส่งข้อมูลมาสอบถาม</h3>
                        <p class="text-[11px] sm:text-xs text-slate-600 leading-relaxed">ออกแบบและประเมินราคาตามขนาดพื้นที่และแบบแปลนหน้างานจริง (ไม่มีราคาตายตัวหน้าเว็บ)</p>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <a href="${telHref}" class="px-3.5 py-2 rounded-xl bg-yuyen-dark hover:bg-yuyen-primary text-white text-xs font-extrabold whitespace-nowrap transition-colors">โทร ${escapeHtml(phone)}</a>
                    <button type="button" onclick="openVrvInquiryForm('')" class="px-3.5 py-2 rounded-xl bg-yuyen-lime hover:bg-yuyen-bright text-yuyen-dark text-xs font-extrabold whitespace-nowrap transition-colors">ส่งข้อมูลสอบถาม</button>
                    <button type="button" onclick="openLineModal()" class="px-3.5 py-2 rounded-xl bg-[#06C755] hover:bg-[#05B04B] text-white text-xs font-bold whitespace-nowrap transition-colors">LINE</button>
                </div>
            </div>`;
        }

        function isProductCutoutImg(src) {
            const s = String(src || '');
            // Transparent WebP/PNG uploads or base64 studio product shots display as clean uncropped floating cutouts
            return s.startsWith('data:image/webp') || s.startsWith('data:image/png') || s.startsWith('data:image/jpeg');
        }

        function renderProducts() {
            const brandEl = document.getElementById('filter-brand');
            const btuEl = document.getElementById('filter-btu');
            const searchEl = document.getElementById('filter-search');
            const brand = (brandEl && !brandEl.classList.contains('hidden')) ? brandEl.value : 'all';
            const btu = (activeCatalogGroup === 'ac' && btuEl) ? btuEl.value : 'all';
            const q = ((searchEl && searchEl.value) || '').toLowerCase();

            const brandRankMap = getBrandRankMap();
            const list = (appState.products || [])
                .map((p, origIdx) => ({ p, origIdx }))
                .filter(({ p }) => {
                    if (getProductGroup(p) !== activeCatalogGroup) return false;
                    if (selectedCategory !== 'all' && normalizeCategoryId(p.cat) !== normalizeCategoryId(selectedCategory)) return false;
                    if (brand !== 'all' && p.brand !== brand) return false;
                    if (activeCatalogGroup === 'ac' && btu !== 'all') {
                        const b = parseInt(btu);
                        const pb = parseInt(p.btu) || 0;
                        if (b === 9000 && (pb < 7000 || pb > 11000)) return false;
                        else if (b === 12000 && (pb < 11001 || pb > 14000)) return false;
                        else if (b === 15000 && (pb < 14001 || pb > 16800)) return false;
                        else if (b === 18000 && (pb < 16801 || pb > 21500)) return false;
                        else if (b === 24000 && (pb < 21501 || pb > 27500)) return false;
                        else if (b === 30000 && (pb < 27501 || pb > 33500)) return false;
                        else if (b === 36000 && pb < 33501) return false;
                    }
                    if (q && !(p.name || '').toLowerCase().includes(q) && !(p.brand || '').toLowerCase().includes(q) && !(p.spec || '').toLowerCase().includes(q) && !(p.details || '').toLowerCase().includes(q)) return false;
                    return true;
                })
                .sort((a, b) => {
                    if (activeCatalogGroup === 'ac') {
                        const ra = getBrandRank(a.p.brand, brandRankMap);
                        const rb = getBrandRank(b.p.brand, brandRankMap);
                        if (ra !== rb) return ra - rb;
                    }
                    return a.origIdx - b.origIdx;
                })
                .map(x => x.p);

            const grid = document.getElementById('products-grid');
            if (!grid) return;

            if (activeCatalogGroup === 'ac' && selectedCategory === 'vrv' && list.length === 0) {
                grid.innerHTML = buildVrvShowcaseCardHtml(brand);
                return;
            }

            const cardsHtml = list.map(p => {
                const grp = getProductGroup(p);
                const price = Number(p.unitPrice) || 0;
                const unitLbl = (p.unit || '').trim() || (grp === 'ac' ? 'เครื่อง' : (grp === 'parts' ? 'ชุด' : 'ชิ้น'));
                const modeLabel = grp === 'ac' ? 'ราคาเฉพาะเครื่อง' : `ราคาต่อ${unitLbl}`;
                const ctaLabel = grp === 'other' ? '+ สั่งซื้อ / สอบถาม' : '+ ใส่ใบเสนอราคา';
                const catLabel = getCategoryLabel(p.cat, grp);
                const topMeta = (grp === 'ac' && p.btu > 0)
                    ? `${p.btu.toLocaleString()} BTU • ${escapeHtml(catLabel)}`
                    : escapeHtml(catLabel);
                const brandTagHtml = (p.brand && String(p.brand).trim())
                    ? `<span class="absolute top-3 left-3 z-10 text-[10px] font-bold ${grp === 'other' ? 'bg-amber-900/90 text-amber-100' : 'bg-yuyen-dark/90 text-white'} px-2.5 py-1 rounded-full shadow-sm">${escapeHtml(p.brand)}</span>`
                    : '';

                return `
                <div class="card-luxury rounded-3xl overflow-hidden transition-all flex flex-col justify-between group">
                    <div onclick="openProductDetailModal(${p.id})" class="cursor-pointer">
                        <div class="product-img-stage h-52 border-b border-emerald-100/60 flex items-center justify-center">
                            <img src="${safeImgSrc(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80';" class="w-full h-full ${isProductCutoutImg(p.img) ? 'img-smooth-cutout' : 'img-smooth-scene'} group-hover:scale-105 transition-transform duration-500">
                            ${brandTagHtml}
                            ${p.badge ? `<span class="absolute bottom-2.5 right-2.5 z-10 text-[10px] font-bold bg-yuyen-lime text-yuyen-dark px-2.5 py-0.5 rounded-full shadow-sm">${escapeHtml(p.badge)}</span>` : ''}
                        </div>
                        <div class="p-4 space-y-1.5">
                            <div class="flex items-center justify-between gap-2">
                                <div class="text-[11px] font-semibold text-yuyen-emerald truncate">${topMeta}</div>
                                <span class="text-[10px] font-bold text-slate-600 group-hover:text-yuyen-emerald transition-colors shrink-0">ดูรายละเอียด ›</span>
                            </div>
                            <h3 class="font-bold text-sm text-yuyen-dark group-hover:text-yuyen-emerald transition-colors line-clamp-2 min-h-[40px]">${escapeHtml(p.name)}</h3>
                            ${p.spec ? `<p class="text-[11px] text-slate-700 line-clamp-1">${escapeHtml(p.spec)}</p>` : ''}
                        </div>
                    </div>
                    <div class="px-4 pb-4 pt-2 border-t border-emerald-100 flex items-end justify-between gap-2">
                        <div>
                            <div class="text-[10px] text-slate-700">${escapeHtml(modeLabel)}</div>
                            <div class="text-lg font-extrabold text-yuyen-emerald">${price > 0 ? price.toLocaleString() + ' ฿' : 'สอบถามราคา'}</div>
                        </div>
                        <button onclick="addProductToCart(${p.id})" class="px-3.5 py-2 rounded-xl bg-yuyen-dark hover:bg-yuyen-primary text-white text-xs font-bold transition-colors whitespace-nowrap">
                            ${ctaLabel}
                        </button>
                    </div>
                </div>`;
            }).join('');

            const showCompactVrv = (activeCatalogGroup === 'ac' && selectedCategory === 'all' && brand === 'all' && btu === 'all' && !q)
                || (activeCatalogGroup === 'ac' && selectedCategory === 'vrv' && list.length > 0);

            if (cardsHtml) {
                grid.innerHTML = cardsHtml + (showCompactVrv ? buildVrvCompactStripHtml() : '');
            } else if (activeCatalogGroup === 'other' && !q && selectedCategory === 'all') {
                const { phone, telHref } = getVrvContactMeta();
                grid.innerHTML = `
                <div class="col-span-full card-luxury rounded-3xl p-8 sm:p-10 text-center space-y-4 border border-amber-200/90 bg-gradient-to-br from-white via-[#F8FDFA] to-amber-50/40">
                    <div class="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center shadow-sm">
                        <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                    </div>
                    <div class="space-y-1.5 max-w-xl mx-auto">
                        <h3 class="text-lg sm:text-xl font-extrabold text-yuyen-dark">หมวดสินค้าอื่นๆ กำลังทยอยอัปเดตรายการ</h3>
                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">หากคุณกำลังมองหาอุปกรณ์งานระบบ ปั๊มน้ำ อุปกรณ์ไฟฟ้า หรือสินค้าพิเศษอื่นๆ สามารถสอบถามทีมงานโดยตรงได้เลยครับ</p>
                    </div>
                    <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button type="button" onclick="openLineModal()" class="px-5 py-2.5 rounded-xl bg-[#06C755] hover:bg-[#05B04B] text-white text-xs sm:text-sm font-extrabold shadow-sm">สอบถามสินค้าผ่าน LINE</button>
                        <a href="${telHref}" class="px-5 py-2.5 rounded-xl bg-yuyen-dark hover:bg-yuyen-primary text-white text-xs sm:text-sm font-bold shadow-sm">โทร ${escapeHtml(phone)}</a>
                    </div>
                </div>`;
            } else {
                grid.innerHTML = `<div class="col-span-full text-center py-12 text-slate-700 text-sm">ไม่พบสินค้าที่ตรงกับเงื่อนไขการค้นหา</div>`;
            }
            updateCatalogGroupCountsUI();
        }

        let activeGalleryItem = null;
        let activeGalleryPhotoIdx = 0;

        function getGalleryPhotos(item) {
            if (Array.isArray(item.photos) && item.photos.length > 0) {
                return item.photos.map(p => typeof p === 'string' ? { img: p, caption: '' } : { img: p.img, caption: p.caption || '' });
            }
            return item.img ? [{ img: item.img, caption: '' }] : [];
        }

        function renderGalleries() {
            document.getElementById('projects-grid').innerHTML = (appState.projects || []).map(item => {
                const photos = getGalleryPhotos(item);
                const cover = photos[0] ? photos[0].img : item.img;
                return `
                <div onclick="openGalleryModal(${item.id}, 'project')" class="card-luxury rounded-3xl overflow-hidden transition-all group cursor-pointer flex flex-col">
                    <div class="h-52 overflow-hidden relative bg-emerald-950">
                        <img src="${safeImgSrc(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        <span class="absolute top-3 left-3 text-[10px] font-bold bg-yuyen-dark/85 text-yuyen-bright px-3 py-1 rounded-full">Project Reference</span>
                        ${photos.length > 1 ? `<span class="absolute bottom-3 right-3 text-[10px] font-bold bg-black/65 text-white px-2.5 py-1 rounded-full backdrop-blur-sm">+ ${photos.length} ภาพ</span>` : ''}
                    </div>
                    <div class="p-5 flex-1 flex flex-col justify-between space-y-2.5">
                        <div>
                            <h3 class="font-bold text-base text-yuyen-dark group-hover:text-yuyen-emerald transition-colors leading-snug">${escapeHtml(item.title)}</h3>
                            <p class="text-xs font-medium text-yuyen-emerald mt-1">${escapeHtml(item.loc || '')}</p>
                            ${item.desc ? `<p class="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">${escapeHtml(item.desc)}</p>` : ''}
                        </div>
                        <div class="pt-2 border-t border-emerald-100 flex items-center justify-between text-[11px] font-bold text-yuyen-emerald">
                            <span>ดูภาพผลงานและรายละเอียด →</span>
                            <span class="text-slate-600 font-medium">${photos.length} รูป</span>
                        </div>
                    </div>
                </div>`;
            }).join('') || '<div class="col-span-full text-center py-8 text-xs text-slate-600">ยังไม่มีรายการผลงาน</div>';

            document.getElementById('behind-grid').innerHTML = (appState.behind || []).map(item => {
                const photos = getGalleryPhotos(item);
                const cover = photos[0] ? photos[0].img : item.img;
                return `
                <div onclick="openGalleryModal(${item.id}, 'behind')" class="card-luxury rounded-3xl overflow-hidden transition-all group cursor-pointer flex flex-col">
                    <div class="h-44 overflow-hidden relative bg-emerald-950">
                        <img src="${safeImgSrc(cover)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        ${photos.length > 1 ? `<span class="absolute bottom-2.5 right-2.5 text-[10px] font-bold bg-black/65 text-white px-2.5 py-0.5 rounded-full backdrop-blur-sm">+ ${photos.length} ภาพ</span>` : ''}
                    </div>
                    <div class="p-4 flex-1 flex flex-col justify-between space-y-2">
                        <div>
                            <h4 class="font-bold text-sm text-yuyen-dark group-hover:text-yuyen-emerald transition-colors">${escapeHtml(item.title)}</h4>
                            <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(item.loc || '')}</p>
                        </div>
                        <div class="text-[11px] font-bold text-yuyen-emerald pt-1">คลิกดูภาพขยายและรายละเอียด →</div>
                    </div>
                </div>`;
            }).join('') || '<div class="col-span-full text-center py-8 text-xs text-slate-600">ยังไม่มีภาพเบื้องหลัง</div>';
        }

        function openGalleryModal(id, type) {
            const list = type === 'project' ? (appState.projects || []) : (appState.behind || []);
            const item = list.find(x => x.id === id);
            if (!item) return;
            activeGalleryItem = item;
            activeGalleryPhotoIdx = 0;
            renderActiveGalleryModal();
            document.getElementById('gallery-viewer-modal').classList.remove('hidden');
        }

        function renderActiveGalleryModal() {
            if (!activeGalleryItem) return;
            const photos = getGalleryPhotos(activeGalleryItem);
            if (photos.length === 0) return;
            if (activeGalleryPhotoIdx < 0) activeGalleryPhotoIdx = photos.length - 1;
            if (activeGalleryPhotoIdx >= photos.length) activeGalleryPhotoIdx = 0;

            const current = photos[activeGalleryPhotoIdx];
            document.getElementById('gal-modal-type').textContent = activeGalleryItem.type === 'project' ? 'Project Reference (ผลงานการติดตั้ง)' : 'Behind The Scenes (เบื้องหลังการทำงาน)';
            document.getElementById('gal-modal-counter').textContent = `ภาพที่ ${activeGalleryPhotoIdx + 1} / ${photos.length}`;
            document.getElementById('gal-modal-main-img').src = current.img;
            document.getElementById('gal-modal-title').textContent = activeGalleryItem.title || '';
            document.getElementById('gal-modal-loc').textContent = activeGalleryItem.loc || '';

            const capBar = document.getElementById('gal-modal-caption-bar');
            if ((current.caption || '').trim()) {
                capBar.textContent = 'คำอธิบายภาพ: ' + current.caption.trim();
                capBar.classList.remove('hidden');
            } else {
                capBar.classList.add('hidden');
            }

            const descEl = document.getElementById('gal-modal-desc');
            if ((activeGalleryItem.desc || '').trim()) {
                descEl.textContent = activeGalleryItem.desc.trim();
                descEl.classList.remove('hidden');
            } else {
                descEl.textContent = 'มาตรฐานงานวิศวกรรมและติดตั้งโดยทีมงาน บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด';
                descEl.classList.remove('hidden');
            }

            const prevBtn = document.getElementById('gal-prev-btn');
            const nextBtn = document.getElementById('gal-next-btn');
            const thumbsEl = document.getElementById('gal-modal-thumbs');
            if (photos.length > 1) {
                prevBtn.classList.remove('hidden');
                nextBtn.classList.remove('hidden');
                thumbsEl.classList.remove('hidden');
                thumbsEl.innerHTML = photos.map((p, idx) => `
                    <button type="button" onclick="selectGalleryPhoto(${idx})" class="shrink-0 w-16 h-12 rounded-xl overflow-hidden border-2 transition-all ${idx === activeGalleryPhotoIdx ? 'border-yuyen-emerald ring-2 ring-yuyen-lime scale-105' : 'border-transparent opacity-70 hover:opacity-100'}">
                        <img src="${p.img}" alt="ภาพย่อย ${idx + 1}" class="w-full h-full object-cover">
                    </button>
                `).join('');
            } else {
                prevBtn.classList.add('hidden');
                nextBtn.classList.add('hidden');
                thumbsEl.classList.add('hidden');
            }
        }

        function stepGalleryPhoto(delta) {
            activeGalleryPhotoIdx += delta;
            renderActiveGalleryModal();
        }

        function selectGalleryPhoto(idx) {
            activeGalleryPhotoIdx = idx;
            renderActiveGalleryModal();
        }

        function closeGalleryModal() {
            document.getElementById('gallery-viewer-modal').classList.add('hidden');
        }

        function inquireCurrentGalleryProject() {
            if (!activeGalleryItem) return;
            const label = 'ขอใบเสนอราคางานลักษณะเดียวกับ: ' + activeGalleryItem.title;
            closeGalleryModal();
            addServiceToCart(label, 0);
        }

        function addProductToCart(id) {
            const p = appState.products.find(x => x.id === id);
            if (!p) return;
            const grp = getProductGroup(p);
            const price = Number(p.unitPrice) || 0;
            const label = grp === 'ac' ? `${p.name} (เฉพาะเครื่อง)` : p.name;
            const unit = (p.unit || '').trim() || (grp === 'ac' ? 'เครื่อง' : (grp === 'parts' ? 'ชุด' : 'ชิ้น'));
            addServiceToCart(label, price, 1, unit);
        }

        function addServiceToCart(name, price, qty = 1, unit = 'รายการ') {
            const addQty = Math.max(1, parseInt(qty) || 1);
            const cleanUnit = (unit || 'รายการ').trim() || 'รายการ';
            const existing = cart.find(c => c.name === name && c.price === price);
            if (existing) existing.qty += addQty;
            else cart.push({ name, price: Number(price) || 0, qty: addQty, unit: cleanUnit });
            updateCartUI();
            toggleCartDrawer(true);
        }

        function updateCartQty(idx, delta) {
            if (!cart[idx]) return;
            cart[idx].qty += delta;
            if (cart[idx].qty <= 0) cart.splice(idx, 1);
            updateCartUI();
        }

        function removeCartItem(idx) {
            if (!cart[idx]) return;
            cart.splice(idx, 1);
            updateCartUI();
        }

        async function clearCart() {
            if (cart.length === 0) return;
            if (!(await showConfirmModal('ต้องการล้างรายการขอใบเสนอราคาทั้งหมดหรือไม่?', { title: 'ล้างรายการตะกร้า', confirmText: 'ล้างทั้งหมด' }))) return;
            cart = [];
            updateCartUI();
            showToast('ล้างรายการในตะกร้าเรียบร้อยแล้ว', 'info');
        }

        function updateCartUI() {
            const totalQty = cart.reduce((s, c) => s + c.qty, 0);
            document.getElementById('cart-badge').textContent = totalQty;
            const clearBtn = document.getElementById('cart-clear-btn');
            if (clearBtn) clearBtn.classList.toggle('hidden', cart.length === 0);

            const list = document.getElementById('cart-items-list');
            if (cart.length === 0) {
                list.innerHTML = `<div class="text-center py-12 text-slate-700 text-sm">ยังไม่มีรายการในใบเสนอราคา<br><span class="text-xs">เลือกสินค้าหรือบริการเพื่อคำนวณงบประมาณ</span></div>`;
            } else {
                list.innerHTML = cart.map((c, idx) => `
                    <div class="p-3.5 rounded-2xl bg-white border border-emerald-200 flex items-center justify-between gap-2.5 shadow-sm">
                        <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-yuyen-dark leading-snug line-clamp-2">${escapeHtml(c.name)}</div>
                            <div class="text-xs text-yuyen-emerald font-semibold mt-0.5">${c.price > 0 ? c.price.toLocaleString() + ' ฿ / ' + escapeHtml(c.unit || 'รายการ') : 'รอประเมินราคาหน้างานจริง'}</div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="updateCartQty(${idx}, -1)" class="w-6 h-6 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs text-yuyen-dark" title="ลดจำนวน">-</button>
                            <span class="text-xs font-bold min-w-[44px] text-center whitespace-nowrap">${c.qty} ${escapeHtml(c.unit || '')}</span>
                            <button type="button" onclick="updateCartQty(${idx}, 1)" class="w-6 h-6 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 font-bold text-xs text-yuyen-dark" title="เพิ่มจำนวน">+</button>
                            <button type="button" onclick="removeCartItem(${idx})" class="ml-1 px-2 h-6 rounded-lg bg-amber-50 hover:bg-amber-200 text-amber-900 border border-amber-200 text-[11px] font-bold transition-colors" title="ลบรายการนี้">ลบ</button>
                        </div>
                    </div>
                `).join('');
            }

            const sub = cart.reduce((s, c) => s + (c.price * c.qty), 0);
            const hasUnpriced = cart.some(c => !c.price || c.price <= 0);
            const vat = Math.round(sub * 0.07);
            const grand = sub + vat;
            if (sub === 0 && hasUnpriced) {
                document.getElementById('cart-subtotal').textContent = 'ประเมินตามหน้างาน';
                document.getElementById('cart-vat').textContent = '-';
                document.getElementById('cart-total').textContent = 'รอประเมินราคา';
            } else {
                document.getElementById('cart-subtotal').textContent = sub.toLocaleString() + ' ฿';
                document.getElementById('cart-vat').textContent = vat.toLocaleString() + ' ฿';
                document.getElementById('cart-total').textContent = grand.toLocaleString() + ' ฿' + (hasUnpriced ? ' (+บริการ)' : '');
            }
        }

        function toggleCartDrawer(forceOpen = null) {
            const el = document.getElementById('cart-drawer');
            if (forceOpen === true) el.classList.remove('hidden');
            else el.classList.toggle('hidden');
        }

        async function copyCartToLine() {
            if (cart.length === 0) return showToast('กรุณาเลือกรายการสินค้าหรือบริการก่อนครับ', 'warning');
            const lines = cart.map((c, i) => `${i+1}. ${c.name} จำนวน ${c.qty} ${c.unit || 'รายการ'} = ${c.price > 0 ? (c.price*c.qty).toLocaleString() + ' บาท' : 'ขอประเมินราคาหน้างาน'}`);
            const text = `สนใจขอใบเสนอราคา - บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด\n${lines.join('\n')}\nยอดรวมโดยประมาณ: ${document.getElementById('cart-total').textContent}`;
            const ok = await copyTextWithFallback(text);
            if (ok) {
                showToast('คัดลอกรายการขอใบเสนอราคาเรียบร้อยแล้ว สามารถวางส่งใน LINE ได้ทันทีครับ', 'success');
            } else {
                await showPromptModal('คัดลอกข้อความรายการขอใบเสนอราคาด้านล่างเพื่อส่งใน LINE:', text, { title: 'คัดลอกส่ง LINE' });
            }
        }

        function printA4Quotation() {
            if (cart.length === 0) return showToast('กรุณาเลือกรายการสินค้าหรือบริการก่อนพิมพ์ครับ', 'warning');

            const now = new Date();
            const docNo = 'QT-' + now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') + String(now.getDate()).padStart(2,'0') + '-' + String(now.getHours()).padStart(2,'0') + String(now.getMinutes()).padStart(2,'0');
            document.getElementById('print-doc-no').textContent = 'เลขที่เอกสาร: ' + docNo;
            document.getElementById('print-date').textContent = 'วันที่พิมพ์: ' + now.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
            document.getElementById('print-tax-id').textContent = appState.taxId;
            document.getElementById('print-phone').textContent = appState.phone;
            applyPaymentAndFabToDOM();

            const custName = (document.getElementById('quote-cust-name').value || '').trim() || 'ลูกค้าทั่วไป';
            const custPhone = (document.getElementById('quote-cust-phone').value || '').trim() || '-';
            document.getElementById('print-cust-name').textContent = custName;
            document.getElementById('print-cust-phone').textContent = custPhone;

            const sub = cart.reduce((s, c) => s + (c.price * c.qty), 0);
            const hasUnpriced = cart.some(c => !c.price || c.price <= 0);
            const vat = Math.round(sub * 0.07);
            const grand = sub + vat;

            const subText = (sub === 0 && hasUnpriced)
                ? 'ประเมินตามหน้างาน'
                : sub.toLocaleString('th-TH', {minimumFractionDigits: 2}) + ' ฿';
            const vatText = (sub === 0 && hasUnpriced)
                ? '-'
                : vat.toLocaleString('th-TH', {minimumFractionDigits: 2}) + ' ฿';
            const grandText = (sub === 0 && hasUnpriced)
                ? 'รอประเมินราคาหน้างาน'
                : grand.toLocaleString('th-TH', {minimumFractionDigits: 2}) + ' ฿' + (hasUnpriced ? ' (+บริการประเมินหน้างาน)' : '');

            const rows = cart.map((c, i) => `
                <tr style="border-bottom: 1px solid #E2E8F0;">
                    <td style="padding: 9px 8px; text-align: center;">${i+1}</td>
                    <td style="padding: 9px 8px; text-align: left; font-weight: 500;">${escapeHtml(c.name)}</td>
                    <td style="padding: 9px 8px; text-align: center; white-space: nowrap;">${c.qty} ${escapeHtml(c.unit || '')}</td>
                    <td style="padding: 9px 8px; text-align: right;">${c.price > 0 ? c.price.toLocaleString('th-TH', {minimumFractionDigits: 2}) : 'ประเมินหน้างาน'}</td>
                    <td style="padding: 9px 8px; text-align: right; font-weight: 600;">${c.price > 0 ? (c.price*c.qty).toLocaleString('th-TH', {minimumFractionDigits: 2}) : 'ประเมินหน้างาน'}</td>
                </tr>`).join('');

            document.getElementById('print-table-wrap').innerHTML = `
                <table style="width: 100%; font-size: 12px; border-collapse: collapse; margin-bottom: 16px; border: 1px solid #CBD5E1;">
                    <thead>
                        <tr style="background-color: #063B1F; color: #FFFFFF;">
                            <th style="padding: 10px 8px; width: 55px; text-align: center;">ลำดับ</th>
                            <th style="padding: 10px 8px; text-align: left;">รายการสินค้า / บริการ</th>
                            <th style="padding: 10px 8px; width: 70px; text-align: center;">จำนวน</th>
                            <th style="padding: 10px 8px; width: 115px; text-align: right;">ราคา/หน่วย (฿)</th>
                            <th style="padding: 10px 8px; width: 125px; text-align: right;">รวมเป็นเงิน (฿)</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
                <div style="display: flex; justify-content: flex-end;">
                    <table style="width: 340px; font-size: 12.5px; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 6px 10px; color: #475569;">รวมเป็นเงิน (ก่อนภาษีมูลค่าเพิ่ม)</td>
                            <td style="padding: 6px 10px; text-align: right; font-weight: 700;">${subText}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 10px; color: #475569;">ภาษีมูลค่าเพิ่ม 7% (VAT)</td>
                            <td style="padding: 6px 10px; text-align: right; font-weight: 700;">${vatText}</td>
                        </tr>
                        <tr style="background-color: #EBF7EE; border-top: 2px solid #063B1F; border-bottom: 2px solid #063B1F;">
                            <td style="padding: 9px 10px; font-weight: 800; color: #063B1F; font-size: 14px;">ยอดรวมสุทธิโดยประมาณ</td>
                            <td style="padding: 9px 10px; text-align: right; font-weight: 800; color: #0D5C31; font-size: 14px;">${grandText}</td>
                        </tr>
                    </table>
                </div>`;

            setTimeout(() => { window.print(); }, 80);
        }

        /* ==================== ANTI-SPAM VISUAL CAPTCHA ==================== */
        function generateCaptcha() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let code = '';
            for (let i = 0; i < 5; i++) {
                code += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            currentCaptchaCode = code;

            const canvas = document.getElementById('captcha-canvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;

            // Soft mint-emerald background gradient
            const grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, '#EBF7EE');
            grad.addColorStop(1, '#D7EFE0');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            // Subtle anti-bot wave lines
            for (let i = 0; i < 5; i++) {
                ctx.strokeStyle = i % 2 === 0 ? 'rgba(13, 92, 49, 0.25)' : 'rgba(123, 193, 66, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(Math.random() * 20, Math.random() * h);
                ctx.bezierCurveTo(w * 0.3, Math.random() * h, w * 0.7, Math.random() * h, w, Math.random() * h);
                ctx.stroke();
            }

            // Noise dots
            for (let i = 0; i < 36; i++) {
                ctx.fillStyle = 'rgba(6, 59, 31, 0.22)';
                ctx.beginPath();
                ctx.arc(Math.random() * w, Math.random() * h, 1.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw rotated crisp characters
            const palette = ['#042A15', '#063B1F', '#0D5C31', '#14532D', '#0F5132'];
            for (let i = 0; i < code.length; i++) {
                ctx.save();
                const x = 22 + i * 31;
                const y = 33 + (Math.random() * 6 - 3);
                const angle = (Math.random() * 0.42) - 0.21;
                ctx.translate(x, y);
                ctx.rotate(angle);
                ctx.font = '800 25px Prompt, Arial, sans-serif';
                ctx.fillStyle = palette[i % palette.length];
                ctx.fillText(code[i], -8, 0);
                ctx.restore();
            }

            const errEl = document.getElementById('captcha-error');
            if (errEl) errEl.classList.add('hidden');
        }

        let lastSubmittedInquiry = null;

        function formatInquiryMessage(inq) {
            return [
                `📩 แจ้งเตือนลูกค้าติดต่อใหม่ — บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด`,
                `• ชื่อลูกค้า/บริษัท: ${inq.name}`,
                `• เบอร์โทรติดต่อกลับ: ${inq.phone}`,
                `• LINE ID: ${inq.line || '-'}`,
                `• หัวข้อที่ติดต่อ: ${inq.topic}`,
                `• รายละเอียด: ${inq.detail}`,
                `• เวลาส่งข้อมูล: ${inq.time}`
            ].join('\n');
        }

        async function dispatchOnlineNotification(inq, isTest = false) {
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            const gasUrl = (cfg.gasWebhookUrl || '').trim();
            const web3Key = (cfg.web3formsKey || '').trim();
            const recipientEmail = (cfg.notifyEmail || 'yuyenpensuk.th@gmail.com').trim();
            const messageText = formatInquiryMessage(inq);
            const results = [];

            if (gasUrl) {
                try {
                    await fetch(gasUrl, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({
                            source: 'YuyenEngineeringWeb_V4_06',
                            isTest: !!isTest,
                            notifyEmail: recipientEmail,
                            companyName: appState.companyFullName || 'บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด',
                            inquiry: inq,
                            formattedText: messageText
                        })
                    });
                    results.push('ส่งคำขอไปยัง Google Apps Script (โหมดไม่ตรวจสอบ CORS)');
                } catch (err) {
                    console.warn('GAS dispatch error:', err);
                }
            }

            if (web3Key) {
                try {
                    const res = await fetch('https://api.web3forms.com/submit', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                        body: JSON.stringify({
                            access_key: web3Key,
                            subject: `${isTest ? '[ทดสอบระบบ] ' : ''}ลูกค้าติดต่อใหม่: ${inq.topic} — ${inq.name}`,
                            from_name: 'เว็บไซต์ บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด',
                            name: inq.name,
                            phone: inq.phone,
                            line_id: inq.line || '-',
                            topic: inq.topic,
                            message: messageText
                        })
                    });
                    if (res.ok) results.push('Web3Forms Email');
                } catch (err) {
                    console.warn('Web3Forms dispatch error:', err);
                }
            }

            return results;
        }

        function openInquirySuccessModal(inq, dispatchedChannels = []) {
            lastSubmittedInquiry = inq;
            const modal = document.getElementById('inquiry-success-modal');
            const previewEl = document.getElementById('inq-success-preview');
            const lineWrap = document.getElementById('inq-success-line-wrap');
            const descEl = document.getElementById('inq-success-desc');
            if (!modal) return;

            if (descEl) {
                descEl.textContent = dispatchedChannels.length > 0
                    ? `ระบบบันทึกข้อมูลและส่งแจ้งเตือนไปยังอีเมล/LINE ของทีมวิศวกรเรียบร้อยแล้วครับ`
                    : `ระบบบันทึกข้อมูลติดต่อของท่านเรียบร้อยแล้ว ทีมวิศวกรจะติดต่อกลับโดยเร็วที่สุดครับ`;
            }

            if (previewEl) {
                previewEl.innerHTML = `
                    <div><strong>ผู้ติดต่อ:</strong> ${escapeHtml(inq.name)}</div>
                    <div><strong>เบอร์โทร:</strong> ${escapeHtml(inq.phone)} | <strong>LINE:</strong> ${escapeHtml(inq.line || '-')}</div>
                    <div><strong>หัวข้อ:</strong> ${escapeHtml(inq.topic)}</div>
                    <div><strong>รายละเอียด:</strong> ${escapeHtml(inq.detail)}</div>
                `;
            }

            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            if (lineWrap) {
                lineWrap.classList.toggle('hidden', cfg.lineForwardOption === false);
            }
            modal.classList.remove('hidden');
        }

        function closeInquirySuccessModal() {
            const modal = document.getElementById('inquiry-success-modal');
            if (modal) modal.classList.add('hidden');
        }

        async function forwardLastInquiryToLine() {
            if (!lastSubmittedInquiry) return;
            const text = formatInquiryMessage(lastSubmittedInquiry);
            await copyTextWithFallback(text);
            const lineUrl = (appState.lineUrl || '').trim();
            closeInquirySuccessModal();
            if (lineUrl && lineUrl.startsWith('http')) {
                window.open(lineUrl, '_blank', 'noopener');
                showToast('คัดลอกรายละเอียดการติดต่อเรียบร้อยแล้ว สามารถวาง (Paste) ส่งในแชท LINE ได้ทันทีครับ', 'success');
            } else {
                openLineModal();
                showToast('คัดลอกรายละเอียดการติดต่อเรียบร้อยแล้ว สแกน QR Code แล้วกดวางส่งในแชท LINE ได้ทันทีครับ', 'success');
            }
        }

        async function submitCustomerInquiry(e) {
            e.preventDefault();
            const captchaInput = document.getElementById('inq-captcha');
            const errEl = document.getElementById('captcha-error');
            const boxEl = document.getElementById('captcha-box');
            const typed = (captchaInput.value || '').trim().toUpperCase();

            if (!typed || typed !== currentCaptchaCode) {
                errEl.classList.remove('hidden');
                boxEl.classList.remove('shake-error');
                void boxEl.offsetWidth;
                boxEl.classList.add('shake-error');
                captchaInput.value = '';
                generateCaptcha();
                captchaInput.focus();
                return;
            }

            errEl.classList.add('hidden');
            const newInq = {
                id: Date.now(),
                name: document.getElementById('inq-name').value.trim(),
                phone: document.getElementById('inq-phone').value.trim(),
                line: (document.getElementById('inq-line').value || '').trim() || '-',
                topic: document.getElementById('inq-topic').value,
                detail: document.getElementById('inq-detail').value.trim(),
                time: new Date().toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
                unread: true
            };
            appState.inquiries.unshift(newInq);
            saveState();
            e.target.reset();
            generateCaptcha();

            const dispatched = await dispatchOnlineNotification(newInq, false);
            openInquirySuccessModal(newInq, dispatched);
        }

        async function submitCartToAdmin() {
            if (cart.length === 0) return showToast('กรุณาเลือกรายการสินค้าหรือบริการก่อนครับ', 'warning');
            const custName = (document.getElementById('quote-cust-name').value || '').trim();
            const custPhone = (document.getElementById('quote-cust-phone').value || '').trim();
            if (!custName || !custPhone) {
                showToast('กรุณากรอก "ชื่อลูกค้า / บริษัท" และ "เบอร์โทรติดต่อ" ด้านบนตะกร้าก่อนส่งรายการถึงวิศวกรครับ', 'warning');
                if (!custName) document.getElementById('quote-cust-name').focus();
                else document.getElementById('quote-cust-phone').focus();
                return;
            }
            const lines = cart.map((c, i) => `${i+1}. ${c.name} จำนวน ${c.qty} ${c.unit || 'รายการ'} (${c.price > 0 ? (c.price*c.qty).toLocaleString() + ' บาท' : 'ประเมินหน้างาน'})`);
            const detailText = `รายการขอใบเสนอราคาจากตะกร้าเว็บไซต์:\n${lines.join('\n')}\nยอดสุทธิโดยประมาณ: ${document.getElementById('cart-total').textContent}`;
            const newInq = {
                id: Date.now(),
                name: custName,
                phone: custPhone,
                line: '-',
                topic: 'ขอใบเสนอราคาจากตะกร้าสินค้า/บริการ',
                detail: detailText,
                time: new Date().toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
                unread: true
            };
            appState.inquiries.unshift(newInq);
            saveState();
            toggleCartDrawer();
            const dispatched = await dispatchOnlineNotification(newInq, false);
            openInquirySuccessModal(newInq, dispatched);
        }

        /* ==================== OUR VALUED CLIENTS MARQUEE ==================== */
        function renderClientsMarquee() {
            const track = document.getElementById('clients-marquee-track');
            const countBadge = document.getElementById('clients-total-badge');
            if (!track) return;
            const clients = appState.clients || [];
            if (countBadge) countBadge.textContent = clients.length;
            track.style.setProperty('--marquee-speed', appState.marqueeSpeed || '28s');

            if (clients.length === 0) {
                track.innerHTML = '<div class="text-sm text-slate-700 px-6">ยังไม่มีโลโก้ลูกค้า สามารถเพิ่มได้ที่เมนู เข้าระบบ → ลูกค้าของเรา</div>';
                return;
            }

            const cardsHtml = clients.map(c => `
                <div class="client-logo-card w-[230px] sm:w-[250px] shrink-0 rounded-2xl p-4 flex flex-col items-center justify-between gap-2.5 select-none">
                    <div class="w-full h-20 flex items-center justify-center px-2">
                        <img src="${safeImgSrc(c.img)}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" class="max-h-[72px] max-w-[205px] object-contain mix-blend-multiply">
                    </div>
                    <div class="text-center border-t border-emerald-100 pt-2 w-full">
                        <div class="text-xs font-bold text-yuyen-dark truncate">${escapeHtml(c.name)}</div>
                        ${c.type ? `<div class="text-[10px] font-semibold text-yuyen-emerald truncate mt-0.5">${escapeHtml(c.type)}</div>` : ''}
                    </div>
                </div>
            `).join('');

            // Duplicate track seamlessly for smooth endless scroll
            const repeatCount = clients.length < 4 ? 4 : 2;
            track.innerHTML = cardsHtml.repeat(repeatCount);
        }


        function toggleMobileMenu() { document.getElementById('mobile-menu').classList.toggle('hidden'); }
        function openLineModal() { document.getElementById('line-modal').classList.remove('hidden'); }
        function closeLineModal() { document.getElementById('line-modal').classList.add('hidden'); }

        /* ==================== FLOATING CONTACT WIDGET & PAYMENT CHANNEL ENGINE (V.3.09) ==================== */
        function toggleFloatingContactMenu(forceState) {
            const menu = document.getElementById('floating-contact-menu');
            const btn = document.getElementById('floating-contact-toggle-btn');
            const iconChat = document.getElementById('fab-icon-chat');
            const iconClose = document.getElementById('fab-icon-close');
            if (!menu || !btn) return;
            const willOpen = (typeof forceState === 'boolean') ? forceState : menu.classList.contains('hidden');
            menu.classList.toggle('hidden', !willOpen);
            btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            btn.classList.toggle('contact-fab-pulse', !willOpen);
            if (iconChat) iconChat.classList.toggle('hidden', willOpen);
            if (iconClose) iconClose.classList.toggle('hidden', !willOpen);
        }

        function jumpToContactForm() {
            const sec = document.getElementById('contact');
            if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setTimeout(() => {
                const nameInp = document.getElementById('inq-name');
                if (nameInp) nameInp.focus();
            }, 550);
        }

        function getPaymentState() {
            return Object.assign({}, defaultState.payment, appState.payment || {});
        }

        function applyPaymentAndFabToDOM() {
            const pay = getPaymentState();
            const phone = (appState.phone || '097-428-9224').trim();
            const telHref = 'tel:' + phone.replace(/[^0-9+]/g, '');
            const fbUrl = (appState.fbUrl || defaultState.fbUrl || 'https://www.facebook.com').trim();

            // Sync Floating Contact Widget links & text
            const fabFb = document.getElementById('fab-fb-link');
            if (fabFb) fabFb.href = fbUrl;
            const fabPhone = document.getElementById('fab-phone-link');
            if (fabPhone) fabPhone.href = telHref;
            setText('fab-phone-text', phone);

            // Sync Payment Card (#contact), Payment Modal, and Print A4 Block
            setText('pay-bank-name', pay.bankName);
            setText('pay-account-branch', pay.accountTypeBranch);
            setText('pay-account-name', pay.accountName);
            setText('pay-account-number', pay.accountNumber);
            setText('pay-note-text', pay.note);

            setText('pay-modal-bank', pay.bankName);
            setText('pay-modal-branch', pay.accountTypeBranch);
            setText('pay-modal-name', pay.accountName);
            setText('pay-modal-number', pay.accountNumber);
            setText('pay-modal-note', pay.note);

            setText('print-pay-bank', pay.bankName);
            setText('print-pay-branch', pay.accountTypeBranch);
            setText('print-pay-name', pay.accountName);
            setText('print-pay-number', pay.accountNumber);

            const hasQr = !!(pay.qrImg && String(pay.qrImg).trim());
            const qrWrap1 = document.getElementById('pay-qr-display-wrap');
            const qrImg1 = document.getElementById('pay-qr-display');
            if (qrWrap1 && qrImg1) {
                qrImg1.src = hasQr ? pay.qrImg : '';
                qrWrap1.classList.toggle('hidden', !hasQr);
            }
            const qrWrap2 = document.getElementById('pay-modal-qr-wrap');
            const qrImg2 = document.getElementById('pay-modal-qr');
            if (qrWrap2 && qrImg2) {
                qrImg2.src = hasQr ? pay.qrImg : '';
                qrWrap2.classList.toggle('hidden', !hasQr);
            }
            const qrAdm = document.getElementById('admin-pay-qr-preview');
            if (qrAdm) {
                qrAdm.src = hasQr ? pay.qrImg : '';
                qrAdm.classList.toggle('hidden', !hasQr);
            }
        }

        function openPaymentModal() {
            applyPaymentAndFabToDOM();
            const m = document.getElementById('payment-modal');
            if (m) m.classList.remove('hidden');
        }

        function closePaymentModal() {
            const m = document.getElementById('payment-modal');
            if (m) m.classList.add('hidden');
        }

        async function copyBankAccountNumber(btnEl) {
            const pay = getPaymentState();
            const rawNum = String(pay.accountNumber || '227-3-47389-3').trim();
            const digitsOnly = rawNum.replace(/[^0-9]/g, '') || rawNum;
            const ok = await copyTextWithFallback(digitsOnly);
            if (ok) {
                if (btnEl) {
                    const orig = btnEl.textContent;
                    btnEl.textContent = 'คัดลอกแล้ว ✓';
                    setTimeout(() => { btnEl.textContent = orig; }, 1800);
                }
                showToast(`คัดลอกเลขที่บัญชี ${rawNum} เรียบร้อยแล้วครับ`, 'success');
            } else {
                await showPromptModal('คัดลอกเลขที่บัญชีธนาคาร:', digitsOnly, { title: 'เลขที่บัญชีธนาคาร' });
            }
        }

        let activeHeroSlideIdx = 0;
        let heroSlideTimer = null;
        let heroSlideshowPaused = false;

        function getHeroSlides() {
            const list = Array.isArray(appState.heroSlides) && appState.heroSlides.length > 0
                ? appState.heroSlides
                : defaultState.heroSlides;
            return list;
        }

        function updateHeroPauseBtnUI() {
            const btn = document.getElementById('hero-slide-pause-btn');
            if (!btn) return;
            const intervalMs = Number(appState.heroSlideInterval);
            if (!isNaN(intervalMs) && intervalMs === 0) {
                btn.classList.add('hidden');
                return;
            }
            btn.classList.remove('hidden');
            btn.textContent = heroSlideshowPaused ? '▶' : '❚❚';
            btn.title = heroSlideshowPaused ? 'เล่นสไลด์อัตโนมัติต่อ' : 'พักสไลด์ชั่วคราว';
        }

        function renderHeroSlideshow() {
            const container = document.getElementById('hero-slides-container');
            const controls = document.getElementById('hero-slide-controls');
            const dotsEl = document.getElementById('hero-slide-dots');
            if (!container) return;

            const slides = getHeroSlides();
            if (activeHeroSlideIdx >= slides.length || activeHeroSlideIdx < 0) activeHeroSlideIdx = 0;

            container.innerHTML = slides.map((s, idx) => `
                <img src="${s.img}" alt="${escapeHtml(s.label || 'บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด')}" onerror="this.src=DEFAULT_HERO_DATA" class="hero-slide-item ${idx === activeHeroSlideIdx ? 'active' : ''}">
            `).join('');

            if (controls && dotsEl) {
                if (slides.length > 1) {
                    controls.classList.remove('hidden');
                    dotsEl.innerHTML = slides.map((_, idx) => `
                        <button type="button" onclick="goToHeroSlide(${idx})" class="hero-slide-dot h-2 rounded-full ${idx === activeHeroSlideIdx ? 'active' : 'w-2 bg-white/45 hover:bg-white/80'}" title="ภาพที่ ${idx + 1}"></button>
                    `).join('');
                } else {
                    controls.classList.add('hidden');
                }
            }
            updateHeroPauseBtnUI();
            restartHeroSlideTimer();
        }

        function updateHeroSlideActiveClass() {
            const imgs = document.querySelectorAll('#hero-slides-container .hero-slide-item');
            const dots = document.querySelectorAll('#hero-slide-dots .hero-slide-dot');
            if (imgs.length === 0) return;
            if (activeHeroSlideIdx >= imgs.length || activeHeroSlideIdx < 0) activeHeroSlideIdx = 0;
            imgs.forEach((img, idx) => img.classList.toggle('active', idx === activeHeroSlideIdx));
            dots.forEach((dot, idx) => {
                dot.className = idx === activeHeroSlideIdx
                    ? 'hero-slide-dot h-2 rounded-full active'
                    : 'hero-slide-dot h-2 rounded-full w-2 bg-white/45 hover:bg-white/80';
            });
        }

        function stepHeroSlide(delta) {
            const slides = getHeroSlides();
            if (slides.length <= 1) return;
            activeHeroSlideIdx = ((activeHeroSlideIdx + delta) % slides.length + slides.length) % slides.length;
            updateHeroSlideActiveClass();
            restartHeroSlideTimer();
        }

        function goToHeroSlide(idx) {
            const slides = getHeroSlides();
            if (idx < 0 || idx >= slides.length) return;
            activeHeroSlideIdx = idx;
            updateHeroSlideActiveClass();
            restartHeroSlideTimer();
        }

        function restartHeroSlideTimer() {
            if (heroSlideTimer) { clearTimeout(heroSlideTimer); heroSlideTimer = null; }
            const slides = getHeroSlides();
            let intervalMs = Number(appState.heroSlideInterval);
            if (isNaN(intervalMs)) intervalMs = 6000;
            if (slides.length > 1 && intervalMs > 0 && !heroSlideshowPaused && !document.hidden) {
                heroSlideTimer = setTimeout(() => {
                    const currentSlides = getHeroSlides();
                    if (currentSlides.length > 1 && !heroSlideshowPaused) {
                        activeHeroSlideIdx = (activeHeroSlideIdx + 1) % currentSlides.length;
                        updateHeroSlideActiveClass();
                        restartHeroSlideTimer();
                    }
                }, intervalMs);
            }
        }

        function toggleHeroSlideshowPause() {
            heroSlideshowPaused = !heroSlideshowPaused;
            updateHeroPauseBtnUI();
            if (heroSlideshowPaused) {
                if (heroSlideTimer) { clearTimeout(heroSlideTimer); heroSlideTimer = null; }
            } else {
                restartHeroSlideTimer();
            }
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (heroSlideTimer) { clearTimeout(heroSlideTimer); heroSlideTimer = null; }
            } else if (!heroSlideshowPaused) {
                restartHeroSlideTimer();
            }
        });


                /* ==================== 3-GROUP CATALOG ENGINE: AC / PARTS / OTHER (V.4.04) ==================== */
        function getProductGroup(p) {
            if (!p) return 'ac';
            if (p.group === 'ac' || p.group === 'parts' || p.group === 'other') return p.group;
            if (p.cat === 'parts' || String(p.brand || '').trim() === 'อะไหล่แท้') return 'parts';
            return 'ac';
        }

        function getGroupDisplayLabel(grp) {
            if (grp === 'parts') return 'อะไหล่แอร์';
            if (grp === 'other') return 'สินค้าอื่นๆ';
            return 'เครื่องปรับอากาศ';
        }

        function getCategoriesForGroup(grp) {
            if (grp === 'parts') {
                return (appState && Array.isArray(appState.partsCategories) && appState.partsCategories.length > 0)
                    ? appState.partsCategories : defaultState.partsCategories;
            }
            if (grp === 'other') {
                return (appState && Array.isArray(appState.otherCategories) && appState.otherCategories.length > 0)
                    ? appState.otherCategories : defaultState.otherCategories;
            }
            return (appState && Array.isArray(appState.categories) && appState.categories.length > 0)
                ? appState.categories.filter(c => c && c.id !== 'parts')
                : defaultState.categories;
        }

        function getBrandsForGroup(grp) {
            if (grp === 'ac') {
                return (appState && Array.isArray(appState.brands) && appState.brands.length > 0)
                    ? appState.brands.filter(b => b !== 'อะไหล่แท้')
                    : defaultState.brands;
            }
            const used = [];
            const seen = new Set();
            (appState.products || []).forEach(p => {
                if (getProductGroup(p) !== grp) return;
                const b = String(p.brand || '').trim();
                if (b && !seen.has(b)) { seen.add(b); used.push(b); }
            });
            return used;
        }

        function toggleHeaderProductsDropdown(e) {
            if (e) e.stopPropagation();
            const wrap = document.getElementById('nav-products-dropdown-wrap');
            if (!wrap) return;
            wrap.classList.toggle('open');
        }

        function closeHeaderProductsDropdown() {
            const wrap = document.getElementById('nav-products-dropdown-wrap');
            if (wrap) wrap.classList.remove('open');
        }

        function navigateToCatalogGroup(grp) {
            closeHeaderProductsDropdown();
            const navBtn = document.getElementById('nav-products-btn');
            if (navBtn) setActiveNav(navBtn);
            switchCatalogGroup(grp || 'ac');
            const sec = document.getElementById('products');
            if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        function updateCatalogGroupCountsUI() {
            const prods = appState.products || [];
            const cnt = { ac: 0, parts: 0, other: 0 };
            prods.forEach(p => { cnt[getProductGroup(p)]++; });
            ['ac', 'parts', 'other'].forEach(g => {
                setText('nav-dd-cnt-' + g, cnt[g]);
                setText('front-group-cnt-' + g, cnt[g]);
                setText('adm-group-cnt-' + g, cnt[g]);
            });
        }

        function switchCatalogGroup(grp, preserveBtu = false) {
            activeCatalogGroup = (grp === 'parts' || grp === 'other') ? grp : 'ac';
            selectedCategory = 'all';

            ['ac', 'parts', 'other'].forEach(g => {
                const btn = document.getElementById('front-group-btn-' + g);
                const badge = document.getElementById('front-group-cnt-' + g);
                const active = (g === activeCatalogGroup);
                if (btn) {
                    btn.className = active
                        ? 'px-5 py-2.5 rounded-2xl bg-yuyen-dark text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-md transition-all'
                        : 'px-5 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-yuyen-dark border border-emerald-200 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm transition-all';
                }
                if (badge) {
                    badge.className = active
                        ? 'px-2 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-extrabold'
                        : (g === 'other' ? 'px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold' : 'px-2 py-0.5 rounded-full bg-emerald-100 text-yuyen-dark text-[11px] font-extrabold');
                }
            });

            const wVal = (appState.trustStats && appState.trustStats[2] && appState.trustStats[2].val) || '1 ปี';
            const subEl = document.getElementById('catalog-section-subtitle');
            const btuSel = document.getElementById('filter-btu');
            const brandSel = document.getElementById('filter-brand');
            const searchInp = document.getElementById('filter-search');

            if (activeCatalogGroup === 'ac') {
                setText('catalog-section-badge', 'จำหน่ายเครื่องปรับอากาศทุกยี่ห้อ');
                setText('catalog-section-title', 'แคตตาล็อกเครื่องปรับอากาศ');
                if (subEl) subEl.innerHTML = `แสดง <strong class="text-yuyen-dark">ราคาเฉพาะเครื่อง</strong> (ส่วนค่าบริการติดตั้ง ประเมินราคาตามสภาพหน้างานจริง — รับประกันงานติดตั้ง <span id="catalog-warranty-text" class="font-bold text-yuyen-dark">${escapeHtml(wVal)}</span>)`;
                setText('catalog-section-pill', 'ราคาเฉพาะเครื่อง • งานติดตั้งประเมินหน้างานจริง');
                if (btuSel) {
                    btuSel.classList.remove('hidden');
                    if (!preserveBtu) btuSel.value = 'all';
                }
                if (searchInp) searchInp.placeholder = 'ค้นหารุ่นแอร์ / สเปก...';
            } else if (activeCatalogGroup === 'parts') {
                setText('catalog-section-badge', 'อะไหล่แอร์แท้ศูนย์ & อุปกรณ์ติดตั้ง');
                setText('catalog-section-title', 'อะไหล่เครื่องปรับอากาศและอุปกรณ์งานระบบ');
                if (subEl) subEl.innerHTML = `จำหน่าย <strong class="text-yuyen-dark">อะไหล่แอร์แท้ทุกยี่ห้อ</strong> คอมเพรสเซอร์ แผงบอร์ด ท่อทองแดง น้ำยาแอร์ พร้อมบริการเปลี่ยนหน้างานโดยทีมช่างบริษัท`;
                setText('catalog-section-pill', 'อะไหล่แท้ศูนย์ • ตรวจเช็กรุ่นตรงสเปกก่อนสั่งซื้อ');
                if (btuSel) { btuSel.value = 'all'; btuSel.classList.add('hidden'); }
                if (searchInp) searchInp.placeholder = 'ค้นหาอะไหล่แอร์ / รหัส...';
            } else {
                setText('catalog-section-badge', 'สินค้าอื่นๆ & รายการเพิ่มเติม');
                setText('catalog-section-title', 'สินค้าอื่นๆ ที่จำหน่ายโดยบริษัท');
                if (subEl) subEl.innerHTML = `รวม <strong class="text-yuyen-dark">สินค้าคุณภาพและอุปกรณ์เพิ่มเติมอื่นๆ</strong> นอกเหนือจากเครื่องปรับอากาศ สั่งซื้อหรือสอบถามเพิ่มเติมได้ทันที`;
                setText('catalog-section-pill', 'สั่งซื้อ / สอบถามได้ทันที • ออกใบกำกับภาษีได้');
                if (btuSel) { btuSel.value = 'all'; btuSel.classList.add('hidden'); }
                if (searchInp) searchInp.placeholder = 'ค้นหาสินค้าอื่นๆ...';
            }

            if (brandSel) brandSel.value = 'all';
            if (searchInp && !preserveBtu) searchInp.value = '';

            renderBrandSelects();
            renderCategorySelects();
            renderProducts();
        }

        function getCategoryLabel(catId, groupHint) {
            if (groupHint) {
                const hit = getCategoriesForGroup(groupHint).find(c => c.id === catId);
                if (hit) return hit.label;
            }
            const allCats = [
                ...getCategoriesForGroup('ac'),
                ...getCategoriesForGroup('parts'),
                ...getCategoriesForGroup('other')
            ];
            const found = allCats.find(c => c.id === catId);
            if (found) return found.label;
            if (catId === 'parts') return 'อะไหล่แอร์ & อุปกรณ์';
            return catId || '-';
        }

        function renderCategorySelects() {
            const frontCats = getCategoriesForGroup(activeCatalogGroup);
            const pillWrap = document.getElementById('cat-filter-wrap');
            if (pillWrap) {
                if (selectedCategory !== 'all' && !frontCats.some(c => c.id === selectedCategory)) {
                    selectedCategory = 'all';
                }
                const allBtn = `<button type="button" onclick="filterCategory('all')" data-cat="all" class="cat-btn px-4 py-1.5 rounded-full text-xs ${selectedCategory === 'all' ? 'font-bold bg-yuyen-emerald text-white' : 'font-semibold bg-emerald-50 text-yuyen-dark hover:bg-emerald-100'} whitespace-nowrap">ทั้งหมด</button>`;
                const catBtns = frontCats.map(c => {
                    const safeId = c.id.replace(/'/g, "\\'");
                    const active = selectedCategory === c.id;
                    return `<button type="button" onclick="filterCategory('${safeId}')" data-cat="${escapeHtml(c.id)}" class="cat-btn px-4 py-1.5 rounded-full text-xs ${active ? 'font-bold bg-yuyen-emerald text-white' : 'font-semibold bg-emerald-50 text-yuyen-dark hover:bg-emerald-100'} whitespace-nowrap">${escapeHtml(c.label)}</button>`;
                }).join('');
                pillWrap.innerHTML = allBtn + catBtns;
            }

            const formGrp = (document.getElementById('new-prod-group') && document.getElementById('new-prod-group').value) || activeAdminProdGroup || 'ac';
            const formCats = getCategoriesForGroup(formGrp);
            const adminCatSel = document.getElementById('new-prod-cat');
            if (adminCatSel) {
                const curVal = adminCatSel.value;
                adminCatSel.innerHTML = formCats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`).join('');
                if (curVal && formCats.some(c => c.id === curVal)) adminCatSel.value = curVal;
            }

            const renderTaxoChips = (elId, list, moveFn, delFn, isOther = false) => {
                const el = document.getElementById(elId);
                if (!el) return;
                el.innerHTML = list.map((c, idx) => `
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${isOther ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'} border text-xs font-semibold text-yuyen-dark">
                        <span class="w-4 h-4 rounded-full ${isOther ? 'bg-amber-200/80 text-amber-950' : 'bg-yuyen-emerald/15 text-yuyen-emerald'} text-[10px] font-extrabold flex items-center justify-center">${idx + 1}</span>
                        <span class="px-0.5">${escapeHtml(c.label)}</span>
                        <button type="button" onclick="${moveFn}(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="w-4 h-4 rounded-full bg-white hover:bg-emerald-200 disabled:opacity-30 text-yuyen-dark text-[9px] font-extrabold flex items-center justify-center border border-emerald-200" title="เลื่อนไปก่อนหน้า">◀</button>
                        <button type="button" onclick="${moveFn}(${idx}, 1)" ${idx === list.length - 1 ? 'disabled' : ''} class="w-4 h-4 rounded-full bg-white hover:bg-emerald-200 disabled:opacity-30 text-yuyen-dark text-[9px] font-extrabold flex items-center justify-center border border-emerald-200" title="เลื่อนไปด้านหลัง">▶</button>
                        <button type="button" onclick="${delFn}(${idx})" class="w-4 h-4 rounded-full bg-emerald-200/70 hover:bg-amber-200 text-yuyen-dark text-[10px] font-bold flex items-center justify-center" title="ลบหมวดหมู่นี้">×</button>
                    </span>
                `).join('');
            };

            renderTaxoChips('admin-cats-list', getCategoriesForGroup('ac'), 'moveCustomCategory', 'deleteCustomCategory', false);
            renderTaxoChips('admin-parts-cats-list', getCategoriesForGroup('parts'), 'movePartsCategory', 'deletePartsCategory', false);
            renderTaxoChips('admin-other-cats-list', getCategoriesForGroup('other'), 'moveOtherCategory', 'deleteOtherCategory', true);
            updateCatalogGroupCountsUI();
        }


        let draggedBrandIdx = null;

        function getBrandRankMap() {
            const brands = Array.isArray(appState.brands) && appState.brands.length > 0 ? appState.brands : defaultState.brands;
            const map = new Map();
            brands.forEach((b, i) => {
                const key = String(b || '').trim().toLowerCase();
                if (key && !map.has(key)) map.set(key, i);
            });
            return map;
        }

        function getBrandRank(brandName, rankMap) {
            const key = String(brandName || '').trim().toLowerCase();
            return rankMap.has(key) ? rankMap.get(key) : 9999;
        }

        function renderBrandSelects() {
            const brands = getBrandsForGroup('ac');
            const frontBrands = getBrandsForGroup(activeCatalogGroup);
            const filterSel = document.getElementById('filter-brand');
            if (filterSel) {
                const curFilter = filterSel.value || 'all';
                if (activeCatalogGroup !== 'ac' && frontBrands.length <= 1) {
                    filterSel.value = 'all';
                    filterSel.classList.add('hidden');
                } else {
                    filterSel.classList.remove('hidden');
                    filterSel.innerHTML = '<option value="all">ทุกยี่ห้อ (All Brands)</option>' +
                        frontBrands.map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');
                    if (curFilter === 'all' || frontBrands.includes(curFilter)) filterSel.value = curFilter;
                }
            }
            const adminSel = document.getElementById('new-prod-brand');
            if (adminSel) {
                const curAdmin = adminSel.value;
                adminSel.innerHTML = brands.map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');
                if (curAdmin && brands.includes(curAdmin)) adminSel.value = curAdmin;
            }
            const brandChipsEl = document.getElementById('admin-brands-list');
            if (brandChipsEl) {
                brandChipsEl.innerHTML = brands.map((b, idx) => `
                    <span draggable="true" ondragstart="onBrandDragStart(event, ${idx})" ondragover="onBrandDragOver(event)" ondragleave="onBrandDragLeave(event)" ondrop="onBrandDrop(event, ${idx})" ondragend="onBrandDragEnd(event)" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-yuyen-dark cursor-grab active:cursor-grabbing transition-all select-none" title="ลากวางหรือกด ◀ ▶ เพื่อเรียงลำดับการแสดงผลยี่ห้อนี้">
                        <span class="w-4 h-4 rounded-full bg-yuyen-dark text-yuyen-bright text-[10px] font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
                        <span class="px-0.5">${escapeHtml(b)}</span>
                        <button type="button" onclick="moveCustomBrand(${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="w-4 h-4 rounded-full bg-white hover:bg-emerald-200 disabled:opacity-30 text-yuyen-dark text-[9px] font-extrabold flex items-center justify-center border border-emerald-200" title="เลื่อนยี่ห้อนี้ไปก่อนหน้า">◀</button>
                        <button type="button" onclick="moveCustomBrand(${idx}, 1)" ${idx === brands.length - 1 ? 'disabled' : ''} class="w-4 h-4 rounded-full bg-white hover:bg-emerald-200 disabled:opacity-30 text-yuyen-dark text-[9px] font-extrabold flex items-center justify-center border border-emerald-200" title="เลื่อนยี่ห้อนี้ไปด้านหลัง">▶</button>
                        <button type="button" onclick="deleteCustomBrand(${idx})" class="w-4 h-4 rounded-full bg-emerald-200/70 hover:bg-amber-200 text-yuyen-dark text-[10px] font-bold flex items-center justify-center" title="ลบแบรนด์นี้">×</button>
                    </span>
                `).join('');
            }
        }

        /* ==================== FRONTEND PRODUCT FULL SPEC MODAL (V.3.06) ==================== */
        function openProductDetailModal(id) {
            const p = (appState.products || []).find(x => x.id === id);
            if (!p) return;
            const modal = document.getElementById('product-detail-modal');
            if (!modal) return;
            const grp = getProductGroup(p);
            const unitLbl = (p.unit || '').trim() || (grp === 'ac' ? 'เครื่อง' : (grp === 'parts' ? 'ชุด' : 'ชิ้น'));
            setText('prod-modal-brand', (p.brand && String(p.brand).trim()) ? p.brand : getGroupDisplayLabel(grp));
            setText('prod-modal-cat', `${getGroupDisplayLabel(grp)} • ${getCategoryLabel(p.cat, grp)}`);
            const btuText = (grp === 'ac' && p.btu > 0)
                ? `${Number(p.btu).toLocaleString()} BTU`
                : getCategoryLabel(p.cat, grp);
            setText('prod-modal-btu', btuText);
            setText('prod-modal-name', p.name || '');
            setText('prod-modal-price-label', grp === 'ac' ? 'ราคาเฉพาะเครื่อง' : `ราคาต่อ${unitLbl}`);
            setText('prod-modal-price', (Number(p.unitPrice) || 0) > 0 ? (Number(p.unitPrice).toLocaleString() + ' ฿') : 'ติดต่อสอบถามราคา');
            const wVal = (appState.trustStats && appState.trustStats[2] && appState.trustStats[2].val) || '1 ปี';
            setText('prod-modal-warranty', wVal);
            const wBox = document.getElementById('prod-modal-warranty') ? document.getElementById('prod-modal-warranty').parentElement : null;
            if (wBox) {
                wBox.innerHTML = grp === 'ac'
                    ? `งานติดตั้งประเมินตามหน้างานจริง<br>รับประกันงานติดตั้ง <strong id="prod-modal-warranty" class="text-yuyen-dark">${escapeHtml(wVal)}</strong>`
                    : (grp === 'parts'
                        ? `อะไหล่แท้มาตรฐานศูนย์บริการ<br><strong id="prod-modal-warranty" class="text-yuyen-dark">ออกใบกำกับภาษีได้</strong>`
                        : `จัดจำหน่ายโดยบริษัทโดยตรง<br><strong id="prod-modal-warranty" class="text-yuyen-dark">ออกใบกำกับภาษีได้</strong>`);
            }

            const imgEl = document.getElementById('prod-modal-img');
            if (imgEl) {
                imgEl.src = p.img || '';
                imgEl.className = 'w-full h-full ' + (isProductCutoutImg(p.img) ? 'img-smooth-cutout' : 'img-smooth-scene');
            }
            const badgeEl = document.getElementById('prod-modal-badge');
            if (badgeEl) {
                badgeEl.textContent = p.badge || '';
                badgeEl.classList.toggle('hidden', !p.badge);
            }

            const chipsEl = document.getElementById('prod-modal-spec-chips');
            if (chipsEl) {
                const parts = String(p.spec || '').split(/\s*[•|]\s*/).map(s => s.trim()).filter(Boolean);
                chipsEl.innerHTML = parts.map(s => `<span class="px-2.5 py-1 rounded-full bg-emerald-100/80 text-yuyen-dark text-[11px] font-bold border border-emerald-200">✓ ${escapeHtml(s)}</span>`).join('');
            }

            const detEl = document.getElementById('prod-modal-details');
            if (detEl) {
                const defaultNote = grp === 'parts'
                    ? '• อะไหล่แอร์แท้มาตรฐานศูนย์บริการ พร้อมบริการตรวจเช็กและเปลี่ยนหน้างานโดยทีมช่างบริษัท\n• กรุณาแจ้งรหัสตัวเครื่องเพื่อยืนยันรุ่นอะไหล่ที่ตรงกันก่อนสั่งซื้อ\n• สามารถออกใบกำกับภาษีเต็มรูปแบบได้'
                    : (grp === 'other'
                        ? '• สินค้าคุณภาพจัดจำหน่ายโดย บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด\n• สามารถกดสั่งซื้อ / ขอใบเสนอราคา หรือสอบถามเพิ่มเติมผ่าน LINE Official ได้ทันที\n• ออกใบกำกับภาษีเต็มรูปแบบได้ทั้งบุคคลธรรมดาและนิติบุคคล'
                        : `• สินค้าของแท้รับประกันศูนย์ผู้ผลิต ราคาเฉพาะตัวเครื่อง (งานติดตั้งประเมินตามสภาพหน้างานจริง)\n• รับประกันงานติดตั้ง ${wVal} ดูแลโดยทีมช่างบริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด\n• ออกใบกำกับภาษีเต็มรูปแบบได้ทั้งบุคคลธรรมดาและนิติบุคคล`);
                detEl.textContent = (p.details || '').trim() || defaultNote;
            }

            const cartBtn = document.getElementById('prod-modal-cart-btn');
            if (cartBtn) {
                cartBtn.textContent = grp === 'other' ? '+ สั่งซื้อ / สอบถาม' : '+ ใส่ใบเสนอราคา';
                cartBtn.onclick = () => {
                    closeProductDetailModal();
                    addProductToCart(p.id);
                };
            }
            modal.classList.remove('hidden');
        }

        function closeProductDetailModal() {
            const modal = document.getElementById('product-detail-modal');
            if (modal) modal.classList.add('hidden');
        }

        /* ==================== HOMEPAGE 6 SERVICES CMS ENGINE & RATES META (V.3.06) ==================== */
        function renderServicesGrid() {
            const grid = document.getElementById('services-grid');
            if (!grid) return;
            const list = (Array.isArray(appState.services) && appState.services.length > 0) ? appState.services : defaultState.services;
            grid.innerHTML = list.map(s => {
                const cta = escapeHtml(s.ctaText || '+ ขอใบเสนอราคางานระบบ');
                const safeCartLabel = String(s.cartLabel || s.title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const btnHtml = s.action === 'products'
                    ? `<a href="#products" class="block text-center w-full py-2.5 rounded-xl bg-yuyen-dark text-white hover:bg-yuyen-primary text-sm font-semibold transition-colors">${cta}</a>`
                    : `<button type="button" onclick="addServiceToCart('${safeCartLabel}', 0, 1, 'งาน')" class="w-full py-2.5 rounded-xl border border-yuyen-primary text-yuyen-primary hover:bg-yuyen-primary hover:text-white text-sm font-semibold transition-colors">${cta}</button>`;
                return `
                <div class="card-luxury group rounded-3xl overflow-hidden transition-all duration-300 flex flex-col">
                    <div class="relative h-48 overflow-hidden bg-emerald-950">
                        <img src="${safeImgSrc(s.img)}" alt="${escapeHtml(s.title)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        ${s.badge ? `<span class="absolute bottom-3 left-4 text-xs font-bold bg-yuyen-lime text-yuyen-dark px-3 py-1 rounded-full shadow">${escapeHtml(s.badge)}</span>` : ''}
                    </div>
                    <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                            <h3 class="text-lg font-extrabold text-yuyen-dark">${escapeHtml(s.title)}</h3>
                            <p class="text-sm text-slate-600 mt-1.5 leading-relaxed">${escapeHtml(s.desc || '')}</p>
                        </div>
                        ${btnHtml}
                    </div>
                </div>`;
            }).join('');
        }


        // ===== MONTHLY PROMOTION POPUP ENGINE & CMS MANAGER (V.2.02) =====
        const PROMO_DISMISS_KEY = 'yuyen_promo_dismiss_date_v202';

        const PROMO_TEMPLATES = {
            wall_inverter: {
                badge: 'HOT PROMOTION ประจำเดือนนี้',
                title: 'โปรโมชั่นแอร์ติดผนัง Inverter ลดราคาพิเศษ!',
                subtitle: 'เครื่องพร้อมติดตั้งมาตรฐานวิศวกรรม เฉพาะโปรโมชั่นประจำเดือนนี้เท่านั้น (จำนวนจำกัด)',
                normalPrice: 21900,
                promoPrice: 16900,
                priceUnitText: 'บาท / ชุด (เครื่องพร้อมติดตั้ง)',
                highlights: [
                    'แอร์ติดผนังระบบ Inverter ขนาด 12,000 BTU ประหยัดไฟเบอร์ 5',
                    'ฟรี! ท่อทองแดงหนา 4 เมตร สายไฟ และเบรกเกอร์มาตรฐาน มอก.',
                    'รับประกันงานติดตั้ง 1 ปีเต็ม ดูแลโดยทีมช่างบริษัทโดยตรง',
                    'ออกใบกำกับภาษีเต็มรูปแบบได้ ทั้งบุคคลธรรมดาและนิติบุคคล'
                ],
                validity: 'ตั้งแต่วันนี้ - สิ้นเดือนนี้ (หรือจนกว่าสิทธิ์โปรโมชั่นจะครบจำนวน)',
                ctaText: 'รับสิทธิ์โปรโมชั่นนี้ (+ ขอใบเสนอราคา)',
                img: 'https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=1000&q=85'
            },
            office_bundle: {
                badge: 'CORPORATE & PROJECT DEAL',
                title: 'แพ็กเกจติดตั้งแอร์สำนักงาน / โครงการ 3 เครื่องขึ้นไป',
                subtitle: 'รับส่วนลดพิเศษราคาโครงการ พร้อมทีมวิศวกรเข้าสำรวจและคำนวณ Cooling Load ฟรี!',
                normalPrice: 0,
                promoPrice: 0,
                priceUnitText: 'รับราคาพิเศษโครงการเฉพาะเดือนนี้',
                highlights: [
                    'รองรับทั้งแอร์ติดผนัง แอร์สี่ทิศทาง แอร์แขวน และระบบ VRV/VRF',
                    'ฟรี! บริการสำรวจหน้างานและออกแบบแนวเดินท่อโดยวิศวกร',
                    'ออกใบกำกับภาษีและเอกสารรับรองงานระบบครบถ้วนสำหรับนิติบุคคล',
                    'แถมฟรี! สิทธิ์ตรวจเช็กและล้างบำรุงรักษาหลังติดตั้ง 1 ครั้ง'
                ],
                validity: 'สิทธิพิเศษสำหรับลูกค้าองค์กร ร้านค้า และคลินิกที่จองภายในเดือนนี้',
                ctaText: 'ขอราคาพิเศษโครงการนี้',
                img: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1000&q=85'
            },
            pm_cleaning: {
                badge: 'SUMMER CARE PROMOTION',
                title: 'โปรฯ ล้างแอร์สะอาดสดชื่น จองครบ 3 เครื่องขึ้นไปลดพิเศษ!',
                subtitle: 'ล้างสะอาดลึกทุกจุดทั้งคอยล์เย็น-คอยล์ร้อน พร้อมตรวจเช็กกระแสไฟและแรงดันน้ำยาฟรี',
                normalPrice: 0,
                promoPrice: 0,
                priceUnitText: 'ส่วนลดพิเศษเมื่อจองล้างตั้งแต่ 3 เครื่องขึ้นไป',
                highlights: [
                    'ล้างด้วยปั๊มแรงดันสูงพร้อมผ้าใบคลุมกันน้ำเลอะ 100%',
                    'ฟรี! ตรวจเช็กแรงดันน้ำยาแอร์และกระแสไฟคอมเพรสเซอร์',
                    'รับประกันปัญหาน้ำหยดหลังการล้างนาน 30 วันเต็ม',
                    'นัดคิววันเสาร์-อาทิตย์ หรือนอกเวลาทำการสำหรับออฟฟิศได้'
                ],
                validity: 'จองคิวล่วงหน้าภายในเดือนนี้ (กรุงเทพฯ และปริมณฑล)',
                ctaText: 'จองคิวโปรฯ ล้างแอร์นี้',
                img: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=85'
            }
        };

        function getTodayDateKey() {
            const d = new Date();
            return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
        }

        function getPromoState() {
            return Object.assign({}, defaultState.promo, appState.promo || {});
        }

        function renderPromoUI() {
            const p = getPromoState();
            const floatBtn = document.getElementById('floating-promo-btn');
            if (floatBtn) floatBtn.classList.toggle('hidden', !p.enabled);

            const isPoster = p.displayMode === 'poster';
            const cardWrap = document.getElementById('promo-mode-card-wrap');
            const posterWrap = document.getElementById('promo-mode-poster-wrap');
            if (cardWrap) cardWrap.classList.toggle('hidden', isPoster);
            if (posterWrap) {
                posterWrap.classList.toggle('hidden', !isPoster);
                posterWrap.classList.toggle('flex', isPoster);
            }

            const imgSrc = p.img || defaultState.promo.img;
            const mainImg = document.getElementById('promo-modal-img');
            const posterImg = document.getElementById('promo-poster-img');
            if (mainImg) {
                mainImg.src = imgSrc;
                mainImg.onerror = function() { this.onerror = null; this.src = DEFAULT_HERO_DATA; };
            }
            if (posterImg) {
                posterImg.src = imgSrc;
                posterImg.onerror = function() { this.onerror = null; this.src = DEFAULT_HERO_DATA; };
            }

            const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };
            setT('promo-modal-badge', p.badge);
            setT('promo-modal-title', p.title);
            setT('promo-modal-subtitle', p.subtitle);
            setT('promo-modal-validity', p.validity);
            setT('promo-modal-cta', p.ctaText || 'รับสิทธิ์โปรโมชั่นนี้');
            setT('promo-poster-cta', p.ctaText || 'รับสิทธิ์โปรโมชั่นนี้');

            const norm = Number(p.normalPrice) || 0;
            const sale = Number(p.promoPrice) || 0;
            const normWrap = document.getElementById('promo-normal-wrap');
            const saveBadge = document.getElementById('promo-save-badge');

            if (norm > 0 && sale > 0 && norm > sale) {
                if (normWrap) normWrap.classList.remove('hidden');
                setT('promo-modal-normal', norm.toLocaleString());
                if (saveBadge) {
                    saveBadge.textContent = 'ประหยัดทันที ' + (norm - sale).toLocaleString() + ' ฿';
                    saveBadge.classList.remove('hidden');
                }
            } else {
                if (normWrap) normWrap.classList.add('hidden');
                if (saveBadge) saveBadge.classList.add('hidden');
            }

            if (sale > 0) {
                setT('promo-modal-price', sale.toLocaleString() + ' ฿');
                setT('promo-modal-unit', p.priceUnitText || 'บาท / ชุด');
            } else {
                setT('promo-modal-price', 'ราคาพิเศษประจำเดือน');
                setT('promo-modal-unit', p.priceUnitText || 'ติดต่อรับสิทธิ์ส่วนลด');
            }

            const hlEl = document.getElementById('promo-modal-highlights');
            if (hlEl) {
                const items = Array.isArray(p.highlights) ? p.highlights.filter(x => String(x || '').trim()) : [];
                hlEl.innerHTML = items.map(line => `
                    <li class="flex items-start gap-2">
                        <span class="w-4 h-4 rounded-full bg-yuyen-lime/30 text-yuyen-dark flex items-center justify-center shrink-0 mt-0.5 font-extrabold text-[10px]">✓</span>
                        <span>${escapeHtml(line)}</span>
                    </li>
                `).join('');
            }
        }

        function openPromoModal(force = false) {
            const p = getPromoState();
            if (!force) {
                if (!p.enabled) return;
                try {
                    if (localStorage.getItem(PROMO_DISMISS_KEY) === getTodayDateKey()) return;
                } catch(e) {}
            }
            renderPromoUI();
            const c1 = document.getElementById('promo-dismiss-today');
            const c2 = document.getElementById('promo-poster-dismiss-today');
            if (c1) c1.checked = false;
            if (c2) c2.checked = false;
            document.getElementById('promo-popup-modal').classList.remove('hidden');
        }

        function closePromoModal() {
            const c1 = document.getElementById('promo-dismiss-today');
            const c2 = document.getElementById('promo-poster-dismiss-today');
            if ((c1 && c1.checked) || (c2 && c2.checked)) {
                try { localStorage.setItem(PROMO_DISMISS_KEY, getTodayDateKey()); } catch(e) {}
            }
            document.getElementById('promo-popup-modal').classList.add('hidden');
            if (!heroSlideshowPaused) restartHeroSlideTimer();
        }

        function claimPromoToCart() {
            const p = getPromoState();
            const price = Number(p.promoPrice) || 0;
            const title = `[โปรโมชั่นประจำเดือน] ${p.title}`;
            closePromoModal();
            addServiceToCart(title, price, 1, 'ชุด');
        }


        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const confirmModal = document.getElementById('yuyen-confirm-modal');
                if (confirmModal && !confirmModal.classList.contains('hidden')) {
                    resolveConfirmModal(false);
                    return;
                }
                const promptModal = document.getElementById('yuyen-prompt-modal');
                if (promptModal && !promptModal.classList.contains('hidden')) {
                    resolvePromptModal(false);
                    return;
                }
                const modalClosers = [
                    ['gas-script-modal', closeGasScriptModal],
                    ['product-editor-modal', closeProductEditorModal],
                    ['cms-item-editor-modal', closeCmsEditorModal],
                    ['cloud-drive-modal', closeCloudDriveModal],
                    ['admin-gate-modal', closeAdminGate],
                    ['inquiry-success-modal', closeInquirySuccessModal],
                    ['product-detail-modal', closeProductDetailModal],
                    ['gallery-viewer-modal', closeGalleryModal],
                    ['news-reader-modal', closeNewsModal],
                    ['payment-modal', closePaymentModal],
                    ['line-modal', closeLineModal],
                    ['promo-popup-modal', closePromoModal],
                    ['cart-drawer', () => toggleCartDrawer(false)]
                ];
                let closedAny = false;
                modalClosers.forEach(([id, fn]) => {
                    const el = document.getElementById(id);
                    if (el && !el.classList.contains('hidden') && typeof fn === 'function') {
                        fn();
                        closedAny = true;
                    }
                });
                if (!closedAny) {
                    const adm = document.getElementById('admin-panel-modal');
                    if (adm && !adm.classList.contains('hidden') && typeof minimizeAdminPanel === 'function') {
                        minimizeAdminPanel();
                    }
                }
                closeHeaderProductsDropdown();
                toggleFloatingContactMenu(false);
            }
            const galModal = document.getElementById('gallery-viewer-modal');
            if (galModal && !galModal.classList.contains('hidden')) {
                if (e.key === 'ArrowLeft') stepGalleryPhoto(-1);
                if (e.key === 'ArrowRight') stepGalleryPhoto(1);
            }
        });
        document.addEventListener('click', (e) => {
            const navDd = document.getElementById('nav-products-dropdown-wrap');
            if (navDd && navDd.classList.contains('open') && !navDd.contains(e.target)) {
                closeHeaderProductsDropdown();
            }
            const widget = document.getElementById('floating-contact-widget');
            const menu = document.getElementById('floating-contact-menu');
            if (widget && menu && !menu.classList.contains('hidden') && !widget.contains(e.target)) {
                toggleFloatingContactMenu(false);
            }
        });
