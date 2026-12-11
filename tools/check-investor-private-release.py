"""Validate the immutable private source selected for a Panthur release."""
import hashlib,json,pathlib,re,subprocess,sys
pointer=json.loads(pathlib.Path(sys.argv[1]).read_text());root=pathlib.Path(sys.argv[2]).resolve()
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
assert re.fullmatch(r'[a-f0-9]{40}',commit) and pointer['commit']==commit, 'Private release commit mismatch'
manifest_path=root/'release-manifest.json'
assert hashlib.sha256(manifest_path.read_bytes()).hexdigest()==pointer['manifest_sha256'],'Private manifest mismatch'
manifest=json.loads(manifest_path.read_text())
tracked=set(subprocess.check_output(['git','-C',str(root),'ls-files'],text=True).splitlines())
for name,info in manifest['files'].items():
 assert name in tracked and not pathlib.Path(name).is_absolute() and '..' not in pathlib.Path(name).parts
 assert name.startswith(('content/','documents/'))
 file=root/name
 assert not file.is_symlink() and file.is_file()
 assert file.stat().st_size==info['bytes'] and hashlib.sha256(file.read_bytes()).hexdigest()==info['sha256']
assert {p for p in tracked if p.startswith(('content/','documents/'))}==set(manifest['files'])
print('Private release commit, manifest and original-file checksums verified.')
