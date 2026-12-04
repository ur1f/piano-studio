/* ---------- «أغانيي»: notated files sound like a person playing them ----------
   A MuseScore file usually carries written dynamics (p, mf, f) but machine timing, and before this it was played exactly that way.
   Now a notated or quantised file keeps its written dynamics as the level, and gets the style model's phrasing, voicing and timing
   on top (pop, modern piano, or game/anime songs each have their own way). A real human MIDI performance is left alone. */
function onGrid(ns,meas){const on=[...new Set(ns.map(n=>Math.round(n.t*1000)))].sort((a,b)=>a-b).map(x=>x/1000);if(on.length<12)return false;
  if(meas&&meas.length>3){let ok=0,tot=0;for(const t of on){let i=0;while(i+1<meas.length&&meas[i+1]<=t+1e-4)i++;const L=(meas[i+1]??meas[i]+(meas[i]-(meas[i-1]??meas[i]-2)))-meas[i];if(!(L>.1))continue;const x=(t-meas[i])/L*48;tot++;if(Math.abs(x-Math.round(x))<.12)ok++}return tot>10&&ok/tot>.9}
  const d=on.slice(1).map((t,i)=>t-on[i]).filter(x=>x>.03).sort((a,b)=>a-b);if(d.length<10)return false;const g=d[Math.floor(d.length*.1)];let ok=0;
  for(const x of d){const r=x/g,r3=x/(g/3);if(Math.abs(r-Math.round(r))<.07||Math.abs(r3-Math.round(r3))<.07)ok++}return ok/d.length>.9}
{const base=wishExpress;wishExpress=function(r,w){try{const ns=r.notes;if(!ns||ns.length<8||(window.S&&S.wishExpr===false)||(wishFlat(ns)&&!ns.dyn)||!(r.qmap||onGrid(ns,r.meas)))return base(r,w);
    const flatR={...r,notes:Object.assign(ns.map(n=>({...n,v:.6})),{ped:ns.ped||[]})};const E=base(flatR,w);if(!E||!E.notes||E.notes.length!==ns.length)return base(r,w);
    const mE=E.notes.reduce((a,n)=>a+n.v,0)/E.notes.length;
    const notes=E.notes.map((n,i)=>({...n,v:Math.max(.12,Math.min(.97,(ns[i].v??.6)+(n.v-mE)*.8))}));return {...E,notes}}catch(e){console.warn('wishx',e);return base(r,w)}}}
window.__wishx={onGrid,express:(r,w)=>wishExpress(r,w)};
