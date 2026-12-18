// map.js - وحدة الخريطة التفاعلية المعزولة (Leaflet.js + OpenStreetMap)
import { APP_CONFIG } from './config.js';
import { isWithinRadius } from './geo.js';
import { getActiveOffers, getServiceRequests, getCraftProviders } from './storage.js';

let mapInstance = null;
let markersLayer = null;

function createDotIcon(color) {
    return L.divIcon({
        className: 'custom-map-pin',
        html: `<span style="display:block;width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></span>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
    });
}

export function renderProximityMap(userCoords, locationMeta = {}) {
    const mapEl = document.getElementById('proxikiosk-map');
    if (!mapEl || typeof L === 'undefined') return;

    if (!mapInstance) {
        mapInstance = L.map('proxikiosk-map').setView([userCoords.lat, userCoords.lng], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap'
        }).addTo(mapInstance);
        markersLayer = L.layerGroup().addTo(mapInstance);
    }

    markersLayer.clearLayers();

    L.circle([userCoords.lat, userCoords.lng], {
        radius: APP_CONFIG.SEARCH_RADIUS_KM * 1000,
        color: '#0f766e',
        weight: 2,
        fillColor: '#0f766e',
        fillOpacity: 0.08
    }).addTo(markersLayer);

    L.marker([userCoords.lat, userCoords.lng], { icon: createDotIcon('#2563eb') })
        .bindPopup('<strong>📍 موقعك الحالي</strong>')
        .addTo(markersLayer);

    getActiveOffers().forEach((offer) => {
        const check = isWithinRadius(userCoords, { lat: offer.lat, lng: offer.lng });
        if (!check.inside) return;
        const popup = `
            <div style="text-align:right;font-family:Tajawal,system-ui;">
                <strong>🛒 ${offer.title}</strong><br>
                <span>السعر: ${offer.price} ${offer.currency || locationMeta.currency || ''}</span><br>
                <span>يبعد: ${check.distance} كم</span><br>
                <a href="tel:${offer.phone}">📞 اتصال</a>
            </div>`;
        L.marker([offer.lat, offer.lng], { icon: createDotIcon('#0f766e') })
            .bindPopup(popup)
            .addTo(markersLayer);
    });

    getServiceRequests().forEach((req) => {
        const check = isWithinRadius(userCoords, { lat: req.lat, lng: req.lng });
        if (!check.inside) return;
        const popup = `
            <div style="text-align:right;font-family:Tajawal,system-ui;">
                <strong>${req.categoryIcon || '🛠️'} طلب: ${req.categoryName}</strong><br>
                <span>${req.description}</span><br>
                <span>يبعد: ${check.distance} كم</span><br>
                <a href="tel:${req.phone}">📞 اتصال</a>
            </div>`;
        L.marker([req.lat, req.lng], { icon: createDotIcon('#d97706') })
            .bindPopup(popup)
            .addTo(markersLayer);
    });

    getCraftProviders().forEach((prov) => {
        const check = isWithinRadius(userCoords, { lat: prov.lat, lng: prov.lng });
        if (!check.inside) return;
        const popup = `
            <div style="text-align:right;font-family:Tajawal,system-ui;">
                <strong>${prov.categoryIcon || '🛠️'} حرفي: ${prov.categoryName}</strong><br>
                <span>${prov.description}</span><br>
                <span>يبعد: ${check.distance} كم</span><br>
                <a href="tel:${prov.phone}">📞 اتصال</a>
            </div>`;
        L.marker([prov.lat, prov.lng], { icon: createDotIcon('#16a34a') })
            .bindPopup(popup)
            .addTo(markersLayer);
    });

    setTimeout(() => mapInstance.invalidateSize(), 120);
}

export function centerMapOnUser(userCoords) {
    if (mapInstance) {
        mapInstance.setView([userCoords.lat, userCoords.lng], 12);
    }
}
