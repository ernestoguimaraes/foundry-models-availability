import { areas, createGlobe } from './globe.js?v=levels';
import { countryName, setLanguage, t } from './i18n.js?v=levels';
import { setupCosts } from './costs.js?v=levels';

const $ = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
$('info').onclick = () => dialog.showModal();
$('close').onclick = () => dialog.close();
const normalize = text => text.toLowerCase().replace(/[\s._-]/g, '');
let status = 'loading';

function translate() {
  setLanguage($('language').value);
  document.title = `Foundry Atlas — ${t('title')}`;
  document.querySelector('h1').textContent = t('title');
  document.querySelector('h2').textContent = t('info');
  document.querySelector('#reset span').textContent = t('clear');
  $('disclaimer').textContent = t('disclaimer');
  for (const key of ['language','info','close','search','mode','area','reset','spin','plus','minus','home']) {
    $(key).setAttribute('aria-label',t(key));
  }
  for (const key of ['reset','home','plus','minus']) $(key).title = t(key);
  for (const key of ['byRegion','byModel','sourcesTitle','schedule','navigation','coverage','markers','cities','credits']) {
    $(key).textContent = t(key);
  }
  $('search').placeholder = `${t('search')}…`;
  $('mode').options[0].text = t('allModes');
  $('area').options[0].text = t('allAreas');
  $('scope').textContent = t('overview');
  $('status').textContent = status ? t(status) : '';
}

const language = $('language');
const saved = new URL(location.href).searchParams.get('lang');
if ([...language.options].some(option => option.value === saved)) language.value = saved;
language.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set('lang',language.value);
  history.replaceState(null,'',url);
  translate();
};
translate();
const setCostCatalog = setupCosts();

async function load(file) {
  const result = file === 'models'
    ? await fetch('./models.json?schema=2', {cache:'no-cache'})
    : await fetch(`./${file}.json`);
  if (!result.ok) throw Error(`${file}: ${result.status}`);
  return result.json();
}

