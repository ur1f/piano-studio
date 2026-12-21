/* ================= MY SONGS: slots for songs the user brings files for =================
   copyrighted songs never ship with the app: each slot waits for a MIDI or MusicXML file the user gets himself, then plays like any library piece */
const WISH_DEF=[
 /* what Badr asked for */
 ['Another Love','Tom Odell','pop',1],['The Winner Takes It All','ABBA','pop',1],['Golden Brown','The Stranglers','pop',1],['Drowning Love','','pop',1],
 ['G Minor Bach','Luo Ni (Piano Tiles 2)','modern',1],['Pen Y Fan',"Jacob's Piano",'modern',1,'https://jacobspiano.com/?p=44103','ملفها الرسمي (MIDI)'],
 ['Black Ops Zombies','Kevin Sherwood (Call of Duty)','game',1],['Floating in the Reverie','','modern',1],['Serenade · Red Moon','','modern',1],
 ['Someone Like You','Adele','pop',1],['Hello','Adele','pop',1],['Skyfall','Adele','pop',1],['Easy On Me','Adele','pop',1],
 /* pop that sounds great on piano */
 ['Set Fire to the Rain','Adele','pop'],['All of Me','John Legend','pop'],['Perfect','Ed Sheeran','pop'],['Photograph','Ed Sheeran','pop'],['Let Her Go','Passenger','pop'],
 ['Say Something','A Great Big World','pop'],['A Thousand Years','Christina Perri','pop'],['Imagine','John Lennon','pop'],['Let It Be','The Beatles','pop'],['Bohemian Rhapsody','Queen','pop'],
 ['Clocks','Coldplay','pop'],['The Scientist','Coldplay','pop'],['Fix You','Coldplay','pop'],['Viva la Vida','Coldplay','pop'],['Someone You Loved','Lewis Capaldi','pop'],
 ['Before You Go','Lewis Capaldi','pop'],['lovely','Billie Eilish & Khalid','pop'],['when the party\'s over','Billie Eilish','pop'],['Ocean Eyes','Billie Eilish','pop'],
 ['Mad World','Gary Jules','pop'],['Creep','Radiohead','pop'],['Shallow','Lady Gaga & Bradley Cooper','pop'],['Arcade','Duncan Laurence','pop'],
 ['Sweater Weather','The Neighbourhood','pop'],['Heat Waves','Glass Animals','pop'],['Blinding Lights','The Weeknd','pop'],['Die With A Smile','Lady Gaga & Bruno Mars','pop'],
 ['Rolling in the Deep','Adele','pop'],['Hallelujah','Leonard Cohen','pop'],['Someone to You','BANNERS','pop'],['Unstoppable','Sia','pop'],
 /* films and anime */
 ['Interstellar – Main Theme','Hans Zimmer','film'],['Time (Inception)','Hans Zimmer','film'],['Comptine d\'un autre été','Yann Tiersen (Amélie)','film'],
 ['Merry-Go-Round of Life','Joe Hisaishi (Howl\'s Moving Castle)','film'],['One Summer\'s Day','Joe Hisaishi (Spirited Away)','film'],['Unravel','TK (Tokyo Ghoul)','film'],
 ['Sparkle','RADWIMPS (Your Name)','film'],['Nandemonaiya','RADWIMPS (Your Name)','film'],['He\'s a Pirate','Klaus Badelt (Pirates of the Caribbean)','film'],
 ['Hedwig\'s Theme','John Williams (Harry Potter)','film'],['Game of Thrones – Main Title','Ramin Djawadi','film'],['Married Life','Michael Giacchino (Up)','film'],
 ['City of Stars','Justin Hurwitz (La La Land)','film'],['Mia & Sebastian\'s Theme','Justin Hurwitz (La La Land)','film'],['My Heart Will Go On','James Horner (Titanic)','film'],
 ['Lux Aeterna','Clint Mansell (Requiem for a Dream)','film'],['The Avengers','Alan Silvestri','film'],['Davy Jones','Hans Zimmer','film'],['Experience','Ludovico Einaudi','modern'],
 /* games */
 ['Sweden','C418 (Minecraft)','game'],['Wet Hands','C418 (Minecraft)','game'],['Megalovania','Toby Fox (Undertale)','game'],['His Theme','Toby Fox (Undertale)','game'],
 ['Song of Storms','Koji Kondo (Zelda)','game'],['Super Mario Bros. Theme','Koji Kondo','game'],['Prelude','Nobuo Uematsu (Final Fantasy)','game'],['Halo Theme','Martin O\'Donnell','game'],
 ['Secunda','Jeremy Soule (Skyrim)','game'],['The Last of Us','Gustavo Santaolalla','game'],['Modern Warfare 2 Theme','Hans Zimmer (Call of Duty)','game'],['115','Elena Siegman (Black Ops Zombies)','game'],
 /* modern piano */
 ['Nuvole Bianche','Ludovico Einaudi','modern'],['Una Mattina','Ludovico Einaudi','modern'],['I Giorni','Ludovico Einaudi','modern'],['River Flows in You','Yiruma','modern'],
 ['Kiss the Rain','Yiruma','modern'],['Idea 10','Gibran Alcocer','modern'],['Idea 15','Gibran Alcocer','modern'],['Touch','Mattia Cupelli','modern'],['Opening','Philip Glass','modern'],
 ['Avril 14th','Aphex Twin','modern'],['Divenire','Ludovico Einaudi','modern'],
 /* Arabic */
 ['لما بدا يتثنى','تراثي (موشح)','ar'],['أنا لحبيبي','فيروز','ar'],['أنت عمري','أم كلثوم','ar'],['زي الهوا','عبدالحليم حافظ','ar'],['كيفك إنت','فيروز','ar'],['تملي معاك','عمرو دياب','ar'] ,
 /* more, by request: the big list */
 ['Thinking Out Loud','Ed Sheeran','pop'],['Shape of You','Ed Sheeran','pop'],['Happier','Ed Sheeran','pop'],['Lose You To Love Me','Selena Gomez','pop'],['Love Yourself','Justin Bieber','pop'],
 ['Glimpse of Us','Joji','pop'],['Snowman','Sia','pop'],['Chandelier','Sia','pop'],['Titanium','David Guetta ft. Sia','pop'],['Faded','Alan Walker','pop'],['Alone','Alan Walker','pop'],
 ['Counting Stars','OneRepublic','pop'],['Apologize','OneRepublic','pop'],['Demons','Imagine Dragons','pop'],['Believer','Imagine Dragons','pop'],['Radioactive','Imagine Dragons','pop'],['Enemy','Imagine Dragons (Arcane)','pop'],
 ['Numb','Linkin Park','pop'],['In the End','Linkin Park','pop'],['Wonderwall','Oasis','pop'],['Don\'t Stop Believin\'','Journey','pop'],['Africa','Toto','pop'],['Take On Me','a-ha','pop'],
 ['Billie Jean','Michael Jackson','pop'],['Careless Whisper','George Michael','pop'],['Every Breath You Take','The Police','pop'],['Hotel California','Eagles','pop'],['November Rain','Guns N\' Roses','pop'],
 ['Nothing Else Matters','Metallica','pop'],['Yesterday','The Beatles','pop'],['Hey Jude','The Beatles','pop'],['Your Song','Elton John','pop'],['Piano Man','Billy Joel','pop'],
 ['Fly Me to the Moon','Frank Sinatra','pop'],['Can\'t Help Falling in Love','Elvis Presley','pop'],['Stand By Me','Ben E. King','pop'],['Dancing Queen','ABBA','pop'],['Mamma Mia','ABBA','pop'],
 ['Chasing Cars','Snow Patrol','pop'],['Jar of Hearts','Christina Perri','pop'],['Love Story','Taylor Swift','pop'],['All Too Well','Taylor Swift','pop'],['drivers license','Olivia Rodrigo','pop'],
 ['traitor','Olivia Rodrigo','pop'],['As It Was','Harry Styles','pop'],['Golden Hour','JVKE','pop'],['Until I Found You','Stephen Sanchez','pop'],['Daylight','David Kushner','pop'],['Riptide','Vance Joy','pop'],
 ['bad guy','Billie Eilish','pop'],['What Was I Made For?','Billie Eilish','pop'],['Birds of a Feather','Billie Eilish','pop'],['Flowers','Miley Cyrus','pop'],['Hymn for the Weekend','Coldplay','pop'],
 ['Paradise','Coldplay','pop'],['A Sky Full of Stars','Coldplay','pop'],['Yellow','Coldplay','pop'],['When I Was Your Man','Bruno Mars','pop'],['Talking to the Moon','Bruno Mars','pop'],['Grenade','Bruno Mars','pop'],
 ['Just the Way You Are','Bruno Mars','pop'],['Love the Way You Lie','Eminem ft. Rihanna','pop'],['Stay','The Kid LAROI & Justin Bieber','pop'],['Someone That I Used to Know','Gotye','pop'],
 ['Cornfield Chase','Hans Zimmer (Interstellar)','film'],['No Time for Caution','Hans Zimmer (Interstellar)','film'],['Now We Are Free','Hans Zimmer (Gladiator)','film'],['Jurassic Park Theme','John Williams','film'],
 ['Star Wars – Main Theme','John Williams','film'],['The Imperial March','John Williams','film'],['Schindler\'s List – Theme','John Williams','film'],['Feather Theme','Alan Silvestri (Forrest Gump)','film'],
 ['Love Theme','Nino Rota (The Godfather)','film'],['Cinema Paradiso','Ennio Morricone','film'],['Gabriel\'s Oboe','Ennio Morricone (The Mission)','film'],['The Good, the Bad and the Ugly','Ennio Morricone','film'],
 ['Concerning Hobbits','Howard Shore (Lord of the Rings)','film'],['May It Be','Enya (Lord of the Rings)','film'],['Let It Go','Frozen','film'],['Into the Unknown','Frozen 2','film'],['Remember Me','Coco','film'],
 ['How Far I\'ll Go','Moana','film'],['A Whole New World','Aladdin','film'],['Beauty and the Beast','Alan Menken','film'],['Circle of Life','Elton John (The Lion King)','film'],['This Is Me','The Greatest Showman','film'],
 ['Rewrite the Stars','The Greatest Showman','film'],['Never Enough','The Greatest Showman','film'],['Summer','Joe Hisaishi (Kikujiro)','film'],['The Path of the Wind','Joe Hisaishi (Totoro)','film'],
 ['Princess Mononoke','Joe Hisaishi','film'],['Always With Me','Spirited Away','film'],['Merry Christmas Mr. Lawrence','Ryuichi Sakamoto','film'],['Gurenge','LiSA (Demon Slayer)','film'],
 ['Kamado Tanjiro no Uta','Go Shiina (Demon Slayer)','film'],['Blue Bird','Ikimono-gakari (Naruto)','film'],['Sadness and Sorrow','Naruto','film'],['Shinzou wo Sasageyo','Linked Horizon (Attack on Titan)','film'],
 ['Vogel im Käfig','Hiroyuki Sawano (Attack on Titan)','film'],['Again','YUI (Fullmetal Alchemist)','film'],['Hikaru Nara','Goose house (Your Lie in April)','film'],['Orange','7!! (Your Lie in April)','film'],
 ['Zenzenzense','RADWIMPS (Your Name)','film'],['Grand Escape','RADWIMPS (Weathering With You)','film'],['Kaikai Kitan','Eve (Jujutsu Kaisen)','film'],['Idol','YOASOBI','film'],['Yoru ni Kakeru','YOASOBI','film'],
 ['Silhouette','KANA-BOON (Naruto)','film'],['Way Back Then','Squid Game','film'],['Stranger Things – Theme','Kyle Dixon & Michael Stein','film'],
 ['Aria Math','C418 (Minecraft)','game'],['Subwoofer Lullaby','C418 (Minecraft)','game'],['Mice on Venus','C418 (Minecraft)','game'],['Fallen Down','Toby Fox (Undertale)','game'],['Hopes and Dreams','Toby Fox (Undertale)','game'],
 ['Don\'t Forget','Toby Fox (Deltarune)','game'],['Dearly Beloved','Yoko Shimomura (Kingdom Hearts)','game'],['Simple and Clean','Utada Hikaru (Kingdom Hearts)','game'],['Gerudo Valley','Koji Kondo (Zelda)','game'],
 ['Saria\'s Song','Koji Kondo (Zelda)','game'],['Zelda – Main Theme','Koji Kondo','game'],['Great Fairy Fountain','Koji Kondo (Zelda)','game'],['To Zanarkand','Nobuo Uematsu (Final Fantasy X)','game'],
 ['Aerith\'s Theme','Nobuo Uematsu (Final Fantasy VII)','game'],['Green Hill Zone','Sonic the Hedgehog','game'],['Pokémon Theme','Pokémon','game'],['Pokémon Center','Junichi Masuda','game'],
 ['Wii Shop Channel','Nintendo','game'],['Dragonborn','Jeremy Soule (Skyrim)','game'],['Far Horizons','Jeremy Soule (Skyrim)','game'],['Hollow Knight','Christopher Larkin','game'],
 ['Resurrections','Lena Raine (Celeste)','game'],['Genshin Impact – Main Theme','Yu-Peng Chen','game'],['Elden Ring – Main Theme','Tsukasa Saitoh','game'],['That\'s the Way It Is','Daniel Lanois (Red Dead Redemption 2)','game'],
 ['Ezio\'s Family','Jesper Kyd (Assassin\'s Creed)','game'],['Kaer Morhen','The Witcher 3','game'],['GTA San Andreas Theme','Michael Hunter','game'],['Still Alive','Jonathan Coulton (Portal)','game'],
 ['Weight of the World','Keiichi Okabe (NieR: Automata)','game'],['Damned','Kevin Sherwood (Black Ops Zombies)','game'],['Abracadavre','Elena Siegman (Black Ops Zombies)','game'],['Beauty of Annihilation','Elena Siegman (Black Ops Zombies)','game'],
 ['Le Onde','Ludovico Einaudi','modern'],['Primavera','Ludovico Einaudi','modern'],['Fly','Ludovico Einaudi','modern'],['Mariage d\'Amour','Paul de Senneville','modern'],['Ballade pour Adeline','Richard Clayderman','modern'],
 ['Love Me','Yiruma','modern'],['Maybe','Yiruma','modern'],['Saman','Ólafur Arnalds','modern'],['Near Light','Ólafur Arnalds','modern'],['Says','Nils Frahm','modern'],['Metamorphosis Two','Philip Glass','modern'],
 ['Idea 22','Gibran Alcocer','modern'],['Solas','Jamie Duffy','modern'],
 ['زوروني كل سنة مرة','سيد درويش','ar'],['طلعت يا محلا نورها','سيد درويش','ar'],['طلع البدر علينا','تراثي','ar'],['سلّملي عليه','فيروز','ar'],['نسّم علينا الهوى','فيروز','ar'],['شادي','فيروز','ar'],
 ['بكتب اسمك يا حبيبي','فيروز','ar'],['الأطلال','أم كلثوم','ar'],['ألف ليلة وليلة','أم كلثوم','ar'],['قارئة الفنجان','عبدالحليم حافظ','ar'],['سواح','عبدالحليم حافظ','ar'],
 ['حبيبي يا نور العين','عمرو دياب','ar'],['الأماكن','محمد عبده','ar'],['بشرة خير','حسين الجسمي','ar'],['ثلاث دقات','أبو ويسرا','ar']];
