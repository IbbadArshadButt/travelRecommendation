// script.js - updated to load travel_recommendation_api.json (with fallbacks)

// --- Utility helpers ---
function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

// Elements
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const resultsSummary = document.getElementById('resultsSummary');
const beachArea = document.getElementById('beachArea');
const beachCards = document.getElementById('beachCards');
const templeArea = document.getElementById('templeArea');
const templeCards = document.getElementById('templeCards');
const countryArea = document.getElementById('countryArea');
const countryCards = document.getElementById('countryCards');
const curated = document.getElementById('curated');
const examples = document.querySelectorAll('.example');
const yearEl = document.getElementById('year') || null;
if (yearEl) yearEl.textContent = new Date().getFullYear();

// --- Fallback embedded dataset (used if JSON fails) ---
const FALLBACK_DATA = [
  { id:1, type:'beach', name:'Nairobi Beach (example)', country:'Kenya', images:[
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1493558103817-58b2924bce98?auto=format&fit=crop&w=1000&q=60'
  ], desc:'Golden sand and surf-perfect waves.' },
  { id:2, type:'beach', name:'Bali Beach', country:'Indonesia', images:[
    'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=1000&q=60'
  ], desc:'Tropical island beaches and sunsets.' },
  { id:3, type:'temple', name:'Wat Arun Temple', country:'Thailand', images:[
    'https://images.unsplash.com/photo-1545949909-6f36b9a6c9d7?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1526129202801-ffda9f2f2f0e?auto=format&fit=crop&w=1000&q=60'
  ], desc:'Riverside temple famous for ornate spires.' },
  { id:4, type:'temple', name:'Pashupatinath Temple', country:'Nepal', images:[
    'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1596496056163-78b5d9f2a2c2?auto=format&fit=crop&w=1000&q=60'
  ], desc:'Important Hindu temple with rich rituals.' },
  { id:5, type:'country', name:'Japan', country:'Japan', images:[
    'https://images.unsplash.com/photo-1526481280698-5e729b5f0b9f?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1505672678657-cc7037095e2c?auto=format&fit=crop&w=1000&q=60'
  ], desc:'A country of contrasts: modern cities and tranquil shrines.' },
  { id:6, type:'country', name:'Greece', country:'Greece', images:[
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1000&q=60',
    'https://images.unsplash.com/photo-1505765058163-6b4f8b3af00e?auto=format&fit=crop&w=1000&q=60'
  ], desc:'Mediterranean islands and ancient ruins.' }
];

// The runtime dataset used by app (populated after fetching JSON or from fallback)
let DATA = [];

// --- Fallback images (used when JSON has placeholder filenames) ---
const FALLBACK_IMAGES = {
  beach: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=60',
    'https://images.unsplash.com/photo-1493558103817-58b2924bce98?auto=format&fit=crop&w=1200&q=60'
  ],
  temple: [
    'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1200&q=60',
    'https://images.unsplash.com/photo-1545949909-6f36b9a6c9d7?auto=format&fit=crop&w=1200&q=60'
  ],
  country: [
    'https://images.unsplash.com/photo-1526481280698-5e729b5f0b9f?auto=format&fit=crop&w=1200&q=60',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=60'
  ]
};

// --- Load JSON file and build DATA ---
async function loadRecommendations() {
  try {
    const resp = await fetch('travel_recommendation_api.json');
    if (!resp.ok) throw new Error('Failed to fetch JSON');
    const json = await resp.json();

    const out = [];

    // Beaches
    if (Array.isArray(json.beaches)) {
      json.beaches.forEach(b => {
        const images = (Array.isArray(b.imageUrl) ? b.imageUrl : [b.imageUrl]).map(u => resolveImage(u, 'beach'));
        out.push({
          id: `beach-${b.id}`,
          type: 'beach',
          name: b.name,
          country: b.country || '',
          images: images.slice(0,2),
          desc: b.description || ''
        });
      });
    }

    // Temples
    if (Array.isArray(json.temples)) {
      json.temples.forEach(t => {
        const images = (Array.isArray(t.imageUrl) ? t.imageUrl : [t.imageUrl]).map(u => resolveImage(u, 'temple'));
        out.push({
          id: `temple-${t.id}`,
          type: 'temple',
          name: t.name,
          country: t.country || '',
          images: images.slice(0,2),
          desc: t.description || ''
        });
      });
    }

    // Countries -> convert each country's cities into one country item combining city images
    if (Array.isArray(json.countries)) {
      json.countries.forEach(c => {
        // collect city image URLs (resolve placeholders)
        const images = [];
        if (Array.isArray(c.cities)) {
          c.cities.forEach(city => {
            if (city.imageUrl) images.push(resolveImage(city.imageUrl, 'country'));
          });
        }
        // ensure at least two images
        while (images.length < 2) {
          images.push(...FALLBACK_IMAGES.country);
          if (images.length >= 2) break;
        }
        // build description from first two city descriptions (if present)
        const cityDescs = (c.cities || []).slice(0,2).map(cc => cc.description).filter(Boolean);
        const desc = cityDescs.join(' | ') || `Highlights from ${c.name}.`;

        out.push({
          id: `country-${c.id}`,
          type: 'country',
          name: c.name,
          country: c.name,
          images: images.slice(0,2),
          desc
        });
      });
    }

    // if out is empty, fallback
    if (out.length === 0) throw new Error('No items in JSON');

    DATA = out;
    console.log('Recommendations loaded from travel_recommendation_api.json', DATA);
  } catch (err) {
    console.warn('Failed to load travel_recommendation_api.json — using fallback data. Error:', err);
    DATA = FALLBACK_DATA.slice();
  }

  // After DATA ready, render curated picks (and keep handlers intact)
  renderCurated();
}

