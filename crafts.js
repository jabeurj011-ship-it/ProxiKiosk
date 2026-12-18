// crafts.js - وحدة طلبات الصيانة والحرفيين بتصميم DaisyUI الاحترافي
import { CRAFT_CATEGORIES } from './config.js';
import { isWithinRadius } from './geo.js';
import { getServiceRequests, saveServiceRequest, getCraftProviders, saveCraftProvider } from './storage.js';

function escapeHtml(text = '') {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function buildWhatsappUrl(phone, message) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function populateCraftCategories() {
    const select = document.getElementById('craft-category');
    if (!select) return;
    select.innerHTML = CRAFT_CATEGORIES.map(
        (cat) => `<option value="${escapeHtml(cat.id)}">${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}</option>`
    ).join('');
}

export function renderCraftsSection(userCoords) {
    const requestsContainer = document.getElementById('crafts-requests-list');
    const providersContainer = document.getElementById('crafts-providers-list');

    if (requestsContainer) {
        const nearbyRequests = getServiceRequests()
            .map((req) => ({ ...req, ...isWithinRadius(userCoords, { lat: req.lat, lng: req.lng }) }))
            .filter((item) => item.inside)
            .sort((a, b) => a.distance - b.distance);

        requestsContainer.innerHTML = nearbyRequests.length === 0
            ? `<div class="card bg-white border border-slate-200 p-8 text-center rounded-2xl shadow-sm"><p class="font-extrabold text-slate-700">لا توجد طلبات صيانة مفتوحة ضمن 15 كم</p></div>`
            : nearbyRequests.map((req) => {
                const cleanPhone = String(req.phone || '').replace(/[^\d+]/g, '');
                const waUrl = buildWhatsappUrl(req.phone, `مرحباً، بخصوص طلب الصيانة (${req.categoryName}) على ProxiKiosk`);
                return `
                    <article class="card bg-white border border-slate-200 rounded-2xl shadow-sm">
                        <div class="card-body p-4 gap-2">
                            <div class="flex items-start justify-between gap-2">
                                <h3 class="font-black text-slate-900 text-base">${escapeHtml(req.categoryIcon || '🛠️')} ${escapeHtml(req.categoryName || 'صيانة')}</h3>
                                <span class="badge badge-sm bg-amber-100 text-amber-800 border-amber-200 font-bold">طلب عاجل</span>
                            </div>
                            <p class="text-sm text-slate-700 font-medium">${escapeHtml(req.description)}</p>
                            <div class="flex items-center justify-between text-xs font-bold text-slate-500 pt-1">
                                <span><i class="ri-map-pin-2-fill text-amber-600 ml-1"></i>يبعد ${req.distance} كم</span>
                            </div>
                            <div class="grid grid-cols-2 gap-2 mt-1">
                                <a class="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl font-bold" href="tel:${escapeHtml(cleanPhone)}">
                                    <i class="ri-phone-fill"></i> اتصال
                                </a>
                                <a class="btn btn-sm bg-[#16a34a] hover:bg-[#15803d] text-white border-none rounded-xl font-bold" href="${waUrl}" target="_blank" rel="noopener">
                                    <i class="ri-whatsapp-fill text-base"></i> واتساب
                                </a>
                            </div>
                        </div>
                    </article>`;
            }).join('');
    }

    if (providersContainer) {
        const nearbyProviders = getCraftProviders()
            .map((prov) => ({ ...prov, ...isWithinRadius(userCoords, { lat: prov.lat, lng: prov.lng }) }))
            .filter((item) => item.inside)
            .sort((a, b) => a.distance - b.distance);

        providersContainer.innerHTML = nearbyProviders.length === 0
            ? `<div class="card bg-white border border-slate-200 p-8 text-center rounded-2xl shadow-sm"><p class="font-extrabold text-slate-700">لا يوجد حرفيون متاحون ضمن 15 كم حالياً</p></div>`
            : nearbyProviders.map((prov) => {
                const cleanPhone = String(prov.phone || '').replace(/[^\d+]/g, '');
                const waUrl = buildWhatsappUrl(prov.phone, `مرحباً، أحتاج خدمة (${prov.categoryName}) عبر ProxiKiosk`);
                return `
                    <article class="card bg-white border border-slate-200 rounded-2xl shadow-sm">
                        <div class="card-body p-4 gap-2">
                            <div class="flex items-start justify-between gap-2">
                                <h3 class="font-black text-slate-900 text-base">${escapeHtml(prov.categoryIcon || '🛠️')} ${escapeHtml(prov.categoryName || 'حرفي')}</h3>
                                <span class="badge badge-sm bg-emerald-100 text-emerald-800 border-emerald-200 font-bold">متاح الآن</span>
                            </div>
                            <p class="text-sm text-slate-700 font-medium">${escapeHtml(prov.description)}</p>
                            <div class="flex items-center justify-between text-xs font-bold text-slate-500 pt-1">
                                <span><i class="ri-map-pin-2-fill text-emerald-600 ml-1"></i>يبعد ${prov.distance} كم</span>
                            </div>
                            <div class="grid grid-cols-2 gap-2 mt-1">
                                <a class="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-none rounded-xl font-bold" href="tel:${escapeHtml(cleanPhone)}">
                                    <i class="ri-phone-fill"></i> اتصال
                                </a>
                                <a class="btn btn-sm bg-[#16a34a] hover:bg-[#15803d] text-white border-none rounded-xl font-bold" href="${waUrl}" target="_blank" rel="noopener">
                                    <i class="ri-whatsapp-fill text-base"></i> واتساب
                                </a>
                            </div>
                        </div>
                    </article>`;
            }).join('');
    }
}

export function initCraftsHandlers({ getCoords, onSubmitted }) {
    populateCraftCategories();
    const subTabs = document.querySelectorAll('.sub-tab');
    const requestsList = document.getElementById('crafts-requests-list');
    const providersList = document.getElementById('crafts-providers-list');

    subTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            subTabs.forEach((t) => t.classList.remove('tab-active'));
            tab.classList.add('tab-active');
            const isProv = tab.getAttribute('data-sub') === 'providers';
            requestsList?.classList.toggle('hidden', isProv);
            providersList?.classList.toggle('hidden', !isProv);
        });
    });

    document.getElementById('form-add-request')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const entryType = document.getElementById('craft-entry-type')?.value || 'request';
        const categoryId = document.getElementById('craft-category')?.value || 'other';
        const description = document.getElementById('craft-desc')?.value.trim() || '';
        const phone = document.getElementById('craft-phone')?.value.trim() || '';
        if (!description || !phone) {
            alert('يرجى كتابة وصف مختصر ورقم الهاتف');
            return;
        }
        const catObj = CRAFT_CATEGORIES.find((c) => c.id === categoryId) || { name: 'خدمات أخرى', icon: '🛠️' };
        const coords = getCoords();
        const payload = { categoryId, categoryName: catObj.name, categoryIcon: catObj.icon, description, phone, lat: coords.lat, lng: coords.lng };
        if (entryType === 'provider') saveCraftProvider(payload);
        else saveServiceRequest(payload);
        e.target.reset();
        populateCraftCategories();
        if (typeof onSubmitted === 'function') onSubmitted(entryType);
    });
}
