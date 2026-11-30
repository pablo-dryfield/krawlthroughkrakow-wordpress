"""Offline generated-content contracts for the bounded NYE corrections."""
import unittest
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'staging/wp-content/mu-plugins/ktk-code-pages-assets/content'


class Content(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = []
        self.links = []
        self.text = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag == 'a' and 'href' in attrs:
            self.links.append(attrs['href'])

    def handle_data(self, data):
        self.text.append(data)


class NyeContentTests(unittest.TestCase):
    def test_eight_contents_targets_resolve_once_and_booking_is_portable(self):
        page = Content((ASSETS / 'post-new-years-eve-in-krakow.html').read_text(encoding='utf-8'))
        for identity in ['holiday-getaway', 'christmas-traditions', 'new-years-celebrations',
                         'nye-pub-crawl', 'plan-your-getaway', 'festive-itinerary',
                         'closing-thoughts', 'book-nye']:
            self.assertEqual(page.ids.count(identity), 1)
            self.assertEqual(page.links.count('#' + identity), 1)
        self.assertFalse(any('docs.google.com/document/' in link or 'krawlthoughkrakow' in link
                             for link in page.links))
        self.assertIn('__KTK_HOME_URL__store2/nye-pub-crawl-32/#book', page.links)

    def test_owner_restored_historical_articles_match_every_approved_prose_root(self):
        recipe = json.loads((ROOT / 'tools/blog-production-copy.json').read_text(encoding='utf-8'))
        self.assertEqual(recipe['version'], '2026-11-28.production-blog-copy-1')
        for key in ['post-new-years-eve-in-krakow', 'post-krakow-new-years-eve']:
            row, = [r for r in recipe['pages'] if r['key'] == key]
            roots = ProseRoots((ASSETS / (key + '.html')).read_text(encoding='utf-8')).roots
            self.assertTrue(row['changes'])
            for change in row['changes']:
                self.assertEqual(change['mode'], 'article-html')
                actual, = roots[change['selector']]
                expected = change['expectedText']
                self.assertEqual(normalize(actual), expected, key + ' ' + change['selector'])
                # The owner selected the old article wording, not arbitrary new
                # prose or a certification of its historical operational claims.

    def test_current_event_copy_does_not_inherit_historical_city_promises(self):
        event = ''.join(Content((ASSETS / 'new-years-eve.html').read_text(encoding='utf-8')).text)
        self.assertNotIn('An enormous stage hosts', event)
        self.assertNotIn('including whisky, rum, gin, vodka, beer, and champagne', event)
        self.assertNotIn('usually between 100 and 200zl', event)


def normalize(value):
    return re.sub(r'\s+', ' ', value).strip()


class ProseRoots(HTMLParser):
    """Select only the bounded leaf-root shapes accepted by the copy recipe."""
    void = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
            'link', 'meta', 'param', 'source', 'track', 'wbr'}

    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.roots = {}
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        classes = dict(attrs).get('class', '').split()
        selector = '.entry-content' if 'entry-content' in classes else None
        if 'et_pb_text_inner' in classes:
            module = next((name for frame in reversed(self.stack) for name in frame['classes']
                           if re.fullmatch(r'et_pb_text_\d+', name)), None)
            if module:
                selector = '.' + module + ' .et_pb_text_inner'
        frame = {'tag': tag, 'classes': classes, 'selector': selector, 'text': []}
        if tag not in self.void:
            self.stack.append(frame)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.void:
            self.handle_endtag(tag)

    def handle_data(self, data):
        for frame in self.stack:
            if frame['selector']:
                frame['text'].append(data)

    def handle_endtag(self, tag):
        position = next((i for i in range(len(self.stack) - 1, -1, -1)
                         if self.stack[i]['tag'] == tag), None)
        if position is None:
            return
        for frame in self.stack[position:]:
            if frame['selector']:
                self.roots.setdefault(frame['selector'], []).append(''.join(frame['text']))
        del self.stack[position:]


if __name__ == '__main__':
    unittest.main()