const WISH_G={req:'طلباتي',ready:'الجاهزة',pop:'بوب',film:'أفلام وأنمي',game:'ألعاب',modern:'بيانو حديث',ar:'عربي',all:'الكل'};
const wishMk=([t,a,g,r,url,urlT],i)=>({id:'w'+i+Date.now().toString(36),t,a,g,...(r?{req:1}:{}),...(url?{url,urlT}:{})});
let WISH=store.get('wish',null);if(!Array.isArray(WISH))WISH=[];
/* new suggestions join the list once; anything the user removed never comes back */
{const seen=new Set(store.get('wishSeen',WISH.map(w=>w.t)));let i=0;WISH_DEF.forEach(d=>{if(!seen.has(d[0])){WISH.push(wishMk(d,i++));seen.add(d[0])}else{const w=WISH.find(x=>x.t===d[0]);if(w&&!w.g){w.g=d[2];if(d[3])w.req=1}}});store.set('wishSeen',[...seen]);store.set('wish',WISH)}
const saveWish=()=>store.set('wish',WISH);let wishAddV=false,wishCur=null,wishG=store.get('wishG','req'),wishQ='';
const WISH_X=/\.(mxl|musicxml|xml)$/i;
async function wishParse(name,buf){if(WISH_X.test(name)){const txt=/\.mxl$/i.test(name)?await unzipFirstScore(buf):new TextDecoder().decode(buf);const r=parseMusicXML(txt);return {notes:r.notes,chords:r.chords,keyMaj:r.keyMaj,meas:r.meas,measQ:r.measQ,measMap:r.measMap,measNum:r.measNum,qmap:r.qmap,ts:r.ts,tempo:r.tempo}}
  const notes=parseMidi(buf);return {notes}}
