/* ---- v120.0 زمان ثبت واریزی روی ردیف‌های لیست واریز ---- */
/* خواسته صاحب اپ (دو لیست دیروز و امروز با واریزی‌های یک بانک): «دو تا واریزی جدا از روزهای مختلف؛ تاریخ واریزی که جدا شده،
   تاریخ و ساعت واریز را بزند» → انتخاب خودش: «زمان ثبت واریزی». ردیف معمولی «🕒 دیروز ۱۷:۲۷»؛ بخشی که از واریزی دیگری جدا شده
   (splitOf) آیکن تقسیم + «جدا امروز ۱۰:۰۵»؛ متن کامل با روز ثبت واریزی اصلی در صفحه واریزی (entRegTx). واریزی‌ها createdAt ندارند؛ شناسه هر واریزی همان لحظه ساختن است
   (nid = ساعت × ۱۰۰۰، از v79.3 هر ثانیه هم‌گام می‌شود)، پس زمان ثبت از خود شناسه خوانده می‌شود. شناسه‌ای که زمان معقولی نمی‌دهد
   (خیلی قدیمی یا در آینده) = فقط روز ثبت (entryDate) بدون ساعت. فقط نمایش؛ هیچ داده‌ای عوض نمی‌شود. */
function entAt(x){if(!x)return null;if(x.createdAt){const d=new Date(x.createdAt);if(!isNaN(d))return d}
  const n=+x.id;if(!(n>1.5e15))return null;const d=new Date(Math.floor(n/1000)),t=d.getTime();if(isNaN(t)||t>Date.now()+864e5)return null;return d}
/* روز کوتاه: امروز / دیروز / «۱۳ آذر» */
function entDayL(iso){if(!iso)return '';const r=relDay(iso);if(r==='امروز'||r==='دیروز')return r;const D=dates(iso);return toFa(D.jd)+' '+JM[D.jm-1]}
/* {w:'ثبت'|'جدا', d:روز، t:ساعت یا ''، o:روز ثبت واریزی اصلی برای بخش جداشده} */
function entReg(x){if(!x)return null;const pc=x.splitOf!=null,d=entAt(x);
  const iso=d?isoOfTs(d):(pc?'':(x.originalEntryDate||x.entryDate||'')),r={w:pc?'جدا':'ثبت',d:iso?entDayL(iso):'',t:d?hm(d):'',iso};
  if(pc){const rt=entries.find(z=>z.id===x.splitOf),rd=rt&&entAt(rt),ri=rd?isoOfTs(rd):(rt&&(rt.originalEntryDate||rt.entryDate))||x.entryDate||'';
    r.o=ri&&ri!==iso?entDayL(ri):'';if(!r.d){r.w='ثبت';r.d=r.o;r.o=''}}
  return r.d?r:null}
/* چیپ کوچک خط دوم ردیف لیست */
function entRegH(x){const r=entReg(x);if(!r)return '';
  /* کوتاه تا کادر صاحب حساب کنارش جا داشته باشد: ساعت‌شمار = زمان ثبت؛ بخش جداشده آیکن تقسیم و رنگ بنفش و کلمه «جدا» دارد
     (در ردیفی که کادر صاحب حساب دارد کلمه «جدا» پنهان است تا جا بماند؛ متن کامل در صفحه واریزی) */
  const pc=r.w==='جدا';
  return `<i class="rgat${pc?' pc':''}" title="${pc?'جدا شده':'زمان ثبت'} ${esc(r.d)} ${r.t}" aria-label="${pc?'جدا شده':'زمان ثبت'} ${esc(r.d)} ${r.t}">${ic(pc?'split':'clock')}${pc?'<em class="rgj">جدا </em>':''}${esc(r.d)}${r.t?' '+r.t:''}</i>`}
/* متن کامل برای صفحه واریزی: «ثبت ۱۳ آذر ۱۴۰۵، ساعت ۱۷:۲۷» / «جدا شده ۱۴ آذر ۱۴۰۵، ساعت ۱۰:۰۵ از واریزی ثبت ۱۳ آذر» */
function entRegTx(x){const d=entAt(x),pc=x&&x.splitOf!=null,full=dd=>{const D=dates(isoOfTs(dd));return toFa(D.jd)+' '+JM[D.jm-1]+' '+toFa(D.jy)+'، ساعت '+hm(dd)};
  if(!d)return '';let s=(pc?'جدا شده ':'')+full(d);
  if(pc){const rt=entries.find(z=>z.id===x.splitOf),rd=rt&&entAt(rt);if(rd)s+=' · از واریزی ثبت '+full(rd)}
  return s}
