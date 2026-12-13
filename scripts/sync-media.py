"""Validate downloaded assets and synchronize the static page and manifest."""
from pathlib import Path
import json,re,subprocess,datetime
root=Path(__file__).resolve().parent.parent
manifest=root/'media-manifest.json';data=json.loads(manifest.read_text());available=[]
for ad in data['ads']:
 target=root/ad['target']
 if target.exists():
  subprocess.run(['ffprobe','-v','error',str(target)],check=True,capture_output=True)
  ad['status']='available';ad['bytes']=target.stat().st_size;available.append(ad['id'])
  if ad['type']=='video':
   poster=root/ad['poster_target'];poster.parent.mkdir(exist_ok=True)
   if not poster.exists():subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss','0.1','-i',str(target),'-frames:v','1','-vf','scale=480:-2','-q:v','4',str(poster)],check=True,capture_output=True)
  else:ad['note']='Image downloaded from this exact ad’s public Meta dialog; original ad linked and credited.'
 else:
  ad['status']='unavailable';ad['note']='Public media could not be resolved on 2026-12-13; the original Meta ad link remains available.'
data['updated']=datetime.datetime.now(datetime.timezone.utc).isoformat();data['available']={'videos':sum(a['type']=='video' and a['status']=='available' for a in data['ads']),'images':sum(a['type']=='image' and a['status']=='available' for a in data['ads'])}
manifest.write_text(json.dumps(data,indent=2)+'\n')
p=root/'formula.html';s=p.read_text();replacement='const availableMedia=new Set('+json.dumps(available)+');\nconst failed=new Set(ads.filter(ad=>!availableMedia.has(ad.id)).map(ad=>ad.id));'
s=re.sub(r'const (?:availableMedia=new Set\([^\n]*\);\nconst failed=new Set\([^\n]*\);|failed=new Set\(\);)',lambda _:replacement,s)
p.write_text(s);print(json.dumps(data['available']))