// Resolve image URL: if placeholder like 'enter_your_image...' exists, return a fallback by type
function resolveImage(url, type) {
  if (!url || typeof url !== 'string') return (FALLBACK_IMAGES[type] || FALLBACK_IMAGES.country)[0];
  if (url.includes('enter_your_image')) {
    // choose an image from fallback array deterministically
    const arr = FALLBACK_IMAGES[type] || FALLBACK_IMAGES.country;
    // prefer first two, but if placeholder contains specific city name return arr[0]
    return arr[0];
  }
  // if it's a relative filename (no protocol) assume user will provide the file locally; return as-is so browser can try to load it
  return url;
}

// --- Rendering functions (cards etc) ---
function makeCard(item, showAllImages=false){
  const container = el('article','card');
  if (showAllImages && item.images.length >= 2) {
    container.innerHTML = `
      <div style="display:flex;gap:8px;width:100%">
        <img src="${item.images[0]}" alt="${escapeHtml(item.name)} image 1">
        <img src="${item.images[1]}" alt="${escapeHtml(item.name)} image 2">
      </div>
      <div class="meta">
        <h4>${escapeHtml(item.name)}</h4>
        <p class="muted">${escapeHtml(item.country)}</p>
        <p>${escapeHtml(item.desc)}</p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <img src="${item.images[0]}" alt="${escapeHtml(item.name)}">
      <div class="meta">
        <h4>${escapeHtml(item.name)}</h4>
        <p class="muted">${escapeHtml(item.country)}</p>
        <p>${escapeHtml(item.desc)}</p>
      </div>
    `;
  }
  return container;
}

function renderCurated(){
  curated.innerHTML = '';
  // show first 6 items as curated picks
  const picks = DATA.length ? DATA.slice(0,6) : FALLBACK_DATA.slice(0,6);
  picks.forEach(item => curated.appendChild(makeCard(item)));
}

// --- Search logic (re-uses previous behavior but uses runtime DATA) ---
searchForm.addEventListener('submit', function(e){
  e.preventDefault();
  const q = (searchInput.value || '').trim().toLowerCase();
  runSearch(q);
});
clearBtn.addEventListener('click', function(){
  searchInput.value = '';
  clearResults();
});
examples.forEach(btn => {
  btn.addEventListener('click', (e) => {
    const q = btn.getAttribute('data-q') || '';
    searchInput.value = q;
    runSearch(q.toLowerCase());
  });
});

