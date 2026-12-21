<?php
define('ABSPATH', dirname(__DIR__,2));
define('KTK_FIRST_PARTY_CONSENT',true);
define('ARRAY_A','ARRAY_A');
$is_staging = true;
function ktk_consent_staging_identity() { global $is_staging; return $is_staging; }
function add_action(...$arguments) {}
require ABSPATH.'/staging/wp-content/mu-plugins/ktk-consent-assets/receipts.php';
$now=1796148000;$checks=0;
function check($condition,$message) { global $checks;$checks++;if(!$condition)throw new RuntimeException($message); }
$record=array('id'=>'b7490ab8-daaa-499d-bf06-c195c5b3998c','at'=>$now*1000,'revision'=>1,'policy'=>42008139,'policyUpdated'=>1765027191,'noticeHash'=>hash_file('sha256',ABSPATH.'/staging/wp-content/mu-plugins/ktk-consent-assets/notice.html'),'purposes'=>array(1=>true,3=>false,4=>true,5=>false),'uspr'=>array('s'=>true,'sh'=>true,'adv'=>true),'gpc'=>false);
check(ktk_consent_validate_receipt($record,$now)!==null,'Valid exact decision');
$prior=$record;$prior['noticeHash']='48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d';
check(ktk_consent_validate_receipt($prior,$now)===$prior,'Queued cookie decisions from before email choices remain unchanged');
check(ktk_consent_validate_receipt($record+array('confirmationPicks'=>true),$now)===null,'No order email data in cookie receipts');
$earlier=$record;$earlier['noticeHash']='879dc02e771bd809d28d2df84bc20d35ed145049e965a5de5d532318fe50f909';
check((ktk_consent_validate_receipt($earlier,$now)['noticeHash']??null)===$earlier['noticeHash'],'Earlier cosmetic notice receipts preserve their exact original notice identity');
foreach(array('id'=>'not-a-uuid','at'=>($now+61)*1000,'revision'=>2,'policy'=>1,'policyUpdated'=>0,'noticeHash'=>str_repeat('0',64),'purposes'=>array(1=>true,3=>false,4=>'true',5=>false)) as $field=>$value){$bad=$record;$bad[$field]=$value;check(ktk_consent_validate_receipt($bad,$now)===null,'Reject altered '.$field);}
$bad=$record;$bad['email']='must-not-be-recorded@example.test';check(ktk_consent_validate_receipt($bad,$now)===null,'No additional contact details');
$bad=$record;$bad['purposes'][2]=true;check(ktk_consent_validate_receipt($bad,$now)===null,'No unknown purpose');
$bad=$record;$bad['at']=($now-31536001)*1000;check(ktk_consent_validate_receipt($bad,$now)===null,'Reject expired decision');
class ReceiptDatabase {
    public $prefix='wp_staging_';public $ready=true;public $rows=array();public $recent=0;public $fail=false;public $tables=array();public $schema=true;public $queries=0;
    function esc_like($value){return $value;}
    function prepare($sql,...$args){return array($sql,$args);}
    function get_var($prepared){[$sql,$args]=$prepared;if(str_starts_with($sql,'SHOW TABLES'))return $this->ready?$args[0]:null;if(str_contains($sql,'COUNT(*)'))return $this->recent;if(str_contains($sql,'payload_sha256'))return $this->rows[$args[0]]['payload_sha256']??null;throw new RuntimeException('Unexpected query');}
    function insert($table,$row){$this->tables[]=$table;if($this->fail)return false;$this->rows[$row['receipt_id']]=$row;return 1;}
    function get_results($sql,$format){if(!$this->schema)return array();if(str_starts_with($sql,'SHOW INDEX'))return array(array('Key_name'=>'PRIMARY','Column_name'=>'receipt_id'),array('Key_name'=>'recorded_at','Column_name'=>'recorded_at'));$types=array('receipt_id'=>'char(36)','recorded_at'=>'datetime','decision_at'=>'datetime','policy_id'=>'bigint(20) unsigned','revision'=>'smallint(5) unsigned','notice_sha256'=>'char(64)','purposes'=>'varchar(100)','us_privacy'=>'varchar(100)','gpc'=>'tinyint(3) unsigned','payload_sha256'=>'char(64)');return array_map(fn($name,$type)=>array('Field'=>$name,'Type'=>$type,'Null'=>'NO'),array_keys($types),array_values($types));}
    function query($sql){$this->queries++;$this->ready=true;return true;}
    function get_charset_collate(){return 'DEFAULT CHARACTER SET utf8mb4';}
}
$wpdb=new ReceiptDatabase();
check(!ktk_consent_install_receipts(),'No schema change without explicit release-helper flag');
define('KTK_CONSENT_SCHEMA_INSTALL',true);
check(ktk_consent_install_receipts()&&$wpdb->queries===0,'Compatible table verified without mutation');
$wpdb->schema=false;check(!ktk_consent_install_receipts()&&$wpdb->queries===0,'Incompatible existing table is not altered');check(ktk_consent_store_receipt($record,$now)[0]===503,'No insert into an incompatible table');$wpdb->schema=true;
$wpdb->ready=false;check(ktk_consent_install_receipts()&&$wpdb->queries===1,'Only explicit installation creates the separate table');
$created=ktk_consent_store_receipt($record,$now);check($created[0]===201,'New receipt stored');check(count($wpdb->rows)===1,'Exactly one row');
check($wpdb->tables===array('wp_staging_ktk_consent_receipts'),'Only the separate own table is written');
$row=current($wpdb->rows);check(array_keys($row)===array('receipt_id','recorded_at','decision_at','policy_id','revision','notice_sha256','purposes','us_privacy','gpc','payload_sha256'),'No IP, user agent, contact details or form contents in the stored row');
check(ktk_consent_store_receipt($record,$now+1)[0]===200,'Uncertain identical delivery is idempotent');check(count($wpdb->rows)===1,'No duplicate row');
$bad=$record;$bad['purposes'][5]=true;check(ktk_consent_store_receipt($bad,$now)[0]===409,'Same ID cannot rewrite an earlier decision');
$next=$record;$next['id']='f01b26e2-6874-4a56-aed1-3558a0d074d0';$wpdb->ready=false;check(ktk_consent_store_receipt($next,$now)[0]===503,'No automatic schema creation');$wpdb->ready=true;
$wpdb->recent=120;check(ktk_consent_store_receipt($next,$now)[0]===429,'Bound new-row creation');check(ktk_consent_store_receipt($record,$now)[0]===200,'A duplicate remains acknowledged during the cap');$wpdb->recent=0;
$wpdb->fail=true;check(ktk_consent_store_receipt($next,$now)[0]===503,'Do not claim a failed insert was saved');$wpdb->fail=false;
$is_staging=false;check(ktk_consent_store_receipt($next,$now)[0]===403,'Production remains inert');check(count($wpdb->rows)===1,'No production write');
echo "Consent receipt storage checks: $checks passed\n";
