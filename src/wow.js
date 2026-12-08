/* ---------- «معزوفات حلوة»: pieces and songs that grab a room ----------
   What makes people stop and listen (from MuseScore's most-viewed scores of 2025, TikTok's music trends, and the classic
   "easy pieces that sound hard" lists): a melody everyone already knows, a trend people are hearing this month, a cinematic or
   anime theme with an emotional pull, or real fireworks. Each pick carries its reason, shown on the card. */
const WOWR={known:'الكل يعرفها',trend:'ترند الحين',easy:'تبان أصعب من حقيقتها',show:'استعراض قوي',mood:'تسحر اللي يسمع',screen:'من فلم أو أنمي أو لعبة'};
const WOW_LIB={known:['Für Elise','Für Elise (beginner)','Rondo alla Turca, K. 331','Turkish March','Turkish March (fingered)','Piano Sonata No. 14 «Moonlight», mvt 1','Canon in D','Canon in D (easy)','The Entertainer','Ode to Joy (in G)','Swan Lake (theme)','Dance of the Sugar Plum Fairy','Waltz of the Flowers','Air on the G String (piano)','Greensleeves','Minuet in G, BWV Anh. 114','Minuet in G (arr.)','Hungarian Dance No. 5','Ständchen (Serenade), arr. Liszt'],
  trend:['Nocturne Op. 9 No. 2','Passacaglia (Handel)','Passacaglia (Handel), version 2','Clair de Lune','Suite Bergamasque — Clair de Lune','Piano Sonata No. 14 «Moonlight», mvt 3'],
  easy:['Prelude in C, BWV 846','Prelude in C minor, BWV 847','Gymnopédie No. 1','Gnossienne No. 1','Arabesque No. 1','Prelude Op. 28 No. 4','Prelude Op. 28 No. 20','Kinderszenen — Träumerei','Maple Leaf Rag','Piano Sonata No. 16, K. 545, mvt 1 – Allegro','Piano Sonata No. 8 «Pathétique», mvt 2 – Adagio cantabile','Waltz Op. 64 No. 2','Prelude Op. 28 No. 15'],
  show:['Étude Op. 10 No. 12','Étude Op. 25 No. 11','Étude Op. 10 No. 4','Étude Op. 10 No. 1','Étude Op. 25 No. 1','La Campanella','Gran Etudes de Paganini – 2 La campanella','Flight of the Bumblebee','Toccata and Fugue in D minor (piano)','Ballade No. 1, Op. 23','Ballade No. 1','Polonaises – 53','Italian concerto','Impromptu op.90 D.899 – 2','Impromptu op.90 D.899 – 4','Piano Sonata No. 8 «Pathétique», mvt 3 – Rondo, Allegro'],
  mood:['Liebestraum No. 3','Étude Op. 10 No. 3','The Seasons — June: Barcarolle']};
const WOW_RX=[[/pathétique», mvt 1/i,'show'],[/«tempest», mvt 3/i,'show']];
const WOWT=new Map();Object.entries(WOW_LIB).forEach(([r,L])=>L.forEach(t=>{if(!WOWT.has(t))WOWT.set(t,r)}));
function wowOf(it){if(it._wow!==undefined)return it._wow;let r=WOWT.get(it.t)||null;if(!r)for(const [rx,k] of WOW_RX)if(rx.test(it.t)){r=k;break}return it._wow=r}
/* songs people ask for: new arrivals for «أغانيي» (you bring the file; the notes of these belong to their owners) */
const WOW_NEW=[['Golden','HUNTR/X · KPop Demon Hunters','film','trend'],['Soda Pop','Saja Boys · KPop Demon Hunters','film','trend'],['Your Idol','Saja Boys · KPop Demon Hunters','film','trend'],['What It Sounds Like','HUNTR/X · KPop Demon Hunters','film','trend'],
  ['Blue','yung kai','pop','trend'],['Beanie','Chezile','pop','trend'],['APT.','ROSÉ & Bruno Mars','pop','trend'],['WILDFLOWER','Billie Eilish','pop','trend'],['Ordinary','Alex Warren','pop','trend'],['Defying Gravity','Wicked','film','screen'],
  ['Pretty Little Baby','Connie Francis','pop','trend'],['Sailor Song','Gigi Perez','pop','trend'],['Beautiful Things','Benson Boone','pop','trend'],['Lose Control','Teddy Swims','pop','trend'],['Espresso','Sabrina Carpenter','pop','trend'],['Abracadabra','Lady Gaga','pop','trend'],
  ['The Fate of Ophelia','Taylor Swift','pop','trend'],['DtMF','Bad Bunny','pop','trend'],['I Wanna Be Yours','Arctic Monkeys','pop','trend'],
  ['Kick Back','Kenshi Yonezu · Chainsaw Man','film','screen'],['IRIS OUT','Kenshi Yonezu · Chainsaw Man: Reze','film','screen'],['JANE DOE','Kenshi Yonezu & Hikaru Utada · Chainsaw Man: Reze','film','screen'],
  ['Homura','LiSA · Demon Slayer: Mugen Train','film','screen'],['Akeboshi','LiSA · Demon Slayer','film','screen'],['Zankyosanka','Aimer · Demon Slayer','film','screen'],['Kizuna no Kiseki','MAN WITH A MISSION x milet · Demon Slayer','film','screen'],
  ['Specialz','King Gnu · Jujutsu Kaisen','film','screen'],['Yuusha','YOASOBI · Frieren','film','screen'],["A Cruel Angel's Thesis",'Evangelion','film','screen'],["L's Theme",'Death Note','film','screen'],['Mixed Nuts','Official HIGE DANdism · Spy x Family','film','screen'],['Bad Apple!!','Touhou','game','screen']];
