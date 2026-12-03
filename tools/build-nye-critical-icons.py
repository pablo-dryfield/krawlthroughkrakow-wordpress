"""Reproduce NYE's15 original icon glyphs; all complete font fallbacks remain."""
from io import BytesIO
from pathlib import Path
import argparse,hashlib,json
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'staging/wp-content/mu-plugins/ktk-homepage-assets'
SOURCE_SHA='492ad8fed6d9b9c10e8e2f4c0f669c4930e807082594460a05ded9662eeecc2d'
def build_candidate(points):
 import fontTools,brotli
 from fontTools import subset
 from fontTools.ttLib import TTFont
 from fontTools.pens.recordingPen import RecordingPen
 if(fontTools.__version__,brotli.__version__)!=('4.66.1','1.2.0'):raise ValueError('Reviewed FontTools4.66.1/Brotli1.2.0 required')
 raw=(ASSETS/'etmodules-full.woff2').read_bytes()
 if hashlib.sha256(raw).hexdigest()!=SOURCE_SHA:raise ValueError('Full original font drift')
 if points!=sorted(set(points))or len(points)!=15:raise ValueError('Exact reviewed15 glyphs required')
 font=TTFont(BytesIO(raw),recalcTimestamp=False,recalcBBoxes=False);options=subset.Options();options.recalc_timestamp=False;options.canonical_order=True;options.name_IDs=['*'];options.name_legacy=True;options.name_languages=['*']
 selected=subset.Subsetter(options=options);selected.populate(unicodes=points);selected.subset(font);font.flavor='woff2';out=BytesIO();font.save(out);candidate=out.getvalue()
 original=TTFont(BytesIO(raw),recalcTimestamp=False,recalcBBoxes=False);decoded=TTFont(BytesIO(candidate),recalcTimestamp=False,recalcBBoxes=False)
 if len(original.getBestCmap())!=409 or set(decoded.getBestCmap())!=set(points):raise ValueError('Glyph coverage drift')
 for cp in points:
  old,new=original.getBestCmap()[cp],decoded.getBestCmap()[cp];a,b=RecordingPen(),RecordingPen();original.getGlyphSet()[old].draw(a);decoded.getGlyphSet()[new].draw(b)
  if a.value!=b.value or original['hmtx'][old]!=decoded['hmtx'][new]:raise ValueError('Outline/advance changed: '+hex(cp))
  op,np=getattr(original['glyf'][old],'program',None),getattr(decoded['glyf'][new],'program',None)
  if(op.getBytecode()if op else None)!=(np.getBytecode()if np else None):raise ValueError('Hinting changed')
 for tag,fields in {'head':['unitsPerEm'],'hhea':['ascent','descent','lineGap'],'OS/2':['sTypoAscender','sTypoDescender','sTypoLineGap','usWinAscent','usWinDescent']}.items():
  if any(getattr(original[tag],f)!=getattr(decoded[tag],f)for f in fields):raise ValueError('Vertical metrics changed')
 return candidate
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--write',action='store_true');args=parser.parse_args();meta=json.loads((ROOT/'tools/nye-icon-font.json').read_text(encoding='utf-8'));data=build_candidate(meta['points']);digest=hashlib.sha256(data).hexdigest()
 if digest!=meta['output']['sha256']or len(data)!=meta['output']['bytes']or meta['output']['file']!='nye-icons-critical-'+digest[:12]+'.woff2':raise ValueError('Reviewed encoding changed')
 target=ASSETS/meta['output']['file']
 if args.write:
  if target.exists()and target.read_bytes()!=data:raise ValueError('Existing derivative differs')
  if not target.exists():target.write_bytes(data)
 elif target.read_bytes()!=data:raise ValueError('Committed font differs')
 print(json.dumps({'passed':True,'sourceCoverage':409,'criticalCoverage':15,'bytes':len(data),'sha256':digest,'outlinesAdvancesHintsAndMetricsExact':True,'written':args.write}))
if __name__=='__main__':main()
