"""Resume public Ad Library media without storing full-size temporary downloads."""
from pathlib import Path
import json,subprocess,shutil,time
ROOT=Path(__file__).resolve().parent.parent
manifest=ROOT/'media-manifest.json'
data=json.loads(manifest.read_text())
def save():manifest.write_text(json.dumps(data,indent=2)+'\n')
def probe(p):
 try:return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)],stderr=subprocess.DEVNULL,text=True))
 except Exception:return 0
for ad in data['ads']:
 if ad['type']!='video':continue
 target=ROOT/ad['target'];target.parent.mkdir(exist_ok=True)
 if probe(target)>1:
  ad['status']='available';ad['note']='Playable local video; original ad linked and credited.';save();print(ad['id'],'existing',flush=True);continue
 if shutil.disk_usage(ROOT).free<80*1024**2:
  ad['status']='unavailable';ad['note']='Download deferred: less than 80 MB of free disk space.';save();print(ad['id'],'disk reserve reached',flush=True);continue
 try:
  result=subprocess.run(['yt-dlp','--skip-download','--dump-single-json','--no-warnings','--extractor-retries','3','--retries','3','--socket-timeout','15',ad['ad_library_url']],capture_output=True,text=True,timeout=65)
  if result.returncode:raise RuntimeError('Public Ad Library media could not be resolved.')
  info=json.loads(result.stdout);formats=info.get('formats',[]);fmt=next((f for f in formats if f.get('format_id')=='sd'),formats[0] if formats else {})
  if not fmt.get('url'):raise RuntimeError('No public video address returned.')
  temp=target.with_suffix('.download.mp4')
  command=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-y','-rw_timeout','20000000','-i',fmt['url'],'-map','0:v:0','-map','0:a:0?','-vf',"scale=480:640:force_original_aspect_ratio=decrease:force_divisible_by=2",'-c:v','libx264','-preset','veryfast','-crf','30','-maxrate','500k','-bufsize','1000k','-c:a','aac','-b:a','64k','-movflags','+faststart',str(temp)]
  result=subprocess.run(command,capture_output=True,timeout=420)
  if result.returncode or probe(temp)<1:
   temp.unlink(missing_ok=True);raise RuntimeError('Video transfer or encoding failed.')
  expected=info.get('duration')
  if expected and probe(temp)<float(expected)*.95:
   temp.unlink(missing_ok=True);raise RuntimeError('Video transfer was incomplete.')
  temp.replace(target);ad['status']='available';ad['note']='Compact SD web preview; original ad linked and credited.'
  print(ad['id'],'downloaded',round(target.stat().st_size/1024**2,1),'MB',flush=True)
 except Exception as e:
  target.with_suffix('.download.mp4').unlink(missing_ok=True);ad['status']='unavailable';ad['note']=str(e) if isinstance(e,RuntimeError) else 'Public media download timed out or could not complete.';print(ad['id'],ad['note'],flush=True)
 if ad['status']=='available':
  poster=ROOT/ad['poster_target'];poster.parent.mkdir(exist_ok=True)
  if not poster.exists():subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss','0.2','-i',str(target),'-frames:v','1','-vf','scale=480:-2','-q:v','4',str(poster)],capture_output=True)
 save()
