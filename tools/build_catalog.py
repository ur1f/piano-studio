import math
import json,glob,os,re,math,collections
IT='/tmp/lib/items';OUT='/home/claude/piano-redesign';os.makedirs(OUT,exist_ok=True)
COMP={'beethoven':'بيتهوفن','mozart':'موتسارت','chopin':'شوبان','joplin':'سكوت جوبلن','bach':'باخ','schubert':'شوبرت','schumann':'شومان','haydn':'هايدن','liszt':'ليست','debussy':'ديبوسي','ravel':'رافيل','rachmaninoff':'رخمانينوف','brahms':'برامز','satie':'ساتي','tchaikovsky':'تشايكوفسكي','prokofiev':'بروكوفييف','glinka':'غلينكا','balakirev':'بالاكيريف','scriabin':'سكريابين','pachelbel':'باخلبل','scarlatti':'سكارلاتي','petzold':'بيتزولد','handel':'هاندل','grieg':'غريغ','dvorak':'دفورجاك','medtner':'ميدتنر','couperin':'كوبران','kozeluch':'كوجيلوخ','traditional':'تراثي'}
SKIP={'mt-hungarian-sonata','mt-g-minor-bach-original','mt-g-minor-bach','mt-gymnopdie-no-1-satie','mt-the-entertainer-scott-joplin','mt-maple-leaf-rag-scott-joplin','mt-prlude-opus-28-no-4-in-e-minor-chopin','mt-sonata-no-16-1st-movement-k-545','mt-sonate-no-14-moonlight-1st-movement','mt-sonate-no-14-moonlight-3rd-movement','mt-sonate-no-8-pathetique-2nd-movement','asap-bach-prelude-bwv-846','wam-11-3','jop-entertainer'}
MT={ # id: (title, arabic, composer key, type)
'mt-12-variations-of-twinkle-twinkle-little-':('12 Variations on "Ah vous dirai-je, Maman", K. 265','تنويعات نجمة صغيرة','mozart','c'),
'mt-arabesque-l-66-no-1-in-e-major':('Arabesque No. 1','أرابيسك رقم 1','debussy','c'),
'mt-ave-maria-d839-schubert-solo-piano-arrg':('Ave Maria, D. 839 (piano)','آفي ماريا','schubert','c'),
'mt-bach-minuet-in-g-major-bwv-anh-114':('Minuet in G, BWV Anh. 114','مينويت صول','petzold','c'),
'mt-bach-toccata-and-fugue-in-d-minor-piano-':('Toccata and Fugue in D minor (piano)','توكاتا وفوغ في D الصغير','bach','c'),
'mt-beethoven-symphony-no-5-1st-movement-pia':('Symphony No. 5, 1st mvt (piano)','السمفونية الخامسة، الحركة الأولى','beethoven','c'),
'mt-canon-in-d-easy':('Canon in D (easy)','كانون (مبسطة)','pachelbel','c'),
'mt-canon-in-d':('Canon in D','كانون','pachelbel','c'),
'mt-carol-of-the-bells-easy-piano':('Carol of the Bells (easy)','ترنيمة الأجراس (مبسطة)','traditional','s'),
'mt-carol-of-the-bells':('Carol of the Bells','ترنيمة الأجراس','traditional','s'),
'mt-chopin-ballade-no-1-in-g-minor-op-23':('Ballade No. 1, Op. 23','البالاد الأولى','chopin','c'),
'mt-chopin-nocturne-op-9-no-1':('Nocturne Op. 9 No. 1','نوكتورن Op. 9 رقم 1','chopin','c'),
'mt-chopin-nocturne-op-9-no-2-e-flat-major':('Nocturne Op. 9 No. 2','نوكتورن Op. 9 رقم 2','chopin','c'),
'mt-clair-de-lune-debussy':('Clair de Lune','ضوء القمر','debussy','c'),
'mt-dance-of-the-sugar-plum-fairy':('Dance of the Sugar Plum Fairy','رقصة جنية السكر','tchaikovsky','c'),
'mt-danse-villageoise-beethoven':('Danse villageoise','رقصة القرية','beethoven','c'),
'mt-erik-satie-gymnopedie-no-1':('Gymnopédie No. 1','جيمنوبيدي رقم 1','satie','c'),
'mt-flight-of-the-bumblebee':('Flight of the Bumblebee','طيران النحلة','traditional','c'),
'mt-fur-elise-beethoven-for-beginner-piano':('Für Elise (beginner)','من أجل إليزه (للمبتدئ)','beethoven','c'),
'mt-fur-elise-fingered':('Für Elise','من أجل إليزه','beethoven','c'),
'mt-gnossienne-no-1':('Gnossienne No. 1','نوسيين رقم 1','satie','c'),
'mt-greensleeves-for-piano-easy-and-beautifu':('Greensleeves','غرين سليفز','traditional','s'),
'mt-happy-birthday-to-you-c-major':('Happy Birthday','سنة حلوة','traditional','s'),
'mt-hungarian-dance-no-5-in-g-minor':('Hungarian Dance No. 5','الرقصة المجرية رقم 5','brahms','c'),
'mt-j-s-bach-air-on-the-g-string-piano-arran':('Air on the G String (piano)','آريا على وتر صول','bach','c'),
'mt-la-campanella-grandes-etudes-de-paganini':('La Campanella','لا كامبانيلا','liszt','c'),
'mt-lacrimosa-requiem':('Lacrimosa (Requiem)','لاكريموزا من القداس الجنائزي','mozart','c'),
'mt-liebestraum-no-3-in-a-major':('Liebestraum No. 3','حلم الحب رقم 3','liszt','c'),
'mt-minuet-in-g-major-bach':('Minuet in G (arr.)','مينويت صول (توزيع)','petzold','c'),
'mt-nocturne-in-c-sharp-minor':('Nocturne in C# minor, B. 49','نوكتورن في C# الصغير','chopin','c'),
'mt-nocturne-no-20-in-c-minor':('Nocturne in C minor','نوكتورن في C الصغير','chopin','c'),
'mt-ode-to-joy-easy-variation':('Ode to Joy (in G)','نشيد الفرح (في G)','beethoven','c'),
'mt-passacaglia':('Passacaglia (Handel)','باساكاليا','handel','c'),
'mt-passacaglia2':('Passacaglia (Handel), version 2','باساكاليا (نسخة ثانية)','handel','c'),
'mt-piano-sonata-no-11-k-331-3rd-movement-ro':('Rondo alla Turca, K. 331','روندو ألا توركا','mozart','c'),
'mt-prelude-i-in-c-major-bwv-846-well-temper':('Prelude in C, BWV 846','مقدمة في C','bach','c'),
'mt-prelude-no-2-bwv-847-in-c-minor':('Prelude in C minor, BWV 847','مقدمة في C الصغير','bach','c'),
'mt-schubert-serenade-standchen-by-lizst':('Ständchen (Serenade), arr. Liszt','السيرينادة','schubert','c'),
'mt-swan-lake':('Swan Lake (theme)','بحيرة البجع','tchaikovsky','c'),
'mt-the-entertainer-scott-joplin-1902':('The Entertainer','المسلّي','joplin','r'),
'mt-wa-mozart-marche-turque-turkish-march-fi':('Turkish March (fingered)','المارش التركي (بأرقام الأصابع)','mozart','c'),
'mt-waltz-in-a-minorchopin':('Waltz in A minor, B. 150','فالس في A الصغير','chopin','c'),
'mt-waltz-of-the-flowers':('Waltz of the Flowers','فالس الزهور','tchaikovsky','c'),
'mt-waltz-opus-64-no-2-in-c-minor':('Waltz Op. 64 No. 2','فالس Op. 64 رقم 2','chopin','c')}
LVB_NICK={8:('Pathétique','الباثيتيك'),14:('Moonlight','ضوء القمر'),17:('Tempest','العاصفة'),21:('Waldstein','فالدشتاين'),23:('Appassionata','أباسيوناتا'),26:('Les Adieux','الوداع'),29:('Hammerklavier','هامركلافير'),15:('Pastoral','الريفية'),24:('À Thérèse','لتيريز')}
WAM_K={1:'K. 279',2:'K. 280',3:'K. 281',4:'K. 282',5:'K. 283',6:'K. 284',7:'K. 309',8:'K. 310',9:'K. 311',10:'K. 330',11:'K. 331',12:'K. 332',13:'K. 333',14:'K. 457',15:'K. 545',16:'K. 498a',17:'K. 576'}
ORD=['','الأولى','الثانية','الثالثة','الرابعة']
KEYN=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];KEYM=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B']  # usual spellings: D-flat major, C-sharp minor
MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]
def corr(a,b):
    ma=sum(a)/12;mb=sum(b)/12;num=sum((x-ma)*(y-mb) for x,y in zip(a,b));den=math.sqrt(sum((x-ma)**2 for x in a)*sum((y-mb)**2 for y in b));return num/den if den else 0
