import { t } from './i18n.js?v=pricing';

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
  const picked = new Set();
  const picker = $('pickModel');
  const counts = [$('inputTokens'),$('outputTokens')];
  let data, failed = false, money;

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
    if (picked.has(name)) picked.delete(name);
    else if (picked.size < 2) picked.add(name);
    else {
      $('costMessage').textContent = t('limit');
      return;
    }
    render();
  }

  function card(entry) {
    const {name,rate,incoming,outgoing,total} = entry;
    const panel = element('article');
    const remove = element('button','×');
    remove.setAttribute('aria-label',`${t('remove')} ${name}`);
    remove.onclick = () => toggle(name);
    panel.append(remove,element('h3',name),element('strong',money.format(total)));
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
    row.setAttribute('aria-pressed',picked.has(name));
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
      [...$('bars').children].find(node => node.dataset.model === name)?.focus({preventScroll:true});
    };
    return row;
  }

  function render() {
    const bars = $('bars'), details = $('details');
    const scroll = bars.scrollTop;
    bars.replaceChildren();
    details.replaceChildren();
    $('slots').textContent = `${picked.size} / 2`;
    picker.replaceChildren(new Option(t('pickModel'),''));
    picker.disabled = true;
    const invalid = counts.some(input => !input.validity.valid || !Number.isSafeInteger(input.valueAsNumber));
    const message = failed ? 'priceError' : !data ? 'syncing' : invalid ? 'invalidTokens' : '';
    $('costMessage').textContent = message ? t(message) : '';
    if (message) return;
    const query = normalize($('priceSearch').value);
    const [input,output] = counts.map(field=>field.valueAsNumber);
    const entries = Object.entries(data.rates).map(([name,rate]) =>
      ({name,rate,...estimate(rate,input,output,data.perTokens)}));
    const matches = entries.filter(item => normalize(item.name).includes(query));
    for (const {name} of matches) {
      if (!picked.has(name)) picker.add(new Option(name,name));
    }
    picker.disabled = picker.length === 1 || picked.size === 2;
    matches.sort((a,b)=>b.total-a.total || a.name.localeCompare(b.name));
    for (const item of matches) bars.append(bar(item,matches[0].total));
    if (!matches.length) bars.append(element('p',t('noRates')));
    bars.scrollTop = scroll;
    const selected = [...picked].map(name=>entries.find(item=>item.name===name));
    for (const item of selected) details.append(card(item));
    if (selected.length === 2) {
      const delta = Math.abs(selected[0].total-selected[1].total);
      const line = element('div',t('difference'),'delta');
      line.append(element('strong',money.format(delta)));
      details.append(line);
    } else {
      details.append(element('p',t('selectHint')));
    }
  }

  function translate() {
    const locale = $('language').value;
    money = new Intl.NumberFormat(locale,{style:'currency',currency:'USD',maximumFractionDigits:9});
    for (const key of ['availability','pricing','costTitle','inputLabel','outputLabel','findModel',
      'chartTitle','inKey','outKey','compareTitle','estimateNote','priceInfo']) {
      $(key).textContent = t(key);
    }
    picker.setAttribute('aria-label',t('pickModel'));
    if (data) {
      const date = new Date(data.date).toLocaleDateString(locale,{timeZone:'UTC',dateStyle:'medium'});
      $('priceStamp').textContent = `${t('synced')}: ${date} · ${data.mode} · East US 2`;
      $('priceQuery').textContent = `Azure Retail Prices API ↗ · ${t('synced')}: ${date}`;
      $('priceQuery').href = data.source;
    }
    changeView();
    render();
  }
  picker.onchange = () => { if (picker.value) toggle(picker.value); };
  $('priceSearch').oninput = () => { $('bars').scrollTop = 0; render(); };
  $('priceSearch').onkeydown = event => {
    if (event.key === 'Enter' && !picker.disabled && picker.length === 2) toggle(picker.options[1].value);
  };
  for (const field of counts) field.oninput = render;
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
}
