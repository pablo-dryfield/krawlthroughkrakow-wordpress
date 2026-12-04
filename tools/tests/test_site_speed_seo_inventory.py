import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('site_inventory', Path(__file__).parents[1] / 'site-speed-seo-inventory.py')
inventory = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inventory)


class InventoryContracts(unittest.TestCase):
    def test_only_canonical_public_reads(self):
        for path in ['/', '/new-years-eve/', '/store/', '/store2/pub-crawl-28/', '/sitemap-ktk.xml', '/wp-json/ktk-storefront/v1/products']:
            self.assertEqual(inventory.public_url(inventory.ORIGIN + path), inventory.ORIGIN + path)
        for url in ['http://krawlthroughkrakow.com/', 'https://other.invalid/', 'https://user:secret@krawlthroughkrakow.com/',
                    inventory.ORIGIN + '/staging/', inventory.ORIGIN + '/wp-admin/admin-ajax.php', inventory.ORIGIN + '/store2/checkout/',
                    inventory.ORIGIN + '/?action=delete', inventory.ORIGIN + '/#booking', inventory.ORIGIN + '/wp-json/unknown/delete']:
            with self.assertRaises(ValueError): inventory.public_url(url)

    def test_static_seo_facts_are_serializable_without_parser_internals(self):
        facts = inventory.Facts()
        facts.feed('<title>NYE &amp; Krakow</title><meta name="description" content="Description"><meta name="robots" content="index,follow">'
                   '<link rel="canonical" href="https://krawlthroughkrakow.com/new-years-eve/"><h1>New <span>Year</span></h1>'
                   '<img src="photo.webp" width="640" height="427" alt="Party"><form></form><script type="application/ld+json">{"@type":"Event"}</script>')
        self.assertEqual(facts.title, ['NYE & Krakow'])
        self.assertEqual(facts.headings, [{'tag': 'h1', 'text': 'New Year'}])
        self.assertEqual(facts.forms, 1)
        self.assertTrue(facts.schemas[0]['validJSON'])
        self.assertEqual(facts.images[0]['width'], '640')
        json.dumps({k: getattr(facts, k) for k in ['title', 'headings', 'descriptions', 'canonicals', 'robots', 'images', 'forms', 'schemas']})

    def test_invalid_schema_is_recorded_not_silently_accepted(self):
        facts = inventory.Facts()
        facts.feed('<script type="application/ld+json">not JSON</script>')
        self.assertEqual(facts.schemas, [{'validJSON': False}])


if __name__ == '__main__': unittest.main()