def keyof(ns,sig=None):
    pc=[0]*12
    for n in ns:pc[n[0]%12]+=n[2]
    best=(-9,0,0)
    for t in range(12):
        for mode,prof in((0,MAJ),(1,MIN)):
            if sig is not None and t!=(sig if mode==0 else (sig+9)%12):continue  # only the two keys the key signature allows
            r=corr(pc,prof[-t:]+prof[:-t]);best=max(best,(r,t,mode))
    return (KEYM if best[2] else KEYN)[best[1]]+(' الصغير' if best[2] else ' الكبير'),best[1],best[2]
def feats(d,bpm):
    ns=d['n'];sp=60/bpm;dur=(max(n[1]+n[2] for n in ns))*sp
    by={'R':[],'L':[]}
    for n in ns:by[n[3]].append(n)
    F={'dur':dur}
    def onsets(L):
        g=collections.OrderedDict()
        for n in L:g.setdefault(round(n[1],3),[]).append(n[0])
        return list(g.items())
    oR,oL=onsets(by['R']),onsets(by['L'])
    win=[];peak=0
    # densest 4-second window of onsets (either hand)
    allo=sorted(set([t for t,_ in oR]+[t for t,_ in oL]));j=0
    cnts=[]
    for i,t in enumerate(allo):
        while allo[i]-allo[j]>4/sp:j+=1
        cnts.append(i-j+1)
    cnts.sort();F['nps_peak']=(cnts[int(len(cnts)*.8)] if cnts else 0)/4;F['nps']=len(allo)/max(1,dur)
    F['poly']=sum(len(p) for _,p in oR+oL)/max(1,len(oR)+len(oL))
    F['chord3']=sum(1 for _,p in oR+oL if len(p)>=3)/max(1,len(oR)+len(oL))
    # widest stretch one hand needs, ignoring the odd rolled chord: the 97th percentile, not the single widest
    sp_=sorted(max(p)-min(p) for _,p in oR+oL if len(p)>1);F['span']=sp_[min(len(sp_)-1,int(len(sp_)*.97))] if sp_ else 0
    F['lh_rate']=len(oL)/max(1,dur);F['hands']=2 if oL and oR else 1
    def leaps(o):
        # a real shift of the hand: the two moments together need more than an octave and a bit, and the new one starts well
        # away from the old (a broken chord inside one hand position is not a leap)
        c=0
        for (t1,p1),(t2,p2) in zip(o,o[1:]):
            lo,hi=min(p1),max(p1);gap=max(lo-max(p2),min(p2)-hi,0)
            if (t2-t1)*sp<.45 and max(hi,max(p2))-min(lo,min(p2))>14 and gap>=7:c+=1
        return c/max(1,len(o))
    F['leapL']=leaps(oL);F['leapR']=leaps(oR)
    blacks=sum(1 for n in ns if n[0]%12 in(1,3,6,8,10));F['acc']=blacks/len(ns)
    def runs(o):
        r=0;c=0;prev=None
        for t,p in o:
            m=max(p)
            if prev is not None and len(p)==1 and 0<abs(m-prev)<=2:c+=1
            else:
                if c>=6:r+=1
                c=0
            prev=m
        return r
    F['runs']=runs(oR)+runs(oL)
    def arps(o):
        c=0
        for a,b,cc in zip(o,o[1:],o[2:]):
            x=[max(a[1]),max(b[1]),max(cc[1])];i1,i2=x[1]-x[0],x[2]-x[1]
            if 3<=abs(i1)<=5 and 3<=abs(i2)<=5 and (i1>0)==(i2>0):c+=1
        return c/max(1,len(o))
    F['arpR']=arps(oR);F['arpL']=arps(oL)
    lr=[t for t,_ in oL];rr=set(t for t,_ in oR)
    F['indep']=sum(1 for t in lr if t not in rr)/max(1,len(lr)) if lr else 0
    F['short']=sum(1 for n in ns if n[2]*sp<.09)/len(ns)
    # ornaments the way they look in the notes: a quick note a step from the long note it leans on (a written-out grace note or
    # turn), or a trill (two neighbouring notes alternating fast). Plain fast passages are not ornaments.
    def orns(L):
        L=sorted(L,key=lambda n:n[1]);c=0;k=0
        while k<len(L)-1:
            a,b=L[k],L[k+1]
            alone=k==0 or (a[1]-L[k-1][1])*sp>=.25
            if alone and a[2]*sp<.12 and (b[1]-a[1])*sp<.15 and 0<abs(b[0]-a[0])<=2 and b[2]>=4*a[2]:c+=1;k+=1;continue
            j=k
            while j+1<len(L) and L[j+1][2]*sp<.15 and (L[j+1][1]-L[j][1])*sp<.15 and 0<abs(L[j+1][0]-L[j][0])<=2 and (j-k<1 or L[j+1][0]==L[j-1][0]):j+=1
            if j-k>=4:c+=1;k=j
            k+=1
        return c
    F['orn']=orns(by['R'])+orns(by['L'])
    F['lhvar']=len(set(n[0] for n in by['L']))/max(1,len(by['L'])) if by['L'] else 0
    return F