const WOW_SONGS={known:['Another Love','Someone Like You','Bohemian Rhapsody','A Thousand Years','Hallelujah','Imagine','Let It Be','Perfect','All of Me','Someone You Loved','My Heart Will Go On','Let It Go','Piano Man','Take On Me','Billie Jean','Hotel California','Nothing Else Matters','Viva la Vida','Clocks','The Scientist','Shallow','Believer','In the End','Faded','Fly Me to the Moon','Dancing Queen','أنت عمري','الأطلال','قارئة الفنجان','زوروني كل سنة مرة','كيفك إنت','الأماكن'],
  trend:['Golden Hour','Die With A Smile','Birds of a Feather','Idea 10','lovely','Heat Waves','Sweater Weather','Glimpse of Us','Daylight','Until I Found You','As It Was','Snowman','Drowning Love'],
  mood:['River Flows in You','Experience','Nuvole Bianche','Una Mattina','Kiss the Rain',"Comptine d'un autre été",'Merry Christmas Mr. Lawrence','Married Life','Cinema Paradiso',"Gabriel's Oboe","Schindler's List"],
  screen:['Interstellar – Main Theme','Cornfield Chase','Time (Inception)',"He's a Pirate","Hedwig's Theme",'Merry-Go-Round of Life',"One Summer's Day",'Always With Me','Unravel','Gurenge','Kamado Tanjiro no Uta','Idol','Blue Bird','Shinzou wo Sasageyo','Sparkle','Nandemonaiya','Davy Jones','Game of Thrones – Main Title','Stranger Things – Theme','The Avengers','Lux Aeterna','Now We Are Free','Way Back Then','Megalovania','Sweden','Wet Hands','Zelda – Main Theme','Super Mario Bros. Theme','Pokémon Theme','Song of Storms','Halo Theme','115','Damned',"Mia & Sebastian's Theme",'City of Stars','Star Wars – Main Theme','Jurassic Park Theme','The Imperial March']};
const WOWS=new Map();const wn=t=>{try{return wishNorm(t)}catch(e){return String(t).toLowerCase()}};Object.entries(WOW_SONGS).forEach(([r,L])=>L.forEach(t=>WOWS.set(wn(t),r)));WOW_NEW.forEach(([t,,,r])=>WOWS.set(wn(t),r));
const wowSong=w=>w.wow||WOWS.get(wn(w.t))||null;
/* add the new songs once (like every suggestion list: a song you delete never comes back) */
{const seen=new Set(store.get('wishSeen',[]));let i=900,added=0;WOW_NEW.forEach(([t,a,g,r])=>{if(seen.has(t))return;WISH.push({...wishMk([t,a,g],i++),wow:r});seen.add(t);added++});if(added){store.set('wishSeen',[...seen]);saveWish()}}
/* «أغانيي» gets a ✨ group */
{const old={...WISH_G};Object.keys(WISH_G).forEach(k=>delete WISH_G[k]);Object.entries(old).forEach(([k,v])=>{WISH_G[k]=v;if(k==='ready')WISH_G.wow='✨ معزوفات حلوة'});
 const base=wishList;wishList=function(){if(wishG!=='wow')return base();const q=wishQ.trim().toLowerCase();return WISH.filter(w=>wowSong(w)&&(!q||(w.t+' '+(w.a||'')).toLowerCase().includes(q)))}}
/* المعزوفات: a ✨ filter, and the reason on each card */
LF.wow=false;
{const base=libFiltered;libFiltered=function(){const L=base();if(!LF.wow)return L;const ord={trend:0,known:1,easy:2,mood:3,show:4};return L.filter(wowOf).sort((a,b)=>(ord[wowOf(a)]-ord[wowOf(b)])||a.lv-b.lv)}}
{const base=upChips;upChips=function(){base();const b=$('#pcWow');if(b)b.classList.toggle('sel',LF.wow)}}
{const base=pieceCard;pieceCard=function(it){const h=base(it),r=wowOf(it);return r?h.replace('<div class="tags">',`<div class="tags"><span class="tag wow" title="${esc(WOWR[r])}">✨ ${esc(WOWR[r])}</span>`):h}}
(()=>{const b=$('#pcWow');if(!b)return;b.onclick=()=>{LF.wow=!LF.wow;upChips();renderLib()}})();
/* the library intro shows the real count instead of a number that went stale */
document.addEventListener('page',e=>{if(e.detail!=='pieces')return;const el=$('#pcIntro');if(!el||el.dataset.n)return;libLoad().then(()=>{el.dataset.n=1;el.textContent=el.textContent.replace('مئات المعزوفات والتمارين',`${LIBX.items.length} معزوفة وتمرين`)}).catch(()=>{})});
window.__wow={wowOf,wowSong,WOWR,WOW_NEW};
