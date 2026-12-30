/* ===== v118.7 جستجوی هوشمند حساب‌ها (صاحب اپ: «جست‌وجو با خطا هم صورت بگیرد، حساب‌های شبیه را بیاورد، جست‌وجوی هوشمند داشته باشد») =====
   سه لایه، همه روی گوشی و بی‌درنگ:
   ۱) یکسان‌سازی نوشتار: ي/ی، ك/ک، ة/ه، أإآ/ا، ؤ/و، ئ/ی، اعراب، نیم‌فاصله و کشیده (smN)
   ۲) «هم‌صدا»ها یکی حساب می‌شوند: ث ص → س، ذ ض ظ → ز، ط → ت، ح → ه، غ → ق، آ → ا (smL) + ترتیب کلمه‌ها مهم نیست + فاصله مهم نیست
      (این لایه همان جستجوی معمولی است: cuHit در 14 از smHit کمک می‌گیرد، پس همه جاهایی که حساب جستجو می‌شود بهتر می‌شوند)
   ۳) غلط تایپی: هر کلمه جستجو با کلمه‌های نام حساب و نام صاحب حساب‌های بانکی‌اش با «فاصله ویرایش» مقایسه می‌شود
      (یک حرف جا افتاده/اضافه/عوض/جابه‌جا؛ برای کلمه ۵ حرفی به بالا دو حرف) + فارسی که با کیبورد انگلیسی تایپ شده (ugd → علی)
      نتیجه لایه ۳ جدا با عنوان «حساب‌های شبیه» نشان داده می‌شود (cuSim) — هیچ‌وقت به‌جای نتیجه دقیق نمی‌نشیند */
const SMK={'ي':'ی','ى':'ی','ك':'ک','ة':'ه','ۀ':'ه','أ':'ا','إ':'ا','ٱ':'ا','ؤ':'و','ئ':'ی','ء':'','ـ':''};
const smN=s=>nzName(toEn(String(s||''))).replace(/[ً-ٰٟ]/g,'').replace(/[يىكةۀأإٱؤئءـ]/g,ch=>SMK[ch]);
const SML={'ث':'س','ص':'س','ذ':'ز','ض':'ز','ظ':'ز','ط':'ت','ح':'ه','غ':'ق','آ':'ا'};
const smL=s=>smN(s).replace(/[ثصذضظطحغآ]/g,ch=>SML[ch]);
/* کیبورد فارسی استاندارد روی کلیدهای انگلیسی */
const SMKB={q:'ض',w:'ص',e:'ث',r:'ق',t:'ف',y:'غ',u:'ع',i:'ه',o:'خ',p:'ح','[':'ج',']':'چ',a:'ش',s:'س',d:'ی',f:'ب',g:'ل',h:'ا',j:'ت',k:'ن',l:'م',';':'ک',"'":'گ',z:'ظ',x:'ط',c:'ز',v:'ر',b:'ذ',n:'د',m:'پ',',':'و','\\':'پ',H:'آ'};
const smKb=q=>/^[a-z;'\[\],\\H ]+$/i.test(q)&&(q.match(/[a-z]/gi)||[]).length>=2?q.replace(/[a-z;'\[\],\\]/gi,ch=>SMKB[ch]||SMKB[ch.toLowerCase()]||ch):'';
/* متن شُل (هم‌صداها یکی، بدون فاصله) و کلمه‌های نام هر حساب؛ در همان نمایه جستجو (cuHayC در 14) نگه داشته می‌شود */
function smAcc(c){const h=cuHayC(c);if(h.L===undefined){h.L=smL(h.s);h.L0=h.L.replace(/\s+/g,'');
    const N=[c.name,c.title&&c.title.length>3?c.title:''];try{if(typeof cuIbL==='function'&&c.grp!=='بانک')cuIbL(c).forEach(o=>{if(o.h)N.push(o.h)})}catch(e){}
    const W=new Set();N.forEach(n=>{const T=smL(String(n||'').replace(/[()«»\-_.،,]/g,' ')).split(/\s+/).filter(w=>w.length>1&&!/^\d+$/.test(w));T.forEach((w,i)=>{W.add(w);if(T[i+1])W.add(w+T[i+1])})});h.W=[...W]}
  return h}
