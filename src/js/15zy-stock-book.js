// v132.6 خواسته صاحب اپ، گردش مشترک برای اعتبارسنجی انتقال در سرور و نمایش گوشی
const stockCaption=(m,into)=>into?'انتقال از '+(m.title||m.from):'انتقال به متفرقه برای ذوب';
const STK_SH='آبشده شرطی';
const xrWt=x=>x&&x.a==='gold'&&+x.w>0&&!+x.am?+x.w:x&&x.n!=null&&isFinite(+x.n)?+x.n:(parseFloat(x&&x.w)||0);
// v137.0 خواسته صاحب اپ، روزِ اصلاح در تهران و زنجیرهٔ مبناها، مستقل از تاریخ آخرین اصلاح
const stockCalendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'});
function stockDay(at){
  if(!at)return '';
  const ms=Date.parse(at);
  return Number.isFinite(ms)?stockCalendar.format(ms):''
}
function stockTrail(cfg,k){
  const b=cfg.gstk?.[k],rows=[];
  if(!b)return rows;
  const logs=Array.isArray(cfg.gstkL)?cfg.gstkL:[],L=logs.filter(z=>z?.k===k&&z.at&&z.at<=b.at).sort((a,b)=>b.at.localeCompare(a.at));
  let cur=b;
  for(let i=0;i<L.length&&cur;i++){
    const z=L[i];
    if(z.at>cur.at)continue;
    if(z.at!==cur.at)break;
    rows.push({...z,w:+cur.w||0,n:+cur.n||0});
    cur=Object.hasOwn(z,'prev')?z.prev:L[i+1]
  }
  if(cur&&rows.at(-1)?.at!==cur.at)rows.push({...cur,gap:true});
  if(rows.length&&!Object.hasOwn(rows.at(-1),'prev')&&logs.length>=80)rows.at(-1).gap=true;
  return rows.reverse()
}
function stockBasesAt(cfg,cut,missing){
  const B=cfg.gstk||{};
  if(!cut)return B;
  const selected=Object.create(null);
  for(const [k,b] of Object.entries(B)){
    if(!b?.at||stockDay(b.at)<=cut){selected[k]=b;continue}
    const trail=stockTrail(cfg,k),p=trail.filter(z=>stockDay(z.at)<=cut).at(-1);
    if(p)selected[k]=p;
    else if(trail[0]?.gap)missing?.push(k)
  }
  return selected
}
function stockWalk(custs,cfg,cut,F,afterBase=false){const M=new Map(),B=stockBasesAt(cfg,cut);let cx=null;
  const mv=(k,w,n,at,rc,dt)=>{if(!k)return;if(F&&!afterBase){F(k,+w||0,+n||0,String(at||''),dt||'',cx);return}const b=B[k];
    if(cut&&(dt||stockDay(at))>cut)return;
    if(b?.at&&String(at||'')<=String(b.at))return;
    if(F){F(k,+w||0,+n||0,String(at||''),dt||'',cx);return}let o=M.get(k);if(!o)M.set(k,o={w:0,n:0,rc:0});o.w+=w||0;o.n+=n||0;if(rc)o.rc++;if(at&&(!o.la||String(at)>o.la))o.la=String(at)};
  // v132.6 خواسته صاحب اپ، وزن ترازو در هر دو سمت یکسان است و عیار فقط برای شناسایی تکه است.
  const move=(m,c,t)=>{
    const from=m.from,ds=m.note||'';
    const side=(k,w,n,into)=>{
      const o={t:into?'in':'out',a:'gold',cat:k,pc:into?'':m.pc,ds,ay:m.ay,ang:m.ang,lab:m.lab};
      cx={c,t,o,i:into?'to':'from',move:m};
      mv(k,w,n,m.at,into,m.date)
    };
    if(m.sht&&c!==t){
      const o={t:'out',a:'gold',cat:'آبشده',pc:m.pc,ay:m.ay,ang:m.ang,lab:m.lab};
      cx={c,t,o,i:'from',move:m};
      mv(STK_SH,-m.w,0,m.at,0,m.date);mv(STK_SH,m.w,0,m.sht,0);mv('آبشده',-m.w,0,m.sht,0)
    }else side(from,m.countOnly?0:-m.w,-m.n,false);
    side('متفرقه',m.w,0,true)
  };
  for(const c of custs){if(!c||c.del)continue;
    if(c.sys==='stockMove'&&c.move){move(c.move,c,c);continue}
    if(c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv')continue;const at=t.at0||t.at,dt=t.date||'';
    for(const list of [t.items,t.xr])if(Array.isArray(list))for(const o of list)if(o?.scrap)move(scrapMove(o,t),c,t);
    // v115.7: آبشده شرطی که فروخته/تحویل شده از موجودی شرطی کم می‌شود (نه آبشده)؛ وقتی عیارش ثبت شد همان‌جا به آبشده منتقل می‌شود (مثل ورودی‌اش)
    const shOut=(o,w)=>{if(!(o.sh===1||(o.sh===2&&o.sht)))return false;mv(STK_SH,-w,0,at,0,dt);if(o.sh===2){mv(STK_SH,w,0,o.sht,0);mv('آبشده',-w,0,o.sht,0)}return true};
    (t.items||[]).forEach((it,i)=>{cx={c,t,o:it,i:'i'+i};if(it.ab&&shOut(it,+it.w||0))return;mv(it.k,-(+it.w||0),-(+it.cnt||0),at,0,dt)});
    for(const [xi,x] of (t.xr||[]).entries()){if(!x||x.pul||x.ga||x.hv||x.cat==='مانده قبلی')continue;cx={c,t,o:x,i:'x'+xi};const s=x.t==='buy'||x.t==='in'?1:-1;
      if(x.a==='gold'){if(x.cat==='مانده قبلی')continue;
        if(x.cat==='آبشده'&&s<0&&!x.pz&&shOut(x,xrWt(x)))continue;
        if(x.cat==='آبشده'&&s>0&&!x.pz&&(x.sh===1||(x.sh===2&&x.sht))){const w=xrWt(x);mv(STK_SH,w,0,at,1,dt);if(x.sh===2){mv(STK_SH,-w,0,x.sht,0);mv('آبشده',w,0,x.sht,1)}continue}
        const k=x.pz?'سکه پارسیان':!x.cat||x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat;mv(k,s*xrWt(x),s*(+x.cnt||0),at,s>0,dt)}
      else mv(x.a,0,s*(parseFloat(x.q)||0),at,s>0,dt)}}}
  if(F)return null;
  for(const k in B){const b=B[k]||{},o=M.get(k)||{w:0,n:0,rc:0};o.w+=+b.w||0;o.n+=+b.n||0;o.base=1;M.set(k,o)}
  M.forEach(o=>{o.w=Math.round(o.w*1000)/1000;o.n=Math.round(o.n*1000)/1000});return M}
