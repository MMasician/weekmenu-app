/*
 * Open Food Facts-koppeling per product (issue #48, ADR-024).
 * Alleen HTTPS naar world.openfoodfacts.org (API) en images.openfoodfacts.org (foto's);
 * responses alleen via JSON.parse; afbeeldingen alleen via <img src> met URL-allowlist.
 * Browser: geladen via index.html (zet globalThis.OpenFoodFacts).
 * Node (tests): via require() — fetch wordt dan geïnjecteerd (fetchImpl).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.OpenFoodFacts = api;
})(typeof globalThis !== 'undefined' ? globalThis : self, function () {
  'use strict';

  const API_HOST = 'https://world.openfoodfacts.org';
  const IMG_PREFIX = 'https://images.openfoodfacts.org/images/products/';
  const USER_AGENT = 'WeekmenuApp/1.0 (offline-first PWA; productgegevens via Open Food Facts, CC BY-SA 3.0)';
  // ADR-034: 20 per pagina (was 8) + "Meer laden"-knop voor volgende pagina's
  const SEARCH_PAGE_SIZE = 20;
  // ADR-034: categorie-filter voor naam-zoekopdrachten (bv. "courgette" -> alleen groente,
  // ipv maaltijden/soepen/sauzen met courgette). ids = OFF categories_tags (en:...).
  const OFF_CATEGORIES = [
    { id: '', label: 'alle categorieën' },
    { id: 'en:vegetables', label: 'groente' },
    { id: 'en:fruits', label: 'fruit' },
    { id: 'en:meats', label: 'vlees' },
    { id: 'en:fish-and-seafood', label: 'vis & zeevruchten' },
    { id: 'en:dairy', label: 'zuivel & eieren' },
    { id: 'en:breads', label: 'brood & graanproducten' },
    { id: 'en:spreads', label: 'broodbeleg' },
    { id: 'en:beverages', label: 'dranken' },
    { id: 'en:snacks', label: 'snacks' },
  ];

  function cleanEan(s) {
    return String(s == null ? '' : s).replace(/[\s-]/g, '');
  }
  function isEan(s) {
    return /^\d{8}$|^\d{12,13}$/.test(cleanEan(s));
  }
  // EAN-8 beginnend met 20-29 = "restricted circulation" (o.a. Lidl): niet uniek per product.
  function isRestrictedEan8(s) {
    const c = cleanEan(s);
    return /^2[0-9]\d{6}$/.test(c);
  }

  function productUrl(code) {
    return API_HOST + '/api/v2/product/' + encodeURIComponent(cleanEan(code)) + '.json?fields=code,product_name,brands,image_front_url,image_small_url,serving_size,nutriments,images';
  }
  // #97: productie = v1 CGI-endpoint. Na #96 (v35) faalde /api/v2/search in productie regelmatig
  // met timeouts/429; alleen de v1-cgi-probe gaf correcte resultaten (zie #97-log: HTTP 200,
  // count=64, 8 appelstroop-resultaten). ts = cachebuster (#93).
  // searchUrlV2/searchUrlLegacy blijven als vergelijkings-probes beschikbaar.
  // ADR-034: opts = { page, category }; page>1 -> &page=N; category uit OFF_CATEGORIES ->
  // v1-CGI tag-params (tagtype_0=categories_tags&tag_contains_0=contains&tag_0=...)
  function searchUrl(terms, opts) {
    const fields = 'code,product_name,brands,image_front_url,image_small_url,serving_size,nutriments';
    opts = opts || {};
    let u = API_HOST + '/cgi/search.pl?action=process&search_terms=' + encodeURIComponent(String(terms || '').trim()) +
      '&search_simple=1&json=1&page_size=' + SEARCH_PAGE_SIZE + '&fields=' + fields;
    const page = Math.max(1, parseInt(opts.page, 10) || 1);
    if (page > 1) u += '&page=' + page;
    const cat = typeof opts.category === 'string' ? opts.category.trim() : '';
    if (cat && OFF_CATEGORIES.some((c) => c.id === cat)) {
      u += '&tagtype_0=categories_tags&tag_contains_0=contains&tag_0=' + encodeURIComponent(cat);
    }
    return u + '&ts=' + Date.now();
  }
  // #97: v2 API met minimale params (de productie van #96) als vergelijkings-probe
  function searchUrlV2(terms) {
    const fields = 'code,product_name,brands,image_front_url,image_small_url,serving_size,nutriments';
    return API_HOST + '/api/v2/search?search_terms=' + encodeURIComponent(String(terms || '').trim()) +
      '&page_size=' + SEARCH_PAGE_SIZE + '&fields=' + fields + '&ts=' + Date.now();
  }
  // #95: oude paramset (v2 met v1-isms) als probe
  function searchUrlLegacy(terms) {
    const fields = 'code,product_name,brands,image_front_url,image_small_url,serving_size,nutriments';
    return API_HOST + '/api/v2/search?action=process&search_terms=' + encodeURIComponent(String(terms || '').trim()) +
      '&search_simple=1&json=1&page_size=' + SEARCH_PAGE_SIZE + '&fields=' + fields + '&ts=' + Date.now();
  }

  // Alleen https://world.openfoodfacts.org/... (API); geen http, geen andere host.
  function assertApiUrl(u) {
    let parsed;
    try { parsed = new URL(u); } catch (e) { return null; }
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'world.openfoodfacts.org') return null;
    return parsed.href;
  }
  // Alleen OFF-productafbeeldingen via <img src>; nooit object/embed/fetch-verwerking.
  function imgUrlAllowed(u) {
    return typeof u === 'string' && u.startsWith(IMG_PREFIX) && /\.(jpg|jpeg|png)$/i.test(u) && /^https:\/\/images\.openfoodfacts\.org\/images\/products\/[\w./-]+$/i.test(u);
  }
  // 400px-variant van een OFF-afbeelding-URL (bv. front_nl.22.full.jpg -> front_nl.22.400.jpg)
  function toSizedImageUrl(u, size) {
    if (!imgUrlAllowed(u)) return null;
    const s = String(size || 400);
    if (/\.full\.(jpg|jpeg|png)$/i.test(u)) return u.replace(/\.full\.(jpg|jpeg|png)$/i, '.' + s + '.$1');
    if (/\.\d+\.(jpg|jpeg|png)$/i.test(u)) return u.replace(/\.\d+\.(jpg|jpeg|png)$/i, '.' + s + '.$1');
    return u.replace(/\.(jpg|jpeg|png)$/i, '.' + s + '.$1');
  }

  // Numerieke voedingswaarde valideren: finite, >= 0, begrensd; afronden op 2 decimalen.
  function num(v) {
    const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 1e6) return null;
    return Math.round(n * 100) / 100;
  }

  const NUTRI_FIELDS = [
    ['energyKcal', 'energy-kcal_100g', 'energy-kcal_serving'],
    ['fat', 'fat_100g', 'fat_serving'],
    ['carbs', 'carbohydrates_100g', 'carbohydrates_serving'],
    ['protein', 'proteins_100g', 'proteins_serving'],
    ['salt', 'salt_100g', 'salt_serving'],
  ];

  // nutriments -> { per100: {...}, servingSize, perServing: {...}|null } (null-waarden weggelaten)
  function parseNutriments(nutriments, servingSizeRaw) {
    if (!nutriments || typeof nutriments !== 'object') return null;
    const per100 = {};
    const perServing = {};
    let any = false;
    NUTRI_FIELDS.forEach(([key, k100, kServing]) => {
      const v100 = num(nutriments[k100]);
      if (v100 != null) { per100[key] = v100; any = true; }
      const vS = num(nutriments[kServing]);
      if (vS != null) { perServing[key] = vS; any = true; }
    });
    if (!any) return null;
    const servingSize = typeof servingSizeRaw === 'string' && servingSizeRaw.trim() ? servingSizeRaw.trim().slice(0, 40) : null;
    return {
      per100,
      servingSize,
      perServing: Object.keys(perServing).length ? perServing : null,
    };
  }

  function parseProduct(p) {
    if (!p || typeof p !== 'object') return null;
    const ean = cleanEan(p.code);
    if (!isEan(ean)) return null;
    const fullName = typeof p.product_name === 'string' && p.product_name.trim() ? p.product_name.trim().slice(0, 160) : null;
    if (!fullName) return null;
    const brand = typeof p.brands === 'string' && p.brands.trim() ? p.brands.trim().split(',')[0].trim().slice(0, 80) : null;
    const imageUrl = imgUrlAllowed(p.image_front_url) ? p.image_front_url : (imgUrlAllowed(p.image_small_url) ? p.image_small_url : null);
    const nutrition = parseNutriments(p.nutriments, p.serving_size);
    return { ean, fullName, brand, imageUrl, nutrition };
  }

  function parseProductResponse(json) {
    if (!json || typeof json !== 'object') return null;
    if (Number(json.status) !== 1) return null; // 0 = onbekend product
    return parseProduct(json.product);
  }

  function parseSearchResponse(json) {
    if (!json || typeof json !== 'object' || !Array.isArray(json.products)) return [];
    return json.products.map(parseProduct).filter(Boolean).slice(0, SEARCH_PAGE_SIZE);
  }
  // ADR-034: paginatie-meta uit een search-response ({ results, count, page })
  function parseSearchMeta(json) {
    const results = parseSearchResponse(json);
    const count = json && Number.isFinite(Number(json.count)) ? Number(json.count) : results.length;
    const page = json && Number.isFinite(Number(json.page)) ? Number(json.page) : 1;
    return { results, count, page };
  }
  // ADR-034: exacte/prefix-treffers eerst (stabiel), zodat bv. "courgette" de groente zelf
  // bovenaan zet ipv alleen maaltijden waarin courgette verwerkt is
  function rankResults(results, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q || !Array.isArray(results)) return results;
    const score = (r) => {
      const n = String((r && r.fullName) || '').toLowerCase();
      if (n === q) return 0;
      if (n.indexOf(q) === 0) return 1;
      const b = String((r && r.brand) || '').toLowerCase();
      if (b === q || b.indexOf(q) === 0) return 2;
      return 3;
    };
    return results
      .map((r, i) => [r, i])
      .sort((a, b) => score(a[0]) - score(b[0]) || a[1] - b[1])
      .map((x) => x[0]);
  }

  // JSON alleen via JSON.parse (nooit eval/new Function).
  // #87: géén User-Agent-header meesturen — browsers verbieden/strippen die via fetch
  // (en sommige engines triggeren er een CORS-preflight op, wat 'Failed to fetch' geeft);
  // Accept is CORS-safelisted, dus de request blijft een 'simple request' zonder preflight.
  async function fetchJson(url, fetchImpl) {
    const safe = assertApiUrl(url);
    if (!safe) throw new Error('URL niet toegestaan: ' + String(url).slice(0, 80));
    const f = fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    if (!f) throw new Error('offline: geen fetch beschikbaar');
    // cache: 'no-store' — zoekopdrachten hebben query-parameters; de HTTP-cache mag
    // nooit een oudere search-response voor een andere query teruggeven (#48-fix)
    const res = await f(safe, { headers: { 'Accept': 'application/json' }, cache: 'no-store', mode: 'cors' });
    if (!res) throw new Error('geen response');
    if (res.status === 429) throw new Error('rate-limit');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    return JSON.parse(text);
  }

  async function lookupEan(code, fetchImpl) {
    if (!isEan(code)) return null;
    return parseProductResponse(await fetchJson(productUrl(code), fetchImpl));
  }
  async function searchProducts(terms, fetchImpl) {
    const q = String(terms || '').trim();
    if (q.length < 2) return [];
    return parseSearchResponse(await fetchJson(searchUrl(q), fetchImpl));
  }
  // ADR-034: gepagineerde variant -> { results, count, page } (voor "Meer laden")
  async function searchProductsPaged(terms, page, category, fetchImpl) {
    const q = String(terms || '').trim();
    if (q.length < 2) return { results: [], count: 0, page: 1 };
    return parseSearchMeta(await fetchJson(searchUrl(q, { page: page, category: category }), fetchImpl));
  }
  async function searchProductsV2(terms, fetchImpl) {
    const q = String(terms || '').trim();
    if (q.length < 2) return [];
    return parseSearchResponse(await fetchJson(searchUrlV2(q), fetchImpl));
  }
  async function searchProductsLegacy(terms, fetchImpl) {
    const q = String(terms || '').trim();
    if (q.length < 2) return [];
    return parseSearchResponse(await fetchJson(searchUrlLegacy(q), fetchImpl));
  }
  // Productfoto ophalen (alleen images.openfoodfacts.org, als blob — nooit verwerkt als code)
  async function downloadImage(url, fetchImpl, size) {
    const sized = toSizedImageUrl(url, size || 400);
    if (!sized) return null;
    const f = fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    if (!f) throw new Error('offline: geen fetch beschikbaar');
    const res = await f(sized, { mode: 'cors' }); // #87: geen User-Agent-header (zie fetchJson)
    if (!res) throw new Error('geen response');
    if (res.status === 429) throw new Error('rate-limit');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.blob();
  }


  // #89: diagnose-probes — testknoppen in het OFF-sheet. Elke probe stuurt een net andere
  // request-variant naar OFF (of controleert de omgeving) en geeft { ok, status, detail } terug;
  // de app toont dit als logregel in het sheet zodat feedback te verzamelen is.
  const DIAG_PROBES = [
    { kind: 'fetch-search', label: 'fetch GET search (huidig)' },
    { kind: 'fetch-bare', label: 'fetch GET search zónder headers' },
    { kind: 'search-legacy', label: 'fetch GET search (oude params)' },
    { kind: 'search-v2', label: 'fetch GET search (v2 api)' },
    { kind: 'fetch-product', label: 'fetch GET product (EAN)' },
    { kind: 'product-ean', label: 'fetch GET product (EAN uit veld)' },
    { kind: 'fetch-nocors', label: 'fetch no-cors (opaque)' },
    { kind: 'fetch-head', label: 'fetch HEAD' },
    { kind: 'xhr-search', label: 'XMLHttpRequest GET' },
    { kind: 'fetch-img', label: 'fetch foto als blob' },
    { kind: 'img-tag', label: '<img>-tag laden' },
    { kind: 'same-origin', label: 'fetch zelfde origin (manifest)' },
    { kind: 'env', label: 'Omgeving info' },
  ];

  async function runDiag(kind, opts) {
    opts = opts || {};
    const q = String(opts.q || 'appelstroop').trim() || 'appelstroop';
    const f = opts.fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    const imgUrl = imgUrlAllowed(opts.imgUrl) ? opts.imgUrl : null; // #91: alleen echte foto-URL's (product/zoekresultaat), geen test-URL
    try {
      if (kind === 'env') {
        const nav = typeof navigator !== 'undefined' ? navigator : null;
        const loc = typeof location !== 'undefined' ? location : null;
        return { ok: true, detail: 'url=' + (loc ? loc.href : '?') + ' · onLine=' + (nav ? String(nav.onLine) : '?') + ' · conn=' + (nav && /** @type {any} */ (nav).connection ? String(/** @type {any} */ (nav).connection.effectiveType || '?') : 'nee') + ' · SW=' + (nav && nav.serviceWorker && nav.serviceWorker.controller ? 'actief' : 'geen') + ' · caches=' + (typeof caches !== 'undefined' ? 'ja' : 'nee') };
      }
      // #93/#95/#97: log count + eerste resultaten met naam+EAN, zodat zichtbaar is WAT OFF per endpoint teruggeeft
      const searchDetail = async (urlFn) => {
        const json = await fetchJson(urlFn(q), f);
        const res = parseSearchResponse(json);
        return { ok: true, status: 200, detail: (json && json.count != null ? 'count=' + json.count + ', ' : '') + res.length + ' resultaten voor "' + q + '": ' + res.slice(0, 3).map((r) => r.fullName + ' [' + r.ean + ']').join(' | ') };
      };
      if (kind === 'fetch-search') return await searchDetail(searchUrl);
      if (kind === 'search-legacy') return await searchDetail(searchUrlLegacy);
      if (kind === 'search-v2') return await searchDetail(searchUrlV2);
      if (kind === 'product-ean') {
        const code = cleanEan(opts.ean);
        if (!isEan(code)) return { ok: false, detail: 'geen geldige EAN in het EAN-veld (' + String(opts.ean || 'leeg') + ')' };
        const p = await lookupEan(code, f);
        return { ok: !!p, status: 200, detail: p ? 'gevonden: ' + p.fullName + ' [' + p.ean + ']' : 'EAN ' + code + ' niet gevonden bij OFF (status 0)' };
      }
      if (kind === 'fetch-product') {
        const p = await lookupEan('8718452304653', f);
        return { ok: !!p, status: 200, detail: p ? 'gevonden: ' + p.fullName : 'onbekend product (status 0)' };
      }
      if (!f) return { ok: false, detail: 'offline: geen fetch beschikbaar' };
      if (kind === 'fetch-bare') {
        const res = await f(assertApiUrl(searchUrl(q)), { mode: 'cors', cache: 'no-store' }); // géén headers: pure simple request
        if (!res) return { ok: false, detail: 'geen response' };
        const text = res.ok ? await res.text() : '';
        let parseOk = 'nee';
        if (res.ok) { try { JSON.parse(text); parseOk = 'ja'; } catch (e) { parseOk = 'nee'; } }
        return { ok: res.ok, status: res.status, detail: res.status === 429 ? 'rate-limit' : (res.ok ? 'body leesbaar (' + text.length + ' tekens, JSON.parse: ' + parseOk + ')' : 'HTTP ' + res.status) };
      }
      if (kind === 'fetch-nocors') {
        const res = await f(assertApiUrl(searchUrl(q)), { mode: 'no-cors', cache: 'no-store' });
        if (!res) return { ok: false, detail: 'geen response' };
        return { ok: true, status: res.status, detail: 'opaque response (type=' + res.type + '): netwerk bereikbaar, body NIET leesbaar zonder CORS' };
      }
      if (kind === 'fetch-head') {
        const res = await f(assertApiUrl(searchUrl(q)), { method: 'HEAD', cache: 'no-store' });
        if (!res) return { ok: false, detail: 'geen response' };
        return { ok: res.ok, status: res.status, detail: res.status === 429 ? 'rate-limit' : (res.ok ? 'HEAD ok' : 'HTTP ' + res.status) };
      }
      if (kind === 'xhr-search') {
        if (typeof XMLHttpRequest === 'undefined') return { ok: false, detail: 'XMLHttpRequest niet beschikbaar in deze omgeving' };
        return await new Promise((resolve) => {
          const x = new XMLHttpRequest();
          let done = false;
          const fin = (r) => { if (!done) { done = true; resolve(r); } };
          x.timeout = 15000;
          x.onload = () => fin({ ok: x.status >= 200 && x.status < 300, status: x.status, detail: 'XHR onload; responseText leesbaar: ' + (typeof x.responseText === 'string' && x.responseText.length ? 'ja (' + x.responseText.length + ' tekens)' : 'nee') });
          x.onerror = () => fin({ ok: false, detail: 'XHR onerror (netwerk- of CORS-fout)' });
          x.ontimeout = () => fin({ ok: false, detail: 'XHR timeout na 15 s' });
          try {
            x.open('GET', assertApiUrl(searchUrl(q)), true);
            x.setRequestHeader('Accept', 'application/json');
            x.send();
          } catch (e) {
            fin({ ok: false, detail: 'XHR exception: ' + (e && e.message ? e.message : String(e)) });
          }
        });
      }
      if (kind === 'fetch-img') {
        if (!imgUrl) return { ok: false, detail: 'geen OFF-foto-URL bekend — voer eerst een zoekopdracht uit of koppel een EAN' };
        const blob = await downloadImage(imgUrl, f, 400);
        return { ok: !!blob, status: blob ? 200 : null, detail: blob ? 'blob opgehaald (' + blob.size + ' bytes)' : 'geen blob (HTTP-fout)' };
      }
      if (kind === 'img-tag') {
        if (!imgUrl) return { ok: false, detail: 'geen OFF-foto-URL bekend — voer eerst een zoekopdracht uit of koppel een EAN' };
        if (typeof Image === 'undefined') return { ok: false, detail: 'Image niet beschikbaar in deze omgeving' };
        return await new Promise((resolve) => {
          const im = new Image();
          let done = false;
          const fin = (r) => { if (!done) { done = true; resolve(r); } };
          im.onload = () => fin({ ok: true, status: 200, detail: '<img> geladen (' + im.naturalWidth + 'x' + im.naturalHeight + ') — laden via <img> heeft geen CORS nodig' });
          im.onerror = () => fin({ ok: false, detail: '<img> onerror (foto niet bereikbaar vanaf dit apparaat)' });
          im.src = imgUrl;
        });
      }
      if (kind === 'same-origin') {
        const res = await f('manifest.webmanifest', { cache: 'no-store' });
        if (!res) return { ok: false, detail: 'geen response' };
        return { ok: res.ok, status: res.status, detail: res.ok ? 'same-origin fetch ok (app zelf prima bereikbaar)' : 'HTTP ' + res.status };
      }
      return { ok: false, detail: 'onbekende probe: ' + String(kind) };
    } catch (e) {
      return { ok: false, status: null, detail: e && e.message ? e.message : String(e) };
    }
  }

  return {
    API_HOST, IMG_PREFIX, USER_AGENT, SEARCH_PAGE_SIZE, OFF_CATEGORIES, DIAG_PROBES,
    cleanEan, isEan, isRestrictedEan8,
    productUrl, searchUrl, searchUrlV2, searchUrlLegacy, assertApiUrl, imgUrlAllowed, toSizedImageUrl,
    num, parseNutriments, parseProduct, parseProductResponse, parseSearchResponse, parseSearchMeta, rankResults,
    fetchJson, lookupEan, searchProducts, searchProductsPaged, searchProductsV2, searchProductsLegacy, downloadImage, runDiag,
  };
});
