<?php
/** Compiled, expiring, exact-manifest production website operator. Not installed by default. */
if (!defined('ABSPATH')) { exit; }
if (time() >= __KTK_EXPIRES__ || !hash_equals('__KTK_TOKEN_SHA__',hash('sha256',(string)($_SERVER['HTTP_X_KTK_DEPLOY_TOKEN']??'')))) { return; }
add_action('wp_loaded',static function(){
    if (($_SERVER['REQUEST_METHOD']??'')!=='POST' || strtolower($_SERVER['HTTP_HOST']??'')!=='krawlthroughkrakow.com' || home_url('/')!=='https://krawlthroughkrakow.com/' || site_url('/')!=='https://krawlthroughkrakow.com/' || (int)get_option('blog_public')!==1) { status_header(403);exit; }
    @set_time_limit(60);@ini_set('memory_limit','256M');nocache_headers();header('Cache-Control: private, no-store');header('X-Robots-Tag: noindex, noarchive');
    try {
        $raw=file_get_contents('php://input',false,null,0,2049);if(!is_string($raw)||strlen($raw)>2048){throw new RuntimeException('Bounded canonical request required');}
        $request=json_decode($raw,true,8,JSON_THROW_ON_ERROR);
        if(!is_array($request)||array_keys($request)!==array('action','fence','backupSha256')||!in_array($request['action'],array('inspect','prepare','export-backup','apply','home-apply','home-rollback','rollback'),true)||!is_string($request['fence'])||!is_string($request['backupSha256'])){throw new RuntimeException('Exact operation request required');}
        define('KTK_PRODUCTION_STATE_ALLOWED',true);define('KTK_UPDATE_ENGINE_ALLOWED',true);define('KTK_PRODUCTION_SEO_GUARDS_ALLOWED',true);define('KTK_PRODUCTION_HOME_FILES_ALLOWED',true);
        /* __KTK_FULL_STATE__ */
        /* __KTK_FINGERPRINT__ */
        /* __KTK_ENGINE__ */
        /* __KTK_RELEASE_GUARDS__ */
        /* __KTK_HOME_FILES__ */
        if(basename(__FILE__)!=='__KTK_HELPER__'){throw new RuntimeException('Exact compiled helper name required');}
        $packet=json_decode(base64_decode('__KTK_PACKET__',true),true,512,JSON_THROW_ON_ERROR);
        $site=str_replace('\\','/',(string)realpath(ABSPATH));$mu=str_replace('\\','/',(string)realpath(__DIR__));$stage=str_replace('\\','/',(string)realpath($site.'/staging/wp-content/mu-plugins'));
        if(!$site||basename($site)!=='public_html'||$mu!==$site.'/wp-content/mu-plugins'||!$stage||basename(dirname(dirname($stage)))!=='staging'||!preg_match('/^[a-f0-9]{32}$/D',$packet['plan']['transactionId']??'')){throw new RuntimeException('Canonical roots and exact plan required');}
        $safeRoot=static function(string$path):string{$real=realpath($path);if(!$real||!is_dir($real)){throw new RuntimeException('Existing canonical release directory required');}foreach(array($path,$real)as$original)for($p=$original;;$p=dirname($p)){if(is_link($p)){throw new RuntimeException('Release ancestor symlink');}if(dirname($p)===$p){break;}}return str_replace('\\','/',$real);};
        $safeRoot($mu);$safeRoot($stage);$account=$safeRoot(dirname($site));$private=$account.'/.ktk-seo-release-'.$packet['plan']['transactionId'];
        $maintenance=static function()use($packet):array{$result=array();foreach(array_keys($packet['maintenance'])as$name){if(!function_exists($name)){throw new RuntimeException('Required automatic maintenance source missing');}$f=new ReflectionFunction($name);$path=str_replace('\\','/',(string)realpath($f->getFileName()));$root=str_replace('\\','/',(string)realpath(WP_PLUGIN_DIR.'/ecwid-shopping-cart'));if(!$path||!$root||!str_starts_with($path,$root.'/')||basename($path)!=='ecwid-shopping-cart.php'){throw new RuntimeException('Unexpected maintenance implementation');}$lines=file($path);$text=implode('',array_slice($lines,$f->getStartLine()-1,$f->getEndLine()-$f->getStartLine()+1));$result[$name]=hash('sha256',rtrim(str_replace("\r\n","\n",$text)));}return$result;};
        $guard=static function(array$exclude=array())use($packet,$maintenance):string{$state=ktk_capture_production_protected_fingerprint(__FILE__);return ktk_production_seo_guard_fingerprint($state,$packet['clock'],$packet['maintenance'],$maintenance(),time(),$exclude);};
        $homeGuard=static fn()=>$guard(array_keys($packet['home']));
        $put=static function(string$file,string$bytes,int$mode=0600):void{if(file_exists($file)||is_link($file)){throw new RuntimeException('Fresh private release file required');}$f=fopen($file,'x+b');if(!$f){throw new RuntimeException('Cannot create private release file');}try{if(!chmod($file,$mode)||fwrite($f,$bytes)!==strlen($bytes)||!fflush($f)||(function_exists('fsync')&&!fsync($f))){throw new RuntimeException('Private release write failed');}}finally{fclose($f);}if(hash_file('sha256',$file)!==hash('sha256',$bytes)){throw new RuntimeException('Private release readback differs');}};
        $privateFile=static function(string$root,string$name)use($safeRoot):string{if(!preg_match('#^[A-Za-z0-9._/-]+$#D',$name)||array_intersect(explode('/',$name),array('','.','..'))){throw new RuntimeException('Unsafe private source name');}$safeRoot($root);$parent=$root;foreach(array_slice(explode('/',$name),0,-1)as$part){$parent.='/'.$part;if(is_link($parent)||(file_exists($parent)&&!is_dir($parent))){throw new RuntimeException('Unsafe private source ancestor');}if(!is_dir($parent)&&!mkdir($parent,0700)){throw new RuntimeException('Cannot create private source directory');}$safeRoot($parent);}return$root.'/'.$name;};
        $fence=static function()use($private):string{$parts=array();foreach(array('/meta.json','/transactions/__KTK_TRANSACTION__/journal.json','/home-transaction/journal.json')as$name){$file=$private.$name;if(is_link($file)){throw new RuntimeException('Release receipt symlink');}$parts[$name]=is_file($file)?hash_file('sha256',$file):null;}return hash('sha256',json_encode($parts,JSON_THROW_ON_ERROR));};
        if($request['action']==='inspect'&&!file_exists($private)){wp_send_json(array('ok'=>true,'phase'=>'uninitialized','fence'=>$fence(),'applicationWrites'=>0));}
        if($request['action']==='prepare'){
            if(file_exists($private)||is_link($private)||$request['fence']!==$fence()||$guard()!==$packet['plan']['protectedStateSha256']){throw new RuntimeException('Fresh protected preparation required');}
            $before=ktk_capture_production_original_state(__FILE__);$prior=$packet['plan']['prior'];unset($prior['ktk-code-pages-production.php']);ksort($prior);if($before['ownedContentFiles']!==$prior){throw new RuntimeException('Exact active production content baseline required');}
            if(!mkdir($private,0700)){throw new RuntimeException('Cannot create fresh private release root');}$safeRoot($private);
            foreach(array('source','transactions','home-source','home-transaction')as$name){if(!mkdir($private.'/'.$name,0700)){throw new RuntimeException('Cannot create private release dependency');}}
            foreach($packet['plan']['expected']as$name=>$hash){
                $from=$stage.'/'.$name;$safeRoot(dirname($from));$real=str_replace('\\','/',(string)realpath($from));if(!$real||!str_starts_with($real,$stage.'/')||is_link($from)||hash_file('sha256',$from)!==$packet['reviewedSource'][$name]){throw new RuntimeException('Reviewed staging source changed');}
                $target=$privateFile($private.'/source',$name);
                if(isset($packet['variants'][$name])){$bytes=base64_decode($packet['variants'][$name],true);if(!is_string($bytes)||hash('sha256',$bytes)!==$hash){throw new RuntimeException('Compiled production variant differs');}$put($target,$bytes);}elseif(!link($from,$target)||hash_file('sha256',$target)!==$hash){throw new RuntimeException('Frozen private source link failed');}
            }
            foreach($packet['home']as$name=>$pair){$from=$stage.'/'.$name;$safeRoot(dirname($from));$real=str_replace('\\','/',(string)realpath($from));if(!$real||!str_starts_with($real,$stage.'/')||is_link($from)||hash_file('sha256',$from)!==$packet['reviewedHomeSource'][$name]){throw new RuntimeException('Reviewed homepage source differs');}$target=$privateFile($private.'/home-source',$name);if(isset($packet['homeVariants'][$name])){$bytes=base64_decode($packet['homeVariants'][$name],true);if(!is_string($bytes)||hash('sha256',$bytes)!==$pair['after']){throw new RuntimeException('Production homepage variant differs');}$put($target,$bytes);}elseif(!link($from,$target)||hash_file('sha256',$target)!==$pair['after']){throw new RuntimeException('Exact homepage candidate differs');}}
            $put($private.'/baseline.json',json_encode($before,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
            $put($private.'/meta.json',json_encode(array('packetSha256'=>'__KTK_PACKET_SHA__','applicationCommit'=>$packet['plan']['applicationCommit']),JSON_THROW_ON_ERROR));
            if($guard()!==$packet['plan']['protectedStateSha256']){throw new RuntimeException('Protected state changed during preparation');}
        }
        $safeRoot($private);$meta=$private.'/meta.json';if(is_link($meta)||!is_file($meta)||json_decode(file_get_contents($meta),true)!==array('packetSha256'=>'__KTK_PACKET_SHA__','applicationCommit'=>$packet['plan']['applicationCommit'])){throw new RuntimeException('Exact private release binding required');}
        if(!in_array($request['action'],array('inspect','prepare'),true)&&$request['fence']!==$fence()){throw new RuntimeException('Stale operation fence; inspect before any recovery');}
        $engine=new KTK_Active_Content_Transaction($private.'/source',$mu,$private.'/transactions',$packet['plan'],static fn()=>$guard());
        $home=new KTK_Production_Homepage_Files($private.'/home-source',$mu,$private.'/home-transaction',$packet['home'],$homeGuard,$packet['homeProtectedSha256']);
        if($request['action']==='prepare'){$content=$engine->prepare();$homepage=$home->prepare();$result=array('content'=>$content,'homepage'=>$homepage);}
        elseif($request['action']==='inspect'){$result=array('content'=>$engine->inspect(),'homepage'=>$home->inspect());}
        elseif($request['action']==='export-backup'){
            $content=$engine->inspect();$homepage=$home->inspect();if($content['phase']!=='prepared'||!$content['backupVerified']||$homepage['phase']!=='prepared'||!$homepage['backupVerified']||!class_exists('ZipArchive')){throw new RuntimeException('Prepared verified originals and ZIP support required');}
            $archive=$private.'/originals.zip';if(file_exists($archive)||is_link($archive)){throw new RuntimeException('Fresh original archive required');}$zip=new ZipArchive();if($zip->open($archive,ZipArchive::CREATE|ZipArchive::EXCL)!==true){throw new RuntimeException('Cannot create private original archive');}$members=array();
            $journal=json_decode(file_get_contents($private.'/transactions/'.$packet['plan']['transactionId'].'/journal.json'),true);
            foreach($journal['backups']as$name=>$hash){$file=$private.'/transactions/'.$packet['plan']['transactionId'].'/prior/'.$name;if(is_link($file)||hash_file('sha256',$file)!==$hash||!$zip->addFile($file,'content/'.$name)){throw new RuntimeException('Content original archive differs');}$members['content/'.$name]=$hash;}
            foreach($packet['home']as$name=>$pair){if($pair['before']===null){continue;}$file=$private.'/home-transaction/prior/'.$name;if(is_link($file)||hash_file('sha256',$file)!==$pair['before']||!$zip->addFile($file,'homepage/'.$name)){throw new RuntimeException('Homepage original archive differs');}$members['homepage/'.$name]=$pair['before'];}
            foreach(array('baseline.json','meta.json')as$name){$file=$private.'/'.$name;if(!$zip->addFile($file,$name)){throw new RuntimeException('Metadata original archive failed');}$members[$name]=hash_file('sha256',$file);}
            if(!$zip->addFromString('members.json',json_encode($members,JSON_THROW_ON_ERROR))||!$zip->close()||!chmod($archive,0600)){throw new RuntimeException('Cannot seal original archive');}
            $zip=new ZipArchive();if($zip->open($archive,ZipArchive::CHECKCONS)!==true||$zip->numFiles!==count($members)+1){throw new RuntimeException('Original ZIP reopening failed');}foreach($members as$name=>$hash){$stream=$zip->getStream($name);if(!$stream||hash('sha256',stream_get_contents($stream))!==$hash){throw new RuntimeException('Original ZIP member differs');}fclose($stream);}$zip->close();
            $result=array('archiveSha256'=>hash_file('sha256',$archive),'archiveBytes'=>filesize($archive),'members'=>$members,'privateFTPPath'=>'/.ktk-seo-release-'.$packet['plan']['transactionId'].'/originals.zip','applicationWrites'=>0);
        }else{
            $archive=$private.'/originals.zip';if(!preg_match('/^[a-f0-9]{64}$/D',$request['backupSha256'])||is_link($archive)||!is_file($archive)||hash_file('sha256',$archive)!==$request['backupSha256']){throw new RuntimeException('Independently downloaded verified original archive required');}
            if($request['action']==='apply'){$result=$engine->apply(12);}
            elseif($request['action']==='rollback'){$result=$engine->rollback(12);}
            else{$state=ktk_capture_production_original_state(__FILE__);if($state['ownedContentFiles']!==$packet['plan']['expected']){throw new RuntimeException('Complete content candidate required before homepage operation');}$result=$request['action']==='home-apply'?$home->apply():$home->rollback();$after=ktk_capture_production_original_state(__FILE__);if($after['ownedContentFiles']!==$packet['plan']['expected']){throw new RuntimeException('Content changed during homepage operation');}}
        }
        wp_send_json(array('ok'=>true,'result'=>$result,'fence'=>$fence(),'databaseWrites'=>0,'activationWrites'=>0,'cachePurges'=>0));
    }catch(Throwable$error){wp_send_json(array('ok'=>false,'error'=>$error->getMessage()),409);}
},-999);