function wishList(){const q=wishQ.trim().toLowerCase();return WISH.filter(w=>(wishG==='all'||(wishG==='req'?(w.req||!w.g):wishG==='ready'?(w.n||w.song):w.g===wishG))&&(!q||(w.t+' '+(w.a||'')).toLowerCase().includes(q)))}
function wishRender(){const box=$('#wishList');if(!box)return;const ready=WISH.filter(w=>w.n||w.song).length;$('#wishCount').textContent=WISH.length?`${ready} من ${WISH.length} جاهزة`:'';
  const ch=$('#wishChips');if(ch)ch.innerHTML=Object.entries(WISH_G).map(([k,v])=>`<button class="wchip${k===wishG?' sel':''}" data-wg="${k}">${v}</button>`).join('');
  const L=wishList();box.innerHTML=L.length?L.map(w=>{const q=encodeURIComponent(w.t+' '+(w.a||'').replace(/\(.*?\)/g,'')+' piano');
    return `<div class="wishItem${w.n?' ready':''}" data-w="${w.id}"><div class="wishTop"><div class="wishT"><b dir="auto">${esc(w.t)}</b>${w.a?`<span dir="auto">${esc(w.a)}</span>`:''}</div><button class="wishDel" data-wa="del" title="شيلها من القائمة">شيل</button></div>${w.n&&w.fn&&window.plActs?plActs('wish:'+w.id):''}<span class="wishSt">${w.n?`جاهزة ✓ · ${wishVers(w).length>1?wishVers(w).length+' نسخ':w.n+' نوتة'}`:w.song?'محلّلة من الصوت · استخرج نوتاتها':'تنتظر ملف'}</span>
    <div class="row wishBtns">${w.n||w.song?`${wishVers(w).length>1?wishVers(w).map(v=>`<button class="${v.k===(w.pv||wishVers(w)[0].k)?'pri':''}" data-wa="play" data-wv="${esc(v.k)}" title="${esc(v.fn||'')} · ${v.n} نوتة">▶ ${WLV[v.lv]||'نسخة'}${v.sc?` <small>${v.sc}</small>`:''}</button>`).join(''):`<button class="pri" data-wa="play">${w.song&&!w.fn?'افتح التحليل':'▶ اعزفها'}</button>`}<button data-wa="addv" title="أضف نسخة ثانية (أسهل أو أصعب)">＋ نسخة</button><button data-wa="file">بدّل الملف</button>`:`<button class="pri" data-wa="file">حط الملف</button><a class="btn ghost" target="_blank" rel="noopener" href="${w.url?esc(w.url):'https://musescore.com/sheetmusic?text='+q+'&type=non-official&instrumentation=114'}">${w.url?esc(w.urlT||'الملف الرسمي'):'دوّر عليها في MuseScore'}</a><a class="btn ghost" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(w.t+' '+(w.a||'').replace(/\(.*?\)/g,'')+' piano cover')}">كفر بيانو</a>`}</div></div>`}).join(''):'<p class="note" style="margin:0">ما فيه أغاني هنا. جرّب «الكل» أو أضف أغنية من تحت.</p>'}
const WLV={easy:'سهل',mid:'متوسط',hard:'صعب',pro:'احترافي'};
/* difficulty from how busy the notes are: notes per second, with both hands and chords counted */
/* difficulty out of 10, from what makes a piece hard to play: the busiest passage of each hand (not the average), how many keys go down
   together and how wide the hand opens, quick jumps, and how much both hands work at once. Chords a hand can't span (mistakes in the score)
   don't count as harder. Checked against MuseScore's levels: beginner came out 1–3.6, intermediate 3.3–6.2, advanced 6.6–7.6. */
function wishLevel(notes){if(!notes.length)return {lv:'mid',nps:0,sc:0};const N=notes.slice().sort((a,b)=>a.t-b.t);
  const t0=N[0].t,t1=Math.max(...N.map(n=>n.t+n.d)),dur=Math.max(1,t1-t0),nps=N.length/dur,pct=(A,q)=>{if(!A.length)return 0;const B=A.slice().sort((a,b)=>a-b);return B[Math.min(B.length-1,Math.floor(q*(B.length-1)+.5))]};
  let pk=0,sp=0,po=1,lp=0;
  for(const h of ['L','R']){const H=N.filter(n=>n.h===h);if(H.length<2)continue;const G=[];for(const n of H){const g=G[G.length-1];if(g&&n.t-g.t<.04)g.m.push(n.m);else G.push({t:n.t,m:[n.m]})}
    const win=[];for(let s0=G[0].t,k=0;s0<G[G.length-1].t;s0+=1){while(k<G.length&&G[k].t<s0)k++;let c=0;for(let q=k;q<G.length&&G[q].t<s0+3;q++)c++;win.push(c/3)}
    pk=Math.max(pk,pct(win,.9));sp=Math.max(sp,pct(G.map(g=>Math.max(...g.m)-Math.min(...g.m)),.95));po=Math.max(po,pct(G.map(g=>g.m.length),.9));
    const J=[];for(let k=1;k<G.length;k++)if(G[k].t-G[k-1].t<=.3){const all=G[k].m.concat(G[k-1].m);J.push(Math.max(0,Math.max(...all)-Math.min(...all)-12))}lp=Math.max(lp,pct(J,.95))}
  let both=0,tot=0;for(let s0=t0,k=0;s0<t1;s0+=1){while(k<N.length&&N[k].t<s0)k++;let a=0,b=0;for(let q=k;q<N.length&&N[q].t<s0+1;q++)N[q].h==='L'?a++:b++;if(a+b){tot++;if(a>=2&&b>=2)both++}}
  const raw=2.3*Math.log2(1+pk)+.9*Math.log2(1+nps)+.12*Math.max(0,Math.min(sp,16)-7)+.35*Math.max(0,po-1)+.12*Math.min(lp,12)+1.6*both/Math.max(1,tot);
  const X=[5,8.5,11,13,15,18,30],Y=[1,3,5,7,8.5,9.5,10];let sc=raw<=X[0]?1:10;for(let k=1;k<X.length;k++)if(raw<=X[k]){sc=Y[k-1]+(Y[k]-Y[k-1])*(raw-X[k-1])/(X[k]-X[k-1]);break}
  sc=Math.round(sc*10)/10;return {lv:sc<=3?'easy':sc<=5.5?'mid':sc<=8?'hard':'pro',nps:+nps.toFixed(2),sc}}
/* what a version sounds like, in a few characters: the same file imported again (or the same score under another name) gives the same
   print, so it isn't added a second time */
function wishFp(notes){let h=2166136261;for(const n of notes){h=Math.imul(h^(Math.round(n.t*20)*131+n.m),16777619)>>>0}return notes.length+':'+h.toString(36)}
function wishVers(w){if(w.vs&&w.vs.length)return w.vs;return w.fn?[{k:'wish:'+w.id,fn:w.fn,n:w.n,lv:w.lv||'mid',nps:w.nps||0}]:[]}
async function wishPlay(w,opt){const stay=opt&&opt.stay;const vs=wishVers(w);const v=vs.find(x=>x.k===(opt&&opt.v))||vs.find(x=>x.k===w.pv)||vs[0];if(w.song&&!w.fn){location.hash='#mysong';setTimeout(()=>{const b=document.querySelector(`#msList [data-sid="${w.song}"] [data-sa=open]`);if(b)b.click();else toast('ما لقيت التحليل المحفوظ، حط الملف مرة ثانية')},120);return}const d=await IDB.get(v?v.k:'wish:'+w.id);if(!d||!d.buf){toast('ما لقيت ملفها، حطه مرة ثانية');return}if(v)w.pv=v.k;
  try{const r=await wishParse(d.name,d.buf);if(!r.notes.length)throw new Error('ما فيه نوتات');SONG._lib=null;const X=wishExpress(r,w);if(X.meas&&X.meas.length)SONG._meas=X.meas;if(X.ped&&X.ped.length)SONG._ped=X.ped;SONG._measMap=r.measMap||null;SONG._keyHint=r.keyMaj??null;SONG._wchords=r.chords&&r.chords.length>3?{c:r.chords,meas:(X.meas&&X.meas.length?X.meas:r.meas)}:null;r.notes=X.notes;setSong(r.notes,w.t+(vs.length>1&&v?' · '+(WLV[v.lv]||''):''));if(r.noTempo&&!(store.get('songRate',{})[SONG.name]))toast('الملف ما فيه سرعة مكتوبة، فتشتغل على 120. لو حسّيتها سريعة نزّلها من «السرعة» وتنحفظ لها',7000);if(!stay)location.hash='#studio'}catch(e){toast('ما قدرت أفتحها: '+(e.message||e))}}
(()=>{const box=$('#wishBox');if(!box)return;box.open=store.get('wishOpen',true);box.addEventListener('toggle',()=>store.set('wishOpen',box.open));
  $('#wishList').addEventListener('click',async e=>{const b=e.target.closest('[data-wa]');if(!b)return;const it=b.closest('[data-w]'),w=WISH.find(x=>x.id===it.dataset.w);if(!w)return;const a=b.dataset.wa;
    if(a==='file'){wishCur=w.id;$('#wishFile').click()}
    else if(a==='play')wishPlay(w,{v:b.dataset.wv});else if(a==='addv'){wishCur=w.id;wishAddV=true;$('#wishFile').click()}
    else if(a==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='متأكد؟ اضغط مرة ثانية';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='شيل'}},3500);return}
      WISH=WISH.filter(x=>x!==w);saveWish();try{const db=await IDB.open();db.transaction('blobs','readwrite').objectStore('blobs').delete('wish:'+w.id)}catch(err){}wishRender();toast('انشالت «'+w.t+'»')}});
  $('#wishFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';const w=WISH.find(x=>x.id===wishCur);const add=wishAddV;wishAddV=false;if(!f||!w)return;await wishAttach(w,f,add)};
  window.wishAttach=async(w,f,addV)=>{
    if(!/\.(mid|midi|mxl|musicxml|xml)$/i.test(f.name)&&/midi/i.test(f.type)===false&&(/^(audio|video)\//.test(f.type))||/\.(mp3|wav|m4a|ogg|flac|aac|mp4|webm|mov)$/i.test(f.name)){window.__wishAudio=w.id;location.hash='#mysong';toast('أحلّلها لك… بعدها اضغط «استخرج النوتات» وبعدين «احفظها في أغانيي»',6000);setTimeout(()=>analyzeFile(f,w.t),150);return}
    try{const buf=await f.arrayBuffer();const r=await wishParse(f.name,buf);if(!r.notes.length)throw new Error('ما فيه نوتات');
      const L=wishLevel(r.notes),fp=wishFp(r.notes);
      if(addV&&w.fn){const vs=wishVers(w).slice();if(vs.some(v=>v.fp===fp)){if(f._bulk)f._dup=1;else toast(`هذي النسخة موجودة من قبل في «${w.t}»`);return true}const k='wish:'+w.id+':'+Date.now().toString(36);if(!await IDB.put(k,{name:f.name,buf}))throw new Error('ما قدرت أحفظ الملف');vs.push({k,fn:f.name,n:r.notes.length,fp,...L});vs.sort((a,b)=>(a.sc??a.nps??0)-(b.sc??b.nps??0));wishRelabel(vs);w.vs=vs;w.n=Math.max(...vs.map(v=>v.n))}
      else{if(!await IDB.put('wish:'+w.id,{name:f.name,buf}))throw new Error('ما قدرت أحفظ الملف');w.n=r.notes.length;w.fn=f.name;w.lv=L.lv;w.nps=L.nps;w.fp=fp;if(w.vs&&w.vs.length){w.vs[0]={k:'wish:'+w.id,fn:f.name,n:r.notes.length,fp,...L};w.vs.sort((a,b)=>(a.nps||0)-(b.nps||0));wishRelabel(w.vs)}}
      delete w.song;saveWish();wishRender();if(!(f._bulk))toast(`انحفظت «${w.t}» ✓ ${WLV[L.lv]} · ${r.notes.length} نوتة`);return true}
    catch(err){toast('ما قدرت أقرا الملف: '+(err.message||err))}};
  const add=()=>{const t=$('#wishT').value.trim();if(!t){$('#wishT').focus();return}WISH.push({id:'w'+Date.now().toString(36),t,a:$('#wishA').value.trim(),req:1});const sn=store.get('wishSeen',[]);sn.push(t);store.set('wishSeen',sn);saveWish();if(wishG!=='req'&&wishG!=='all'){wishG='req';store.set('wishG',wishG)}$('#wishT').value='';$('#wishA').value='';wishRender()};
  $('#wishAdd').onclick=add;$('#wishT').addEventListener('keydown',e=>{if(e.key==='Enter')add()});
  $('#wishChips').addEventListener('click',e=>{const b=e.target.closest('[data-wg]');if(!b)return;wishG=b.dataset.wg;store.set('wishG',wishG);wishRender()});
  $('#wishQ').addEventListener('input',e=>{wishQ=e.target.value;wishRender()});
  wishRender()})();