const abIn=x=>!!x&&x.a==='gold'&&!x.pul&&x.cat==='آبشده'&&!x.pz&&(x.t==='buy'||x.t==='in');
const abOutX=x=>!!x&&x.a==='gold'&&!x.pul&&x.cat==='آبشده'&&(x.t==='sell'||x.t==='out');
const abKey=(x,t,i)=>x.pid||'L'+t.id+':'+i;
const abR3=v=>Math.round(v*1000)/1000;
/* v128.9 خواسته صاحب اپ: مبنای هر دو نوع آبشده همان گردش موجودی است. خروج نامعلوم
   از جمع انبار کم می‌شود ولی بدون مدرک به یک تکه مشخص نسبت داده نمی‌شود. */
/* v129.0 خواسته صاحب اپ: اول خروج قطعی، سپس برآورد خروج بی‌نشان فقط از ورودی‌های قبلی همان دسته. سند تغییر نمی‌کند. */ function abAllocate(P,moves,digits=toEn,norm=nzName){
  const byKey=new Map(),byAng=new Map(),free=[];
  const ang=p=>digits(String(p.ang||'')).trim(),eligible=(p,m)=>p.sh===m.sh&&(!m.at||p.at<=m.at)&&(!m.date||p.date<=m.date);
  for(const p of P){
    byKey.set(p.key,byKey.has(p.key)?null:p);
    const k=ang(p);if(!k)continue;
    if(!byAng.has(k))byAng.set(k,[]);
    byAng.get(k).push(p)
  }
  for(const m of moves){
    if(m.delta>=0)continue;
    if(!m.pc&&!ang(m)){free.push(m);continue}
    const matches=m.pc?[byKey.get(m.pc)]:(byAng.get(ang(m))||[]).filter(p=>eligible(p,m)&&(!m.lab||norm(p.lab||'')===norm(m.lab)));
    const p=matches.length===1&&matches[0];
    if(!p||p.sh!==m.sh){m.unknown=true;continue}
    p.av=abR3(p.av+m.delta);m.link=p.key;
    if(p.av<0)m.over=true
  }
  for(const m of free){
    let left=-m.delta;
    for(const p of P){
      if(p.av<=0||!eligible(p,m)||(m.lab&&norm(m.lab)!==norm(p.lab||'')))continue;
      const used=Math.min(left,p.av);
      p.av=abR3(p.av-used);left=abR3(left-used);
      p.estimated=m.estimated=true;
      if(!left)break
    }
    if(left)m.unknown=true
  }
}
function stockBars(custs,cfg,ex,cut,view){
  ex=String(ex??'');

  const P=[],moves=[],B=stockBasesAt(cfg,cut),groups=[new Map(),new Map()];
  for(const [sh,key] of ['آبشده',STK_SH].entries()){
    const b=B[key];if(!b||!(+b.w>0))continue;
    const at=String(b.at||'');
    P.push({key:sh?'BS':'B',w:+b.w,av:+b.w,ay:sh?0:750,sh,base:1,at,date:stockDay(at)})
  }
  /* عیار خوردن دو حرکت مخالف در شرطی دارد. بعد از اعمال تاریخ اصلاح، خالص هر ردیف ملاک است. */ stockWalk(custs,cfg,cut,(k,w,n,at,dt,ctx)=>{
    if(!ctx||!w||k!=='آبشده'&&k!==STK_SH)return;
    const sh=+(k===STK_SH),M=groups[sh],{c,t,o,i}=ctx;
    if(ex&&String(t.id)===ex&&!abIn(o))return;
    const prev=M.get(o);
    if(prev){prev.delta=abR3(prev.delta+w);return}
    M.set(o,{delta:w,sh,at,i,date:dt||stockDay(at),tx:t.id,no:t.no,cid:c.id,move:ctx.move,cu:ctx.move?stockCaption(ctx.move,false):view.cuName(c),
      key:abIn(o)?String(abKey(o,t,i.slice(1))):'',pc:o.pc?String(o.pc):'',ay:sh?0:+o.ay||750,
      ang:o.ang||'',lab:o.lab||'',ds:o.ds||'',ph:view.xrPh(o)})
  },true);
  for(const M of groups)for(const m of M.values()){
    if(!m.delta)continue;
    moves.push(m);
    if(m.delta>0)P.push({...m,key:m.key||'A'+m.tx+':'+m.sh+':'+P.length,w:m.delta,av:m.delta})
  }
  moves.sort((a,b)=>a.at.localeCompare(b.at));
  P.sort((a,b)=>a.at.localeCompare(b.at));
  abAllocate(P,moves,view.toEn,view.nzName);
  const net=['آبشده',STK_SH].map((k,i)=>abR3(moves.reduce((s,m)=>m.sh===i?s+m.delta:s,+(B[k]?.w||0))));
  const result={k:ex,L:P,moves,net};

  return result
}

