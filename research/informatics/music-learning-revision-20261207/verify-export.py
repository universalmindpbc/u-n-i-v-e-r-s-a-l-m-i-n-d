"""Verify the changed learning JSON and CSV records inside both complete exports."""
import csv,gzip,hashlib,io,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'tools'))
import importlib.util
spec=importlib.util.spec_from_file_location('exports',ROOT/'tools/export-informatics.py')
exports=importlib.util.module_from_spec(spec);spec.loader.exec_module(exports)
manifest=json.loads((ROOT/'Informatics/exports/manifest.json').read_text())
ids=['library-data/learning/music.json','library-data/learning/music-studies.csv','library-data/learning/music-outcomes.csv','library-data/learning/index.json']
expected={s['id']:exports.record(s) for s in manifest['sources'] if s['id'] in ids}
class Parts(io.RawIOBase):
 def __init__(self,fmt):self.paths=iter(manifest['downloads'][fmt]['parts']);self.current=None
 def readable(self):return True
 def readinto(self,b):
  while True:
   if self.current is None:
    p=next(self.paths,None)
    if p is None:return 0
    self.current=(ROOT/'Informatics/exports'/p['file']).open('rb')
   n=self.current.readinto(b)
   if n:return n
   self.current.close();self.current=None
 def close(self):
  if self.current:self.current.close()
  super().close()
def stream(fmt):return io.TextIOWrapper(gzip.GzipFile(fileobj=io.BufferedReader(Parts(fmt))),encoding='utf-8',newline='')
found={};buffer='';decoder=json.JSONDecoder()
with stream('json') as f:
 while len(found)<len(ids):
  block=f.read(65536)
  assert block,'Target record missing in JSON export'
  buffer+=block
  for ident in ids:
   if ident in found:continue
   start=buffer.find('{"id":'+json.dumps(ident))
   if start<0:continue
   try:obj,end=decoder.raw_decode(buffer,start)
   except json.JSONDecodeError:continue
   assert obj==expected[ident],ident
   found[ident]=True
  if not any('{"id":'+json.dumps(ident) in buffer for ident in ids if ident not in found):buffer=buffer[-256:]
csv.field_size_limit(100_000_000)
expected_rows={}
for ident,item in expected.items():
 rows=[]
 for field,kind,value,_ in exports.rows(item):
  value,escaped=exports.safe_value(value);rows.append([ident,field,kind,value,str(escaped)])
 expected_rows[ident]=rows
actual={ident:[] for ident in ids}
with stream('csv') as f:
 reader=csv.reader(f);next(reader)
 for row in reader:
  if row[0] in actual:actual[row[0]].append(row)
  elif all(len(actual[k])==len(expected_rows[k]) for k in ids):break
assert actual==expected_rows
report=dict(passed=True,datasetVersion=manifest['dataset_version'],records=[dict(id=k,jsonExact=True,csvExact=True,typedCsvRows=len(actual[k])) for k in ids])
(OUT/'export-roundtrip.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
