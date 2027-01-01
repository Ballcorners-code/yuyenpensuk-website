function cleanLogoCanvasImage(img, maxW = 900, autoCleanBg = true) {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, maxW / img.width);
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            if (!autoCleanBg) return canvas.toDataURL('image/png');

            try {
                const imgData = ctx.getImageData(0, 0, w, h);
                const d = imgData.data;

                // Sample 8 border points (4 corners + 4 midpoints) to detect solid light/grey/off-white backgrounds
                const samplePts = [
                    [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
                    [Math.floor(w / 2), 0], [Math.floor(w / 2), h - 1],
                    [0, Math.floor(h / 2)], [w - 1, Math.floor(h / 2)]
                ];
                let bgR = 0, bgG = 0, bgB = 0, lightCount = 0;
                samplePts.forEach(([sx, sy]) => {
                    const idx = (sy * w + sx) * 4;
                    const a = d[idx + 3];
                    if (a > 200) {
                        const r = d[idx], g = d[idx + 1], b = d[idx + 2];
                        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
                        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        if (lum >= 185 && (maxC - minC) <= 38) {
                            bgR += r; bgG += g; bgB += b;
                            lightCount++;
                        }
                    }
                });

                if (lightCount >= 4) {
                    bgR /= lightCount; bgG /= lightCount; bgB /= lightCount;
                    const visited = new Uint8Array(w * h);
                    const queue = new Int32Array(w * h);
                    let head = 0, tail = 0;
                    const tol = 46;
                    const feather = 74;

                    const pushPt = (x, y) => {
                        const p = y * w + x;
                        if (!visited[p]) { visited[p] = 1; queue[tail++] = p; }
                    };
                    for (let x = 0; x < w; x++) { pushPt(x, 0); pushPt(x, h - 1); }
                    for (let y = 0; y < h; y++) { pushPt(0, y); pushPt(w - 1, y); }

                    while (head < tail) {
                        const p = queue[head++];
                        const idx = p * 4;
                        if (d[idx + 3] === 0) continue;
                        const dr = d[idx] - bgR, dg = d[idx + 1] - bgG, db = d[idx + 2] - bgB;
                        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
                        if (dist <= tol) {
                            d[idx + 3] = 0;
                            const x = p % w, y = (p / w) | 0;
                            if (x > 0) pushPt(x - 1, y);
                            if (x < w - 1) pushPt(x + 1, y);
                            if (y > 0) pushPt(x, y - 1);
                            if (y < h - 1) pushPt(x, y + 1);
                        } else if (dist < feather) {
                            const ratio = (dist - tol) / (feather - tol);
                            d[idx + 3] = Math.round(d[idx + 3] * ratio);
                        }
                    }
                    ctx.putImageData(imgData, 0, 0);

                    // Auto-trim excess transparent margin so logo renders crisp and balanced
                    let minX = w, minY = h, maxX = -1, maxY = -1;
                    for (let y = 0; y < h; y++) {
                        for (let x = 0; x < w; x++) {
                            if (d[(y * w + x) * 4 + 3] > 18) {
                                if (x < minX) minX = x;
                                if (x > maxX) maxX = x;
                                if (y < minY) minY = y;
                                if (y > maxY) maxY = y;
                            }
                        }
                    }
                    if (maxX > minX && maxY > minY) {
                        const pad = 6;
                        const cw = maxX - minX + 1;
                        const ch = maxY - minY + 1;
                        const cropCanvas = document.createElement('canvas');
                        cropCanvas.width = cw + pad * 2;
                        cropCanvas.height = ch + pad * 2;
                        cropCanvas.getContext('2d').drawImage(canvas, minX, minY, cw, ch, pad, pad, cw, ch);
                        return cropCanvas.toDataURL('image/png');
                    }
                }
            } catch (err) {
                console.warn('Logo clean fallback:', err);
            }
            return canvas.toDataURL('image/png');
        }

        function cleanLogoDataUrl(dataUrl, maxW = 480) {
            return new Promise((resolve) => {
                if (!dataUrl || dataUrl.startsWith('data:image/svg')) return resolve(dataUrl);
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => resolve(cleanLogoCanvasImage(img, maxW, true));
                img.onerror = () => resolve(dataUrl);
                img.src = dataUrl;
            });
        }

        function processLogoFile(file, maxW = 480, autoCleanBg = true) {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = new Image();
                    img.onload = () => resolve(cleanLogoCanvasImage(img, maxW, autoCleanBg));
                    img.src = e.target.result;
                };
                reader.readAsDataURL(file);
            });
        }

        async function cleanAllExistingClientLogos(silent = false) {
            const list = appState.clients || [];
            let changed = 0;
            for (let i = 0; i < list.length; i++) {
                const c = list[i];
                if (c.img && !c.img.startsWith('data:image/svg')) {
                    const cleaned = await cleanLogoDataUrl(c.img, 480);
                    if (cleaned && cleaned !== c.img) {
                        c.img = cleaned;
                        changed++;
                    }
                }
            }
            if (changed > 0) {
                appState.cleanedClientLogosV10 = true;
                saveState();
                renderAdminLists();
            } else if (silent) {
                appState.cleanedClientLogosV10 = true;
                try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
            }
            if (!silent) {
                showToast(changed > 0 ? `ปรับพื้นหลังโลโก้ลูกค้าให้โปร่งใสเรียบเนียนแล้วจำนวน ${changed} รูปครับ` : 'โลโก้ลูกค้าทุกรูปมีพื้นหลังโปร่งใสเรียบเนียนอยู่แล้วครับ', 'warning', 4200);
            }
        }

        async function adminAddClient(e) {
            e.preventDefault();
            const editIdRaw = (document.getElementById('edit-client-id').value || '').trim();
            const fileInput = document.getElementById('new-client-file');
            const nameVal = document.getElementById('new-client-name').value.trim();
            const typeVal = document.getElementById('new-client-type').value.trim() || 'ลูกค้าองค์กร';
            const cleanBg = document.getElementById('new-client-clean-bg') ? document.getElementById('new-client-clean-bg').checked : true;

            if (editIdRaw) {
                const editId = Number(editIdRaw);
                const idx = appState.clients.findIndex(c => c.id === editId);
                if (idx !== -1) {
                    let imgData = appState.clients[idx].img;
                    if (fileInput.files[0]) {
                        imgData = await processLogoFile(fileInput.files[0], 900, cleanBg);
                    } else if (cleanBg && imgData && !imgData.startsWith('data:image/svg')) {
                        imgData = await cleanLogoDataUrl(imgData, 900);
                    }
                    appState.clients[idx] = { ...appState.clients[idx], name: nameVal, type: typeVal, img: imgData };
                }
                cancelEditClient();
                saveState();
                renderAdminLists();
                showToast('บันทึกการแก้ไขข้อมูลลูกค้าเรียบร้อยแล้วครับ', 'success', 4200);
                return;
            }

            if (!fileInput.files[0]) {
                showToast('กรุณาเลือกไฟล์ภาพโลโก้ลูกค้าก่อนกดเพิ่มครับ', 'warning', 4200);
                return;
            }
            const imgData = await processLogoFile(fileInput.files[0], 900, cleanBg);
            appState.clients.unshift({
                id: Date.now(),
                name: nameVal,
                type: typeVal,
                img: imgData
            });
            saveState();
            renderAdminLists();
            e.target.reset();
            if (document.getElementById('new-client-clean-bg')) document.getElementById('new-client-clean-bg').checked = true;
            showToast('เพิ่มโลโก้ลูกค้าเข้าแถบเลื่อนเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function editClient(id) {
            const c = (appState.clients || []).find(x => x.id === id);
            if (!c) return;
            document.getElementById('edit-client-id').value = c.id;
            document.getElementById('new-client-name').value = c.name || '';
            document.getElementById('new-client-type').value = c.type || '';
            document.getElementById('new-client-file').value = '';
            document.getElementById('edit-client-preview-img').src = c.img || '';
            document.getElementById('edit-client-preview-wrap').classList.remove('hidden');
            document.getElementById('client-submit-btn').textContent = 'บันทึกการแก้ไขข้อมูลลูกค้า';
            document.getElementById('client-cancel-edit-btn').classList.remove('hidden');
            openCmsEditorModalFor('client', c.name || 'แก้ไขข้อมูลลูกค้า');
        }

        function cancelEditClient() {
            const form = document.getElementById('admin-clients-form');
            if (form) form.reset();
            const eid = document.getElementById('edit-client-id');
            if (eid) eid.value = '';
            const prevWrap = document.getElementById('edit-client-preview-wrap');
            if (prevWrap) prevWrap.classList.add('hidden');
            const btn = document.getElementById('client-submit-btn');
            if (btn) btn.textContent = '+ เพิ่มโลโก้ลูกค้าเข้าแถบเลื่อน';
            const cancelBtn = document.getElementById('client-cancel-edit-btn');
            if (cancelBtn) cancelBtn.classList.add('hidden');
            const cb = document.getElementById('new-client-clean-bg');
            if (cb) cb.checked = true;
            if (activeCmsModalFormKey === 'client') returnAllCmsFormsToSlots();
        }

        async function deleteClient(id) {
            if (!(await showConfirmModal('ต้องการลบโลโก้ลูกค้ารายการนี้ออกจากเว็บไซต์หรือไม่?'))) return;
            appState.clients = appState.clients.filter(c => c.id !== id);
            saveState();
            renderAdminLists();
        }

        function moveClient(idx, dir) {
            const target = idx + dir;
            if (target < 0 || target >= appState.clients.length) return;
            const temp = appState.clients[idx];
            appState.clients[idx] = appState.clients[target];
            appState.clients[target] = temp;
            saveState();
            renderAdminLists();
        }

        function saveMarqueeSpeed() {
            appState.marqueeSpeed = document.getElementById('cfg-marquee-speed').value || '28s';
            saveState();
        }

        async function resetDefaultClients() {
            if (!(await showConfirmModal('ต้องการคืนค่ารายชื่อโลโก้ลูกค้าตัวอย่างทั้งหมดหรือไม่?'))) return;
            appState.clients = JSON.parse(JSON.stringify(defaultState.clients));
            saveState();
            renderAdminLists();
        }

        let inboxFilterMode = 'all';

        function updateNotificationUI() {
            const totalCount = (appState.inquiries || []).length;
            const unreadCount = (appState.inquiries || []).filter(i => i.unread).length;
            const readCount = totalCount - unreadCount;

            // Public top utility bar button: ONLY visible when Admin is logged in!
            const alertBtn = document.getElementById('inquiry-alert-btn');
            const badge = document.getElementById('inquiry-alert-badge');
            if (alertBtn) {
                if (isAdminLoggedIn) {
                    alertBtn.classList.remove('hidden');
                } else {
                    alertBtn.classList.add('hidden');
                }
            }
            if (badge) {
                if (isAdminLoggedIn && unreadCount > 0) {
                    badge.textContent = unreadCount;
                    badge.classList.remove('hidden');
                } else {
                    badge.classList.add('hidden');
                }
            }

            // Admin Panel internal badges
            const inboxCountEl = document.getElementById('admin-inbox-count');
            if (inboxCountEl) inboxCountEl.textContent = totalCount;

            const tabUnreadBadge = document.getElementById('admin-tab-unread-badge');
            if (tabUnreadBadge) {
                if (unreadCount > 0) {
                    tabUnreadBadge.textContent = `ใหม่ ${unreadCount}`;
                    tabUnreadBadge.classList.remove('hidden');
                } else {
                    tabUnreadBadge.classList.add('hidden');
                }
            }

            const hdrInboxPill = document.getElementById('admin-header-inbox-pill');
            const hdrInboxText = document.getElementById('admin-header-inbox-text');
            if (hdrInboxPill && hdrInboxText) {
                if (unreadCount > 0) {
                    hdrInboxText.textContent = `ข้อความใหม่ (${unreadCount})`;
                    hdrInboxPill.className = 'inline-flex items-center gap-1.5 text-xs bg-amber-300 hover:bg-amber-200 text-amber-950 px-3 py-1.5 rounded-lg font-extrabold shadow-sm transition-colors';
                } else {
                    hdrInboxText.textContent = `กล่องข้อความ (${totalCount})`;
                    hdrInboxPill.className = 'inline-flex items-center gap-1.5 text-xs bg-white/15 hover:bg-white/25 text-emerald-50 px-3 py-1.5 rounded-lg font-semibold transition-colors';
                }
            }

            const fAll = document.getElementById('inbox-filter-all');
            const fUnread = document.getElementById('inbox-filter-unread');
            const fRead = document.getElementById('inbox-filter-read');
            if (fAll) fAll.textContent = `ทั้งหมด (${totalCount})`;
            if (fUnread) fUnread.textContent = `ยังไม่อ่าน (${unreadCount})`;
            if (fRead) fRead.textContent = `อ่านแล้ว (${readCount})`;

            const clientsCountEl = document.getElementById('admin-clients-count');
            if (clientsCountEl) clientsCountEl.textContent = (appState.clients || []).length;
        
            // V.2.09 Private Admin Floating Alert Banner (ONLY visible on remembered/logged-in admin device!)
            const floatEl = document.getElementById('admin-floating-alert');
            const floatTitle = document.getElementById('admin-float-title');
            const floatPreview = document.getElementById('admin-float-preview');
            const floatSyncTime = document.getElementById('admin-float-sync-time');
            const panelOpen = !document.getElementById('admin-panel-modal').classList.contains('hidden');
            if (floatEl) {
                if (isAdminLoggedIn && unreadCount > 0 && !adminToastDismissed && !panelOpen) {
                    const latest = (appState.inquiries || []).find(i => i.unread) || appState.inquiries[0];
                    if (floatTitle) floatTitle.textContent = `มีลูกค้าติดต่อใหม่ ${unreadCount} ราย`;
                    if (floatPreview && latest) {
                        const shortDetail = String(latest.detail || '').length > 90
                            ? String(latest.detail).slice(0, 90) + '...'
                            : String(latest.detail || '-');
                        floatPreview.innerHTML = `
                            <div class="font-bold text-yuyen-bright flex items-center justify-between gap-2">
                                <span class="truncate">${escapeHtml(latest.name || 'ลูกค้าใหม่')}</span>
                                <span class="text-[10px] text-emerald-200/80 shrink-0">${escapeHtml(latest.time || '')}</span>
                            </div>
                            <div class="text-[11px] text-emerald-100">โทร: <a href="tel:${escapeHtml(latest.phone || '')}" class="underline font-bold">${escapeHtml(latest.phone || '-')}</a> • ${escapeHtml(latest.topic || '')}</div>
                            <div class="text-[11px] text-emerald-100/85 line-clamp-2">${escapeHtml(shortDetail)}</div>
                        `;
                    }
                    if (floatSyncTime && lastCloudSyncTime) {
                        floatSyncTime.textContent = `อัปเดต ${lastCloudSyncTime}`;
                    }
                    floatEl.classList.remove('hidden');
                } else {
                    floatEl.classList.add('hidden');
                }
            }

            const rememberPill = document.getElementById('admin-device-remember-pill');
            const toggleRemBtn = document.getElementById('btn-toggle-remember-device');
            const remembered = isDeviceRememberedAsAdmin();
            if (rememberPill) rememberPill.classList.toggle('hidden', !remembered);
            if (toggleRemBtn) {
                toggleRemBtn.textContent = remembered ? 'ยกเลิกการจำเครื่องนี้' : 'จำเครื่องนี้เป็นแอดมิน';
            }
}

        function setInboxFilter(mode) {
            inboxFilterMode = mode || 'all';
            ['all', 'unread', 'read'].forEach(m => {
                const btn = document.getElementById('inbox-filter-' + m);
                if (!btn) return;
                btn.className = m === inboxFilterMode
                    ? 'px-3 py-1 rounded-lg bg-yuyen-dark text-white'
                    : 'px-3 py-1 rounded-lg text-yuyen-dark hover:bg-emerald-100';
            });
            renderAdminLists();
        }

        function toggleInquiryRead(id) {
            const item = (appState.inquiries || []).find(i => String(i.id) === String(id));
            if (!item) return;
            item.unread = !item.unread;
            saveState();
            renderAdminLists();
            sendCloudInboxAction('set_status', { id: String(id), status: item.unread ? 'unread' : 'read' });
        }

        function minimizeAdminPanel() {
            document.getElementById('admin-panel-modal').classList.add('hidden');
            updateNotificationUI();
        }

        function openNotificationAlerts() {
            pendingAdminTab = 'inbox';
            if (isAdminLoggedIn) {
                openAdminPanel();
                switchAdminTab('inbox');
            } else {
                openAdminGate();
            }
        }

        function toggleInboxNotifSettings() {
            const panel = document.getElementById('inbox-notif-settings-panel');
            if (panel) panel.classList.toggle('hidden');
        }

        let adminToastDismissed = false;
        let lastCloudSyncTime = '';
        let cloudSyncTimer = null;
        let isCloudSyncing = false;

        function getAdminSecretKey() {
            try {
                const k = (localStorage.getItem(ADMIN_SECRET_STORAGE_KEY) || '').trim();
                if (k) return k;
            } catch (e) {}
            return '';
        }

        function setAdminSecretKey(val) {
            const cleaned = String(val || '').trim();
            try {
                if (cleaned) localStorage.setItem(ADMIN_SECRET_STORAGE_KEY, cleaned);
                else localStorage.removeItem(ADMIN_SECRET_STORAGE_KEY);
            } catch (e) {}
            return cleaned;
        }

        function isDeviceRememberedAsAdmin() {
            try {
                const raw = localStorage.getItem(ADMIN_DEVICE_KEY);
                if (!raw) return false;
                const parsed = JSON.parse(raw);
                return !!(parsed && parsed.remembered);
            } catch (e) {
                return false;
            }
        }

        function setDeviceRememberedAsAdmin(flag) {
            try {
                if (flag) {
                    localStorage.setItem(ADMIN_DEVICE_KEY, JSON.stringify({ remembered: true, savedAt: Date.now() }));
                } else {
                    localStorage.removeItem(ADMIN_DEVICE_KEY);
                }
            } catch (e) {}
            updateNotificationUI();
        }

        function toggleRememberThisDevice() {
            const next = !isDeviceRememberedAsAdmin();
            setDeviceRememberedAsAdmin(next);
            showToast(next
                ? 'บันทึกเครื่องนี้เป็น "เครื่องแอดมิน" แล้ว — เปิดเว็บครั้งต่อไปจะเห็นแจ้งเตือนลูกค้าทันทีครับ'
                : 'ยกเลิกการจำเครื่องนี้แล้ว — ครั้งต่อไปจะต้องกด "เข้าระบบ" ก่อนจึงจะเห็นแจ้งเตือนครับ', 'success', 4200);
        }

        function dismissAdminFloatingAlert() {
            adminToastDismissed = true;
            const el = document.getElementById('admin-floating-alert');
            if (el) el.classList.add('hidden');
        }

        function startAdminCloudAutoSync() {
            if (cloudSyncTimer) clearInterval(cloudSyncTimer);
            cloudSyncTimer = setInterval(() => {
                if (isAdminLoggedIn && !document.hidden) {
                    syncInquiriesFromCloud(true);
                }
            }, 60000);
        }

        function stopAdminCloudAutoSync() {
            if (cloudSyncTimer) {
                clearInterval(cloudSyncTimer);
                cloudSyncTimer = null;
            }
        }

        function activateAdminSession(rememberDevice = false, openPanelNow = false) {
            isAdminLoggedIn = true;
            adminToastDismissed = false;
            if (rememberDevice) setDeviceRememberedAsAdmin(true);
            const hdrBtn = document.getElementById('hdr-admin-login-btn');
            if (hdrBtn) hdrBtn.classList.remove('hidden');
            const lbl = document.getElementById('hdr-login-btn-label');
            if (lbl) lbl.textContent = 'จัดการระบบ';
            updateNotificationUI();
            startAdminCloudAutoSync();
            if (openPanelNow) {
                openAdminPanel();
                switchAdminTab(pendingAdminTab || 'inbox');
            }
            syncInquiriesFromCloud(true);
        }

        async function checkSecretAdminUrlOrRememberedDevice() {
            // 1. Check Secret Admin URLs:
            //    A) ?admin_key=... (& optional gas=...) -> One-click verified admin access
            //    B) ?admin / ?yuyen_admin / #admin / #yuyen-admin -> Open Admin Login Gate
            try {
                const params = new URLSearchParams(window.location.search || '');
                const urlKey = (params.get('admin_key') || '').trim();
                const urlGas = (params.get('gas') || '').trim();
                const rawHash = (window.location.hash || '').trim().toLowerCase();
                const hasSecretGateParam = params.has('admin') || params.has('yuyen_admin') || rawHash === '#admin' || rawHash === '#yuyen-admin';

                if (urlKey) {
                    // Immediately strip sensitive params from browser address bar
                    try {
                        params.delete('admin_key');
                        params.delete('gas');
                        params.delete('admin');
                        params.delete('yuyen_admin');
                        const qs = params.toString();
                        const cleanHash = (rawHash === '#admin' || rawHash === '#yuyen-admin') ? '' : (window.location.hash || '');
                        const cleanUrl = window.location.pathname + (qs ? '?' + qs : '') + cleanHash;
                        window.history.replaceState({}, document.title, cleanUrl);
                    } catch (e) {}

                    if (urlGas) {
                        appState.notificationConfig = Object.assign({}, defaultState.notificationConfig, appState.notificationConfig || {}, { gasWebhookUrl: urlGas });
                        appState.driveBackupConfig = Object.assign({}, defaultState.driveBackupConfig, appState.driveBackupConfig || {}, { gasUrl: urlGas });
                        saveState(true);
                    }
                    const dCfg = (typeof getDriveBackupConfig === 'function') ? getDriveBackupConfig() : {};
                    const gasUrl = ((dCfg && dCfg.effectiveUrl) || (appState.notificationConfig || {}).gasWebhookUrl || '').trim();
                    if (gasUrl) {
                        try {
                            const res = await fetch(`${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=list&key=${encodeURIComponent(urlKey)}&_t=${Date.now()}`, { method: 'GET', redirect: 'follow' });
                            const data = await res.json();
                            if (data && data.status === 'ok') {
                                setAdminSecretKey(urlKey);
                                setDeviceRememberedAsAdmin(true);
                                applyCloudInquiries(data.inquiries || []);
                                activateAdminSession(true, true);
                                showToast('ยืนยันลิงก์ลับแอดมินสำเร็จ — เข้าสู่ระบบจัดการเว็บไซต์เรียบร้อยแล้วครับ', 'success', 4500);
                                return;
                            } else {
                                showToast('ลิงก์ลับแอดมินไม่ถูกต้อง (รหัสลับไม่ตรงกับ Google Apps Script) กรุณาตรวจสอบอีกครั้ง', 'warning', 4500);
                                return;
                            }
                        } catch (err) {
                            console.warn('Secret link cloud verify failed:', err);
                        }
                    }
                    if (urlKey === getAdminSecretKey() && getAdminSecretKey()) {
                        setAdminSecretKey(urlKey);
                        activateAdminSession(true, true);
                        return;
                    }
                }

                if (hasSecretGateParam) {
                    // Immediately strip ?admin / #admin from address bar so URL stays clean
                    try {
                        params.delete('admin');
                        params.delete('yuyen_admin');
                        const qs = params.toString();
                        const cleanHash = (rawHash === '#admin' || rawHash === '#yuyen-admin') ? '' : (window.location.hash || '');
                        const cleanUrl = window.location.pathname + (qs ? '?' + qs : '') + cleanHash;
                        window.history.replaceState({}, document.title, cleanUrl);
                    } catch (e) {}

                    if (isDeviceRememberedAsAdmin()) {
                        activateAdminSession(false, true);
                    } else {
                        openAdminGate();
                    }
                    return;
                }
            } catch (e) {}

            // 2. Otherwise check if this device was remembered as Admin (quietly reveals "จัดการระบบ" button)
            if (isDeviceRememberedAsAdmin()) {
                activateAdminSession(false, false);
            }
        }

        function applyCloudInquiries(cloudList) {
            const normalized = (cloudList || []).map(item => ({
                id: String(item.id || Date.now()),
                name: String(item.name || '-'),
                phone: String(item.phone || '-'),
                line: String(item.line || '-'),
                topic: String(item.topic || 'สอบถามงานระบบ'),
                detail: String(item.detail || '-'),
                time: String(item.time || '-'),
                unread: item.unread !== false && String(item.status || '').toLowerCase() !== 'read'
            }));
            const prevUnread = (appState.inquiries || []).filter(i => i.unread).length;
            appState.inquiries = normalized;
            const newUnread = normalized.filter(i => i.unread).length;
            if (newUnread > prevUnread) adminToastDismissed = false;
            lastCloudSyncTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
            saveState();
            updateNotificationUI();
            const panelOpen = !document.getElementById('admin-panel-modal').classList.contains('hidden');
            if (panelOpen) renderAdminLists();
            const statusEl = document.getElementById('cloud-sync-status');
            if (statusEl) {
                statusEl.innerHTML = `ซิงก์จาก <strong>Google Sheets</strong> ล่าสุดเวลา <strong>${lastCloudSyncTime} น.</strong> — พบทั้งหมด <strong>${normalized.length}</strong> รายการ (ยังไม่อ่าน <strong>${newUnread}</strong> รายการ)`;
            }
        }

        async function syncInquiriesFromCloud(silent = true) {
            if (!isAdminLoggedIn) return false;
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            const gasUrl = (cfg.gasWebhookUrl || '').trim();
            const secretKey = getAdminSecretKey();
            if (!secretKey && !silent) {
                showToast('กรุณากำหนด "รหัสลับแอดมิน (ADMIN_SECRET_KEY)" ในตั้งค่าก่อนซิงค์ข้อมูลครับ', 'warning', 5000);
                return false;
            }
            if (!gasUrl) {
                if (!silent) {
                    showToast('ยังไม่ได้เชื่อมต่อ Google Apps Script Web App URL ครับ\n\nกรุณากดปุ่ม "ดู & คัดลอกโค้ด Google Apps Script" เพื่อติดตั้งแล้วนำ URL มาวางในช่องที่ 2 ก่อนครับ', 'warning', 6500);
                }
                return false;
            }
            if (isCloudSyncing) return false;
            isCloudSyncing = true;
            const btn = document.getElementById('btn-sync-cloud-inbox');
            if (btn) btn.textContent = 'กำลังดึงข้อมูล...';
            try {
                const url = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=list&key=${encodeURIComponent(secretKey)}&_t=${Date.now()}`;
                const res = await fetch(url, { method: 'GET', redirect: 'follow' });
                const data = await res.json();
                if (data && data.status === 'ok') {
                    applyCloudInquiries(data.inquiries || []);
                    if (!silent) {
                        const u = (data.inquiries || []).filter(i => i.unread !== false && String(i.status || '').toLowerCase() !== 'read').length;
                        showToast(`ดึงข้อความล่าสุดจาก Google Sheets เรียบร้อยแล้วครับ\nทั้งหมด ${(data.inquiries || []).length} รายการ (ยังไม่อ่าน ${u} รายการ)`, 'success', 6500);
                    }
                    return true;
                } else if (data && data.status === 'unauthorized') {
                    if (!silent) showToast('รหัสลับแอดมิน (Admin Secret Key) ไม่ตรงกับใน Google Apps Script กรุณาตรวจสอบให้ตรงกันทั้ง 2 ฝั่งครับ', 'warning', 4200);
                    return false;
                } else {
                    if (!silent) showToast('ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้ กรุณาตรวจสอบว่า Deploy โค้ด Google Apps Script เวอร์ชัน V.2.09 (แบบ 2 ทาง) แล้วหรือยังครับ', 'warning', 4200);
                    return false;
                }
            } catch (err) {
                console.warn('Cloud sync error:', err);
                if (!silent) showToast('เชื่อมต่อ Google Apps Script ไม่สำเร็จ กรุณาตรวจสอบ URL และสิทธิ์การเข้าถึง Web App (ต้องตั้งเป็น Anyone / ทุกคน) ครับ', 'warning', 4200);
                return false;
            } finally {
                isCloudSyncing = false;
                if (btn) btn.textContent = 'ดึงข้อความจาก Google Sheets';
            }
        }

        async function sendCloudInboxAction(action, extraParams = {}) {
            if (!isAdminLoggedIn) return;
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            const gasUrl = (cfg.gasWebhookUrl || '').trim();
            if (!gasUrl) return;
            const secretKey = getAdminSecretKey();
            const qs = new URLSearchParams(Object.assign({ action, key: secretKey, _t: String(Date.now()) }, extraParams)).toString();
            try {
                await fetch(`${gasUrl}${gasUrl.includes('?') ? '&' : '?'}${qs}`, { method: 'GET', redirect: 'follow' });
            } catch (err) {
                console.warn('Cloud action error:', action, err);
            }
        }

        async function copySecretLoginGateUrl() {
            const base = (window.location.origin && window.location.origin !== 'null')
                ? (window.location.origin + window.location.pathname)
                : 'https://yuyen-pensuk.com/';
            const gateLink = `${base}?admin`;
            const ok = await copyTextWithFallback(gateLink);
            if (ok) {
                showToast('คัดลอกลิงก์หน้าล็อกอินลับ (?admin) เรียบร้อยแล้วครับ! เก็บไว้เป็นบุ๊กมาร์กส่วนตัวได้เลย', 'success', 5000);
            } else {
                await showPromptModal('คัดลอกลิงก์หน้าล็อกอินลับเฉพาะแอดมิน:', gateLink, { title: 'ลิงก์หน้าล็อกอินลับ (?admin)' });
            }
        }

        async function copySecretAdminLink() {
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            const dCfg = (typeof getDriveBackupConfig === 'function') ? getDriveBackupConfig() : {};
            const gasUrl = ((document.getElementById('cfg-notif-gas-url') && document.getElementById('cfg-notif-gas-url').value) || (dCfg && dCfg.effectiveUrl) || cfg.gasWebhookUrl || '').trim();
            const secretKey = ((document.getElementById('cfg-notif-secret-key') && document.getElementById('cfg-notif-secret-key').value) || (document.getElementById('cfg-drive-secret-key') && document.getElementById('cfg-drive-secret-key').value) || getAdminSecretKey()).trim();
            if (!secretKey) return showToast('กรุณากำหนด "รหัสลับแอดมิน (Secret Key)" ในหน้าต่าง Google Drive หรือตั้งค่าแจ้งเตือนก่อนครับ', 'warning', 5000);
            setAdminSecretKey(secretKey);
            const base = (window.location.origin && window.location.origin !== 'null')
                ? (window.location.origin + window.location.pathname)
                : 'https://yuyen-pensuk.com/';
            const params = new URLSearchParams();
            params.set('admin_key', secretKey);
            if (gasUrl) params.set('gas', gasUrl);
            const secretLink = `${base}?${params.toString()}`;
            const ok = await copyTextWithFallback(secretLink);
            if (ok) {
                showToast('คัดลอก "ลิงก์ลับเข้าอัตโนมัติ" เรียบร้อยแล้วครับ! (เก็บเป็นส่วนตัว ห้ามส่งให้ลูกค้า)', 'success', 5000);
            } else {
                await showPromptModal('คัดลอกลิงก์ลับสำหรับเปิดบนเครื่องส่วนตัวของคุณ (ห้ามส่งให้ลูกค้า):', secretLink, { title: 'ลิงก์ลับแอดมิน' });
            }
        }

        function populateNotificationConfigForm() {
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            setVal('cfg-notif-email', cfg.notifyEmail || 'yuyenpensuk.th@gmail.com');
            setVal('cfg-notif-gas-url', cfg.gasWebhookUrl || '');
            setVal('cfg-notif-secret-key', getAdminSecretKey());
            setVal('cfg-notif-web3-key', cfg.web3formsKey || '');
            const lineChk = document.getElementById('cfg-notif-line-btn');
            if (lineChk) lineChk.checked = cfg.lineForwardOption !== false;

            const pill = document.getElementById('notif-status-pill');
            if (pill) {
                const hasGas = !!(cfg.gasWebhookUrl || '').trim();
                const hasWeb3 = !!(cfg.web3formsKey || '').trim();
                if (hasGas) {
                    pill.textContent = 'เชื่อมต่อ Google Sheets 2 ทาง + อีเมล/LINE แล้ว';
                    pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-yuyen-emerald border border-emerald-300';
                } else if (hasWeb3) {
                    pill.textContent = 'เชื่อมต่อแจ้งเตือนอีเมล (Web3Forms) แล้ว';
                    pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-yuyen-emerald border border-emerald-300';
                } else {
                    pill.textContent = 'ยังไม่ได้เชื่อม Google Sheets 2 ทาง';
                    pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300';
                }
            }
            updateNotificationUI();
        }

        function saveNotificationConfig() {
            const notifyEmail = (document.getElementById('cfg-notif-email').value || '').trim() || 'yuyenpensuk.th@gmail.com';
            const gasWebhookUrl = (document.getElementById('cfg-notif-gas-url').value || '').trim();
            const secretKey = (document.getElementById('cfg-notif-secret-key').value || '').trim() || DEFAULT_ADMIN_SECRET_KEY;
            const web3formsKey = (document.getElementById('cfg-notif-web3-key').value || '').trim();
            const lineForwardOption = !!document.getElementById('cfg-notif-line-btn').checked;

            setAdminSecretKey(secretKey);
            appState.notificationConfig = {
                notifyEmail,
                gasWebhookUrl,
                web3formsKey,
                lineForwardOption
            };
            saveState();
            populateNotificationConfigForm();
            if (gasWebhookUrl) {
                syncInquiriesFromCloud(true);
            }
            showToast('บันทึกการตั้งค่าแจ้งเตือน 2 ทางและรหัสลับแอดมินเรียบร้อยแล้วครับ', 'success', 4200);
        }

        async function testNotificationDispatch() {
            saveNotificationConfig();
            const cfg = appState.notificationConfig;
            if (!cfg.gasWebhookUrl && !cfg.web3formsKey) {
                return showToast('กรุณากรอก Google Apps Script Web App URL หรือ Web3Forms Access Key ก่อนกดทดสอบครับ', 'warning', 4800);
            }
            const sampleInq = {
                id: String(Date.now()),
                name: 'ทดสอบระบบแจ้งเตือน (Admin Test)',
                phone: appState.phone || '097-428-9224',
                line: '@yuyen_test',
                topic: 'ทดสอบการรับ-ส่งแจ้งเตือน 2 ทาง V.5.01',
                detail: 'ข้อความทดสอบจากระบบหลังบ้าน บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด V.5.01',
                time: new Date().toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }),
                unread: false
            };
            const res = await dispatchOnlineNotification(sampleInq, true);
            if (cfg.gasWebhookUrl) {
                setTimeout(() => syncInquiriesFromCloud(false), 1800);
            } else if (res.length > 0) {
                showToast(`ส่งข้อมูลทดสอบไปยัง ${res.join(' และ ')} เรียบร้อยแล้ว กรุณาตรวจสอบกล่องอีเมล (${cfg.notifyEmail}) ครับ`, 'warning', 4200);
            } else {
                showToast('ส่งคำขอทดสอบไม่สำเร็จ กรุณาตรวจสอบความถูกต้องของ URL หรือ Access Key อีกครั้งครับ', 'warning', 4200);
            }
        }

        function getGeneratedGasScriptCode() {
            const cfg = appState.notificationConfig || defaultState.notificationConfig;
            const dCfg = getDriveBackupConfig();
            const targetEmail = (cfg.notifyEmail || 'yuyenpensuk.th@gmail.com').trim();
            const secretKey = ((document.getElementById('cfg-drive-secret-key') && document.getElementById('cfg-drive-secret-key').value)
                || (document.getElementById('cfg-notif-secret-key') && document.getElementById('cfg-notif-secret-key').value)
                || getAdminSecretKey()).trim() || 'CHANGE_TO_YOUR_STRONG_SECRET_KEY';
            const backupFolderName = (dCfg.folderName || 'Yuyen_Website_Backups').trim();
            return `// =====================================================================
// Google Apps Script ส่วนตัวครบวงจร (Web Portal V.5.01)
// 1) กล่องข้อความกลาง 2 ทาง: ส่งแจ้งเตือน Email + Google Sheets + LINE OA
// 2) สำรอง & กู้คืนข้อมูลตรงเข้า Google Drive ส่วนตัว (ไม่ผ่านเซิร์ฟเวอร์ภายนอก)
//    รองรับไฟล์ขนาดใหญ่ (ภาพ HD) ด้วยระบบแบ่งชิ้นอัตโนมัติ (Chunked Upload/Restore)
// บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด
// =====================================================================

const SCRIPT_VERSION = "V.5.01";
const NOTIFY_EMAIL = "${targetEmail}";
const ADMIN_SECRET_KEY = "${secretKey}"; // รหัสลับเฉพาะแอดมิน (ต้องตรงกับหน้าเว็บ)
const SHEET_FILE_NAME = "Yuyen_Website_Inquiries";
const DRIVE_BACKUP_ROOT_FOLDER = "${backupFolderName}";
const LINE_CHANNEL_TOKEN = ""; // (ไม่บังคับ) ใส่ Channel Access Token ของ LINE OA
const LINE_TARGET_ID = "";     // (ไม่บังคับ) ใส่ User ID หรือ Group ID ปลายทางใน LINE
const DEFAULT_ADMIN_USER = "admin";
const DEFAULT_ADMIN_PASS = "Ball@2345"; // รหัสผ่านแอดมินเริ่มต้น (เปลี่ยนจากหน้าเว็บแล้วซิงก์ทุกเบราว์เซอร์ทันที)

function getStoredAdminAuth() {
  const props = PropertiesService.getScriptProperties();
  return {
    user: props.getProperty("ADMIN_USER") || DEFAULT_ADMIN_USER,
    pass: props.getProperty("ADMIN_PASS") || DEFAULT_ADMIN_PASS
  };
}

// คัดกรองข้อมูลส่วนบุคคลและรหัสลับออกทั้งหมดก่อนส่งให้หน้าเว็บสาธารณะ (V.5.01)
function sanitizePublicBackupJson(rawText) {
  try {
    const obj = JSON.parse(String(rawText || "{}"));
    if (!obj || typeof obj !== "object" || !Array.isArray(obj.products)) return null;
    delete obj.inquiries;
    delete obj.adminUser;
    delete obj.adminPass;
    delete obj.adminPassHash;
    delete obj.adminSalt;
    delete obj.driveBackupConfig;
    if (obj.notificationConfig && typeof obj.notificationConfig === "object") {
      obj.notificationConfig = {
        lineForwardOption: obj.notificationConfig.lineForwardOption !== false
      };
    } else {
      delete obj.notificationConfig;
    }
    obj._fromPublicCloudSync = true;
    return JSON.stringify(obj);
  } catch (err) {
    return null;
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isAuthorizedKey(key) {
  return !!key && String(key).trim() === String(ADMIN_SECRET_KEY).trim();
}

function getOrCreateFolderByName(parentFolder, name) {
  const safeName = String(name || DRIVE_BACKUP_ROOT_FOLDER).trim() || DRIVE_BACKUP_ROOT_FOLDER;
  const it = parentFolder ? parentFolder.getFoldersByName(safeName) : DriveApp.getFoldersByName(safeName);
  if (it.hasNext()) return it.next();
  return parentFolder ? parentFolder.createFolder(safeName) : DriveApp.createFolder(safeName);
}

function getBackupRootFolder(customName) {
  return getOrCreateFolderByName(null, customName || DRIVE_BACKUP_ROOT_FOLDER);
}

function isFileInsideBackupRoot(file, rootFolder) {
  const rootId = rootFolder.getId();
  const parents = file.getParents();
  while (parents.hasNext()) {
    const p = parents.next();
    if (p.getId() === rootId) return true;
    const grand = p.getParents();
    while (grand.hasNext()) {
      if (grand.next().getId() === rootId) return true;
    }
  }
  return false;
}

function collectDriveBackups(rootFolder) {
  const list = [];
  const collectFrom = function(folder, verLabel) {
    const files = folder.getFiles();
    while (files.hasNext()) {
      const f = files.next();
      const fname = f.getName();
      if (!/\\.json$/i.test(fname) || fname.indexOf("_tmp_chunk_") === 0) continue;
      const dt = f.getLastUpdated();
      list.push({
        fileId: f.getId(),
        fileName: fname,
        version: verLabel || "Root",
        sizeBytes: f.getSize(),
        updatedAtMs: dt.getTime(),
        updatedAt: Utilities.formatDate(dt, "Asia/Bangkok", "dd/MM/yyyy HH:mm:ss")
      });
    }
  };
  collectFrom(rootFolder, "Root");
  const subFolders = rootFolder.getFolders();
  while (subFolders.hasNext()) {
    const sf = subFolders.next();
    if (sf.getName().indexOf("_chunks_") === 0) continue;
    collectFrom(sf, sf.getName());
  }
  list.sort(function(a, b) { return b.updatedAtMs - a.updatedAtMs; });
  return list;
}

function getInquirySheet() {
  const files = DriveApp.getFilesByName(SHEET_FILE_NAME);
  const ss = files.hasNext()
    ? SpreadsheetApp.open(files.next())
    : SpreadsheetApp.create(SHEET_FILE_NAME);
  const sheet = ss.getSheets()[0];
  const headers = ["วันเวลาที่บันทึก", "ชื่อลูกค้า / บริษัท", "เบอร์โทรศัพท์", "LINE ID", "หัวข้อที่ติดต่อ", "รายละเอียด", "รหัสอ้างอิง", "สถานะ"];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else if (sheet.getLastColumn() < 8) {
    sheet.getRange(1, 7).setValue("รหัสอ้างอิง");
    sheet.getRange(1, 8).setValue("สถานะ");
  }
  return sheet;
}

// 1. POST: รองรับทั้งสำรองข้อมูลตรงเข้า Google Drive (ต้องใช้รหัสลับ) และรับฟอร์มติดต่อลูกค้า
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);
    const action = String(data.action || "").trim();

    // --- 1A. สำรองข้อมูลตรงขึ้น Google Drive (ไฟล์เดียว) ---
    if (action === "drive_backup_save") {
      if (!isAuthorizedKey(data.key)) {
        return jsonResponse({ status: "unauthorized", message: "รหัสลับแอดมิน (ADMIN_SECRET_KEY) ไม่ถูกต้อง" });
      }
      const rootFolder = getBackupRootFolder(data.folderName);
      const verFolderName = String(data.version || SCRIPT_VERSION).replace(/[^A-Za-z0-9._-]/g, "") || SCRIPT_VERSION;
      const targetFolder = getOrCreateFolderByName(rootFolder, verFolderName);
      const stamp = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd_HH-mm-ss");
      const fileName = String(data.fileName || ("yuyen_website_backup_" + verFolderName + "_" + stamp + ".json"));
      const jsonText = typeof data.backupJson === "string" ? data.backupJson : JSON.stringify(data.backupJson || {});
      const file = targetFolder.createFile(fileName, jsonText, MimeType.PLAIN_TEXT);
      const dt = file.getLastUpdated();
      return jsonResponse({
        status: "ok",
        scriptVersion: SCRIPT_VERSION,
        fileId: file.getId(),
        fileName: file.getName(),
        version: verFolderName,
        folderName: rootFolder.getName() + "/" + targetFolder.getName(),
        folderUrl: rootFolder.getUrl(),
        sizeBytes: file.getSize(),
        updatedAt: Utilities.formatDate(dt, "Asia/Bangkok", "dd/MM/yyyy HH:mm:ss")
      });
    }

    // --- 1B. สำรองข้อมูลขนาดใหญ่แบบแบ่งชิ้น (Chunked Upload สำหรับภาพ HD จำนวนมาก) ---
    if (action === "drive_backup_chunk") {
      if (!isAuthorizedKey(data.key)) {
        return jsonResponse({ status: "unauthorized", message: "รหัสลับแอดมินไม่ถูกต้อง" });
      }
      const rootFolder = getBackupRootFolder(data.folderName);
      const uploadId = String(data.uploadId || "").replace(/[^A-Za-z0-9_-]/g, "");
      const idx = Number(data.chunkIndex);
      if (!uploadId || isNaN(idx)) return jsonResponse({ status: "error", message: "Invalid chunk metadata" });
      const tmpFolder = getOrCreateFolderByName(rootFolder, "_chunks_" + uploadId);
      const chunkName = "_tmp_chunk_" + ("0000" + idx).slice(-4) + ".txt";
      tmpFolder.createFile(chunkName, String(data.chunkData || ""), MimeType.PLAIN_TEXT);
      return jsonResponse({ status: "ok", chunkIndex: idx });
    }

    if (action === "drive_backup_finalize") {
      if (!isAuthorizedKey(data.key)) {
        return jsonResponse({ status: "unauthorized", message: "รหัสลับแอดมินไม่ถูกต้อง" });
      }
      const rootFolder = getBackupRootFolder(data.folderName);
      const uploadId = String(data.uploadId || "").replace(/[^A-Za-z0-9_-]/g, "");
      const totalChunks = Number(data.totalChunks) || 0;
      const tmpIt = rootFolder.getFoldersByName("_chunks_" + uploadId);
      if (!tmpIt.hasNext()) return jsonResponse({ status: "error", message: "ไม่พบโฟลเดอร์ชิ้นส่วนชั่วคราว" });
      const tmpFolder = tmpIt.next();
      const parts = [];
      for (let i = 0; i < totalChunks; i++) {
        const chunkName = "_tmp_chunk_" + ("0000" + i).slice(-4) + ".txt";
        const fIt = tmpFolder.getFilesByName(chunkName);
        if (!fIt.hasNext()) return jsonResponse({ status: "error", message: "ชิ้นส่วนที่ " + (i + 1) + " หายไป" });
        parts.push(fIt.next().getBlob().getDataAsString("UTF-8"));
      }
      const fullJson = parts.join("");
      const verFolderName = String(data.version || SCRIPT_VERSION).replace(/[^A-Za-z0-9._-]/g, "") || SCRIPT_VERSION;
      const targetFolder = getOrCreateFolderByName(rootFolder, verFolderName);
      const stamp = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd_HH-mm-ss");
      const fileName = String(data.fileName || ("yuyen_website_backup_" + verFolderName + "_" + stamp + ".json"));
      const file = targetFolder.createFile(fileName, fullJson, MimeType.PLAIN_TEXT);
      tmpFolder.setTrashed(true);
      const dt = file.getLastUpdated();
      return jsonResponse({
        status: "ok",
        scriptVersion: SCRIPT_VERSION,
        fileId: file.getId(),
        fileName: file.getName(),
        version: verFolderName,
        folderName: rootFolder.getName() + "/" + targetFolder.getName(),
        folderUrl: rootFolder.getUrl(),
        sizeBytes: file.getSize(),
        updatedAt: Utilities.formatDate(dt, "Asia/Bangkok", "dd/MM/yyyy HH:mm:ss")
      });
    }

    // --- 1C. ลบไฟล์สำรองเก่า (ย้ายลงถังขยะ Google Drive) ---
    if (action === "drive_backup_delete") {
      if (!isAuthorizedKey(data.key)) {
        return jsonResponse({ status: "unauthorized", message: "รหัสลับแอดมินไม่ถูกต้อง" });
      }
      const rootFolder = getBackupRootFolder(data.folderName);
      const file = DriveApp.getFileById(String(data.fileId || ""));
      if (!isFileInsideBackupRoot(file, rootFolder)) {
        return jsonResponse({ status: "forbidden", message: "ไม่อนุญาตให้ลบไฟล์นอกโฟลเดอร์สำรอง" });
      }
      file.setTrashed(true);
      return jsonResponse({ status: "ok", deleted: data.fileId });
    }

    // --- 1C-2. ตรวจสอบการล็อกอินแอดมินจากทุกเบราว์เซอร์ (V.5.01) ---
    if (action === "admin_login") {
      const auth = getStoredAdminAuth();
      const ok = String(data.user || "").trim() === auth.user && String(data.pass || "") === auth.pass;
      return jsonResponse({ status: ok ? "ok" : "invalid", authChecked: true, scriptVersion: SCRIPT_VERSION });
    }

    // --- 1C-3. เปลี่ยนบัญชีผู้ใช้และรหัสผ่านแอดมินกลาง (มีผลทุกเบราว์เซอร์ทันที) ---
    if (action === "admin_change_pass") {
      if (!isAuthorizedKey(data.key)) {
        return jsonResponse({ status: "unauthorized", message: "รหัสลับแอดมินไม่ตรงกัน" });
      }
      const newUser = String(data.newUser || "").trim();
      const newPass = String(data.newPass || "").trim();
      if (!newUser || !newPass) {
        return jsonResponse({ status: "error", message: "กรุณากรอกบัญชีผู้ใช้และรหัสผ่านใหม่" });
      }
      const props = PropertiesService.getScriptProperties();
      props.setProperty("ADMIN_USER", newUser);
      props.setProperty("ADMIN_PASS", newPass);
      return jsonResponse({ status: "ok", authUpdated: true, scriptVersion: SCRIPT_VERSION });
    }

    // --- 1D. รับข้อความติดต่อใหม่จากลูกค้าหน้าเว็บไซต์ (ลูกค้าไม่ต้องใช้รหัสลับ) ---
    const inq = data.inquiry || {};
    const emailTo = data.notifyEmail || NOTIFY_EMAIL;
    const recId = String(inq.id || Date.now());
    const timeStr = inq.time || Utilities.formatDate(new Date(), "Asia/Bangkok", "dd/MM/yyyy HH:mm");
    const statusStr = data.isTest ? "read" : "unread";

    const subject = (data.isTest ? "[ทดสอบระบบ] " : "") +
      "ลูกค้าติดต่อใหม่: " + (inq.topic || "สอบถามงานระบบ") + " — " + (inq.name || "ลูกค้าเว็บไซต์");

    const bodyText = data.formattedText || [
      "แจ้งเตือนลูกค้าติดต่อใหม่จากหน้าเว็บไซต์ บริษัท อยู่เย็นเป็นสุข วิศวกรรม จำกัด",
      "ชื่อลูกค้า/บริษัท: " + (inq.name || "-"),
      "เบอร์โทรติดต่อกลับ: " + (inq.phone || "-"),
      "LINE ID: " + (inq.line || "-"),
      "หัวข้อที่ติดต่อ: " + (inq.topic || "-"),
      "รายละเอียด: " + (inq.detail || "-"),
      "เวลาส่งข้อมูล: " + timeStr
    ].join("\\n");

    if (emailTo) {
      MailApp.sendEmail({ to: emailTo, subject: subject, body: bodyText });
    }

    const sheet = getInquirySheet();
    sheet.appendRow([timeStr, inq.name || "-", inq.phone || "-", inq.line || "-", inq.topic || "-", inq.detail || "-", recId, statusStr]);

    if (LINE_CHANNEL_TOKEN && LINE_TARGET_ID) {
      UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
        method: "post",
        contentType: "application/json",
        headers: { "Authorization": "Bearer " + LINE_CHANNEL_TOKEN },
        payload: JSON.stringify({
          to: LINE_TARGET_ID,
          messages: [{ type: "text", text: bodyText }]
        })
      });
    }

    return jsonResponse({ status: "ok", id: recId });
  } catch (err) {
    return jsonResponse({ status: "error", message: String(err) });
  }
}

