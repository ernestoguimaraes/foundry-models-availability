const messages = {
  availability: ['Disponibilidade','Availability','Disponibilidad'],
  pricing: ['Custos','Costs','Costos'],
  costTitle: ['Estimativa de custo por modelo','Estimated cost by model','Costo estimado por modelo'],
  inputLabel: ['Tokens de entrada','Input tokens','Tokens de entrada'],
  outputLabel: ['Tokens de saída','Output tokens','Tokens de salida'],
  findModel: ['Buscar modelo','Search models','Buscar modelo'],
  pickModel: ['Modelo','Model','Modelo'],
  clearCosts: ['Limpar tudo','Clear all','Limpiar todo'],
  priceRule: [
    'Exibimos {priced} de {eligible} modelos disponíveis em Global Standard no East US 2. Só entram modelos com tarifas de texto de entrada e saída identificadas na API do Azure.',
    'Showing {priced} of {eligible} Global Standard models available in East US 2. Only models with identified input and output text rates in the Azure API are included.',
    'Mostramos {priced} de {eligible} modelos disponibles en Global Standard en East US 2. Solo se incluyen modelos con tarifas de texto de entrada y salida identificadas en la API de Azure.'],
  outsideScope: ['Fora de Global Standard em East US 2.','Outside Global Standard in East US 2.','Fuera de Global Standard en East US 2.'],
  missingPair: ['Sem par de tarifas de texto identificado na API.','No matching pair of text rates found in the API.','Sin par de tarifas de texto identificado en la API.'],
  chartTitle: ['Custo estimado · USD','Estimated cost · USD','Costo estimado · USD'],
  inKey: ['Entrada','Input','Entrada'],
  outKey: ['Saída','Output','Salida'],
  compareTitle: ['Comparação','Comparison','Comparación'],
  selectHint: ['Clique em uma barra ou escolha um modelo na lista para ver o cálculo. Selecione até dois para comparar.',
    'Click a bar or pick a model from the list to see the calculation. Select up to two to compare.',
    'Haz clic en una barra o elige un modelo de la lista para ver el cálculo. Selecciona hasta dos para comparar.'],
  limit: ['Use os seletores A e B para trocar um dos modelos.','Use the A and B selectors to replace a model.','Usa los selectores A y B para cambiar un modelo.'],
  remove: ['Remover','Remove','Quitar'],
  difference: ['Diferença estimada','Estimated difference','Diferencia estimada'],
  perMillion: ['USD por 1 milhão de tokens','USD per 1 million tokens','USD por 1 millón de tokens'],
  invalidTokens: ['Informe quantidades inteiras de tokens iguais ou superiores a zero.','Enter nonnegative whole token counts.','Introduce cantidades enteras de tokens iguales o superiores a cero.'],
  noRates: ['Nenhum modelo com preços de entrada e saída para essa busca.','No models with both input and output prices match this search.','No hay modelos con precios de entrada y salida para esta búsqueda.'],
  priceError: ['Não foi possível carregar os preços. Recarregue a página.','Could not load prices. Reload the page.','No se pudieron cargar los precios. Vuelve a cargar la página.'],
  syncing: ['Carregando preços…','Loading prices…','Cargando precios…'],
  synced: ['Coleta','Retrieved','Consulta'],
  meters: ['Medidores do Azure','Azure meters','Medidores de Azure'],
  estimateNote: ['Texto sem cache · Contexto curto quando aplicável · Sem impostos ou descontos',
    'Uncached text · Short context where applicable · Excludes taxes and discounts',
    'Texto sin caché · Contexto corto cuando corresponda · Sin impuestos ni descuentos'],
  priceInfo: [
    'O mesmo fluxo diário consulta a Azure Retail Prices REST API. A estimativa soma os custos de entrada e saída em USD para o volume total informado, não para uma única solicitação. Só entram modelos com os dois preços de texto identificados em Global Standard, East US 2. Contexto longo, cache, lote e tarifas negociadas não estão incluídos.',
    'The same daily workflow queries the Azure Retail Prices REST API. The estimate adds input and output costs in USD for aggregate usage, not a single request. Only models with both text rates identified in Global Standard, East US 2 are included. Long context, caching, batch and negotiated rates are excluded.',
    'El mismo flujo diario consulta Azure Retail Prices REST API. La estimación suma los costos de entrada y salida en USD para el volumen total, no para una sola solicitud. Solo se incluyen modelos con ambas tarifas de texto identificadas en Global Standard, East US 2. Se excluyen el contexto largo, la caché, los lotes y los precios negociados.'],
  language: ['Idioma', 'Language', 'Idioma'],
  title: ['Disponibilidade de modelos', 'Model availability', 'Disponibilidad de modelos'],
  info: ['Sobre os dados', 'About the data', 'Sobre los datos'],
  close: ['Fechar', 'Close', 'Cerrar'],
  search: ['Buscar modelo ou versão', 'Search by model or version', 'Buscar modelo o versión'],
  mode: ['Tipo de implantação', 'Deployment type', 'Tipo de implementación'],
  allModes: ['Todas as implantações', 'All deployments', 'Todas las implementaciones'],
  area: ['Área geográfica', 'Geography', 'Área geográfica'],
  allAreas: ['Todas as geografias', 'All geographies', 'Todas las áreas geográficas'],
  reset: ['Limpar filtros', 'Clear filters', 'Borrar filtros'],
  clear: ['Limpar', 'Clear', 'Borrar'],
  overview: ['Visão global', 'Global view', 'Vista global'],
  spin: ['Rotação automática', 'Auto-rotation', 'Rotación automática'],
  pause: ['Pausar rotação', 'Pause rotation', 'Pausar rotación'],
  resume: ['Retomar rotação', 'Resume rotation', 'Reanudar rotación'],
  plus: ['Aproximar', 'Zoom in', 'Acercar'],
  minus: ['Afastar', 'Zoom out', 'Alejar'],
  home: ['Restaurar visão global', 'Restore global view', 'Restablecer vista global'],
  loading: ['Carregando globo…', 'Loading globe…', 'Cargando el globo…'],
  globe: ['Globo de regiões Azure. Use a lista para navegar pelo teclado.',
    'Azure regions globe. Use the list for keyboard navigation.',
    'Globo de regiones de Azure. Usa la lista para navegar con el teclado.'],
  unavailable: ['Globo indisponível. Ative o WebGL 2 ou consulte a lista.',
    'Globe unavailable. Enable WebGL 2 or use the list.',
    'Globo no disponible. Activa WebGL 2 o consulta la lista.'],
  error: ['Erro ao carregar o catálogo. Recarregue a página.',
    'Could not load the catalog. Reload the page.',
    'No se pudo cargar el catálogo. Vuelve a cargar la página.'],
  'Américas': ['Américas', 'Americas', 'Américas'],
  'Europa': ['Europa', 'Europe', 'Europa'],
  'Ásia-Pacífico': ['Ásia-Pacífico', 'Asia Pacific', 'Asia-Pacífico'],
  'África e Oriente Médio': ['África e Oriente Médio', 'Africa and Middle East', 'África y Oriente Medio'],
  unmatched: ['Sem correspondência', 'No match', 'Sin coincidencias'],
  model: ['modelo', 'model', 'modelo'],
  models: ['modelos', 'models', 'modelos'],
  region: ['região', 'region', 'región'],
  regions: ['regiões', 'regions', 'regiones'],
  country: ['país', 'country', 'país'],
  countries: ['países', 'countries', 'países'],
  byRegion: ['Regiões', 'Regions', 'Regiones'],
  byModel: ['Modelos', 'Models', 'Modelos'],
  version: ['Modelo / versão', 'Model / version', 'Modelo / versión'],
  azureRegion: ['Região Azure', 'Azure region', 'Región de Azure'],
  back: ['Voltar', 'Back', 'Volver'],
  empty: ['Nenhuma região encontrada. Altere os filtros ou limpe a seleção.',
    'No regions found. Change the filters or clear the selection.',
    'No se encontraron regiones. Cambia los filtros o borra la selección.'],
  updated: ['Fonte atualizada em', 'Source updated on', 'Fuente actualizada el'],
  sourcesTitle: ['Fontes do Microsoft Learn', 'Microsoft Learn sources', 'Fuentes de Microsoft Learn'],
  azureSource: ['Disponibilidade regional dos modelos vendidos pelo Azure',
    'Regional availability of models sold by Azure', 'Disponibilidad regional de los modelos vendidos por Azure'],
  partnerSource: ['Modelos de parceiros e da comunidade: Claude por tipo de implantação',
    'Partner and community models: Claude by deployment type',
    'Modelos de asociados y de la comunidad: Claude por tipo de implementación'],
  disclaimer: ['Disponibilidade documentada · Não indica cota em tempo real',
    'Documented availability · Does not show real-time quota',
    'Disponibilidad documentada · No indica la cuota en tiempo real'],
  schedule: [
    'consulta o Microsoft Learn diariamente às 03h17 (Brasília) e publica o catálogo quando há mudanças. A data exibida é a da documentação.',
    'checks Microsoft Learn daily at 06:17 UTC and publishes the catalog when it changes. The date shown is the documentation date.',
    'consulta Microsoft Learn a diario a las 06:17 UTC y publica el catálogo si hay cambios. La fecha indicada corresponde a la documentación.'],
  navigation: [
    'Arraste para girar e clique para explorar. A rotação pausa ao selecionar um modelo ou pressionar Ⅱ. Use ▶ para retomar.',
    'Drag to rotate and click to explore. Select a model or press Ⅱ to pause rotation. Press ▶ to resume.',
    'Arrastra para girar y haz clic para explorar. Selecciona un modelo o pulsa Ⅱ para pausar la rotación. Pulsa ▶ para reanudarla.'],
  coverage: [
    'O mapa mostra regiões de implantação de modelos vendidos pelo Azure e do Claude da Anthropic, não o local de processamento. O Claude exige uma assinatura paga elegível e uma conta de cobrança em um país ou região atendido pela Anthropic. A capacidade e as cotas podem variar.',
    'The map shows deployment regions for models sold by Azure and Anthropic Claude, not processing locations. Claude requires an eligible paid subscription and a billing account in a country or region supported by Anthropic. Capacity and quotas may vary.',
    'El mapa muestra las regiones de implementación de modelos vendidos por Azure y de Claude de Anthropic, no el lugar de procesamiento. Claude requiere una suscripción de pago apta y una cuenta de facturación en un país o región admitido por Anthropic. La capacidad y las cuotas pueden variar.'],
  cities: [
    'Aproxime o globo para ver as cidades. As miniaturas são referências culturais, não locais de datacenters. Clique em uma delas para explorar a região Azure associada.',
    'Zoom in to see cities. Miniatures are cultural landmarks, not data center locations. Select one to explore its associated Azure region.',
    'Acerca el globo para ver las ciudades. Las miniaturas son referencias culturales, no ubicaciones de centros de datos. Selecciona una para explorar la región de Azure asociada.'],
  markers: [
    'Cada ponto representa uma região aproximada. Um país fica destacado quando ao menos uma região atende aos filtros. As contagens agrupam versões do mesmo modelo. Selecione uma região para consultar as versões.',
    'Each dot marks an approximate region location. Countries are highlighted when at least one region matches the filters. Counts group versions of the same model. Select a region to see versions.',
    'Cada punto indica la ubicación aproximada de una región. Un país se destaca cuando al menos una región coincide con los filtros. Los recuentos agrupan las versiones del mismo modelo. Selecciona una región para ver las versiones.'],
  credits: [
    'Fonte: Microsoft Learn (CC BY 4.0), dados reorganizados. Limites: Natural Earth (domínio público). Visualização: Three.js.',
    'Source: Microsoft Learn (CC BY 4.0), reorganized data. Boundaries: Natural Earth (public domain). Visualization: Three.js.',
    'Fuente: Microsoft Learn (CC BY 4.0), datos reorganizados. Límites: Natural Earth (dominio público). Visualización: Three.js.']
};

const languages = ['pt-BR', 'en-US', 'es-ES'];
let index = 0;
let names;

export function setLanguage(locale) {
  index = languages.indexOf(locale);
  document.documentElement.lang = locale;
  names = new Intl.DisplayNames(locale, {type:'region', fallback:'none'});
}

export const t = key => messages[key][index];
export function countryName(code, fallback) {
  if (/^[A-Z]{2}$/.test(code)) return names.of(code) || fallback;
  const special = {
    'Somalilândia': ['Somalilândia', 'Somaliland', 'Somalilandia'],
    'República Turca do Chipre do Norte': ['Chipre do Norte', 'Northern Cyprus', 'Chipre del Norte'],
    'Glaciar de Siachen': ['Glaciar de Siachen', 'Siachen Glacier', 'Glaciar de Siachen']
  };
  return special[fallback]?.[index] || fallback;
}
