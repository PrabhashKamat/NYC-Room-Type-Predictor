/* ============================================================
   Room Type Predictor - front end for the FastAPI /predict API
   ============================================================ */
(() => {
  "use strict";

  // ---------- Data ----------
  const HOODS = {
    "Bronx": ["Allerton","Baychester","Belmont","Bronxdale","Castle Hill","City Island","Claremont Village","Clason Point","Co-op City","Concourse","Concourse Village","East Morrisania","Eastchester","Edenwald","Fieldston","Fordham","Highbridge","Hunts Point","Kingsbridge","Longwood","Melrose","Morris Heights","Morris Park","Morrisania","Mott Haven","Mount Eden","Mount Hope","North Riverdale","Norwood","Olinville","Parkchester","Pelham Bay","Pelham Gardens","Port Morris","Riverdale","Schuylerville","Soundview","Spuyten Duyvil","Throgs Neck","Tremont","Unionport","University Heights","Van Nest","Wakefield","West Farms","Westchester Square","Williamsbridge","Woodlawn"],
    "Brooklyn": ["Bath Beach","Bay Ridge","Bedford-Stuyvesant","Bensonhurst","Bergen Beach","Boerum Hill","Borough Park","Brighton Beach","Brooklyn Heights","Brownsville","Bushwick","Canarsie","Carroll Gardens","Clinton Hill","Cobble Hill","Columbia St","Coney Island","Crown Heights","Cypress Hills","DUMBO","Downtown Brooklyn","Dyker Heights","East Flatbush","East New York","Flatbush","Flatlands","Fort Greene","Fort Hamilton","Gowanus","Gravesend","Greenpoint","Kensington","Manhattan Beach","Midwood","Mill Basin","Navy Yard","Park Slope","Prospect Heights","Prospect-Lefferts Gardens","Red Hook","Sea Gate","Sheepshead Bay","South Slope","Sunset Park","Vinegar Hill","Williamsburg","Windsor Terrace"],
    "Manhattan": ["Battery Park City","Chelsea","Chinatown","Civic Center","East Harlem","East Village","Financial District","Flatiron District","Gramercy","Greenwich Village","Harlem","Hell's Kitchen","Inwood","Kips Bay","Little Italy","Lower East Side","Marble Hill","Midtown","Morningside Heights","Murray Hill","NoHo","Nolita","Roosevelt Island","SoHo","Stuyvesant Town","Theater District","Tribeca","Two Bridges","Upper East Side","Upper West Side","Washington Heights","West Village"],
    "Queens": ["Arverne","Astoria","Bay Terrace","Bayside","Bayswater","Belle Harbor","Bellerose","Breezy Point","Briarwood","Cambria Heights","College Point","Corona","Ditmars Steinway","Douglaston","East Elmhurst","Edgemere","Elmhurst","Far Rockaway","Flushing","Forest Hills","Fresh Meadows","Glendale","Hollis","Holliswood","Howard Beach","Jackson Heights","Jamaica","Jamaica Estates","Jamaica Hills","Kew Gardens","Kew Gardens Hills","Laurelton","Little Neck","Long Island City","Maspeth","Middle Village","Neponsit","Ozone Park","Queens Village","Rego Park","Richmond Hill","Ridgewood","Rockaway Beach","Rosedale","South Ozone Park","Springfield Gardens","St. Albans","Sunnyside","Whitestone","Woodhaven","Woodside"],
    "Staten Island": ["Arden Heights","Arrochar","Bay Terrace, Staten Island","Bull's Head","Castleton Corners","Clifton","Concord","Dongan Hills","Eltingville","Emerson Hill","Graniteville","Grant City","Great Kills","Grymes Hill","Howland Hook","Huguenot","Lighthouse Hill","Mariners Harbor","Midland Beach","New Brighton","New Dorp","New Dorp Beach","New Springville","Oakwood","Port Richmond","Prince's Bay","Randall Manor","Rosebank","Rossville","Shore Acres","Silver Lake","South Beach","St. George","Stapleton","Todt Hill","Tompkinsville","Tottenville","West Brighton","Westerleigh","Willowbrook"]
  };
  const GROUPS = Object.keys(HOODS);

  // Simplified borough outlines as [lat, lng] pairs (for the clickable map only)
  const SHAPES = {
    "Manhattan": [[40.700,-74.019],[40.710,-74.000],[40.727,-73.972],[40.760,-73.962],[40.790,-73.935],[40.834,-73.927],[40.874,-73.910],[40.878,-73.924],[40.850,-73.947],[40.800,-73.972],[40.760,-73.998],[40.730,-74.012],[40.702,-74.022]],
    "Brooklyn": [[40.570,-74.040],[40.640,-74.025],[40.680,-74.010],[40.700,-73.990],[40.715,-73.960],[40.735,-73.950],[40.720,-73.920],[40.700,-73.870],[40.660,-73.855],[40.600,-73.895],[40.575,-73.935],[40.575,-73.990]],
    "Queens": [[40.735,-73.950],[40.760,-73.935],[40.800,-73.880],[40.790,-73.790],[40.765,-73.700],[40.700,-73.730],[40.600,-73.740],[40.560,-73.850],[40.575,-73.940],[40.610,-73.900],[40.660,-73.855],[40.700,-73.870],[40.720,-73.920]],
    "Bronx": [[40.800,-73.930],[40.835,-73.925],[40.880,-73.905],[40.915,-73.895],[40.900,-73.830],[40.880,-73.790],[40.840,-73.780],[40.810,-73.810],[40.800,-73.880]],
    "Staten Island": [[40.500,-74.250],[40.560,-74.200],[40.600,-74.150],[40.645,-74.075],[40.640,-74.045],[40.600,-74.060],[40.545,-74.110],[40.505,-74.200]]
  };
  const CENTERS = {
    "Manhattan": [40.7831, -73.9712], "Brooklyn": [40.6782, -73.9442], "Queens": [40.7282, -73.7949],
    "Bronx": [40.8448, -73.8648], "Staten Island": [40.5795, -74.1502]
  };
  const LABELS = { "Manhattan": [40.79,-73.9], "Brooklyn": [40.63,-73.95], "Queens": [40.72,-73.82], "Bronx": [40.86,-73.86], "Staten Island": [40.57,-74.17] };

  const PRESETS = {
    midtown:  { neighbourhood_group: "Manhattan", neighbourhood: "Midtown", latitude: 40.7549, longitude: -73.984, price: 220, minimum_nights: 3, number_of_reviews: 45, reviews_per_month: 1.2, calculated_host_listings_count: 1, availability_365: 200 },
    bushwick: { neighbourhood_group: "Brooklyn", neighbourhood: "Bushwick", latitude: 40.6944, longitude: -73.9213, price: 65, minimum_nights: 2, number_of_reviews: 20, reviews_per_month: 0.8, calculated_host_listings_count: 1, availability_365: 120 },
    jamaica:  { neighbourhood_group: "Queens", neighbourhood: "Jamaica", latitude: 40.7027, longitude: -73.789, price: 35, minimum_nights: 1, number_of_reviews: 8, reviews_per_month: 0.5, calculated_host_listings_count: 3, availability_365: 300 }
  };

  // Mirrors the Pydantic rules in the API
  const RULES = {
    neighbourhood_group: { required: true, label: "borough" },
    neighbourhood: { required: true, label: "neighbourhood" },
    latitude: { min: -90, max: 90, label: "Latitude" },
    longitude: { min: -180, max: 180, label: "Longitude" },
    price: { min: 0, exclusiveMin: true, label: "Price" },
    minimum_nights: { min: 1, max: 365, int: true, label: "Minimum nights" },
    number_of_reviews: { min: 0, int: true, label: "Total reviews" },
    reviews_per_month: { min: 0, label: "Reviews per month" },
    calculated_host_listings_count: { min: 0, int: true, label: "Host listings" },
    availability_365: { min: 0, max: 365, int: true, label: "Days available" }
  };
  const NUM_KEYS = Object.keys(RULES).filter(k => !["neighbourhood_group", "neighbourhood"].includes(k));

  // ---------- Elements ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $("#form"), groupSeg = $("#groupSeg"), hoodSel = $("#neighbourhood");
  const submitBtn = $("#submitBtn"), formError = $("#formError");
  const resultCard = $("#result"), typesBox = $("#types"), summary = $("#summary");
  const rTitle = $("#resultTitle"), rSub = $("#resultSub");
  const status = $("#status"), statusText = $("#statusText");
  const apiInput = $("#apiUrl"), settings = $("#settings"), settingsBtn = $("#settingsBtn");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let group = "";
  let apiBase = safeGet("apiBase") || "https://nyc-room-type-predictor-s6x5.onrender.com";
  let history = [];

  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---------- Borough chips ----------
  GROUPS.forEach(g => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = g; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.dataset.group = g;
    b.addEventListener("click", () => setGroup(g, true));
    groupSeg.appendChild(b);
  });

  function setGroup(g, moveMap) {
    group = g;
    $$("button", groupSeg).forEach(b => b.setAttribute("aria-checked", String(b.dataset.group === g)));
    $$(".borough").forEach(p => p.classList.toggle("active", p.dataset.group === g));
    hoodSel.innerHTML = '<option value="">Select a neighbourhood</option>' +
      (HOODS[g] || []).map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("");
    hoodSel.disabled = !g;
    clearError("neighbourhood_group");
    if (moveMap && CENTERS[g]) setCoords(CENTERS[g][0], CENTERS[g][1], true);
  }

  // ---------- Map ----------
  const SVG = "http://www.w3.org/2000/svg";
  const LAT0 = 40.93, LNG0 = -74.27, W = 400, H = 410, LNGSPAN = 0.58, LATSPAN = 0.45;
  const toXY = (lat, lng) => [((lng - LNG0) / LNGSPAN) * W, ((LAT0 - lat) / LATSPAN) * H];
  const toLL = (x, y) => [LAT0 - (y / H) * LATSPAN, LNG0 + (x / W) * LNGSPAN];
  const map = $("#map");
  let pinG = null;

  (function drawMap() {
    Object.entries(SHAPES).forEach(([name, pts]) => {
      const poly = document.createElementNS(SVG, "polygon");
      poly.setAttribute("points", pts.map(p => toXY(p[0], p[1]).join(",")).join(" "));
      poly.setAttribute("class", "borough"); poly.dataset.group = name;
      map.appendChild(poly);
    });
    Object.entries(LABELS).forEach(([name, ll]) => {
      const t = document.createElementNS(SVG, "text");
      const [x, y] = toXY(ll[0], ll[1]);
      t.setAttribute("x", x); t.setAttribute("y", y); t.setAttribute("class", "map-label"); t.setAttribute("text-anchor", "middle");
      t.textContent = name; map.appendChild(t);
    });
    map.addEventListener("click", e => {
      const r = map.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      const [lat, lng] = toLL(x, y);
      const g = e.target.dataset && e.target.dataset.group;
      if (g && g !== group) setGroup(g, false);
      setCoords(+lat.toFixed(5), +lng.toFixed(5), true);
    });
  })();

  function drawPin(lat, lng, animate) {
    if (pinG) pinG.remove();
    if (!isFinite(lat) || !isFinite(lng)) { pinG = null; return; }
    const [x, y] = toXY(lat, lng);
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { pinG = null; return; }
    pinG = document.createElementNS(SVG, "g");
    pinG.style.pointerEvents = "none";
    pinG.innerHTML = `<circle class="pin-ring" cx="${x}" cy="${y}" r="7"/><circle class="pin-core ${animate ? "pin-drop" : ""}" cx="${x}" cy="${y}" r="6"/>`;
    map.appendChild(pinG);
  }

  function setCoords(lat, lng, animate) {
    form.latitude.value = lat; form.longitude.value = lng;
    clearError("latitude"); clearError("longitude");
    drawPin(lat, lng, animate);
  }
  ["latitude", "longitude"].forEach(k => form[k].addEventListener("input", () => {
    drawPin(parseFloat(form.latitude.value), parseFloat(form.longitude.value), false);
  }));

  // ---------- Sliders linked to number inputs ----------
  $$(".field.slider").forEach(f => {
    const num = $("input[type=number]", f), rng = $(".range", f);
    const paint = () => {
      const min = +rng.min, max = +rng.max;
      const v = Math.min(Math.max(parseFloat(num.value) || min, min), max);
      rng.value = v; rng.style.setProperty("--pct", ((v - min) / (max - min)) * 100 + "%");
    };
    rng.addEventListener("input", () => { num.value = rng.value; clearError(f.dataset.key); paint(); });
    num.addEventListener("input", () => { clearError(f.dataset.key); paint(); });
    num.addEventListener("blur", () => validateField(f.dataset.key));
    num._paint = paint; paint();
  });
  ["latitude", "longitude"].forEach(k => form[k].addEventListener("blur", () => validateField(k)));
  hoodSel.addEventListener("change", () => clearError("neighbourhood"));

  // ---------- Validation ----------
  function getValue(k) {
    if (k === "neighbourhood_group") return group;
    if (k === "neighbourhood") return hoodSel.value;
    return form[k].value.trim();
  }
  function setError(k, msg) {
    const p = $(`[data-err="${k}"]`); if (!p) return;
    p.textContent = msg;
    const f = p.closest(".field"); if (f) f.classList.add("has-error");
  }
  function clearError(k) {
    const p = $(`[data-err="${k}"]`); if (!p) return;
    p.textContent = ""; const f = p.closest(".field"); if (f) f.classList.remove("has-error");
  }
  function validateField(k) {
    const rule = RULES[k], v = getValue(k);
    if (rule.required) {
      if (!v) { setError(k, k === "neighbourhood_group" ? "Choose a borough." : "Choose a neighbourhood."); return false; }
      return true;
    }
    if (v === "") { setError(k, `${rule.label} is required.`); return false; }
    const n = Number(v);
    if (!isFinite(n)) { setError(k, "Enter a number."); return false; }
    if (rule.int && !Number.isInteger(n)) { setError(k, `${rule.label} must be a whole number.`); return false; }
    if (rule.exclusiveMin && n <= rule.min) { setError(k, `${rule.label} must be more than ${rule.min}.`); return false; }
    if (!rule.exclusiveMin && rule.min !== undefined && n < rule.min) { setError(k, `${rule.label} must be at least ${rule.min}.`); return false; }
    if (rule.max !== undefined && n > rule.max) { setError(k, `${rule.label} must be ${rule.max} or less.`); return false; }
    clearError(k); return true;
  }
  function validateAll() {
    let first = null;
    Object.keys(RULES).forEach(k => { if (!validateField(k) && !first) first = k; });
    return first;
  }
  function focusField(k) {
    if (k === "neighbourhood_group") { const b = $("button", groupSeg); b && b.focus(); }
    else if (k === "neighbourhood") hoodSel.focus();
    else form[k].focus();
  }

  // ---------- Payload ----------
  function buildPayload() {
    const p = { neighbourhood_group: group, neighbourhood: hoodSel.value };
    NUM_KEYS.forEach(k => { p[k] = RULES[k].int ? parseInt(form[k].value, 10) : parseFloat(form[k].value); });
    return p;
  }

  // ---------- Prediction ----------
  form.addEventListener("submit", async e => {
    e.preventDefault();
    formError.textContent = "";
    const bad = validateAll();
    if (bad) { focusField(bad); return; }
    const payload = buildPayload();
    setLoading(true);
    startScan();
    const t0 = Date.now();
    try {
      const res = await fetch(apiBase.replace(/\/+$/, "") + "/predict", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      let data = null;
      try { data = await res.json(); } catch { /* non-JSON body */ }
      if (!res.ok) throw new ApiError(res.status, data);
      if (!data || !data.predicted_room_type) throw new Error("The API replied without a predicted_room_type.");
      const wait = 1500 - (Date.now() - t0);
      if (wait > 0) await sleep(reduceMotion ? 0 : wait);
      showResult(data.predicted_room_type, payload);
      setStatus(true);
    } catch (err) {
      stopScan(); resetResult();
      if (err instanceof ApiError) {
        formError.textContent = describeApiError(err);
      } else if (err instanceof TypeError) {
        formError.textContent = `Could not reach the API at ${apiBase}. Check that the server is running and that CORS is enabled for this page.`;
        setStatus(false);
      } else {
        formError.textContent = err.message;
      }
    } finally {
      setLoading(false);
    }
  });

  class ApiError extends Error { constructor(code, body) { super("API error"); this.code = code; this.body = body; } }
  function describeApiError(e) {
    const d = e.body && e.body.detail;
    if (e.code === 422 && Array.isArray(d)) {
      return "The API rejected some values: " + d.map(x => `${(x.loc || []).slice(1).join(".") || "input"} - ${x.msg}`).join("; ");
    }
    if (typeof d === "string") return `The API returned an error (${e.code}): ${d}`;
    return `The API returned an error (${e.code}). Check the server logs.`;
  }
  function setLoading(on) {
    submitBtn.disabled = on; submitBtn.classList.toggle("loading", on);
    $(".btn-text", submitBtn).textContent = on ? "Predicting…" : "Predict room type";
  }

  // roulette over the three room types while waiting
  let scanTimer = null;
  function startScan() {
    const cards = $$(".type", typesBox);
    typesBox.classList.remove("done");
    cards.forEach(c => c.classList.remove("winner", "scan"));
    resultCard.classList.remove("reveal");
    rTitle.textContent = "Comparing with similar listings…";
    rSub.textContent = "The model is weighing price, location, reviews and availability.";
    summary.hidden = true;
    if (reduceMotion) return;
    let i = 0;
    scanTimer = setInterval(() => {
      cards.forEach((c, j) => c.classList.toggle("scan", j === i % cards.length));
      i++;
    }, 130);
  }
  function stopScan() { clearInterval(scanTimer); scanTimer = null; $$(".type", typesBox).forEach(c => c.classList.remove("scan")); }

  function resetResult() {
    typesBox.classList.remove("done");
    $$(".type", typesBox).forEach(c => c.classList.remove("winner", "scan"));
    rTitle.textContent = "Your prediction will appear here";
    rSub.textContent = "Fix the issue above, then choose Predict room type again.";
    summary.hidden = true;
  }

  const BLURBS = {
    "Entire home/apt": "This looks like a listing where guests get the whole place to themselves.",
    "Private room": "This looks like a listing where guests get their own room in a home shared with others.",
    "Shared room": "This looks like a listing where guests share the sleeping space with others."
  };

  function showResult(type, payload) {
    stopScan();
    const cards = $$(".type", typesBox);
    const win = cards.find(c => c.dataset.type === type);
    cards.forEach(c => c.classList.remove("scan"));
    typesBox.classList.add("done");
    if (win) { win.classList.add("winner"); burst(win); }
    rTitle.textContent = type;
    rSub.textContent = BLURBS[type] || "The model returned a room type that this page does not recognise.";
    resultCard.classList.remove("reveal"); void resultCard.offsetWidth; resultCard.classList.add("reveal");
    summary.hidden = false;
    summary.innerHTML = [
      payload.neighbourhood + ", " + payload.neighbourhood_group,
      "$" + payload.price + " per night",
      payload.minimum_nights + " min nights",
      payload.availability_365 + " days available",
      payload.number_of_reviews + " reviews"
    ].map(t => `<span>${escapeHtml(t)}</span>`).join("");
    addHistory(type, payload);
    if (window.matchMedia("(max-width: 960px)").matches) resultCard.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }

  function burst(card) {
    if (reduceMotion) return;
    for (let i = 0; i < 16; i++) {
      const p = document.createElement("i"); p.className = "p";
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.4, d = 50 + Math.random() * 70;
      p.style.setProperty("--dx", Math.cos(a) * d + "px"); p.style.setProperty("--dy", Math.sin(a) * d + "px");
      p.style.background = i % 3 === 0 ? "var(--accent-2)" : "var(--good)";
      card.appendChild(p); setTimeout(() => p.remove(), 950);
    }
  }

  // ---------- History ----------
  function addHistory(type, payload) {
    history.unshift({ type, payload });
    history = history.slice(0, 5);
    const ul = $("#history"); ul.innerHTML = "";
    history.forEach((h, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button" title="Load these values"><span class="h-type">${escapeHtml(h.type)}</span><span class="h-meta">${escapeHtml(h.payload.neighbourhood)} · $${h.payload.price}</span></button>`;
      li.firstChild.addEventListener("click", () => fillForm(h.payload));
      ul.appendChild(li);
    });
    $("#historyCard").hidden = false;
  }

  // ---------- Fill / reset ----------
  function fillForm(p) {
    setGroup(p.neighbourhood_group, false);
    hoodSel.value = p.neighbourhood;
    NUM_KEYS.forEach(k => { if (k !== "latitude" && k !== "longitude") form[k].value = p[k]; });
    $$(".field.slider input[type=number]").forEach(n => n._paint());
    setCoords(p.latitude, p.longitude, true);
    Object.keys(RULES).forEach(clearError);
    formError.textContent = "";
  }
  $$("[data-preset]").forEach(b => b.addEventListener("click", () => {
    fillForm(PRESETS[b.dataset.preset]);
    form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }));
  $("#resetBtn").addEventListener("click", () => {
    form.reset(); group = "";
    $$("button", groupSeg).forEach(b => b.setAttribute("aria-checked", "false"));
    $$(".borough").forEach(p => p.classList.remove("active"));
    hoodSel.innerHTML = '<option value="">Choose a borough first</option>'; hoodSel.disabled = true;
    $$(".field.slider input[type=number]").forEach(n => n._paint());
    drawPin(NaN, NaN);
    Object.keys(RULES).forEach(clearError); formError.textContent = "";
    stopScan(); resetResult();
    rSub.textContent = "Fill in the form, or pick an example above, then choose Predict room type.";
  });

  // ---------- API status + settings ----------
  function setStatus(ok) {
    status.classList.toggle("ok", ok); status.classList.toggle("off", !ok);
    statusText.textContent = ok ? "API connected" : "API offline";
  }
  async function ping() {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(apiBase.replace(/\/+$/, "") + "/", { signal: ctrl.signal }); clearTimeout(t);
      setStatus(r.ok);
    } catch { setStatus(false); }
  }
  apiInput.value = apiBase;
  settingsBtn.addEventListener("click", () => {
    const open = settings.hidden; settings.hidden = !open; settingsBtn.setAttribute("aria-expanded", String(open));
    if (open) apiInput.focus();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !settings.hidden) { settings.hidden = true; settingsBtn.setAttribute("aria-expanded", "false"); settingsBtn.focus(); } });
  $("#saveApi").addEventListener("click", () => {
    const v = apiInput.value.trim(); if (!v) return;
    apiBase = v; safeSet("apiBase", v);
    statusText.textContent = "Checking API…"; status.classList.remove("ok", "off");
    ping(); settings.hidden = true; settingsBtn.setAttribute("aria-expanded", "false");
  });
  ping(); setInterval(ping, 20000);

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
})();
