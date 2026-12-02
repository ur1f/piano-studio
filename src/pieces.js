const SKILLS={rh:'اللحن باليد اليمين',lh:'اليد اليسرى',ind:'استقلالية اليدين',chd:'الكوردات',arp:'الأربيجيو',spd:'السرعة والرشاقة',scl:'السلالم',rhy:'الإيقاع',exp:'التعبير والإحساس',ped:'البيدال',jmp:'القفزات',rd:'قراءة النوتة',orn:'الزخارف'};
const TYPES={c:'كلاسيك',s:'أغاني وأفلام',e:'تمارين ودراسات'};
const LV={1:'سهل',2:'متوسط',3:'صعب'};
const PIECES=[
['Ode to Joy','نشيد الفرح','Beethoven (مبسطة)',1,'c',['rh','rd'],'أول لحن يتعلمه أغلب الناس. خمس نوتات بوضعية C بدون تحريك اليد.','ابدأ باليمين بس، وبعدين ضيف جذر الكورد باليسار.','ode'],
['Twinkle Twinkle Little Star','نجمة صغيرة','تراثي (Ah vous dirai-je)',1,'c',['rh','rhy'],'لحن قصير يعلمك القفزة من C إلى G والعد المنتظم.','عدّ بصوت عالي 1-2-3-4 وأنت تعزف.','twinkle'],
['طلع البدر علينا','Tala\'a al-Badru','تراثي (نسخة مبسطة للبيانو)',1,'s',['rh','rhy'],'لحن مألوف وسهل تحفظه بالأذن، وتعزفه بيد وحدة.','دوّر نسخة مبسطة بمقام يناسب البيانو، لأن بعض المقامات الشرقية فيها أرباع تون.',''],
['Minuet in G major','مينويت صول','Christian Petzold (دفتر آنا ماغدالينا باخ)',1,'c',['ind','rd','rhy'],'أول قطعة كلاسيكية حقيقية بيدين مستقلتين، بإيقاع 3/4.','تمرّن كل يد لحالها أسبوع، وبعدين اجمعهم ببطء.','minuet'],
['The Happy Farmer','الفلاح السعيد','Schumann, Op. 68 No. 10',1,'c',['lh','ind'],'اللحن هنا في اليد اليسار، فتقوّي يدك الضعيفة.','خلّ اللحن في اليسار أقوى، والكوردات في اليمين خفيفة.',''],
['Canon in D (مبسطة)','كانون','Pachelbel',1,'c',['chd','lh'],'ثمانية كوردات تتكرر. ممتاز للتنقل بين الكوردات.','احفظ تسلسل الكوردات أول: D A Bm F#m G D G A.','canon'],
['Let It Be','','The Beatles',1,'s',['chd','rhy'],'كوردات C G Am F اللي تعلمتها في الأساسيات بالضبط.','العب الكوردات بإيقاع ثابت باليمين، والجذر باليسار.',''],
['Someone Like You','','Adele',1,'s',['chd','arp'],'الكوردات مكسّرة باليمين بنمط ثابت، تدريب ممتاز على الأربيجيو البسيط.','ابدأ بالكوردات مضروبة مع بعض، بعدين كسّرها.',''],
['Hallelujah','','Leonard Cohen',1,'s',['chd','rhy'],'كوردات بسيطة بإيقاع 6/8 يعلمك الإحساس بالثلاثيات.','عدّ 1-2-3-4-5-6 مع تأكيد على 1 و4.',''],
['Interstellar – First Step','إنترستيلر','Hans Zimmer',1,'s',['exp','rhy'],'نمط بسيط يتكرر ويكبر بالتدريج. يعلمك الهدوء والتحكم بالصوت.','ركّز على إن كل النوتات بنفس القوة، بعدين زِد تدريجيًا.',''],
['Game of Thrones Theme','صراع العروش','Ramin Djawadi',1,'s',['rh','rhy'],'لحن مشهور بإيقاع 3/4 ونمط واضح.','انتبه للإيقاع المنقّط في أول كل مازورة.',''],
['Time (Inception)','','Hans Zimmer',1,'s',['chd','exp'],'أربع كوردات بطيئة وإحساس كبير. ممتاز للبيدال والهدوء.','غيّر البيدال مع كل كورد.',''],
['Für Elise','من أجل إليزه','Beethoven',2,'c',['arp','ped','exp'],'المقطع الأول متوسط ومشهور جدًا، ويعلمك تمرير اللحن بين اليدين.','تعلّم المقطع الأول بس أول، والمقاطع الوسطى أصعب.','elise'],
['Prelude in C major, BWV 846','مقدمة دو','J. S. Bach',2,'c',['arp','rhy','exp'],'كلها أربيجيوهات بنمط واحد. أحسن قطعة تتعلم فيها الأربيجيو والهدوء.','اعزف كل مازورة كورد مضروب أول، عشان تفهم الشكل.','bach'],
['Gymnopédie No. 1','جيمنوبيدي','Erik Satie',2,'c',['jmp','ped','exp'],'بطيئة وهادية، واليسار يقفز بين نوتة تحت وكورد فوق.','تمرّن على قفزة اليسار وعيونك على المفاتيح أول.','gymno'],
['Moonlight Sonata – 1st mvt','سوناتا ضوء القمر','Beethoven, Op. 27 No. 2',2,'c',['arp','exp','ped'],'ثلاثيات متواصلة باليمين ولحن فوقها. تعلمك توازن الصوت بين الأصابع.','خلّ الخنصر (اللحن) أقوى من الثلاثيات.','moon1'],
['Prelude in E minor, Op. 28 No. 4','مقدمة مي ماينور','Chopin',2,'c',['chd','exp','ped'],'اليسار كوردات تتغير نوتة نوتة. تعلمك الحركة الصغيرة بين الكوردات.','اسمع كيف يتغير كل كورد بنوتة وحدة بس.','chopin4'],
['Waltz in A minor, B. 150','فالس لا ماينور','Chopin',2,'c',['jmp','exp','lh'],'فالس قصير يعلمك قفزات اليد اليسرى (باص ثم كورد).','قفزة اليسار: ارجع للباص بدون ما تطالع كثير.','waltzam'],
['Sonatina in C, Op. 36 No. 1','سوناتينا دو','Clementi',2,'c',['scl','spd','lh'],'سلالم وألبرتي باس. القطعة الكلاسيكية للتدريب على الرشاقة.','تمرّن على السلالم فيها لحالها بالمترونوم.',''],
['Sonata in C, K. 545 – 1st mvt','سوناتا دو','Mozart',2,'c',['scl','spd','lh'],'أشهر سوناتا للطلاب: سلالم سريعة وألبرتي باس.','قسّم السلالم على مجموعات أصابع وتمرّن عليها بطيء.','k545'],
['Arabesque, Op. 100 No. 2','أرابيسك','Burgmüller',2,'e',['spd','ind'],'دراسة قصيرة تبني السرعة والخفة في اليدين.','ابدأ بنص السرعة وخلي النوتات متساوية.',''],
['Invention No. 1, BWV 772','إنفنشن 1','J. S. Bach',2,'c',['ind','rd'],'كل يد تعزف لحن مستقل. أقوى تمرين للاستقلالية.','تمرّن كل يد لحالها لين تحفظها، وبعدين اجمعهم ببطء شديد.',''],
['River Flows in You','','Yiruma',2,'s',['arp','ped','exp'],'لحن جميل مع أربيجيو مستمر باليسار.','تمرّن على نمط اليسار لحاله لين يصير أوتوماتيكي.',''],
['Kiss the Rain','','Yiruma',2,'s',['exp','arp'],'هادية وتعلمك التعبير والتحكم بالصوت.','لا تستعجل، خلّ اللحن يتنفس.',''],
['Comptine d\'un autre été','كومبتين','Yann Tiersen',2,'s',['lh','spd','ind'],'اليسار يتحرك بسرعة ثابتة واليمين يعزف لحن بسيط.','اليسار أول لين تقدر تعزفه وأنت تسولف.',''],
['Nuvole Bianche','نوفولي بيانكي','Ludovico Einaudi',2,'s',['arp','exp'],'تكرار هادئ مع بناء تدريجي. تعلمك الصبر والتحكم بالقوة.','ركّز على الفرق بين الهادي والقوي.',''],
['Experience','','Ludovico Einaudi',2,'s',['arp','spd'],'أربيجيوهات متواصلة تسرع وتكبر. تدريب ممتاز للتحمل.','ابدأ بطيء وزِد السرعة مع الأسابيع.',''],
['Clair de Lune','ضوء القمر','Debussy',3,'c',['exp','ped','arp'],'من أجمل القطع، فيها تحكم دقيق بالصوت والبيدال.','اسمع تسجيلات كثيرة قبل ما تبدأ.','clair'],
['Nocturne, Op. 9 No. 2','نوكتورن','Chopin',3,'c',['orn','exp','jmp','ped'],'لحن غنائي بزخارف، ويسار يقفز بشكل واسع.','تعلّم الزخارف بطيء جدًا وبعدها خلها تطلع طبيعية.','noct92'],
['Rondo alla Turca','المارش التركي','Mozart, K. 331',3,'c',['spd','orn','chd'],'سريعة ومليانة حياة. تبني الرشاقة والكوردات المكسورة.','قسّمها مقاطع، وكل مقطع بالمترونوم.','turca'],
['Moonlight Sonata – 3rd mvt','ضوء القمر: الحركة الثالثة','Beethoven',3,'c',['arp','spd'],'أربيجيوهات سريعة جدًا صاعدة. اختبار حقيقي للسرعة.','لا تبدأها قبل ما تتقن الأربيجيو بكل المقامات.','moon3'],
['Fantaisie-Impromptu','فانتازيا إمبرومبتو','Chopin, Op. 66',3,'c',['spd','ind','arp'],'4 نوتات ضد 3 بين اليدين. من أصعب تمارين الاستقلالية.','تمرّن على 4 ضد 3 بالتصفيق قبل البيانو.',''],
['Arabesque No. 1','أرابيسك 1','Debussy',3,'c',['arp','ind','exp'],'أربيجيوهات ناعمة وإيقاع 2 ضد 3.','خلّ اليدين خفيفة وكأنها تطفو.','arab1'],
['Prelude in C# minor, Op. 3 No. 2','مقدمة دو# ماينور','Rachmaninoff',3,'c',['chd','jmp','exp'],'كوردات كبيرة وقوية وقفزات. تبني القوة والثقة.','تمرّن على القفزات بعيون مغمضة بعد ما تحفظها.',''],
['Merry-Go-Round of Life','دوامة الحياة','Joe Hisaishi',3,'s',['jmp','rhy','exp'],'فالس بقفزات يسار واسعة وتغيرات كثيرة.','اليسار هو الأساس: باص ثم كورد، تمرّن عليه لحاله.',''],
['He\'s a Pirate','قراصنة الكاريبي','Klaus Badelt / Hans Zimmer',3,'s',['spd','chd'],'سريعة وحماسية، فيها كوردات وأوكتافات.','خفّف السرعة للنص وارفعها بالتدريج.',''],
['Golden Hour','','JVKE',3,'s',['spd','arp'],'أربيجيوهات سريعة وتنقلات في كل البيانو.','تمرّن على المقدمة لحالها لين تصير نظيفة.',''],
['Greensleeves','غرين سليفز','تراثي إنجليزي (مبسطة)',1,'c',['rh','rhy','exp'],'لحن هادئ بإيقاع 3/4 ومرافقة بسيطة باليسار، يعلمك الغناء باللحن.','خلّ أول نبضة في كل مازورة أوضح شوي من الباقي.','greens'],
['Gnossienne No. 1','نوسيين رقم 1','Erik Satie',2,'c',['exp','rhy','orn'],'لحن غامض بزخارف صغيرة فوق مرافقة ثابتة. ممتاز للإحساس والتحكم بالصوت.','اليسار ثابت ومتساوي كأنه ساعة، واليمين حر ويتنفّس.','gnoss1'],
['The Entertainer','المسلّي','Scott Joplin',2,'s',['jmp','rhy','ind'],'راغتايم مرح: اليسار يقفز بين الجذر والكورد، واليمين متقطع. تمرين قفزات رائع.','تمرّن على اليسار لحاله لين تصير القفزة بدون ما تطالع.','enter'],
['Air on the G String','آريا على وتر صول','J. S. Bach (توزيع للبيانو)',2,'c',['exp','ped','ind'],'لحن طويل ممدود فوق خط باص يمشي. يعلمك الليغاتو والغناء بالأصابع.','بدّل البيدال مع كل تغيير كورد بالضبط، لا قبل ولا بعد.','airg'],
['Pathétique – 2nd mvt','الباثيتيك، الحركة الثانية','Beethoven, Op. 13',2,'c',['exp','ind','ped'],'لحن هادئ في الصوت الأعلى ومرافقة داخلية بنفس اليد. درس في توازن الأصوات.','اللحن بالخنصر والبنصر أقوى، والنوتات الداخلية همس.','pathe2'],
['Nocturne in C# minor (posth.)','نوكتورن في C# الصغير','Chopin, B. 49',3,'c',['exp','orn','ped'],'لحن حزين بزخارف سريعة حرة. يعلمك الروباتو.','الزخارف السريعة تعزفها خفيفة وما تخرب نبض اليسار.','nocsharp'],
['Prelude in C minor, BWV 847','مقدمة باخ في C الصغير','J. S. Bach, WTC I',3,'c',['spd','ind','rd'],'نوتات سريعة متساوية باليدين. تمرين ممتاز للرشاقة والانتظام.','ابدأ 50% من السرعة واستخدم "سرعة تتدرّج" على كل 4 مازورات.','bwv847'],
['Maple Leaf Rag','ميبل ليف راغ','Scott Joplin',3,'s',['jmp','spd','rhy'],'أشهر راغتايم. قفزات يسار سريعة وأوكتافات.','قسّمها مقاطع: كل مقطع 16 مازورة لحاله.','maple'],
['Liebestraum No. 3','حلم الحب رقم 3','Franz Liszt',3,'c',['exp','arp','ped'],'لحن في الوسط بين أربيجيوهات اليدين. قطعة تعبيرية كبيرة.','دوّر اللحن في الإبهام وخلّ الأربيجيو حوله خفيف.','liebes'],
['Hanon – The Virtuoso Pianist (1–20)','تمارين هانون','C.-L. Hanon',1,'e',['spd','ind'],'تمارين أصابع يومية. 5 دقايق قبل التمرين تكفي.','لا تعزفها بقوة. الهدف أصابع متساوية ومرتاحة.',''],
['Czerny Op. 599 (مختارات)','تشيرني 599','Carl Czerny',1,'e',['rd','spd'],'دراسات قصيرة متدرجة للمبتدئين.','تمرّن على وحدة جديدة كل أسبوع.',''],
['السلالم والأربيجيو في كل المقامات','Scales & Arpeggios','تمرين أساسي',2,'e',['scl','arp','spd'],'أساس كل عازف. مقام جديد كل أسبوع.','استخدم صفحة الدروس تسمع كل سلم وتشوف أصابعه.',''],
['25 Études, Op. 100','25 دراسة','Burgmüller',2,'e',['exp','spd'],'كل دراسة لها اسم وإحساس. موسيقى حلوة وتمرين بنفس الوقت.','ابدأ بـ La Candeur وArabesque وLa Chevaleresque.',''],
['School of Velocity, Op. 299','مدرسة السرعة','Carl Czerny',3,'e',['spd','scl'],'دراسات للسرعة للمستوى المتقدم.','دراسة وحدة تتقنها أحسن من عشر نص نص.','']
].map((p,i)=>({id:i,t:p[0],ar:p[1],by:p[2],lv:p[3],ty:p[4],sk:p[5],why:p[6],tip:p[7],demo:p[8]}));