/* لایه ۱ و ۲: هر کلمه جستجو (شُل) جایی در متن حساب باشد، به هر ترتیب؛ یا کل جستجو بدون فاصله */
// v140.2 خواسته صاحب اپ، پردازش عبارت یک بار برای کل فهرست
let smLastQuery;
function smHit(c,q){
  if(!smLastQuery||smLastQuery.q!==q){
    const L=smL(q),joined=L.replace(/\s+/g,'');
    smLastQuery={q,L,joined,terms:!L||/^\d+$/.test(joined)?null:L.split(/\s+/).filter(Boolean)}
  }
  const {terms,L,joined}=smLastQuery;
  if(!terms)return false;
  const h=smAcc(c);
  return terms.every(t=>h.L.includes(t))||(L.length>2&&h.L0.includes(joined))
}
/* فاصله ویرایش با جابه‌جایی دو حرف کنار هم (OSA)، با حد بالا */
function smDist(a,b,k){const n=a.length,m=b.length;if(Math.abs(n-m)>k)return k+1;let p2=null,p=Array.from({length:m+1},(_,j)=>j);
  for(let i=1;i<=n;i++){const r=[i];let mn=i;for(let j=1;j<=m;j++){let v=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);r[j]=v;if(v<mn)mn=v}if(mn>k)return k+1;p2=p;p=r}return p[m]}
/* غلط مجاز: ۳ حرفی یک غلط (فقط وقتی کلمه دیگری از جستجو درست خورده باشد)، ۴ تا ۶ حرفی یک غلط، ۷ حرفی به بالا دو غلط */
const smK=t=>t.length<=2?0:t.length<=6?1:2;
/* یک کلمه جستجو با یک کلمه نام: کامل، اول کلمه (هنوز در حال تایپ)، یا با غلط */
function smTok(t,W){let best=9;const k=smK(t);for(const w of W){if(w===t||w.startsWith(t))return 0;if(w.includes(t)&&t.length>2){best=Math.min(best,.3);continue}if(!k)continue;
    const d=Math.min(smDist(t,w,k),w.length>t.length+1?smDist(t,w.slice(0,t.length),k)+.2:9);if(d<best)best=d}return best<=k?best:9}
/* لایه ۳: حساب‌های شبیه که با جستجوی معمولی پیدا نشده‌اند؛ L = فهرست حساب‌ها، ex = چیزی که قبلاً پیدا شده (Set شناسه) */
function cuSim(L,q0,n,ex){const q=smN(q0);if(!q||/\d/.test(q))return [];const kb=smKb(clean(q0)),T=smL(q).split(/\s+/).filter(Boolean);
  if(!kb&&T.join('').length<3)return [];const TK=kb?smL(kb).split(/\s+/).filter(Boolean):null,R=[];
  for(const c of L){if(ex&&ex.has(String(c.id)))continue;
    if(kb&&smHit(c,kb)){R.push([c,-1]);continue}
    const h=smAcc(c);if(!h.W.length)continue;const sc=TT=>{let s=0,an=0;for(const t of TT){const d=smTok(t,h.W);if(d>=9||(t.length===3&&d>=1&&TT.length===1))return -9;if(d<1)an=1;s+=d}return an||TT.some(t=>t.length>3)?s:-9};
    let s=sc(T);if(s<0&&TK)s=sc(TK);
    if(s>=0)R.push([c,s])}
  R.sort((a,b)=>(a[1]-b[1])||String(b[0].lastAt||b[0].createdAt||'').localeCompare(String(a[0].lastAt||a[0].createdAt||'')));
  const out=R.slice(0,n||8).map(x=>x[0]);out.kb=kb&&R.some(x=>x[1]===-1)?kb:'';return out}
/* عنوان بخش «حساب‌های شبیه» */
const cuSimH=(S,q0,cls)=>`<div class="${cls||'c6gh'} smh">${ic('search')}<span>${S.kb?'شاید با کیبورد انگلیسی تایپ شده: «'+esc(S.kb)+'»':'حساب‌های شبیه «'+esc(clean(q0))+'»'}</span><small>${fmt(S.length)} حساب · نزدیک به نوشته شما</small></div>`;
