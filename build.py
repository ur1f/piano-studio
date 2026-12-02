import re
src='src/'
css=open(src+'site.css').read()
body=open(src+'body.html').read()
js='\n'.join(open(src+f).read() for f in ['core.js','learn.js','pieces.js','fx.js','studio.js','mysong.js','coach.js','coach2.js','jam.js','audioed.js','roll.js','montage.js','train.js'])
head='''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>بيانو: تعلّم واعزف</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Readex+Pro:wght@500;700&family=Noto+Music&display=swap" rel="stylesheet">
<style>
'''
out=head+css+'\n</style>\n</head>\n<body>\n'+body+'\n<script>\n{\n'+js+'\n}\n</script>\n</body>\n</html>\n'
open('index.html','w').write(out)
open('/tmp/all.js','w').write('{\n'+js+'\n}')
print(len(out))