/* the song analyser calls this after «احفظها في أغانيي»: the slot that sent the audio gets linked to the saved analysis */
window.__wishLink=(id,notes)=>{const w=WISH.find(x=>x.id===window.__wishAudio);if(!w)return;w.song=id;delete w.fn;w.n=notes||0;window.__wishAudio=null;saveWish();wishRender();toast(`ارتبطت «${w.t}» بقائمة أغانيي ✓`)};
window.__wish={get WISH(){return WISH},wishParse,wishPlay};
/* one step: pick the file, name it, done */
/* a readable name from the file name: hyphens to spaces, without «piano sheet music», «performed by…» and the like */
function wishFileTitle(fn){let n=(fn||'').replace(/\.[^.]+$/,'').replace(/[_]+/g,' ');if(!/\s/.test(n)||/-\S/.test(n))n=n.replace(/-+/g,' ');
  n=n.replace(/\s+(performed|played|arranged)\s+by\b.*$/i,'').replace(/\b(piano|sheet|music|midi|arr|arrangement|arragement|arranged|version|ver|cover|tutorial|score|transcription|official)\b/gi,' ').replace(/\s+/g,' ').trim();
  const ws=n.split(' ');if(ws.length%2===0&&ws.length>=4&&ws.slice(0,ws.length/2).join(' ').toLowerCase()===ws.slice(ws.length/2).join(' ').toLowerCase())n=ws.slice(0,ws.length/2).join(' ');
  return n.replace(/\b[a-z]/g,c=>c.toUpperCase())}
