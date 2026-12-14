"""Collect comparable, uncached Global Standard text token prices in USD."""
import json
import re
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).parent
REGION = "eastus2"
MODE = "Global Standard"
QUERY = (f"serviceName eq 'Foundry Models' and armRegionName eq '{REGION}' "
         "and priceType eq 'Consumption'")
SOURCE = "https://prices.azure.com/api/retail/prices?" + urlencode({"$filter": QUERY})
PREFIX = {
    "Azure OpenAI": "", "Azure OpenAI Reasoning": "",
    "Azure OpenAI GPT5": "gpt-", "Azure OpenAI GPT6": "gpt-",
    "Azure Deepseek Models": "deepseek-", "Azure Grok Models": "grok-",
    "Azure Mistral Models": "mistral-", "Azure Kimi": "kimi-",
    "Azure Llama Models": "", "Cohere Models": "cohere-", "MAI Models": "",
}
ALIASES = {
    "deepseek-v3.2-sp": "deepseek-v3.2-speciale",
    "llama-3.3-70b": "llama-3.3-70b-instruct",
    "llama-4-maverick-17b": "llama-4-maverick-17b-128e-instruct-fp8",
    "mistral-large-4": "mistral-large-4-latest",
    "mistral-mm3.5": "mistral-medium-3-5",
    "cohere-command-a-plus": "cohere-command-a-plus-05-2026",
    "computer-use": "computer-use-preview",
}
METER = re.compile(
    r"(.+?)(?:-(shortco|shco))?-(inp|input|inpt|outp|output|outpt|out|opt)"
    r"(?:-std)?-(?:gl|glbl|global)(?:-1m)?-tokens"
)


def fetch_pages():
    url = SOURCE
    visited = set()
    while url:
        if url in visited or urlsplit(url).hostname != "prices.azure.com" or not url.startswith("https://"):
            raise ValueError("Unexpected Retail Prices pagination link")
        visited.add(url)
        with urlopen(url, timeout=60) as response:
            page = json.load(response, parse_float=Decimal)
        if not page["Items"] or len(page["Items"]) != page["Count"]:
            raise ValueError("Incomplete Retail Prices page")
        yield from page["Items"]
        url = page["NextPageLink"]


def collect(rows, catalog, today):
    eligible = {name.lower(): name for name, versions in catalog.items()
                if any(REGION in ids for ids in versions.values())}
    pairs = {}
    for row in rows:
        product = row["productName"]
        if (product not in PREFIX or row["currencyCode"] != "USD" or row["armRegionName"] != REGION
                or row["type"] != "Consumption" or row["tierMinimumUnits"] != 0
                or row["effectiveStartDate"][:10] > today or row["retailPrice"] <= 0):
            continue
        match = METER.fullmatch(re.sub(r"[\s-]+", "-", row["meterName"].lower()))
        if not match:
            continue
        stem, short, direction = match.groups()
        prefix = PREFIX[product]
        key = stem if stem.startswith(prefix) else prefix + stem
        key = ALIASES.get(key, key)
        # A dated meter must match an actual model version in this region.
        version = ""
        if re.fullmatch(r"(gpt-4o(?:-mini)?|o[134](?:-mini)?)-\d{4}", key):
            key, suffix = key.rsplit("-", 1)
            versions = [v for v, ids in catalog.get(key, {}).items()
                        if REGION in ids and v.replace("-", "").endswith(suffix)]
            if len(versions) != 1:
                continue
            version = versions[0]
        if key not in eligible:
            continue
        name = eligible[key]
        factor = {"1K": 1000, "1M": 1}.get(row["unitOfMeasure"])
        if not factor:
            raise ValueError(f"Unexpected unit for {name}: {row['unitOfMeasure']}")
        side = "input" if direction.startswith("in") else "output"
        pair = pairs.setdefault((name, version, product, stem, bool(short)), {})
        rate = dict(usd=float(row["retailPrice"] * factor), meter=row["meterName"],
                    since=row["effectiveStartDate"][:10], id=row["meterId"])
        if side in pair and pair[side]["since"] == rate["since"] and pair[side]["usd"] != rate["usd"]:
            raise ValueError(f"Conflicting {side} rates for {name}")
        if side not in pair or pair[side]["since"] < rate["since"]:
            pair[side] = rate

    result = {}
    for (name, version, product, _, short), pair in sorted(pairs.items()):
        if len(pair) != 2:
            continue
        if name in result and result[name]["version"] == version:
            raise ValueError(f"Ambiguous meter pairs for {name}")
        # ISO dates sort chronologically; retain the latest complete version.
        result[name] = dict(product=product, version=version, short=short, **pair)
    return result


if __name__ == "__main__":
    catalog = json.loads((ROOT / "models.json").read_text(encoding="utf8"))["catalog"][MODE]
    today = datetime.now(timezone.utc).date().isoformat()
    rates = collect(fetch_pages(), catalog, today)
    target = ROOT / "prices.json"
    previous = json.loads(target.read_text(encoding="utf8")) if target.exists() else None
    if not rates or (previous and (today < previous["date"] or len(rates) < len(previous["rates"]) * .8)):
        raise ValueError("Stale or unexpectedly incomplete price snapshot; review before publishing")
    data = dict(source=SOURCE, date=today, currency="USD", perTokens=1000000,
                region=REGION, mode=MODE, rates=rates)
    target.write_text(json.dumps(data, indent=2) + "\n", encoding="utf8")
    print(f"{len(rates)} models with complete token prices")