// 2. GET: ตรวจรหัสลับแอดมินทุกคำสั่ง — รองรับทั้งกล่องข้อความ 2 ทาง และ ทดสอบ/ดูรายการ/กู้คืนจาก Google Drive
function doGet(e) {
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const action = String(p.action || "list").trim();

    // --- 2P. สาธารณะ (อ่านอย่างเดียว): ดึงข้อมูลสินค้าและหน้าเว็บชุดล่าสุดจาก Google Drive ให้ทุกเครื่องอัตโนมัติ (V.5.01) ---
    // ไม่เปิดเผยกล่องข้อความลูกค้า (inquiries) รหัสลับ หรือข้อมูลส่วนตัวใดๆ
    if (action === "public_catalog") {
      const rootFolder = getBackupRootFolder(DRIVE_BACKUP_ROOT_FOLDER);
      const backups = collectDriveBackups(rootFolder);
      if (backups.length === 0) {
        return jsonResponse({
          status: "empty",
          publicCatalog: true,
          scriptVersion: SCRIPT_VERSION,
          message: "ยังไม่มีไฟล์สำรองในโฟลเดอร์ " + rootFolder.getName()
        });
      }

      const latestMeta = backups[0];
      const targetFile = DriveApp.getFileById(latestMeta.fileId);
      const dt = targetFile.getLastUpdated();
      const updatedMs = dt.getTime();
      const updatedStr = Utilities.formatDate(dt, "Asia/Bangkok", "dd/MM/yyyy HH:mm:ss");
      const offset = p.offset !== undefined ? Number(p.offset) : -1;
      const length = p.length !== undefined ? Number(p.length) : 3000000;

      // หากเครื่องลูกค้ามีข้อมูลชุดล่าสุดนี้อยู่แล้ว ตอบกลับทันทีโดยไม่ต้องโหลดซ้ำ
      const knownFileId = String(p.knownFileId || "").trim();
      const knownUpdatedMs = Number(p.knownUpdatedMs || 0);
      if (offset < 0 && knownFileId && knownFileId === latestMeta.fileId && knownUpdatedMs === updatedMs) {
        return jsonResponse({
          status: "not_modified",
          publicCatalog: true,
          scriptVersion: SCRIPT_VERSION,
          fileId: latestMeta.fileId,
          fileName: targetFile.getName(),
          version: latestMeta.version || "",
          updatedAt: updatedStr,
          updatedMs: updatedMs
        });
      }

      const rawContent = targetFile.getBlob().getDataAsString("UTF-8");
      const safeContent = sanitizePublicBackupJson(rawContent);
      if (!safeContent) {
        return jsonResponse({ status: "error", message: "รูปแบบไฟล์สำรองไม่ถูกต้อง" });
      }
      const totalLen = safeContent.length;

      if (offset >= 0) {
        return jsonResponse({
          status: "ok",
          publicCatalog: true,
          chunked: true,
          scriptVersion: SCRIPT_VERSION,
          fileId: latestMeta.fileId,
          fileName: targetFile.getName(),
          updatedAt: updatedStr,
          updatedMs: updatedMs,
          totalLength: totalLen,
          offset: offset,
          chunk: safeContent.slice(offset, offset + length)
        });
      }

      if (totalLen > 8000000) {
        return jsonResponse({
          status: "chunked_required",
          publicCatalog: true,
          scriptVersion: SCRIPT_VERSION,
          fileId: latestMeta.fileId,
          fileName: targetFile.getName(),
          version: latestMeta.version || "",
          sizeBytes: totalLen,
          totalLength: totalLen,
          updatedAt: updatedStr,
          updatedMs: updatedMs
        });
      }

      return jsonResponse({
        status: "ok",
        publicCatalog: true,
        scriptVersion: SCRIPT_VERSION,
        fileId: latestMeta.fileId,
        fileName: targetFile.getName(),
        version: latestMeta.version || "",
        sizeBytes: totalLen,
        updatedAt: updatedStr,
        updatedMs: updatedMs,
        backupJson: safeContent
      });
    }

    const key = String(p.key || "").trim();
    if (!isAuthorizedKey(key)) {
      return jsonResponse({ status: "unauthorized", message: "Invalid admin secret key" });
    }

    // --- 2A. ทดสอบการเชื่อมต่อ Google Drive + ดึงรายการไฟล์สำรอง ---
    if (action === "drive_test" || action === "drive_list") {
      const rootFolder = getBackupRootFolder(p.folderName);
      const backups = collectDriveBackups(rootFolder);
      return jsonResponse({
        status: "ok",
        driveConnected: true,
        scriptVersion: SCRIPT_VERSION,
        folderName: rootFolder.getName(),
        folderUrl: rootFolder.getUrl(),
        totalBackups: backups.length,
        latestBackup: backups.length > 0 ? backups[0] : null,
        backups: backups.slice(0, 25)
      });
    }

    // --- 2B. กู้คืนข้อมูลล่าสุด (หรือไฟล์ที่เลือก) จาก Google Drive กลับมาที่เครื่อง ---
    if (action === "drive_restore") {
      const rootFolder = getBackupRootFolder(p.folderName);
      let targetFile = null;
      let targetMeta = null;
      const reqFileId = String(p.fileId || "").trim();
      if (reqFileId) {
        const f = DriveApp.getFileById(reqFileId);
        if (!isFileInsideBackupRoot(f, rootFolder)) {
          return jsonResponse({ status: "forbidden", message: "ไฟล์อยู่นอกโฟลเดอร์สำรอง" });
        }
        targetFile = f;
      } else {
        const backups = collectDriveBackups(rootFolder);
        if (backups.length === 0) {
          return jsonResponse({ status: "empty", message: "ยังไม่มีไฟล์สำรองในโฟลเดอร์ " + rootFolder.getName() });
        }
        targetMeta = backups[0];
        targetFile = DriveApp.getFileById(targetMeta.fileId);
      }

      const content = targetFile.getBlob().getDataAsString("UTF-8");
      const totalLen = content.length;
      const dt = targetFile.getLastUpdated();
      const updatedStr = Utilities.formatDate(dt, "Asia/Bangkok", "dd/MM/yyyy HH:mm:ss");
      const offset = p.offset !== undefined ? Number(p.offset) : -1;
      const length = p.length !== undefined ? Number(p.length) : 3500000;

      if (offset >= 0) {
        return jsonResponse({
          status: "ok",
          chunked: true,
          fileId: targetFile.getId(),
          fileName: targetFile.getName(),
          totalLength: totalLen,
          offset: offset,
          chunk: content.slice(offset, offset + length)
        });
      }

      // ถ้าไฟล์ใหญ่กว่า 8 MB ให้ส่งสัญญาณเพื่อให้ฝั่งเว็บดึงแบบแบ่งชิ้นอัตโนมัติ (กันตอบกลับเกินลิมิต)
      if (totalLen > 8000000) {
        return jsonResponse({
          status: "chunked_required",
          fileId: targetFile.getId(),
          fileName: targetFile.getName(),
          version: targetMeta ? targetMeta.version : "",
          sizeBytes: targetFile.getSize(),
          totalLength: totalLen,
          updatedAt: updatedStr
        });
      }

      return jsonResponse({
        status: "ok",
        fileId: targetFile.getId(),
        fileName: targetFile.getName(),
        version: targetMeta ? targetMeta.version : "",
        sizeBytes: targetFile.getSize(),
        updatedAt: updatedStr,
        backupJson: content
      });
    }

    // --- 2C. กล่องข้อความลูกค้า 2 ทาง (Google Sheets) ---
    const sheet = getInquirySheet();
    const lastRow = sheet.getLastRow();

    if (action === "list") {
      const inquiries = [];
      if (lastRow >= 2) {
        const rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
        for (let i = rows.length - 1; i >= 0; i--) {
          const r = rows[i];
          if (!r[1] && !r[2] && !r[5]) continue;
          const timeVal = r[0] instanceof Date
            ? Utilities.formatDate(r[0], "Asia/Bangkok", "dd/MM/yyyy HH:mm")
            : String(r[0] || "-");
          const recId = String(r[6] || ("row_" + (i + 2)));
          const st = String(r[7] || "unread").toLowerCase();
          inquiries.push({
            id: recId,
            time: timeVal,
            name: String(r[1] || "-"),
            phone: String(r[2] || "-"),
            line: String(r[3] || "-"),
            topic: String(r[4] || "-"),
            detail: String(r[5] || "-"),
            unread: st !== "read"
          });
        }
      }
      return jsonResponse({
        status: "ok",
        scriptVersion: SCRIPT_VERSION,
        total: inquiries.length,
        unreadCount: inquiries.filter(x => x.unread).length,
        inquiries: inquiries
      });
    }

    if (action === "set_status" && lastRow >= 2) {
      const targetId = String(p.id || "");
      const newStatus = String(p.status || "read") === "read" ? "read" : "unread";
      const rows = sheet.getRange(2, 7, lastRow - 1, 1).getValues();
      for (let i = 0; i < rows.length; i++) {
        const rowNum = i + 2;
        const cellId = String(rows[i][0] || ("row_" + rowNum));
        if (cellId === targetId) {
          sheet.getRange(rowNum, 8).setValue(newStatus);
          return jsonResponse({ status: "ok", id: targetId, updated: newStatus });
        }
      }
      return jsonResponse({ status: "not_found" });
    }

    if (action === "mark_all_read" && lastRow >= 2) {
      const vals = [];
      for (let i = 0; i < lastRow - 1; i++) vals.push(["read"]);
      sheet.getRange(2, 8, lastRow - 1, 1).setValues(vals);
      return jsonResponse({ status: "ok" });
    }

    if (action === "delete" && lastRow >= 2) {
      const targetId = String(p.id || "");
      const rows = sheet.getRange(2, 7, lastRow - 1, 1).getValues();
      for (let i = rows.length - 1; i >= 0; i--) {
        const rowNum = i + 2;
        const cellId = String(rows[i][0] || ("row_" + rowNum));
        if (cellId === targetId) {
          sheet.deleteRow(rowNum);
          return jsonResponse({ status: "ok", deleted: targetId });
        }
      }
      return jsonResponse({ status: "not_found" });
    }

    return jsonResponse({ status: "ok", scriptVersion: SCRIPT_VERSION });
  } catch (err) {
    return jsonResponse({ status: "error", message: String(err) });
  }
}`;
        }

        function openGasScriptModal() {
            const box = document.getElementById('gas-script-code-box');
            if (box) box.textContent = getGeneratedGasScriptCode();
            const modal = document.getElementById('gas-script-modal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeGasScriptModal() {
            const modal = document.getElementById('gas-script-modal');
            if (modal) modal.classList.add('hidden');
        }

        async function copyGasScriptCode() {
            const code = getGeneratedGasScriptCode();
            const ok = await copyTextWithFallback(code);
            if (ok) {
                showToast('คัดลอกโค้ด Google Apps Script (V.4.03) เรียบร้อยแล้ว สามารถนำไปวางใน https://script.google.com ได้ทันทีครับ', 'success', 5000);
            } else {
                showToast('กรุณากด Ctrl+C เพื่อคัดลอกโค้ดในกล่องด้านบนครับ', 'info');
            }
        }



        async function uploadPaymentQR(e) {
            if (!e.target.files || !e.target.files[0]) return;
            const imgData = await resizeImageFile(e.target.files[0], 900, { mode: 'qr', autoSmoothBg: false, quality: 0.98 });
            appState.payment = Object.assign({}, getPaymentState(), { qrImg: imgData });
            e.target.value = '';
            saveState();
            showToast('อัปโหลดภาพ QR Code ชำระเงินเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function clearPaymentQR() {
            appState.payment = Object.assign({}, getPaymentState(), { qrImg: '' });
            saveState();
            showToast('ลบภาพ QR Code ชำระเงินเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function openAdminGate() {
            if (isAdminLoggedIn) {
                openAdminPanel();
                return;
            }
            const auth = getStoredAuth();
            
            document.getElementById('login-error-msg').classList.add('hidden');
            document.getElementById('admin-user-input').value = '';
            document.getElementById('admin-pass-input').value = '';
            document.getElementById('admin-gate-modal').classList.remove('hidden');
            setTimeout(() => {
                const u = document.getElementById('admin-user-input');
                if (u) u.focus();
            }, 60);
        }

        function closeAdminGate() {
            document.getElementById('admin-gate-modal').classList.add('hidden');
        }

        function toggleLoginPassVisibility() {
            const inp = document.getElementById('admin-pass-input');
            inp.type = inp.type === 'password' ? 'text' : 'password';
        }

        async function verifyAdminLogin(e) {
            e.preventDefault();
            const u = (document.getElementById('admin-user-input').value || '').trim();
            const p = (document.getElementById('admin-pass-input').value || '').trim();
            const submitBtn = e.target ? e.target.querySelector('button[type="submit"]') : null;
            const origBtnText = submitBtn ? submitBtn.textContent : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'กำลังตรวจสอบรหัสผ่าน...';
            }

            let isValid = false;
            let checkedOnCloud = false;
            const auth = getStoredAuth();

            try {
                const cfg = (typeof getDriveBackupConfig === 'function') ? getDriveBackupConfig() : {};
                const gasUrl = (cfg.effectiveUrl || '').trim();
                if (gasUrl) {
                    const res = await fetch(gasUrl, {
                        method: 'POST',
                        redirect: 'follow',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({ action: 'admin_login', user: u, pass: p })
                    });
                    const data = await res.json();
                    if (data && (data.status === 'ok' || data.status === 'invalid') && data.authChecked) {
                        checkedOnCloud = true;
                        isValid = (data.status === 'ok');
                        if (isValid) {
                            const salt = generateAuthSalt();
                            const passHash = hashAdminPassword(p, salt);
                            try { localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: u, salt, passHash, changed: true })); } catch (err) {}
                        }
                    }
                }
            } catch (err) {
                console.warn('Cloud auth fallback to local:', err);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = origBtnText || 'เข้าสู่ระบบ';
                }
            }

            if (!checkedOnCloud) {
                const inputHash = hashAdminPassword(p, auth.salt);
                isValid = (u === auth.user && inputHash === auth.passHash);
            }

            if (isValid) {
                const remChk = document.getElementById('admin-remember-device');
                const remember = !!(remChk && remChk.checked);
                setDeviceRememberedAsAdmin(remember);
                document.getElementById('login-error-msg').classList.add('hidden');
                document.getElementById('admin-pass-input').value = '';
                activateAdminSession(remember, true);
            } else {
                const err = document.getElementById('login-error-msg');
                err.classList.remove('hidden');
                err.classList.remove('shake-error');
                void err.offsetWidth;
                err.classList.add('shake-error');
            }
        }

        async function saveAdminCredentials() {
            const newUser = (document.getElementById('cfg-admin-user').value || '').trim();
            const newPass = (document.getElementById('cfg-admin-pass').value || '').trim();
            if (!newUser || !newPass) return showToast('กรุณากรอกทั้งบัญชีผู้ใช้ใหม่และรหัสผ่านใหม่ครับ', 'warning');
            if (newPass.length < 6) return showToast('เพื่อความปลอดภัย กรุณาตั้งรหัสผ่านอย่างน้อย 6 ตัวอักษรครับ', 'warning');

            const cfg = (typeof getDriveBackupConfig === 'function') ? getDriveBackupConfig() : {};
            const gasUrl = (cfg.effectiveUrl || '').trim();
            let syncedToCloud = false;

            if (gasUrl) {
                const secretKey = getAdminSecretKey();
                if (!secretKey) {
                    showToast('ยังไม่ได้ตั้งรหัสลับแอดมิน (Secret Key) ระบบจะบันทึกเฉพาะในเครื่องนี้ก่อนครับ', 'warning', 5000);
                } else {
                    try {
                        const res = await fetch(gasUrl, {
                            method: 'POST',
                            redirect: 'follow',
                            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                            body: JSON.stringify({
                                action: 'admin_change_pass',
                                key: secretKey,
                                newUser: newUser,
                                newPass: newPass
                            })
                        });
                        const data = await res.json();
                        if (data && data.status === 'ok' && data.authUpdated) {
                            syncedToCloud = true;
                        } else if (data && data.status === 'unauthorized') {
                            return showToast('บันทึกรหัสผ่านขึ้นคลาวด์ไม่สำเร็จ: รหัสลับแอดมิน (Secret Key) ไม่ตรงกับใน Apps Script ครับ', 'error', 6500);
                        }
                    } catch (err) {
                        console.warn('Cloud password update warning:', err);
                    }
                }
            }

            const salt = generateAuthSalt();
            const passHash = hashAdminPassword(newPass, salt);
            delete appState.adminUser;
            delete appState.adminPass;
            try {
                localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: newUser, salt, passHash, changed: true }));
            } catch (e) {
                return showToast('ไม่สามารถบันทึกรหัสผ่านลงเบราว์เซอร์ได้ กรุณาตรวจสอบการตั้งค่าจัดเก็บข้อมูล', 'error');
            }
            saveState();
            document.getElementById('cfg-admin-pass').value = '';
            showToast(
                syncedToCloud
                    ? 'อัปเดตบัญชีผู้ใช้และรหัสผ่านใหม่บน Google Cloud เรียบร้อยแล้ว (มีผลกับทุกเบราว์เซอร์ทันทีครับ)'
                    : 'อัปเดตรหัสผ่านในเครื่องนี้เรียบร้อยแล้ว (หากต้องการให้ซิงก์ทุกเบราว์เซอร์ กรุณาอัปเดตโค้ด Apps Script เป็น V.5.01)',
                'success',
                6000
            );
        }

        function logoutAdmin() {
            isAdminLoggedIn = false;
            adminToastDismissed = true;
            stopAdminCloudAutoSync();
            setDeviceRememberedAsAdmin(false);
            document.getElementById('admin-panel-modal').classList.add('hidden');
            const hdrBtn = document.getElementById('hdr-admin-login-btn');
            if (hdrBtn) hdrBtn.classList.add('hidden');
            const lbl = document.getElementById('hdr-login-btn-label');
            if (lbl) lbl.textContent = 'จัดการระบบ';
            updateNotificationUI();
        }

        function openAdminPanel() {
            closeAdminGate();
            document.getElementById('admin-panel-modal').classList.remove('hidden');
            populateContentEditorForm();
            populateNotificationConfigForm();
            renderAdminLists();
        }

        function closeAdminPanel() { if (isDeviceRememberedAsAdmin()) { minimizeAdminPanel(); } else { logoutAdmin(); } }

        function switchAdminTab(tab) {
            ['inbox', 'content', 'brand', 'products', 'rates_news', 'promo', 'projects', 'clients'].forEach(t => {
                document.getElementById('admin-tab-' + t).classList.toggle('hidden', t !== tab);
                const tabEl = document.getElementById('tab-btn-' + t);
                if (tabEl) {
                    const flexCls = (t === 'inbox') ? ' inline-flex items-center gap-1.5' : '';
                    tabEl.className = (t === tab
                        ? 'admin-tab-btn px-3 py-2 rounded-xl bg-yuyen-dark text-white'
                        : 'admin-tab-btn px-3 py-2 rounded-xl bg-white text-slate-700 border border-emerald-200') + flexCls;
                }
            });
            if (tab === 'inbox') populateNotificationConfigForm();
            if (tab === 'content' || tab === 'brand') populateContentEditorForm();
            if (tab === 'promo') populatePromoEditorForm();
            returnAllCmsFormsToSlots();
            if (tab === 'products') { switchAdminProductGroup(activeAdminProdGroup); switchProductSubTab('manage'); }
            else mountProductFormTo('addSlot');
            if (tab === 'rates_news') switchRatesNewsSubTab('rates');
            if (tab === 'projects') switchGallerySubTab('manage');
            if (tab === 'clients') switchClientSubTab('manage');
            renderAdminLists();
        }



        function moveHeroSlide(idx, dir) {
            const slides = appState.heroSlides || [];
            const target = idx + dir;
            if (target < 0 || target >= slides.length) return;
            const tmp = slides[idx];
            slides[idx] = slides[target];
            slides[target] = tmp;
            activeHeroSlideIdx = 0;
            saveState();
            renderAdminLists();
        }

        async function deleteHeroSlide(id) {
            if ((appState.heroSlides || []).length <= 1) {
                return showToast('ต้องมีภาพพื้นหลัง Hero อย่างน้อย 1 ภาพครับ', 'warning', 4800);
            }
            if (!(await showConfirmModal('ต้องการลบภาพสไลด์นี้ออกจากแบนเนอร์หลักหรือไม่?'))) return;
            appState.heroSlides = appState.heroSlides.filter(s => s.id !== id);
            activeHeroSlideIdx = 0;
            saveState();
            renderAdminLists();
        }

        function saveHeroSlideInterval() {
            const sel = document.getElementById('cfg-hero-interval');
            appState.heroSlideInterval = parseInt(sel ? sel.value : '6000');
            if (isNaN(appState.heroSlideInterval)) appState.heroSlideInterval = 6000;
            saveState();
        }

        // ===== CUSTOM AC CATEGORIES MANAGER (V.2.01) =====
        /* ==================== STRICT CATEGORY INTEGRITY & AUTO-PREVENTION ENGINE (V.3.08) ==================== */

        function inferExpectedCategoryForProduct(prod, customCats) {
            if (!prod) return null;
            const name = String(prod.name || '').trim();
            const brand = String(prod.brand || '').trim();
            const spec = String(prod.spec || '').trim();
            const combined = `${name} ${spec}`;
            const upperName = name.toUpperCase();

            // 1. Genuine Spare Parts & Accessories
            if (brand === 'อะไหล่แท้' || /คอมเพรสเซอร์|แผงบอร์ด|ท่อทองแดง|น้ำยา\s*r\d+|อะไหล่แท้|แคปรัน|มอเตอร์พัดลม/i.test(name)) {
                return resolveCategoryIdByRole('parts', customCats);
            }

            // 2. Air Purifiers
            if (/เครื่องฟอกอากาศ|AIR\s*PURIFIER/i.test(combined)
                || /\b(MC30|MC40|MC55|MC70|MC80|MCM55|MCK\d+|MA-E\d+|FP-[A-Z]\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('purifier', customCats);
            }

            // 3. VRV / VRF Central Systems
            if (/\b(VRV|VRF|RXYQ|RXQ\d+)\b/i.test(upperName)) {
                return resolveCategoryIdByRole('vrv', customCats);
            }

            // 4. Concealed Duct Type (check BEFORE ceiling/wall because Carrier 42TGV...BP vs 42TGV...CP!)
            if (/ต่อท่อลม|ซ่อนฝ้า|\bDUCT(?:ED)?\b|CONCEALED/i.test(combined)
                || /\b(42TGF\d+BP|42TGV\d+BP|42GCV\d+BP|42DB\d+|PE-M\d+|PEY-\w+|PEAD-\w+|SEZ-\w+|FDUM\d+|FDU\d+|FDUT\d+|FDMRN\d+|FDMNQ\d+|FBFC\d+|FBA\d+|FDN\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('duct', customCats);
            }

            // 5. 4-Way Ceiling Cassette (FDT, PLY, PLZ, PLA, SLZ, FCFC, FCTF, 40TGV, 40TGF, HCSI, MCD, MCA...)
            if (/สี่ทิศทาง|4\s*ทิศทาง|4-WAY|CASSETTE|ฝังฝ้า/i.test(combined)
                || /\b(FDT\d+|PLY-\w+|PLZ-\w+|PLA-\w+|SLZ-\w+|FCFC\d+|FCTF\d+|FCF\d+|FCQ\d+|FCRN\d+|FFQ\d+|40TGV\d+|40TGF\d+|40GCV\d+|40KCV\d+|HCSI\d+|MCD\d+|MCA\d+|GKH\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('cassette', customCats);
            }

            // 6. Floor-Standing / Convertible Floor-Ceiling (check BEFORE ceiling-only)
            if (/ตั้งพื้น|ตู้ตั้ง|FLOOR\s*STANDING|CONVERTIBLE/i.test(combined)
                || /\b(MUE-\d+|FHNQ|FVQ\d+|FVA\d+|FDF\d+|SRF\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('floor', customCats);
            }

            // 7. Ceiling-Suspended Under-Ceiling (PCY, FDE, FHFC, FHA, 42TSR, 42TGV...CP, HCFI...)
            if (/แขวนใต้ฝ้า|CEILING\s*SUSPENDED/i.test(combined)
                || /\b(PCY-\w+|PCA-\w+|PC-\w+|FDE\d+|FHFC\d+|FHA\d+|FHQ\d+|42TSR\d+|42TGV\d+CP|42TGF\d+CP|42GSR\d+|HCFI-?\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('ceiling', customCats);
            }

            // 8. Wall-Mounted Split AC (DXK, SRK, MSY, MSZ, FTKQ, FTKF, FTKM, FTKC, FTKZ, FTKB, 42TVAB, 42TEV, HSU, MSCE, MSEPC, GWC, GWH...)
            if (/ติดผนัง|WALL[\s-]*(?:TYPE|MOUNTED)/i.test(combined)
                || /\b(DXK\d+|SRK\d+|MSY-\w+|MSZ-\w+|MS-\w+|FTKQ\d+|FTKF\d+|FTKM\d+|FTKC\d+|FTKZ\d+|FTKB\d+|FTM\d+|FTV\d+|ATM\d+|42TVAB\d+|42TVAA\d+|42TEV\d+|42TSAA\d+|42TSAB\d+|42AFV\d+|42TVDA\d+|HSU-\d+|MSCE-\d+|MSEPC-\d+|MSAF\w+|MSAG\w+|MSAB\w+|GWC\d+|GWH\d+)/i.test(upperName)) {
                return resolveCategoryIdByRole('wall', customCats);
            }

            return null;
        }

        function updateProdCatGuardHint() {
            const hintEl = document.getElementById('prod-cat-guard-hint');
            const nameEl = document.getElementById('new-prod-name');
            const brandEl = document.getElementById('new-prod-brand');
            const catEl = document.getElementById('new-prod-cat');
            const specEl = document.getElementById('new-prod-spec');
            if (!hintEl || !nameEl || !catEl) return;

            const nameVal = (nameEl.value || '').trim();
            if (!nameVal) {
                hintEl.classList.add('hidden');
                return;
            }
            const detected = inferExpectedCategoryForProduct({
                name: nameVal,
                brand: brandEl ? brandEl.value : '',
                spec: specEl ? specEl.value : ''
            });
            const curCat = normalizeCategoryId(catEl.value);
            if (!detected) {
                hintEl.classList.add('hidden');
                return;
            }
            if (detected === curCat) {
                hintEl.className = 'mt-1 text-[10px] font-bold rounded-lg px-2 py-1 leading-snug bg-emerald-100/80 text-yuyen-emerald border border-emerald-200';
                hintEl.textContent = `✓ ชนิดแอร์ตรงกับรหัสรุ่นแล้ว (${getCategoryLabel(detected)})`;
            } else {
                const safeDet = detected.replace(/'/g, "\\'");
                hintEl.className = 'mt-1 text-[10px] font-bold rounded-lg px-2 py-1 leading-snug bg-amber-100 text-amber-950 border border-amber-300 flex items-center justify-between gap-2';
                hintEl.innerHTML = `<span>⚠ รหัสรุ่นนี้คือ "${escapeHtml(getCategoryLabel(detected))}"</span><button type="button" onclick="applyDetectedCategoryToForm('${safeDet}')" class="underline text-yuyen-dark hover:text-yuyen-emerald shrink-0">เปลี่ยนเป็น ${escapeHtml(getCategoryLabel(detected))}</button>`;
            }
        }

        function applyDetectedCategoryToForm(catId) {
            const catEl = document.getElementById('new-prod-cat');
            if (catEl && catId) {
                catEl.value = catId;
                prodCatManuallyChosen = false;
                updateProdCatGuardHint();
                const panel = document.getElementById('existing-img-picker-panel');
                if (panel && !panel.classList.contains('hidden')) renderExistingProductImagePicker();
            }
        }

        function onProductFormMetaChange(sourceField) {
            const catEl = document.getElementById('new-prod-cat');
            if (sourceField === 'cat') {
                prodCatManuallyChosen = true;
                updateProdCatGuardHint();
                const panel = document.getElementById('existing-img-picker-panel');
                if (panel && !panel.classList.contains('hidden')) renderExistingProductImagePicker();
                return;
            }
            const formGrp = (document.getElementById('new-prod-group') && document.getElementById('new-prod-group').value) || 'ac';
            if (formGrp !== 'ac') return;
            const nameVal = (document.getElementById('new-prod-name') ? document.getElementById('new-prod-name').value : '').trim();
            const brandVal = (document.getElementById('new-prod-brand') ? document.getElementById('new-prod-brand').value : '').trim();
            const specVal = (document.getElementById('new-prod-spec') ? document.getElementById('new-prod-spec').value : '').trim();
            const detected = inferExpectedCategoryForProduct({ name: nameVal, brand: brandVal, spec: specVal });
            if (detected && catEl && !prodCatManuallyChosen) {
                if ((appState.categories || defaultState.categories).some(c => c.id === detected)) {
                    catEl.value = detected;
                }
            }
            updateProdCatGuardHint();
        }

        function quickChangeProductCategory(id, newCatId) {
            const prod = (appState.products || []).find(p => p.id === id);
            if (!prod || !newCatId) return;
            prod.cat = getProductGroup(prod) === 'ac' ? normalizeCategoryId(newCatId) : newCatId;
            saveState();
            renderProducts();
            renderAdminLists();
        }

        function autoFixAllProductCategories(silent = false) {
            const list = appState.products || [];
            let fixedList = [];
            list.forEach(p => {
                if (getProductGroup(p) !== 'ac') return;
                const normCur = normalizeCategoryId(p.cat);
                if (p.cat !== normCur) {
                    p.cat = normCur;
                }
                const expected = inferExpectedCategoryForProduct(p);
                if (expected && expected !== 'parts' && expected !== p.cat) {
                    const oldLbl = getCategoryLabel(p.cat);
                    const newLbl = getCategoryLabel(expected);
                    p.cat = expected;
                    fixedList.push(`• ${p.name}: ${oldLbl} → ${newLbl}`);
                }
            });
            appState.autoRepairedCategoriesV308 = true;
            if (fixedList.length > 0) {
                saveState();
                renderProducts();
                renderAdminLists();
            } else if (!appState._savedCatRepairFlagV308) {
                appState._savedCatRepairFlagV308 = true;
                saveState();
            }
            if (!silent) {
                if (fixedList.length > 0) {
                    showToast(`จัดหมวดหมู่สินค้าที่อยู่ผิดชนิดให้ถูกต้องเรียบร้อยแล้ว ${fixedList.length} รายการ:\n\n${fixedList.join('\n')}`, 'success', 6500);
                } else {
                    showToast('ตรวจสอบครบทุกรายการแล้ว — สินค้าทุกชนิดอยู่ในหมวดหมู่ที่ถูกต้องตรงรุ่นทั้งหมดครับ ✓', 'success', 4200);
                }
            }
            return fixedList.length;
        }


        function addGroupCategory(grp) {
            const inputId = grp === 'parts' ? 'new-parts-cat-input' : 'new-other-cat-input';
            const stateKey = grp === 'parts' ? 'partsCategories' : 'otherCategories';
            const prefix = grp === 'parts' ? 'parts_' : 'other_';
            const input = document.getElementById(inputId);
            const label = (input && input.value || '').trim();
            if (!label) return showToast('กรุณาพิมพ์ชื่อหมวดหมู่ที่ต้องการเพิ่มครับ', 'warning', 4800);
            if (!Array.isArray(appState[stateKey])) appState[stateKey] = JSON.parse(JSON.stringify(defaultState[stateKey]));
            if (appState[stateKey].some(c => c.label.toLowerCase() === label.toLowerCase())) {
                return showToast('มีหมวดหมู่นี้อยู่ในระบบแล้วครับ', 'success', 4800);
            }
            const newId = prefix + Date.now();
            appState[stateKey].push({ id: newId, label });
            input.value = '';
            saveState();
            renderAdminLists();
            showToast(`เพิ่มหมวดหมู่ "${label}" ในหัวข้อ ${getGroupDisplayLabel(grp)} เรียบร้อยแล้วครับ`, 'success', 4200);
        }

        function movePartsCategory(idx, dir) {
            const list = appState.partsCategories || [];
            const t = idx + dir;
            if (t < 0 || t >= list.length) return;
            [list[idx], list[t]] = [list[t], list[idx]];
            saveState();
        }

        async function deletePartsCategory(idx) {
            const list = appState.partsCategories || [];
            if (list.length <= 1) return showToast('ต้องมีหมวดหมู่อะไหล่แอร์อย่างน้อย 1 รายการครับ', 'warning', 4800);
            if (!(await showConfirmModal(`ต้องการลบหมวดหมู่อะไหล่ "${list[idx].label}" หรือไม่?`))) return;
            list.splice(idx, 1);
            saveState();
        }

        function moveOtherCategory(idx, dir) {
            const list = appState.otherCategories || [];
            const t = idx + dir;
            if (t < 0 || t >= list.length) return;
            [list[idx], list[t]] = [list[t], list[idx]];
            saveState();
        }

        async function deleteOtherCategory(idx) {
            const list = appState.otherCategories || [];
            if (list.length <= 1) return showToast('ต้องมีหมวดหมู่สินค้าอื่นๆ อย่างน้อย 1 รายการครับ', 'warning', 4800);
            if (!(await showConfirmModal(`ต้องการลบหมวดหมู่สินค้าอื่นๆ "${list[idx].label}" หรือไม่?`))) return;
            list.splice(idx, 1);
            saveState();
        }

        function moveCustomCategory(idx, dir) {
            if (!Array.isArray(appState.categories)) appState.categories = JSON.parse(JSON.stringify(defaultState.categories));
            const target = idx + dir;
            if (target < 0 || target >= appState.categories.length) return;
            const tmp = appState.categories[idx];
            appState.categories[idx] = appState.categories[target];
            appState.categories[target] = tmp;
            saveState();
        }

        function addCustomCategory() {
            const input = document.getElementById('new-cat-input');
            const label = (input.value || '').trim();
            if (!label) return showToast('กรุณาพิมพ์ชื่อชนิดแอร์ / หมวดหมู่ที่ต้องการเพิ่มครับ', 'warning', 4800);
            if (!Array.isArray(appState.categories)) appState.categories = JSON.parse(JSON.stringify(defaultState.categories));
            if (appState.categories.some(c => c.label.toLowerCase() === label.toLowerCase())) {
                return showToast('มีชนิดแอร์ / หมวดหมู่นี้อยู่ในระบบแล้วครับ', 'success', 4800);
            }
            const newId = 'cat_' + Date.now();
            appState.categories.push({ id: newId, label });
            input.value = '';
            saveState();
            const adminCatSel = document.getElementById('new-prod-cat');
            if (adminCatSel) adminCatSel.value = newId;
            showToast(`เพิ่มชนิดแอร์ "${label}" เรียบร้อยแล้ว สามารถเลือกใช้งานได้ทันทีครับ`, 'success', 4200);
        }

        async function deleteCustomCategory(idx) {
            if (!Array.isArray(appState.categories) || appState.categories.length <= 1) {
                return showToast('ต้องมีชนิดแอร์ / หมวดหมู่สินค้าอย่างน้อย 1 รายการครับ', 'warning', 4800);
            }
            const target = appState.categories[idx];
            if (!(await showConfirmModal(`ต้องการลบชนิดแอร์ "${target.label}" ออกจากตัวเลือกหรือไม่? (สินค้าที่ลงไว้แล้วจะไม่ถูกลบ)`))) return;
            appState.categories.splice(idx, 1);
            saveState();
        }



        function moveCustomBrand(idx, dir) {
            if (!Array.isArray(appState.brands)) appState.brands = [...defaultState.brands];
            const target = idx + dir;
            if (target < 0 || target >= appState.brands.length) return;
            const tmp = appState.brands[idx];
            appState.brands[idx] = appState.brands[target];
            appState.brands[target] = tmp;
            saveState();
            renderAdminLists();
        }

        function onBrandDragStart(e, idx) {
            draggedBrandIdx = idx;
            e.currentTarget.classList.add('brand-chip-dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
            }
        }

        function onBrandDragOver(e) {
            e.preventDefault();
            e.currentTarget.classList.add('brand-chip-dragover');
        }

        function onBrandDragLeave(e) {
            e.currentTarget.classList.remove('brand-chip-dragover');
        }

        function onBrandDrop(e, targetIdx) {
            e.preventDefault();
            e.currentTarget.classList.remove('brand-chip-dragover');
            if (draggedBrandIdx === null || draggedBrandIdx === targetIdx) return;
            if (!Array.isArray(appState.brands)) appState.brands = [...defaultState.brands];
            const [moved] = appState.brands.splice(draggedBrandIdx, 1);
            appState.brands.splice(targetIdx, 0, moved);
            draggedBrandIdx = null;
            saveState();
            renderAdminLists();
        }

        function onBrandDragEnd(e) {
            draggedBrandIdx = null;
            document.querySelectorAll('#admin-brands-list > span').forEach(el => {
                el.classList.remove('brand-chip-dragging', 'brand-chip-dragover');
            });
        }

        function addCustomBrand() {
            const input = document.getElementById('new-brand-input');
            const name = (input.value || '').trim();
            if (!name) return showToast('กรุณาพิมพ์ชื่อแบรนด์ที่ต้องการเพิ่มครับ', 'warning', 4800);
            if (!Array.isArray(appState.brands)) appState.brands = [...defaultState.brands];
            if (appState.brands.some(b => b.toLowerCase() === name.toLowerCase())) {
                return showToast('มีแบรนด์นี้อยู่ในระบบแล้วครับ', 'success', 4800);
            }
            appState.brands.push(name);
            input.value = '';
            saveState();
            const adminSel = document.getElementById('new-prod-brand');
            if (adminSel) adminSel.value = name;
            showToast(`เพิ่มแบรนด์ "${name}" เรียบร้อยแล้ว สามารถเลือกใช้งานได้ทันทีครับ`, 'success', 4200);
        }

        async function deleteCustomBrand(idx) {
            if (!Array.isArray(appState.brands) || appState.brands.length <= 1) {
                return showToast('ต้องมีแบรนด์สินค้าอย่างน้อย 1 รายการครับ', 'warning', 4800);
            }
            const target = appState.brands[idx];
            if (!(await showConfirmModal(`ต้องการลบแบรนด์ "${target}" ออกจากตัวเลือกหรือไม่? (สินค้าที่ลงไว้แล้วจะไม่ถูกลบ)`))) return;
            appState.brands.splice(idx, 1);
            saveState();

        }

        function renderAdminLists() {
            renderBrandSelects();
            populateAllAdminPresetDropdowns();

            const filteredInquiries = (appState.inquiries || []).filter(inq => {
                if (inboxFilterMode === 'unread') return !!inq.unread;
                if (inboxFilterMode === 'read') return !inq.unread;
                return true;
            });

            document.getElementById('admin-inbox-list').innerHTML = filteredInquiries.map(inq => `
                <div class="p-4 rounded-2xl border ${inq.unread ? 'border-amber-400 bg-amber-50/85 shadow-sm' : 'border-emerald-200 bg-white'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="space-y-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            ${inq.unread
                                ? '<span class="px-2.5 py-0.5 text-[10px] font-extrabold bg-amber-500 text-white rounded-full">ยังไม่อ่าน • ใหม่</span>'
                                : '<span class="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-yuyen-emerald rounded-full">อ่านแล้ว</span>'}
                            <span class="font-bold text-sm text-yuyen-dark">${escapeHtml(inq.name)}</span>
                            <span class="text-xs text-slate-600">• ${escapeHtml(inq.time)}</span>
                        </div>
                        <div class="text-xs font-semibold text-yuyen-emerald">หัวข้อ: ${escapeHtml(inq.topic)} | โทร: <a href="tel:${escapeHtml(inq.phone)}" class="underline hover:text-yuyen-dark">${escapeHtml(inq.phone)}</a> | LINE: ${escapeHtml(inq.line)}</div>
                        <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(inq.detail)}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button type="button" onclick="toggleInquiryRead('${escapeHtml(String(inq.id))}')" class="px-2.5 py-1.5 rounded-lg ${inq.unread ? 'bg-yuyen-emerald hover:bg-yuyen-dark text-white' : 'bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200'} text-xs font-bold transition-colors">
                            ${inq.unread ? 'ทำเครื่องหมายว่าอ่านแล้ว' : 'ทำเครื่องหมายว่ายังไม่อ่าน'}
                        </button>
                        <button type="button" onclick="deleteInquiry('${escapeHtml(String(inq.id))}')" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">ลบข้อความ</button>
                    </div>
                </div>
            `).join('') || `<div class="text-center py-8 text-xs text-slate-600 bg-white rounded-2xl border border-emerald-100">${inboxFilterMode === 'unread' ? 'ไม่มีข้อความที่ยังไม่อ่าน' : (inboxFilterMode === 'read' ? 'ยังไม่มีข้อความที่อ่านแล้ว' : 'ยังไม่มีข้อความติดต่อเข้ามา')}</div>`;

            const adminBrandRankMap = getBrandRankMap();
            const fBrand = (document.getElementById('admin-prod-filter-brand') && document.getElementById('admin-prod-filter-brand').value) || 'all';
            const fCat = (document.getElementById('admin-prod-filter-cat') && document.getElementById('admin-prod-filter-cat').value) || 'all';
            const fQ = ((document.getElementById('admin-prod-filter-q') && document.getElementById('admin-prod-filter-q').value) || '').trim().toLowerCase();
            const groupProds = (appState.products || []).filter(p => getProductGroup(p) === activeAdminProdGroup);
            const sortedAdminProducts = (appState.products || [])
                .map((p, origIdx) => ({ p, origIdx, rank: activeAdminProdGroup === 'ac' ? getBrandRank(p.brand, adminBrandRankMap) : 0 }))
                .filter(({ p }) => {
                    if (getProductGroup(p) !== activeAdminProdGroup) return false;
                    if (fBrand !== 'all' && p.brand !== fBrand) return false;
                    if (fCat !== 'all' && p.cat !== fCat) return false;
                    if (fQ && !(p.name || '').toLowerCase().includes(fQ) && !(p.brand || '').toLowerCase().includes(fQ) && !(p.spec || '').toLowerCase().includes(fQ) && !String(p.btu || '').includes(fQ)) return false;
                    return true;
                })
                .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.origIdx - b.origIdx));
            const totalInGroup = groupProds.length;
            const countPill = document.getElementById('admin-prod-count-pill');
            if (countPill) {
                countPill.textContent = sortedAdminProducts.length === totalInGroup
                    ? `${getGroupDisplayLabel(activeAdminProdGroup)} ${totalInGroup} รายการ`
                    : `แสดง ${sortedAdminProducts.length} / ${totalInGroup} รายการ`;
            }
            const subProdBadge = document.getElementById('subtab-prod-total-badge');
            if (subProdBadge) subProdBadge.textContent = totalInGroup;
            const subTaxoBadge = document.getElementById('subtab-taxo-badge');
            if (subTaxoBadge) {
                const totalCats = getCategoriesForGroup('ac').length + getCategoriesForGroup('parts').length + getCategoriesForGroup('other').length;
                subTaxoBadge.textContent = `${getBrandsForGroup('ac').length} ยี่ห้อ • ${totalCats} หมวด`;
            }
            updateCatalogGroupCountsUI();

            const brandPositionCounters = {};
            const brandTotalCounts = {};
            (appState.products || []).forEach(prod => {
                if (getProductGroup(prod) !== activeAdminProdGroup) return;
                const bk = activeAdminProdGroup === 'ac' ? String(prod.brand || '').trim().toLowerCase() : '__all__';
                brandTotalCounts[bk] = (brandTotalCounts[bk] || 0) + 1;
            });
            const rowCatsList = getCategoriesForGroup(activeAdminProdGroup);

            document.getElementById('admin-products-list').innerHTML = sortedAdminProducts.map(({ p, rank }) => {
                const grp = getProductGroup(p);
                const rankLabel = grp === 'ac' ? (rank < 9999 ? `#${rank + 1}` : '#-') : getGroupDisplayLabel(grp);
                const bk = grp === 'ac' ? String(p.brand || '').trim().toLowerCase() : '__all__';
                brandPositionCounters[bk] = (brandPositionCounters[bk] || 0) + 1;
                const posInBrand = brandPositionCounters[bk];
                const totalInBrand = brandTotalCounts[bk] || 1;
                const sug = grp === 'ac' ? inferExpectedCategoryForProduct(p) : null;
                const mismatchHtml = (sug && sug !== normalizeCategoryId(p.cat))
                    ? `<div class="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-[10px] font-extrabold text-amber-950"><span>⚠ น่าจะเป็น "${escapeHtml(getCategoryLabel(sug, 'ac'))}"</span><button type="button" onclick="quickChangeProductCategory(${p.id}, '${escapeHtml(sug).replace(/'/g, "\\'")}')" class="underline text-yuyen-dark hover:text-yuyen-emerald">ย้ายทันที</button></div>`
                    : '';

                return `
                <div draggable="true"
                     data-prod-id="${p.id}"
                     data-prod-brand="${escapeHtml(bk)}"
                     ondragstart="onProductDragStart(event, ${p.id})"
                     ondragover="onProductDragOver(event, ${p.id})"
                     ondragleave="onProductDragLeave(event)"
                     ondrop="onProductDrop(event, ${p.id})"
                     ondragend="onProductDragEnd(event)"
                     class="prod-admin-row p-3 rounded-2xl bg-white border border-emerald-200 hover:border-yuyen-emerald/70 transition-all space-y-2.5 text-xs shadow-sm">
                    <!-- Top Row: Drag Grip + Position Jump + Image + Full Readable Model Name & Spec -->
                    <div class="flex items-start sm:items-center gap-2.5 min-w-0">
                        <div class="drag-grip-handle flex flex-col items-center justify-center px-1.5 py-2 rounded-xl bg-emerald-50 hover:bg-yuyen-lime/40 border border-emerald-200 text-yuyen-emerald select-none shrink-0" title="ลากเมาส์ค้างตรงนี้แล้วปล่อยเพื่อจัดลำดับสินค้า">
                            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="9" cy="5" r="1.8"/><circle cx="15" cy="5" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="19" r="1.8"/><circle cx="15" cy="19" r="1.8"/></svg>
                            <span class="text-[9px] font-extrabold leading-none mt-0.5">ลาก</span>
                        </div>
                        <div class="flex flex-col items-center shrink-0" title="พิมพ์เลขลำดับภายในแบรนด์นี้ (1 ถึง ${totalInBrand}) แล้วกด Enter เพื่อย้ายตำแหน่งทันที">
                            <span class="text-[9px] font-bold text-slate-600">ลำดับ</span>
                            <input type="number" min="1" max="${totalInBrand}" value="${posInBrand}"
                                   draggable="false"
                                   onmousedown="event.stopPropagation()"
                                   onchange="jumpProductOrderInBrand(${p.id}, this.value)"
                                   class="w-11 text-center rounded-lg border border-emerald-300 bg-[#F7FCF9] py-1 text-xs font-extrabold text-yuyen-dark focus:bg-white focus:border-yuyen-primary focus:outline-none">
                        </div>
                        <img src="${safeImgSrc(p.img)}" loading="lazy" decoding="async" draggable="false" class="w-16 h-12 rounded-xl object-contain p-1 smooth-site-img-wrap border border-emerald-100 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="px-2 py-0.5 rounded-md bg-emerald-100 text-yuyen-dark text-[10px] font-extrabold shrink-0" title="ลำดับแบรนด์ที่แสดงหน้าเว็บ">${rankLabel} ${escapeHtml(p.brand)}</span>
                                <span class="font-extrabold text-yuyen-dark text-xs sm:text-[13px] break-words">${escapeHtml(p.name)}</span>
                            </div>
                            <div class="text-[11px] text-slate-700 mt-0.5 break-words">${escapeHtml(getCategoryLabel(p.cat))}${p.btu ? ' • ' + p.btu.toLocaleString() + ' BTU' : ''}${p.spec ? ' • ' + escapeHtml(p.spec) : ''}${p.badge ? ' • ' + escapeHtml(p.badge) : ''}</div>
                            ${mismatchHtml}
                        </div>
                    </div>
                    <!-- Bottom Toolbar: Quick Reorder + Category + Price + Image Tools + Edit/Clone/Delete -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-100/80">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" onclick="jumpProductOrderInBrand(${p.id}, 1)" ${posInBrand === 1 ? 'disabled' : ''} class="px-2 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 disabled:opacity-35 border border-emerald-200 text-yuyen-dark text-[11px] font-extrabold" title="ย้ายขึ้นตำแหน่งแรกสุดของแบรนด์นี้">⤒ บนสุด</button>
                            <select onmousedown="event.stopPropagation()" onchange="quickChangeProductCategory(${p.id}, this.value)" class="rounded-lg border border-emerald-200 bg-[#F7FCF9] px-2 py-1 text-[11px] font-bold text-yuyen-dark" title="เปลี่ยนชนิดแอร์ของรุ่นนี้ได้ทันที">
                                ${rowCatsList.map(c => `<option value="${escapeHtml(c.id)}" ${p.cat === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
                            </select>
                            <label class="flex items-center gap-1 text-[11px] text-slate-600 ml-1">ราคาเฉพาะเครื่อง:
                                <input id="edit-unit-${p.id}" type="number" onmousedown="event.stopPropagation()" value="${p.unitPrice}" class="w-24 rounded-lg border border-emerald-200 px-2 py-1 text-xs font-extrabold text-yuyen-dark">
                            </label>
                            <button type="button" onmousedown="event.stopPropagation()" onclick="applyMarkup20ToRow(${p.id})" class="px-2 py-1 rounded-lg bg-amber-300 hover:bg-amber-200 text-amber-950 text-[10px] font-extrabold whitespace-nowrap shadow-sm" title="นำราคาในช่องนี้มาบวก 20% แล้วปัดเศษขึ้นเป็นหลักร้อย">+20%</button>
                            <button type="button" onclick="updateProductPrices(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-yuyen-emerald hover:bg-yuyen-dark text-white font-bold">บันทึก</button>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" onclick="searchRealProductImage(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold" title="เปิดค้นหารูปสินค้าจริงรุ่นนี้ใน Google">ค้นหารูปจริง</button>
                            <button type="button" onclick="armProductPasteTarget(${p.id})" class="px-2.5 py-1.5 rounded-lg ${activePasteTargetProductId === p.id ? 'bg-amber-300 text-amber-950 ring-2 ring-amber-500 animate-pulse' : 'bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200'} font-bold" title="คลิกปุ่มนี้แล้วกด Ctrl+V เพื่อวางรูปที่ก๊อปปี้มาจากเว็บ">${activePasteTargetProductId === p.id ? 'กด Ctrl+V เลย!' : 'วางรูป Ctrl+V'}</button>
                            <button type="button" onclick="setProductImageUrlPrompt(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-slate-700 border border-emerald-200 font-bold" title="วางลิงก์ URL ของรูปภาพจริง">ลิงก์รูป</button>
                            <button type="button" onclick="cloneProduct(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold" title="คัดลอกแบรนด์ สเปก และรูปจากรุ่นนี้ไปสร้างรุ่นใหม่">คัดลอกรุ่นนี้</button>
                            <button type="button" onclick="editProduct(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 font-bold">แก้ไข</button>
                            <button type="button" onclick="deleteProduct(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">ลบ</button>
                        </div>
                    </div>
                </div>`;
            }).join('') || `<div class="p-8 rounded-2xl bg-white border border-dashed border-emerald-300 text-center space-y-2.5"><div class="text-sm font-extrabold text-yuyen-dark">ยังไม่มีรายการในกลุ่ม "${escapeHtml(getGroupDisplayLabel(activeAdminProdGroup))}"</div><p class="text-xs text-slate-700">กดปุ่มด้านล่างเพื่อเพิ่มสินค้าใหม่ในกลุ่มนี้ได้ทันที</p><button type="button" onclick="switchProductSubTab('add', true)" class="px-4 py-2 rounded-xl bg-yuyen-emerald hover:bg-yuyen-dark text-white text-xs font-extrabold">+ เพิ่มรายการใหม่ในกลุ่ม ${escapeHtml(getGroupDisplayLabel(activeAdminProdGroup))}</button></div>`;

            const allGalFull = [...(appState.projects || []), ...(appState.behind || [])];
            const galFType = (document.getElementById('admin-gal-filter-type') && document.getElementById('admin-gal-filter-type').value) || 'all';
            const galFQ = ((document.getElementById('admin-gal-filter-q') && document.getElementById('admin-gal-filter-q').value) || '').trim().toLowerCase();
            const allGal = allGalFull.filter(g => {
                if (galFType !== 'all' && g.type !== galFType) return false;
                if (galFQ && !(g.title || '').toLowerCase().includes(galFQ) && !(g.loc || '').toLowerCase().includes(galFQ) && !(g.desc || '').toLowerCase().includes(galFQ)) return false;
                return true;
            });
            setText('subtab-gal-total-badge', allGalFull.length);
            const galCountPill = document.getElementById('admin-gal-count-pill');
            if (galCountPill) {
                galCountPill.textContent = allGal.length === allGalFull.length
                    ? `ทั้งหมด ${allGalFull.length} ชุด`
                    : `แสดง ${allGal.length} / ${allGalFull.length} ชุด`;
            }
            document.getElementById('admin-gallery-list').innerHTML = allGal.map(g => {
                const photos = getGalleryPhotos(g);
                const cover = photos[0] ? photos[0].img : g.img;
                return `
                <div class="p-3 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <img src="${safeImgSrc(cover)}" loading="lazy" decoding="async" class="w-12 h-12 rounded-lg object-cover shrink-0">
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="text-[10px] font-bold text-yuyen-emerald">${g.type === 'project' ? 'ผลงาน' : 'ภาพเบื้องหลัง'}</span>
                                <span class="text-[10px] px-1.5 rounded bg-emerald-50 text-yuyen-dark border border-emerald-200 font-semibold">${photos.length} รูป</span>
                            </div>
                            <div class="font-bold text-yuyen-dark truncate">${escapeHtml(g.title)}</div>
                            <div class="text-[10px] text-slate-700 truncate">${escapeHtml(g.loc || '')}</div>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="editGalleryItem(${g.id}, '${g.type}')" class="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 font-bold">แก้ไข</button>
                        <button type="button" onclick="deleteGalleryItem(${g.id}, '${g.type}')" class="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">ลบ</button>
                    </div>
                </div>`;
            }).join('') || '<div class="col-span-full text-center py-8 text-xs text-slate-600">ยังไม่มีรายการผลงาน</div>';

            const clientsListEl = document.getElementById('admin-clients-list');
            const allClients = appState.clients || [];
            setText('subtab-cli-total-badge', allClients.length);
            if (clientsListEl) {
                const cliFQ = ((document.getElementById('admin-client-filter-q') && document.getElementById('admin-client-filter-q').value) || '').trim().toLowerCase();
                const filteredClients = allClients
                    .map((c, idx) => ({ c, idx }))
                    .filter(({ c }) => !cliFQ || (c.name || '').toLowerCase().includes(cliFQ) || (c.type || '').toLowerCase().includes(cliFQ));
                clientsListEl.innerHTML = filteredClients.map(({ c, idx }) => `
                    <div class="p-3 rounded-xl bg-white border border-emerald-200 flex items-center justify-between gap-2.5 text-xs">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-14 h-10 rounded-lg bg-white border border-emerald-100 p-1 flex items-center justify-center shrink-0">
                                <img src="${safeImgSrc(c.img)}" loading="lazy" decoding="async" alt="${escapeHtml(c.name)}" class="max-h-full max-w-full object-contain mix-blend-multiply">
                            </div>
                            <div class="truncate">
                                <div class="font-bold text-yuyen-dark truncate">${escapeHtml(c.name)}</div>
                                <div class="text-[10px] text-slate-700 truncate">${escapeHtml(c.type || '')}</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="moveClient(${idx}, -1)" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark font-bold" title="เลื่อนขึ้น">↑</button>
                            <button type="button" onclick="moveClient(${idx}, 1)" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark font-bold" title="เลื่อนลง">↓</button>
                            <button type="button" onclick="editClient(${c.id})" class="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 font-bold">แก้ไข</button>
                            <button type="button" onclick="deleteClient(${c.id})" class="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">ลบ</button>
                        </div>
                    </div>
                `).join('') || '<div class="col-span-full text-center py-8 text-xs text-slate-600">ยังไม่มีโลโก้ลูกค้า</div>';
            }

            const ratesListEl = document.getElementById('admin-rates-list');
            const cleanGrpLbl = (appState.ratesCleanLabel || defaultState.ratesCleanLabel || 'ล้าง/บำรุงรักษา').trim();
            const instGrpLbl = (appState.ratesInstallLabel || defaultState.ratesInstallLabel || 'ติดตั้ง/ย้าย/เติมน้ำยา').trim();
            const rOrder = (Array.isArray(appState.ratesGroupOrder) && appState.ratesGroupOrder.length >= 2) ? appState.ratesGroupOrder : ['cleaning', 'install'];

            // Sync group dropdown labels in Admin Tab 5
            const rateFilterSel = document.getElementById('admin-rates-filter-grp');
            if (rateFilterSel) {
                const curRf = rateFilterSel.value || 'all';
                rateFilterSel.innerHTML = `<option value="all">แสดงทุกหมวดบริการ</option>`
                    + rOrder.map(g => `<option value="${g}">หมวด: ${escapeHtml(g === 'cleaning' ? cleanGrpLbl : instGrpLbl)}</option>`).join('');
                rateFilterSel.value = curRf;
            }
            const newRateGrpSel = document.getElementById('new-rate-group');
            if (newRateGrpSel) {
                const curNg = newRateGrpSel.value || rOrder[0];
                newRateGrpSel.innerHTML = rOrder.map(g => `<option value="${g}">หมวด: ${escapeHtml(g === 'cleaning' ? cleanGrpLbl : instGrpLbl)}</option>`).join('');
                newRateGrpSel.value = (curNg === 'cleaning' || curNg === 'install') ? curNg : rOrder[0];
            }

            const allRatesFull = [];
            rOrder.forEach(gKey => {
                const srcArr = gKey === 'cleaning' ? (appState.ratesCleaning || []) : (appState.ratesInstall || []);
                const gLbl = gKey === 'cleaning' ? cleanGrpLbl : instGrpLbl;
                srcArr.forEach((r, posIdx) => {
                    allRatesFull.push({ ...r, grp: gKey, grpLabel: gLbl, posInGrp: posIdx + 1, totalInGrp: srcArr.length });
                });
            });

            setText('subtab-rates-badge', allRatesFull.length);
            if (ratesListEl) {
                const rateFGrp = (document.getElementById('admin-rates-filter-grp') && document.getElementById('admin-rates-filter-grp').value) || 'all';
                const rateFQ = ((document.getElementById('admin-rates-filter-q') && document.getElementById('admin-rates-filter-q').value) || '').trim().toLowerCase();
                const allRates = allRatesFull.filter(r => {
                    if (rateFGrp !== 'all' && r.grp !== rateFGrp) return false;
                    if (rateFQ && !(r.title || '').toLowerCase().includes(rateFQ) && !(r.desc || '').toLowerCase().includes(rateFQ) && !(r.unit || '').toLowerCase().includes(rateFQ)) return false;
                    return true;
                });

                ratesListEl.innerHTML = allRates.map(r => `
                    <div draggable="true"
                         data-rate-id="${r.id}"
                         data-rate-grp="${r.grp}"
                         ondragstart="onRateDragStart(event, ${r.id}, '${r.grp}')"
                         ondragover="onRateDragOver(event, ${r.id}, '${r.grp}')"
                         ondragleave="onRateDragLeave(event)"
                         ondrop="onRateDrop(event, ${r.id}, '${r.grp}')"
                         ondragend="onRateDragEnd(event)"
                         class="rate-admin-row p-3 rounded-2xl bg-emerald-50/45 border border-emerald-200 hover:border-yuyen-emerald/75 transition-all space-y-2.5 text-xs shadow-sm">
                        <!-- Top Row: Drag Handle + Order Jump + Full Readable Title & Description Inputs -->
                        <div class="flex items-start gap-2.5 min-w-0">
                            <div class="drag-grip-handle flex flex-col items-center justify-center px-1.5 py-2 rounded-xl bg-white hover:bg-yuyen-lime/40 border border-emerald-200 text-yuyen-emerald select-none shrink-0" title="ลากเมาส์ค้างแล้วปล่อยเพื่อเรียงลำดับก่อน-หลัง (ลากข้ามหมวดได้)">
                                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="9" cy="5" r="1.8"/><circle cx="15" cy="5" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="19" r="1.8"/><circle cx="15" cy="19" r="1.8"/></svg>
                                <span class="text-[9px] font-extrabold leading-none mt-0.5">ลาก</span>
                            </div>
                            <div class="flex flex-col items-center shrink-0" title="พิมพ์เลขลำดับภายในหมวดนี้ (1 ถึง ${r.totalInGrp}) แล้วกด Enter เพื่อย้ายตำแหน่งทันที">
                                <span class="text-[9px] font-bold text-slate-600">ลำดับ</span>
                                <input type="number" min="1" max="${r.totalInGrp}" value="${r.posInGrp}"
                                       draggable="false"
                                       onmousedown="event.stopPropagation()"
                                       onchange="jumpRateOrder(${r.id}, '${r.grp}', this.value)"
                                       class="w-11 text-center rounded-lg border border-emerald-300 bg-white py-1 text-xs font-extrabold text-yuyen-dark focus:border-yuyen-primary focus:outline-none">
                            </div>
                            <div class="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 min-w-0">
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-700 mb-0.5">ชื่อหัวข้อรายการบริการ</label>
                                    <input id="edit-rate-title-${r.id}" type="text" draggable="false" onmousedown="event.stopPropagation()" value="${(r.title||'').replace(/"/g,'&quot;')}" class="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-yuyen-dark focus:outline-none focus:border-yuyen-primary">
                                </div>
                                <div>
                                    <label class="block text-[10px] font-bold text-slate-700 mb-0.5">รายละเอียดย่อย</label>
                                    <input id="edit-rate-desc-${r.id}" type="text" draggable="false" onmousedown="event.stopPropagation()" value="${(r.desc||'').replace(/"/g,'&quot;')}" class="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-yuyen-primary">
                                </div>
                            </div>
                        </div>

                        <!-- Bottom Toolbar: Move Top + Group Selector + Unit + Save & Delete -->
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/70">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <button type="button" onclick="jumpRateOrder(${r.id}, '${r.grp}', 1)" ${r.posInGrp === 1 ? 'disabled' : ''} class="px-2.5 h-7 rounded-lg bg-white hover:bg-emerald-100 disabled:opacity-35 border border-emerald-200 text-yuyen-dark text-[11px] font-extrabold" title="ย้ายขึ้นลำดับแรกสุดของหมวดนี้">⤒ บนสุด</button>
                                <label class="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 ml-1">หมวด:
                                    <select id="edit-rate-grp-${r.id}" draggable="false" onmousedown="event.stopPropagation()" onchange="quickMoveRateGroup(${r.id}, '${r.grp}', this.value)" class="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-bold text-yuyen-emerald focus:outline-none focus:border-yuyen-primary" title="เปลี่ยนหมวดบริการได้ทันที">
                                        <option value="cleaning" ${r.grp === 'cleaning' ? 'selected' : ''}>${escapeHtml(cleanGrpLbl)}</option>
                                        <option value="install" ${r.grp === 'install' ? 'selected' : ''}>${escapeHtml(instGrpLbl)}</option>
                                    </select>
                                </label>
                                <label class="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 ml-1">หน่วย:
                                    <input id="edit-rate-unit-${r.id}" type="text" draggable="false" onmousedown="event.stopPropagation()" value="${(r.unit||'').replace(/"/g,'&quot;')}" placeholder="หน่วยนับ" class="w-20 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-bold text-yuyen-dark text-center focus:outline-none focus:border-yuyen-primary">
                                </label>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <button type="button" onclick="updateRateItem(${r.id}, '${r.grp}')" class="px-3.5 py-1.5 rounded-lg bg-yuyen-emerald hover:bg-yuyen-dark text-white font-extrabold shadow-sm">บันทึก</button>
                                <button type="button" onclick="deleteRateItem(${r.id}, '${r.grp}')" class="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold">ลบ</button>
                            </div>
                        </div>
                    </div>
                `).join('') || '<div class="text-center py-6 text-xs text-slate-600">ไม่พบรายการบริการที่ตรงกับเงื่อนไข</div>';
            }

            const newsListEl = document.getElementById('admin-news-list');
            const allNewsFull = appState.news || [];
            setText('subtab-news-badge', allNewsFull.length);
            if (newsListEl) {
                const newsFQ = ((document.getElementById('admin-news-filter-q') && document.getElementById('admin-news-filter-q').value) || '').trim().toLowerCase();
                const filteredNews = allNewsFull.filter(n => !newsFQ || (n.title || '').toLowerCase().includes(newsFQ) || (n.cat || '').toLowerCase().includes(newsFQ) || (n.desc || '').toLowerCase().includes(newsFQ));
                newsListEl.innerHTML = filteredNews.map((n, nIdx) => {
                    const detailLen = (n.content || '').trim().length;
                    const realIdx = allNewsFull.findIndex(x => x.id === n.id);
                    return `
                    <div draggable="true"
                         ondragstart="onNewsDragStart(event, ${n.id})"
                         ondragover="onRateDragOver(event, ${n.id}, 'news')"
                         ondragleave="onRateDragLeave(event)"
                         ondrop="onNewsDrop(event, ${n.id})"
                         ondragend="onRateDragEnd(event)"
                         class="rate-admin-row p-3 rounded-xl bg-white border border-emerald-200 hover:border-yuyen-emerald/75 flex items-center justify-between gap-3 text-xs transition-all">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="drag-grip-handle px-1 py-1.5 rounded-lg bg-emerald-50 hover:bg-yuyen-lime/40 border border-emerald-200 text-yuyen-emerald text-[10px] font-extrabold select-none shrink-0" title="ลากเพื่อสลับลำดับบทความ">⋮⋮</div>
                            <span class="text-[10px] font-extrabold text-yuyen-dark bg-emerald-50 border border-emerald-200 rounded-md px-1.5 py-0.5 shrink-0">#${realIdx + 1}</span>
                            <img src="${safeImgSrc(n.img)}" loading="lazy" decoding="async" draggable="false" class="w-12 h-12 rounded-lg object-cover shrink-0">
                            <div class="min-w-0">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <span class="text-[10px] font-bold text-yuyen-emerald">${escapeHtml(n.cat || 'ข่าวสาร')}</span>
                                    ${detailLen > 0 ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-yuyen-emerald border border-emerald-200">บทความเต็ม (${detailLen.toLocaleString()} ตัวอักษร)</span>` : '<span class="text-[10px] text-slate-600">เฉพาะสรุปสั้น</span>'}
                                </div>
                                <div class="font-bold text-yuyen-dark truncate">${escapeHtml(n.title)}</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="editNewsItem(${n.id})" class="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 font-bold">แก้ไข</button>
                            <button type="button" onclick="deleteNewsItem(${n.id})" class="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">ลบ</button>
                        </div>
                    </div>`;
                }).join('') || '<div class="col-span-full text-center py-6 text-xs text-slate-600">ยังไม่มีข่าวสาร</div>';
            }

            setVal('cfg-rates-sec-badge', appState.ratesSectionBadge || defaultState.ratesSectionBadge);
            setVal('cfg-rates-sec-title', appState.ratesSectionTitle || defaultState.ratesSectionTitle);
            setVal('cfg-rates-sec-sub', appState.ratesSectionSubtitle || defaultState.ratesSectionSubtitle);
            setVal('cfg-rates-clean-title', appState.ratesCleanTitle || defaultState.ratesCleanTitle);
            setVal('cfg-rates-clean-sub', appState.ratesCleanSub || defaultState.ratesCleanSub);
            setVal('cfg-rates-clean-label', appState.ratesCleanLabel || defaultState.ratesCleanLabel);
            setVal('cfg-rates-clean-badge', appState.ratesCleanBadge || defaultState.ratesCleanBadge);
            setVal('cfg-rates-install-title', appState.ratesInstallTitle || defaultState.ratesInstallTitle);
            setVal('cfg-rates-install-sub', appState.ratesInstallSub || defaultState.ratesInstallSub);
            setVal('cfg-rates-install-label', appState.ratesInstallLabel || defaultState.ratesInstallLabel);
            setVal('cfg-rates-install-badge', appState.ratesInstallBadge || defaultState.ratesInstallBadge);
            setVal('cfg-rates-note-text', appState.ratesNoteText || defaultState.ratesNoteText);
            setVal('cfg-rates-survey-btn', appState.ratesSurveyBtn || defaultState.ratesSurveyBtn);
            const ordStatEl = document.getElementById('cfg-rates-order-status');
            if (ordStatEl) {
                const firstName = rOrder[0] === 'cleaning'
                    ? (appState.ratesCleanTitle || defaultState.ratesCleanTitle)
                    : (appState.ratesInstallTitle || defaultState.ratesInstallTitle);
                const secondName = rOrder[0] === 'cleaning'
                    ? (appState.ratesInstallTitle || defaultState.ratesInstallTitle)
                    : (appState.ratesCleanTitle || defaultState.ratesCleanTitle);
                ordStatEl.textContent = `ลำดับปัจจุบัน: 1) ${firstName}  →  2) ${secondName}`;
            }

            const srvListEl = document.getElementById('admin-services-list');
            const srvsAll = appState.services || defaultState.services;
            setText('subtab-services-badge', srvsAll.length);
            if (srvListEl) {
                const srvs = srvsAll;
                srvListEl.innerHTML = srvs.map((s, idx) => `
                    <div draggable="true"
                         ondragstart="onServiceCardDragStart(event, ${s.id})"
                         ondragover="onRateDragOver(event, ${s.id}, 'srv')"
                         ondragleave="onRateDragLeave(event)"
                         ondrop="onServiceCardDrop(event, ${s.id})"
                         ondragend="onRateDragEnd(event)"
                         class="rate-admin-row p-3 rounded-xl bg-white border border-emerald-200 hover:border-yuyen-emerald/75 flex items-center justify-between gap-2.5 text-xs transition-all">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="drag-grip-handle px-1 py-1.5 rounded-lg bg-emerald-50 hover:bg-yuyen-lime/40 border border-emerald-200 text-yuyen-emerald text-[10px] font-extrabold select-none shrink-0" title="ลากเพื่อสลับลำดับการ์ดบริการ">⋮⋮</div>
                            <span class="text-[10px] font-extrabold text-yuyen-dark bg-emerald-50 border border-emerald-200 rounded-md px-1.5 py-0.5 shrink-0">#${idx + 1}</span>
                            <img src="${safeImgSrc(s.img)}" loading="lazy" decoding="async" draggable="false" class="w-12 h-12 rounded-lg object-cover shrink-0">
                            <div class="min-w-0">
                                <div class="text-[10px] font-bold text-yuyen-emerald truncate">${escapeHtml(s.badge || 'บริการหลัก')}</div>
                                <div class="font-bold text-yuyen-dark truncate">${escapeHtml(s.title)}</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="moveServiceCard(${idx}, -1)" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark font-bold" title="เลื่อนขึ้น">↑</button>
                            <button type="button" onclick="moveServiceCard(${idx}, 1)" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark font-bold" title="เลื่อนลง">↓</button>
                            <button type="button" onclick="editServiceCard(${s.id})" class="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 font-bold">แก้ไข</button>
                            <button type="button" onclick="deleteServiceCard(${s.id})" class="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold">ลบ</button>
                        </div>
                    </div>
                `).join('') || '<div class="col-span-full text-center py-6 text-xs text-slate-600">ยังไม่มีการ์ดบริการ</div>';
            }
        }

        function updateProductPrices(id) {
            const prod = appState.products.find(p => p.id === id);
            if (!prod) return;
            prod.unitPrice = parseInt(document.getElementById('edit-unit-' + id).value) || 0;
            prod.installPrice = prod.unitPrice;
            saveState();
            showToast('อัปเดตราคาเฉพาะเครื่องเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function moveProductInBrand(id, dir) {
            const curIdx = appState.products.findIndex(p => p.id === id);
            if (curIdx === -1) return;
            const curGrp = getProductGroup(appState.products[curIdx]);
            const curBrand = String(appState.products[curIdx].brand || '').trim().toLowerCase();
            const sameBrandIndices = [];
            appState.products.forEach((p, i) => {
                if (getProductGroup(p) !== curGrp) return;
                if (curGrp !== 'ac' || String(p.brand || '').trim().toLowerCase() === curBrand) sameBrandIndices.push(i);
            });
            const pos = sameBrandIndices.indexOf(curIdx);
            const targetPos = pos + dir;
            if (targetPos < 0 || targetPos >= sameBrandIndices.length) return;
            const swapIdx = sameBrandIndices[targetPos];
            const tmp = appState.products[curIdx];
            appState.products[curIdx] = appState.products[swapIdx];
            appState.products[swapIdx] = tmp;
            saveState();
            renderAdminLists();
        }

        /* ==================== PRODUCT DRAG & DROP + ORDER JUMP + QUICK AUTO-SORT (V.3.09) ==================== */
        let draggedProductId = null;
        let draggedProductDropPos = 'before';

        function onProductDragStart(e, id) {
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
            if (['INPUT', 'SELECT', 'TEXTAREA', 'OPTION'].includes(tag)) {
                e.preventDefault();
                return;
            }
            draggedProductId = id;
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', String(id)); } catch (err) {}
            if (e.currentTarget) e.currentTarget.classList.add('prod-row-dragging');
        }

        function onProductDragOver(e, targetId) {
            if (draggedProductId === null || draggedProductId === targetId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const row = e.currentTarget;
            if (!row) return;
            const rect = row.getBoundingClientRect();
            const isAfter = (e.clientY - rect.top) > (rect.height / 2);
            draggedProductDropPos = isAfter ? 'after' : 'before';
            row.classList.toggle('prod-row-drop-after', isAfter);
            row.classList.toggle('prod-row-drop-before', !isAfter);
        }

        function onProductDragLeave(e) {
            if (e.currentTarget) {
                e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            }
        }

        function onProductDrop(e, targetId) {
            e.preventDefault();
            if (e.currentTarget) {
                e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            }
            const srcId = draggedProductId !== null ? draggedProductId : Number(e.dataTransfer.getData('text/plain'));
            draggedProductId = null;
            if (!srcId || srcId === targetId) return;

            const srcIdx = appState.products.findIndex(p => p.id === srcId);
            const tgtIdx = appState.products.findIndex(p => p.id === targetId);
            if (srcIdx === -1 || tgtIdx === -1) return;

            const srcGrp = getProductGroup(appState.products[srcIdx]);
            const tgtGrp = getProductGroup(appState.products[tgtIdx]);
            if (srcGrp !== tgtGrp) return;
            if (srcGrp === 'ac') {
                const srcBrand = String(appState.products[srcIdx].brand || '').trim().toLowerCase();
                const tgtBrand = String(appState.products[tgtIdx].brand || '').trim().toLowerCase();
                if (srcBrand !== tgtBrand) {
                    showToast('เครื่องปรับอากาศจะจัดกลุ่มตามลำดับแบรนด์ (#1, #2...) ครับ\n\n• หากต้องการสลับลำดับรุ่น: ลากวางภายในแบรนด์เดียวกันได้ทันที\n• หากต้องการสลับลำดับแบรนด์ก่อน-หลัง: ลากชิปแบรนด์ที่แท็บ "ยี่ห้อ & หมวดหมู่" ได้เลยครับ', 'success', 6500);
                    renderAdminLists();
                    return;
                }
            }

            const [moved] = appState.products.splice(srcIdx, 1);
            let newTgtIdx = appState.products.findIndex(p => p.id === targetId);
            if (newTgtIdx === -1) {
                appState.products.push(moved);
            } else {
                const insertAt = draggedProductDropPos === 'after' ? newTgtIdx + 1 : newTgtIdx;
                appState.products.splice(insertAt, 0, moved);
            }
            saveState();
            renderProducts();
            renderAdminLists();
        }

        function onProductDragEnd(e) {
            draggedProductId = null;
            document.querySelectorAll('.prod-admin-row').forEach(el => {
                el.classList.remove('prod-row-dragging', 'prod-row-drop-before', 'prod-row-drop-after');
            });
        }

        function jumpProductOrderInBrand(id, desiredPosRaw) {
            const curIdx = appState.products.findIndex(p => p.id === id);
            if (curIdx === -1) return;
            const curBrand = String(appState.products[curIdx].brand || '').trim().toLowerCase();
            const sameBrandIndices = [];
            appState.products.forEach((p, i) => {
                if (String(p.brand || '').trim().toLowerCase() === curBrand) sameBrandIndices.push(i);
            });
            if (sameBrandIndices.length <= 1) return;

            let desiredPos = parseInt(desiredPosRaw, 10);
            if (isNaN(desiredPos)) { renderAdminLists(); return; }
            desiredPos = Math.max(1, Math.min(sameBrandIndices.length, desiredPos));

            const brandItems = sameBrandIndices.map(i => appState.products[i]);
            const curLocalIdx = sameBrandIndices.indexOf(curIdx);
            if (curLocalIdx === -1 || curLocalIdx === desiredPos - 1) {
                renderAdminLists();
                return;
            }
            const [picked] = brandItems.splice(curLocalIdx, 1);
            brandItems.splice(desiredPos - 1, 0, picked);
            sameBrandIndices.forEach((globalIdx, localI) => {
                appState.products[globalIdx] = brandItems[localI];
            });
            saveState();
            renderProducts();
            renderAdminLists();
        }

        function quickSortProductsInBrands(mode) {
            const filterBrand = (document.getElementById('admin-prod-filter-brand') && document.getElementById('admin-prod-filter-brand').value) || 'all';
            const catOrderMap = {};
            getCategoriesForGroup(activeAdminProdGroup).forEach((c, i) => { catOrderMap[c.id] = i; });

            const brandGroups = {};
            appState.products.forEach((p, i) => {
                if (getProductGroup(p) !== activeAdminProdGroup) return;
                const bk = activeAdminProdGroup === 'ac' ? String(p.brand || '').trim().toLowerCase() : '__all__';
                if (activeAdminProdGroup === 'ac' && filterBrand !== 'all' && bk !== filterBrand.trim().toLowerCase()) return;
                if (!brandGroups[bk]) brandGroups[bk] = [];
                brandGroups[bk].push(i);
            });

            Object.values(brandGroups).forEach(indices => {
                const items = indices.map(i => appState.products[i]);
                items.sort((a, b) => {
                    const btuA = parseInt(a.btu) || 0, btuB = parseInt(b.btu) || 0;
                    const prA = parseInt(a.unitPrice) || 0, prB = parseInt(b.unitPrice) || 0;
                    if (mode === 'btu_asc') return btuA - btuB || prA - prB;
                    if (mode === 'btu_desc') return btuB - btuA || prB - prA;
                    if (mode === 'price_asc') return prA - prB || btuA - btuB;
                    if (mode === 'price_desc') return prB - prA || btuB - btuA;
                    if (mode === 'cat_btu') {
                        const cA = catOrderMap[normalizeCategoryId(a.cat)] ?? 999;
                        const cB = catOrderMap[normalizeCategoryId(b.cat)] ?? 999;
                        return cA - cB || btuA - btuB || prA - prB;
                    }
                    return 0;
                });
                indices.forEach((globalIdx, localI) => {
                    appState.products[globalIdx] = items[localI];
                });
            });

            saveState();
            renderProducts();
            renderAdminLists();
            const labelMap = {
                btu_asc: 'เรียงตามขนาด BTU (น้อย → มาก)',
                btu_desc: 'เรียงตามขนาด BTU (มาก → น้อย)',
                price_asc: 'เรียงตามราคา (ถูก → แพง)',
                price_desc: 'เรียงตามราคา (แพง → ถูก)',
                cat_btu: 'เรียงตามชนิดแอร์ + ขนาด BTU'
            };
            showToast(`จัดลำดับสินค้าเรียบร้อยแล้ว (${labelMap[mode] || mode}) ครับ`, 'success', 4200);
        }

        function getRateGroupList(grp) {
            if (grp === 'cleaning') return appState.ratesCleaning;
            if (grp === 'accessories') {
                if (!Array.isArray(appState.ratesAccessories)) appState.ratesAccessories = [];
                return appState.ratesAccessories;
            }
            return appState.ratesInstall;
        }

        function adminAddRate(e) {
            e.preventDefault();
            const grp = document.getElementById('new-rate-group').value;
            const item = {
                id: Date.now(),
                title: document.getElementById('new-rate-title').value.trim(),
                desc: document.getElementById('new-rate-desc').value.trim(),
                unit: (document.getElementById('new-rate-unit').value || '').trim() || 'รายการ',
                price: 0
            };
            getRateGroupList(grp).push(item);
            saveState();
            renderAdminLists();
            e.target.reset();
            if (document.getElementById('new-rate-unit')) document.getElementById('new-rate-unit').value = 'เครื่อง';
            showToast('เพิ่มรายการบริการใหม่เรียบร้อยแล้วครับ', 'success', 4200);
            switchRatesInnerMode('list');
        }

        function updateRateItem(id, grp) {
            const list = getRateGroupList(grp);
            const idx = list.findIndex(x => x.id === id);
            if (idx === -1) return;
            const r = list[idx];
            r.title = (document.getElementById('edit-rate-title-' + id) ? document.getElementById('edit-rate-title-' + id).value.trim() : '') || r.title;
            r.desc = document.getElementById('edit-rate-desc-' + id) ? document.getElementById('edit-rate-desc-' + id).value.trim() : (r.desc || '');
            const uEl = document.getElementById('edit-rate-unit-' + id);
            if (uEl) r.unit = uEl.value.trim() || 'รายการ';
            r.price = 0;

            const grpEl = document.getElementById('edit-rate-grp-' + id);
            const targetGrp = (grpEl && grpEl.value) ? grpEl.value : grp;
            if (targetGrp !== grp) {
                list.splice(idx, 1);
                getRateGroupList(targetGrp).push(r);
            }
            saveState();
            renderServiceRates();
            renderAdminLists();
            showToast('บันทึกรายการบริการเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function quickMoveRateGroup(id, fromGrp, toGrp) {
            if (!toGrp || fromGrp === toGrp) return;
            const srcList = getRateGroupList(fromGrp);
            const idx = srcList.findIndex(x => x.id === id);
            if (idx === -1) return;
            const item = srcList[idx];
            // Preserve any unsaved text edits in the row before moving!
            const tEl = document.getElementById('edit-rate-title-' + id);
            const dEl = document.getElementById('edit-rate-desc-' + id);
            const uEl = document.getElementById('edit-rate-unit-' + id);
            if (tEl && tEl.value.trim()) item.title = tEl.value.trim();
            if (dEl) item.desc = dEl.value.trim();
            if (uEl && uEl.value.trim()) item.unit = uEl.value.trim();
            srcList.splice(idx, 1);
            getRateGroupList(toGrp).push(item);
            saveState();
            renderServiceRates();
            renderAdminLists();
        }

        function jumpRateOrder(id, grp, desiredPosRaw) {
            const list = getRateGroupList(grp);
            const curIdx = list.findIndex(x => x.id === id);
            if (curIdx === -1 || list.length <= 1) return;
            let desiredPos = parseInt(desiredPosRaw, 10);
            if (isNaN(desiredPos)) { renderAdminLists(); return; }
            desiredPos = Math.max(1, Math.min(list.length, desiredPos));
            if (desiredPos - 1 === curIdx) { renderAdminLists(); return; }
            const [picked] = list.splice(curIdx, 1);
            list.splice(desiredPos - 1, 0, picked);
            saveState();
            renderServiceRates();
            renderAdminLists();
        }

        /* ==================== DRAG & DROP ENGINE FOR SERVICE RATES, NEWS & HOMEPAGE SERVICES (V.4.06) ==================== */
        let draggedRateMeta = null;
        let draggedRateDropPos = 'before';
        let draggedNewsId = null;
        let draggedServiceCardId = null;

        function onRateDragStart(e, id, grp) {
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
            if (['INPUT', 'SELECT', 'TEXTAREA', 'OPTION'].includes(tag)) {
                e.preventDefault();
                return;
            }
            draggedRateMeta = { id, grp };
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', `${grp}:${id}`); } catch (err) {}
            if (e.currentTarget) e.currentTarget.classList.add('prod-row-dragging');
        }

        function onRateDragOver(e, targetId, targetGrp) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const row = e.currentTarget;
            if (!row) return;
            const rect = row.getBoundingClientRect();
            const isAfter = (e.clientY - rect.top) > (rect.height / 2);
            draggedRateDropPos = isAfter ? 'after' : 'before';
            row.classList.toggle('prod-row-drop-after', isAfter);
            row.classList.toggle('prod-row-drop-before', !isAfter);
        }

        function onRateDragLeave(e) {
            if (e.currentTarget) {
                e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            }
        }

        function onRateDrop(e, targetId, targetGrp) {
            e.preventDefault();
            if (e.currentTarget) {
                e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            }
            const meta = draggedRateMeta;
            draggedRateMeta = null;
            if (!meta || (meta.id === targetId && meta.grp === targetGrp)) return;

            const srcList = getRateGroupList(meta.grp);
            const srcIdx = srcList.findIndex(x => x.id === meta.id);
            if (srcIdx === -1) return;

            // Preserve any unsaved text in dragged row before moving
            const item = srcList[srcIdx];
            const tEl = document.getElementById('edit-rate-title-' + meta.id);
            const dEl = document.getElementById('edit-rate-desc-' + meta.id);
            const uEl = document.getElementById('edit-rate-unit-' + meta.id);
            if (tEl && tEl.value.trim()) item.title = tEl.value.trim();
            if (dEl) item.desc = dEl.value.trim();
            if (uEl && uEl.value.trim()) item.unit = uEl.value.trim();

            srcList.splice(srcIdx, 1);
            const tgtList = getRateGroupList(targetGrp);
            const tgtIdx = tgtList.findIndex(x => x.id === targetId);
            if (tgtIdx === -1) {
                tgtList.push(item);
            } else {
                const insertAt = draggedRateDropPos === 'after' ? tgtIdx + 1 : tgtIdx;
                tgtList.splice(insertAt, 0, item);
            }
            saveState();
            renderServiceRates();
            renderAdminLists();
        }

        function onRateDragEnd(e) {
            draggedRateMeta = null;
            draggedNewsId = null;
            draggedServiceCardId = null;
            document.querySelectorAll('.rate-admin-row').forEach(el => {
                el.classList.remove('prod-row-dragging', 'prod-row-drop-before', 'prod-row-drop-after');
            });
        }

        function onNewsDragStart(e, id) {
            draggedNewsId = id;
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', String(id)); } catch (err) {}
            if (e.currentTarget) e.currentTarget.classList.add('prod-row-dragging');
        }

        function onNewsDrop(e, targetId) {
            e.preventDefault();
            if (e.currentTarget) e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            const srcId = draggedNewsId;
            draggedNewsId = null;
            if (!srcId || srcId === targetId) return;
            const list = appState.news || [];
            const srcIdx = list.findIndex(x => x.id === srcId);
            if (srcIdx === -1) return;
            const [moved] = list.splice(srcIdx, 1);
            const tgtIdx = list.findIndex(x => x.id === targetId);
            if (tgtIdx === -1) list.push(moved);
            else list.splice(draggedRateDropPos === 'after' ? tgtIdx + 1 : tgtIdx, 0, moved);
            saveState();
            renderNews();
            renderAdminLists();
        }

        function onServiceCardDragStart(e, id) {
            draggedServiceCardId = id;
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', String(id)); } catch (err) {}
            if (e.currentTarget) e.currentTarget.classList.add('prod-row-dragging');
        }

        function onServiceCardDrop(e, targetId) {
            e.preventDefault();
            if (e.currentTarget) e.currentTarget.classList.remove('prod-row-drop-before', 'prod-row-drop-after');
            const srcId = draggedServiceCardId;
            draggedServiceCardId = null;
            if (!srcId || srcId === targetId) return;
            const list = appState.services || [];
            const srcIdx = list.findIndex(x => x.id === srcId);
            if (srcIdx === -1) return;
            const [moved] = list.splice(srcIdx, 1);
            const tgtIdx = list.findIndex(x => x.id === targetId);
            if (tgtIdx === -1) list.push(moved);
            else list.splice(draggedRateDropPos === 'after' ? tgtIdx + 1 : tgtIdx, 0, moved);
            saveState();
            renderServicesGrid();
            renderAdminLists();
        }

        async function deleteRateItem(id, grp) {
            if (!(await showConfirmModal('ต้องการลบรายการนี้หรือไม่?'))) return;
            if (grp === 'cleaning') appState.ratesCleaning = appState.ratesCleaning.filter(x => x.id !== id);
            else if (grp === 'accessories') appState.ratesAccessories = (appState.ratesAccessories || []).filter(x => x.id !== id);
            else appState.ratesInstall = appState.ratesInstall.filter(x => x.id !== id);
            saveState();
            renderAdminLists();
        }

        async function resetDefaultRates() {
            if (!(await showConfirmModal('คืนค่ารายการบริการ หัวข้อ และลำดับหมวดทั้งหมดกลับเป็นค่าเริ่มต้น?'))) return;
            appState.ratesCleaning = JSON.parse(JSON.stringify(defaultState.ratesCleaning));
            appState.ratesInstall = JSON.parse(JSON.stringify(defaultState.ratesInstall));
            appState.ratesAccessories = JSON.parse(JSON.stringify(defaultState.ratesAccessories));
            ['ratesSectionBadge','ratesSectionTitle','ratesSectionSubtitle','ratesCleanTitle','ratesCleanSub','ratesCleanLabel','ratesCleanBadge','ratesInstallTitle','ratesInstallSub','ratesInstallLabel','ratesInstallBadge','ratesNoteText','ratesSurveyBtn'].forEach(k => {
                appState[k] = defaultState[k];
            });
            appState.ratesGroupOrder = JSON.parse(JSON.stringify(defaultState.ratesGroupOrder));
            saveState();
            renderServiceRates();
            renderAdminLists();
        }

        function getThaiShortDate() {
            try {
                return new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
            } catch (e) {
                return '';
            }
        }

        async function adminAddNews(e) {
            e.preventDefault();
            const editIdRaw = (document.getElementById('edit-news-id').value || '').trim();
            const fileInput = document.getElementById('new-news-file');
            const cat = document.getElementById('new-news-cat').value.trim();
            const dateVal = (document.getElementById('new-news-date').value || '').trim() || getThaiShortDate();
            const title = document.getElementById('new-news-title').value.trim();
            const desc = document.getElementById('new-news-desc').value.trim();
            const content = (document.getElementById('new-news-content').value || '').trim();

            if (editIdRaw) {
                const editId = Number(editIdRaw);
                const idx = appState.news.findIndex(n => n.id === editId);
                if (idx !== -1) {
                    let imgData = appState.news[idx].img;
                    if (fileInput.files[0]) imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'smart', autoSmoothBg: true, quality: 0.94 });
                    appState.news[idx] = {
                        ...appState.news[idx],
                        cat,
                        date: dateVal,
                        title,
                        desc,
                        content,
                        img: imgData
                    };
                }
                cancelEditNews();
                saveState();
                renderAdminLists();
                showToast('บันทึกการแก้ไขบทความเรียบร้อยแล้วครับ', 'success', 4200);
                return;
            }

            let imgData = 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80';
            if (fileInput.files[0]) imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'smart', autoSmoothBg: true, quality: 0.94 });
            appState.news.unshift({
                id: Date.now(),
                cat,
                date: dateVal,
                title,
                desc,
                content,
                img: imgData
            });
            saveState();
            renderAdminLists();
            e.target.reset();
            showToast('เพิ่มบทความข่าวสารเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function editNewsItem(id) {
            const item = (appState.news || []).find(n => n.id === id);
            if (!item) return;
            document.getElementById('edit-news-id').value = item.id;
            document.getElementById('new-news-cat').value = item.cat || '';
            document.getElementById('new-news-date').value = item.date || '';
            document.getElementById('new-news-title').value = item.title || '';
            document.getElementById('new-news-desc').value = item.desc || '';
            document.getElementById('new-news-content').value = item.content || '';
            document.getElementById('new-news-file').value = '';
            const hd = document.getElementById('news-form-heading');
            if (hd) hd.textContent = 'แก้ไขบทความ: ' + (item.title || '');
            document.getElementById('news-submit-btn').textContent = 'บันทึกการแก้ไขบทความ';
            document.getElementById('news-cancel-edit-btn').classList.remove('hidden');
            openCmsEditorModalFor('news', item.title || 'แก้ไขบทความข่าวสาร');
        }

        function cancelEditNews() {
            const form = document.getElementById('admin-news-form');
            if (form) form.reset();
            const eid = document.getElementById('edit-news-id');
            if (eid) eid.value = '';
            const hd = document.getElementById('news-form-heading');
            if (hd) hd.textContent = 'เพิ่มบทความข่าวสาร / เกร็ดความรู้ใหม่';
            const btn = document.getElementById('news-submit-btn');
            if (btn) btn.textContent = '+ เพิ่มบทความข่าวสาร';
            const cancelBtn = document.getElementById('news-cancel-edit-btn');
            if (cancelBtn) cancelBtn.classList.add('hidden');
            if (activeCmsModalFormKey === 'news') returnAllCmsFormsToSlots();
        }

        async function deleteNewsItem(id) {
            if (!(await showConfirmModal('ต้องการลบบทความข่าวสารนี้หรือไม่?'))) return;
            appState.news = appState.news.filter(n => n.id !== id);
            saveState();
            renderAdminLists();
        }

        async function resetDefaultNews() {
            if (!(await showConfirmModal('คืนค่าบทความข่าวสารเริ่มต้น?'))) return;
            appState.news = JSON.parse(JSON.stringify(defaultState.news));
            saveState();
            renderAdminLists();
        }

        function markAllInquiriesRead() {
            appState.inquiries.forEach(i => i.unread = false);
            saveState();
            renderAdminLists();
            sendCloudInboxAction('mark_all_read');
        }

        async function deleteInquiry(id) {
            if (!(await showConfirmModal('ต้องการลบข้อความติดต่อนี้หรือไม่?'))) return;
            appState.inquiries = appState.inquiries.filter(i => String(i.id) !== String(id));
            saveState();
            renderAdminLists();
            sendCloudInboxAction('delete', { id: String(id) });
        }

        /* ==================== UNIVERSAL ULTRA-HD & SMOOTH THEME-BLEND IMAGE ENGINE (V.3.05) ==================== */
        let _webpEncodeSupported = null;
        function supportsWebpEncode() {
            if (_webpEncodeSupported !== null) return _webpEncodeSupported;
            try {
                const c = document.createElement('canvas');
                c.width = 2; c.height = 2;
                const u = c.toDataURL('image/webp', 0.9);
                _webpEncodeSupported = u.startsWith('data:image/webp');
            } catch (e) {
                _webpEncodeSupported = false;
            }
            return _webpEncodeSupported;
        }

        // High-precision multi-step downscale (eliminates aliasing blur when shrinking large HD photos)
        function drawHighQualityScaled(img, maxW) {
            const natW = img.naturalWidth || img.width || 1;
            const natH = img.naturalHeight || img.height || 1;
            const targetScale = Math.min(1, maxW / Math.max(natW, natH));
            const targetW = Math.max(1, Math.round(natW * targetScale));
            const targetH = Math.max(1, Math.round(natH * targetScale));

            let curCanvas = document.createElement('canvas');
            curCanvas.width = natW;
            curCanvas.height = natH;
            let curCtx = curCanvas.getContext('2d', { willReadFrequently: true });
            curCtx.imageSmoothingEnabled = true;
            curCtx.imageSmoothingQuality = 'high';
            curCtx.clearRect(0, 0, natW, natH);
            curCtx.drawImage(img, 0, 0, natW, natH);

            // Step down by 50% increments until close to target size for razor-sharp edges & brand text
            while (curCanvas.width * 0.5 > targetW && curCanvas.height * 0.5 > targetH) {
                const nextCanvas = document.createElement('canvas');
                nextCanvas.width = Math.max(targetW, Math.round(curCanvas.width * 0.5));
                nextCanvas.height = Math.max(targetH, Math.round(curCanvas.height * 0.5));
                const nextCtx = nextCanvas.getContext('2d', { willReadFrequently: true });
                nextCtx.imageSmoothingEnabled = true;
                nextCtx.imageSmoothingQuality = 'high';
                nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
                nextCtx.drawImage(curCanvas, 0, 0, nextCanvas.width, nextCanvas.height);
                curCanvas = nextCanvas;
            }

            if (curCanvas.width !== targetW || curCanvas.height !== targetH) {
                const finalCanvas = document.createElement('canvas');
                finalCanvas.width = targetW;
                finalCanvas.height = targetH;
                const finalCtx = finalCanvas.getContext('2d', { willReadFrequently: true });
                finalCtx.imageSmoothingEnabled = true;
                finalCtx.imageSmoothingQuality = 'high';
                finalCtx.clearRect(0, 0, targetW, targetH);
                finalCtx.drawImage(curCanvas, 0, 0, targetW, targetH);
                curCanvas = finalCanvas;
            }
            return curCanvas;
        }

        // Subtle micro-sharpen (unsharp convolution) to restore crispness after downscaling
        function applyGentleSharpen(ctx, w, h, amount = 0.16) {
            if (amount <= 0 || w * h > 3600000) return;
            try {
                const src = ctx.getImageData(0, 0, w, h);
                const s = src.data;
                const out = ctx.createImageData(w, h);
                const d = out.data;
                const kCenter = 1 + 4 * amount;
                const kEdge = -amount;

                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        const i = (y * w + x) * 4;
                        if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || s[i + 3] < 245) {
                            d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = s[i + 3];
                            continue;
                        }
                        const up = i - w * 4, dn = i + w * 4, lt = i - 4, rt = i + 4;
                        if (s[up + 3] < 245 || s[dn + 3] < 245 || s[lt + 3] < 245 || s[rt + 3] < 245) {
                            d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = s[i + 3];
                            continue;
                        }
                        for (let c = 0; c < 3; c++) {
                            const val = s[i + c] * kCenter + (s[up + c] + s[dn + c] + s[lt + c] + s[rt + c]) * kEdge;
                            d[i + c] = val < 0 ? 0 : (val > 255 ? 255 : Math.round(val));
                        }
                        d[i + 3] = s[i + 3];
                    }
                }
                ctx.putImageData(out, 0, 0);
            } catch (e) {}
        }

        function detectCanvasHasTransparency(d) {
            let transparentPx = 0;
            const step = Math.max(4, Math.floor((d.length / 4) / 2500) * 4);
            for (let i = 3; i < d.length; i += step) {
                if (d[i] < 240) transparentPx++;
                if (transparentPx >= 12) return true;
            }
            return false;
        }

        function trimTransparentCanvas(canvas, padRatio = 0.06) {
            const w = canvas.width, h = canvas.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const d = ctx.getImageData(0, 0, w, h).data;
            let minX = w, minY = h, maxX = -1, maxY = -1;
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    if (d[(y * w + x) * 4 + 3] > 18) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX <= minX || maxY <= minY) return canvas;
            const cw = maxX - minX + 1;
            const ch = maxY - minY + 1;
            if (cw > w * 0.95 && ch > h * 0.95) return canvas;
            const pad = Math.max(6, Math.round(Math.max(cw, ch) * padRatio));
            const out = document.createElement('canvas');
            out.width = cw + pad * 2;
            out.height = ch + pad * 2;
            const octx = out.getContext('2d');
            octx.imageSmoothingEnabled = true;
            octx.imageSmoothingQuality = 'high';
            octx.clearRect(0, 0, out.width, out.height);
            octx.drawImage(canvas, minX, minY, cw, ch, pad, pad, cw, ch);
            return out;
        }

        // Smart edge flood-fill background cleaner for solid BLACK (from old JPEG PNG bug) or solid WHITE/LIGHT-GRAY studio backdrops
        function autoSmoothBackgroundOnCanvas(canvas, mode = 'smart') {
            const w = canvas.width, h = canvas.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const imgData = ctx.getImageData(0, 0, w, h);
            const d = imgData.data;

            // 1. If image ALREADY has real alpha transparency (PNG/WebP), keep it crisp & just trim excess empty border!
            if (detectCanvasHasTransparency(d)) {
                return { canvas: (mode === 'product' || mode === 'logo') ? trimTransparentCanvas(canvas, 0.05) : canvas, isCutout: true };
            }

            if (mode === 'scene' || mode === 'qr') {
                return { canvas, isCutout: false };
            }

            // 2. Sample 16 perimeter points to detect uniform solid background (solid black OR solid white/light gray)
            const pts = [];
            for (let k = 0; k < 4; k++) {
                const fx = Math.min(w - 1, Math.round(((k + 0.5) / 4) * (w - 1)));
                const fy = Math.min(h - 1, Math.round(((k + 0.5) / 4) * (h - 1)));
                pts.push([fx, 1], [fx, Math.max(0, h - 2)], [1, fy], [Math.max(0, w - 2), fy]);
            }

            const samples = pts.map(([sx, sy]) => {
                const idx = (sy * w + sx) * 4;
                const r = d[idx], g = d[idx + 1], b = d[idx + 2];
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                const chroma = Math.max(r, g, b) - Math.min(r, g, b);
                return { r, g, b, lum, chroma };
            });

            // Check A: Solid BLACK / near-black background (fixes PNGs ruined to black by old JPEG encoder!)
            const darkSamples = samples.filter(s => s.lum <= 28 && s.chroma <= 24);
            // Check B: Solid WHITE / off-white / light-gray studio background (standard e-commerce product shots)
            const lightSamples = samples.filter(s => s.lum >= 224 && s.chroma <= 24);

            let bgType = null;
            let bgSamples = null;
            if (darkSamples.length >= 11) {
                bgType = 'dark';
                bgSamples = darkSamples;
            } else if (lightSamples.length >= 12) {
                // Verify all light samples are tightly uniform (not a bright room photo)
                const avgR = lightSamples.reduce((a, s) => a + s.r, 0) / lightSamples.length;
                const avgG = lightSamples.reduce((a, s) => a + s.g, 0) / lightSamples.length;
                const avgB = lightSamples.reduce((a, s) => a + s.b, 0) / lightSamples.length;
                const maxDev = Math.max(...lightSamples.map(s => Math.abs(s.r - avgR) + Math.abs(s.g - avgG) + Math.abs(s.b - avgB)));
                if (maxDev <= 32) {
                    bgType = 'light';
                    bgSamples = lightSamples;
                }
            }

            if (!bgType) {
                return { canvas, isCutout: false };
            }

            const bgR = bgSamples.reduce((a, s) => a + s.r, 0) / bgSamples.length;
            const bgG = bgSamples.reduce((a, s) => a + s.g, 0) / bgSamples.length;
            const bgB = bgSamples.reduce((a, s) => a + s.b, 0) / bgSamples.length;

            // Flood-fill ONLY from outer perimeter so inner white parts of an AC unit are protected!
            const visited = new Uint8Array(w * h);
            const queue = new Int32Array(w * h);
            let head = 0, tail = 0;

            // Dark background has huge contrast against white AC units -> clean generous tolerance.
            // Light background on white AC units -> conservative tight tolerance + soft feather to protect AC casing!
            const tol = bgType === 'dark' ? 36 : (mode === 'logo' ? 38 : 15);
            const feather = bgType === 'dark' ? 84 : (mode === 'logo' ? 68 : 34);

            const pushPt = (x, y) => {
                const p = y * w + x;
                if (!visited[p]) { visited[p] = 1; queue[tail++] = p; }
            };
            for (let x = 0; x < w; x++) { pushPt(x, 0); pushPt(x, h - 1); }
            for (let y = 0; y < h; y++) { pushPt(0, y); pushPt(w - 1, y); }

            let removedCount = 0;
            while (head < tail) {
                const p = queue[head++];
                const idx = p * 4;
                const dr = d[idx] - bgR, dg = d[idx + 1] - bgG, db = d[idx + 2] - bgB;
                const dist = Math.sqrt(dr * dr + dg * dg + db * db);
                if (dist <= tol) {
                    d[idx + 3] = 0;
                    removedCount++;
                    const x = p % w, y = (p / w) | 0;
                    if (x > 0) pushPt(x - 1, y);
                    if (x < w - 1) pushPt(x + 1, y);
                    if (y > 0) pushPt(x, y - 1);
                    if (y < h - 1) pushPt(x, y + 1);
                } else if (dist < feather) {
                    const ratio = (dist - tol) / (feather - tol);
                    d[idx + 3] = Math.round(d[idx + 3] * ratio * ratio);
                    // Decontaminate dark fringe halo on black-background cutouts
                    if (bgType === 'dark' && ratio > 0.15) {
                        const inv = 1 / Math.max(0.35, ratio);
                        d[idx] = Math.min(255, Math.round(d[idx] * inv));
                        d[idx + 1] = Math.min(255, Math.round(d[idx + 1] * inv));
                        d[idx + 2] = Math.min(255, Math.round(d[idx + 2] * inv));
                    }
                }
            }

            // Safety guard: if flood-fill accidentally cleared > 88% of image (e.g., white AC merged seamlessly with pure white bg),
            // abort destructive flood-fill and apply an ultra-smooth radial perimeter feather so the AC stays 100% intact & blends smoothly!
            const removedRatio = removedCount / (w * h);
            if (removedRatio > 0.88 || removedRatio < 0.03) {
                // Reload original pixels from canvas and apply gentle perimeter-only smooth blend for light backgrounds
                if (bgType === 'light' && removedRatio > 0.88) {
                    const orig = ctx.getImageData(0, 0, w, h);
                    const od = orig.data;
                    const edgeX = Math.max(8, Math.round(w * 0.08));
                    const edgeY = Math.max(8, Math.round(h * 0.08));
                    for (let y = 0; y < h; y++) {
                        for (let x = 0; x < w; x++) {
                            const dx = Math.min(x, w - 1 - x);
                            const dy = Math.min(y, h - 1 - y);
                            if (dx < edgeX || dy < edgeY) {
                                const idx = (y * w + x) * 4;
                                const dist = Math.hypot(od[idx] - bgR, od[idx + 1] - bgG, od[idx + 2] - bgB);
                                if (dist < 26) {
                                    const fx = Math.min(1, dx / edgeX);
                                    const fy = Math.min(1, dy / edgeY);
                                    od[idx + 3] = Math.round(255 * Math.min(fx, fy));
                                }
                            }
                        }
                    }
                    ctx.putImageData(orig, 0, 0);
                    return { canvas, isCutout: true };
                }
                return { canvas, isCutout: false };
            }

            ctx.putImageData(imgData, 0, 0);
            const finalCanvas = (mode === 'product' || mode === 'logo') ? trimTransparentCanvas(canvas, 0.05) : canvas;
            return { canvas: finalCanvas, isCutout: true };
        }

        function encodeSharpCanvas(canvas, hasAlpha = false, quality = 0.95) {
            if (hasAlpha) {
                if (supportsWebpEncode()) {
                    const webp = canvas.toDataURL('image/webp', quality);
                    if (webp && webp.startsWith('data:image/webp')) return webp;
                }
                return canvas.toDataURL('image/png');
            }
            if (supportsWebpEncode()) {
                const webp = canvas.toDataURL('image/webp', quality);
                if (webp && webp.startsWith('data:image/webp')) return webp;
            }
            return canvas.toDataURL('image/jpeg', quality);
        }

        function processLoadedImage(img, options = {}) {
            const maxW = options.maxW || 1600;
            const mode = options.mode || 'product'; // 'product' | 'logo' | 'scene' | 'qr' | 'smart'
            const autoSmoothBg = options.autoSmoothBg !== false;
            const quality = options.quality || 0.95;

            const natW = img.naturalWidth || img.width || 1;
            let canvas = drawHighQualityScaled(img, maxW);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });

            // Apply gentle sharpening when image was downscaled or is a product/logo
            if (mode !== 'qr' && (natW > canvas.width * 1.15 || mode === 'product')) {
                applyGentleSharpen(ctx, canvas.width, canvas.height, 0.14);
            }

            let isCutout = false;
            if (autoSmoothBg) {
                const res = autoSmoothBackgroundOnCanvas(canvas, mode);
                canvas = res.canvas;
                isCutout = res.isCutout;
            } else {
                const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
                isCutout = detectCanvasHasTransparency(d);
            }

            // If opaque JPEG fallback would ever happen on a non-transparent cutout, preserve alpha via WebP/PNG
            return encodeSharpCanvas(canvas, isCutout, quality);
        }

        function processImageDataUrl(dataUrl, options = {}) {
            return new Promise((resolve) => {
                if (!dataUrl || String(dataUrl).startsWith('data:image/svg')) return resolve(dataUrl);
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => {
                    try {
                        resolve(processLoadedImage(img, options));
                    } catch (e) {
                        resolve(dataUrl);
                    }
                };
                img.onerror = () => resolve(dataUrl);
                img.src = dataUrl;
            });
        }

        function resizeImageFile(file, maxW = 1600, options = {}) {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = new Image();
                    img.onload = () => {
                        try {
                            const opts = Object.assign({ maxW, mode: 'smart', autoSmoothBg: true, quality: 0.95 }, options);
                            resolve(processLoadedImage(img, opts));
                        } catch (err) {
                            resolve(e.target.result);
                        }
                    };
                    img.onerror = () => resolve(e.target.result);
                    img.src = e.target.result;
                };
                reader.readAsDataURL(file);
            });
        }

        async function smoothAllExistingProductImages(silent = false) {
            const btn = document.getElementById('btn-smooth-all-prod-imgs');
            if (btn && !silent) btn.textContent = 'กำลังปรับภาพ...';
            const list = appState.products || [];
            let fixed = 0;
            for (let i = 0; i < list.length; i++) {
                const src = String(list[i].img || '');
                // Process all uploaded base64 raster images (especially PNGs turned black JPEG by V.3.04 or solid-bg cutouts)
                if (src.startsWith('data:image/') && !src.startsWith('data:image/svg')) {
                    const next = await processImageDataUrl(src, { maxW: 1600, mode: 'product', autoSmoothBg: true, quality: 0.95 });
                    if (next && next !== src) {
                        list[i].img = next;
                        fixed++;
                    }
                }
            }
            appState.autoSmoothedProductsV305 = true;
            if (fixed > 0) {
                saveState();
                renderProducts();
                renderAdminLists();
            }
            if (btn && !silent) btn.textContent = 'ปรับภาพคมชัด + พื้นหลังเนียน (ทุกรูป)';
            if (!silent) {
                showToast(fixed > 0
                    ? `ปรับภาพคมชัดและลบพื้นหลังดำ/ขาวให้เนียนกลืนกับธีมเว็บเรียบร้อยแล้ว ${fixed} รายการครับ!`
                    : 'รูปสินค้าที่อัปโหลดทั้งหมดมีพื้นหลังเนียนกลืนกับธีมเว็บอยู่แล้วครับ', 'warning', 4200);
            }
        }

        async function uploadHeroImage(e) {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;
            if (!Array.isArray(appState.heroSlides)) appState.heroSlides = JSON.parse(JSON.stringify(defaultState.heroSlides));
            for (const file of files) {
                const imgData = await resizeImageFile(file, 2400, { mode: 'scene', autoSmoothBg: false, quality: 0.94 });
                appState.heroSlides.push({
                    id: Date.now() + Math.floor(Math.random() * 10000),
                    img: imgData,
                    label: file.name || 'ภาพสไลด์ Hero'
                });
            }
            e.target.value = '';
            saveState();
            renderAdminLists();
            showToast(`เพิ่มภาพเข้าสไลด์พื้นหลัง Hero เรียบร้อยแล้วจำนวน ${files.length} ภาพครับ`, 'success', 4200);
        }

        async function resetDefaultHero() {
            if (!(await showConfirmModal('ต้องการคืนค่าชุดภาพสไลด์ Hero กลับเป็นค่าเริ่มต้นหรือไม่?'))) return;
            appState.heroBg = '';
            appState.heroSlides = JSON.parse(JSON.stringify(defaultState.heroSlides));
            appState.heroSlideInterval = defaultState.heroSlideInterval;
            activeHeroSlideIdx = 0;
            saveState();
            populateContentEditorForm();
            renderAdminLists();
            showToast('คืนค่าชุดภาพสไลด์ Hero เริ่มต้นเรียบร้อยแล้วครับ', 'success', 4200);
        }

        async function uploadCustomLogo(e) {
            if (!e.target.files[0]) return;
            appState.customLogo = await resizeImageFile(e.target.files[0], 900, { mode: 'logo', autoSmoothBg: true, quality: 0.96 });
            saveState();
            showToast('อัปเดตโลโก้บริษัทเรียบร้อยแล้ว', 'success', 4200);
        }

        function resetDefaultLogo() {
            appState.customLogo = '';
            saveState();
            showToast('คืนค่าโลโก้ YS มาตรฐานเรียบร้อยแล้ว', 'success', 4200);
        }

        async function uploadLineQR(e) {
            if (!e.target.files[0]) return;
            appState.lineQr = await resizeImageFile(e.target.files[0], 900, { mode: 'qr', autoSmoothBg: false, quality: 0.98 });
            saveState();
            showToast('อัปเดตภาพ LINE QR Code เรียบร้อยแล้วครับ', 'success', 4200);
        }

        function saveSocialConfig() {
            const fb = (document.getElementById('cfg-fb-url').value || '').trim();
            const lineVal = (document.getElementById('cfg-line-url').value || '').trim();
            if (fb) appState.fbUrl = fb;
            if (lineVal) {
                const normalized = lineVal.startsWith('http') ? lineVal : ('https://line.me/ti/p/~' + lineVal.replace(/^@/, ''));
                appState.lineUrl = normalized;
                appState.lineQr = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(normalized);
            }
            saveState();
            showToast('บันทึกลิงก์ Facebook และอัปเดต LINE QR Code เรียบร้อยแล้วครับ', 'success', 4200);
        }

        function resetDefaultLineQR() {
            appState.lineUrl = defaultState.lineUrl;
            appState.lineQr = defaultState.lineQr;
            saveState();
            populateContentEditorForm();
            showToast('คืนค่า LINE QR Code เริ่มต้นเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function saveCompanyConfig() {
            appState.phone = document.getElementById('cfg-phone').value.trim() || appState.phone;
            appState.taxId = document.getElementById('cfg-tax').value.trim() || appState.taxId;
            saveState();
            showToast('บันทึกข้อมูลบริษัทเรียบร้อยแล้ว', 'success', 4200);
        }

        function setVal(id, val) {
            const el = document.getElementById(id);
            if (el) el.value = val !== undefined && val !== null ? val : '';
        }

        function getVal(id, fallback = '') {
            const el = document.getElementById(id);
            return el ? el.value.trim() : fallback;
        }

        function populateContentEditorForm() {
            const st = appState.trustStats || defaultState.trustStats;
            [0, 1, 2].forEach(i => {
                setVal(`cfg-trust${i+1}-val`, (st[i] && st[i].val) || '');
                setVal(`cfg-trust${i+1}-title`, (st[i] && st[i].title) || '');
                setVal(`cfg-trust${i+1}-sub`, (st[i] && st[i].sub) || '');
            });
            setVal('cfg-trust-quote', appState.trustQuote);

            setVal('cfg-hero-badge', appState.heroBadge);
            setVal('cfg-hero-title1', appState.heroTitle1);
            setVal('cfg-hero-title2', appState.heroTitle2);
            setVal('cfg-hero-desc', appState.heroDesc);
            setVal('cfg-hero-slogan1', appState.heroSlogan1);
            setVal('cfg-hero-slogan2', appState.heroSlogan2);

            const feats = appState.features || defaultState.features;
            [0, 1, 2, 3].forEach(i => {
                setVal(`cfg-feat${i+1}-title`, (feats[i] && feats[i].title) || '');
                setVal(`cfg-feat${i+1}-sub`, (feats[i] && feats[i].sub) || '');
            });

            setVal('cfg-company-name', appState.companyName);
            setVal('cfg-company-full', appState.companyFullName);
            setVal('cfg-slogan-th', appState.sloganTh);
            setVal('cfg-slogan-en', appState.sloganEn);
            setVal('cfg-address-short', appState.address);
            setVal('cfg-address-full', appState.fullAddress);
            setVal('cfg-tax-main', appState.taxId);
            setVal('cfg-contact-person', appState.contactPerson);
            setVal('cfg-phone-main', appState.phone);
            setVal('cfg-phone-alt', appState.phoneAlt);
            setVal('cfg-email', appState.email);
            const pay = getPaymentState();
            setVal('cfg-pay-bank', pay.bankName);
            setVal('cfg-pay-branch', pay.accountTypeBranch);
            setVal('cfg-pay-name', pay.accountName);
            setVal('cfg-pay-number', pay.accountNumber);
            setVal('cfg-pay-note', pay.note);

            // Tab 3 & Tab 7 fields
            setVal('cfg-fb-url', appState.fbUrl);
            setVal('cfg-line-url', appState.lineUrl);
            setVal('cfg-phone', appState.phone);
            setVal('cfg-tax', appState.taxId);
            setVal('cfg-marquee-speed', appState.marqueeSpeed || '28s');
            setVal('cfg-hero-interval', String(appState.heroSlideInterval !== undefined ? appState.heroSlideInterval : 6000));
            const auth = getStoredAuth();
            setVal('cfg-admin-user', auth.user || 'admin');
            setVal('cfg-admin-pass', '');
            const qrPrev = document.getElementById('admin-line-qr-preview');
            if (qrPrev) qrPrev.src = appState.lineQr || defaultState.lineQr;
        }

        function saveAllSiteContent() {
            appState.trustStats = [0, 1, 2].map(i => ({
                val: getVal(`cfg-trust${i+1}-val`, defaultState.trustStats[i].val) || defaultState.trustStats[i].val,
                title: getVal(`cfg-trust${i+1}-title`, defaultState.trustStats[i].title) || defaultState.trustStats[i].title,
                sub: getVal(`cfg-trust${i+1}-sub`, defaultState.trustStats[i].sub)
            }));
            appState.migratedWarrantyV10 = true;
            appState.trustQuote = getVal('cfg-trust-quote', appState.trustQuote) || appState.trustQuote;

            appState.heroBadge = getVal('cfg-hero-badge', appState.heroBadge);
            appState.heroTitle1 = getVal('cfg-hero-title1', appState.heroTitle1);
            appState.heroTitle2 = getVal('cfg-hero-title2', appState.heroTitle2);
            appState.heroDesc = getVal('cfg-hero-desc', appState.heroDesc);
            appState.heroSlogan1 = getVal('cfg-hero-slogan1', appState.heroSlogan1);
            appState.heroSlogan2 = getVal('cfg-hero-slogan2', appState.heroSlogan2);

            appState.features = [0, 1, 2, 3].map(i => ({
                title: getVal(`cfg-feat${i+1}-title`, defaultState.features[i].title),
                sub: getVal(`cfg-feat${i+1}-sub`, defaultState.features[i].sub)
            }));

            appState.companyName = getVal('cfg-company-name', appState.companyName) || appState.companyName;
            appState.companyFullName = getVal('cfg-company-full', appState.companyFullName) || appState.companyFullName;
            appState.sloganTh = getVal('cfg-slogan-th', appState.sloganTh);
            appState.sloganEn = getVal('cfg-slogan-en', appState.sloganEn);
            appState.address = getVal('cfg-address-short', appState.address);
            appState.fullAddress = getVal('cfg-address-full', appState.fullAddress);
            appState.taxId = getVal('cfg-tax-main', appState.taxId) || appState.taxId;
            appState.contactPerson = getVal('cfg-contact-person', appState.contactPerson);
            appState.phone = getVal('cfg-phone-main', appState.phone) || appState.phone;
            appState.phoneAlt = getVal('cfg-phone-alt', appState.phoneAlt);
            appState.email = getVal('cfg-email', appState.email);
            const curPay = getPaymentState();
            appState.payment = {
                ...curPay,
                bankName: getVal('cfg-pay-bank', curPay.bankName) || curPay.bankName,
                accountTypeBranch: getVal('cfg-pay-branch', curPay.accountTypeBranch) || curPay.accountTypeBranch,
                accountName: getVal('cfg-pay-name', curPay.accountName) || curPay.accountName,
                accountNumber: getVal('cfg-pay-number', curPay.accountNumber) || curPay.accountNumber,
                note: getVal('cfg-pay-note', curPay.note)
            };

            saveState();
            populateContentEditorForm();
            showToast('บันทึกข้อความหน้าแรก สถิติการรับประกัน และข้อมูลบริษัททั้งหมดเรียบร้อยแล้วครับ', 'success', 4200);
        }

        async function resetDefaultSiteContent() {
            if (!(await showConfirmModal('ต้องการคืนค่าข้อความหน้าแรก สถิติ และข้อมูลบริษัทกลับเป็นค่าเริ่มต้นหรือไม่?'))) return;
            const keys = ['companyName','companyFullName','address','fullAddress','taxId','phone','phoneAlt','contactPerson','email','sloganTh','sloganEn','heroBadge','heroTitle1','heroTitle2','heroDesc','heroSlogan1','heroSlogan2','trustQuote'];
            keys.forEach(k => { appState[k] = defaultState[k]; });
            appState.features = JSON.parse(JSON.stringify(defaultState.features));
            appState.trustStats = JSON.parse(JSON.stringify(defaultState.trustStats));
            appState.migratedWarrantyV10 = true;
            saveState();
            populateContentEditorForm();
            showToast('คืนค่าข้อความเริ่มต้นเรียบร้อยแล้วครับ', 'success', 4200);
        }

        /* ==================== SMART PRESET DROPDOWNS & QUICK SPEC CHIPS ENGINE (V.3.06) ==================== */
        const STANDARD_BTU_PRESETS = [
            { val: '9000', label: '9,000 BTU (ห้องเล็ก 9–14 ตร.ม.)' },
            { val: '12000', label: '12,000 BTU (ห้อง 14–18 ตร.ม.)' },
            { val: '13000', label: '13,000 BTU (ห้อง 15–20 ตร.ม.)' },
            { val: '15000', label: '15,000 BTU (ห้อง 18–22 ตร.ม.)' },
            { val: '18000', label: '18,000 BTU (ห้อง 20–28 ตร.ม.)' },
            { val: '20000', label: '20,000 BTU (ห้อง 24–30 ตร.ม.)' },
            { val: '24000', label: '24,000 BTU (ห้อง 28–36 ตร.ม.)' },
            { val: '25000', label: '25,000 BTU (ห้อง 30–38 ตร.ม.)' },
            { val: '30000', label: '30,000 BTU (ห้องใหญ่ 36–45 ตร.ม.)' },
            { val: '36000', label: '36,000 BTU (พาณิชย์/ออฟฟิศ)' },
            { val: '40000', label: '40,000 BTU (พาณิชย์/ออฟฟิศ)' },
            { val: '42000', label: '42,000 BTU (พาณิชย์/ออฟฟิศ)' },
            { val: '48000', label: '48,000 BTU (พาณิชย์/ห้องโถง)' },
            { val: '60000', label: '60,000 BTU (พาณิชย์ขนาดใหญ่)' },
            { val: '0', label: '0 — อะไหล่แท้ / เครื่องฟอกอากาศ' }
        ];

        const STANDARD_BADGE_PRESETS = [
            'ประหยัดไฟเบอร์ 5',
            'ประหยัดไฟเบอร์ 5 ★',
            'ประหยัดไฟเบอร์ 5 ★★',
            'ประหยัดไฟเบอร์ 5 ★★★',
            'ประหยัดไฟเบอร์ 5 ★★★★★',
            'Inverter เบอร์ 5',
            'Wi-Fi Built-in',
            'กรองฝุ่น PM2.5',
            'คอยล์ทองแดงแท้ทนทาน',
            'Jet Flow ส่งลมไกล',
            'สินค้าขายดี',
            'รุ่นใหม่ล่าสุด',
            'รับประกันคอมฯ 10 ปี',
            'รับประกันคอมฯ 5 ปี',
            'อะไหล่แท้ศูนย์'
        ];

        const STANDARD_SPEC_PRESETS = [
            'Inverter • เบอร์ 5 • น้ำยา R32',
            'Inverter • น้ำยา R32 • ประกันตัวเครื่อง+คอมฯ 5 ปี',
            'Inverter • น้ำยา R32 • ประกันคอมฯ 10 ปี อะไหล่ 5 ปี',
            'Wi-Fi Built-in • ฟอก PM2.5 • ประกันคอมฯ 10 ปี',
            'SEER สูง • คอยล์ทองแดงแท้ • เสียงเงียบ',
            'ไฟ 220V • เบอร์ 5 • กระจายลม 360°',
            'ไฟ 380V • งานอาคารสำนักงาน • เบอร์ 5',
            'Fixed Speed • ไฟ 220V • คอยล์กันสนิม',
            'ห้องไม่เกิน 23 ตร.ม. • HEPA 99.97%',
            'ห้องไม่เกิน 41 ตร.ม. • HEPA + PM2.5',
            'ห้องไม่เกิน 60 ตร.ม. • CADR สูง • PM2.5',
            'อะไหล่แท้ศูนย์ • พร้อมบริการเปลี่ยนหน้างาน'
        ];

        const SPEC_QUICK_CHIPS = [
            'Inverter',
            'Fixed Speed',
            'น้ำยา R32',
            'เบอร์ 5',
            'คอยล์ทองแดงแท้',
            'กรองฝุ่น PM2.5',
            'Wi-Fi Built-in',
            'เสียงเงียบ',
            'ส่งลมไกล',
            'ไฟ 220V',
            'ไฟ 380V',
            'ประกันคอมฯ 5 ปี',
            'ประกันคอมฯ 10 ปี',
            'ประกันอะไหล่ 5 ปี',
            'มอก.'
        ];

        const STANDARD_DETAILS_PRESETS = [
            {
                label: 'แอร์ติดผนัง Inverter มาตรฐาน',
                text: '• เครื่องปรับอากาศระบบ Inverter ประหยัดไฟเบอร์ 5 ใช้น้ำยา R32 เป็นมิตรต่อสิ่งแวดล้อม\n• ราคาหน้าเว็บเป็นราคาเฉพาะตัวเครื่อง (งานติดตั้งประเมินตามสภาพหน้างานจริง)\n• รับประกันงานติดตั้งโดยทีมช่างบริษัท 1 ปีเต็ม และรับประกันศูนย์แท้ทุกชิ้นส่วน\n• สามารถออกใบกำกับภาษีเต็มรูปแบบได้ทั้งบุคคลธรรมดาและนิติบุคคล'
            },
            {
                label: 'แอร์เชิงพาณิชย์ (สี่ทิศทาง / แขวน / ท่อลม)',
                text: '• เหมาะสำหรับอาคารสำนักงาน โชว์รูม ร้านค้า คลินิก และโรงงาน\n• ทีมวิศวกรพร้อมเข้าสำรวจหน้างานและคำนวณภาระความเย็น (Cooling Load) ฟรี\n• ราคาหน้าเว็บเป็นราคาเฉพาะเครื่อง (งานท่อน้ำยา ท่อน้ำทิ้ง และไฟฟ้าประเมินตามแบบจริง)\n• ออกใบกำกับภาษีและเอกสารงานโครงการครบถ้วน'
            },
            {
                label: 'เครื่องฟอกอากาศ HEPA / PM2.5',
                text: '• แผ่นกรอง HEPA ดักจับฝุ่น PM2.5 และสารก่อภูมิแพ้ขนาดเล็กได้ถึง 99.97%\n• ทำงานเงียบ เหมาะสำหรับห้องนอน ห้องทำงาน และคลินิก\n• สินค้าของแท้รับประกันศูนย์ไทย พร้อมออกใบกำกับภาษีได้'
            },
            {
                label: 'อะไหล่แท้ศูนย์ & อุปกรณ์ติดตั้ง',
                text: '• อะไหล่แท้มาตรฐานศูนย์บริการ พร้อมทีมช่างตรวจเช็กและเปลี่ยนให้ถึงหน้างาน\n• กรุณาแจ้งรหัสตัวเครื่อง (Model No.) เพื่อยืนยันรุ่นอะไหล่ที่ตรงกันก่อนสั่งซื้อ'
            }
        ];

        const STANDARD_UNIT_PRESETS = ['เครื่อง', 'ชุด', 'จุด', 'ครั้ง', 'งาน', 'เมตร', 'ระบบ', 'โครงการ'];
        const STANDARD_NEWS_CATS = ['โปรโมชั่น', 'คู่มือแอร์', 'เกร็ดความรู้', 'ประหยัดพลังงาน', 'ข่าวสารบริษัท', 'งานระบบวิศวกรรม'];
        const STANDARD_GAL_LOCS = [
            'ติดตั้งแอร์บ้านและคอนโด — กรุงเทพฯ และปริมณฑล',
            'ติดตั้งแอร์สำนักงาน / ออฟฟิศ — ระบบสี่ทิศทาง & แขวนใต้ฝ้า',
            'งานระบบปรับอากาศ VRV / VRF & Chiller — อาคารพาณิชย์',
            'งานล้างและบำรุงรักษารายปี (PM) — โรงงานและอาคารสำนักงาน',
            'งานรื้อถอนและย้ายจุดติดตั้ง M&E — ครบวงจร',
            'งานระบบไฟฟ้าและสุขาภิบาล — มาตรฐานวิศวกรรม'
        ];
        const STANDARD_CLIENT_TYPES = [
            'ศูนย์การค้า & รีเทล',
            'อาคารสำนักงาน',
            'โรงงานอุตสาหกรรม',
            'โรงพยาบาล & คลินิก',
            'สุขภาพ & เวลเนส',
            'โรงแรม & รีสอร์ท',
            'ที่อยู่อาศัย & คอนโด',
            'ร้านอาหาร & คาเฟ่',
            'สถาบันการศึกษา',
            'หน่วยงานราชการ',
            'คลังสินค้า & โลจิสติกส์'
        ];

        function applyPresetToInput(selectEl, targetInputId) {
            if (!selectEl) return;
            const val = selectEl.value;
            if (val === '') return;
            const inp = document.getElementById(targetInputId);
            if (inp) {
                inp.value = val;
                inp.focus();
                inp.dispatchEvent(new Event('input', { bubbles: true }));
            }
            selectEl.value = '';
        }

        function appendSpecChip(chipText) {
            const inp = document.getElementById('new-prod-spec');
            if (!inp) return;
            const cur = (inp.value || '').trim();
            if (!cur) {
                inp.value = chipText;
            } else {
                const parts = cur.split(/\s*[•|\/,]\s*/).map(s => s.trim().toLowerCase());
                if (parts.includes(chipText.toLowerCase())) return;
                inp.value = cur + ' • ' + chipText;
            }
            inp.focus();
        }

        function buildGroupedSelectOptions(placeholder, usedItems, standardItems, formatUsedLabel = null) {
            const usedSet = new Set();
            const cleanUsed = [];
            (usedItems || []).forEach(v => {
                const s = String(v === undefined || v === null ? '' : v).trim();
                if (!s || usedSet.has(s)) return;
                usedSet.add(s);
                cleanUsed.push(s);
            });
            let htmlOut = `<option value="">${escapeHtml(placeholder)}</option>`;
            if (cleanUsed.length > 0) {
                htmlOut += `<optgroup label="ค่าที่เคยใช้ในระบบ (เลือกซ้ำทันที)">`;
                cleanUsed.forEach(s => {
                    const lbl = formatUsedLabel ? formatUsedLabel(s) : s;
                    htmlOut += `<option value="${escapeHtml(s)}">${escapeHtml(lbl)}</option>`;
                });
                htmlOut += `</optgroup>`;
            }
            const cleanStd = (standardItems || []).filter(item => {
                const val = typeof item === 'object' ? String(item.val) : String(item);
                return !usedSet.has(val);
            });
            if (cleanStd.length > 0) {
                htmlOut += `<optgroup label="ค่ามาตรฐานแนะนำ">`;
                cleanStd.forEach(item => {
                    const val = typeof item === 'object' ? String(item.val) : String(item);
                    const lbl = typeof item === 'object' ? String(item.label) : String(item);
                    htmlOut += `<option value="${escapeHtml(val)}">${escapeHtml(lbl)}</option>`;
                });
                htmlOut += `</optgroup>`;
            }
            return htmlOut;
        }

        function populateAllAdminPresetDropdowns() {
            const prods = appState.products || [];

            // 1. BTU preset dropdown (existing product BTUs + standard HVAC BTUs)
            const btuSel = document.getElementById('new-prod-btu-preset');
            if (btuSel) {
                const usedBtus = [...new Set(prods.map(p => parseInt(p.btu) || 0))].sort((a, b) => a - b).map(String);
                btuSel.innerHTML = buildGroupedSelectOptions(
                    'เลือก BTU...',
                    usedBtus,
                    STANDARD_BTU_PRESETS,
                    (v) => v === '0' ? '0 — อะไหล่ / เครื่องฟอกอากาศ' : Number(v).toLocaleString() + ' BTU'
                );
            }

            // 2. Product Badge / Short Note preset dropdown
            const badgeSel = document.getElementById('new-prod-badge-preset');
            if (badgeSel) {
                const usedBadges = prods.map(p => (p.badge || '').trim()).filter(Boolean);
                badgeSel.innerHTML = buildGroupedSelectOptions('เลือกจากป้ายที่เคยใช้ / ป้ายมาตรฐาน...', usedBadges, STANDARD_BADGE_PRESETS);
            }

            // 3. Product Spec preset dropdown
            const specSel = document.getElementById('new-prod-spec-preset');
            if (specSel) {
                const usedSpecs = prods.map(p => (p.spec || '').trim()).filter(Boolean);
                specSel.innerHTML = buildGroupedSelectOptions('เลือกสเปกที่เคยใช้ / เทมเพลตสำเร็จรูป...', usedSpecs, STANDARD_SPEC_PRESETS);
            }

            // 4. Clickable Quick Spec Chips
            const chipsWrap = document.getElementById('prod-spec-quick-chips');
            if (chipsWrap) {
                chipsWrap.innerHTML = SPEC_QUICK_CHIPS.map(ch => `
                    <button type="button" onclick="appendSpecChip('${escapeHtml(ch).replace(/'/g, "\\'")}')" class="px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-yuyen-lime/60 border border-emerald-200 text-[10px] font-bold text-yuyen-dark transition-colors">+ ${escapeHtml(ch)}</button>
                `).join('');
            }

            // 5. Full Details / Notes preset dropdown
            const detSel = document.getElementById('new-prod-details-preset');
            if (detSel) {
                const usedDetails = prods.map(p => (p.details || '').trim()).filter(Boolean);
                let out = '<option value="">เลือกเทมเพลตคุณสมบัติ/หมายเหตุสำเร็จรูป...</option>';
                if (usedDetails.length > 0) {
                    const uniq = [...new Set(usedDetails)];
                    out += '<optgroup label="หมายเหตุที่เคยบันทึกไว้">';
                    uniq.forEach(txt => {
                        const shortLbl = txt.replace(/\s+/g, ' ').slice(0, 52) + (txt.length > 52 ? '...' : '');
                        out += `<option value="${escapeHtml(txt)}">${escapeHtml(shortLbl)}</option>`;
                    });
                    out += '</optgroup>';
                }
                out += '<optgroup label="เทมเพลตมาตรฐานแนะนำ">';
                STANDARD_DETAILS_PRESETS.forEach(t => {
                    out += `<option value="${escapeHtml(t.text)}">${escapeHtml(t.label)}</option>`;
                });
                out += '</optgroup>';
                detSel.innerHTML = out;
            }

            // 6. Admin Product List Quick Filter dropdowns (Scoped to activeAdminProdGroup!)
            const admBrandF = document.getElementById('admin-prod-filter-brand');
            if (admBrandF) {
                const cur = admBrandF.value || 'all';
                const grpBrands = getBrandsForGroup(activeAdminProdGroup);
                admBrandF.classList.toggle('hidden', activeAdminProdGroup !== 'ac' && grpBrands.length === 0);
                admBrandF.innerHTML = '<option value="all">กรองทุกแบรนด์</option>' +
                    grpBrands.map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');
                if (cur === 'all' || grpBrands.includes(cur)) admBrandF.value = cur;
            }
            const admCatF = document.getElementById('admin-prod-filter-cat');
            if (admCatF) {
                const cur = admCatF.value || 'all';
                const grpCats = getCategoriesForGroup(activeAdminProdGroup);
                admCatF.innerHTML = '<option value="all">กรองทุกหมวดหมู่</option>' +
                    grpCats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`).join('');
                if (cur === 'all' || grpCats.some(c => c.id === cur)) admCatF.value = cur;
            }

            // 7. Service Rate Units preset dropdown
            const unitSel = document.getElementById('new-rate-unit-preset');
            if (unitSel) {
                const usedUnits = [...(appState.ratesCleaning || []), ...(appState.ratesInstall || [])].map(r => (r.unit || '').trim()).filter(Boolean);
                unitSel.innerHTML = buildGroupedSelectOptions('หน่วย...', usedUnits, STANDARD_UNIT_PRESETS);
            }

            // 8. News Category preset dropdown
            const newsCatSel = document.getElementById('new-news-cat-preset');
            if (newsCatSel) {
                const usedNewsCats = (appState.news || []).map(n => (n.cat || '').trim()).filter(Boolean);
                newsCatSel.innerHTML = buildGroupedSelectOptions('หมวด...', usedNewsCats, STANDARD_NEWS_CATS);
            }

            // 9. Projects / Behind Scope-Location preset dropdown
            const galLocSel = document.getElementById('new-gal-loc-preset');
            if (galLocSel) {
                const usedLocs = [...(appState.projects || []), ...(appState.behind || [])].map(g => (g.loc || '').trim()).filter(Boolean);
                galLocSel.innerHTML = buildGroupedSelectOptions('เลือกขอบเขต...', usedLocs, STANDARD_GAL_LOCS);
            }

            // 10. Client Business Type preset dropdown
            const cliTypeSel = document.getElementById('new-client-type-preset');
            if (cliTypeSel) {
                const usedTypes = (appState.clients || []).map(c => (c.type || '').trim()).filter(Boolean);
                cliTypeSel.innerHTML = buildGroupedSelectOptions('เลือกประเภท...', usedTypes, STANDARD_CLIENT_TYPES);
            }
        }

        function setProdFormPreview(imgSrc, labelText = 'รูปภาพสินค้าปัจจุบัน') {
            const wrap = document.getElementById('prod-form-img-preview-wrap');
            const img = document.getElementById('prod-form-img-preview');
            const lbl = document.getElementById('prod-form-img-preview-label');
            if (!wrap || !img) return;
            if (imgSrc) {
                img.src = imgSrc;
                if (lbl) lbl.textContent = labelText;
                wrap.classList.remove('hidden');
            } else {
                img.src = '';
                wrap.classList.add('hidden');
            }
        }

        async function previewSelectedProdFormFile(e) {
            const file = e.target && e.target.files && e.target.files[0];
            if (!file) return;
            const autoSmooth = document.getElementById('new-prod-auto-smooth') ? document.getElementById('new-prod-auto-smooth').checked : true;
            const previewUrl = await resizeImageFile(file, 1600, { mode: 'product', autoSmoothBg: autoSmooth });
            pendingFormPastedImage = previewUrl;
            setProdFormPreview(previewUrl, 'ตัวอย่างรูปภาพใหม่ (ปรับคมชัด HD + พื้นหลังเนียนแล้ว ✓)');
        }

        function previewProdFormUrl(val) {
            const u = String(val || '').trim();
            if (u.startsWith('http://') || u.startsWith('https://')) {
                setProdFormPreview(u, 'ตัวอย่างรูปจากลิงก์ URL');
            }
        }

        function toggleExistingProductImagePicker() {
            const panel = document.getElementById('existing-img-picker-panel');
            if (!panel) return;
            const willOpen = panel.classList.contains('hidden');
            panel.classList.toggle('hidden', !willOpen);
            if (willOpen) {
                const inp = document.getElementById('existing-img-picker-search');
                if (inp) inp.value = '';
                renderExistingProductImagePicker();
            }
        }

        function renderExistingProductImagePicker() {
            const grid = document.getElementById('existing-img-picker-grid');
            if (!grid) return;
            const q = ((document.getElementById('existing-img-picker-search') && document.getElementById('existing-img-picker-search').value) || '').trim().toLowerCase();
            const sameCatOnly = document.getElementById('existing-img-picker-same-cat') ? document.getElementById('existing-img-picker-same-cat').checked : true;
            const formCat = normalizeCategoryId(document.getElementById('new-prod-cat') ? document.getElementById('new-prod-cat').value : '');
            const seen = new Set();
            const items = [];
            (appState.products || []).forEach(p => {
                const src = String(p.img || '').trim();
                if (!src || seen.has(src)) return;
                if (sameCatOnly && formCat && normalizeCategoryId(p.cat) !== formCat) return;
                const hay = `${p.name || ''} ${p.brand || ''} ${getCategoryLabel(p.cat || '')}`.toLowerCase();
                if (q && !hay.includes(q)) return;
                seen.add(src);
                items.push(p);
            });
            if (items.length === 0) {
                grid.innerHTML = sameCatOnly
                    ? `<div class="col-span-full text-center py-4 text-[11px] text-slate-700 space-y-1.5"><div>ยังไม่มีรูปในหมวด "${escapeHtml(getCategoryLabel(formCat))}"</div><button type="button" onclick="document.getElementById('existing-img-picker-same-cat').checked=false;renderExistingProductImagePicker();" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-yuyen-dark font-bold hover:bg-emerald-50">แสดงรูปจากทุกหมวด</button></div>`
                    : '<div class="col-span-full text-center py-4 text-[11px] text-slate-600">ไม่พบรูปเดิมที่ตรงกับคำค้นหา</div>';
                return;
            }
            grid.innerHTML = items.map(p => `
                <button type="button" onclick="selectExistingProductImage(${p.id})" class="p-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 hover:border-yuyen-emerald text-left transition-all flex flex-col gap-1 group" title="คลิกเพื่อใช้รูปของ ${escapeHtml(p.name)}">
                    <div class="h-14 w-full rounded-lg smooth-site-img-wrap flex items-center justify-center overflow-hidden border border-emerald-100">
                        <img src="${p.img}" alt="${escapeHtml(p.name)}" class="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform">
                    </div>
                    <div class="text-[9px] font-extrabold text-yuyen-emerald truncate">${escapeHtml(p.brand || '')}</div>
                    <div class="text-[10px] font-semibold text-yuyen-dark truncate">${escapeHtml(p.name || '')}</div>
                </button>
            `).join('');
        }

        function selectExistingProductImage(sourceId) {
            const srcProd = (appState.products || []).find(x => x.id === sourceId);
            if (!srcProd || !srcProd.img) return;
            const fileInput = document.getElementById('new-prod-img-file');
            if (fileInput) fileInput.value = '';
            const urlInput = document.getElementById('new-prod-img-url');
            if (urlInput) urlInput.value = String(srcProd.img).startsWith('http') ? srcProd.img : '';
            pendingFormPastedImage = srcProd.img;
            setProdFormPreview(srcProd.img, `เลือกรูปเดิมจาก: ${srcProd.name} ✓`);
            const panel = document.getElementById('existing-img-picker-panel');
            if (panel) panel.classList.add('hidden');
        }

                function cloneProduct(id) {
            const p = (appState.products || []).find(x => x.id === id);
            if (!p) return;
            const grp = getProductGroup(p);
            switchProductSubTab('add', false);
            const grpSel = document.getElementById('new-prod-group');
            if (grpSel) grpSel.value = grp;
            onProductFormGroupChange();
            const heading = document.getElementById('prod-form-heading');
            if (heading) heading.textContent = 'สร้างรายการใหม่ (คัดลอกจาก: ' + (p.name || '') + ')';
            document.getElementById('edit-prod-id').value = '';
            document.getElementById('new-prod-name').value = (p.name || '') + ' (ใหม่)';
            if (grp === 'ac') {
                document.getElementById('new-prod-brand').value = p.brand || (getBrandsForGroup('ac')[0] || '');
            } else if (document.getElementById('new-prod-brand-custom')) {
                document.getElementById('new-prod-brand-custom').value = p.brand || '';
            }
            document.getElementById('new-prod-cat').value = p.cat || '';
            document.getElementById('new-prod-btu').value = p.btu || (grp === 'ac' ? 12000 : 0);
            if (document.getElementById('new-prod-unit-label')) {
                document.getElementById('new-prod-unit-label').value = (p.unit || '').trim() || (grp === 'parts' ? 'ชุด' : 'ชิ้น');
            }
            document.getElementById('new-prod-unit').value = p.unitPrice || 0;
            document.getElementById('new-prod-badge').value = p.badge || '';
            if (document.getElementById('new-prod-spec')) document.getElementById('new-prod-spec').value = p.spec || '';
            if (document.getElementById('new-prod-details')) document.getElementById('new-prod-details').value = p.details || '';
            document.getElementById('new-prod-img-file').value = '';
            if (document.getElementById('new-prod-img-url')) document.getElementById('new-prod-img-url').value = '';
            pendingFormPastedImage = p.img || '';
            setProdFormPreview(p.img || '', 'คัดลอกรูปภาพและคุณสมบัติมาจากรุ่นเดิมแล้ว ✓ (แก้ชื่อรุ่น/BTU/ราคา แล้วกดเพิ่มได้เลย)');
            document.getElementById('prod-submit-btn').textContent = '+ บันทึกเป็นสินค้าใหม่ (จากที่คัดลอก)';
            document.getElementById('prod-cancel-edit-btn').classList.remove('hidden');
            prodCatManuallyChosen = false;
            updateProdCatGuardHint();
            const form = document.getElementById('admin-product-form');
            if (form) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => {
                const nameInp = document.getElementById('new-prod-name');
                if (nameInp) { nameInp.focus(); nameInp.select(); }
            }, 350);
        }


        function saveRatesSectionMeta() {
            appState.ratesSectionBadge = getVal('cfg-rates-sec-badge', defaultState.ratesSectionBadge) || defaultState.ratesSectionBadge;
            appState.ratesSectionTitle = getVal('cfg-rates-sec-title', defaultState.ratesSectionTitle) || defaultState.ratesSectionTitle;
            appState.ratesSectionSubtitle = getVal('cfg-rates-sec-sub', defaultState.ratesSectionSubtitle) || defaultState.ratesSectionSubtitle;
            appState.ratesCleanTitle = getVal('cfg-rates-clean-title', defaultState.ratesCleanTitle) || defaultState.ratesCleanTitle;
            appState.ratesCleanSub = getVal('cfg-rates-clean-sub', defaultState.ratesCleanSub) || defaultState.ratesCleanSub;
            appState.ratesCleanLabel = getVal('cfg-rates-clean-label', defaultState.ratesCleanLabel) || defaultState.ratesCleanLabel;
            appState.ratesCleanBadge = getVal('cfg-rates-clean-badge', defaultState.ratesCleanBadge) || defaultState.ratesCleanBadge;
            appState.ratesInstallTitle = getVal('cfg-rates-install-title', defaultState.ratesInstallTitle) || defaultState.ratesInstallTitle;
            appState.ratesInstallSub = getVal('cfg-rates-install-sub', defaultState.ratesInstallSub) || defaultState.ratesInstallSub;
            appState.ratesInstallLabel = getVal('cfg-rates-install-label', defaultState.ratesInstallLabel) || defaultState.ratesInstallLabel;
            appState.ratesInstallBadge = getVal('cfg-rates-install-badge', defaultState.ratesInstallBadge) || defaultState.ratesInstallBadge;
            appState.ratesNoteText = getVal('cfg-rates-note-text', defaultState.ratesNoteText) || defaultState.ratesNoteText;
            appState.ratesSurveyBtn = getVal('cfg-rates-survey-btn', defaultState.ratesSurveyBtn) || defaultState.ratesSurveyBtn;
            saveState();
            renderAdminLists();
            showToast('บันทึกหัวข้อ ป้ายรับประกัน และหมายเหตุส่วนรายการบริการเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function swapRatesGroupOrder() {
            const cur = (Array.isArray(appState.ratesGroupOrder) && appState.ratesGroupOrder.length >= 2)
                ? appState.ratesGroupOrder : ['cleaning', 'install'];
            appState.ratesGroupOrder = [cur[1], cur[0]];
            saveState();
            renderServiceRates();
            renderAdminLists();
        }

        async function adminSaveServiceCard(e) {
            e.preventDefault();
            const editIdRaw = (document.getElementById('edit-srv-id').value || '').trim();
            const title = document.getElementById('new-srv-title').value.trim();
            const badge = document.getElementById('new-srv-badge').value.trim();
            const ctaText = document.getElementById('new-srv-cta').value.trim() || '+ ขอใบเสนอราคางานระบบ';
            const desc = document.getElementById('new-srv-desc').value.trim();
            const action = document.getElementById('new-srv-action').value || 'cart';
            const fileInput = document.getElementById('new-srv-file');
            if (!Array.isArray(appState.services)) appState.services = JSON.parse(JSON.stringify(defaultState.services));

            if (editIdRaw) {
                const editId = Number(editIdRaw);
                const idx = appState.services.findIndex(x => x.id === editId);
                if (idx !== -1) {
                    let imgData = appState.services[idx].img;
                    if (fileInput.files[0]) imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'scene', autoSmoothBg: false, quality: 0.94 });
                    appState.services[idx] = {
                        ...appState.services[idx],
                        title, badge, ctaText, desc, action,
                        cartLabel: `บริการ${title} (ประเมินหน้างานฟรี)`,
                        img: imgData
                    };
                }
                cancelEditServiceCard();
                saveState();
                renderAdminLists();
                showToast('บันทึกการแก้ไขการ์ดบริการเรียบร้อยแล้วครับ', 'success', 4200);
                return;
            }

            let imgData = 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=900&q=80';
            if (fileInput.files[0]) imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'scene', autoSmoothBg: false, quality: 0.94 });
            appState.services.push({
                id: Date.now(),
                title, badge, ctaText, desc, action,
                cartLabel: `บริการ${title} (ประเมินหน้างานฟรี)`,
                img: imgData
            });
            e.target.reset();
            saveState();
            renderAdminLists();
            showToast('เพิ่มการ์ดบริการใหม่หน้าแรกเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function editServiceCard(id) {
            const s = (appState.services || []).find(x => x.id === id);
            if (!s) return;
            setVal('edit-srv-id', s.id);
            setVal('new-srv-title', s.title || '');
            setVal('new-srv-badge', s.badge || '');
            setVal('new-srv-cta', s.ctaText || '');
            setVal('new-srv-desc', s.desc || '');
            setVal('new-srv-action', s.action || 'cart');
            const fi = document.getElementById('new-srv-file');
            if (fi) fi.value = '';
            const hd = document.getElementById('srv-form-heading');
            if (hd) hd.textContent = 'แก้ไขการ์ดบริการ: ' + (s.title || '');
            const btn = document.getElementById('srv-submit-btn');
            if (btn) btn.textContent = 'บันทึกการแก้ไขการ์ดบริการ';
            const cBtn = document.getElementById('srv-cancel-edit-btn');
            if (cBtn) cBtn.classList.remove('hidden');
            openCmsEditorModalFor('service', s.title || 'แก้ไขการ์ดบริการหน้าแรก');
        }

        function cancelEditServiceCard() {
            const form = document.getElementById('admin-service-card-form');
            if (form) form.reset();
            setVal('edit-srv-id', '');
            const hd = document.getElementById('srv-form-heading');
            if (hd) hd.textContent = 'เพิ่มการ์ดบริการงานระบบหน้าแรกใหม่';
            const btn = document.getElementById('srv-submit-btn');
            if (btn) btn.textContent = '+ เพิ่มการ์ดบริการใหม่';
            const cBtn = document.getElementById('srv-cancel-edit-btn');
            if (cBtn) cBtn.classList.add('hidden');
            if (activeCmsModalFormKey === 'service') returnAllCmsFormsToSlots();
        }

        function moveServiceCard(idx, dir) {
            const list = appState.services || [];
            const target = idx + dir;
            if (target < 0 || target >= list.length) return;
            [list[idx], list[target]] = [list[target], list[idx]];
            saveState();
            renderAdminLists();
        }

        async function deleteServiceCard(id) {
            if (!(await showConfirmModal('ต้องการลบการ์ดบริการนี้หรือไม่?'))) return;
            appState.services = (appState.services || []).filter(x => x.id !== id);
            saveState();
            renderAdminLists();
        }

        async function resetDefaultServices() {
            if (!(await showConfirmModal('คืนค่าการ์ดบริการหน้าแรกทั้ง 6 ใบกลับเป็นค่าเริ่มต้น?'))) return;
            appState.services = JSON.parse(JSON.stringify(defaultState.services));
            saveState();
            renderAdminLists();
        }

        async function adminAddProduct(e) {
            e.preventDefault();
            const editIdRaw = (document.getElementById('edit-prod-id').value || '').trim();
            const fileInput = document.getElementById('new-prod-img-file');
            const groupVal = (document.getElementById('new-prod-group') && document.getElementById('new-prod-group').value) || activeAdminProdGroup || 'ac';
            const nameVal = document.getElementById('new-prod-name').value.trim();
            const brandVal = groupVal === 'ac'
                ? document.getElementById('new-prod-brand').value
                : ((document.getElementById('new-prod-brand-custom') ? document.getElementById('new-prod-brand-custom').value : '').trim() || (groupVal === 'parts' ? 'อะไหล่แท้' : ''));
            let catVal = document.getElementById('new-prod-cat').value;
            if (groupVal === 'ac') catVal = normalizeCategoryId(catVal);
            const btuVal = groupVal === 'ac' ? (parseInt(document.getElementById('new-prod-btu').value) || 0) : 0;
            const unitLabelVal = groupVal === 'ac'
                ? 'เครื่อง'
                : (((document.getElementById('new-prod-unit-label') ? document.getElementById('new-prod-unit-label').value : '').trim()) || (groupVal === 'parts' ? 'ชุด' : 'ชิ้น'));
            const unitVal = parseInt(document.getElementById('new-prod-unit').value) || 0;
            const installVal = unitVal;
            const badgeVal = (document.getElementById('new-prod-badge').value || '').trim();
            const specVal = (document.getElementById('new-prod-spec') ? document.getElementById('new-prod-spec').value : '').trim();
            const detailsVal = (document.getElementById('new-prod-details') ? document.getElementById('new-prod-details').value : '').trim();

            if (groupVal === 'ac') {
                const expectedCatOnSave = inferExpectedCategoryForProduct({ name: nameVal, brand: brandVal, spec: specVal });
                if (expectedCatOnSave && expectedCatOnSave !== catVal) {
                    const useExpected = await showConfirmModal(`ตรวจพบชนิดแอร์ไม่ตรงกับรหัสรุ่น!\n\n` +
                        `• รุ่นที่กรอก: ${nameVal}\n` +
                        `• ชนิดแอร์ที่เลือกไว้: ${getCategoryLabel(catVal, 'ac')}\n` +
                        `• ชนิดแอร์ที่ตรงตามรหัสรุ่น: ${getCategoryLabel(expectedCatOnSave, 'ac')}\n\n` +
                        `กด "ตกลง (OK)" เพื่อบันทึกเข้าหมวด "${getCategoryLabel(expectedCatOnSave, 'ac')}" อัตโนมัติ (แนะนำ)\n` +
                        `หรือกด "ยกเลิก (Cancel)" เพื่อบันทึกในหมวด "${getCategoryLabel(catVal, 'ac')}" ตามที่เลือกไว้`, { title: 'ตรวจสอบหมวดหมู่สินค้า', confirmText: 'ย้ายหมวดอัตโนมัติ' });
                    if (useExpected) {
                        catVal = expectedCatOnSave;
                        document.getElementById('new-prod-cat').value = catVal;
                    }
                }
            }

            const urlInputVal = (document.getElementById('new-prod-img-url') ? document.getElementById('new-prod-img-url').value : '').trim();

            if (editIdRaw) {
                const editId = Number(editIdRaw);
                const idx = appState.products.findIndex(p => p.id === editId);
                if (idx !== -1) {
                    let imgData = appState.products[idx].img;
                    if (fileInput.files[0]) {
                        imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'product', autoSmoothBg: document.getElementById('new-prod-auto-smooth') ? document.getElementById('new-prod-auto-smooth').checked : true });
                    } else if (pendingFormPastedImage) {
                        imgData = pendingFormPastedImage;
                    } else if (urlInputVal) {
                        imgData = urlInputVal;
                    }
                    appState.products[idx] = {
                        ...appState.products[idx],
                        group: groupVal,
                        unit: unitLabelVal,
                        name: nameVal,
                        brand: brandVal,
                        cat: catVal,
                        btu: btuVal,
                        unitPrice: unitVal,
                        installPrice: installVal,
                        badge: badgeVal,
                        spec: specVal,
                        details: detailsVal,
                        img: imgData
                    };
                }
                cancelEditProduct();
                saveState();
                renderAdminLists();
                showToast('บันทึกการแก้ไขข้อมูลสินค้าเรียบร้อยแล้วครับ', 'success', 4200);
                return;
            }

            let imgData = 'https://images.unsplash.com/photo-1614631446501-abcf76949eca?auto=format&fit=crop&w=700&q=80';
            if (fileInput.files[0]) {
                imgData = await resizeImageFile(fileInput.files[0], 1600, { mode: 'product', autoSmoothBg: document.getElementById('new-prod-auto-smooth') ? document.getElementById('new-prod-auto-smooth').checked : true });
            } else if (pendingFormPastedImage) {
                imgData = pendingFormPastedImage;
            } else if (urlInputVal) {
                imgData = urlInputVal;
            }
            pendingFormPastedImage = '';

            appState.products.unshift({
                id: Date.now(),
                group: groupVal,
                unit: unitLabelVal,
                name: nameVal,
                brand: brandVal,
                cat: catVal,
                btu: btuVal,
                unitPrice: unitVal,
                installPrice: installVal,
                img: imgData,
                badge: badgeVal || 'สินค้าใหม่',
                spec: specVal,
                details: detailsVal
            });
            saveState();
            cancelEditProduct();
            renderAdminLists();
            activeAdminProdGroup = groupVal;
            switchAdminProductGroup(groupVal);
            showToast(`เพิ่มรายการใหม่เข้าหัวข้อ "${getGroupDisplayLabel(groupVal)}" เรียบร้อยแล้วครับ`, 'success', 4200);
        }

        let pendingFormPastedImage = '';
        let activePasteTargetProductId = null;

        function searchRealProductImage(id) {
            const p = (appState.products || []).find(x => x.id === id);
            if (!p) return;
            const query = p.cat === 'parts' ? p.name : `${p.brand} ${p.name} แอร์`;
            window.open(`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`, '_blank', 'noopener');
        }

        async function setProductImageUrlPrompt(id) {
            const p = (appState.products || []).find(x => x.id === id);
            if (!p) return;
            const cur = String(p.img || '').startsWith('http') ? p.img : '';
            const url = await showPromptModal(`วางลิงก์รูปภาพสินค้าจริง (URL) สำหรับ:
${p.name}`, cur, { title: 'วางลิงก์รูปภาพสินค้า', placeholder: 'https://...' });
            if (url === null) return;
            const trimmed = url.trim();
            if (!trimmed) return;
            p.img = trimmed;
            saveState();
            renderAdminLists();
            showToast('อัปเดตรูปภาพสินค้าเรียบร้อยแล้วครับ', 'success');
        }

        function armProductPasteTarget(id) {
            activePasteTargetProductId = id;
            renderAdminLists();
        }

        function resizeImageBlob(blob, maxW = 1600, options = {}) {
            const autoSmooth = document.getElementById('new-prod-auto-smooth') ? document.getElementById('new-prod-auto-smooth').checked : true;
            return resizeImageFile(blob, maxW, Object.assign({ mode: 'product', autoSmoothBg: autoSmooth, quality: 0.95 }, options));
        }

        document.addEventListener('paste', async (e) => {
            const adminModal = document.getElementById('admin-panel-modal');
            if (!adminModal || adminModal.classList.contains('hidden')) return;
            const items = (e.clipboardData && e.clipboardData.items) ? Array.from(e.clipboardData.items) : [];
            const imgItem = items.find(it => it.type && it.type.startsWith('image/'));
            if (!imgItem) return;
            const blob = imgItem.getAsFile();
            if (!blob) return;
            e.preventDefault();
            const resizedDataUrl = await resizeImageBlob(blob, 1600, { mode: "product" });

            if (activePasteTargetProductId !== null) {
                const target = (appState.products || []).find(x => x.id === activePasteTargetProductId);
                if (target) {
                    target.img = resizedDataUrl;
                    activePasteTargetProductId = null;
                    saveState();
                    renderAdminLists();
                    showToast(`วางรูปภาพจริงสำหรับ "${target.name}" เรียบร้อยแล้วครับ!`, 'success', 4200);
                    return;
                }
            }

            pendingFormPastedImage = resizedDataUrl;
            const pz = document.getElementById('new-prod-paste-zone');
            if (pz) pz.textContent = 'รับรูปจากคลิปบอร์ดแล้ว ✓';
            setProdFormPreview(resizedDataUrl, 'ตัวอย่างรูปที่วางจากคลิปบอร์ด (HD + พื้นหลังเนียนแล้ว ✓)');
            showToast('รับรูปภาพจากคลิปบอร์ดเรียบร้อยแล้ว กดปุ่มบันทึกเพื่อใช้งานครับ', 'success', 4200);
        });

        /* ==================== UNIFIED CLEAN SUB-TAB & FOCUSED EDIT MODAL CONTROLLER FOR TABS 5, 6, 7 (V.4.02) ==================== */
        let activeCmsModalFormKey = null; // 'news' | 'service' | 'gallery' | 'client' | null

        const CMS_FORM_SLOTS = {
            news:    { formId: 'admin-news-form',         slotId: 'news-add-slot', badge: 'แก้ไขบทความเก่า' },
            service: { formId: 'admin-service-card-form', slotId: 'srv-add-slot',  badge: 'แก้ไขการ์ดบริการเก่า' },
            gallery: { formId: 'admin-gallery-form',      slotId: 'gal-add-slot',  badge: 'แก้ไขผลงาน / ภาพเบื้องหลังเก่า' },
            client:  { formId: 'admin-clients-form',      slotId: 'cli-add-slot',  badge: 'แก้ไขโลโก้ลูกค้าเก่า' }
        };

        function returnAllCmsFormsToSlots() {
            Object.values(CMS_FORM_SLOTS).forEach(({ formId, slotId }) => {
                const form = document.getElementById(formId);
                const slot = document.getElementById(slotId);
                if (form && slot && form.parentElement !== slot) {
                    slot.appendChild(form);
                }
            });
            activeCmsModalFormKey = null;
            const modal = document.getElementById('cms-item-editor-modal');
            if (modal) modal.classList.add('hidden');
        }

        function openCmsEditorModalFor(formKey, itemTitle) {
            const meta = CMS_FORM_SLOTS[formKey];
            if (!meta) return;
            returnAllCmsFormsToSlots();
            const form = document.getElementById(meta.formId);
            const body = document.getElementById('cms-edit-modal-body');
            const modal = document.getElementById('cms-item-editor-modal');
            if (!form || !body || !modal) return;
            setText('cms-edit-modal-badge', meta.badge);
            setText('cms-edit-modal-title', itemTitle || meta.badge);
            body.appendChild(form);
            activeCmsModalFormKey = formKey;
            modal.classList.remove('hidden');
        }

        function closeCmsEditorModal() {
            const key = activeCmsModalFormKey;
            returnAllCmsFormsToSlots();
            if (key === 'news') cancelEditNews();
            else if (key === 'service') cancelEditServiceCard();
            else if (key === 'gallery') cancelEditGalleryItem();
            else if (key === 'client') cancelEditClient();
        }

        // --- Tab 5: บริการ & ข่าวสาร ---
        function switchRatesNewsSubTab(sub) {
            returnAllCmsFormsToSlots();
            const active = sub || 'rates';
            ['rates', 'news', 'services'].forEach(k => {
                const panel = document.getElementById('rn-subpanel-' + k);
                const btn = document.getElementById('rn-subtab-btn-' + k);
                if (panel) panel.classList.toggle('hidden', k !== active);
                if (btn) {
                    btn.className = (k === active)
                        ? 'px-3.5 py-2 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all'
                        : 'px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all';
                }
            });
            if (active === 'rates') switchRatesInnerMode('list');
            if (active === 'news') switchNewsInnerMode('list');
            if (active === 'services') switchServicesInnerMode('list');
            populateAllAdminPresetDropdowns();
        }

        function switchRatesInnerMode(mode) {
            const active = mode || 'list';
            ['list', 'add', 'meta'].forEach(m => {
                const el = document.getElementById('rates-inner-' + m);
                const btn = document.getElementById('rates-mode-btn-' + m);
                if (el) el.classList.toggle('hidden', m !== active);
                if (btn) {
                    if (m === active) {
                        btn.className = m === 'add'
                            ? 'px-3 py-1.5 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold transition-all'
                            : 'px-3 py-1.5 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold transition-all';
                    } else {
                        btn.className = 'px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold transition-all';
                    }
                }
            });
            if (active === 'add') {
                setTimeout(() => { const inp = document.getElementById('new-rate-title'); if (inp) inp.focus(); }, 60);
            }
        }

        function switchNewsInnerMode(mode, resetForm = false) {
            returnAllCmsFormsToSlots();
            const active = mode || 'list';
            ['list', 'add'].forEach(m => {
                const el = document.getElementById('news-inner-' + m);
                const btn = document.getElementById('news-mode-btn-' + m);
                if (el) el.classList.toggle('hidden', m !== active);
                if (btn) {
                    if (m === active) {
                        btn.className = m === 'add'
                            ? 'px-3 py-1.5 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold transition-all'
                            : 'px-3 py-1.5 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold transition-all';
                    } else {
                        btn.className = 'px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold transition-all';
                    }
                }
            });
            if (active === 'add' && resetForm) {
                cancelEditNews();
                setTimeout(() => { const inp = document.getElementById('new-news-title'); if (inp) inp.focus(); }, 60);
            }
        }

        function switchServicesInnerMode(mode, resetForm = false) {
            returnAllCmsFormsToSlots();
            const active = mode || 'list';
            ['list', 'add'].forEach(m => {
                const el = document.getElementById('srv-inner-' + m);
                const btn = document.getElementById('srv-mode-btn-' + m);
                if (el) el.classList.toggle('hidden', m !== active);
                if (btn) {
                    if (m === active) {
                        btn.className = m === 'add'
                            ? 'px-3 py-1.5 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold transition-all'
                            : 'px-3 py-1.5 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold transition-all';
                    } else {
                        btn.className = 'px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold transition-all';
                    }
                }
            });
            if (active === 'add' && resetForm) {
                cancelEditServiceCard();
                setTimeout(() => { const inp = document.getElementById('new-srv-title'); if (inp) inp.focus(); }, 60);
            }
        }

        // --- Tab 6: ผลงาน & ภาพเบื้องหลัง ---
        function switchGallerySubTab(sub, resetForm = false) {
            returnAllCmsFormsToSlots();
            const active = sub || 'manage';
            ['manage', 'add'].forEach(k => {
                const panel = document.getElementById('gal-subpanel-' + k);
                const btn = document.getElementById('gal-subtab-btn-' + k);
                if (panel) panel.classList.toggle('hidden', k !== active);
                if (btn) {
                    if (k === active) {
                        btn.className = k === 'add'
                            ? 'px-3.5 py-2 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all'
                            : 'px-3.5 py-2 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all';
                    } else {
                        btn.className = 'px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all';
                    }
                }
            });
            if (active === 'add' && resetForm) {
                cancelEditGalleryItem();
                setTimeout(() => { const inp = document.getElementById('new-gal-title'); if (inp) inp.focus(); }, 60);
            }
            populateAllAdminPresetDropdowns();
        }

        // --- Tab 7: ลูกค้าของเรา ---
        function switchClientSubTab(sub, resetForm = false) {
            returnAllCmsFormsToSlots();
            const active = sub || 'manage';
            ['manage', 'add'].forEach(k => {
                const panel = document.getElementById('cli-subpanel-' + k);
                const btn = document.getElementById('cli-subtab-btn-' + k);
                if (panel) panel.classList.toggle('hidden', k !== active);
                if (btn) {
                    if (k === active) {
                        btn.className = k === 'add'
                            ? 'px-3.5 py-2 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all'
                            : 'px-3.5 py-2 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all';
                    } else {
                        btn.className = 'px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all';
                    }
                }
            });
            if (active === 'add' && resetForm) {
                cancelEditClient();
                setTimeout(() => { const inp = document.getElementById('new-client-name'); if (inp) inp.focus(); }, 60);
            }
            populateAllAdminPresetDropdowns();
        }

        /* ==================== CLEAN 3-WORKSPACE PRODUCT SUB-TAB & EDIT MODAL CONTROLLER (V.4.01) ==================== */
        let activeProductSubTab = 'manage';

        function mountProductFormTo(destination) {
            const form = document.getElementById('admin-product-form');
            const addSlot = document.getElementById('prod-subtab-add-slot');
            const modalBody = document.getElementById('prod-edit-modal-body');
            const modal = document.getElementById('product-editor-modal');
            if (!form) return;

            if (destination === 'modal' && modalBody && modal) {
                if (form.parentElement !== modalBody) modalBody.appendChild(form);
                modal.classList.remove('hidden');
            } else {
                if (addSlot && form.parentElement !== addSlot) addSlot.appendChild(form);
                if (modal) modal.classList.add('hidden');
            }
        }

        function closeProductEditorModal() {
            const modal = document.getElementById('product-editor-modal');
            if (modal && !modal.classList.contains('hidden')) {
                cancelEditProduct();
            }
        }

        function switchAdminProductGroup(grp) {
            activeAdminProdGroup = (grp === 'parts' || grp === 'other') ? grp : 'ac';
            ['ac', 'parts', 'other'].forEach(g => {
                const btn = document.getElementById('adm-group-btn-' + g);
                const badge = document.getElementById('adm-group-cnt-' + g);
                const active = (g === activeAdminProdGroup);
                if (btn) {
                    btn.className = active
                        ? (g === 'other'
                            ? 'px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all'
                            : 'px-3.5 py-1.5 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all')
                        : 'px-3.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-yuyen-dark border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all';
                }
                if (badge) {
                    badge.className = active
                        ? 'px-1.5 py-0.5 rounded-full bg-white/25 text-white text-[10px] font-extrabold'
                        : (g === 'other' ? 'px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold' : 'px-1.5 py-0.5 rounded-full bg-emerald-100 text-yuyen-dark text-[10px] font-extrabold');
                }
            });

            const isAc = activeAdminProdGroup === 'ac';
            ['sort-btn-btu-asc', 'sort-btn-btu-desc'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.toggle('hidden', !isAc);
            });
            setText('sort-btn-cat-btu', isAc ? 'เรียงตามชนิดแอร์ + BTU' : 'เรียงตามหมวดหมู่');
            setText('prod-subtab-add-label',
                activeAdminProdGroup === 'ac' ? 'เพิ่มแอร์รุ่นใหม่' : (activeAdminProdGroup === 'parts' ? 'เพิ่มอะไหล่แอร์ใหม่' : 'เพิ่มสินค้าอื่นใหม่'));

            const bf = document.getElementById('admin-prod-filter-brand');
            const cf = document.getElementById('admin-prod-filter-cat');
            const qf = document.getElementById('admin-prod-filter-q');
            if (bf) bf.value = 'all';
            if (cf) cf.value = 'all';
            if (qf) qf.value = '';

            const editId = (document.getElementById('edit-prod-id') && document.getElementById('edit-prod-id').value) || '';
            const grpSel = document.getElementById('new-prod-group');
            if (grpSel && !editId) {
                grpSel.value = activeAdminProdGroup;
                onProductFormGroupChange();
            }
            renderAdminLists();
        }

        function onProductFormGroupChange() {
            const grpSel = document.getElementById('new-prod-group');
            const grp = (grpSel && grpSel.value) || 'ac';
            const isAc = grp === 'ac';
            const isParts = grp === 'parts';

            const btuWrap = document.getElementById('prod-form-btu-wrap');
            const unitWrap = document.getElementById('prod-form-unit-wrap');
            const acBrandSel = document.getElementById('new-prod-brand');
            const customBrandWrap = document.getElementById('new-prod-brand-custom-wrap');
            const customBrandInp = document.getElementById('new-prod-brand-custom');
            const customBrandPreset = document.getElementById('new-prod-brand-custom-preset');
            const guardEl = document.getElementById('prod-cat-guard-hint');

            if (btuWrap) btuWrap.classList.toggle('hidden', !isAc);
            if (unitWrap) unitWrap.classList.toggle('hidden', isAc);
            if (acBrandSel) acBrandSel.classList.toggle('hidden', !isAc);
            if (customBrandWrap) customBrandWrap.classList.toggle('hidden', isAc);
            if (guardEl && !isAc) guardEl.classList.add('hidden');

            if (isAc) {
                setText('lbl-prod-name', 'ชื่อรุ่นแอร์ *');
                setText('lbl-prod-brand', 'แบรนด์ / ยี่ห้อ *');
                setText('lbl-prod-cat', 'ชนิดแอร์ / หมวดหมู่ *');
                setText('lbl-prod-price', 'ราคาเฉพาะเครื่อง (บาท) *');
                const nEl = document.getElementById('new-prod-name');
                if (nEl) nEl.placeholder = 'เช่น Mitsubishi Heavy Duty DXK13YYM-W1';
            } else if (isParts) {
                setText('lbl-prod-name', 'ชื่ออะไหล่แอร์ / อุปกรณ์ติดตั้ง *');
                setText('lbl-prod-brand', 'ยี่ห้อ / ระบุ "อะไหล่แท้"');
                setText('lbl-prod-cat', 'หมวดหมู่อะไหล่แอร์ *');
                setText('lbl-prod-price', 'ราคาต่อหน่วย (บาท) *');
                const nEl = document.getElementById('new-prod-name');
                if (nEl) nEl.placeholder = 'เช่น คอมเพรสเซอร์โรตารี่ R32 แท้ 18,000 BTU';
                if (customBrandInp && !customBrandInp.value.trim()) customBrandInp.value = 'อะไหล่แท้';
                if (customBrandPreset) {
                    const pBrands = ['อะไหล่แท้', ...getBrandsForGroup('ac'), ...getBrandsForGroup('parts')];
                    customBrandPreset.innerHTML = buildGroupedSelectOptions('เลือกยี่ห้อ...', pBrands, ['อะไหล่แท้', 'อุปกรณ์มาตรฐาน']);
                }
            } else {
                setText('lbl-prod-name', 'ชื่อสินค้า *');
                setText('lbl-prod-brand', 'แบรนด์ / ยี่ห้อสินค้า (ไม่บังคับ)');
                setText('lbl-prod-cat', 'หมวดหมู่สินค้าอื่นๆ *');
                setText('lbl-prod-price', 'ราคาขายต่อหน่วย (บาท — ใส่ 0 ถ้าสอบถามราคา) *');
                const nEl = document.getElementById('new-prod-name');
                if (nEl) nEl.placeholder = 'เช่น ปั๊มน้ำอัตโนมัติ / ชุดเครื่องมือช่าง / สินค้าทั่วไป';
                if (customBrandInp && customBrandInp.value.trim() === 'อะไหล่แท้') customBrandInp.value = '';
                if (customBrandPreset) {
                    const oBrands = getBrandsForGroup('other');
                    customBrandPreset.innerHTML = buildGroupedSelectOptions('ยี่ห้อเดิม...', oBrands, ['ไม่ระบุแบรนด์', 'สินค้าแนะนำ']);
                }
            }

            renderCategorySelects();
            populateAllAdminPresetDropdowns();
            if (isAc) updateProdCatGuardHint();
        }

        function switchProductSubTab(sub, resetAddForm = false) {
            activeProductSubTab = sub || 'manage';
            // Always close Edit Modal and return form to Add slot when switching sub-tabs
            mountProductFormTo('addSlot');

            ['manage', 'add', 'taxonomy'].forEach(key => {
                const panel = document.getElementById('prod-subpanel-' + key);
                const btn = document.getElementById('prod-subtab-btn-' + key);
                const isActive = (key === activeProductSubTab);
                if (panel) panel.classList.toggle('hidden', !isActive);
                if (btn) {
                    if (isActive) {
                        btn.className = key === 'add'
                            ? 'px-3.5 py-2 rounded-xl bg-yuyen-emerald text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all'
                            : 'px-3.5 py-2 rounded-xl bg-yuyen-dark text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all';
                    } else {
                        btn.className = 'px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-yuyen-dark border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all';
                    }
                }
            });

            if (activeProductSubTab === 'add' && resetAddForm) {
                resetProductFormFieldsOnly();
                const heading = document.getElementById('prod-form-heading');
                if (heading) heading.textContent = 'กรอกข้อมูลสินค้า / รุ่นใหม่';
                setTimeout(() => {
                    const nameInp = document.getElementById('new-prod-name');
                    if (nameInp) nameInp.focus();
                }, 60);
            }
            populateAllAdminPresetDropdowns();
        }

        function resetProductFormFieldsOnly() {
            const form = document.getElementById('admin-product-form');
            if (form) form.reset();
            const grpSel = document.getElementById('new-prod-group');
            if (grpSel) grpSel.value = activeAdminProdGroup || 'ac';
            if (document.getElementById('new-prod-brand-custom')) {
                document.getElementById('new-prod-brand-custom').value = activeAdminProdGroup === 'parts' ? 'อะไหล่แท้' : '';
            }
            if (document.getElementById('new-prod-unit-label')) {
                document.getElementById('new-prod-unit-label').value = activeAdminProdGroup === 'parts' ? 'ชุด' : 'ชิ้น';
            }
            onProductFormGroupChange();
            const eid = document.getElementById('edit-prod-id');
            if (eid) eid.value = '';
            const btn = document.getElementById('prod-submit-btn');
            if (btn) btn.textContent = '+ เพิ่มสินค้า/อะไหล่ใหม่';
            const cancelBtn = document.getElementById('prod-cancel-edit-btn');
            if (cancelBtn) cancelBtn.classList.add('hidden');
            const heading = document.getElementById('prod-form-heading');
            if (heading) heading.textContent = 'กรอกข้อมูลสินค้า / รุ่นใหม่';
            pendingFormPastedImage = '';
            const pz = document.getElementById('new-prod-paste-zone');
            if (pz) pz.textContent = 'คลิกแล้วกด Ctrl+V วางรูป';
            setProdFormPreview('', '');
            const pickerPanel = document.getElementById('existing-img-picker-panel');
            if (pickerPanel) pickerPanel.classList.add('hidden');
            prodCatManuallyChosen = false;
            const guardEl = document.getElementById('prod-cat-guard-hint');
            if (guardEl) guardEl.classList.add('hidden');
        }

                function editProduct(id) {
            const p = (appState.products || []).find(x => x.id === id);
            if (!p) return;
            const grp = getProductGroup(p);
            const grpSel = document.getElementById('new-prod-group');
            if (grpSel) grpSel.value = grp;
            if (grp === 'ac' && p.brand && !(appState.brands || []).includes(p.brand)) {
                appState.brands.push(p.brand);
                renderBrandSelects();
            }
            const gCats = getCategoriesForGroup(grp);
            if (p.cat && !gCats.some(c => c.id === p.cat)) {
                const stateKey = grp === 'parts' ? 'partsCategories' : (grp === 'other' ? 'otherCategories' : 'categories');
                if (!Array.isArray(appState[stateKey])) appState[stateKey] = JSON.parse(JSON.stringify(defaultState[stateKey]));
                appState[stateKey].push({ id: p.cat, label: getCategoryLabel(p.cat, grp) });
            }
            onProductFormGroupChange();
            document.getElementById('edit-prod-id').value = p.id;
            document.getElementById('new-prod-name').value = p.name || '';
            if (grp === 'ac') {
                document.getElementById('new-prod-brand').value = p.brand || (getBrandsForGroup('ac')[0] || '');
            } else if (document.getElementById('new-prod-brand-custom')) {
                document.getElementById('new-prod-brand-custom').value = p.brand || '';
            }
            document.getElementById('new-prod-cat').value = grp === 'ac' ? normalizeCategoryId(p.cat || 'wall') : (p.cat || (gCats[0] && gCats[0].id) || '');
            document.getElementById('new-prod-btu').value = p.btu || 0;
            if (document.getElementById('new-prod-unit-label')) {
                document.getElementById('new-prod-unit-label').value = (p.unit || '').trim() || (grp === 'parts' ? 'ชุด' : 'ชิ้น');
            }
            document.getElementById('new-prod-unit').value = p.unitPrice || 0;
            document.getElementById('new-prod-badge').value = p.badge || '';
            if (document.getElementById('new-prod-spec')) document.getElementById('new-prod-spec').value = p.spec || '';
            if (document.getElementById('new-prod-details')) document.getElementById('new-prod-details').value = p.details || '';
            document.getElementById('new-prod-img-file').value = '';
            if (document.getElementById('new-prod-img-url')) {
                document.getElementById('new-prod-img-url').value = String(p.img || '').startsWith('http') ? p.img : '';
            }
            pendingFormPastedImage = '';
            setProdFormPreview(p.img || '', 'รูปภาพสินค้าปัจจุบัน');
            const pickerPanel = document.getElementById('existing-img-picker-panel');
            if (pickerPanel) pickerPanel.classList.add('hidden');
            prodCatManuallyChosen = false;
            updateProdCatGuardHint();
            const heading = document.getElementById('prod-form-heading');
            if (heading) heading.textContent = 'แก้ไขข้อมูลรุ่น: ' + (p.name || '');
            const modalTitle = document.getElementById('prod-edit-modal-title');
            if (modalTitle) modalTitle.textContent = p.name || 'แก้ไขข้อมูลสินค้า';
            document.getElementById('prod-submit-btn').textContent = 'บันทึกการแก้ไขสินค้า';
            document.getElementById('prod-cancel-edit-btn').classList.remove('hidden');
            // Mount form cleanly inside focused Edit Modal so old product list stays untouched behind it!
            mountProductFormTo('modal');
        }

        function cancelEditProduct() {
            resetProductFormFieldsOnly();
            mountProductFormTo('addSlot');
        }

        async function deleteProduct(id) {
            if (!(await showConfirmModal('ต้องการลบสินค้ารายการนี้ออกจากแคตตาล็อกหรือไม่?'))) return;
            appState.products = appState.products.filter(p => p.id !== id);
            saveState();
            renderAdminLists();
        }

        // ===== MULTI-PHOTO GALLERY EDITOR STATE (V.1.10) =====
        let editingGalleryPhotos = [];

        async function handleGalleryFilesSelect(e) {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;
            for (const file of files) {
                const imgData = await resizeImageFile(file, 1800, { mode: 'scene', autoSmoothBg: false, quality: 0.94 });
                editingGalleryPhotos.push({ img: imgData, caption: '' });
            }
            e.target.value = '';
            renderGalleryEditorPhotos();
        }

        function updateGalleryEditorCaption(idx, val) {
            if (editingGalleryPhotos[idx]) editingGalleryPhotos[idx].caption = val;
        }

        function makeGalleryPhotoCover(idx) {
            if (idx <= 0 || !editingGalleryPhotos[idx]) return;
            const [picked] = editingGalleryPhotos.splice(idx, 1);
            editingGalleryPhotos.unshift(picked);
            renderGalleryEditorPhotos();
        }

        function removeGalleryEditorPhoto(idx) {
            editingGalleryPhotos.splice(idx, 1);
            renderGalleryEditorPhotos();
        }

        function renderGalleryEditorPhotos() {
            const wrap = document.getElementById('gal-editor-photos');
            const badge = document.getElementById('gal-photo-count-badge');
            if (badge) {
                badge.textContent = editingGalleryPhotos.length > 0 ? `เลือกแล้ว ${editingGalleryPhotos.length} รูป` : 'ยังไม่ได้เลือกรูป';
            }
            if (!wrap) return;
            if (editingGalleryPhotos.length === 0) {
                wrap.innerHTML = '<div class="sm:col-span-2 text-center py-3 text-[11px] text-slate-600">กดปุ่ม "เลือกไฟล์" ด้านบนเพื่อเพิ่มรูปภาพ (เลือกหลายภาพพร้อมกันได้)</div>';
                return;
            }
            wrap.innerHTML = editingGalleryPhotos.map((ph, idx) => `
                <div class="p-2.5 rounded-xl bg-emerald-50/60 border ${idx === 0 ? 'border-yuyen-lime' : 'border-emerald-200'} flex items-start gap-2.5">
                    <div class="relative shrink-0">
                        <img src="${ph.img}" alt="รูปที่ ${idx + 1}" class="w-16 h-16 rounded-lg object-cover border border-emerald-200">
                        ${idx === 0 ? '<span class="absolute -top-1.5 -left-1.5 text-[9px] font-extrabold bg-yuyen-dark text-yuyen-bright px-1.5 py-0.5 rounded-md">ปก</span>' : ''}
                    </div>
                    <div class="flex-1 min-w-0 space-y-1.5">
                        <input type="text" value="${escapeHtml(ph.caption || '')}" oninput="updateGalleryEditorCaption(${idx}, this.value)" placeholder="คำอธิบายใต้ภาพที่ ${idx + 1} (ถ้ามี)" class="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] focus:outline-none focus:border-yuyen-primary">
                        <div class="flex items-center gap-1.5">
                            ${idx > 0 ? `<button type="button" onclick="makeGalleryPhotoCover(${idx})" class="px-2 py-0.5 rounded-md bg-white hover:bg-emerald-100 border border-emerald-200 text-[10px] font-bold text-yuyen-dark">ตั้งเป็นปก</button>` : '<span class="text-[10px] font-semibold text-yuyen-emerald">ภาพหน้าปกหลัก</span>'}
                            <button type="button" onclick="removeGalleryEditorPhoto(${idx})" class="ml-auto px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold">ลบรูปนี้</button>
                        </div>
                    </div>
                </div>
            `).join('');
        }

        async function adminAddGalleryItem(e) {
            e.preventDefault();
            const editIdRaw = (document.getElementById('edit-gal-id').value || '').trim();
            const origType = (document.getElementById('edit-gal-orig-type').value || '').trim();
            const type = document.getElementById('new-gal-type').value;
            const title = document.getElementById('new-gal-title').value.trim();
            const loc = document.getElementById('new-gal-loc').value.trim();
            const desc = (document.getElementById('new-gal-desc').value || '').trim();

            if (editingGalleryPhotos.length === 0) {
                showToast('กรุณาเลือกรูปภาพอย่างน้อย 1 รูปก่อนบันทึกครับ', 'warning', 4200);
                return;
            }

            const photosCopy = editingGalleryPhotos.map(p => ({ img: p.img, caption: (p.caption || '').trim() }));
            const coverImg = photosCopy[0].img;

            if (editIdRaw) {
                const editId = Number(editIdRaw);
                const oldListKey = origType === 'behind' ? 'behind' : 'projects';
                const newListKey = type === 'behind' ? 'behind' : 'projects';
                const updatedItem = { id: editId, type, title, loc, desc, img: coverImg, photos: photosCopy };

                if (oldListKey === newListKey) {
                    const idx = appState[newListKey].findIndex(x => x.id === editId);
                    if (idx !== -1) appState[newListKey][idx] = updatedItem;
                    else appState[newListKey].unshift(updatedItem);
                } else {
                    appState[oldListKey] = appState[oldListKey].filter(x => x.id !== editId);
                    appState[newListKey].unshift(updatedItem);
                }
                cancelEditGalleryItem();
                saveState();
                renderAdminLists();
                showToast('บันทึกการแก้ไขผลงานและชุดรูปภาพเรียบร้อยแล้วครับ', 'success', 4200);
                return;
            }

            const item = {
                id: Date.now(),
                type,
                title,
                loc,
                desc,
                img: coverImg,
                photos: photosCopy
            };
            if (type === 'project') appState.projects.unshift(item);
            else appState.behind.unshift(item);
            cancelEditGalleryItem();
            saveState();
            renderAdminLists();
            showToast('เพิ่มผลงานเข้าแกลเลอรีเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function editGalleryItem(id, type) {
            const list = type === 'project' ? (appState.projects || []) : (appState.behind || []);
            const item = list.find(x => x.id === id);
            if (!item) return;
            document.getElementById('edit-gal-id').value = item.id;
            document.getElementById('edit-gal-orig-type').value = item.type || type;
            document.getElementById('new-gal-type').value = item.type || type;
            document.getElementById('new-gal-title').value = item.title || '';
            document.getElementById('new-gal-loc').value = item.loc || '';
            document.getElementById('new-gal-desc').value = item.desc || '';
            document.getElementById('new-gal-file').value = '';
            editingGalleryPhotos = getGalleryPhotos(item).map(p => ({ img: p.img, caption: p.caption || '' }));
            renderGalleryEditorPhotos();
            const hd = document.getElementById('gal-form-heading');
            if (hd) hd.textContent = 'แก้ไขชุดผลงาน: ' + (item.title || '');
            document.getElementById('gal-submit-btn').textContent = 'บันทึกการแก้ไขผลงานและรูปภาพ';
            document.getElementById('gal-cancel-edit-btn').classList.remove('hidden');
            openCmsEditorModalFor('gallery', item.title || 'แก้ไขผลงาน / ภาพเบื้องหลัง');
        }

        function cancelEditGalleryItem() {
            const form = document.getElementById('admin-gallery-form');
            if (form) form.reset();
            const eid = document.getElementById('edit-gal-id');
            if (eid) eid.value = '';
            const orig = document.getElementById('edit-gal-orig-type');
            if (orig) orig.value = '';
            editingGalleryPhotos = [];
            renderGalleryEditorPhotos();
            const hd = document.getElementById('gal-form-heading');
            if (hd) hd.textContent = 'กรอกข้อมูลผลงาน / ภาพเบื้องหลังใหม่';
            const btn = document.getElementById('gal-submit-btn');
            if (btn) btn.textContent = '+ เพิ่มผลงานเข้าแกลเลอรี';
            const cancelBtn = document.getElementById('gal-cancel-edit-btn');
            if (cancelBtn) cancelBtn.classList.add('hidden');
            if (activeCmsModalFormKey === 'gallery') returnAllCmsFormsToSlots();
        }

        async function deleteGalleryItem(id, type) {
            if (!(await showConfirmModal('ต้องการลบรายการผลงานนี้หรือไม่?'))) return;
            if (type === 'project') appState.projects = appState.projects.filter(x => x.id !== id);
            else appState.behind = appState.behind.filter(x => x.id !== id);
            saveState();
            renderAdminLists();
        }

        /* ==================== DIRECT PRIVATE GOOGLE DRIVE CLOUD BACKUP & RESTORE ENGINE (V.4.03) ==================== */
        const WEB_PORTAL_VERSION = 'V.5.03';
        let isDriveBusy = false;
        let driveAutoBackupTimer = null;

        function getDriveBackupConfig() {
            const dCfg = Object.assign({}, defaultState.driveBackupConfig, appState.driveBackupConfig || {});
            const nCfg = Object.assign({}, defaultState.notificationConfig, appState.notificationConfig || {});
            const effectiveUrl = (dCfg.gasUrl || nCfg.gasWebhookUrl || defaultState.notificationConfig.gasWebhookUrl || '').trim();
            return {
                ...dCfg,
                effectiveUrl,
                folderName: (dCfg.folderName || 'Yuyen_Website_Backups').trim() || 'Yuyen_Website_Backups'
            };
        }

        function formatBytesThai(bytes) {
            const b = Number(bytes) || 0;
            if (b < 1024) return b + ' B';
            if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
            return (b / (1024 * 1024)).toFixed(2) + ' MB';
        }

        function setDriveProgress(visible, label = '', pct = 0) {
            const box = document.getElementById('drive-progress-box');
            const lbl = document.getElementById('drive-progress-label');
            const pctEl = document.getElementById('drive-progress-pct');
            const bar = document.getElementById('drive-progress-bar');
            if (!box) return;
            box.classList.toggle('hidden', !visible);
            if (lbl && label) lbl.textContent = label;
            if (pctEl) pctEl.textContent = Math.round(pct) + '%';
            if (bar) bar.style.width = Math.max(5, Math.min(100, Math.round(pct))) + '%';
        }

        function setDriveStatusBadge(state, text) {
            const pill = document.getElementById('drive-conn-status-pill');
            if (!pill) return;
            if (state === 'ok') {
                pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-yuyen-emerald border border-emerald-300';
                pill.innerHTML = `<span class="w-2 h-2 rounded-full bg-yuyen-emerald"></span><span>${escapeHtml(text)}</span>`;
            } else if (state === 'error') {
                pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-800 border border-red-300';
                pill.innerHTML = `<span class="w-2 h-2 rounded-full bg-red-600"></span><span>${escapeHtml(text)}</span>`;
            } else {
                pill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-950 border border-amber-300';
                pill.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>${escapeHtml(text)}</span>`;
            }
        }

        function updateDriveModalSummary() {
            const cfg = getDriveBackupConfig();
            setVal('cfg-drive-gas-url', cfg.effectiveUrl);
            setVal('cfg-drive-secret-key', getAdminSecretKey());
            setVal('cfg-drive-folder-name', cfg.folderName);
            const autoCb = document.getElementById('cfg-drive-auto-backup');
            if (autoCb) autoCb.checked = !!cfg.autoBackupOnSave;

            const jsonStr = JSON.stringify(appState);
            const prodCnt = (appState.products || []).length;
            const cliCnt = (appState.clients || []).length;
            setText('drive-local-size-pill', `ข้อมูลในเครื่อง: ${prodCnt} สินค้า • ${cliCnt} ลูกค้า (${formatBytesThai(jsonStr.length)})`);

            const syncEl = document.getElementById('drive-last-sync-text');
            if (syncEl) {
                if (cfg.lastBackupAt) {
                    syncEl.textContent = `สำรองขึ้นคลาวด์ล่าสุด: ${cfg.lastBackupAt}${cfg.lastBackupFile ? ' (' + cfg.lastBackupFile + ')' : ''}`;
                } else {
                    syncEl.textContent = `พร้อมเชื่อมต่อเข้าโฟลเดอร์ "${cfg.folderName}/${WEB_PORTAL_VERSION}" บน Google Drive ส่วนตัว`;
                }
            }
            const linkEl = document.getElementById('drive-open-folder-link');
            if (linkEl) {
                if (cfg.lastFolderUrl) {
                    linkEl.href = cfg.lastFolderUrl;
                    linkEl.classList.remove('hidden');
                } else {
                    linkEl.classList.add('hidden');
                }
            }
        }

        function openCloudDriveModal() {
            updateDriveModalSummary();
            updatePublicSyncStatusPanel();
            const m = document.getElementById('cloud-drive-modal');
            if (m) m.classList.remove('hidden');
            // Silently check & load existing backups list when modal opens if URL is set
            const cfg = getDriveBackupConfig();
            if (cfg.effectiveUrl) {
                refreshGoogleDriveBackupList(true);
            }
        }

        function closeCloudDriveModal() {
            const m = document.getElementById('cloud-drive-modal');
            if (m) m.classList.add('hidden');
        }

        function saveDriveBackupConfig(silent = false) {
            const urlVal = (getVal('cfg-drive-gas-url', '') || '').trim();
            const keyVal = (getVal('cfg-drive-secret-key', '') || '').trim();
            const folderVal = (getVal('cfg-drive-folder-name', '') || '').trim() || 'Yuyen_Website_Backups';
            const autoVal = !!(document.getElementById('cfg-drive-auto-backup') && document.getElementById('cfg-drive-auto-backup').checked);

            setAdminSecretKey(keyVal);
            if (!appState.notificationConfig) appState.notificationConfig = JSON.parse(JSON.stringify(defaultState.notificationConfig));
            if (urlVal && !appState.notificationConfig.gasWebhookUrl) {
                appState.notificationConfig.gasWebhookUrl = urlVal;
            }
            appState.driveBackupConfig = {
                ...getDriveBackupConfig(),
                gasUrl: urlVal,
                folderName: folderVal,
                autoBackupOnSave: autoVal
            };
            saveState(true);
            updateDriveModalSummary();
            populateNotificationConfigForm();
            if (!silent) {
                showToast('บันทึกการตั้งค่า Google Drive ส่วนตัวเรียบร้อยแล้วครับ\nแนะนำให้กด "1. ทดสอบการเชื่อมต่อ" เพื่อยืนยันสิทธิ์เข้าถึงโฟลเดอร์', 'success', 6500);
            }
        }

        function renderDriveBackupsList(backups) {
            const wrap = document.getElementById('drive-backups-list');
            if (!wrap) return;
            if (!Array.isArray(backups) || backups.length === 0) {
                wrap.innerHTML = '<div class="text-center py-6 text-xs text-slate-600">ยังไม่มีไฟล์สำรองในโฟลเดอร์ Google Drive นี้ — กดปุ่ม "2. สำรองขึ้นคลาวด์ทันที" เพื่อสร้างไฟล์แรกครับ</div>';
                return;
            }
            wrap.innerHTML = backups.map((b, idx) => {
                const safeId = String(b.fileId || '').replace(/'/g, "\\'");
                const safeName = escapeHtml(b.fileName || 'backup.json');
                return `
                <div class="p-3 rounded-xl ${idx === 0 ? 'bg-emerald-50/90 border-2 border-yuyen-lime/80' : 'bg-[#F7FCF9] border border-emerald-200'} flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-1.5">
                            ${idx === 0 ? '<span class="px-2 py-0.5 rounded-full bg-yuyen-dark text-yuyen-bright text-[10px] font-extrabold shrink-0">ล่าสุด</span>' : ''}
                            <span class="px-1.5 py-0.5 rounded bg-white border border-emerald-200 text-yuyen-emerald text-[10px] font-bold shrink-0">${escapeHtml(b.version || 'Drive')}</span>
                            <span class="font-extrabold text-yuyen-dark truncate">${safeName}</span>
                        </div>
                        <div class="text-[11px] text-slate-700 mt-0.5">บันทึกเมื่อ: ${escapeHtml(b.updatedAt || '-')} • ขนาด ${formatBytesThai(b.sizeBytes)}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="restoreLatestFromGoogleDrive('${safeId}')" class="px-3 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-amber-950 font-extrabold text-[11px] shadow-sm">กู้คืนไฟล์นี้</button>
                        <button type="button" onclick="deleteGoogleDriveBackup('${safeId}', '${safeName.replace(/'/g, "\\'")}')" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-emerald-200 text-slate-600 hover:text-red-700 font-bold text-[11px]">ลบ</button>
                    </div>
                </div>`;
            }).join('');
        }

        async function testGoogleDriveConnection(silent = false) {
            if (!silent) saveDriveBackupConfig(true);
            const cfg = getDriveBackupConfig();
            const secretKey = getAdminSecretKey();
            if (!cfg.effectiveUrl) {
                setDriveStatusBadge('warn', 'ยังไม่ได้ใส่ Web App URL');
                if (!silent) showToast('กรุณากรอก Google Apps Script Web App URL (ลงท้ายด้วย /exec) ก่อนครับ', 'warning', 4200);
                return false;
            }
            const btn = document.getElementById('btn-drive-test');
            if (btn && !silent) btn.disabled = true;
            setDriveProgress(true, 'กำลังทดสอบการเชื่อมต่อตรงเข้า Google Drive ส่วนตัว...', 45);
            try {
                const qs = new URLSearchParams({
                    action: 'drive_test',
                    key: secretKey,
                    folderName: cfg.folderName,
                    _t: String(Date.now())
                }).toString();
                const res = await fetch(`${cfg.effectiveUrl}${cfg.effectiveUrl.includes('?') ? '&' : '?'}${qs}`, { method: 'GET', redirect: 'follow' });
                const data = await res.json();

                if (data && data.status === 'unauthorized') {
                    setDriveStatusBadge('error', 'รหัสลับแอดมินไม่ตรงกัน');
                    if (!silent) showToast('เชื่อมต่อไม่ผ่าน: รหัสลับแอดมิน (ADMIN_SECRET_KEY) ไม่ตรงกับใน Google Apps Script กรุณาตั้งให้ตรงกันทั้ง 2 ฝั่งครับ', 'warning', 4200);
                    return false;
                }
                if (data && data.status === 'ok' && data.driveConnected) {
                    setDriveStatusBadge('ok', `เชื่อมต่อ Google Drive สำเร็จ (${data.scriptVersion || WEB_PORTAL_VERSION})`);
                    if (data.folderUrl) {
                        appState.driveBackupConfig = Object.assign({}, getDriveBackupConfig(), { lastFolderUrl: data.folderUrl });
                        saveState(true);
                    }
                    if (data.latestBackup) {
                        appState.driveBackupConfig.lastBackupAt = data.latestBackup.updatedAt || appState.driveBackupConfig.lastBackupAt;
                        appState.driveBackupConfig.lastBackupFile = data.latestBackup.fileName || appState.driveBackupConfig.lastBackupFile;
                    }
                    updateDriveModalSummary();
                    renderDriveBackupsList(data.backups || []);
                    setDriveProgress(true, 'ทดสอบการเชื่อมต่อสำเร็จ!', 100);
                    setTimeout(() => setDriveProgress(false), 1200);
                    if (!silent) {
                        const latestMsg = data.latestBackup
                            ? `\nไฟล์สำรองล่าสุด: ${data.latestBackup.fileName}\nบันทึกเมื่อ: ${data.latestBackup.updatedAt} (${formatBytesThai(data.latestBackup.sizeBytes)})`
                            : '\n(ยังไม่มีไฟล์สำรอง — พร้อมกดสำรองขึ้นคลาวด์ทันที)';
                        showToast(`เชื่อมต่อตรงกับ Google Drive ส่วนตัวสำเร็จ! ✓\n\n• โฟลเดอร์ปลายทาง: ${data.folderName}\n• เวอร์ชันสคริปต์: ${data.scriptVersion || 'V.4.03'}\n• จำนวนไฟล์สำรองทั้งหมด: ${data.totalBackups} ไฟล์${latestMsg}`, 'success', 6500);
                    }
                    return true;
                } else {
                    setDriveStatusBadge('warn', 'สคริปต์ยังเป็นเวอร์ชันเก่า (ยังไม่มีระบบ Drive)');
                    if (!silent) {
                        showToast('เชื่อมต่อ Web App ได้ แต่โค้ดใน Google Apps Script ยังเป็นเวอร์ชันเก่าที่ยังไม่รองรับสำรองเข้า Google Drive ครับ\n\nวิธีอัปเดต (30 วินาที):\n1. กดปุ่ม "ดู & คัดลอกโค้ด Apps Script (V.4.03)"\n2. นำไปวางทับใน script.google.com\n3. กด Deploy → Manage deployments → ไอคอนดินสอ → เปลี่ยนเป็น New version → กด Deploy (ลิงก์เดิมไม่ต้องแก้ครับ)', 'success', 6500);
                    }
                    return false;
                }
            } catch (err) {
                console.warn('Drive test error:', err);
                setDriveStatusBadge('error', 'เชื่อมต่อไม่สำเร็จ');
                if (!silent) {
                    showToast('เชื่อมต่อ Google Apps Script ไม่สำเร็จครับ\nกรุณาตรวจสอบว่า:\n1. URL ลงท้ายด้วย /exec ถูกต้อง\n2. ตั้งสิทธิ์ Web App เป็น "ทุกคน (Anyone)"\n3. กดอนุญาตสิทธิ์ Google Drive ตอน Deploy เรียบร้อยแล้ว', 'warning', 6500);
                }
                return false;
            } finally {
                if (btn) btn.disabled = false;
                if (silent) setDriveProgress(false);
            }
        }

        async function refreshGoogleDriveBackupList(silent = false) {
            return await testGoogleDriveConnection(silent);
        }

        async function backupWebsiteToGoogleDrive(silent = false) {
            if (isDriveBusy) {
                if (!silent) showToast('ระบบกำลังสำรอง/กู้คืนข้อมูลอยู่ กรุณารอสักครู่ครับ', 'warning', 4200);
                return false;
            }
            const modalEl = document.getElementById('cloud-drive-modal');
            if (!silent && modalEl && !modalEl.classList.contains('hidden')) {
                saveDriveBackupConfig(true);
            }
            const cfg = getDriveBackupConfig();
            const secretKey = getAdminSecretKey();
            if (!cfg.effectiveUrl) {
                if (!silent) {
                    openCloudDriveModal();
                    showToast('กรุณาระบุ Google Apps Script Web App URL ก่อนสำรองขึ้นคลาวด์ครับ', 'warning', 4200);
                }
                return false;
            }

            isDriveBusy = true;
            const hdrQuickBtn = document.getElementById('admin-header-quick-backup-btn');
            const modalBtn = document.getElementById('btn-drive-backup');
            if (hdrQuickBtn) hdrQuickBtn.textContent = 'กำลังสำรอง...';
            if (modalBtn) modalBtn.disabled = true;
            setDriveProgress(true, 'กำลังเตรียมชุดข้อมูลและภาพ HD ทั้งหมด...', 15);

            try {
                // Build clean backup snapshot with version tag
                const snapshot = Object.assign({}, stripSensitiveState(appState), {
                    _backupPortalVersion: WEB_PORTAL_VERSION,
                    _backedUpAt: new Date().toISOString()
                });
                const jsonText = JSON.stringify(snapshot);
                const stamp = (() => {
                    const d = new Date();
                    const pad = n => String(n).padStart(2, '0');
                    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
                })();
                const fileName = `yuyen_website_backup_${WEB_PORTAL_VERSION}_${stamp}.json`;

                let data = null;
                const SINGLE_POST_LIMIT = 2800000; // ~2.8 MB safe threshold for single GAS POST

                if (jsonText.length <= SINGLE_POST_LIMIT) {
                    setDriveProgress(true, `กำลังอัปโหลดตรงเข้า Google Drive (${formatBytesThai(jsonText.length)})...`, 55);
                    const res = await fetch(cfg.effectiveUrl, {
                        method: 'POST',
                        redirect: 'follow',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({
                            action: 'drive_backup_save',
                            key: secretKey,
                            folderName: cfg.folderName,
                            version: WEB_PORTAL_VERSION,
                            fileName: fileName,
                            backupJson: jsonText
                        })
                    });
                    data = await res.json();
                } else {
                    // Chunked direct upload to Google Drive for huge HD photo catalogs!
                    const CHUNK_SIZE = 2200000;
                    const totalChunks = Math.ceil(jsonText.length / CHUNK_SIZE);
                    const uploadId = 'up_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
                    for (let i = 0; i < totalChunks; i++) {
                        const pct = 15 + Math.round(((i + 0.5) / totalChunks) * 70);
                        setDriveProgress(true, `กำลังส่งข้อมูลภาพ HD ส่วนที่ ${i + 1} / ${totalChunks} เข้า Google Drive...`, pct);
                        const chunkRes = await fetch(cfg.effectiveUrl, {
                            method: 'POST',
                            redirect: 'follow',
                            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                            body: JSON.stringify({
                                action: 'drive_backup_chunk',
                                key: secretKey,
                                folderName: cfg.folderName,
                                uploadId: uploadId,
                                chunkIndex: i,
                                chunkData: jsonText.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
                            })
                        });
                        const chunkData = await chunkRes.json();
                        if (!chunkData || chunkData.status !== 'ok') {
                            throw new Error((chunkData && chunkData.message) || `ส่งส่วนที่ ${i + 1} ไม่สำเร็จ`);
                        }
                    }
                    setDriveProgress(true, 'กำลังรวมไฟล์สำรองบน Google Drive...', 92);
                    const finRes = await fetch(cfg.effectiveUrl, {
                        method: 'POST',
                        redirect: 'follow',
                        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                        body: JSON.stringify({
                            action: 'drive_backup_finalize',
                            key: secretKey,
                            folderName: cfg.folderName,
                            version: WEB_PORTAL_VERSION,
                            fileName: fileName,
                            uploadId: uploadId,
                            totalChunks: totalChunks
                        })
                    });
                    data = await finRes.json();
                }

                if (data && data.status === 'unauthorized') {
                    setDriveStatusBadge('error', 'รหัสลับแอดมินไม่ตรงกัน');
                    if (!silent) showToast('สำรองไม่สำเร็จ: รหัสลับแอดมิน (ADMIN_SECRET_KEY) ไม่ตรงกับใน Google Apps Script ครับ', 'warning', 4200);
                    return false;
                }
                if (data && data.status === 'ok' && data.fileId) {
                    appState.driveBackupConfig = Object.assign({}, getDriveBackupConfig(), {
                        lastBackupAt: data.updatedAt || new Date().toLocaleString('th-TH'),
                        lastBackupFile: data.fileName || fileName,
                        lastFolderUrl: data.folderUrl || cfg.lastFolderUrl || ''
                    });
                    saveState(true);
                    updateDriveModalSummary();
                    setDriveStatusBadge('ok', `สำรองขึ้น Drive สำเร็จ (${data.updatedAt || 'ล่าสุด'})`);
                    setDriveProgress(true, 'สำรองข้อมูลขึ้น Google Drive เรียบร้อยแล้ว ✓', 100);
                    setTimeout(() => setDriveProgress(false), 1800);
                    // Refresh backup list quietly if modal is visible
                    if (modalEl && !modalEl.classList.contains('hidden')) {
                        refreshGoogleDriveBackupList(true);
                    }
                    if (!silent) {
                        showToast(`สำรองข้อมูลเว็บไซต์ทั้งหมดขึ้น Google Drive สำเร็จแล้ว! ✓\n\n• ไฟล์: ${data.fileName}\n• โฟลเดอร์: ${data.folderName}\n• ขนาดไฟล์: ${formatBytesThai(data.sizeBytes)}\n• เวลาบันทึก: ${data.updatedAt}`, 'success', 6500);
                    }
                    return true;
                } else {
                    setDriveStatusBadge('warn', 'ต้องอัปเดตโค้ด Apps Script เป็น V.4.03');
                    if (!silent) {
                        showToast('สำรองข้อมูลไม่สำเร็จ: ' + ((data && data.message) || 'กรุณาตรวจสอบว่าอัปเดตโค้ด Google Apps Script เป็นเวอร์ชัน V.4.03 และกด Deploy New version แล้วหรือยังครับ'), 'warning', 4200);
                    }
                    return false;
                }
            } catch (err) {
                console.warn('Drive backup error:', err);
                setDriveStatusBadge('error', 'สำรองขึ้นคลาวด์ไม่สำเร็จ');
                setDriveProgress(false);
                if (!silent) {
                    showToast('เกิดข้อผิดพลาดขณะสำรองขึ้น Google Drive:\n' + String(err && err.message ? err.message : err) + '\n\nกรุณากด "1. ทดสอบการเชื่อมต่อ" เพื่อตรวจสอบโค้ด Apps Script V.4.03 และสิทธิ์ Google Drive ครับ', 'warning', 6500);
                }
                return false;
            } finally {
                isDriveBusy = false;
                if (hdrQuickBtn) hdrQuickBtn.textContent = 'สำรองขึ้นคลาวด์';
                if (modalBtn) modalBtn.disabled = false;
            }
        }

        async function restoreLatestFromGoogleDrive(specificFileId = null) {
            if (isDriveBusy) return showToast('ระบบกำลังทำงานอยู่ กรุณารอสักครู่ครับ', 'warning', 4800);
            const cfg = getDriveBackupConfig();
            const secretKey = getAdminSecretKey();
            if (!cfg.effectiveUrl) {
                openCloudDriveModal();
                return showToast('กรุณาระบุ Google Apps Script Web App URL ก่อนกู้คืนข้อมูลครับ', 'warning', 4800);
            }
            const confirmMsg = specificFileId
                ? 'ต้องการกู้คืนข้อมูลเว็บไซต์จากไฟล์สำรองชุดนี้กลับมาที่เครื่องใช่หรือไม่?\n(ข้อมูลและรูปภาพปัจจุบันในเครื่องจะถูกแทนที่ด้วยชุดสำรองจาก Google Drive)'
                : 'ต้องการกู้คืนข้อมูลล่าสุดจาก Google Drive กลับมาที่เครื่องใช่หรือไม่?\n(ระบบจะดึงไฟล์สำรองใหม่สุดพร้อมรูปภาพ HD กลับมาอัปเดตหน้าเว็บทันที)';
            if (!(await showConfirmModal(confirmMsg, { title: 'ยืนยันการกู้คืนข้อมูล', confirmText: 'กู้คืนข้อมูล' }))) return;

            isDriveBusy = true;
            const restoreBtn = document.getElementById('btn-drive-restore-latest');
            if (restoreBtn) restoreBtn.disabled = true;
            setDriveProgress(true, 'กำลังดึงไฟล์สำรองล่าสุดจาก Google Drive ส่วนตัว...', 35);

            try {
                const params = {
                    action: 'drive_restore',
                    key: secretKey,
                    folderName: cfg.folderName,
                    _t: String(Date.now())
                };
                if (specificFileId) params.fileId = specificFileId;
                const qs = new URLSearchParams(params).toString();
                const res = await fetch(`${cfg.effectiveUrl}${cfg.effectiveUrl.includes('?') ? '&' : '?'}${qs}`, { method: 'GET', redirect: 'follow' });
                const data = await res.json();

                if (data && data.status === 'unauthorized') {
                    setDriveStatusBadge('error', 'รหัสลับแอดมินไม่ตรงกัน');
                    return showToast('กู้คืนไม่สำเร็จ: รหัสลับแอดมิน (ADMIN_SECRET_KEY) ไม่ตรงกับใน Google Apps Script ครับ', 'warning', 4800);
                }
                if (data && data.status === 'empty') {
                    setDriveProgress(false);
                    return showToast(data.message || 'ยังไม่มีไฟล์สำรองอยู่ใน Google Drive ครับ', 'success', 4800);
                }

                let rawJsonText = '';
                if (data && data.status === 'chunked_required' && data.fileId) {
                    const totalLen = Number(data.totalLength) || 0;
                    const SLICE = 3000000;
                    const parts = [];
                    let offset = 0;
                    while (offset < totalLen) {
                        const pct = 35 + Math.round((offset / Math.max(1, totalLen)) * 55);
                        setDriveProgress(true, `กำลังดาวน์โหลดไฟล์สำรองภาพ HD (${formatBytesThai(offset)} / ${formatBytesThai(totalLen)})...`, pct);
                        const cqs = new URLSearchParams({
                            action: 'drive_restore',
                            key: secretKey,
                            folderName: cfg.folderName,
                            fileId: data.fileId,
                            offset: String(offset),
                            length: String(SLICE),
                            _t: String(Date.now())
                        }).toString();
                        const cres = await fetch(`${cfg.effectiveUrl}${cfg.effectiveUrl.includes('?') ? '&' : '?'}${cqs}`, { method: 'GET', redirect: 'follow' });
                        const cdata = await cres.json();
                        if (!cdata || cdata.status !== 'ok') throw new Error('ดาวน์โหลดส่วนของไฟล์ไม่สำเร็จ');
                        parts.push(String(cdata.chunk || ''));
                        offset += SLICE;
                    }
                    rawJsonText = parts.join('');
                } else if (data && data.status === 'ok' && data.backupJson) {
                    rawJsonText = data.backupJson;
                } else {
                    throw new Error((data && data.message) || 'ไม่พบข้อมูลสำรอง หรือสคริปต์ยังไม่ได้อัปเดตเป็น V.4.03');
                }

                setDriveProgress(true, 'กำลังนำเข้าข้อมูลและรูปภาพ HD ลงเครื่อง...', 92);
                const parsed = JSON.parse(rawJsonText);
                if (!parsed || !Array.isArray(parsed.products)) {
                    throw new Error('โครงสร้างไฟล์สำรองไม่ถูกต้อง');
                }

                // Preserve current active Drive URL/folder config if restored file had older blank values
                const curDriveCfg = getDriveBackupConfig();
                appState = mergeWithDefaults(parsed);
                if (!appState.driveBackupConfig.gasUrl && curDriveCfg.gasUrl) {
                    appState.driveBackupConfig.gasUrl = curDriveCfg.gasUrl;
                }
                if (!appState.driveBackupConfig.folderName) {
                    appState.driveBackupConfig.folderName = curDriveCfg.folderName;
                }
                appState.driveBackupConfig.lastBackupAt = data.updatedAt || appState.driveBackupConfig.lastBackupAt;
                appState.driveBackupConfig.lastBackupFile = data.fileName || appState.driveBackupConfig.lastBackupFile;

                saveState(true);
                renderProducts();
                renderServiceRates();
                renderGalleries();
                renderClientsMarquee();
                renderNews();
                renderPromoUI();
                populateContentEditorForm();
                populatePromoEditorForm();
                populateNotificationConfigForm();
                renderAdminLists();
                updateDriveModalSummary();

                setDriveStatusBadge('ok', 'กู้คืนข้อมูลล่าสุดสำเร็จ ✓');
                setDriveProgress(true, 'กู้คืนข้อมูลกลับมาที่เครื่องเรียบร้อยแล้ว ✓', 100);
                setTimeout(() => setDriveProgress(false), 1800);

                showToast(`กู้คืนข้อมูลจาก Google Drive กลับมาที่เครื่องเรียบร้อยแล้ว! ✓\n\n• ไฟล์ที่กู้คืน: ${data.fileName}\n• บันทึกเมื่อ: ${data.updatedAt}\n• สินค้าทั้งหมด: ${(appState.products || []).length} รายการ\n• โลโก้ลูกค้า: ${(appState.clients || []).length} แห่ง`, 'success', 6500);
            } catch (err) {
                console.warn('Drive restore error:', err);
                setDriveProgress(false);
                setDriveStatusBadge('error', 'กู้คืนข้อมูลไม่สำเร็จ');
                showToast('กู้คืนข้อมูลจาก Google Drive ไม่สำเร็จ:\n' + String(err && err.message ? err.message : err), 'warning', 6500);
            } finally {
                isDriveBusy = false;
                if (restoreBtn) restoreBtn.disabled = false;
            }
        }

        async function deleteGoogleDriveBackup(fileId, fileName) {
            if (!(await showConfirmModal(`ต้องการย้ายไฟล์สำรอง "${fileName}" ลงถังขยะใน Google Drive หรือไม่?`))) return;
            const cfg = getDriveBackupConfig();
            const secretKey = getAdminSecretKey();
            try {
                const res = await fetch(cfg.effectiveUrl, {
                    method: 'POST',
                    redirect: 'follow',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        action: 'drive_backup_delete',
                        key: secretKey,
                        folderName: cfg.folderName,
                        fileId: fileId
                    })
                });
                const data = await res.json();
                if (data && data.status === 'ok') {
                    await refreshGoogleDriveBackupList(true);
                } else {
                    showToast('ลบไฟล์ไม่สำเร็จ: ' + ((data && data.message) || ''), 'warning', 4200);
                }
            } catch (err) {
                showToast('ไม่สามารถลบไฟล์บน Google Drive ได้: ' + String(err), 'success', 4200);
            }
        }

        function scheduleAutoDriveBackupIfEnabled() {
            if (!isAdminLoggedIn) return;
            const cfg = getDriveBackupConfig();
            if (!cfg.autoBackupOnSave || !cfg.effectiveUrl) return;
            if (driveAutoBackupTimer) clearTimeout(driveAutoBackupTimer);
            driveAutoBackupTimer = setTimeout(() => {
                backupWebsiteToGoogleDrive(true);
            }, 4500);
        }

                function exportBackupJSON() {
            const blob = new Blob([JSON.stringify(stripSensitiveState(appState), null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'yuyen_website_backup_v5_03.json';
            a.click();
        }

        function importBackupJSON(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const parsed = JSON.parse(ev.target.result);
                    if (parsed && parsed.products) {
                        appState = mergeWithDefaults(parsed);
                        saveState();
                        renderAdminLists();
                        showToast('นำเข้าข้อมูลสำรองเรียบร้อยแล้วครับ', 'success', 4200);
                    }
                } catch (err) {
                    showToast('ไฟล์สำรองไม่ถูกต้อง กรุณาเลือกไฟล์ .json ที่ส่งออกจากระบบ', 'warning', 4200);
                }
            };
            reader.readAsText(file);
        }

        function populatePromoEditorForm() {
            const p = getPromoState();
            const enEl = document.getElementById('cfg-promo-enabled');
            if (enEl) enEl.checked = !!p.enabled;
            setVal('cfg-promo-mode', p.displayMode || 'card');
            setVal('cfg-promo-badge', p.badge || '');
            setVal('cfg-promo-cta', p.ctaText || '');
            setVal('cfg-promo-title', p.title || '');
            setVal('cfg-promo-subtitle', p.subtitle || '');
            setVal('cfg-promo-normal', p.normalPrice || 0);
            setVal('cfg-promo-price', p.promoPrice || 0);
            setVal('cfg-promo-unit', p.priceUnitText || '');
            setVal('cfg-promo-highlights', (Array.isArray(p.highlights) ? p.highlights : []).join('\n'));
            setVal('cfg-promo-validity', p.validity || '');
            const prev = document.getElementById('admin-promo-preview');
            if (prev) {
                prev.src = p.img || defaultState.promo.img;
                prev.onerror = function() { this.onerror = null; this.src = DEFAULT_HERO_DATA; };
            }
        }

        function applyPromoTemplate(key) {
            const tpl = PROMO_TEMPLATES[key];
            if (!tpl) return;
            appState.promo = Object.assign({}, getPromoState(), JSON.parse(JSON.stringify(tpl)), { enabled: true });
            populatePromoEditorForm();
            saveState();
            showToast('นำเข้าเทมเพลตโปรโมชั่นเรียบร้อยแล้ว สามารถปรับแก้ตัวเลขหรือรูปภาพเพิ่มเติมแล้วกด "บันทึกโปรโมชั่น" ได้เลยครับ', 'success', 4200);
        }

        async function uploadPromoImage(e) {
            if (!e.target.files[0]) return;
            const imgData = await resizeImageFile(e.target.files[0], 1800, { mode: 'smart', autoSmoothBg: true, quality: 0.95 });
            if (!appState.promo) appState.promo = JSON.parse(JSON.stringify(defaultState.promo));
            appState.promo.img = imgData;
            const prev = document.getElementById('admin-promo-preview');
            if (prev) prev.src = imgData;
            e.target.value = '';
            saveState();
            showToast('อัปโหลดรูปภาพโปรโมชั่นเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function savePromoConfig() {
            const cur = getPromoState();
            const hlRaw = (document.getElementById('cfg-promo-highlights').value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
            appState.promo = {
                ...cur,
                enabled: !!document.getElementById('cfg-promo-enabled').checked,
                displayMode: document.getElementById('cfg-promo-mode').value || 'card',
                badge: document.getElementById('cfg-promo-badge').value.trim(),
                ctaText: document.getElementById('cfg-promo-cta').value.trim() || 'รับสิทธิ์โปรโมชั่นนี้',
                title: document.getElementById('cfg-promo-title').value.trim() || cur.title,
                subtitle: document.getElementById('cfg-promo-subtitle').value.trim(),
                normalPrice: parseInt(document.getElementById('cfg-promo-normal').value) || 0,
                promoPrice: parseInt(document.getElementById('cfg-promo-price').value) || 0,
                priceUnitText: document.getElementById('cfg-promo-unit').value.trim(),
                highlights: hlRaw,
                validity: document.getElementById('cfg-promo-validity').value.trim()
            };
            try { localStorage.removeItem(PROMO_DISMISS_KEY); } catch(e) {}
            saveState();
            showToast('บันทึกการตั้งค่าป๊อปอัพโปรโมชั่นประจำเดือนเรียบร้อยแล้วครับ', 'success', 4200);
        }

        function previewPromoPopupFromAdmin() {
            savePromoConfig();
            openPromoModal(true);
        }

        async function resetDefaultPromo() {
            if (!(await showConfirmModal('ต้องการคืนค่าป๊อปอัพโปรโมชั่นกลับเป็นค่าเริ่มต้นหรือไม่?'))) return;
            appState.promo = JSON.parse(JSON.stringify(defaultState.promo));
            try { localStorage.removeItem(PROMO_DISMISS_KEY); } catch(e) {}
            populatePromoEditorForm();
            saveState();
            showToast('คืนค่าโปรโมชั่นเริ่มต้นเรียบร้อยแล้วครับ', 'success', 4200);
        }

        window.addEventListener('DOMContentLoaded', () => {

            applyBrandingToDOM();
            renderHeroSlideshow();
            renderBrandSelects();
            renderCategorySelects();
            calcBTU();
            renderProducts();
            renderServiceRates();
            renderGalleries();
            renderGalleryEditorPhotos();
            renderClientsMarquee();
            renderNews();
            renderPromoUI();
            generateCaptcha();
            updateCartUI();
            updateNotificationUI();
            checkSecretAdminUrlOrRememberedDevice();
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) {
                    if (isAdminLoggedIn) {
                        syncInquiriesFromCloud(true);
                    }
                    const nowMs = Date.now();
                    if (nowMs - lastPublicCloudCheckAt > 60000) {
                        syncPublicCatalogFromCloud(false, true);
                    }
                }
            });
            setTimeout(() => openPromoModal(false), 1200);
            // One-time silent auto-clean for any existing uploaded raster client logos (e.g. JAS ASSET)
            if (!appState.cleanedClientLogosV10) {
                cleanAllExistingClientLogos(true);
            }
            // V.3.05: Hydrate full HD state from IndexedDB if newer, then auto-smooth any old black-bg uploaded product images!
            (async () => {
                const idbRec = await loadStateFromIDB();
                if (idbRec && idbRec.data) {
                    const localTs = Number(appState._lastSavedAt || 0);
                    const idbTs = Number(idbRec.data._lastSavedAt || idbRec.updatedAt || 0);
                    if (idbTs > localTs) {
                        appState = mergeWithDefaults(idbRec.data);
                        applyBrandingToDOM();
                        renderHeroSlideshow();
                        renderBrandSelects();
                        renderCategorySelects();
                        renderProducts();
                        renderServiceRates();
                        renderGalleries();
                        renderClientsMarquee();
                        renderNews();
                        renderPromoUI();
                        updateNotificationUI();
                    }
                }
                if (!appState.autoRepairedCategoriesV308) {
                    autoFixAllProductCategories(true);
                }
                if (!appState.autoSmoothedProductsV305) {
                    await smoothAllExistingProductImages(true);
                }
                // V.5.01: ดึงข้อมูลสินค้าและราคาชุดล่าสุดจาก Google Drive มาแสดงอัตโนมัติในทุกอุปกรณ์
                await syncPublicCatalogFromCloud(false, true);
            })();
        });

        function applyMarkup20Round100() {
            const el = document.getElementById('new-prod-unit');
            if (!el) return;
            const base = parseFloat(el.value);
            if (isNaN(base) || base <= 0) {
                if (typeof showToast === 'function') showToast('กรุณากรอกราคาต้นทางก่อนกดปุ่ม +20% ปัดร้อย ครับ', 'warning');
                return;
            }
            const rounded = Math.ceil((base * 1.20) / 100) * 100;
            el.value = rounded;
            if (typeof showToast === 'function') {
                showToast(`คำนวณ +20% ปัดเศษหลักร้อย: ${base.toLocaleString()} → ${rounded.toLocaleString()} ฿`, 'success', 3500);
            }
        }

        function applyMarkup20ToRow(id) {
            const el = document.getElementById('edit-unit-' + id);
            if (!el) return;
            const base = parseFloat(el.value);
            if (isNaN(base) || base <= 0) {
                if (typeof showToast === 'function') showToast('กรุณากรอกราคาต้นทางก่อนกดปุ่ม +20% ครับ', 'warning');
                return;
            }
            const rounded = Math.ceil((base * 1.20) / 100) * 100;
            el.value = rounded;
            if (typeof showToast === 'function') {
                showToast(`คำนวณ +20% ปัดหลักร้อย: ${base.toLocaleString()} → ${rounded.toLocaleString()} ฿ (กด "บันทึก" เพื่อยืนยัน)`, 'success', 4000);
            }
        }

        /* ==================== V.5.01 PUBLIC LIVE CLOUD AUTO-SYNC ENGINE ==================== */
        let isPublicCloudSyncing = false;
        let lastPublicCloudCheckAt = 0;

        function getPublicCloudSyncMeta() {
            try {
                const raw = localStorage.getItem(PUBLIC_CLOUD_SYNC_META_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (e) {
                return null;
            }
        }

        function setPublicCloudSyncMeta(meta) {
            try {
                localStorage.setItem(PUBLIC_CLOUD_SYNC_META_KEY, JSON.stringify(meta || {}));
            } catch (e) {}
        }

        function getPublicCloudGasUrl() {
            const officialUrl = (typeof PUBLIC_CLOUD_GAS_URL !== 'undefined' ? PUBLIC_CLOUD_GAS_URL : '').trim();
            if (typeof isAdminLoggedIn === 'undefined' || !isAdminLoggedIn) {
                if (officialUrl) return officialUrl;
            }
            const cfg = (typeof getDriveBackupConfig === 'function') ? getDriveBackupConfig() : {};
            return ((cfg && cfg.effectiveUrl) || officialUrl || '').trim();
        }

        function updatePublicSyncStatusPanel() {
            const badgeEl = document.getElementById('public-sync-status-badge');
            const metaEl = document.getElementById('public-sync-meta-text');
            const warnBox = document.getElementById('public-sync-url-mismatch-box');
            const warnUrlEl = document.getElementById('public-sync-mismatch-url');
            const meta = getPublicCloudSyncMeta();

            if (badgeEl) {
                if (meta && meta.updatedAt) {
                    badgeEl.textContent = 'ซิงก์ล่าสุด: ' + meta.updatedAt;
                    badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-yuyen-dark border border-emerald-300';
                } else {
                    badgeEl.textContent = 'พร้อมซิงก์อัตโนมัติ (V.5.01)';
                    badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300';
                }
            }
            if (metaEl && meta && meta.fileName) {
                metaEl.textContent = `ไฟล์สาธารณะล่าสุดที่ทุกเครื่องได้รับ: ${meta.fileName} (${meta.productsCount || '-'} รายการ)`;
            }

            if (warnBox) {
                const curUrl = getPublicCloudGasUrl();
                const defUrl = (typeof PUBLIC_CLOUD_GAS_URL !== 'undefined' ? PUBLIC_CLOUD_GAS_URL : '').trim();
                const hasMismatch = !!(curUrl && defUrl && curUrl !== defUrl);
                warnBox.classList.toggle('hidden', !hasMismatch);
                if (hasMismatch && warnUrlEl) {
                    warnUrlEl.textContent = curUrl;
                }
            }
        }

        function copyCurrentGasUrlForGithub() {
            const curUrl = getPublicCloudGasUrl();
            if (!curUrl) return;
            const snippet = `const PUBLIC_CLOUD_GAS_URL = '${curUrl}';`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(snippet).then(() => {
                    if (typeof showToast === 'function') showToast('คัดลอกบรรทัด PUBLIC_CLOUD_GAS_URL เรียบร้อยแล้ว นำไปวางแทนบรรทัดเดิมใน assets/js/data.js บน GitHub ได้เลยครับ', 'success', 5500);
                }).catch(() => {});
            }
        }

        async function syncPublicCatalogFromCloud(forceRefresh = false, silent = true) {
            if (isPublicCloudSyncing) return { status: 'busy' };
            const gasUrl = getPublicCloudGasUrl();
            if (!gasUrl) return { status: 'no_url' };

            isPublicCloudSyncing = true;
            lastPublicCloudCheckAt = Date.now();
            try {
                const cachedMeta = forceRefresh ? null : getPublicCloudSyncMeta();
                const params = {
                    action: 'public_catalog',
                    _t: String(Date.now())
                };
                if (cachedMeta && cachedMeta.fileId && cachedMeta.updatedMs) {
                    params.knownFileId = String(cachedMeta.fileId);
                    params.knownUpdatedMs = String(cachedMeta.updatedMs);
                }
                const qs = new URLSearchParams(params).toString();
                const res = await fetch(`${gasUrl}${gasUrl.includes('?') ? '&' : '?'}${qs}`, { method: 'GET', redirect: 'follow' });
                const data = await res.json();

                if (!data) return { status: 'error' };
                if (data.status === 'unauthorized') {
                    // Apps Script ยังเป็นเวอร์ชันเก่า (ก่อน V.5.01) ที่ยังไม่เปิด action=public_catalog
                    if (!silent && typeof showToast === 'function') {
                        showToast('กรุณาอัปเดตโค้ด Google Apps Script เป็น V.5.01 และกด Deploy (New version) เพื่อให้ทุกเครื่องดึงข้อมูลอัตโนมัติได้ครับ', 'warning', 6500);
                    }
                    return { status: 'upgrade_needed' };
                }
                if (data.status === 'empty') {
                    if (!silent && typeof showToast === 'function') {
                        showToast('ยังไม่มีไฟล์สำรองใน Google Drive กรุณากด "2. สำรองขึ้นคลาวด์ทันที" ก่อน 1 ครั้งครับ', 'warning', 5000);
                    }
                    return { status: 'empty' };
                }
                if (data.status === 'not_modified') {
                    setPublicCloudSyncMeta({
                        ...(cachedMeta || {}),
                        fileId: data.fileId || (cachedMeta && cachedMeta.fileId),
                        fileName: data.fileName || (cachedMeta && cachedMeta.fileName),
                        updatedAt: data.updatedAt || (cachedMeta && cachedMeta.updatedAt),
                        updatedMs: Number(data.updatedMs || (cachedMeta && cachedMeta.updatedMs) || 0),
                        checkedAt: Date.now()
                    });
                    updatePublicSyncStatusPanel();
                    if (!silent && typeof showToast === 'function') {
                        showToast(`หน้าเว็บทุกเครื่องตรงกับข้อมูลล่าสุดบน Google Drive แล้ว (${data.updatedAt || ''})`, 'success', 4200);
                    }
                    return { status: 'not_modified' };
                }

                // ป้องกันการเขียนทับงานที่แอดมินกำลังแก้ไขอยู่บนเครื่องหลัก (ถ้าแอดมินล็อกอินอยู่และข้อมูลในเครื่องใหม่กว่า)
                const cloudUpdatedMs = Number(data.updatedMs || 0);
                const localTs = Number((appState && appState._lastSavedAt) || 0);
                if (!forceRefresh && typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn && localTs > cloudUpdatedMs + 5000) {
                    return { status: 'skipped_local_newer' };
                }

                let rawJsonText = '';
                if (data.status === 'chunked_required' && data.fileId) {
                    const totalLen = Number(data.totalLength) || 0;
                    const SLICE = 3000000;
                    const parts = [];
                    let offset = 0;
                    while (offset < totalLen) {
                        const cqs = new URLSearchParams({
                            action: 'public_catalog',
                            offset: String(offset),
                            length: String(SLICE),
                            _t: String(Date.now())
                        }).toString();
                        const cres = await fetch(`${gasUrl}${gasUrl.includes('?') ? '&' : '?'}${cqs}`, { method: 'GET', redirect: 'follow' });
                        const cdata = await cres.json();
                        if (!cdata || cdata.status !== 'ok') throw new Error('ดาวน์โหลดข้อมูลสาธารณะแบบแบ่งชิ้นไม่สำเร็จ');
                        parts.push(String(cdata.chunk || ''));
                        offset += SLICE;
                    }
                    rawJsonText = parts.join('');
                } else if (data.status === 'ok' && data.backupJson) {
                    rawJsonText = data.backupJson;
                } else {
                    return { status: 'error', message: data.message };
                }

                const parsed = JSON.parse(rawJsonText);
                if (!parsed || !Array.isArray(parsed.products)) return { status: 'invalid' };

                // คงค่า local inquiries / notificationConfig / driveBackupConfig ของเครื่องปัจจุบันไว้
                const prevInquiries = Array.isArray(appState.inquiries) ? appState.inquiries : [];
                const prevNotif = appState.notificationConfig ? JSON.parse(JSON.stringify(appState.notificationConfig)) : JSON.parse(JSON.stringify(defaultState.notificationConfig));
                const prevDrive = appState.driveBackupConfig ? JSON.parse(JSON.stringify(appState.driveBackupConfig)) : JSON.parse(JSON.stringify(defaultState.driveBackupConfig));

                parsed._fromPublicCloudSync = true;
                parsed.migratedDaikinBbairV410 = true;
                parsed.migratedCatalogGroupsV404 = true;

                appState = mergeWithDefaults(parsed);
                appState.inquiries = prevInquiries;
                appState.notificationConfig = Object.assign({}, prevNotif, {
                    lineForwardOption: parsed.notificationConfig ? parsed.notificationConfig.lineForwardOption !== false : prevNotif.lineForwardOption
                });
                appState.driveBackupConfig = prevDrive;
                appState._lastSavedAt = cloudUpdatedMs || Date.now();

                saveState(true);
                applyBrandingToDOM();
                renderHeroSlideshow();
                renderBrandSelects();
                renderCategorySelects();
                renderProducts();
                renderServiceRates();
                renderGalleries();
                renderClientsMarquee();
                renderNews();
                renderPromoUI();
                updateCartUI();
                if (typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn && typeof renderAdminLists === 'function') {
                    renderAdminLists();
                }

                setPublicCloudSyncMeta({
                    fileId: data.fileId || '',
                    fileName: data.fileName || '',
                    updatedAt: data.updatedAt || '',
                    updatedMs: cloudUpdatedMs,
                    productsCount: (appState.products || []).length,
                    syncedAt: Date.now(),
                    checkedAt: Date.now()
                });
                updatePublicSyncStatusPanel();

                if (!silent && typeof showToast === 'function') {
                    showToast(`ซิงก์ข้อมูลสาธารณะสำเร็จ! (${(appState.products || []).length} รายการ • อัปเดต ${data.updatedAt || ''})`, 'success', 5000);
                }
                return { status: 'ok', count: (appState.products || []).length };
            } catch (err) {
                console.warn('Public cloud auto-sync skipped:', err);
                if (!silent && typeof showToast === 'function') {
                    showToast('ทดสอบดึงข้อมูลสาธารณะไม่สำเร็จ: กรุณาตรวจสอบว่าอัปเดต Apps Script เป็น V.5.01 และ Deploy (New version) แล้ว', 'error', 5500);
                }
                return { status: 'error', error: err };
            } finally {
                isPublicCloudSyncing = false;
            }
        }

        async function testPublicCatalogSync() {
            saveDriveBackupConfig(true);
            await syncPublicCatalogFromCloud(true, false);
        }

        /* ==================== V.5.02 STEALTH ADMIN ACCESS TRIGGERS ==================== */
        (function initStealthAdminTriggers() {
            // 1. Keyboard shortcut: Ctrl + Shift + A (or Cmd + Shift + A on Mac)
            window.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key || '').toLowerCase() === 'a') {
                    e.preventDefault();
                    if (typeof openAdminGate === 'function') openAdminGate();
                }
            });

            // 2. Hash change trigger: typing #admin or #yuyen-admin in URL bar while already on page
            window.addEventListener('hashchange', () => {
                const h = (window.location.hash || '').trim().toLowerCase();
                if (h === '#admin' || h === '#yuyen-admin') {
                    try {
                        window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
                    } catch (err) {}
                    if (typeof openAdminGate === 'function') openAdminGate();
                }
            });

            // 3. Invisible 5-tap emergency trigger on Footer Version Badge (Web Portal V.5.02)
            window.addEventListener('DOMContentLoaded', () => {
                const badge = document.getElementById('footer-version-badge');
                if (!badge) return;
                let tapCount = 0;
                let tapTimer = null;
                badge.addEventListener('click', () => {
                    tapCount += 1;
                    clearTimeout(tapTimer);
                    if (tapCount >= 5) {
                        tapCount = 0;
                        if (typeof openAdminGate === 'function') openAdminGate();
                    } else {
                        tapTimer = setTimeout(() => { tapCount = 0; }, 2500);
                    }
                });
            });
        })();
