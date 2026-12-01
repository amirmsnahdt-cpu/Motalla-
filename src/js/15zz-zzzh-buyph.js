/* ---- v112.5 عکس اجباری خرید از مشتری ----
   صاحب اپ: «برای خرید از مشتری حتماً خطا اعمال شود و عکس حتماً گرفته شود؛ بدون عکس ثبت نشود؛ دکمه تأیید در لحظه آخر به دوربین تبدیل شود و عکس گرفته شود و خرید ثبت شود».
   ردیف تازه خرید (xr buy، نه پولی، نه مانده قبلی) از طلا یا سکه: تا عکس ندارد ثبت نمی‌شود (ACT.xrSave → bphMsg).
   در پله آخر دکمه سبز «افزودن» = «عکس و ثبت»: دوربین گوشی باز می‌شود (همان ورودی data-galadd)، پس از تأیید عکس ردیف خودش ثبت می‌شود (bphDone).
   ویرایش ردیف‌های قدیمی بی‌عکس آزاد است (x.i != null). */
/* v112.6 (صاحب اپ: «کالایی که فروخته می‌شود هم باید عکس داشته باشد»): فروش هم — ردیف کالا (sv.qa با k، از جمله آبشده) و فروش طلا/سکه (xr sell) */
const bphNeed=o=>{if(!o||xrPh(o).length)return false;if(o.t==null)return o.k!=null&&o.i==null;return o.i==null&&(o.t==='buy'||o.t==='sell')&&!o.pul&&!o.pv&&(o.a==='gold'||(XA[o.a]||{}).k==='c')};
const bphSell=o=>!!o&&(o.t==null||o.t==='sell');
/* ردیفی که الان در پنل باز است (ردیف طلا/سکه یا ردیف کالا) */
const bphCur=()=>{const a=sv&&sv.qa;if(!a)return null;const K=stKind();return K==='xr'?a.x:K==='it'||K==='ab'?a:null};
function bphBtn(ed,o){return `<label class="stnx go stcam" data-gref='{"k":"row","fin":"${bphSell(o)?'s':'b'}"}' aria-label="عکس کالا و ثبت">${ic('cam')}<span>عکس و ${ed?'ذخیره':'ثبت'}</span><input type="file" accept="image/*" capture="environment" data-galadd="1" hidden></label>`}
function bphMsg(o){toast((bphSell(o)?'فروش کالا':'خرید از مشتری')+' بدون عکس ثبت نمی‌شود؛ با دکمه «عکس و ثبت» از کالا عکس بگیرید',true)}
/* پیش از باز شدن دوربین: اگر پله‌ای ناقص است، دوربین باز نشود و همان پله نشان داده شود */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('label.stcam');if(!b||cur!=='sell'||!sv||!sv.qa||!bphCur())return;
  try{stRead()}catch(_){}const S=stSteps(),miss=S.findIndex(s=>!stOk(s));
  if(miss>=0){e.preventDefault();e.stopPropagation();GAL=null;sv.qa.st=miss;stRe();toast(S[miss].msg||S[miss].lab+' را بزنید',true);return}
},true);
/* v113.6 (صاحب اپ: «با دقت عکس گرفته نمی‌شود، باید چند بار بزنم تا دوربین باز شود»): کروم/وب‌ویو برچسبِ دکمه عکس را وقتی متنِ فیلدِ پله
   انتخاب‌شده است (فیلد با فوکوس همه متنش را انتخاب می‌کند) به ورودی فایل نمی‌رساند و دوربین باز نمی‌شد. برای همه دکمه‌های عکس (برچسبی که ورودی فایل دارد)
   خودمان همان لحظه ورودی را باز می‌کنیم؛ اگر شنونده‌ای پیش‌تر جلویش را گرفته (پله ناقص) کاری نمی‌کنیم */
document.addEventListener('click',e=>{if(e.defaultPrevented)return;const t=e.target,L=t&&t.closest&&t.closest('label');if(!L||t.tagName==='INPUT')return;
  const I=L.querySelector('input[type=file]');if(!I||I.disabled)return;e.preventDefault();
  try{const s=window.getSelection&&window.getSelection();if(s&&s.removeAllRanges)s.removeAllRanges()}catch(_){}I.click()},true);
function bphDone(){const o=cur==='sell'&&sv&&sv.qa?bphCur():null;if(!o||!xrPh(o).length)return;GAL=null;stFinish()}
