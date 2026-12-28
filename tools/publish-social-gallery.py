"""Publish only the isolated gallery component, retaining all other application and WordPress state."""
import argparse
import importlib.util
import json
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('ktk_gallery_release_base',ROOT/'tools/publish-clarity.py')
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
FILES=('ktk-social-gallery-assets/gallery.js','ktk-social-gallery-assets/gallery.css','ktk-social-gallery.php')
PROTECTED=('ktk-consent.php','ktk-consent-activation.php','ktk-site-integrations.php','ktk-navigation-journey.php','ktk-highlight-video.php','ktk-product-api-cache.php')
base.FILES=FILES
original_helper=base.helper_source
def helper(environment,token,purge=False):
    extension="""
    $gallery=get_page_by_path('gallery',OBJECT,'page');
    if (!$gallery || $gallery->post_status!=='publish') { throw new RuntimeException('Published gallery required'); }
    $gallery_purged=false;
    if (PURGE_GALLERY && function_exists('rocket_clean_post')) { ob_start(); rocket_clean_post($gallery->ID); ob_end_clean(); $gallery_purged=true; }
    $extension=array('gallery_id'=>$gallery->ID,'gallery_purged'=>$gallery_purged);
    """.replace('PURGE_GALLERY','true' if purge else 'false')
    return original_helper(environment,token,False,owned_files=FILES,extra_protected=PROTECTED,snapshot_extension=extension)
base.helper_source=helper

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--environment',choices=('staging','production'),default='staging')
    parser.add_argument('--publish',action='store_true')
    parser.add_argument('--report',required=True)
    args=parser.parse_args()
    files={name:(ROOT/'staging/wp-content/mu-plugins'/name).read_bytes() for name in FILES}
    expected={name:base.sha(value) for name,value in files.items()}
    report={'environment':args.environment,'expected':expected,'startedAt':datetime.now(timezone.utc).isoformat(),'phase':'preflight'}
    target=Path(args.report);target.parent.mkdir(parents=True,exist_ok=True)
    ftp=base.common.StagingFTP();existing=None
    try:
        before=base.snapshot(ftp,args.environment);report['before']=before
        if args.environment=='production':
            stage=base.snapshot(ftp,'staging')
            if stage['owned']!=expected:raise RuntimeError('Exact candidate must be verified on staging before production')
        existing={name:value for name in FILES if (value:=base.common.retrieve_file(ftp,base.remote_root(args.environment)+'/'+name)) is not None}
        if not args.publish:
            report['phase']='dry-run';return
        backup=ROOT/'deploy-backups'/('social-gallery-'+args.environment+'-'+datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S-%f')+'.zip')
        backup.parent.mkdir(exist_ok=True)
        with zipfile.ZipFile(backup,'w',zipfile.ZIP_DEFLATED) as archive:
            archive.writestr('manifest.json',json.dumps({'before':before,'newFiles':[n for n in FILES if n not in existing]},indent=2))
            for name,value in existing.items():archive.writestr(name,value)
        with zipfile.ZipFile(backup) as archive:
            if archive.testzip() is not None:raise RuntimeError('Backup integrity failed')
            for name,value in existing.items():
                if archive.read(name)!=value:raise RuntimeError('Backup bytes mismatch')
        report['backup']=str(backup);report['backupSha256']=base.sha(backup.read_bytes());report['phase']='backed-up'
        # Dependencies first; the new MU plugin activates only after their bytes are verified.
        for name,value in files.items():
            remote=base.remote_root(args.environment)+'/'+name
            base.common.store2.ensure_dir(ftp,remote.rsplit('/',1)[0])
            if base.common.retrieve_file(ftp,remote)!=value:base.atomic_upload(ftp,remote,value)
        after=base.snapshot(ftp,args.environment,True);report['after']=after
        if after['owned']!=expected:raise RuntimeError('Activated bytes differ from candidate')
        for key in ('home_url','blog_public','wordpress_state_sha256','protected'):
            if before[key]!=after[key]:raise RuntimeError('Protected state changed: '+key)
        report['phase']='verified'
    except Exception:
        if existing is not None and report['phase']=='backed-up':
            try:
                for name in FILES:
                    remote=base.remote_root(args.environment)+'/'+name
                    current=base.common.retrieve_file(ftp,remote)
                    if current not in (None,files[name],existing.get(name)):raise RuntimeError('Unknown concurrent gallery edit; rollback refused')
                    if name in existing:base.atomic_upload(ftp,remote,existing[name])
                    elif current is not None:base.remove_file(ftp,remote)
                report['rollbackVerified']=all(base.common.retrieve_file(ftp,base.remote_root(args.environment)+'/'+name)==existing.get(name) for name in FILES)
            except Exception:report['rollbackVerified']=False
        report['phase']='failed';raise
    finally:
        target.write_text(json.dumps(report,indent=2),encoding='utf-8');ftp.quit()
        print(json.dumps({'phase':report['phase'],'environment':args.environment,'report':str(target)}))
if __name__=='__main__':main()