/* the title written inside the file, tidied; the file name instead when that title is missing, a placeholder, or a stray word that has
   nothing to do with the file («h», «N01R», «Composer», «No.28 - Arrangement», a garbled Arabic title) */
function wishCleanTitle(t,fn){t=(t||'').replace(/[©®™]/g,'').replace(/\p{Extended_Pictographic}/gu,'').split(/\s+\|\s+/)[0].replace(/\((?=[^)]*(piano|tutorial|arr|version|cover|sheet|transcription))[^)]*\)/gi,' ');
  const parts=t.split(/\s+-\s+/);if(parts.length>=4&&parts.every(x=>!/\s/.test(x.trim())))t=parts.join(' ');t=t.replace(/\s+/g,' ').trim();
  if(t&&t===t.toLowerCase()&&/[a-z]/.test(t))t=t.replace(/\b[a-z]/g,c=>c.toUpperCase());
  const ft=wishFileTitle(fn),T=wishToks(t),F=wishToks(ft),latin=!/[^\x00-\x7f]/.test(t);let sh=0;T.w.forEach(x=>{if(F.w.has(x))sh++});
  const junk=!t||(t.replace(/[^\p{L}]/gu,'').length<3)||MXL_PLACEHOLDER.test(t)||/^(partition sans titre|composer|arranger|piano|arrangement)$/i.test(t)||!T.w.size;
  if(junk||(latin&&!sh&&F.w.size>=2))return ft||t;return t}
/* spelling slips written inside some files, and a name the file can only write in Latin letters */
const WISH_TFIX=[[/\bimpossiple\b/i,'Impossible'],[/\bKamada Tanjiro\b/i,'Kamado Tanjiro'],[/^\s*Wanna Be Yours\s*$/i,'I Wanna Be Yours'],[/^\s*Dhkryat La Tmwt\s*$/i,'ذكريات لا تموت'],[/^\s*Drowning love\s*$/,'Drowning Love']];
const wishFixTitle=t=>{for(const [re,to] of WISH_TFIX)t=t.replace(re,to);return t};
async function wishGuessName(f){let n='';
  try{if(WISH_X.test(f.name)){const buf=await f.arrayBuffer();const x=/\.mxl$/i.test(f.name)?await unzipFirstScore(buf):new TextDecoder().decode(buf);try{n=mxlTitle(new DOMParser().parseFromString(x,'application/xml'))||''}catch(e){}}}catch(e){}return wishFixTitle(wishCleanTitle(n,f.name))}
/* one time: the songs already in the list were grouped by the old matching (all the Ideas under «Idea 20», 18 files under «h») and
   labelled by place. Every version is read again: its own difficulty, and versions of another song move to that song (or a new one).
   The list as it was is kept in store 'wishBak1'; wishUndoFix() puts it back. */
async function wishRegroup(){if(store.get('wishFix1',0))return;const ready=WISH.filter(w=>w.fn||(w.vs&&w.vs.length));if(!ready.length){store.set('wishFix1',1);return}
  store.set('wishBak1',JSON.parse(JSON.stringify(WISH)));let moved=0,made=0,relv=0;
  for(const w of ready){const vs=wishVers(w).map(v=>({...v}));for(const v of vs){try{const d=await IDB.get(v.k);if(!d||!d.buf)continue;const name=d.name||v.fn||'';
      v._t=await wishGuessName({name,arrayBuffer:async()=>d.buf});const r=await wishParse(name,d.buf);if(r.notes.length){const L=wishLevel(r.notes);if(L.lv!==v.lv)relv++;Object.assign(v,L)}}catch(e){}}
    w._vs=vs}
  /* first every song settles its own name and the versions that belong to it, then the others find their song: so a version moving
     out is never matched to a song whose name is about to change, and nothing is dropped */
  const before=ready.reduce((a,w)=>a+w._vs.length,0),outs=[];
  for(const w of ready){const vs=w._vs;delete w._vs;if(!vs.length)continue;const fit=v=>v._t&&(wishSame(w.t,v._t)||wishSame(w.t,v.fn||'',true));
    /* the file first attached to the song stays with it; a suggested song (its name is ours) none of whose files fit goes back to waiting */
    const anchor=vs.find(fit)||vs.find(v=>v.k==='wish:'+w.id)||(w.g?null:vs[0]);if(anchor&&!w.g&&anchor._t)w.t=anchor._t;
    const keep=[];vs.forEach(v=>(anchor&&(v===anchor||fit(v)||(anchor._t&&v._t&&wishSame(anchor._t,v._t)))?keep:outs).push(v));
    if(!keep.length){delete w.vs;delete w.fn;delete w.pv;w.n=0;continue}
    w.vs=keep;w.fn=anchor.fn;w.n=Math.max(...keep.map(v=>v.n||0));if(w.pv&&!keep.some(v=>v.k===w.pv))delete w.pv}
  for(const v of outs){moved++;const others=WISH.filter(x=>x.vs&&x.vs.length);let to=(v._t&&wishMatch(v._t,false,others))||wishMatch(v.fn||'',true,others);
    if(!to){to={id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:v._t||wishFileTitle(v.fn),a:'',req:1,fn:v.fn,n:v.n,vs:[]};WISH.push(to);made++}
    to.vs.push(v);to.n=Math.max(...to.vs.map(x=>x.n||0))}
  const after=WISH.reduce((a,w)=>a+(w.vs?w.vs.length:0),0);
  if(after<before){const b=store.get('wishBak1',null);if(Array.isArray(b))WISH=b;store.set('wishFix1',{failed:Date.now(),before,after});saveWish();wishRender();return}
  WISH.forEach(w=>{if(w.vs){w.vs.forEach(v=>delete v._t);w.vs.sort((a,b)=>(a.sc??0)-(b.sc??0));const b=w.vs.find(v=>v.k==='wish:'+w.id)||w.vs[0];if(b){w.lv=b.lv;w.sc=b.sc;w.nps=b.nps}}});
  store.set('wishFix1',{t:Date.now(),moved,made,relv});saveWish();wishRender();
  if(moved||relv)toast(`رتّبت أغانيك: ${moved?`نقلت ${moved} نسخة لأغانيها الصحيحة${made?` (${made} أغنية جديدة)`:''}، و`:''}صارت لكل نسخة صعوبتها من 10`,8000)}
