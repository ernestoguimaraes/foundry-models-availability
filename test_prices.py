import unittest

from prices import collect


class PriceTests(unittest.TestCase):
    def meter(self, name, price, unit="1K"):
        return dict(productName="Azure OpenAI", armRegionName="eastus2", currencyCode="USD",
                    type="Consumption", tierMinimumUnits=0, effectiveStartDate="2026-01-01",
                    meterName=name + " Tokens", retailPrice=price, unitOfMeasure=unit, meterId=name)

    def rates(self, *rows):
        catalog = {"gpt-4.1": {"2025-04-14": ["eastus2"]},
                   "gpt-4o": {"2024-11-20": ["eastus2"], "2024-08-06": ["westus"]}}
        return collect(rows, catalog, "2026-12-14")

    def test_units_and_effective_dates(self):
        entry = self.meter("gpt 4.1 Inp glbl", .002)
        result = self.rates(entry, dict(entry, effectiveStartDate="2027-01-01", retailPrice=9),
                            self.meter("gpt 4.1 Outp glbl 1M", 8, "1M"))
        self.assertEqual(result["gpt-4.1"]["input"]["usd"], 2)
        self.assertEqual(result["gpt-4.1"]["output"]["usd"], 8)

    def test_incompatible_pairs(self):
        for stem in ["gpt 4.1 Cd Inp glbl", "gpt 4.1 Inp Dz", "gpt 4.1 LongCo Inp Gl",
                     "gpt 4.1 ShortCo Inp Gl", "gpt 4.1 Inp Batch glbl"]:
            with self.subTest(stem=stem):
                self.assertFalse(self.rates(self.meter(stem, .001), self.meter("gpt 4.1 Outp Gl", .008)))
        self.assertFalse(self.rates(self.meter("gpt 4o 0806 Inp Gl", .001),
                                    self.meter("gpt 4o 1120 Outp Gl", .01)))

    def test_conflicts_fail_closed(self):
        with self.assertRaises(ValueError):
            self.rates(self.meter("gpt 4.1 Inp Gl", .002), self.meter("gpt 4.1 Inp Gl", .003))
