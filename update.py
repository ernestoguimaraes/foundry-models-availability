"""Refresh the static catalog from Microsoft Learn (requires beautifulsoup4)."""
import json
from pathlib import Path
from urllib.request import urlopen

from bs4 import BeautifulSoup

URL = ("https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/"
       "models-sold-directly-by-azure-region-availability?tabs=az-americas&pivots=standard")
root = Path(__file__).parent
target = root / "models.json"
with urlopen(URL, timeout=60) as response:
    page = BeautifulSoup(response.read(), "html.parser", from_encoding="utf-8")
regions = json.loads((root / "regions.json").read_text(encoding="utf8"))
catalog = {}
for table in page.select("main table"):
    model, version, *columns = [c.get_text(strip=True) for c in table.tr.select("th")]
    if (model, version) != ("Model", "Version") or not set(columns) <= regions.keys():
        raise ValueError(f"Unexpected region headers: {table.tr}")
    mode = table.find_previous(["h2", "h3"]).get_text(strip=True)
    if "Flex processing" in table.find_previous(["h3", "h4", "h5"]).text:
        mode = "Global Standard · Flex (preview)"
    for row in table.select("tbody tr"):
        name, version, *cells = [c.get_text(strip=True) for c in row.select("td")]
        for region, cell in zip(columns, cells, strict=True):
            if cell not in ("✅", "-"):
                raise ValueError(f"Unknown availability: {cell}")
            if cell == "✅":
                versions = catalog.setdefault(mode, {}).setdefault(name, {})
                versions.setdefault(version, set()).add(region)
previous = json.loads(target.read_text(encoding="utf8"))
if not catalog or not previous["catalog"].keys() <= catalog.keys():
    raise ValueError("Missing deployment tables; keeping the last published catalog")
data = dict(source=URL, date=page.select_one('meta[name="ms.date"]')["content"][:10], catalog=catalog)
if data["date"] < previous["date"]:
    raise ValueError("Documentation is older than the published catalog")
target.write_text(json.dumps(data, default=sorted, ensure_ascii=False), encoding="utf8")
