// config.js - الإعدادات المركزية لتطبيق ProxiKiosk
export const APP_CONFIG = {
    APP_NAME: "ProxiKiosk",
    APP_TAGLINE: "سوقك وحرفيوك في محيط 15 كم",
    SEARCH_RADIUS_KM: 15,
    OFFER_EXPIRY_HOURS: 24,
    DEFAULT_COORDS: { lat: 33.8815, lng: 10.0982 },
    SUPABASE_URL: "",
    SUPABASE_ANON_KEY: "",
    USE_LOCAL_MOCK: true
};

// أصناف البضائع في السوق (تبويبات الفلترة والنشر)
export const MARKET_CATEGORIES = [
    { id: "all", name: "الكل", icon: "ri-apps-2-fill" },
    { id: "produce", name: "خضر وفواكه", icon: "ri-plant-fill" },
    { id: "fish_meat", name: "أسماك ولحوم", icon: "ri-restaurant-2-fill" },
    { id: "bakery", name: "مخبوزات وحلويات", icon: "ri-bread-fill" },
    { id: "dairy_cheese", name: "ألبان وأجبان", icon: "ri-cup-fill" },
    { id: "crafts_goods", name: "منتجات يدوية", icon: "ri-palette-fill" },
    { id: "other", name: "أخرى", icon: "ri-shopping-bag-3-fill" }
];

export const CRAFT_CATEGORIES = [
    { id: "electrician", name: "كهرباء", icon: "⚡" },
    { id: "plumber", name: "سباكة وترصيص", icon: "🚰" },
    { id: "ac_repair", name: "تكييف وتبريد", icon: "❄️" },
    { id: "builder", name: "بناء وترميم", icon: "🧱" },
    { id: "carpenter", name: "نجارة وألمنيوم", icon: "🪚" },
    { id: "mechanic", name: "ميكانيك سيارات", icon: "🔧" },
    { id: "appliance", name: "إصلاح أجهزة منزلية", icon: "🔌" },
    { id: "other", name: "خدمات أخرى", icon: "🛠️" }
];
