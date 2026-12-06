"""Drop only a verified empty legacy enqueue; preserve fallback and all dependencies."""
from pathlib import Path
import json,subprocess,unittest
ROOT=Path(__file__).resolve().parents[2]

def case(**changes):
    config={'enabled':True,'ready':True,'scope':True,'home':'https://krawlthroughkrakow.com/staging/','site':'https://krawlthroughkrakow.com/staging/','path':'pub-crawl-28','uri':'/staging/store2/pub-crawl-28/','method':'GET','query':'','admin':False,'logged':False,'data':'var iubFormParams = [];','version':'3.13.8','src':'https://krawlthroughkrakow.com/staging/wp-content/plugins/iubenda-cookie-law-solution/assets/js/frontend.js','deps':['jquery'],'extra':{},'consQueued':[],'consumer':None,**changes}
    php=r'''require 'tools/tests/storefront-public-stubs.php';$c=json_decode(stream_get_contents(STDIN),true);define('KTK_FIRST_PARTY_CONSENT',$c['enabled']);define('KTK_STOREFRONT_URL','https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/');
$GLOBALS['home']=$c['home'];$GLOBALS['site']=$c['site'];$GLOBALS['query']['ktk_storefront_path']=$c['path'];$_SERVER=array('REQUEST_METHOD'=>$c['method'],'REQUEST_URI'=>$c['uri'],'QUERY_STRING'=>$c['query']);
function is_admin(){return $GLOBALS['c']['admin'];}function is_user_logged_in(){return $GLOBALS['c']['logged'];}function ktk_consent_request_scope(){return $GLOBALS['c']['scope'];}function ktk_consent_bundle_ready(){return $GLOBALS['c']['ready'];}
class Registry{public $queue;public $registered;function get_data($h,$k){return $this->registered[$h]->extra[$k]??false;}}
$r=new Registry();$r->queue=array('iubenda-forms','ktk-storefront','facebook-signal');$r->registered=array('iubenda-forms'=>(object)array('src'=>$c['src'],'ver'=>$c['version'],'deps'=>$c['deps'],'extra'=>array_merge(array('group'=>1,'data'=>$c['data']),$c['extra'])),'jquery'=>(object)array('deps'=>array('jquery-core','jquery-migrate')),'jquery-core'=>(object)array('deps'=>array()),'jquery-migrate'=>(object)array('deps'=>array()),'ktk-storefront'=>(object)array('deps'=>array()),'facebook-signal'=>(object)array('deps'=>array()));
if($c['consumer']){$r->queue[]='other';$r->registered['other']=(object)array('deps'=>array($c['consumer']));}$GLOBALS['r']=$r;$GLOBALS['removed']=array();
function wp_scripts(){return $GLOBALS['r'];}function wp_script_is($h,$status){return in_array($h,$GLOBALS['c']['consQueued'],true);}function wp_dequeue_script($h){$GLOBALS['removed'][]=$h;$GLOBALS['r']->queue=array_values(array_diff($GLOBALS['r']->queue,array($h)));}
$before=serialize($r->registered);$state=array($GLOBALS['requests'],$GLOBALS['transients']);KTK_Storefront::dequeue_empty_product_forms();$resolved=array();$pending=$r->queue;while($pending){$h=array_shift($pending);if(isset($resolved[$h]))continue;$resolved[$h]=true;foreach($r->registered[$h]->deps??array()as$d)$pending[]=$d;}
echo json_encode(array('removed'=>$GLOBALS['removed'],'queue'=>$r->queue,'registrationsExact'=>$before===serialize($r->registered),'stateExact'=>$state===array($GLOBALS['requests'],$GLOBALS['transients']),'resolved'=>array_keys($resolved)),JSON_THROW_ON_ERROR);'''
    result=subprocess.run(['php','-r',php],cwd=ROOT,input=json.dumps(config),capture_output=True,text=True,check=True)
    return json.loads(result.stdout)

class EmptyProductFormsTests(unittest.TestCase):
    def assert_original(self,**changes):
        value=case(**changes);self.assertEqual(value['removed'],[]);self.assertTrue(value['registrationsExact']);self.assertTrue(value['stateExact']);self.assertIn('jquery-core',value['resolved'])

    def test_exact_empty_integration_is_dequeued_without_deregistering(self):
        for method in ['GET','HEAD']:
            with self.subTest(method=method):
                value=case(method=method);self.assertEqual(value['removed'],['iubenda-forms']);self.assertTrue(value['registrationsExact']);self.assertTrue(value['stateExact']);self.assertNotIn('jquery-core',value['resolved']);self.assertIn('ktk-storefront',value['queue']);self.assertIn('facebook-signal',value['queue'])

    def test_scope_and_first_party_recovery_keep_original_transport(self):
        for changes in [{'enabled':False},{'ready':False},{'scope':False},{'home':'https://krawlthroughkrakow.com/'},{'site':'https://krawlthroughkrakow.com/'},{'path':'cart'},{'path':'nye-pub-crawl-32'},{'uri':'/store2/pub-crawl-28/'},{'method':'POST'},{'query':'utm_source=test'},{'admin':True},{'logged':True}]:
            with self.subTest(changes=changes):self.assert_original(**changes)

    def test_changed_nonempty_or_unknown_integration_remains(self):
        for changes in [{'data':'var iubFormParams = [{"form":1}];\n'},{'data':'var iubFormParams = []; extra();\n'},{'data':'var iubFormParams = [];\r\n'},{'version':'4.0.0'},{'src':'https://example.test/frontend.js'},{'deps':['jquery','other']},{'extra':{'before':['unknown()']}},{'extra':{'after':[]}},{'extra':{'strategy':'defer'}},{'extra':{'group':2}},{'consQueued':['iubenda-cons-cdn']},{'consQueued':['iubenda-cons']}]:
            with self.subTest(changes=changes):self.assert_original(**changes)

    def test_other_registered_dependencies_still_resolve_normally(self):
        for consumer in ['jquery','iubenda-forms']:
            with self.subTest(consumer=consumer):
                value=case(consumer=consumer);self.assertEqual(value['removed'],['iubenda-forms']);self.assertTrue(value['registrationsExact']);self.assertTrue(value['stateExact']);self.assertIn('jquery-core',value['resolved']);self.assertIn('jquery-migrate',value['resolved']);self.assertIn('other',value['queue'])

    def test_nye_empty_integration_and_dependency_consumers_match_pub_crawl(self):
        for method in ['GET','HEAD']:
            for consumer in [None,'jquery','iubenda-forms']:
                with self.subTest(method=method,consumer=consumer):
                    value=case(path='nye-pub-crawl-32',uri='/staging/store2/nye-pub-crawl-32/',method=method,consumer=consumer)
                    self.assertEqual(value['removed'],['iubenda-forms']);self.assertTrue(value['registrationsExact']);self.assertTrue(value['stateExact'])
                    self.assertEqual('jquery-core'in value['resolved'],consumer is not None)

    def test_nye_nonempty_forms_auth_query_and_unknown_contexts_remain_original(self):
        for changes in [{'data':'var iubFormParams = [{"form":1}];'},{'query':'utm_source=test'},{'logged':True},{'admin':True},{'method':'POST'},{'ready':False},{'scope':False},{'consQueued':['iubenda-cons']}]:
            with self.subTest(changes=changes):
                self.assert_original(path='nye-pub-crawl-32',uri='/staging/store2/nye-pub-crawl-32/',**changes)

if __name__=='__main__':unittest.main()