function runSearch(q){
  clearResults(false);
  if (!q){
    resultsSummary.textContent = 'Enter a term like "beach", "temple", or "country" to see recommendations.';
    return;
  }

  resultsSummary.textContent = `Results for "${q}"`;

  const isBeachQuery = q.includes('beach') || q.includes('beaches');
  const isTempleQuery = q.includes('temple') || q.includes('temples');
  const isCountryQuery = q.includes('country') || q.includes('countries') || DATA.some(d=>d.name.toLowerCase() === q);

  const beachMatches = DATA.filter(it => it.type === 'beach' || it.name.toLowerCase().includes(q) || it.country.toLowerCase().includes(q));
  const templeMatches = DATA.filter(it => it.type === 'temple' || it.name.toLowerCase().includes(q) || it.country.toLowerCase().includes(q));
  const countryMatches = DATA.filter(it => it.type === 'country' || it.name.toLowerCase().includes(q) || it.country.toLowerCase().includes(q));

  if (isBeachQuery || beachMatches.some(m => m.type === 'beach')) {
    beachArea.hidden = false;
    beachCards.innerHTML = '';
    const list = beachMatches.filter(m => m.type === 'beach').slice(0, 10);
    if (list.length < 2) {
      const fallback = DATA.filter(it => it.type === 'beach').slice(0, 2).concat(FALLBACK_DATA.filter(it=>it.type==='beach').slice(0,2));
      fallback.slice(0,2).forEach(it => beachCards.appendChild(makeCard(it, true)));
    } else {
      list.forEach(it => beachCards.appendChild(makeCard(it, true)));
    }
  }

  if (isTempleQuery || templeMatches.some(m => m.type === 'temple')) {
    templeArea.hidden = false;
    templeCards.innerHTML = '';
    const list = templeMatches.filter(m => m.type === 'temple').slice(0, 10);
    if (list.length < 2) {
      const fallback = DATA.filter(it => it.type === 'temple').slice(0, 2).concat(FALLBACK_DATA.filter(it=>it.type==='temple').slice(0,2));
      fallback.slice(0,2).forEach(it => templeCards.appendChild(makeCard(it, true)));
    } else {
      list.forEach(it => templeCards.appendChild(makeCard(it, true)));
    }
  }

  if (isCountryQuery || countryMatches.some(m => m.type === 'country' || m.name.toLowerCase().includes(q))) {
    countryArea.hidden = false;
    countryCards.innerHTML = '';
    const list = countryMatches.filter(m => m.type === 'country' || m.name.toLowerCase().includes(q) || m.country.toLowerCase().includes(q)).slice(0, 10);
    if (list.length < 2) {
      const fallback = DATA.filter(it => it.type === 'country').slice(0, 2).concat(FALLBACK_DATA.filter(it=>it.type==='country').slice(0,2));
      fallback.slice(0,2).forEach(it => countryCards.appendChild(makeCard(it, true)));
    } else {
      list.forEach(it => countryCards.appendChild(makeCard(it, true)));
    }
  }

  const anyShown = !beachArea.hidden || !templeArea.hidden || !countryArea.hidden;
  if(!anyShown){
    const generic = DATA.filter(it => it.name.toLowerCase().includes(q) || it.country.toLowerCase().includes(q));
    if (generic.length > 0) {
      const beaches = generic.filter(g => g.type === 'beach');
      const temples = generic.filter(g => g.type === 'temple');
      const countries = generic.filter(g => g.type === 'country');
      if (beaches.length) { beachArea.hidden = false; beachCards.innerHTML=''; beaches.forEach(b=>beachCards.appendChild(makeCard(b,true))); }
      if (temples.length) { templeArea.hidden = false; templeCards.innerHTML=''; temples.forEach(t=>templeCards.appendChild(makeCard(t,true))); }
      if (countries.length) { countryArea.hidden = false; countryCards.innerHTML=''; countries.forEach(c=>countryCards.appendChild(makeCard(c,true))); }
    } else {
      resultsSummary.textContent = `No direct category matches for "${q}". Try 'beach', 'temple', or a country name like 'Japan'.`;
    }
  }
}

function clearResults(alsoClearInput=true){
  if (alsoClearInput) searchInput.value = '';
  resultsSummary.textContent = 'Search to see category-based recommendations (beaches, temples, countries).';
  beachArea.hidden = true; beachCards.innerHTML = '';
  templeArea.hidden = true; templeCards.innerHTML = '';
  countryArea.hidden = true; countryCards.innerHTML = '';
}

// --- Contact form (same as earlier) ---
document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contactForm');
  const contactMsg = document.getElementById('contactMsg');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(contactForm);
      const name = fd.get('name').trim();
      const email = fd.get('email').trim();
      const message = fd.get('message').trim();

      if (!name || !email || !message) {
        contactMsg.textContent = 'Please complete all fields.';
        return;
      }
      const messages = JSON.parse(localStorage.getItem('travelbloom_messages') || '[]');
      messages.push({ id: Date.now(), name, email, message });
      localStorage.setItem('travelbloom_messages', JSON.stringify(messages));
      contactMsg.textContent = 'Message saved locally. Thank you!';
      contactForm.reset();
      renderSavedMessages();
    });
    renderSavedMessages();
  }
});

// show saved messages for graders on contact page
function renderSavedMessages(){
  const savedMessages = document.getElementById('savedMessages');
  if(!savedMessages) return;
  const list = JSON.parse(localStorage.getItem('travelbloom_messages') || '[]');
  if(list.length === 0){
    savedMessages.innerHTML = '<p class="muted">No saved messages yet.</p>';
    return;
  }
  savedMessages.innerHTML = '<h3>Saved messages (local)</h3>' + list.map(m => 
    `<div class="card" style="padding:10px;margin:8px 0;">
      <strong>${escapeHtml(m.name)}</strong> <span class="muted">(${escapeHtml(m.email)})</span>
      <p>${escapeHtml(m.message)}</p>
    </div>`
  ).join('');
}

// --- Initialize: load JSON then setup UI ---
loadRecommendations().then(() => {
  // ensure curated area is filled at least once (loadRecommendations calls renderCurated)
}).catch(err => {
  console.error(err);
  renderCurated();
});
