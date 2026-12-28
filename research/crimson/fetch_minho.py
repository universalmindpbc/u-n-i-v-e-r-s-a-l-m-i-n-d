"""Fetch the named public research files into a private directory outside the source checkout."""
import argparse,hashlib,json,shutil,subprocess,tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent

def digest(path,kind):
    h=hashlib.new(kind)
    with path.open('rb') as src:
        for block in iter(lambda:src.read(1048576),b''):h.update(block)
    return h.hexdigest()

def fetch(root):
    root=root.resolve()
    if root.is_relative_to(HERE.parents[1]):raise ValueError('Keep public face data outside the source tree')
    root.mkdir(exist_ok=True,parents=True,mode=0o700)
    items=json.loads((HERE/'minho-files.json').read_text())
    nist=json.loads((HERE/'minho-report.json').read_text())['nist_file_sha256']
    todo=[]
    for f in items:
        if not f['file'].endswith('_reflectance.mat') or Path(f['file']).name!=f['file']:raise ValueError('Unexpected file')
        todo.append((root/f['file'],'https://ndownloader.figshare.com/files/'+str(int(f['id'])),'md5',f['md5'],f['size']))
    todo.append((root/'nist.txt','https://opendata.nist.gov/1832_Data_JResNIST_skinrefl%20v3.txt','sha256',nist,None))
    need=sum((size or 3000000) for file,_,_,_,size in todo if not file.exists())
    if shutil.disk_usage(root).free<need+10**9:raise OSError('Insufficient free storage')
    for file,url,kind,expected,size in todo:
        def verify(path):
            if (size and path.stat().st_size!=size) or digest(path,kind)!=expected:
                raise ValueError('Unexpected file content for '+file.name)
        if file.exists():
            verify(file)
            continue
        with tempfile.NamedTemporaryFile(dir=root) as tmp:
            subprocess.run(['curl','--retry','2','--max-time','300','--proto','=https','--proto-redir','=https',
                            '--max-filesize',str(size or 3000000),'-fsSL',url,'-o',tmp.name],check=True)
            src=Path(tmp.name)
            verify(src)
            file.hardlink_to(src)
    print('Verified',len(items),'Minho images and the NIST table')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('dest',type=Path)
    fetch(parser.parse_args().dest)