window.wishUndoFix=()=>{const b=store.get('wishBak1',null);if(!Array.isArray(b))return false;WISH=b;saveWish();store.set('wishFix1',{undone:Date.now()});wishRender();return true};
/* one time: the same file imported more than once had become several identical versions of one song (Kara Sevda three times «صعب 6.1»).
   Each version is read, and a copy with the same notes as an earlier one is taken out (its stored file too, if it is the same file
   byte for byte). The list as it was is kept in store 'wishBak3'. */
async function wishDedupe(){if(store.get('wishFix3',0))return;const many=WISH.filter(w=>w.vs&&w.vs.length>1);if(!many.length){store.set('wishFix3',1);return}
  store.set('wishBak3',JSON.parse(JSON.stringify(WISH)));let gone=0;const dig=async b=>{try{return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return null}};
  for(const w of many){const seen=new Map(),keep=[];for(const v of w.vs){let fp=v.fp,hx=null;try{const d=await IDB.get(v.k);if(d&&d.buf){hx=await dig(d.buf);if(!fp){const r=await wishParse(d.name||v.fn||'',d.buf);if(r.notes.length)fp=wishFp(r.notes)}}}catch(e){}
      if(fp)v.fp=fp;const prev=fp&&seen.get(fp);
      if(prev){gone++;if(hx&&prev.hx===hx&&v.k!=='wish:'+w.id){try{const db=await IDB.open();db.transaction('blobs','readwrite').objectStore('blobs').delete(v.k)}catch(e){}}if(w.pv===v.k)w.pv=prev.v.k;continue}
      if(fp)seen.set(fp,{v,hx});keep.push(v)}
    w.vs=keep;w.n=Math.max(...keep.map(v=>v.n||0))}
  store.set('wishFix3',{t:Date.now(),gone});if(gone){saveWish();wishRender();toast(`شلت ${gone} نسخة مكررة (نفس الملف انضاف أكثر من مرة)`,7000)}}
setTimeout(()=>{wishRegroup().then(wishDedupe).then(()=>{if(store.get('wishFix2',0))return;let k=0;WISH.forEach(w=>{const t=wishFixTitle(w.t||'');if(t!==w.t){w.t=t;k++}});store.set('wishFix2',1);if(k){saveWish();wishRender()}}).catch(e=>console.warn('regroup',e))},2500);
function wishNewDlg(){let d=$('#wishNew');if(!d){d=document.createElement('dialog');d.id='wishNew';d.className='plMenu';document.body.appendChild(d)}let file=null;
  d.innerHTML=`<form method="dialog" class="wnF"><h3 style="margin:0 0 10px">أغنية جديدة</h3>
    <label class="wnDrop" id="wnDrop"><input type="file" id="wnFile" accept=".mid,.midi,audio/midi,.mxl,.musicxml,.xml,audio/*,video/*" hidden><b id="wnFT">اختر الملف أو اسحبه هنا</b><span class="note">MusicXML أو MIDI، أو ملف صوت يتحلّل لنوتات</span></label>
    <label>اسم الأغنية<input id="wnT" dir="auto" required placeholder="مثلاً: Another Love"></label>
    <label>الفنان (اختياري)<input id="wnA" dir="auto" placeholder="مثلاً: Tom Odell"></label>
    <label>النوع<select id="wnG"><option value="">طلباتي</option><option value="pop">بوب</option><option value="film">أفلام وأنمي</option><option value="game">ألعاب</option><option value="modern">بيانو حديث</option><option value="ar">عربي</option></select></label>
    <div class="row" style="justify-content:flex-end;margin:12px 0 0;gap:8px"><button value="x" class="ghost">إلغاء</button><button type="button" id="wnSave" class="pri">احفظها</button></div></form>`;
  const setF=async f=>{if(!f)return;file=f;d.querySelector('#wnFT').textContent='✓ '+f.name;const t=d.querySelector('#wnT');if(!t.value.trim())t.value=await wishGuessName(f)};
  d.querySelector('#wnFile').onchange=e=>setF(e.target.files[0]);const dz=d.querySelector('#wnDrop');
  dz.ondragover=e=>{e.preventDefault();dz.classList.add('on')};dz.ondragleave=()=>dz.classList.remove('on');dz.ondrop=e=>{e.preventDefault();dz.classList.remove('on');setF(e.dataTransfer.files[0])};
  d.querySelector('#wnSave').onclick=async()=>{const t=d.querySelector('#wnT').value.trim();if(!t){d.querySelector('#wnT').focus();toast('اكتب اسم الأغنية');return}
    const g=d.querySelector('#wnG').value,w={id:'w'+Date.now().toString(36),t,a:d.querySelector('#wnA').value.trim(),req:1,...(g?{g}:{})};WISH.unshift(w);const sn=store.get('wishSeen',[]);sn.push(t);store.set('wishSeen',sn);saveWish();
    wishG='req';store.set('wishG',wishG);d.close();wishRender();if(file)await wishAttach(w,file);else toast(`انضافت «${t}». حط ملفها متى ما جهز`)};
  d.showModal()}
document.addEventListener('click',e=>{if(e.target.closest('[data-wish-new]')){e.preventDefault();wishNewDlg()}});

/* library songs without notes: the file you add is kept, linked to that card (and to your «أغانيي» list) */
window.libSlot=it=>{const t=(it.t||'').toLowerCase().trim();return WISH.find(x=>x.lib===it.id)||WISH.find(x=>!x.lib&&x.t.toLowerCase().trim()===t)};
window.libAttach=id=>{const it=LIBX.byId[id];if(!it)return;let w=libSlot(it);if(!w){w={id:'w'+Date.now().toString(36),t:it.t,a:it.by||'',g:it.ty==='s'?'pop':'modern',req:1};WISH.unshift(w);const sn=store.get('wishSeen',[]);sn.push(it.t);store.set('wishSeen',sn)}w.lib=id;saveWish();
  let inp=$('#libAttachF');if(!inp){inp=document.createElement('input');inp.type='file';inp.id='libAttachF';inp.hidden=true;inp.accept='.mid,.midi,audio/midi,.mxl,.musicxml,.xml,audio/*,video/*';document.body.appendChild(inp)}
  inp.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;await wishAttach(w,f);try{renderLib()}catch(err){}wishRender()};inp.click()};