const pf={lv:0,ty:'',sk:new Set(),mine:'',q:''};let pStatus=store.get('pieceStatus',{});
const chipsHTML=(arr,key)=>arr.map(([v,l])=>`<button class="chipb" data-${key}="${v}">${l}</button>`).join('');
$('#fLevel').insertAdjacentHTML('beforeend',chipsHTML([[0,'الكل'],[1,'سهل'],[2,'متوسط'],[3,'صعب']],'flv'));
$('#fType').insertAdjacentHTML('beforeend',chipsHTML([['','الكل'],...Object.entries(TYPES)],'fty'));
$('#fSkill').insertAdjacentHTML('beforeend',chipsHTML(Object.entries(SKILLS),'fsk'));
$('#fMine').insertAdjacentHTML('beforeend',chipsHTML([['','الكل'],['1','أتعلمها'],['2','خلصتها']],'fmi'));
function renderPieces(){
  $$('[data-flv]').forEach(b=>b.classList.toggle('sel',+b.dataset.flv===pf.lv));$$('[data-fty]').forEach(b=>b.classList.toggle('sel',b.dataset.fty===pf.ty));
  $$('[data-fsk]').forEach(b=>b.classList.toggle('sel',pf.sk.has(b.dataset.fsk)));$$('[data-fmi]').forEach(b=>b.classList.toggle('sel',b.dataset.fmi===pf.mine));
  const q=pf.q.trim().toLowerCase();
  const list=PIECES.filter(p=>(!pf.lv||p.lv===pf.lv)&&(!pf.ty||p.ty===pf.ty)&&[...pf.sk].every(s=>p.sk.includes(s))&&(!pf.mine||String(pStatus[p.id]||0)===pf.mine)&&(!q||(p.t+' '+p.ar+' '+p.by).toLowerCase().includes(q))).sort((a,b)=>a.lv-b.lv);
  $('#pcCount').textContent=`${list.length} معزوفة`;
  if(!list.length){$('#pcGrid').innerHTML='<div class="empty">ما فيه معزوفة بهالفلاتر. جرّب تشيل مهارة أو تغيّر المستوى.</div>';return}
  $('#pcGrid').innerHTML=list.map(p=>{const st=pStatus[p.id]||0,yt='https://www.youtube.com/results?search_query='+encodeURIComponent(p.t+' '+p.by.split('(')[0]+' piano tutorial'),im='https://imslp.org/index.php?search='+encodeURIComponent(p.t.split('(')[0]+' '+p.by.split(',')[0]);
    return `<article class="pc"><div class="tags"><span class="lv lv${p.lv}">${LV[p.lv]}</span><span class="tag">${TYPES[p.ty]}</span>${p.demo&&p.demo!=='twinkle'?'<span class="tag full">نوتات كاملة باليدين</span>':''}</div>
    <h3 class="${/[a-z]/i.test(p.t[0])?'ltr':''}" style="text-align:start">${esc(p.t)}</h3><div class="by">${esc(p.ar?p.ar+' · ':'')}${esc(p.by)}</div>
    <p>${esc(p.why)}</p><p class="note">نصيحة: ${esc(p.tip)}</p>
    <div class="tags">${p.sk.map(s=>`<span class="tag">${SKILLS[s]}</span>`).join('')}</div>
    <div class="acts"><button class="st s${st}" data-st="${p.id}">${['＋ أتعلمها','أتعلمها ✓','خلصتها ✓✓'][st]}</button>${p.demo?`<button class="pri" data-demo="${p.demo}">تدرّب عليها</button>`:`<button data-mid="1" title="لو عندك ملف MIDI لها تقدر تتدرب عليه بنفس الأدوات">افتح ملف MIDI أو MusicXML لها</button>`}<a href="${yt}" target="_blank" rel="noopener">يوتيوب</a>${p.ty!=='s'?`<a href="${im}" target="_blank" rel="noopener">النوتة (IMSLP)</a>`:''}</div></article>`}).join('')}
$('#pieces').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.flv!=null)pf.lv=+d.flv;else if(d.fty!=null)pf.ty=d.fty;else if(d.fsk!=null){pf.sk.has(d.fsk)?pf.sk.delete(d.fsk):pf.sk.add(d.fsk)}else if(d.fmi!=null)pf.mine=d.fmi;
  else if(d.st!=null){pStatus[d.st]=((pStatus[d.st]||0)+1)%3;store.set('pieceStatus',pStatus)}
  else if(d.mid){location.hash='#studio';setTimeout(()=>$('#stMidFile').click(),80);return}else if(d.demo){location.hash='#studio';setTimeout(()=>window.loadDemo&&loadDemo(d.demo),50);return}else return;renderPieces()});
$('#pcSearch').addEventListener('input',e=>{pf.q=e.target.value;renderPieces()});
renderPieces();
