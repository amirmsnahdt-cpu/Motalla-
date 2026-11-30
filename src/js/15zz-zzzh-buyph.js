/* ---- v112.5 عکس اجباری خرید از مشتری ----
   صاحب اپ: «برای خرید از مشتری حتماً خطا اعمال شود و عکس حتماً گرفته شود؛ بدون عکس ثبت نشود؛ دکمه تأیید در لحظه آخر به دوربین تبدیل شود و عکس گرفته شود و خرید ثبت شود».
   ردیف تازه خرید (xr buy، نه پولی، نه مانده قبلی) از طلا یا سکه: تا عکس ندارد ثبت نمی‌شود (ACT.xrSave → bphMsg).
   در پله آخر دکمه سبز «افزودن» = «عکس و ثبت»: دوربین گوشی باز می‌شود (همان ورودی data-galadd)، پس از تأیید عکس ردیف خودش ثبت می‌شود (bphDone).
   ویرایش ردیف‌های قدیمی بی‌عکس آزاد است (x.i != null). */
const bphNeed=x=>!!x&&x.i==null&&x.t==='buy'&&!x.pul&&!x.pv&&(x.a==='gold'||(XA[x.a]||{}).k==='c')&&!xrPh(x).length;
function bphBtn(ed){return `<label class="stnx go stcam" data-gref='{"k":"row","fin":1}' aria-label="عکس طلا و ثبت">${ic('cam')}<span>عکس و ${ed?'ذخیره':'ثبت'}</span><input type="file" accept="image/*" capture="environment" data-galadd="1" hidden></label>`}
function bphMsg(){toast('خرید از مشتری بدون عکس ثبت نمی‌شود؛ با دکمه «عکس و ثبت» از طلا عکس بگیرید',true)}
/* پیش از باز شدن دوربین: اگر پله‌ای ناقص است، دوربین باز نشود و همان پله نشان داده شود */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('label.stcam');if(!b||cur!=='sell'||!sv||!sv.qa||!sv.qa.x)return;
  try{stRead()}catch(_){}const S=stSteps(),miss=S.findIndex(s=>!stOk(s));
  if(miss>=0){e.preventDefault();e.stopPropagation();GAL=null;sv.qa.st=miss;stRe();toast(S[miss].msg||S[miss].lab+' را بزنید',true)}},true);
function bphDone(){if(cur!=='sell'||!sv||!sv.qa||!sv.qa.x||!xrPh(sv.qa.x).length)return;GAL=null;stFinish()}