# level: a linear model fitted (ridge, cross-validated) to Henle Verlag's published difficulty levels for the 277 library pieces
# that have one (from the CIPI index of Ramoneda et al., MIT-licensed repo RubricNet), plus the folk tunes as the easiest.
# Only the fitted weights are used here; no Henle level is stored or shown. Gives a Henle-like 1-9 score; the app's 5 levels
# are Henle 1-2, 3-4, 5-6, 7, 8-9 (Henle's own bands: 1-3 easy, 4-6 medium, 7-9 difficult). Cross-validated against Henle: 62% exact and 0.42 levels off on average (before: 41%, 0.70).
FIT={"mu": [5.707286432160804, 4.306090886648398, 0.0596059465851114, 4.28391959798995, 0.035969198044959676, 0.2935975641187922, 0.2485895095590013, 0.03564495547804532, 2.226216324834982, 1.2425222037819106, 3.620918782485299, 0.08941108489715861, 1.2749062219713767, 0.6984924623115578], "sd": [3.0125987011269872, 2.2257241285773133, 0.08596602030137342, 3.8012551115715048, 0.07690673788079194, 0.19013803733010368, 0.2317886672578128, 0.11058730080006898, 1.9734575968275936, 0.6084917682165583, 4.080972935187645, 0.09052298614521238, 0.2930347093376102, 0.4589125660987276], "b": [0.39841416478557035, 0.17246914724645993, -0.31057790931381735, 0.05409036276957111, 0.20200158536350535, 0.2520622403241746, -0.0061734086298517715, 0.10918358120208548, 0.3368403032570676, 0.7713266309129668, -0.0688103787644261, -0.08477585101991222, 0.5734993471397125, 0.9180114272227364, 4.7730483862945725], "A": 1.1748403305497854, "C": 5.819984935977907}
def level(F):
    v=[min(F['nps_peak'],14),min(F['nps'],10),F['chord3'],max(F['span']-7,0),F['leapL']+F['leapR'],F['acc'],F['indep']*(F['hands']==2),F['short'],F['lh_rate'],
       math.log1p(F['dur']/60),F['runs']/max(1,F['dur']/60),F['arpR']+F['arpL'],F['poly'],1.0 if F['hands']==2 else 0.0]
    z=sum((x-m)/sd*b for x,m,sd,b in zip(v,FIT['mu'],FIT['sd'],FIT['b']))+FIT['b'][-1]
    return FIT['C']+FIT['A']*(z-FIT['C'])
