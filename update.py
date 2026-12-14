"""Refresh the static catalog from Microsoft Learn (requires beautifulsoup4)."""
import json
from pathlib import Path
from urllib.request import urlopen

from bs4 import BeautifulSoup

BASE = "https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/"
URL = BASE + "models-sold-directly-by-azure-region-availability?tabs=az-americas&pivots=standard"
PARTNERS = BASE + "models-from-partners?tabs=az-americas"
SECTION = "region-availability-by-deployment-type"
root = Path(__file__).parent
target = root / "models.json"
regions = json.loads((root / "regions.json").read_text(encoding="utf8"))


def read_table(table, catalog, partners):
    model, version, *columns = [c.get_text(strip=True) for c in table.tr.select("th")]
    if (model, version) != ("Model", "Version") or not set(columns) <= regions.keys():
        raise ValueError(f"Unexpected region headers: {table.tr}")
    mode = table.find_previous(["h2", "h3"]).get_text(strip=True)
    if mode.casefold() == "global standard":
        mode = "Global Standard"
    if "Flex processing" in table.find_previous(["h3", "h4", "h5"]).text:
        mode = "Global Standard · Flex (preview)"
    for row in table.select("tbody tr"):
        name, version, *cells = [c.get_text(strip=True) for c in row.select("td")]
        if partners and not name.lower().startswith("claude-"):
            continue
        for region, cell in zip(columns, cells, strict=True):
            if cell not in ("✅", "-"):
                raise ValueError(f"Unknown availability: {cell}")
            if cell == "✅":
                versions = catalog.setdefault(mode, {}).setdefault(name, {})
                versions.setdefault(version, set()).add(region)


def collect(url, previous_date, required_modes):
    with urlopen(url, timeout=60) as response:
        page = BeautifulSoup(response.read(), "html.parser", from_encoding="utf-8")
    date = page.select_one('meta[name="ms.date"]')["content"][:10]
    if date < previous_date:
        raise ValueError(f"Documentation is older than the published catalog: {url}")
    catalog = {}
    for table in page.select("main table"):
        if url == PARTNERS and table.find_previous("h2").get("id") != SECTION:
            continue
        read_table(table, catalog, url == PARTNERS)
    if not catalog or not required_modes <= catalog.keys():
        raise ValueError(f"Missing deployment tables: {url}")
    return date, catalog


if __name__ == "__main__":
    previous = json.loads(target.read_text(encoding="utf8"))
    date, catalog = collect(URL, previous["date"], {
        mode for mode, entries in previous["catalog"].items()
        if any(not name.startswith("claude-") for name in entries)
    })
    claude_date, claude = collect(PARTNERS, previous.get("claudeDate", ""),
                                  {"Global Standard", "Data Zone Standard"})
    for mode, models in claude.items():
        for name, versions in models.items():
            for version, ids in versions.items():
                catalog.setdefault(mode, {}).setdefault(name, {}).setdefault(version, set()).update(ids)
    data = dict(source=URL, date=date, claudeSource=f"{PARTNERS}#{SECTION}",
                claudeDate=claude_date, catalog=catalog)
    target.write_text(json.dumps(data, default=sorted, ensure_ascii=False), encoding="utf8")
