import re
src='src/'
import base64
def _font(m):
    return 'url(data:font/woff2;base64,'+base64.b64encode(open(m.group(1),'rb').read()).decode()+')'
fontcss=re.sub(r'url\((fonts/[^)]+)\)',_font,open('fonts/fonts.css').read())
css=fontcss+'\n'+open(src+'site.css').read()
body=open(src+'body.html').read()
js='\n'.join(open(src+f).read() for f in ['core.js','learn.js','pieces.js','fx.js','studio.js','handmesh.js','hands3d.js','mxl.js','library.js','expr.js','teach.js','noire.js','sheet.js','find.js','acr.js','export.js','meter.js','todo.js','scenes.js','scenes2.js','looks.js','warm.js','ux.js','games.js','wish.js','wishx.js','wow.js','taste.js','player.js','mysong.js','infra.js','coach.js','coach2.js','coach3.js','livefind.js','jam.js','audioed.js','roll.js','montage.js','train.js','path.js','cast.js','colorpick.js','live.js','fixeng.js','fixrec.js','roblox.js','nav.js'])
head='''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>بيانو: تعلّم واعزف</title>
<meta name="theme-color" content="#0d0c0b">
<script>try{document.documentElement.dataset.look=localStorage.getItem('pianoLook')||'lacquer'}catch(e){}</script>
<style>
'''
out=head+css+'\n</style>\n</head>\n<body>\n'+body+'\n<script>\n{\n'+js+'\n}\n</script>\n</body>\n</html>\n'
open('index.html','w').write(out)
open('/tmp/all.js','w').write('{\n'+js+'\n}')
print(len(out))
