# Foundry Atlas

[Explore the live atlas](https://ernestoguimaraes.github.io/foundry-models-availability/?lang=en-US)

Foundry Atlas is an interactive Three.js globe for finding where you can deploy Microsoft Foundry models. Search by model or version, compare deployment types, or select an Azure region to see its catalog. The interface is available in English, Portuguese, and Spanish.

![Foundry Atlas running on GitHub Pages, with a globe showing Azure regions and city landmarks alongside a list of model counts by region](docs/atlas.png)

## Explore availability

Try searching for `Claude`, then switch between **Global Standard** and **Data Zone Standard**. The globe, counts, and region list update together. Open **Models** and select a model to see which regions support it, or select a region to see the available versions.

Each dot represents an approximate Azure region. A country is highlighted when at least one of its regions matches the filters. Counts group versions of the same model. Zoom in to see city names and select a 3D landmark to explore its associated region. The landmarks are cultural references, not data center locations.

**The atlas shows documented deployment availability.** It does not report live capacity, subscription quotas, purchase eligibility, or where a request will be processed. For Claude, eligibility also depends on your subscription and billing country or region.

## Estimate token costs

Open [Costs](https://ernestoguimaraes.github.io/foundry-models-availability/?lang=en-US#costs) and use the sliders for preset volumes or type exact input and output token counts. Search by model, then click a bar or use the A/B selectors to compare or replace models. Selected models stay above the search results on the same scale. **Clear all** removes both selections, clears the search and zeros both counts. Expand **Azure meters** to inspect the source meters and effective dates.

![Cost estimates and a comparison of two models](docs/costs.png)

The [Azure Retail Prices REST API](https://learn.microsoft.com/en-us/rest/api/cost-management/retail-prices/azure-retail-prices) supplies USD consumption rates for **Global Standard in East US 2**. [prices.py](prices.py) follows pagination, matches global text meters to the availability catalog and converts 1K and 1M rates to USD per million tokens. For dated meters the latest complete matching version is shown. The estimate is `(input tokens × input rate + output tokens × output rate) / 1,000,000`.

These are retail estimates, not quotes. They exclude taxes, negotiated discounts, cached input, batch, long context and non-text charges. Short-context rates apply where metered separately. Missing pairs (including Claude in the initial snapshot) are omitted, never treated as free. Token counts stay in the browser.

## Data sources

The catalog combines two sets of regional deployment tables from Microsoft Learn:

| Source | What the atlas includes |
| --- | --- |
| [Region availability for Foundry Models sold by Azure](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-sold-directly-by-azure-region-availability?tabs=az-americas&pivots=standard) | Model versions and regions for standard, provisioned, and batch deployments. Global Standard Flex is listed separately. |
| [Foundry Models from partners and community](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/models-from-partners?tabs=az-americas#region-availability-by-deployment-type) | Anthropic Claude entries from **Region availability by deployment type**, not the country lists for purchasing offers. |

The [GitHub Actions workflow](.github/workflows/catalog.yml) runs daily at **06:17 UTC (03:17 Brasília time)**. It runs [update.py](update.py) to read both sources, validate the tables, and generate [models.json](models.json). [View refresh history](https://github.com/ernestoguimaraes/foundry-models-availability/actions/workflows/catalog.yml).

The same workflow runs `python prices.py` after `python update.py` and publishes both snapshots together. The availability dates are article dates; the price date is the UTC retrieval day in [prices.json](prices.json). A new collection day updates that date even if rates are unchanged. If either step fails, neither snapshot is published.

## Run locally

The site is static HTML, CSS, and JavaScript. Three.js is bundled in the repository. No build step, API key, or Azure subscription is needed to browse the atlas.

From the repository root, start a local HTTP server:

```sh
python -m http.server 8147 --bind 127.0.0.1
```

Open [localhost:8147](http://127.0.0.1:8147/?lang=en-US) in a browser with WebGL 2 enabled. The catalog list also works without WebGL 2.

## Credits

- Microsoft Learn: regional availability data reorganized under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Natural Earth](https://www.naturalearthdata.com/): public-domain country boundaries, simplified for the globe.
- [Three.js](https://threejs.org/): 3D rendering, distributed under the [MIT license](vendor/LICENSE).
