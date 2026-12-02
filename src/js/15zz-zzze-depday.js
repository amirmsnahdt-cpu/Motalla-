/* ---- v110.9 واریزی‌ها به تفکیک لیست روز در «حواله به مشتری» ----
   صاحب اپ: «قسمت حواله به حساب مشتری و واریزی‌های بانکی از مشتری به مشتری را به تفکیک لیست‌های روز داشته باشم؛ بدانم این واریزی برای فردا و این برای پس‌فرداست».
   هر واریزیِ ارسال‌نشده با روز لیستش (PD) دیده می‌شود: زیر هر حسابی که به او بدهکاریم «آزاد · فردا ۳۰۰م · پس‌فردا ۱۷م»،
   و وقتی حساب بیش از یک واریزی دارد (یا طلب آزاد هم دارد) ردیف جدای هر واریزی با روزش زیر همان حساب، تا همان روز انتخاب شود؛
   واریزی‌های بی‌حساب زیر سرتیتر روزشان. ترتیب همیشه از نزدیک‌ترین روز. */
/* v115.9: واریزی ارسال‌شده با مانده آزاد → روز همان مانده */
const ddK=x=>{if(x&&x.sentBid&&OWFP){const f=OWFP.get(x.id);if(f&&f.d)return f.d}return PD(x)||''};
/* [[x,l]…] → [{d,L,s}] به ترتیب روز */
function ddGroups(D){const M=new Map();for(const z of D||[]){const k=ddK(z[0]);if(!M.has(k))M.set(k,{d:k,L:[],s:0});const g=M.get(k);g.L.push(z);g.s+=+z[1]||0}return [...M.values()].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
const ddLab=d=>d?payLab(d):'بی‌تاریخ';
/* «فردا ۳۰۰م · پس‌فردا ۱۷م» */
const ddTx=D=>ddGroups(D).map(g=>ddLab(g.d)+' '+(typeof ppM==='function'?ppM(g.s):fmt(g.s))).join(' · ');
const ddBk=x=>x.bankShow||(x.iban?ibanBank(x.iban):'')||'';
/* ردیف واریزیِ یک حساب در دستگاه تسویه */
const ckPrDep=(x,l,n)=>`<button type="button" class="ptm-br ddr" data-act="ckPick" data-k="dep" data-id="${x.id}"><span class="ckbi ddc">${esc(ddLab(ddK(x)))}</span><span class="tx"><b>واریزی ${esc(ddLab(ddK(x)))}${n>1?' · '+esc(fullName(x)):''}</b><small>مانده <em>${fmt(l)}</em></small>${ddBk(x)?`<small class="s2">${esc(ddBk(x))}${x.settled?'، بخشی تسویه شده':''}</small>`:''}</span></button>`;
