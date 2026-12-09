"""Offline environment variant for the reviewed NYE-only preload hook."""
import hashlib
SOURCE_SHA256='c6a4fb22b78263087b3f90ad52b4b5dbcc325ed5ff2cd494eb457cbf51f1cd62'
STAGING_CLASS_SHA256='150008af4410a3d0e8fbcb6b39b79ace9fec057c5be6bb1caef81ae874edde45'
PRODUCTION_CLASS_SHA256='7c4662a7b4e382106a65be380bc9a4f9dd4bec470388546ce60b5bce899dd73c'
STAGING='https://krawlthroughkrakow.com/staging/'
PRODUCTION='https://krawlthroughkrakow.com/'

def production_variant(source,actual_catalog_sha256):
    if hashlib.sha256(source).hexdigest()!=SOURCE_SHA256 or actual_catalog_sha256!=PRODUCTION_CLASS_SHA256:raise ValueError('Exact reviewed bridge and native production class required')
    text=source.decode('utf-8')
    if text.count(STAGING)!=2 or text.count(STAGING_CLASS_SHA256)!=1:raise ValueError('Two environment literals and one class pin required')
    result=text.replace(STAGING,PRODUCTION).replace(STAGING_CLASS_SHA256,PRODUCTION_CLASS_SHA256)
    if result.replace(PRODUCTION,STAGING).replace(PRODUCTION_CLASS_SHA256,STAGING_CLASS_SHA256).encode()!=source:raise ValueError('Complete environment inverse differs')
    return result.encode()
