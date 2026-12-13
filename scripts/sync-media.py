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
catalog=root/'data/ads.json'
if catalog.exists():
 seed=json.loads(catalog.read_text())
 for entry in seed['entries']:
  ad=next((ad for ad in data['ads'] if ad['id']==entry['id']),None)
  if not ad or ad['status']!='available':continue
  details=json.loads(subprocess.check_output(['ffprobe','-v','quiet','-show_streams','-show_format','-of','json',str(root/ad['target'])],text=True))
  stream=next(row for row in details['streams'] if row['codec_type']=='video')
  entry['media']={'src':ad['target'],'poster':ad.get('poster_target',ad['target']),'width':stream['width'],'height':stream['height']}
  if ad['type']=='video':entry['media']['duration']=float(details['format']['duration'])
 catalog.write_text(json.dumps(seed,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(data['available']))