def tempo_txt(b):return 'بطيئة' if b<70 else 'متوسطة' if b<110 else 'سريعة' if b<150 else 'سريعة جدًا'
BAROQUE=('باخ','هاندل','سكارلاتي','كوبران');CLASSIC=('موتسارت','هايدن','كليمنتي','كوزيلوخ')
def describe(F,key,ts,bpm,lv,comp='',ty='c'):
    parts=[];sk=[];tips=[]
    if F['hands']==1:parts.append('لحن بيد وحدة');sk.append('rh');tips.append('غنِّ اللحن بصوتك وأنت تعزفه، يثبت بالذاكرة أسرع.')
    if F['arpR']>.12 or F['arpL']>.12:
        who='باليمين' if F['arpR']>=F['arpL'] else 'باليسار';parts.append('أربيجيو '+who);sk.append('arp');tips.append('اضغط كل مجموعة أربيجيو ككورد واحد أول، وبعدين فكّها نوتة نوتة.')
    if F['chord3']>.25:parts.append('كوردات كثيرة');sk.append('chd');tips.append('حط اليد على شكل الكورد قبل ما تضغط، ولا تطالع الأصابع وحدة وحدة.')
    if F['runs']>=6 and F['runs']/max(1,F['dur']/60)>=1:parts.append('ممرات سريعة نوتة ورا نوتة');sk.append('scl');tips.append('تمرّن على الممرات بإيقاعات منقّطة (طويلة قصيرة) وبعدين رجّعها متساوية.')
    if F['leapL']>.04:parts.append('قفزات كبيرة باليسار');sk.append('jmp');tips.append('عيونك على المكان الجاي قبل القفزة، واليد تتحرك بدري.')
    if F['indep']>.45 and F['hands']==2:parts.append('اليدين مستقلات');sk.append('ind');tips.append('كل يد لحالها لين تحفظها، وبعدين اجمعهم على 50% من السرعة.')
    if F['lhvar']>.35 and F['hands']==2 and F['indep']>.3:sk.append('lh')
    if F['nps_peak']>7:sk.append('spd');tips.append('استخدم "سرعة تتدرّج" على كل 4 مازورات بدل ما تعزفها كاملة بسرعة.')
    if F['orn']>=4 and F['orn']/max(1,F['dur']/60)>=1:sk.append('orn');tips.append('الزخارف خفيفة وسريعة، والنبض الأساسي ما يتأثر.')
    # expression for slow pieces; the pedal only where the style uses it (not Bach, Handel, Scarlatti, Couperin, and in Mozart or
    # Haydn only in slow movements), and also in faster Romantic pieces with a flowing left hand
    if bpm<72 and F['hands']==2:sk.append('exp')
    base=comp in BAROQUE or ty=='h';cls=comp in CLASSIC
    if F['hands']==2 and not base and (bpm<72 or (not cls and (bpm<100 or F['arpL']>.1))):sk.append('ped');tips.append('بدّل البيدال مع كل تغيير كورد، واسمع إن الصوت ما يتلخبط.')
    if F['acc']>.35:tips.append(f'فيها مفاتيح سود كثير ({key})، تمرّن على سلّم {key.split()[0]} قبلها.')
    if not tips:tips.append('قسّمها مقاطع كل 4 مازورات، ولا تنتقل للي بعده لين يصير نظيف بسرعة 80%.')
    d=f"{key}، {ts}، سرعة {tempo_txt(bpm)} ({round(bpm)}). "+('، '.join(parts)+'.' if parts else '')
    why={1:'مناسبة للبداية.',2:'خطوة بعد البداية.',3:'مستوى متوسط.',4:'متوسط متقدم.',5:'متقدمة.'}[lv]
    reasons=[]
    if F['nps_peak']>6:reasons.append(f"تصل {F['nps_peak']:.0f} نوتات بالثانية")
    if 12<F['span']<=16:reasons.append(f"فيها امتدادات {F['span']} نص تون")
    if F['leapL']>.04:reasons.append('قفزات باليسار')
    d+=' '+why+(' ('+'، '.join(reasons)+')' if reasons and lv>=3 else '')
    return d,list(dict.fromkeys(sk))[:5],tips[:3]
