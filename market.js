// market.js - وحدة عروض الباعة بتصميم بطاقات DaisyUI الاحترافي
import { isWithinRadius } from './geo.js';
import { getActiveOffers, saveOffer, compressImageFile } from './storage.js';

function escapeHtml(text = '') {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function buildWhatsappUrl(phone, message) {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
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
        .sort((a, b) => a.distance - b.distance);

    if (nearbyOffers.length === 0) {
        container.innerHTML = `
            <div class="sm:col-span-2 card bg-white border border-slate-200 p-8 text-center rounded-2xl shadow-sm">
                <i class="ri-shopping-basket-2-line text-4xl text-slate-300 mb-2"></i>
                <p class="font-extrabold text-slate-700">لا توجد عروض منشورة ضمن 15 كم حالياً</p>
                <p class="text-xs font-medium text-slate-500 mt-1">كن أول بائع يعرض بضاعته في موقعك الآن</p>
            </div>`;
        return;
    }

    container.innerHTML = nearbyOffers.map((item) => {
        const cleanPhone = String(item.phone || '').replace(/[^\d+]/g, '');
        const waUrl = buildWhatsappUrl(item.phone, `مرحباً، بخصوص عرض: ${item.title} على تطبيق ProxiKiosk`);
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

export function initMarketHandlers({ getCoords, getMeta, onPublished }) {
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
        const title = document.getElementById('offer-title')?.value.trim() || '';
        const price = document.getElementById('offer-price')?.value.trim() || '';
        const phone = document.getElementById('offer-phone')?.value.trim() || '';
        if (!title || !price || !phone) {
            alert('يرجى إدخال اسم السلعة والسعر ورقم الهاتف');
            return;
        }
        const coords = getCoords();
        const meta = getMeta();
        saveOffer({ title, price, currency: meta.currency || '', phone, image: compressedPhoto, lat: coords.lat, lng: coords.lng });
        form.reset();
        compressedPhoto = '';
        if (previewImg) { previewImg.src = ''; previewImg.classList.add('hidden'); }
        if (previewText) {
            previewText.innerHTML = '<i class="ri-camera-lens-fill text-4xl"></i><span class="font-extrabold text-sm">اضغط لالتقاط صورة البضاعة</span>';
            previewText.classList.remove('hidden');
        }
        if (typeof onPublished === 'function') onPublished();
    });
}