/* when a song has several versions, name them by how busy they are relative to each other */
function wishRelabel(vs){/* each version keeps its own level (it used to be named by its place: first easy, last hard) */}
/* bulk import: pick many files at once; each goes to the song with the closest name (or a new one), as an extra version */
const wishNorm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\.(mid|midi|mxl|musicxml|xml)$/,'').replace(/\(.*?\)|\[.*?\]/g,' ').replace(/(easy|beginner|intermediate|advanced|hard|piano|solo|sheet|music|version|arr\w*|cover|tutorial|for)/g,' ').replace(/[^a-z0-9\u0600-\u06ff\u3040-\u30ff\u4e00-\u9fff]+/g,' ').trim();
/* words that say nothing about which song it is: they used to glue songs together («theme» put Death Note under COD Zombies) */
const WISH_STOP=new Set('in of the op no major minor by and de la le a an to it is than from main theme ost opening ending ed song full ver movie season part official score with ft feat'.split(' '));
const wishToks=s=>{const w=wishNorm(s).split(' ').filter(Boolean);return {w:new Set(w.filter(x=>!/^\d+$/.test(x)&&(x.length>1||/[^\x00-\x7f]/.test(x))&&!WISH_STOP.has(x))),d:new Set(w.filter(x=>/^\d+$/.test(x)))}};
/* the same song only if the words agree both ways, and the numbers too (Idea 9 is not Idea 20). A short or one-word title no longer
   swallows every file that contains it (a song called «h» took 18 files). byFile: matching a file name, which carries extra words. */
function wishSame(title,name,byFile){const T=wishToks(title),Nn=wishToks(name);if(!T.w.size||!Nn.w.size)return 0;
  if(T.d.size&&Nn.d.size&&![...T.d].every(x=>Nn.d.has(x)))return 0;
  /* a spelling off by a letter at the end still counts (Sasageyo / Sasageyou) */
  const has=x=>Nn.w.has(x)||(x.length>=6&&[...Nn.w].some(y=>y.length>=6&&Math.abs(x.length-y.length)===1&&(x.startsWith(y)||y.startsWith(x))));
  let sh=0;T.w.forEach(x=>{if(has(x))sh++});const cw=sh/T.w.size,cn=sh/Nn.w.size;
  if(byFile)return T.w.size>=2&&cw===1?1+cn:0;return cw>=.75&&cn>=.67?cw+cn:0}
function wishMatch(name,byFile,list){let best=null,bs=0;(list||WISH).forEach(w=>{const s=wishSame(w.t,name,byFile);if(s>bs){bs=s;best=w}});return best}
async function wishBulk(files){let ok=0,nw=0,bad=0,dup=0;toast(`أستورد ${files.length} ملف…`,4000);
  for(const f of files){f._bulk=1;let title=await wishGuessName(f);let w=wishMatch(title)||wishMatch(f.name,true);if(!w){w={id:'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:title,a:'',req:1};WISH.unshift(w);nw++}
    const r=await wishAttach(w,f,!!w.fn);if(f._dup)dup++;else if(r)ok++;else bad++}
  saveWish();wishRender();toast(`خلصت ✓ ${ok} ملف${nw?` · ${nw} أغنية جديدة`:''}${dup?` · ${dup} موجودة من قبل فما انضافت`:''}${bad?` · ${bad} ما انقرت`:''}`,6000)}
document.addEventListener('click',e=>{if(!e.target.closest('[data-wish-bulk]'))return;e.preventDefault();let inp=$('#wishBulkF');if(!inp){inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.id='wishBulkF';inp.hidden=true;inp.accept='.mid,.midi,audio/midi,.mxl,.musicxml,.xml';document.body.appendChild(inp)}
  inp.onchange=e2=>{const fs=[...e2.target.files];e2.target.value='';if(fs.length)wishBulk(fs)};inp.click()});

/* does the file already carry a human feel? (varied loudness) */
/* velocities that only change where the score writes p / mf / f: every note of a passage at one strength. That is the written
   dynamics, not a player's touch, so the piece still gets the player (melody over accompaniment, shaped phrases) inside those levels.
   It used to be taken as a performance and played as is: Interstellar's f section struck every note of its big chords equally hard. */
function wishStepped(ns){const S=ns.slice().sort((a,b)=>a.t-b.t);let same=0,all=0;for(let i=1;i<S.length;i++){all++;if(Math.abs((S[i].v??.7)-(S[i-1].v??.7))<.006)same++}return all>20&&same/all>.9}
/* the written level of each note stays the average of its bar; the model's shaping (louder melody, softer inner notes, phrase arcs) moves
   each note around it, a little less than it would on its own */
function wishKeepWritten(notes,ns,MQ){const bar=q=>{let lo=0,hi=MQ.length;while(lo<hi){const m=(lo+hi)>>1;if(MQ[m]<=q+1e-6)lo=m+1;else hi=m}return lo};
  const sum=new Map();notes.forEach((n,i)=>{const b=bar(ns[i].q??0),o=sum.get(b)||{s:0,c:0};o.s+=n.v??.6;o.c++;sum.set(b,o)});
  /* a bar thick with notes sounds louder at the same written level, so a player eases each key down a little there (and the big
     chords of a forte don't bang) */
  const bq=b=>Math.max(.5,(MQ[b]??(MQ[b-1]??0)+4)-(MQ[b-1]??0));
  notes.forEach((n,i)=>{const b=bar(ns[i].q??0),o=sum.get(b),mE=o.s/o.c||.6,w=ns[i].v??.6,rel=Math.pow((n.v??mE)/mE,.85),dens=o.c/bq(b),df=Math.max(.85,Math.min(1.04,Math.pow(dens/4,-.12)));n.v=Math.max(.06,Math.min(1,w*rel*df))})}
function wishFlat(ns){const v=ns.map(n=>n.v??.7),m=v.reduce((a,b)=>a+b,0)/v.length;const sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/v.length);return sd<.06}
/* the model's breathing, bar by bar, laid onto the score's own clock: each bar keeps its written tempo (and fermatas) and is
   stretched or tightened by the model's rubato for that bar only, so a slow-down never leaks across a tempo change */
function wishScoreClock(r,E,sb,F){const Q=r.measQ||[],tm=E.tm||(q=>q*sb),qEnd=r.qmap[r.qmap.length-1][0],nB=Q.length;
  const B=[...Q,Math.max(qEnd,(Q[nB-1]||0)+.5)],Fq=B.map(F),rho=[],T=[Fq[0]];
  for(let k=0;k<nB;k++){rho[k]=Math.max(.5,Math.min(2,(tm(B[k+1])-tm(B[k]))/Math.max(1e-6,(B[k+1]-B[k])*sb)));T[k+1]=T[k]+rho[k]*(Fq[k+1]-Fq[k])}
  const bar=x=>{let lo=0,hi=nB-1;if(x<B[0])return 0;while(lo<hi){const m=(lo+hi+1)>>1;if(B[m]<=x)lo=m;else hi=m-1}return lo};
  const fq=x=>{if(!nB)return F(x);const k=bar(x);return T[k]+rho[k]*(F(x)-Fq[k])};
  const inv=t=>{let lo=(B[0]||0)-8,hi=B[nB]+8;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(tm(m)<t)lo=m;else hi=m}return (lo+hi)/2};
  return {fq,inv,tm}}
/* the pedal that was written stays as written; where the score stops marking it for 4 s or more while the music goes on (many
   arrangers write «Ped. simile» once, or mark only the first bars), the automatic pedal fills that stretch, so it doesn't play dry */
