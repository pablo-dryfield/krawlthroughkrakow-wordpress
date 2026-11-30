"""Production form preservation contracts; no mail, hosting or WordPress changes."""
import copy, importlib.util, unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location('production_candidate',Path(__file__).resolve().parents[1]/'build-production-seo-candidate.py')
m=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(m)

class ProductionCandidateTests(unittest.TestCase):
    def setUp(self):
        self.new={'key':'contact','route':'/contact/','post_id':12,'title':'Reviewed headline','description':'Reviewed SEO','schema':[{'@type':'WebPage'}],'forms':[{'fields':['new-field']}]}
        self.old={**self.new,'title':'Old headline','description':'','forms':[{'fields':['original-field']}],'schema':[]}
        self.body=b'<main><h1>Reviewed $120 words</h1><form data-ktk-owned-enquiry="true"><input name="new-field"></form><footer>2026 &amp; original layout</footer></main>'
        self.production=b'<main>Old text<form method="post" action="__KTK_CONTACT_ACTION__"><input name="original-field" value="__KTK_FORM_NONCE_0__"></form></main>'
    def compile(self,**changes):
        args={'candidate':self.body,'original':self.production,'new_definition':m.encode_definition(self.new),'old_definition':m.encode_definition(self.old),'key':'contact'};args.update(changes);return m.preserve_form(**args)
    def test_only_complete_form_and_form_definition_return_to_production(self):
        body,page=self.compile();new_form=m.FORM.search(self.body.decode()).group();old_form=m.FORM.search(self.production.decode()).group()
        self.assertEqual(body.decode(),self.body.decode().replace(new_form,old_form));data=m.definition(page);expected={**self.new,'forms':self.old['forms']};self.assertEqual(data,expected)
        self.assertEqual(body.decode().replace(old_form,new_form),self.body.decode());self.assertNotIn(b'new-field',body);self.assertIn(b'__KTK_FORM_NONCE_0__',body)
    def test_quoted_text_round_trips_as_inert_json_without_php_evaluation(self):
        value={**self.new,'description':"Guest's choice \\ $120 </script> — Żółć"};self.assertEqual(m.definition(m.encode_definition(value)),value)
        with self.assertRaises((ValueError,TypeError)):m.definition(b"<?php system('unsafe');")
    def test_ambiguous_missing_nested_or_unbalanced_forms_refuse(self):
        for value in [b'<main>No form</main>',self.body+self.body,b'<form><form></form></form>',self.body+b'</form>']:
            for field in ('candidate','original'):
                with self.subTest(field=field,value=value),self.assertRaises(ValueError):self.compile(**{field:value})
    def test_unknown_form_and_changed_page_identity_refuse(self):
        with self.assertRaises(ValueError):self.compile(key='checkout')
        for field in ('key','route','post_id'):
            altered=copy.deepcopy(self.old);altered[field]='different'
            with self.subTest(field=field),self.assertRaises(ValueError):self.compile(old_definition=m.encode_definition(altered))
    def test_existing_real_compiled_definitions_round_trip_without_field_drift(self):
        root=Path(__file__).resolve().parents[2]/'staging/wp-content/mu-plugins/ktk-code-pages-assets/pages'
        for key in m.KEYS:
            data=m.definition((root/(key+'.php')).read_bytes());self.assertEqual(data['key'],key);self.assertEqual(m.definition(m.encode_definition(data)),data)
    def test_svg_environment_variant_is_exact_and_rejects_ambiguous_routes(self):
        path=Path(__file__).resolve().parents[2]/'staging/wp-content/mu-plugins/ktk-homepage-assets/svg-delivery.php';original=path.read_bytes();value=m.production_svg_dispatcher(original);self.assertNotEqual(value,original);self.assertEqual(value.replace(b'~^/wp-content/',b'~^/staging/wp-content/'),original)
        for invalid in [b'no matching route',original+original,value]:
            with self.assertRaises(ValueError):m.production_svg_dispatcher(invalid)
    def test_existing_form_runtime_is_preserved_without_reverting_navigation(self):
        before=b"const old=true;\n  document.querySelectorAll('form[data-ktk-form]').forEach(form=>{\n oldForm();\n  });\n})();\n";after=b"const reviewed=true;\n  document.querySelectorAll('form[data-ktk-form]').forEach((form,i)=>{\n newForm();\n  });\n})();\n/* progressive navigation retained */\n";result=m.preserve_production_form_runtime(after,before);self.assertEqual(result,after.replace(b'forEach((form,i)=>{\n newForm();',b'forEach(form=>{\n oldForm();'))
        for invalid in [b'no initializer',before+before,before.replace(b'})();',b'missing closure')]:
            with self.assertRaises(ValueError):m.preserve_production_form_runtime(after,invalid)

if __name__=='__main__':unittest.main()
