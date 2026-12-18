// geo.js - إدارة الموقع الجغرافي وحساب نطاق الـ 15 كم
import { APP_CONFIG } from './config.js';

export function getCurrentLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("المتصفح لا يدعم تحديد الموقع GPS"));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => resolve({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: position.coords.accuracy
            }),
            (error) => {
                let msg = "تعذر تحديد الموقع";
                if (error.code === 1) msg = "يرجى تفعيل إذن الموقع (GPS)";
                else if (error.code === 2) msg = "إشارة الـ GPS ضعيفة حالياً";
                else if (error.code === 3) msg = "انتهت مهلة تحديد الموقع";
                reject(new Error(msg));
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
    });
}

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(1));
}

export function isWithinRadius(userCoords, targetCoords, radiusKm = APP_CONFIG.SEARCH_RADIUS_KM) {
    const distance = calculateDistanceKm(userCoords.lat, userCoords.lng, targetCoords.lat, targetCoords.lng);
    return { inside: distance <= radiusKm, distance };
}

export async function detectLocationDetails(lat, lng) {
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`);
        const data = await res.json();
        const countryCode = (data.address?.country_code || "").toUpperCase();
        const locality = data.address?.city || data.address?.town || data.address?.village || data.address?.suburb || "موقعك الحالي";
        const currencyMap = {
            "TN": "د.ت", "DZ": "د.ج", "MA": "د.م", "EG": "ج.م",
            "SA": "ر.س", "AE": "د.إ", "FR": "€", "BE": "€",
            "CH": "CHF", "US": "$", "GB": "£", "CA": "CA$"
        };
        return { locality, countryCode, currency: currencyMap[countryCode] || "$" };
    } catch {
        return { locality: "نطاق 15 كم", countryCode: "", currency: "د.ت" };
    }
}
