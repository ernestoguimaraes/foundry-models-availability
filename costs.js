import { t } from './i18n.js?v=levels';

const $ = id => document.getElementById(id);
const normalize = text => text.toLowerCase().replace(/[\s._-]/g,'');
const element = (tag,text,className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};

export function estimate(rate, input, output, perTokens) {
  const incoming = input * rate.input.usd / perTokens;
  const outgoing = output * rate.output.usd / perTokens;
  return {incoming,outgoing,total:incoming+outgoing};
}

export function setupCosts() {
  const picked = ['',''];
  const pickers = [$('pickModel'),$('pickSecond')];
  const counts = [$('inputTokens'),$('outputTokens')];
  const sliders = [$('inputLevel'),$('outputLevel')];
  const levels = [0,100,500,1000,5000,10000,25000,50000,100000,250000,500000,1000000,
    2500000,5000000,10000000,25000000,50000000,100000000,500000000,1000000000];
  let eligible, catalogNames;
  let data, failed = false, money;

  function syncLevel(index) {
    const slider = sliders[index], count = counts[index].valueAsNumber;
    slider.max = levels.length - 1;
    slider.value = levels.reduce((best,n,i) =>
      Math.abs(n-count) < Math.abs(levels[best]-count) ? i : best,0);
    slider.setAttribute('aria-valuetext',levels[slider.value].toLocaleString($('language').value));
  }

  function changeView() {
    const costs = location.hash === '#costs';
    $('atlas').hidden = costs;
    $('costs').hidden = !costs;
    $('availability').setAttribute('aria-pressed',!costs);
    $('pricing').setAttribute('aria-pressed',costs);
    document.title = `Foundry Atlas — ${t(costs?'costTitle':'title')}`;
  }
  for (const button of $('views').children) {
    button.onclick = () => {
      history.replaceState(null,'',button.id === 'pricing' ? '#costs' : '#availability');
      changeView();
    };
  }
  window.addEventListener('hashchange',changeView);

  function toggle(name) {
    if (picked.includes(name)) picked[picked.indexOf(name)] = '';
    else if (picked.includes('')) picked[picked.indexOf('')] = name;
    else {
      $('costMessage').textContent = t('limit');
      return;
    }
    $('bars').scrollTop = 0;
    render();
  }

  function card(entry) {
    const {name,rate,incoming,outgoing,total} = entry;
    const panel = element('article');
    const remove = element('button','×');
    remove.setAttribute('aria-label',`${t('remove')} ${name}`);
    remove.onclick = () => toggle(name);
    panel.append(remove,element('h3',`${picked[0] === name ? 'A' : 'B'} · ${name}`),element('strong',money.format(total)));
    panel.append(element('small',`${rate.product}${rate.version ? ` · ${rate.version}` : ''}`));
    for (const [label,side,cost] of [['inKey','input',incoming],['outKey','output',outgoing]]) {
      const line = element('div',undefined,'subtotal');
      line.append(element('span',`${t(label)} · ${money.format(rate[side].usd)}/1M`),
        element('b',money.format(cost)));
      panel.append(line);
    }
    const sources = element('details');
    sources.append(element('summary',t('meters')),element('small',t('perMillion')));
    for (const side of ['input','output']) {
      const meter = rate[side];
      const link = element('a',`${meter.meter} · ${meter.since} ↗`);
      const url = new URL(data.source);
      url.searchParams.set('$filter',`meterId eq '${meter.id}'`);
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener';
      sources.append(link);
    }
    panel.append(sources);
    return panel;
  }

  function bar(entry,max) {
    const {name,incoming,outgoing,total} = entry;
    const row = element('button',undefined,'costRow');
    row.dataset.model = name;
    row.setAttribute('aria-pressed',picked.includes(name));
    row.title = `${name} · ${t('inKey')}: ${money.format(incoming)} · ${t('outKey')}: ${money.format(outgoing)}`;
    const track = element('span',undefined,'track');
    const fill = element('span',undefined,'fill');
    fill.style.width = `${max ? total/max*100 : 0}%`;
    const input = element('span');
    input.style.width = `${total ? incoming/total*100 : 0}%`;
    fill.append(input);
    track.append(fill);
    row.append(element('span',name),track,element('b',money.format(total)));
    row.onclick = () => {
      toggle(name);
      const target = [...$('bars').children].find(node => node.dataset.model === name);
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest'});
    };
    return row;
  }

  function render() {
    const bars = $('bars'), details = $('details');
    const scroll = bars.scrollTop;
    bars.replaceChildren();
    details.replaceChildren();
    $('slots').textContent = `${picked.filter(Boolean).length} / 2`;
    pickers.forEach((picker,i) => {
      const slot = i ? 'B' : 'A';
      const label = `${t('pickModel')} ${slot}`;
      picker.setAttribute('aria-label',label);
      picker.replaceChildren(new Option(label,''));
      if (picked[i]) picker.add(new Option(`${slot} · ${picked[i]}`,picked[i],true,true));
      picker.disabled = true;
    });
    const invalid = counts.some(input => !input.validity.valid || !Number.isSafeInteger(input.valueAsNumber));
    const message = failed ? 'priceError' : !data ? 'syncing' : invalid ? 'invalidTokens' : '';
    $('costMessage').textContent = message ? t(message) : '';
    if (message) return;
    const query = normalize($('priceSearch').value);
    const [input,output] = counts.map(field=>field.valueAsNumber);
    const entries = Object.entries(data.rates).map(([name,rate]) =>
      ({name,rate,...estimate(rate,input,output,data.perTokens)}));
    const matches = entries.filter(item => normalize(item.name).includes(query));
    pickers.forEach((picker,i) => {
      const slot = i ? 'B' : 'A';
      for (const {name} of matches) {
        if (!picked.includes(name)) picker.add(new Option(`${slot} · ${name}`,name));
      }
      picker.disabled = picker.length === 1;
    });
    matches.sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name));
    const selected = picked.filter(Boolean).map(name=>entries.find(item=>item.name===name));
    const visible = [...selected,...matches.filter(item=>!picked.includes(item.name))];
    const max = Math.max(0,...visible.map(item=>item.total));
    for (const item of visible) bars.append(bar(item,max));
    if (!matches.length) {
      const found = catalogNames?.filter(name=>normalize(name).includes(query));
      const reason = found?.length ? t(found.some(name=>eligible.has(name)) ? 'missingPair' : 'outsideScope') : t('noRates');
      bars.append(element('p',reason));
    }
    bars.scrollTop = scroll;
    for (const item of selected) details.append(card(item));
    if (selected.length === 2) {
      const delta = Math.abs(selected[0].total-selected[1].total);
      const line = element('div',t('difference'),'delta');
      line.append(element('strong',money.format(delta)));
      details.prepend(line);
    } else {
      details.append(element('p',t('selectHint')));
    }
  }

  function translate() {
    const locale = $('language').value;
    money = new Intl.NumberFormat(locale,{style:'currency',currency:'USD',maximumFractionDigits:9});
    for (const key of ['availability','pricing','costTitle','inputLabel','outputLabel','findModel',
      'chartTitle','inKey','outKey','compareTitle','estimateNote','priceInfo','clearCosts']) {
      $(key).textContent = t(key);
    }
    sliders.forEach((_,i)=>syncLevel(i));
    if (eligible && data) $('priceRule').textContent = t('priceRule')
      .replace('{priced}',Object.keys(data.rates).length).replace('{eligible}',eligible.size);
    if (data) {
      const date = new Date(data.date).toLocaleDateString(locale,{timeZone:'UTC',dateStyle:'medium'});
      $('priceStamp').textContent = `${t('synced')}: ${date} · ${data.mode} · East US 2`;
      $('priceQuery').textContent = `Azure Retail Prices API ↗ · ${t('synced')}: ${date}`;
      $('priceQuery').href = data.source;
    }
    changeView();
    render();
  }
  pickers.forEach((picker,i) => {
    picker.onchange = () => {
      picked[i] = picker.value;
      $('bars').scrollTop = 0;
      render();
    };
  });
  $('priceSearch').oninput = () => { $('bars').scrollTop = 0; render(); };
  $('priceSearch').onkeydown = event => {
    if (event.key !== 'Enter' || !data || !event.target.value.trim()) return;
    const query = normalize(event.target.value);
    const matches = Object.keys(data.rates).filter(name=>normalize(name).includes(query));
    const name = matches.find(name=>normalize(name)===query) || (matches.length===1 && matches[0]);
    if (name && !picked.includes(name) && counts.every(field=>field.validity.valid)) toggle(name);
  };
  counts.forEach((field,i) => {
    field.oninput = () => { syncLevel(i); render(); };
    sliders[i].oninput = () => {
      field.value = levels[sliders[i].value];
      syncLevel(i);
      render();
    };
  });
  $('clearCosts').onclick = () => {
    picked.fill('');
    $('priceSearch').value = '';
    $('bars').scrollTop = 0;
    counts.forEach((field,i) => { field.value = 0; syncLevel(i); });
    render();
  };
  $('language').addEventListener('change',translate);
  translate();
  fetch('./prices.json',{cache:'no-cache'}).then(response=>{
    if (!response.ok) throw Error(`prices.json: ${response.status}`);
    return response.json();
  }).then(snapshot=>{
    if (!Object.keys(snapshot.rates).length || snapshot.currency !== 'USD' || snapshot.perTokens !== 1000000 ||
        snapshot.region !== 'eastus2' || snapshot.mode !== 'Global Standard' ||
        !Object.values(snapshot.rates).every(rate=>[rate.input,rate.output].every(m=>Number.isFinite(m.usd) && m.usd>0))) {
      throw Error('Invalid price snapshot');
    }
    data = snapshot;
    translate();
  }).catch(error=>{
    console.error(error);
    failed = true;
    render();
  });
  return catalog => {
    catalogNames = [...new Set(Object.values(catalog).flatMap(mode=>Object.keys(mode)))];
    eligible = new Set(Object.entries(catalog['Global Standard'])
      .filter(([,versions])=>Object.values(versions).some(regions=>regions.includes('eastus2')))
      .map(([name])=>name));
    translate();
  };
}
