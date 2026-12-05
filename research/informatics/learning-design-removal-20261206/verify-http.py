from pathlib import Path
import subprocess,hashlib,json,time
root=Path(__file__).resolve().parents[3];url='https://staging.universalmind.tv/informatics/research/learning/brain-entrainment/'
def get(u):return subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--max-time','60',u+('&' if '?' in u else '?')+'qa='+str(time.time_ns())])
raw=get(url+'index.html?embedded=1');assert raw==(root/'Informatics/research/learning/brain-entrainment/index.html').read_bytes()
normal=get(url);assert b'learning-readable' in normal
for text in [raw,normal]:
 for term in [b'Harden',b'Sounds of Wonder',b'Solfeggio Matrix',b'Where 7.38 Hz fits']:assert term not in text
 assert b'Similar alpha responses.' in text
p='Informatics/research/learning/528-hz/index.html'
prod=get('https://universalmind.tv/informatics/research/learning/528-hz/index.html?embedded=1');assert prod==subprocess.check_output(['git','show','85325b2fa:'+p],cwd=root)
r={'passed':True,'url':url,'rawHTMLMatchesCommittedSource':True,'serverRenderedCopyClear':True,'production528BaselineUnchanged':'85325b2fa','sha256':hashlib.sha256(raw).hexdigest()}
(Path(__file__).parent/'live-http.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r))
