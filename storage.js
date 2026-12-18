// storage.js - ضغط الصور وإدارة البيانات المحلية التجريبية
import { APP_CONFIG } from './config.js';

const STORAGE_KEYS = {
    OFFERS: 'proxikiosk_offers_v1',
    REQUESTS: 'proxikiosk_requests_v1',
    PROVIDERS: 'proxikiosk_providers_v1'
};

export function compressImageFile(file, maxWidth = 800, quality = 0.72) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
            reject(new Error('يرجى اختيار صورة صحيحة'));
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let { width, height } = img;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => reject(new Error('تعذر قراءة الصورة'));
            img.src = event.target.result;
        };
        reader.onerror = () => reject(new Error('حدث خطأ أثناء تحميل الصورة'));
        reader.readAsDataURL(file);
    });
}

function readList(key, fallbackSeed = []) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) {
            localStorage.setItem(key, JSON.stringify(fallbackSeed));
            return [...fallbackSeed];
        }
        return JSON.parse(raw);
    } catch {
        return [...fallbackSeed];
    }
}

function writeList(key, items) {
    localStorage.setItem(key, JSON.stringify(items));
}

export function getActiveOffers() {
    const now = Date.now();
    const maxAgeMs = (APP_CONFIG.OFFER_EXPIRY_HOURS || 24) * 60 * 60 * 1000;
    const seed = [{
        id: 'seed-offer-1',
        categoryId: 'produce',
        categoryName: 'خضر وفواكه',
        title: 'خضر وفواكه موسمية طازجة',
        price: '3.5',
        currency: 'د.ت',
        phone: '20000001',
        image: '',
        lat: APP_CONFIG.DEFAULT_COORDS.lat + 0.012,
        lng: APP_CONFIG.DEFAULT_COORDS.lng + 0.008,
        createdAt: now - 3600 * 1000
    }];
    const items = readList(STORAGE_KEYS.OFFERS, seed);
    const active = items.filter((item) => (now - (item.createdAt || now)) <= maxAgeMs);
    if (active.length !== items.length) writeList(STORAGE_KEYS.OFFERS, active);
    return active;
}

export function saveOffer(offer) {
    const items = getActiveOffers();
    const newItem = { id: 'offer-' + Date.now(), createdAt: Date.now(), ...offer };
    items.unshift(newItem);
    writeList(STORAGE_KEYS.OFFERS, items);
    return newItem;
}

export function getServiceRequests() {
    const seed = [{
        id: 'seed-req-1',
        categoryId: 'electrician',
        categoryName: 'كهرباء',
        categoryIcon: '⚡',
        description: 'انقطاع متكرر في قاطع الكهرباء الرئيسي بالمنزل',
        phone: '20000002',
        lat: APP_CONFIG.DEFAULT_COORDS.lat - 0.015,
        lng: APP_CONFIG.DEFAULT_COORDS.lng + 0.01,
        status: 'open',
        createdAt: Date.now() - 1800 * 1000
    }];
    return readList(STORAGE_KEYS.REQUESTS, seed).filter((r) => r.status !== 'closed');
}

export function saveServiceRequest(request) {
    const items = getServiceRequests();
    const newItem = { id: 'req-' + Date.now(), status: 'open', createdAt: Date.now(), ...request };
    items.unshift(newItem);
    writeList(STORAGE_KEYS.REQUESTS, items);
    return newItem;
}

export function getCraftProviders() {
    const seed = [{
        id: 'seed-prov-1',
        categoryId: 'ac_repair',
        categoryName: 'تكييف وتبريد',
        categoryIcon: '❄️',
        description: 'صيانة وتعبئة غاز المكيفات المنزلية والسيارات - متاح اليوم',
        phone: '20000003',
        lat: APP_CONFIG.DEFAULT_COORDS.lat + 0.02,
        lng: APP_CONFIG.DEFAULT_COORDS.lng - 0.014,
        available: true,
        createdAt: Date.now() - 7200 * 1000
    }];
    return readList(STORAGE_KEYS.PROVIDERS, seed);
}

export function saveCraftProvider(provider) {
    const items = getCraftProviders();
    const newItem = { id: 'prov-' + Date.now(), available: true, createdAt: Date.now(), ...provider };
    items.unshift(newItem);
    writeList(STORAGE_KEYS.PROVIDERS, items);
    return newItem;
}
