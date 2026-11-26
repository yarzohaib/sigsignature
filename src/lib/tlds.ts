/**
 * Comprehensive list of valid Top-Level Domains (TLDs) registered with IANA.
 * Used to ensure email domain extensions are genuine and reject garbage suffixes
 * like .com123, .orgndjvdj, or .com3t2t3t23t32t32org.
 */
export const IANA_TLD_SET = new Set([
  // Generic & Infrastructure TLDs
  "com", "org", "net", "edu", "gov", "mil", "int", "arpa",
  // Modern gTLDs
  "academy", "accountant", "accountants", "active", "actor", "adult", "agency", "airforce",
  "analytics", "apartments", "app", "archi", "army", "associates", "attorney", "auction",
  "audio", "auto", "band", "bank", "bar", "bargains", "beauty", "beer", "best", "bid",
  "bike", "bingo", "bio", "biz", "black", "blackfriday", "blog", "blue", "boutique",
  "build", "builders", "business", "buzz", "cab", "cafe", "cam", "camera", "camp",
  "capital", "cards", "care", "career", "careers", "cars", "casa", "cash", "casino",
  "catering", "center", "ceo", "channel", "charity", "chat", "cheap", "church", "city",
  "claims", "cleaning", "click", "clinic", "clothing", "cloud", "club", "coach", "codes",
  "coffee", "college", "community", "company", "compare", "computer", "condos", "construction",
  "consulting", "contact", "contractors", "cooking", "cool", "corp", "country", "coupons",
  "courses", "credit", "creditcard", "cricket", "cruises", "dance", "data", "date",
  "dating", "day", "deals", "degree", "delivery", "democrat", "dental", "dentist",
  "design", "dev", "diamonds", "diet", "digital", "direct", "directory", "discount",
  "doctor", "dog", "domains", "download", "earth", "eco", "education", "email",
  "energy", "engineer", "engineering", "enterprises", "equipment", "estate", "events",
  "exchange", "expert", "exposed", "express", "fail", "faith", "family", "fans",
  "farm", "fashion", "feedback", "film", "finance", "financial", "fish", "fishing",
  "fit", "fitness", "flights", "florist", "flowers", "football", "forsale", "foundation",
  "fund", "furniture", "futbol", "fyi", "gallery", "game", "games", "garden", "gay",
  "gift", "gifts", "gives", "glass", "global", "gmbh", "gold", "golf", "graphics",
  "gratis", "green", "gripe", "group", "guide", "guitars", "guru", "hair", "haus",
  "health", "healthcare", "help", "here", "hiphop", "hiv", "hockey", "holdings",
  "holiday", "homes", "horse", "hospital", "host", "hosting", "house", "how", "icu",
  "immo", "immobilien", "inc", "industries", "info", "ink", "institute", "insurance",
  "insure", "international", "investments", "io", "irish", "jewelry", "jobs", "kaufen",
  "kim", "kitchen", "land", "law", "lawyer", "lease", "legal", "lgbt", "life",
  "lighting", "limited", "limo", "link", "live", "living", "loan", "loans", "lotto",
  "love", "ltd", "luxe", "luxury", "makeup", "management", "market", "marketing",
  "markets", "mba", "media", "meet", "memorial", "men", "menu", "mobi", "moda",
  "moe", "mom", "money", "monster", "mortgage", "movie", "museum", "music", "name",
  "navy", "network", "new", "news", "nexus", "ngo", "ninja", "now", "one",
  "ong", "onl", "online", "ooo", "open", "organic", "page", "partners", "parts",
  "party", "pet", "pharmacy", "photo", "photography", "photos", "physio", "pics",
  "pictures", "pink", "pizza", "place", "plumbing", "plus", "poker", "porn",
  "post", "press", "pro", "productions", "properties", "property", "protection",
  "pub", "qpon", "racing", "radio", "read", "realestate", "realtor", "realty",
  "recipes", "red", "rehab", "reisen", "rent", "rentals", "repair", "report",
  "republican", "rest", "restaurant", "review", "reviews", "rich", "rip", "rocks",
  "rodeo", "run", "sale", "salon", "sarl", "school", "schule", "science",
  "security", "seek", "services", "sex", "sexy", "shoes", "shop", "shopping",
  "show", "singles", "site", "ski", "skin", "soccer", "social", "software",
  "solar", "solutions", "soy", "space", "sport", "sports", "srl", "storage",
  "store", "stream", "studio", "study", "style", "sucks", "supplies", "supply",
  "support", "surf", "surgery", "systems", "tattoo", "tax", "taxi", "team",
  "tech", "technology", "tel", "tennis", "theater", "theatre", "tienda", "tips",
  "tires", "today", "tools", "top", "tours", "town", "toys", "trade", "trading",
  "training", "travel", "tube", "university", "uno", "vacations", "ventures",
  "vet", "viajes", "video", "villas", "vin", "vip", "vision", "vodka", "vote",
  "voting", "voto", "voyage", "watch", "webcam", "website", "wed", "wedding",
  "wiki", "win", "wine", "work", "works", "world", "wtf", "xxx", "xyz",
  "yoga", "zone",

  // Country Code TLDs (ccTLDs) - All 2-letter standard country codes
  "ac", "ad", "ae", "af", "ag", "ai", "al", "am", "ao", "aq", "ar", "as", "at",
  "au", "aw", "ax", "az", "ba", "bb", "bd", "be", "bf", "bg", "bh", "bi", "bj",
  "bm", "bn", "bo", "br", "bs", "bt", "bv", "bw", "by", "bz", "ca", "cc", "cd",
  "cf", "cg", "ch", "ci", "ck", "cl", "cm", "cn", "co", "cr", "cu", "cv", "cw",
  "cx", "cy", "cz", "de", "dj", "dk", "dm", "do", "dz", "ec", "ee", "eg", "er",
  "es", "et", "eu", "fi", "fj", "fk", "fm", "fo", "fr", "ga", "gb", "gd", "ge",
  "gf", "gg", "gh", "gi", "gl", "gm", "gn", "gp", "gq", "gr", "gs", "gt", "gu",
  "gw", "gy", "hk", "hm", "hn", "hr", "ht", "hu", "id", "ie", "il", "im", "in",
  "io", "iq", "ir", "is", "it", "je", "jm", "jo", "jp", "ke", "kg", "kh", "ki",
  "km", "kn", "kp", "kr", "kw", "ky", "kz", "la", "lb", "lc", "li", "lk", "lr",
  "ls", "lt", "lu", "lv", "ly", "ma", "mc", "md", "me", "mf", "mg", "mh", "mk",
  "ml", "mm", "mn", "mo", "mp", "mq", "mr", "ms", "mt", "mu", "mv", "mw", "mx",
  "my", "mz", "na", "nc", "ne", "nf", "ng", "ni", "nl", "no", "np", "nr", "nu",
  "nz", "om", "pa", "pe", "pf", "pg", "ph", "pk", "pl", "pm", "pn", "pr", "ps",
  "pt", "pw", "py", "qa", "re", "ro", "rs", "ru", "rw", "sa", "sb", "sc", "sd",
  "se", "sg", "sh", "si", "sj", "sk", "sl", "sm", "sn", "so", "sr", "ss", "st",
  "su", "sv", "sx", "sy", "sz", "tc", "td", "tf", "tg", "th", "tj", "tk", "tl",
  "tm", "tn", "to", "tr", "tt", "tv", "tw", "tz", "ua", "ug", "uk", "um", "us",
  "uy", "uz", "va", "vc", "ve", "vg", "vi", "vn", "vu", "wf", "ws", "ye", "yt",
  "za", "zm", "zw"
]);

/**
 * Checks if a string has a valid IANA registered TLD extension (case-insensitive).
 */
export function isValidTld(tld: string): boolean {
  if (!tld || typeof tld !== "string") return false;
  return IANA_TLD_SET.has(tld.toLowerCase().trim());
}