// v132.6 خواسته صاحب اپ، مشخصات خروج از خود ردیف گرفته می‌شود، مستقل از مبلغ و عیار معادل
function scrapKey(o){
  if(!o||o.pul||o.hv||o.ga||o.pv||o.amn||o.a&&!['sell','out'].includes(o.t))return '';
  const k=o.a?(o.a!=='gold'?o.a:o.pz?'سکه پارسیان':o.cat):o.k;
  if(!k||['متفرقه','مانده قبلی','تعویض','مرجوعی','حواله'].includes(k))return '';
  return k==='آبشده'&&o.sh===1?STK_SH:k
}
function scrapMove(o,t){
  const from=scrapKey(o),s=o.scrap;
  return {from,pc:o.pc||'',w:s.w,n:s.n||0,countOnly:!!s.countOnly,at:t.at0||t.at,date:t.date,
    sht:from==='آبشده'&&o.sh===2?o.sht:null,ay:o.ay,ang:o.ang,lab:o.lab,title:s.title||from,note:s.note||'',by:t.by}
}
const scrapBar=k=>k==='آبشده'||k===STK_SH;
function scrapRecords(t){
  if(!t||t.del||t.type!=='inv')return [];
  return [...(Array.isArray(t.items)?t.items:[]),...(Array.isArray(t.xr)?t.xr:[])].filter(o=>o?.scrap).map(o=>scrapMove(o,t))
}
// کنترل خالص پس از فروش و انتقال در همان سند، با همان محاسبه در سرور و فرم
function stockIssue(accounts,cfg,rows,view,kind,pieces){
  let totals,bars;
  for(const m of rows){
    const k=m?.from;
    if(typeof k!=='string'||!k.trim()||typeof m.at!=='string'||!Number.isFinite(Date.parse(m.at))||
       !/^\d{4}-\d{2}-\d{2}$/.test(m.date)||!Number.isFinite(Date.parse(m.date)))return 'مشخصات انتقال معتبر نیست';
    const K=kind(k);
    if(k==='متفرقه'||K==='fx'||!Number.isFinite(m.w)||m.w<=0||m.w>=1e7||abR3(m.w)!==m.w||
       !Number.isSafeInteger(m.n)||m.n<0||!!m.countOnly!==(K==='count')||K==='count'&&!m.n||
       (scrapBar(k)&&m.n))return 'وزن یا تعداد انتقال به متفرقه معتبر نیست';
    if([k,'متفرقه'].some(g=>cfg.gstk?.[g]?.at>=m.at))return 'انتقال قبل از آخرین اصلاح موجودی مجاز نیست';
    totals??=stockWalk(accounts,cfg);
    const st=totals.get(k);
    if(!st||K!=='count'&&st.w<0||m.n&&st.n<0)return 'مقدار انتقال از موجودی «'+k+'» بیشتر است';
    if(scrapBar(k)){
      bars??=stockBars(accounts,cfg,'',null,view);
      const matches=bars.L.filter(p=>p.key===String(m.pc)&&!!p.sh===(k===STK_SH));
      if(!m.pc||matches.length!==1||matches[0].av<0||matches[0].at>m.at)return 'ماندهٔ تکهٔ آبشده برای انتقال کافی نیست'
    }
  }
  // خروج عادی یک گوشی قدیمی هم نمی‌تواند مانده‌ای را که همکار به متفرقه برده دوباره بفروشد.
  if(pieces?.size){
    bars??=stockBars(accounts,cfg,'',null,view);
    const used=new Set(bars.moves.filter(m=>m.move).map(m=>m.pc));
    if(bars.L.some(p=>pieces.has(p.key)&&used.has(p.key)&&p.av<0))return 'ماندهٔ این تکه قبلاً به متفرقه منتقل شده است'
  }
  return ''
}
if(typeof module!=='undefined'&&module.exports)module.exports={stockWalk,stockTrail,stockDay,stockBasesAt,stockBars,STK_SH,abR3,stockCaption,scrapMove,scrapBar,stockIssue,scrapRecords};
