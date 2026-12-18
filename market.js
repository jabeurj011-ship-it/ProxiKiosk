// market.js - وحدة عروض الباعة مع تبويبات الأصناف والفلترة الفورية
import { MARKET_CATEGORIES } from './config.js';
import { isWithinRadius } from './geo.js';
import { getActiveOffers, saveOffer, compressImageFile } from './storage.js';

let selectedCategoryId = 'all';

function escapeHtml(text = '') {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function buildWhatsappUrl(phone, message) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function populateMarketCategorySelect() {
    const select = document.getElementById('offer-category');
    if (!select) return;
    const postable = MARKET_CATEGORIES.filter((c) => c.id !== 'all');
    select.innerHTML = postable
        .map((cat) => `<option value="${escapeHtml(cat.id)}">${escapeHtml(cat.name)}</option>`)
        .join('');
}

export function renderMarketTabs(onSelect) {
    const tabsContainer = document.getElementById('market-category-tabs');
    if (!tabsContainer) return;

    tabsContainer.innerHTML = MARKET_CATEGORIES.map((cat) => {
        const isActive = cat.id === selectedCategoryId;
        return `
            <button type="button" role="tab" data-cat="${escapeHtml(cat.id)}"
                class="cat-tab ${isActive ? 'active' : ''}">
                <i class="${escapeHtml(cat.icon)}"></i>
                <span>${escapeHtml(cat.name)}</span>
            </button>
        `;
    }).join('');

    tabsContainer.querySelectorAll('.cat-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            selectedCategoryId = btn.getAttribute('data-cat') || 'all';
            renderMarketTabs(onSelect);
            if (typeof onSelect === 'function') onSelect(selectedCategoryId);
        });
    });
}

export function renderMarketOffers(userCoords, locationMeta) {
    const container = document.getElementById('market-list');
    if (!container) return;

    const nearbyOffers = getActiveOffers()
        .map((offer) => {
            const check = isWithinRadius(userCoords, { lat: offer.lat, lng: offer.lng });
            return { ...offer, distance: check.distance, inside: check.inside };
        })
        .filter((item) => item.inside)
        .filter((item) => {
            if (selectedCategoryId === 'all') return true;
            const cat = item.categoryId || 'other';
            return cat === selectedCategoryId;
        })
        .sort((a, b) => a.distance - b.distance);

    if (nearbyOffers.length === 0) {
        container.innerHTML = `
            <div class="sm:col-span-2 card bg-white border border-slate-200 p-8 text-center rounded-2xl shadow-sm">
                <i class="ri-shopping-basket-2-line text-4xl text-slate-300 mb-2"></i>
                <p class="font-extrabold text-slate-700">لا توجد عروض في هذا الصنف ضمن 15 كم حالياً</p>
                <p class="text-xs font-medium text-slate-500 mt-1">جرّب تبويباً آخر أو اعرض بضاعتك الآن</p>
            </div>`;
        return;
    }

    container.innerHTML = nearbyOffers.map((item) => {
        const cleanPhone = String(item.phone || '').replace(/[^\d+]/g, '');
        const waUrl = buildWhatsappUrl(item.phone, `مرحباً، بخصوص عرض: ${item.title} على تطبيق ProxiKiosk`);
        const catLabel = item.categoryName || (MARKET_CATEGORIES.find((c) => c.id === item.categoryId)?.name) || 'أخرى';
        const imgHtml = item.image
            ? `<img src="${item.image}" alt="${escapeHtml(item.title)}" class="w-full h-40 object-cover">`
            : `<div class="w-full h-40 bg-slate-100 flex items-center justify-center text-slate-400"><i class="ri-shopping-bag-3-fill text-5xl"></i></div>`;

        return `
            <article class="card bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition">
                <figure class="relative">
                    ${imgHtml}
                    <span class="badge badge-sm bg-slate-900/75 text-white border-none font-bold absolute top-2.5 right-2.5 backdrop-blur">
                        <i class="ri-map-pin-2-fill ml-1 text-teal-400"></i> ${item.distance} كم
                    </span>
                    <span class="badge badge-sm bg-white/90 text-slate-800 border-none font-bold absolute top-2.5 left-2.5 backdrop-blur">
                        ${escapeHtml(catLabel)}
                    </span>
                </figure>
                <div class="card-body p-3.5 gap-2">
                    <h3 class="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">${escapeHtml(item.title)}</h3>
                    <div class="flex items-center justify-between">
                        <span class="inline-flex items-center px-2.5 py-1 rounded-lg bg-brand-50 text-brand-800 font-black text-base">
                            ${escapeHtml(String(item.price))} ${escapeHtml(item.currency || locationMeta.currency || '')}
                        </span>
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

export function initMarketHandlers({ getCoords, getMeta, onPublished, onCategoryChange }) {
    populateMarketCategorySelect();
    renderMarketTabs(() => {
        if (typeof onCategoryChange === 'function') onCategoryChange();
    });

    const fileInput = document.getElementById('offer-image');
    const previewImg = document.getElementById('offer-preview-img');
    const previewText = document.getElementById('offer-preview-text');
    const form = document.getElementById('form-add-offer');
    let compressedPhoto = '';

    fileInput?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            if (previewText) previewText.innerHTML = '<span class="loading loading-spinner loading-md text-brand-700"></span><span class="text-sm font-bold">جاري ضغط الصورة...</span>';
            compressedPhoto = await compressImageFile(file);
            if (previewImg) {
                previewImg.src = compressedPhoto;
                previewImg.classList.remove('hidden');
            }
            previewText?.classList.add('hidden');
        } catch (err) {
            alert(err.message || 'تعذر معالجة الصورة');
            compressedPhoto = '';
        }
    });

    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const categoryId = document.getElementById('offer-category')?.value || 'other';
        const catObj = MARKET_CATEGORIES.find((c) => c.id === categoryId) || { name: 'أخرى' };
        const title = document.getElementById('offer-title')?.value.trim() || '';
        const price = document.getElementById('offer-price')?.value.trim() || '';
        const phone = document.getElementById('offer-phone')?.value.trim() || '';
        if (!title || !price || !phone) {
            alert('يرجى إدخال اسم السلعة والسعر ورقم الهاتف');
            return;
        }
        const coords = getCoords();
        const meta = getMeta();
        saveOffer({
            categoryId,
            categoryName: catObj.name,
            title,
            price,
            currency: meta.currency || '',
            phone,
            image: compressedPhoto,
            lat: coords.lat,
            lng: coords.lng
        });
        form.reset();
        populateMarketCategorySelect();
        compressedPhoto = '';
        if (previewImg) { previewImg.src = ''; previewImg.classList.add('hidden'); }
        if (previewText) {
            previewText.innerHTML = '<i class="ri-camera-lens-fill text-4xl"></i><span class="font-extrabold text-sm">اضغط لالتقاط صورة البضاعة</span>';
            previewText.classList.remove('hidden');
        }
        selectedCategoryId = categoryId;
        renderMarketTabs(() => {
            if (typeof onCategoryChange === 'function') onCategoryChange();
        });
        if (typeof onPublished === 'function') onPublished();
    });
}
