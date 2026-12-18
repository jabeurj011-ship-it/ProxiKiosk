// app.js - المنسق الرئيسي لتطبيق ProxiKiosk v4
import { APP_CONFIG } from './config.js';
import { getCurrentLocation, detectLocationDetails } from './geo.js';
import { renderMarketOffers, initMarketHandlers } from './market.js';
import { renderCraftsSection, initCraftsHandlers } from './crafts.js';
import { renderProximityMap, centerMapOnUser } from './map.js';

let currentCoords = { ...APP_CONFIG.DEFAULT_COORDS };
let currentMeta = { locality: 'نطاق 15 كم', countryCode: '', currency: '' };

function switchView(targetId) {
    document.querySelectorAll('.view-section').forEach((sec) => sec.classList.remove('active'));
    document.getElementById(targetId)?.classList.add('active');

    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-target') === targetId);
    });

    if (targetId === 'view-map') {
        renderProximityMap(currentCoords, currentMeta);
    }
}

function refreshAllViews() {
    renderMarketOffers(currentCoords, currentMeta);
    renderCraftsSection(currentCoords);
    if (document.getElementById('view-map')?.classList.contains('active')) {
        renderProximityMap(currentCoords, currentMeta);
    }
}

async function syncGPSLocation() {
    const statusEl = document.getElementById('location-status');
    if (statusEl) statusEl.textContent = 'جاري تحديد موقعك بدقة...';

    try {
        const coords = await getCurrentLocation();
        currentCoords = { lat: coords.lat, lng: coords.lng };
        const details = await detectLocationDetails(coords.lat, coords.lng);
        currentMeta = details;
        if (statusEl) statusEl.textContent = `${details.locality} • نطاق ${APP_CONFIG.SEARCH_RADIUS_KM} كم`;
    } catch (err) {
        if (statusEl) statusEl.textContent = `${err.message} • نطاق ${APP_CONFIG.SEARCH_RADIUS_KM} كم`;
    }
    refreshAllViews();
}

document.addEventListener('DOMContentLoaded', () => {
    const titleEl = document.getElementById('app-title');
    if (titleEl && APP_CONFIG.APP_NAME) titleEl.textContent = APP_CONFIG.APP_NAME;

    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            if (target) switchView(target);
        });
    });

    document.getElementById('btn-open-add-offer')?.addEventListener('click', () => switchView('view-add-offer'));
    document.getElementById('btn-open-add-request')?.addEventListener('click', () => switchView('view-add-request'));
    document.getElementById('btn-center-map')?.addEventListener('click', () => centerMapOnUser(currentCoords));

    document.querySelectorAll('.close-view-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            if (target) switchView(target);
        });
    });

    document.getElementById('btn-refresh-gps')?.addEventListener('click', () => syncGPSLocation());

    initMarketHandlers({
        getCoords: () => currentCoords,
        getMeta: () => currentMeta,
        onCategoryChange: () => renderMarketOffers(currentCoords, currentMeta),
        onPublished: () => {
            refreshAllViews();
            switchView('view-market');
        }
    });

    initCraftsHandlers({
        getCoords: () => currentCoords,
        onSubmitted: (entryType) => {
            refreshAllViews();
            switchView('view-crafts');
            const tabSel = entryType === 'provider' ? 'providers' : 'requests';
            document.querySelector(`.sub-tab[data-sub="${tabSel}"]`)?.click();
        }
    });

    syncGPSLocation();
});
