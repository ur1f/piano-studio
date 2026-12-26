import re
src='src/'
import base64
def _font(m):
    return 'url(data:font/woff2;base64,'+base64.b64encode(open(m.group(1),'rb').read()).decode()+')'
fontcss=re.sub(r'url\((fonts/[^)]+)\)',_font,open('fonts/fonts.css').read())
css=fontcss+'\n'+open(src+'site.css').read()
body=open(src+'body.html').read()
js='\n'.join(open(src+f).read() for f in ['core.js','learn.js','pieces.js','fx.js','handsplit.js','fingers.js','studio.js','handmesh.js','hands3d.js','outro.js','mxl.js','library.js','expr.js','teach.js','noire.js','sheet.js','find.js','acr.js','export.js','meter.js','todo.js','scenes.js','scenes2.js','looks.js','warm.js','ux.js','games.js','wish.js','wishx.js','wow.js','taste.js','player.js','mysong.js','infra.js','coach.js','coach2.js','coach3.js','livefind.js','jam.js','audioed.js','roll.js','montage.js','train.js','path.js','cast.js','colorpick.js','live.js','fixeng.js','fixrec.js','roblox.js','nav.js','noirex.js'])
head='''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>بيانو: تعلّم واعزف</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23161412'/%3E%3Crect x='5' y='8' width='22' height='16' rx='2' fill='%23efe3c8'/%3E%3Cg fill='%23161412'%3E%3Crect x='9' y='8' width='3' height='9'/%3E%3Crect x='14.5' y='8' width='3' height='9'/%3E%3Crect x='20' y='8' width='3' height='9'/%3E%3C/g%3E%3Cpath d='M5 26h22' stroke='%23d4ad62' stroke-width='2'/%3E%3C/svg%3E">
<meta name="theme-color" content="#0d0c0b">
<script>try{document.documentElement.dataset.look=localStorage.getItem('pianoLook')||'lacquer'}catch(e){}</script>
<style>
'''
out=head+css+'\n</style>\n</head>\n<body>\n'+body+'\n<script>\n{\n'+js+'\n}\n</script>\n</body>\n</html>\n'
open('index.html','w').write(out)
open('/tmp/all.js','w').write('{\n'+js+'\n}')
print(len(out))
