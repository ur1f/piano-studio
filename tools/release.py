# copy the built web app into the repo, list every file for the desktop updater, bump version
import json,hashlib,os,shutil,glob,sys
SRC='/home/claude/piano-redesign';REPO='/home/claude/piano-studio';WEB=REPO+'/web'
ver=sys.argv[1]
keep=['index.html']+sorted(os.path.basename(f) for f in glob.glob(SRC+'/*.js'))
for f in keep:shutil.copy2(f'{SRC}/{f}',f'{WEB}/{f}')
# drop stale web files that the build no longer makes (never touch version.json)
for f in os.listdir(WEB):
    if f not in keep and f!='version.json' and f.endswith('.js') and (f.startswith(('libh','shp','libp','sgv'))):os.remove(f'{WEB}/{f}');print('removed',f)
files=sorted(set(keep+[f for f in os.listdir(WEB) if f!='version.json']),key=lambda x:(x!='index.html',x))
sha={f:hashlib.sha1(open(f'{WEB}/{f}','rb').read()).hexdigest() for f in files}
json.dump({'version':ver,'files':files,'sha':sha},open(f'{WEB}/version.json','w'))
shutil.rmtree(REPO+'/src');shutil.copytree(SRC+'/src',REPO+'/src')
for t in glob.glob('/home/claude/tools/*.py'):shutil.copy2(t,REPO+'/tools/')
shutil.copy2(SRC+'/build.py',REPO+'/build.py')
print('files',len(files),'MB',round(sum(os.path.getsize(f'{WEB}/{f}') for f in files)/1e6,1))