def meta(d):
    i=d['id'];src=d['src']
    if src=='mt':t,ar,c,ty=MT[i];return t,ar,COMP[c],ty,'مكتبة MuseTrainer (حقوق عامة)'
    if src=='lvb':
        m=re.match(r'lvb-(\d+)-(\d+)',i);N,M=int(m[1]),int(m[2]);nk=LVB_NICK.get(N)
        return (f"Piano Sonata No. {N}"+(f" «{nk[0]}»" if nk else '')+f", mvt {M}"+(f" – {d.get('movement')}" if d.get('movement') else ''),f"سوناتا رقم {N}"+(f" «{nk[1]}»" if nk else '')+f"، الحركة {ORD[M] if M<5 else M}",COMP['beethoven'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='wam':
        m=re.match(r'wam-(\d+)-(\d+)',i);N,M=int(m[1]),int(m[2])
        return (f"Piano Sonata No. {N}, {WAM_K.get(N,'')}, mvt {M}"+(f" – {d.get('movement')}" if d.get('movement') else ''),f"سوناتا رقم {N} ({WAM_K.get(N,'')})، الحركة {ORD[M] if M<5 else M}",COMP['mozart'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='chp':N=int(i.split('-')[1]);return (f"Prelude Op. 28 No. {N}",f"مقدمة رقم {N} من Op. 28",COMP['chopin'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='dcm':
        return (d['title'],d['ar']+': '+d['title'].split(' — ')[-1],COMP.get(d['composer'],d['composer']),'c','مجموعة DCML (CC BY-NC-SA 4.0)')
    if src=='maz':
        N=int(i.split('-')[1]);t=d.get('title') or f'Mazurka {N}';return (t,'مازوركا'+(f' رقم {N}'),COMP['chopin'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='scl':
        m=re.match(r'scl-l(\d+)k(\d+)',i);return (f"Sonata K. {int(m[2])} (L. {int(m[1])})" if m else (d.get('title') or i),'سوناتا',COMP['scarlatti'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='hay':
        m=re.match(r'hay-(\d+)-(\d+)',i);return (f"Piano Sonata No. {int(m[1])}, mvt {int(m[2])}"+(f" – {d.get('movement')}" if d.get('movement') else ''),f"سوناتا رقم {int(m[1])}، الحركة {ORD[int(m[2])] if int(m[2])<5 else m[2]}",COMP['haydn'],'c','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='jop':return (d.get('title') or i,'راغتايم',COMP['joplin'],'r','نسخة Craig Sapp الرقمية (CC BY-NC-SA 4.0)')
    if src=='asap':
        rel=d['rel'];comp=rel.split('/')[0].lower();rest=rel.split('/',1)[1].replace('_',' ')
        rest=re.sub(r'^Fugue/bwv (\d+)',r'Fugue BWV \1 (WTC)',rest);rest=re.sub(r'^Prelude/bwv (\d+)',r'Prelude BWV \1 (WTC)',rest)
        rest=rest.replace('Etudes op 10/','Étude Op. 10 No. ').replace('Etudes op 25/','Étude Op. 25 No. ').replace('Ballades/','Ballade No. ').replace('Scherzos/','Scherzo ').replace('Keyboard Sonatas/','Sonata ').replace('Preludes op ','Prelude Op. ').replace('/',' – ')
        arm={'Fugue':'فوغ','Prelude':'مقدمة','Étude':'دراسة','Ballade':'بالاد','Scherzo':'شيرزو','Sonata':'سوناتا','Impromptu':'ارتجالية','Kreisleriana':'كرايسليريانا','Transcendental':'دراسة متسامية'}
        ar=next((v for k,v in arm.items() if k in rest),'قطعة')
        return (rest,ar,COMP.get(comp,comp.title()),'c','مجموعة ASAP (CC BY-NC-SA 4.0)')
    if src=='bch':num=re.search(r'bwv(\d+)',i);return (f"Chorale BWV {num[1] if num else ''}".strip(),'كورال بأربعة أصوات',COMP['bach'],'h','مجموعة music21 (حقوق عامة)')
    if src=='folk':
        b=d.get('book','');t=(d.get('title') or 'Tune').strip().rstrip('.')
        return (t,'لحن شعبي إسكتلندي' if 'airds' in b else 'أغنية شعبية ألمانية','تراثي','f','مجموعة music21 (حقوق عامة)')
def dedupe(N,tick=1/48):
    # the same key twice at the same moment (two voices sharing a notehead, or both hands): one note, the longer
    best={}
    for n in N:
        k=(round(n[1]/tick),n[0]);o=best.get(k)
        if o is None or n[2]>o[2]:best[k]=n
    keep=set(id(v) for v in best.values())
    return [n for n in N if id(n) in keep]
def tidy(N,tick=1/48):
    N=dedupe(N,tick)
    # leftovers of zero length (grace or cue notes stored with no time): a second copy of a chord note goes, a lone one joins the
    # chord it sits in (its length and hand); a fast written-out run of them (a cadenza) stays
    tiny=lambda n:n[2]<=tick+1e-6
    if not any(tiny(n) for n in N):return N
    N=[list(n) for n in N];by={}
    for n in N:by.setdefault(round(n[1]/tick),[]).append(n)
    near=lambda n,k:[x for j in range(-k,k+1) for x in by.get(round(n[1]/tick)+j,[])]
    was=[tiny(n) for n in N];drop=set()
    for idx,n in enumerate(N):
        if not was[idx]:continue
        at=near(n,1)
        if any(x is not n and x[0]==n[0] and not tiny(x) for x in at):drop.add(id(n));continue
        if any(x is not n and tiny(x) and abs(x[1]-n[1])>tick/2 for x in near(n,3)):continue
        ch=[x for x in at if x is not n and not tiny(x) and abs(x[1]-n[1])<tick/2]
        if len(ch)>=2:
            h='L' if sum(x[3]=='L' for x in ch)>=sum(x[3]=='R' for x in ch) else 'R';same=[x for x in ch if x[3]==h]
            if min(x[0] for x in same)-12<=n[0]<=max(x[0] for x in same)+12:n[2]=min(x[2] for x in same);n[3]=h;n[4]=0
    seen=set()
    for idx,n in enumerate(N):
        if not was[idx] or id(n) in drop:continue
        k=(round(n[1]/tick),n[0])
        if k in seen:drop.add(id(n))
        else:seen.add(k)
    return [n for n in N if id(n) not in drop]
import zipfile,sys as _sys
_sys.path.insert(0,'/home/claude/tools')
try:
    import lib_build as _lb;SRC={it['id']:it for it in _lb.items()}
except Exception:SRC={}
NAMEPC={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def src_key(i,d):
    # the key the score itself states (kern key token, DCML's annotated key, MusicXML key signature + mode); the note-count
    # guess got about a third of the checkable pieces wrong (a minor piece called its relative major, a dominant for a tonic)
    try:
        k=d.get('key')
        if k:
            m=re.match(r'^([A-Ga-g])([#b]*)',k)
            if m:return ((NAMEPC[m[1].lower()]+m[2].count('#')-m[2].count('b'))%12,m[1].islower()),None
        it=SRC.get(i)
        if not it or it.get('corpus'):return None,None
        p=it['path']
        if p.endswith('.krn'):
            m=re.search(r'^\*([A-Ga-g])([#-]*):',open(p,errors='ignore').read(),re.M)
            if m:return ((NAMEPC[m[1].lower()]+m[2].count('#')-m[2].count('-'))%12,m[1].islower()),None
            return None,None
        t=zipfile.ZipFile(p).read([x for x in zipfile.ZipFile(p).namelist() if x.endswith('.xml') and not x.startswith('META')][0]).decode('utf8','ignore') if p.endswith('.mxl') else open(p,errors='ignore').read()
        m=re.search(r'<key[^>]*>\s*<fifths>(-?\d+)</fifths>(?:\s*<mode>(\w+)</mode>)?',t)
        if not m:return None,None
        maj=(int(m[1])*7)%12
        if m[2] in('major','minor'):return ((maj if m[2]=='major' else (maj+9)%12),m[2]=='minor'),None
        return None,maj
    except Exception:return None,None
def hum_bpm(i):
    # a piece whose score has no tempo: the tempo real pianists play it at (median over the recorded performances)
    f=f'/tmp/human/{i}.json'
    if not os.path.exists(f):return None
    try:
        vals=[]
        for p in json.load(open(f))['perf']:
            w=p['w'];seg=sorted((w[k+1][0]-w[k][0])/(w[k+1][1]-w[k][1])*60000 for k in range(len(w)-1) if w[k+1][1]>w[k][1])
            if seg:vals.append(seg[len(seg)//2])
        vals.sort();return round(vals[len(vals)//2]) if vals else None
    except Exception:return None
cat=[];packs=[];cur={};cursz=0
TPQ=48
files=sorted(glob.glob(IT+'/*.json'),key=lambda f:(['mt','fol','bch','jop','chp','maz','scl','hay','dcm','wam','lvb','asap'].index(os.path.basename(f).split('-')[0]),f))
cal={}
for f in files:
    d=json.load(open(f));i=d['id'];d0=d
    if i in SKIP or len(d['n'])<12:continue
    if not os.path.exists(f'/tmp/human/{i}.json'):d=dict(d,n=tidy(d['n']));d0=d  # recorded performances map onto notes by position: those are tidied when they load
    bpm=d.get('bpm') or hum_bpm(i) or {'bch':72,'folk':96}.get(d['src'],96)
    tm=d.get('tm')
    if tm:
        # tempo changes: the tempo that covers most of the piece is its speed (not a slow introduction), and the notes are
        # put on that tempo's clock so the level sees the real speed of every part
        end=max(n[1]+n[2] for n in d['n']);segs=[(q,b,(tm[k+1][0] if k+1<len(tm) else end)-q) for k,(q,b) in enumerate(tm)]
        cov={}
        for q,b,L in segs:cov[b]=cov.get(b,0)+max(0,L)
        bpm=max(cov,key=cov.get)
        def sec(x,tm=tm):
            s=0.0;prev_q,prev_b=0.0,tm[0][1]
            for q,b in tm:
                if q>=x:break
                s+=(q-prev_q)*60/prev_b;prev_q,prev_b=q,b
            return s+(x-prev_q)*60/prev_b
        k=bpm/60;d=dict(d,n=[[m,sec(t)*k,(sec(t+du)-sec(t))*k,h,f] for m,t,du,h,f in d['n']])
    else:
        while bpm>200:bpm/=2
    bpm=max(30,bpm)
    if d['src']=='folk' and d['ts'] in('6/8','9/8','12/8') and bpm>120:bpm=bpm/1.5
    t,ar,comp,ty,lic=meta(d)
    F=feats(d,bpm);sc=level(F)
    sk,sig=src_key(i,d0)
    mt_=re.search(r'\bin ([A-G])(?:[- ](sharp|flat))? (major|minor)\b',t,re.I)
    if mt_ and d['src']!='maz':sk=((NAMEPC[mt_[1].lower()]+(1 if mt_[2]=='sharp' else -1 if mt_[2]=='flat' else 0))%12,mt_[3].lower()=='minor')  # a key named in the title wins (the mazurka source titles have a typo)
    if sk:key=(KEYM if sk[1] else KEYN)[sk[0]]+(' الصغير' if sk[1] else ' الكبير')
    else:key,kt,km=keyof(d['n'],sig)
    if sk:
        # a title that names a different key than the score (the source calls Op. 30 No. 4 «C Minor»; it is C-sharp minor)
        nm=['C','C-sharp','D','E-flat','E','F','F-sharp','G','A-flat','A','B-flat','B'] if sk[1] else ['C','D-flat','D','E-flat','E','F','F-sharp','G','A-flat','A','B-flat','B']
        t=re.sub(r'\bin [A-G](?:-sharp|-flat| sharp| flat)? (Major|Minor)\b',lambda m:'in '+nm[sk[0]]+(' Minor' if sk[1] else ' Major'),t,count=1)
    cal[i]=sc
    # encode
    ns=sorted(d0['n'],key=lambda n:(n[1],n[0]));enc=[];last=0
    for m,on,du,h,fi in ns:
        o=round(on*TPQ);enc+= [o-last,max(1,round(du*TPQ)),m,(1 if h=='L' else 0)*8+(fi or 0)];last=o
    meas=[round(x*TPQ) for x in d0.get('meas',[])]
    blob={'e':enc,'m':meas}
    if tm:blob['tm']=[[round(q*TPQ),b] for q,b in tm]
    sz=len(json.dumps(blob,separators=(',',':')))
    if cursz+sz>420000 and cur:packs.append(cur);cur={};cursz=0
    cur[i]=blob;cursz+=sz
    cat.append(dict(id=i,t=t,ar=ar,by=comp,ty=ty,sc=round(sc,2),k=key,ts=d['ts'],bpm=round(bpm),dur=round(F['dur']),nn=len(ns),h=F['hands'],p=len(packs),lic=lic,_F=F))
if cur:packs.append(cur)
json.dump({c['id']:c['_F'] for c in cat},open('/tmp/lib/feats.json','w'))
# levels by score thresholds
TH=[2.5,4.5,6.5,7.5]
for c in cat:
    c['lv']=1+sum(c['sc']>x for x in TH)
    c['d'],c['sk'],c['tips']=describe(c['_F'],c['k'],c['ts'],c['bpm'],c['lv'],c['by'],c['ty']);del c['_F']
for k,p in enumerate(packs):
    open(f"{OUT}/libp{k:02d}.js",'w').write('(window.LIBP=window.LIBP||{});Object.assign(LIBP,'+json.dumps(p,separators=(',',':'))+');')
open(f"{OUT}/libcat.js",'w').write('window.LIBCAT='+json.dumps({'packs':len(packs),'tpq':TPQ,'items':cat},ensure_ascii=False,separators=(',',':'))+';')
print('items',len(cat),'packs',len(packs),'catalog KB',os.path.getsize(f"{OUT}/libcat.js")//1024,'total MB',round(sum(os.path.getsize(f) for f in glob.glob(OUT+'/lib*.js'))/1e6,1))
print(collections.Counter(c['lv'] for c in cat))
for k in ['mt-fur-elise-fingered','mt-bach-minuet-in-g-major-bwv-anh-114','lvb-14-1','lvb-14-3','wam-16-1','chp-04','mt-erik-satie-gymnopedie-no-1','asap-chopin-etudes-op-10-4','mt-canon-in-d-easy','mt-happy-birthday-to-you-c-major','mt-clair-de-lune-debussy','asap-liszt-mephisto-waltz','jop-mapleleaf','mt-the-entertainer-scott-joplin-1902']:
    c=next((x for x in cat if x['id']==k),None)
    if c:print(k,c['sc'],c['lv'],c['k'],c['d'][:120])
bch=[c['sc'] for c in cat if c['ty']=='h'];fol=[c['sc'] for c in cat if c['ty']=='f']
print('chorales',min(bch),sum(bch)/len(bch),max(bch),'folk',min(fol),sum(fol)/len(fol),max(fol))