function wishExpress(r,w){const o=wishExpress0(r,w);try{const ped0=(r.notes.ped||[]);if(ped0.length&&o.notes&&o.notes.length)o.ped=wishFillPed(o,r,w)}catch(e){console.warn('fill ped',e)}return o}
function wishFillPed(o,r,w){const st=PEDAL_STYLE({id:w.id,t:w.t,by:w.a||'',ty:'s'});if(!st)return o.ped;const N=o.notes,bpm=Math.max(40,Math.min(200,r.tempo||100)),sb=60/bpm;
  const Nq=N.map(n=>({...n,t:n.t/sb,d:n.d/sb})).sort((a,b)=>a.t-b.t),M=(o.meas||[]).map(x=>x/sb);const auto=autoPedal(Nq,M,q=>q*sb,st,bpm,r.ts).sort((a,b)=>a.t-b.t);
  const P=(o.ped||[]).slice().sort((a,b)=>a.t-b.t),first=Math.min(...N.map(n=>n.t)),end=Math.max(...N.map(n=>n.t+n.d)),gaps=[];let down=false,last=first;
  P.forEach(p=>{if(p.on&&!down){if(p.t-last>=4)gaps.push([last,p.t]);down=true}else if(!p.on&&down){down=false;last=p.t}});if(!down&&end-last>=4)gaps.push([last,end+.5]);
  const add=[];gaps.forEach(([a,b])=>{const inG=N.filter(n=>n.t>a&&n.t<b);if(!inG.length)return;
    /* detached notes (staccato chords, a percussive groove) were left dry on purpose: no pedal there */
    const rs=[];['L','R'].forEach(h=>{const H=inG.filter(n=>n.h===h).sort((x,y)=>x.t-y.t);for(let i=0;i+1<H.length;i++){const ioi=H[i+1].t-H[i].t;if(ioi>.03)rs.push(Math.min(1.5,H[i].d/ioi))}});
    rs.sort((x,y)=>x-y);if(rs.length>=8&&rs[rs.length>>1]<.55)return;  /* detached: each note lets go well before the next (quick legato notes still get the pedal) */const ev=auto.filter(e=>e.t>a+.15&&e.t<b-.15);let st0=false;auto.forEach(e=>{if(e.t<=a+.15)st0=e.on});
    if(st0)add.push({t:a+.16,on:true});add.push(...ev);const fin=ev.length?ev[ev.length-1].on:st0;if(fin)add.push({t:Math.max(a+.2,b-.12),on:false})});
  return P.concat(add).sort((a,b)=>a.t-b.t)}
function wishExpress0(r,w){const ns=r.notes,ped0=(r.notes.ped||[]);if(window.S&&S.wishExpr===false)return {notes:ns,meas:r.meas,ped:ped0};
  const flat=wishFlat(ns),stepped=!flat&&wishStepped(ns);
  /* a score read by the MusicXML reader: the model works in the score's own quarters and metre, and its timing is put back onto the
     score's clock (every tempo change and fermata stays), its pedal too, or the written pedal moved with the same breathing */
  if(r.qmap&&r.qmap.length>1&&ns.every(n=>n.q!=null)){
    /* a file with its own dynamics and timing keeps them. It used to get no pedal at all when none was written, so everything
       sounded dry and cut short; now the pedal alone is added, on the score's own clock */
    if(!flat&&!stepped){if(ped0.length)return {notes:ns,meas:r.meas,ped:ped0};try{const F=qmapF(r.qmap),bpm=Math.max(40,Math.min(200,r.tempo||100)),sb=60/bpm;
        const N=ns.map(n=>({...n,t:n.q,d:Math.max(.02,n.dq!=null?n.dq:n.d/sb)}));const st=PEDAL_STYLE({id:w.id,t:w.t,by:w.a||'',ty:'s'});
        return {notes:ns,meas:r.meas,ped:st?autoPedal(N,(r.measQ||[]).slice(),F,st,bpm,r.ts):[]}}catch(e){return {notes:ns,meas:r.meas,ped:ped0}}}
    try{const F=qmapF(r.qmap),bpm=Math.max(40,Math.min(200,r.tempo||100)),sb=60/bpm;
      const N=ns.map(n=>({...n,t:n.q,d:Math.max(.02,n.dq!=null?n.dq:n.d/sb)}));const E=expressModel(N,(r.measQ||[]).slice(),bpm,{id:w.id,t:w.t,by:w.a||'',ty:'s',ts:r.ts});
      const C=wishScoreClock(r,E,sb,F);
      const notes=E.notes.map((n,i)=>{const q=N[i].t,dq=N[i].d,b0=C.fq(q),nom=Math.max(1e-4,C.tm(q+dq)-C.tm(q));return {...n,t:b0+(n.t-C.tm(q)),d:Math.max(.04,(n.d/nom)*(C.fq(q+dq)-b0))}});
      if(stepped)wishKeepWritten(notes,ns,r.measQ||[]);
      const ped=ped0.length?ped0.map(p=>p.q!=null?{...p,t:C.fq(p.q)+(p.t-F(p.q))}:p):(E.ped||[]).map(p=>({...p,t:C.fq(C.inv(p.t))}));
      return {notes,meas:(r.measQ||[]).map(C.fq),ped}}catch(e){console.warn('wishExpress score',e)}}
  if(!flat&&ped0.length)return {notes:ns,meas:r.meas,ped:ped0};
  try{const t0=Math.min(...ns.map(n=>n.t));let meas=(r.meas||[]).slice();let bpm=96;
    if(meas.length>2){const gaps=meas.slice(1).map((b,i)=>b-meas[i]).filter(g=>g>.2).sort((a,b)=>a-b);const g=gaps[gaps.length>>1]||2.5;bpm=Math.max(40,Math.min(200,240/g))}
    const k=bpm/60,base=meas.length?Math.min(meas[0],t0):t0;const N=ns.map(n=>({...n,t:(n.t-base)*k,d:n.d*k}));const M=meas.length>2?meas.map(b=>(b-base)*k):null;
    const E=expressModel(N,M||[],bpm,{id:w.id,t:w.t,by:w.a||'',ty:'s'});
    let out=E.notes.map(n=>({...n,t:n.t+base}));
    /* a file with real dynamics keeps them; only timing-neutral pedal is added */
    if(!flat){const byI=ns;out=out.map((n,i)=>({...n,v:byI[i].v,t:byI[i].t,d:byI[i].d}))}
    const ped=ped0.length?ped0:(E.ped||[]).map(p=>({...p,t:p.t+base}));return {notes:out,meas:E.meas?E.meas.map(b=>b+base):r.meas,ped}}
  catch(e){return {notes:ns,meas:r.meas,ped:ped0}}}
/* songs imported before the reader knew placeholder titles kept names like «Untitled score» or «Title»: name them from the file itself, once */
(async()=>{try{const stem=w=>(w.fn||'').replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/\s*-\s*/g,' - ').trim();const bad=WISH.filter(w=>w.fn&&(MXL_PLACEHOLDER.test(w.t||'')||(w.t||'')===stem(w)));if(!bad.length)return;let n=0;
  for(const w of bad){const v=wishVers(w)[0];const d=v&&await IDB.get(v.k);if(!d||!d.buf||!WISH_X.test(d.name||''))continue;
    const x=/\.mxl$/i.test(d.name)?await unzipFirstScore(d.buf):new TextDecoder().decode(d.buf);const t=mxlTitle(new DOMParser().parseFromString(x,'application/xml'));if(t&&t!==w.t){w.t=t;n++}}
  if(n){store.set('wish',WISH);try{wishRender()}catch(e){}}}catch(e){console.warn('wish names',e)}})();
