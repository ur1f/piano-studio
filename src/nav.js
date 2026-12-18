/* ---------- a shorter menu ----------
   Fifteen pages in the side menu was a lot for someone new. The menu now shows five: الرئيسية، اعزف، الاستوديو، تعلّم، أدوات, plus حسابي
   and الجديد. Every page is still there: a row at the top of the page switches between the pages of the same group. «القائمة الكاملة»
   at the bottom of the menu brings back the old menu (store 'navFull'), and «القائمة المختصرة» returns. */
const NAVG=[
  {main:'home',t:'الرئيسية',p:{home:'الرئيسية'}},
  {main:'pieces',t:'اعزف',p:{pieces:'المعزوفات',listen:'المشغّل'}},
  {main:'studio',t:'الاستوديو',p:{studio:'الاستوديو',edit:'المحرر'}},
  {main:'path',t:'تعلّم',p:{path:'مسارك',basics:'الأساسيات',lessons:'الدروس',train:'التدريب',coach:'المدرب',play:'التحديات'}},
  {main:'mysong',t:'أدوات',p:{mysong:'حلّل أغنية',find:'وش هاللحن؟'}},
  {main:'account',t:'حسابي',p:{account:'حسابي'}},{main:'todo',p:{todo:'الجديد'}}];
const navGroup=pg=>NAVG.find(g=>pg in g.p);
let navCur='home';
function navApply(){const full=!!store.get('navFull',false),nav=$('.top');if(!nav)return;document.body.classList.toggle('navShort',!full);
  $$('.top a[href^="#"]').forEach(a=>{const id=a.getAttribute('href').slice(1),g=NAVG.find(x=>x.main===id),sp=a.querySelector('span');
    if(sp&&!sp.dataset.full)sp.dataset.full=sp.firstChild?sp.firstChild.textContent:'';
    const main=!!g;a.classList.toggle('navHide',!full&&!main);if(sp&&sp.firstChild&&g&&g.t)sp.firstChild.textContent=full?sp.dataset.full:g.t});
  let sw=$('#navSwitch');if(!sw){sw=document.createElement('button');sw.id='navSwitch';sw.className='navSwitch';sw.onclick=()=>{store.set('navFull',!store.get('navFull',false));navApply()};
    const after=$('.top a[href="#todo"]');(after&&after.nextSibling?nav.insertBefore(sw,after.nextSibling):nav.appendChild(sw))}
  sw.textContent=full?'القائمة المختصرة':'القائمة الكاملة';sw.title=full?'خمس أقسام والباقي داخلها':'كل الصفحات في القائمة زي قبل';const sh=document.querySelector('.page.show');navMark(sh?sh.id:navCur)}
function navMark(pg){navCur=pg;const full=!!store.get('navFull',false),g=navGroup(pg);
  if(!full&&g)$$('.top a[href^="#"]').forEach(a=>{const id=a.getAttribute('href').slice(1);if(id===g.main)a.classList.add('cur')});
  /* the row of sister pages at the top of the page */
  /* the same page again (some features call the router often): leave the row as it is, so nothing on the page jumps */
  const have=document.querySelector('.subnav');if(have&&have.dataset.pg===pg&&!full)return;
  $$('.subnav').forEach(x=>x.remove());if(full||!g||Object.keys(g.p).length<2)return;const page=document.getElementById(pg);if(!page)return;
  const row=document.createElement('nav');row.className='subnav';row.dataset.pg=pg;row.setAttribute('aria-label',g.t);
  row.innerHTML=Object.entries(g.p).map(([id,t])=>`<a href="#${id}"${id===pg?' class="cur" aria-current="page"':''}>${t}</a>`).join('');
  /* inside the page's own top: the studio's bar (no extra row above the piano), or the page's header, so it reads as part of the page */
  const bar=page.querySelector(':scope > .bar1'),head=page.querySelector(':scope > header, :scope > .phead, :scope > .hero, :scope > section:first-of-type > header');
  if(bar){row.classList.add('inBar');bar.prepend(row)}else if(head){row.classList.add('inHead');head.prepend(row)}else page.prepend(row)}
document.addEventListener('page',e=>navMark(e.detail));
navApply();
