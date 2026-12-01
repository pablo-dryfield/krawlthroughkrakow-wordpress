/* First-party US National interoperability using the Apache-2.0 IAB codec/API.
 * No EU/Canada TCF registration or commercial CMP identity is asserted.
 */
import {CmpApi} from '@iabgpp/cmpapi';
let api=null, privacy={s:true,sh:true,adv:true}, last='';
window.KTKGPP={
    update(uspr,gpc,hasDecision){
        privacy={s:uspr.s,sh:uspr.sh,adv:uspr.adv};
        const key=JSON.stringify([privacy,gpc,hasDecision]);if(api&&key===last)return;last=key;
        if(!api){
            // IAB specifies ID 1 for an in-house implementation of sections that
            // do not require CMP registration. Never reuse Iubenda's identity.
            api=new CmpApi(1,1);
            // Preserve the current public US National notices and MSPA fields.
            // This string contains no vendor/CMP identity or visitor identifier.
            api.setGppString('DBABL~BqgqAAAAAAA.QA');
            api.setSupportedAPIs(['7:usnat']);api.setApplicableSections([7]);
            api.setCmpStatus('loaded');
        }
        api.setSignalStatus('not ready');
        api.setFieldValue('usnat','SaleOptOut',uspr.s?2:1);
        api.setFieldValue('usnat','SharingOptOut',uspr.sh?2:1);
        api.setFieldValue('usnat','TargetedAdvertisingOptOut',uspr.adv?2:1);
        api.setFieldValue('usnat','Gpc',gpc===true);
        // Retain the current integration's captured pre/post-decision notice bits.
        for(const field of ['SharingNotice','SaleOptOutNotice','SharingOptOutNotice','TargetedAdvertisingOptOutNotice'])api.setFieldValue('usnat',field,hasDecision?2:1);
        api.setSignalStatus('ready');api.fireSectionChange('usnat');
    },
    display(visible){if(api)api.setCmpDisplayStatus(visible?'visible':'hidden');}
};
if(window.KTKGPPPending){window.KTKGPP.update(...window.KTKGPPPending);delete window.KTKGPPPending;}
const root=document.querySelector('#ktk-consent');
if(root)window.KTKGPP.display(!root.querySelector('.ktk-consent-banner').hidden||root.querySelector('dialog').open);
