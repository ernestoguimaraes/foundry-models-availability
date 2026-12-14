import { areas, createGlobe } from './globe.js';

const $ = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
$('info').onclick = () => dialog.showModal();
$('close').onclick = () => dialog.close();
const latest = 'https://raw.githubusercontent.com/ernestoguimaraes/foundry-models-availability/main/models.json';
const names = new Intl.DisplayNames('pt-BR', {type: 'region'});
const normalize = text => text.toLowerCase().replace(/[\s._-]/g, '');

async function load(file) {
  const result = await fetch(`./${file}.json`);
  if (!result.ok) throw Error(`${file}: ${result.status}`);
  return result.json();
}

async function start() {
  const [snapshot, locations, world] = await Promise.all(
    ['models', 'regions', 'world'].map(load)
  );
  let catalog;
  $('source').href = snapshot.source;
  function applyCatalog(data) {
    const mode = $('mode').value;
    catalog = data.catalog;
    $('date').textContent = `Microsoft Learn · Fonte atualizada em ${data.date.split('-').reverse().join('/')}`;
    $('mode').length = 1;
    for (const key of Object.keys(catalog)) $('mode').add(new Option(key, key));
    if (Object.hasOwn(catalog,mode)) $('mode').value = mode;
  }
  applyCatalog(snapshot);
  const legend = document.querySelector('.legend');
  for (const [name, {tone}] of Object.entries({...areas, 'Sem correspondência': {tone:'#7389a0'}})) {
    const item = document.createElement('span');
    item.style.setProperty('--tone',tone);
    item.append(document.createElement('i'),name);
    legend.append(item);
  }
  for (const area in areas) $('area').add(new Option(area, area));
  const regions = Object.entries(locations).map(([id, [name, code, area, lat, lon]]) =>
    ({id, name, code, area, lat, lon, country: names.of(code)}));
  let selected, country, model, showModels = false, globe;
  $('refresh').disabled = false;
  $('refresh').onclick = async () => {
    $('refresh').disabled = true;
    $('feedback').textContent = 'Consultando a última coleta…';
    try {
      const response = await fetch(latest,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.source !== snapshot.source || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
          !data.catalog || !Object.keys(data.catalog).length ||
          !Object.values(data.catalog).every(entries => Object.values(entries).every(versions =>
            Object.values(versions).every(ids => Array.isArray(ids) && ids.every(id => Object.hasOwn(locations,id)))))) {
        throw Error('Catálogo incompatível');
      }
      const changed = JSON.stringify(data.catalog) !== JSON.stringify(catalog);
      applyCatalog(data);
      render();
      $('feedback').textContent = changed ? 'Catálogo atualizado.' : 'Catálogo já atualizado.';
    } catch (error) {
      console.error(error);
      $('feedback').textContent = 'Não foi possível atualizar. Catálogo anterior mantido.';
    } finally {
      $('refresh').disabled = false;
    }
  };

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
          for (const [version, ids] of Object.entries(versions)) {
            if (!ids.includes(region.id) || !normalize(`${name} ${version}`).includes(query)) continue;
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
    const countries = new Set(active.map(r => r.code));
    $('metrics').innerHTML = `<b>${matches.size}</b> ${matches.size === 1 ? 'modelo' : 'modelos'}
      <b>${active.length}</b> ${active.length === 1 ? 'região' : 'regiões'}
      <b>${countries.size}</b> ${countries.size === 1 ? 'país' : 'países'}`;
    $('scope').textContent = selected?.name || country?.name || area || 'Visão global';
    $('byRegion').setAttribute('aria-pressed', !showModels);
    $('byModel').setAttribute('aria-pressed', showModels);
    $('column').textContent = showModels ? 'Modelo / versão' : 'Região Azure';
    $('count').textContent = showModels ? 'Regiões' : 'Modelos';
    const selection = selected?.name || country?.name || model;
    $('back').hidden = !selection;
    $('back').textContent = `← ${selection} · Voltar`;
    $('rows').replaceChildren();
    $('rows').scrollTop = 0;
    if (showModels) {
      for (const [name, entry] of [...matches].sort(([a], [b]) => a.localeCompare(b))) {
        row(name, [...entry.versions].join(' · '), entry.count, () => {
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
    if (!active.length) $('rows').innerHTML = '<p>Nenhuma região encontrada. Altere os filtros ou limpe a seleção.</p>';
    globe?.update(countries, country?.code || selected?.code);
  }

  $('search').oninput = () => { globe?.pause(); model = null; render(); };
  $('mode').onchange = () => { globe?.pause(); render(); };
  $('byModel').addEventListener('click', () => globe?.pause());
  $('area').onchange = $('back').onclick = overview;
  $('byRegion').onclick = () => { showModels = false; if (selected) overview(); else render(); };
  $('byModel').onclick = () => { showModels = true; if (model) overview(); else render(); };
  document.querySelector('form').onsubmit = event => event.preventDefault();
  document.querySelector('form').onreset = () => {
    showModels = false;
    requestAnimationFrame(overview);
  };
  document.onkeydown = event => {
    if (event.key === '/' && !dialog.open && event.target !== $('search')) {
      event.preventDefault();
      $('search').focus();
    }
  };
  render();
  try {
    globe = createGlobe($('map'), world, regions, chooseRegion, chooseCountry);
    $('plus').onclick = () => globe.zoom(1.25);
    $('minus').onclick = () => globe.zoom(.8);
    $('home').onclick = () => { $('area').value = ''; overview(); };
    $('status').textContent = '';
    render();
  } catch (error) {
    console.error(error);
    $('tools').hidden = true;
    $('status').textContent = 'Globo indisponível. Ative o WebGL 2 ou consulte a lista.';
  }
}

start().catch(error => {
  console.error(error);
  $('status').textContent = 'Erro ao carregar o catálogo. Recarregue a página.';
});