async function start() {
  const [{catalog, date, source, claudeDate, claudeSource}, locations, world] = await Promise.all(
    ['models', 'regions', 'world'].map(load)
  );
  $('source').href = source;
  setCostCatalog(catalog);
  for (const key of Object.keys(catalog)) $('mode').add(new Option(key, key));
  const legend = document.querySelector('.legend');
  for (const [name, {tone}] of Object.entries({...areas, unmatched: {tone:'#7389a0'}})) {
    const item = document.createElement('span');
    item.style.setProperty('--tone',tone);
    item.dataset.key = name;
    item.append(document.createElement('i'),t(name));
    legend.append(item);
  }
  for (const area in areas) $('area').add(new Option(area, area));
  const regions = Object.entries(locations).map(([id, [name, code, area, lat, lon]]) =>
    ({id, name, code, area, lat, lon}));
  let selected, country, model, showModels = false, globe;

  function translateCatalog() {
    const format = value => new Date(value).toLocaleDateString(language.value,{timeZone:'UTC',dateStyle:'medium'});
    for (const [id, link, label, value, url] of [
      ['azureDate','azureSource','Azure',date,source],
      ['claudeDate','partnerSource','Claude',claudeDate,claudeSource]
    ]) {
      const updated = `${t('updated')} ${format(value)}`;
      $(id).href = $(link).href = url;
      $(id).textContent = `${label}: ${format(value)} ↗`;
      $(id).title = `Microsoft Learn · ${updated}`;
      const stamp = document.createElement('small');
      stamp.textContent = updated;
      $(link).replaceChildren(`${t(link)} ↗`,stamp);
    }
    $('sources').hidden = false;
    for (const option of $('area').options) if (option.value) option.text = t(option.value);
    for (const item of legend.children) item.lastChild.textContent = t(item.dataset.key);
    for (const region of regions) region.country = countryName(region.code);
    globe?.translate();
    render();
  }

  function chooseRegion(region) {
    selected = region;
    country = null;
    showModels = true;
    globe?.focus(region.lat, region.lon, 1.65);
    render();
  }

  function chooseCountry(code, name, lat, lon) {
    country = {code, name};
    selected = model = null;
    showModels = false;
    $('area').value = '';
    globe.focus(lat, lon, 1.32);
    render();
  }

  function overview() {
    selected = country = model = null;
    const area = $('area').value;
    if (area) globe?.focus(...areas[area].center, 1.15);
    else globe?.focus(18, -32, 1);
    render();
  }

  function row(title, detail, number, action, region) {
    const button = document.createElement('button');
    button.className = 'row';
    if (region) {
      const badge = document.createElement('i');
      badge.textContent = region.code;
      badge.style.setProperty('--tone', areas[region.area].tone);
      button.append(badge);
    }
    const label = document.createElement('span');
    label.textContent = title;
    const sub = document.createElement('small');
    sub.textContent = detail;
    label.append(sub);
    const count = document.createElement('b');
    count.textContent = number;
    button.append(label, count);
    button.onclick = action;
    $('rows').append(button);
  }

  function render() {
    const query = normalize($('search').value);
    const area = $('area').value;
    const matches = new Map();
    for (const region of regions) {
      region.models = new Map();
      if ((area && region.area !== area) || (country && country.code !== region.code)
          || (selected && selected !== region)) continue;
      for (const [mode, entries] of Object.entries(catalog)) {
        if ($('mode').value && mode !== $('mode').value) continue;
        for (const [name, versions] of Object.entries(entries)) {
          if (model && name !== model) continue;
          const searchable = name.startsWith('claude-') ? `Anthropic ${name}` : name;
          for (const [version, ids] of Object.entries(versions)) {
            if (!ids.includes(region.id) || !normalize(`${searchable} ${version}`).includes(query)) continue;
            if (!region.models.has(name)) region.models.set(name, new Set());
            region.models.get(name).add(version);
          }
        }
      }
      for (const [name, versions] of region.models) {
        if (!matches.has(name)) matches.set(name, {count: 0, versions: new Set()});
        const entry = matches.get(name);
        entry.count++;
        for (const version of versions) entry.versions.add(version);
      }
    }
    const active = regions.filter(r => r.models.size);
    const claudeSearch = /^(claude|anthropic)/.test(query) || model?.startsWith('claude-');
    const onlyClaude = matches.size && [...matches.keys()].every(name => name.startsWith('claude-'));
    $('source').href = claudeSearch || onlyClaude ? claudeSource : source;
    const countries = new Set(active.map(r => r.code));
    $('metrics').innerHTML = `<b>${matches.size}</b> ${t(matches.size === 1 ? 'model' : 'models')}
      <b>${active.length}</b> ${t(active.length === 1 ? 'region' : 'regions')}
      <b>${countries.size}</b> ${t(countries.size === 1 ? 'country' : 'countries')}`;
    const place = country && countryName(country.code,country.name);
    $('scope').textContent = selected?.name || place || t(area || 'overview');
    $('byRegion').setAttribute('aria-pressed', !showModels);
    $('byModel').setAttribute('aria-pressed', showModels);
    $('column').textContent = t(showModels ? 'version' : 'azureRegion');
    $('count').textContent = t(showModels ? 'byRegion' : 'byModel');
    const selection = selected?.name || place || model;
    $('back').hidden = !selection;
    $('back').textContent = `← ${selection} · ${t('back')}`;
    $('rows').replaceChildren();
    $('rows').scrollTop = 0;
    if (showModels) {
      for (const [name, entry] of [...matches].sort(([a], [b]) => a.localeCompare(b))) {
        row(name, [...entry.versions].join(' · '), entry.count, () => {
          globe?.pause();
          model = name;
          country = selected = null;
          showModels = false;
          globe?.focus(...(areas[area]?.center || [18, -32]), 1);
          render();
        });
      }
    } else {
      active.sort((a,b) => b.models.size - a.models.size || a.name.localeCompare(b.name));
      for (const r of active) row(r.name, r.country, r.models.size, () => chooseRegion(r), r);
    }
    if (!active.length) $('rows').innerHTML = `<p>${t('empty')}</p>`;
    globe?.update(countries, country?.code || selected?.code);
  }

  $('search').oninput = () => { model = null; render(); };
  $('mode').onchange = render;
  $('area').onchange = $('back').onclick = overview;
  $('byRegion').onclick = () => { showModels = false; if (selected) overview(); else render(); };
  $('byModel').onclick = () => { showModels = true; if (model) overview(); else render(); };
  document.querySelector('form').onsubmit = event => event.preventDefault();
  document.querySelector('form').onreset = () => {
    showModels = false;
    requestAnimationFrame(overview);
  };
  document.onkeydown = event => {
    if (event.key === '/' && !dialog.open && event.target.tagName !== 'INPUT') {
      event.preventDefault();
      ($('atlas').hidden ? $('priceSearch') : $('search')).focus();
    }
  };
  language.addEventListener('change',translateCatalog);
  translateCatalog();
  try {
    globe = createGlobe($('map'), world, regions, chooseRegion, chooseCountry);
    $('plus').onclick = () => globe.zoom(1.25);
    $('minus').onclick = () => globe.zoom(.8);
    $('home').onclick = () => { $('area').value = ''; overview(); };
    status = '';
    $('status').textContent = '';
    render();
  } catch (error) {
    console.error(error);
    $('tools').hidden = true;
    status = 'unavailable';
    $('status').textContent = t(status);
  }
}

start().catch(error => {
  console.error(error);
  status = 'error';
  $('status').textContent = t(status);
});
