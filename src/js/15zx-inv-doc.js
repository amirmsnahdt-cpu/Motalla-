/* ============ v90.8 فاکتور: «تنظیمات فاکتور» و موتور چاپ ============
   خواسته صاحب اپ: «تنظیمات فاکتور در درون برنامه برای همه نوع فاکتور فروش و خرید که بتوانم همه‌چیز را تنظیم کنم: ردیف‌ها و ارتفاع‌ها، قسمت‌های مانده حساب،
   از لوگو تا همه‌چیز، اضافه و کم کردن ستون‌ها؛ فاکتور آبشده با تنظیمات خودش و فاکتور فروش طلا با تنظیمات خودش؛ اجرت و سود درصدی و مبلغ تومانی زیرش یا خیر».
   هر «قالب» (INVP: فروش طلا · آبشده · خرید · رسید) یک دسته تنظیم دارد. پیش‌فرض همه = INVD، پیش‌فرض ویژه هر قالب = INVT، و فقط چیزهایی که مدیر عوض کرده
   در رکورد تنظیمات (cfg.inv[قالب]) نگه داشته و همگام می‌شود؛ invCfg(قالب) این سه را روی هم می‌گذارد و invClean مقدار نامعتبر را به پیش‌فرض برمی‌گرداند
   (تنظیم خراب هیچ‌وقت چاپ را خراب نمی‌کند). قالب هر سند را invProf از ردیف‌هایش می‌فهمد. صفحه تنظیمات در 15zy است.

   برگه «جدول زرّین» (v90.6): «مطلا» یعنی زرنگار؛ در نسخه‌های خطی دور متن «جدول» می‌کشیدند: یک نوار طلا میان دو خط نازک مشکی. همین جدول سه‌خطی قاب برگه است،
   لوگو مثل مُهر بالای برگه می‌نشیند و عنوان با نستعلیق نوشته می‌شود (invCal در 15zw). برگه A5 افقی است و همه اندازه‌ها میلی‌متر و ثابت:
   سربرگ → نوار مشتری و مظنه → یک قاب (ردیف‌های سند در گروه‌های فروش / خرید / دریافت / پرداخت و پایین همان قاب جدول «حساب مشتری») → پانویس.
   برگه‌ها را خود invDoc می‌چیند، نه مرورگر: هر صفحه یک <section class="sht"> دقیقاً هم‌اندازه کاغذ است و ارتفاع هر تکه معلوم است؛ ردیف‌هایی که جا نشوند
   به برگه بعد می‌روند و «حساب مشتری» فقط روی برگه آخر می‌آید. چرا: پیش‌نمایش داخل برنامه، PDF گوشی (pdfMake، هر صفحه یک عکس) و چاپ مرورگر سه موتور جدا
   هستند و فقط چیدمان با اندازه ثابت در هر سه یک شکل درمی‌آید. نکته‌های همان مسیر: @page باید «margin:0mm» باشد (pageSpec عدد را با mm می‌خواند)،
   body نباید class داشته باشد (pdfMake به آن class="__pb" می‌دهد و صفت تکراری SVG را خراب می‌کند)، و چیزی با position:absolute چیده نمی‌شود.
   کاغذ A4 افقی همان برگه است که همه میلی‌مترها و اندازه قلم‌هایش در ۱٫۴۱۴ ضرب شده (invScale)؛ «A4 عمودی» دو برگه A5 (نسخه مشتری و فروشگاه) روی یک کاغذ است. */
// v138.7 خواسته صاحب اپ، تنظیمات چاپ فاکتور پولی جدا از خرید و فروش طلا ذخیره شود.
const INVP=[['sale','فروش طلا','کالای ساخته، سکه و هر فروش دیگر'],['ab','آبشده','وقتی همه کالاهای سند آبشده است'],['pul','پولی','خرید و فروش پولی'],['buy','خرید','خرید از مشتری، بدون فروش'],['rcp','رسید','دریافت و پرداخت بدون کالا']];
// v130.6 خواسته صاحب اپ: پیام پایان سررسید برای تمام قالب‌ها
const pickupNote=S=>toFa(S.pickMsg||'برای تحویل طلای آبشده از ساعت ۲۰ تا ۲۱ به گالری تشریف بیاورید.');
const INVD={pickMsg:'',paper:'b14',bg:'c',ink:'c',frame:'g',copy:0,
  lp:'c',cal:1,ttl:'',cn:0,wd:0,
  ph:1,cno:0,nid:0,mz:1,g18:1,
  cw:'a',cay:'a',cw7:'n',clab:'n',cang:'n',crt:'a',cgv:'n',caj:'a',cpp:'a',cppT:'a',ctx:'a',
  // v138.9 خواسته صاحب اپ، «خودکار» رفتار پیشین قالب پولی را نگه می‌دارد.
  pulRate:'a',aj:'p',pp:'p',rt:'m',qlRate:1,buyRate:1,
  // v137.4 خواسته صاحب اپ، تا انتخاب مبنای مستقل، فاکتورهای قبلی همان تنظیم خرید را دارند.
  swapRate:'buy',
  // v135.5 خواسته صاحب اپ، نمایش ردیف خرید در حالت خودکار از تنظیمات فاکتور می‌آید
  // v135.7 خواسته صاحب اپ، نمایش اطلاعات فروش برای همکاران مستقل از خرید
  sellWeight:1,sellRaw:1,sellFees:1,sellFinal:1,
  // v136.0 خواسته صاحب اپ، واحد کنار فی و عیار کنار نام کالای خرید
  // نمونهٔ ۱۳۹٫۲، خواسته صاحب اپ، عیار در شرح خرید و تعویض فقط با انتخاب مدیر چاپ شود.
  buyGramUnit:1,buyAy:'off',
  rowCost750:0,rowWeight:'a',rowFinal:'a',rowRaw:'a',labPhone:1,buyPricing:null,
  rh:5.5,fs:0,cap:'a',sum:1,ex:1,py:1,tn:1,fill:'b',
  acc:1,ap:1,ad:1,ag:'y',ax:'a',an:1,lg:1,wr:'w',wds:1,/* v125.5 شبای مقصد در خط واریزی */wdi:1,wdt:'',/* v117.8 ساعت تماس و متن جمله پیگیری (خالی = متن همیشگی) */wdh:'',wdx:'',/* v112.4 عکس طلاهای خریداری‌شده/دریافتی از مشتری زیر فاکتور */bph:1,
  /* v100.5 (صاحب اپ: «سود بیشتر از ۷ مثلاً ۷٫۰۱ ذخیره می‌شود؛ همان ۷ بزند») درصد سود در چاپ بدون اعشار (فقط نوشته؛ مبلغ‌ها دست نمی‌خورد) */ppi:1,/* v107.8: کنار ردیف تخفیف «از سود کم شد · سود نهایی n٪» (ردیف کالا دست نمی‌خورد) */dpf:1,/* v110.4 (صاحب اپ: «کنار ریز طلا و مبلغ، بدهکار/بستانکار») کنار مبلغ هر ردیف (و وزن ۷۵۰ ردیفی که به حساب طلا می‌نشیند) طرف حساب نوشته می‌شود */rsd:1,
  // نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، عنوان ردیف‌های سند و فاکتور، مستقل از جدول مانده‌ها.
  rowSide:1,rowWords:'c',
  /* v99.3 «تنظیم جای چاپ روی کاغذ»، جدا برای هر راه چاپ (a = اپ اندروید، i = آیفون، w = کامپیوتر/مرورگر): psk؟ = اندازه ٪، psx؟ = جابه‌جایی به راست (میلی‌متر، منفی = چپ)،
     psy؟ = جابه‌جایی به پایین. فقط هنگام چاپ اعمال می‌شود (prCal)، نه در خود برگه. نام‌ها عمداً بلندند: py از قبل «هر پرداخت یک ردیف / یک ردیف جمع» است */pska:100,psxa:0,psya:0,pski:100,psxi:0,psyi:0,pskw:100,psxw:0,psyw:0,
  /* v99.4 کشیدن جدا: psw؟ = چند درصد به عرض چاپ اضافه/کم شود، psh؟ = به ارتفاع (روی اندازه psk؟ می‌نشیند؛ ۰ = بدون کشیدگی) */pswa:0,psha:0,pswi:0,pshi:0,psww:0,pshw:0,
  /* v99.6 چرخش جبرانی (درجه، + = جهت عقربه‌های ساعت) برای چاپگری که کاغذ را همیشه کمی کج می‌کشد */psra:0,psri:0,psrw:0,
  /* v100.2 راه چهارم «d» = چاپ مستقیم اپ اندروید روی چاپگر وای‌فای (15zz-yprn) */pskd:100,psxd:0,psyd:0,pswd:0,pshd:0,psrd:0,
  sgc:1,sgs:1,by:1,th:1,shp:1,note:'',
  /* v106.8 «چاپ روی کاغذ آماده» (صاحب اپ: «قسمت‌هایی که چاپ بشود یا نشود را با تیک درست کنم؛ کاغذ را رنگی آماده می‌کنم و بعد پرینت روی آن می‌گیرم»):
     ۱ = چاپ شود، ۰ = چاپ نشود. بخش خاموش جایش را نگه می‌دارد (فقط دیده نمی‌شود) تا عددها روی همان جای کاغذ آماده بنشینند. برای همه فاکتورها یکی است */
  oxfr:1,oxbg:1,oxln:1,oxob:1,oxlg:1,oxtt:1,oxlb:1,oxch:1,oxal:1,oxft:1};
/* بخش‌های «چاپ روی کاغذ آماده» به ترتیب تنظیمات: [کلید، عنوان، توضیح] */
const INVOX=[['oxfr','قاب دور برگه','نوار طلایی و خط‌های دور کاغذ'],['oxbg','رنگ زمینه کاغذ و نوارها','کرم کاغذ، نوار سر ستون‌ها، ردیف جمع و مانده نهایی'],
  ['oxln','خطوط سند (داخل جدول‌ها)','خط ستون‌ها و ردیف‌ها، خط طلایی زیر سر ستون، قاب ردیف جمع'],['oxob','خطوط بیرون (کادر جدول‌ها و سربرگ)','کادر دور جدول کالاها و حساب مشتری، خط‌های نوار مشتری، خط زیر شماره و تاریخ، خط امضا'],['oxlg','لوگو',''],['oxtt','عنوان «فاکتور فروش/خرید»',''],
  ['oxlb','برچسب‌ها','«شماره»، «تاریخ»، «مشتری»، «مظنه روز»، شماره برگه'],['oxch','عنوان ستون‌ها و گروه‌ها','«شرح»، «وزن»، «مبلغ»، «فروش به مشتری»، «حساب مشتری»…'],
  ['oxal','نام سطرهای جمع و حساب','«جمع فروش»، «مانده قبلی»، «این فاکتور»، «مانده نهایی حساب»'],['oxft','پانویس و جای امضا','امضاها، «با سپاس…»، مشخصات فروشگاه، راهنما']];
/* CSS پنهان کردن: visibility/color/border شفاف، بدون عوض شدن اندازه‌ها */
function invOxCSS(S){const T='color:transparent!important',B='border-color:transparent!important;box-shadow:none!important;outline:0!important',G='background:transparent!important;background-image:none!important',V='visibility:hidden!important',R=[];
  if(!S.oxfr)R.push(`.f1,.f2,.f3{${B};${G}}`);
  if(!S.oxbg)R.push(`.sht,.pg,.f1,.f2,.f3,.hd,.cu,.zn,.tb,.acw,.ac,.ft,.wds,.lgd{${G}}.r td,.r,.a td,.a{${G}}`);
  /* v106.9: «خطوط سند» و «خطوط بیرون» دو تیک جدا (صاحب اپ: «خطوط سند باشد ولی خطوط بیرون نباشد یا برعکس») */
  if(!S.oxln)R.push(`.r,.r td,.fl,.a,.a td,.r.sm,.r.sm td{${B}}`);
  if(!S.oxob)R.push(`.hd,.cu,.mr,.zn,.tb,.acw,.ac,.wds,.lgd,.ft,.sg0,.sg,.mid{${B}}`);
  if(!S.oxlg)R.push(`.lg{${V}}`);
  if(!S.oxtt)R.push(`.ttl{${V}}`);
  if(!S.oxlb)R.push(`.mr small,.cu small,.pgn,.mr i.tm{${V}}`);
  if(!S.oxch)R.push(`.r.h td,.r.h td *,.r.cp td,.r.cp td *,.a.ah td,.a.ah td *{${T}}.r.cp svg,.a.ah svg{${V}}`);
  if(!S.oxal)R.push(`.a .al,.a .al *,.r.sm .nm,.r.sm .nm *{${T}}.a .al svg{${V}}`);
  if(!S.oxft)R.push(`.ft,.lgd{${V}}`);
  return R.join('')}
/* پیش‌فرض ویژه هر قالب: آبشده اجرت و مالیات ندارد و آزمایشگاه و انگش ستون جدا می‌گیرد */
const INVT={ab:{clab:'a',cang:'a',caj:'n',ctx:'n'}};
// v137.5 خواسته صاحب اپ، نگهداری انتخاب قیمت ترازویی و ۷۵۰ در تنظیمات تعویض.
const INVE={pulRate:['a','y','n'],swapRate:['buy','scale','750','off'],buyAy:['coins','diff','off'],rowWeight:['a','y','n'],rowFinal:['a','y','n'],rowRaw:['a','y','n'],paper:['a5','b14','a4','a42'],bg:['c','w'],ink:['c','m'],frame:['g','l','n'],lp:['c','r','n'],aj:['p','o','t','b'],pp:['p','o','t','b'],rt:['m','g'],cap:['a','y','n'],fill:['b','l','r'],ag:['y','a','n'],ax:['a','n'],wr:['w','c'],rowWords:['c','w']},INVN={rh:[4.6,9],fs:[-1,2],pska:[85,115],psxa:[-25,25],psya:[-25,25],pski:[85,115],psxi:[-25,25],psyi:[-25,25],pskw:[85,115],psxw:[-25,25],psyw:[-25,25],pswa:[-12,12],psha:[-12,12],pswi:[-12,12],pshi:[-12,12],psww:[-12,12],pshw:[-12,12],psra:[-3,3],psri:[-3,3],psrw:[-3,3],pskd:[85,115],psxd:[-25,25],psyd:[-25,25],pswd:[-12,12],pshd:[-12,12],psrd:[-3,3]};
const INVCOL=[['w','وزن / تعداد'],['ay','عیار'],['w7','وزن ۷۵۰'],['lab','آزمایشگاه'],['ang','انگ'],['rt','نرخ'],['gv','مبلغ طلا'],['aj','اجرت'],['pp','سود درصدی'],['ppT','سود تومانی'],['qlRate','فی تمام‌شده هر گرم'],['tx','مالیات']];
const WDTX='جهت پیگیری واریزی‌های انجام‌شده و دریافت رسید';
function invClean(o){const r={};for(const k in INVD){const d=INVD[k],v=o?o[k]:undefined;
    if(k==='buyPricing')r[k]=cleanBuyPricing(v);
    else if(INVE[k]||/^c(w|ay|w7|lab|ang|rt|gv|aj|pp|ppT|tx)$/.test(k))r[k]=(INVE[k]||['a','y','n']).includes(v)?v:d;
    else if(INVN[k]){const n=+v;r[k]=isFinite(n)&&v!==''&&v!=null?Math.min(INVN[k][1],Math.max(INVN[k][0],k==='fs'?Math.round(n):Math.round(n*10)/10)):d}
    else if(typeof d==='string')r[k]=typeof v==='string'?clean(v).slice(0,k==='ttl'?28:k==='wdh'?40:k==='wdx'||k==='pickMsg'?90:170):d;
    else r[k]=v==null?d:(v?1:0)}
  return r}
/* v92.2 (خواسته صاحب اپ: «سایز فاکتورهای فروش و خرید و باقی فرق می‌کند، باید یک اندازه باشد»): ظاهر برگه برای همه قالب‌ها یکی است.
   فقط این‌ها مال خود هر قالب می‌ماند (INVOWN): متن عنوان، یادداشت، ستون‌ها و شکل اجرت/سود/نرخ. بقیه (کاغذ، قاب، سربرگ، ارتفاع ردیف، اندازه نوشته، مانده حساب، پانویس)
   یک دسته مشترک است: cfg.inv.all. داده قدیمی (بدون all): مقدار قالب «فروش طلا» و بعد بقیه قالب‌ها مشترک حساب می‌شود. */
const invOwn=k=>k==='pulRate'||k==='ttl'||k==='note'||k==='aj'||k==='pp'||k==='rt'||/^c(w|ay|w7|lab|ang|rt|gv|aj|pp|ppT|tx)$/.test(k);
function invShOf(inv){inv=inv||{};const o={};if(inv.all){for(const k in inv.all)if(k in INVD&&!invOwn(k))o[k]=inv.all[k];return o}
  for(const p of ['rcp','buy','ab','sale']){const c=inv[p]||{};for(const k in c)if(k in INVD&&!invOwn(k))o[k]=c[k]}return o}
// علامت اثر مالی از دید مطلاست. فقط نام طرف حساب برای نمایش تغییر می‌کند.
const invRowWord=(v,mode)=>mode==='w'?ourLab(v):v<0?'بدهکار':v>0?'بستانکار':'تسویه';
function docRowSide(v){
  const inv=cfgRec()?.inv,S=inv?.all||invShOf(inv);
  return (S.rowSide??INVD.rowSide)?invRowWord(v,S.rowWords??INVD.rowWords):''
}
function invCfg(k){const inv=(cfgRec()||{}).inv||{},c=inv[k]||{},own={};for(const q in c)if(invOwn(q))own[q]=c[q];return invClean({...INVD,...(INVT[k]||{}),...own,...(own.cpp==='n'&&own.cppT==null?{cppT:'n'}:{}),...invShOf(inv)})}
/* قالب سند: فروش دارد → اگر همه کالاهای فروخته‌شده آبشده‌اند «آبشده» وگرنه «فروش طلا»؛ فقط خرید → «خرید» (خرید فقط آبشده هم «آبشده»)؛ بدون کالا → «رسید» */
/* v107.6: جمع تخفیف یک سند (ردیف «تخفیف» در دریافت، تخفیف قدیمی off و t.disc) — برای سود واقعی در فاکتور و گزارش‌ها */
function docDisc(t){let d=+t.disc||0;(t.pays||[]).forEach(p=>{const a=+p.amount||0;if(a>0&&pyIsDiscount(p))d+=a});return d}
// v135.6 خواسته صاحب اپ، پیش‌نمایش با تیک‌های فعلی و سند با همان تیک‌ها پس از ذخیره
function buyRowPrefs(x,S=invCfg(x.cat==='آبشده'?'ab':'buy')){
  const on=(v,auto)=>v==='a'?auto:v==='y';
  return {
    entry:!!S.rowCost750,
    weight:on(S.rowWeight,S.cw7==='y'||S.cw7==='a'&&(+x.ay||750)!==750),
    final:on(S.rowFinal,!!S.buyRate&&buyPriceRule(S,buyPriceKey(x)).view!=='off'),
    raw:on(S.rowRaw,S.crt!=='n')
  }
}
// v138.7 خواسته صاحب اپ، عنوان خودکار و قالب چاپ از همان تشخیص نوع سند استفاده کنند.
function invSpecial(t){
  const its=t.items||[];
  const XK=(t.xr||[]).filter(x=>!(x.pv&&x.cat==='مانده قبلی')),xAb=x=>x.a==='gold'&&x.cat==='آبشده',xQl=x=>x.pul&&x.cat==='قلک',xPu=x=>x.pul&&x.cat!=='قلک',
    othG=its.some(i=>!i.ab)||XK.some(x=>(x.t==='sell'||x.t==='buy')&&!xAb(x)&&!x.pul),anyAb=its.some(i=>i.ab)||XK.some(xAb),anyPu=XK.some(xPu),anyQl=XK.some(xQl),
    TK=othG?'':anyAb?'آبشده':anyPu&&!anyQl?'پولی':anyQl&&!anyPu?'قلک':anyPu?'پولی':'';
  return TK
}
function invProf(t){
  const special=invSpecial(t);
  if(special==='آبشده')return 'ab';
  if(special==='پولی')return 'pul';
  const its=t.items||[],X=(t.xr||[]).filter(x=>!(x.pv&&x.cat==='مانده قبلی')&&(x.t==='sell'||x.t==='buy')),S=X.filter(x=>x.t==='sell'),B=X.filter(x=>x.t==='buy'),abx=x=>x.a==='gold'&&x.cat==='آبشده';
  if(its.length||S.length)return its.every(i=>i.ab)&&S.every(abx)?'ab':'sale';if(B.length)return B.every(abx)?'ab':'buy';return 'rcp'}
/* همه میلی‌مترها و اندازه قلم‌ها (pt) در k ضرب می‌شوند: فقط داخل <style>، صفت style و اندازه SVGها — نه در نوشته‌ها */
function invScale(h,k){const f=s=>s.replace(/(\d*\.?\d+)(mm|pt)\b/g,(m,n,u)=>(+(n*k).toFixed(3))+u);
  return h.replace(/<style>[\s\S]*?<\/style>/g,f).replace(/ style="[^"]*"/g,f).replace(/ (width|height)="[\d.]+mm"/g,f)}
/* سند نمونه برای پیش‌نمایش صفحه تنظیمات (ذخیره نمی‌شود): با همان ماشین‌حساب‌های خود سند ساخته می‌شود تا عددها واقعی باشند */
// v138.7 خواسته صاحب اپ، هر دو جهت پولی با محاسبهٔ خود سند پیش‌نمایش شوند.
function invSample(pf,showQlk=false,pulBuy=false){const M=1e6,rate=10400000,now=new Date(),old=new Date(now-864e5),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),B='بانک ملت';
  const it=o=>{const c2=itCalc(o,rate,true),J=ajPT(o);return{...o,ajP:J.P,ajT:J.T,gold:c2.gold,ajv:c2.aj,prv:c2.pr,taxv:c2.tax,tot:c2.tot}},xr=o=>{const C=xrCalc(o,rate);return{pul:false,...o,pg:C.pg,n:C.n,q750:o.a==='gold'?C.q:undefined,amount:C.amount,e:C.e,q0:C.q0,ajg:C.ajg,prg:C.prg}};
  const D={sale:{items:[it({k:'انگشتر',w:5.23,ay:750,ajP:12,ajT:0,pp:7}),it({k:'دستبند',w:12.4,ay:750,ajP:0,ajT:3500000,pp:0,ppT:1000000,n:'نگین‌دار'})],xr:[xr({t:'buy',a:'gold',w:'8.35',ay:735,cat:'متفرقه'})],pays:[{m:'pos',amount:150*M,bk:1,cuName:B},{m:'cash',amount:20*M}],p:[-20*M,12.35]},
    ab:{items:[it({k:'آبشده',w:120.5,ay:750,ab:1,pp:0.5,ajP:0,ajT:0,lab:'ری‌گولد',ang:'778899'}),it({k:'آبشده',w:48.375,ay:750,ab:1,pp:0.5,ajP:0,ajT:0,lab:'رضوی',ang:'4521'})],xr:[],pays:[{m:'hav',amount:1500*M,bk:1,cuName:B,tn:'140511200998877'}],p:[-120*M,0]},
    pul:pf==='pul'&&{items:[],xr:[xr({t:pulBuy?'buy':'sell',a:'gold',cat:'',pul:true,w:30,ay:750,pp:0.5})],pays:[],p:[0,0]},
    buy:{items:[],xr:[xr({t:'buy',a:'gold',w:'18.6',ay:735,cat:'متفرقه'}),xr({t:'buy',a:'gold',w:'6.2',ay:705,cat:'متفرقه'})],pays:[{m:'cash',amount:-150*M},{m:'hav',amount:-60*M,bk:1,cuName:B,tn:'88123456'}],p:[0,0]},
    rcp:{items:[],xr:[xr({t:'in',a:'gold',w:'3.2',ay:705,cat:'آبشده'})],pays:[{m:'hav',amount:60*M,bk:1,cuName:B,tn:'88123456'},{m:'cash',amount:15*M}],p:[-200*M,4.5]}}[pf]||{items:[],xr:[],pays:[],p:[0,0]};
  /* v128.8 خواسته صاحب اپ: نمونه قلک فقط در پیش‌نمایش تنظیمات فروش */ if(showQlk===true&&pf==='sale')D.xr.push(xr({a:'gold',t:'sell',cat:'قلک',pul:true,ay:750,w:2,pp:0.5}));
  const total=D.items.reduce((s,i)=>s+i.tot,0)+D.xr.reduce((s,x)=>s+(x.t==='sell'?x.amount:x.t==='buy'?-x.amount:0),0),ge=Math.round(D.xr.reduce((s,x)=>s+(x.a==='gold'?+x.e||0:0),0)*1000)/1000;
  const t={id:'smp',type:'inv',no:1001,date:iso(now),rate,mz:Math.round(rate*MZK),items:D.items,xr:D.xr,pays:D.pays,tax:true,disc:0,total,at:now.toISOString(),by:typeof who==='function'?who():''};if(ge)t.ge=ge;
  return{c:{id:'smpc',name:'مشتری نمونه',phone:'09120000000',cno:125,nid:'0012345678',txs:[{id:'smp0',type:'xf',r:D.p[0],g:D.p[1],date:iso(old),at:old.toISOString()},t]},t}}

/* v99.2 حساب «تنظیم جای چاپ» از روی چهار حاشیه اندازه‌گرفته‌شده (فاصله خط بیرونی قاب تا لبه کاغذ، میلی‌متر) روی برگه‌ای که با تنظیم فعلی همان راه چاپ (pl) چاپ شده.
   چاپگر: X = ox + sx·x (x = جای روی صفحه). از حاشیه‌ها sx, sy, ox, oy درمی‌آید؛ بعد بزرگ‌ترین قابی که هم وسط کاغذ باشد و هم از جایی که چاپگر می‌تواند چاپ کند بیرون نزند.
   خروجی: {psk,psx,psy,mx,my,sc} (mx/my = حاشیه دو طرف و بالا/پایین بعد از تنظیم، sc = درصدی که چاپگر کوچک می‌کند) یا {err} */
function invCalFit(S,M,pl){pl=pl||'a';const A4=S.paper==='a4',PW=A4?297:210,PH=S.paper==='a5'?148:S.paper==='b14'?140:A4?210:297,ins=5*(A4?297/210:1),ew=(+S['psw'+pl]||0)/100,eh=(+S['psh'+pl]||0)/100,k0=(+S['psk'+pl]||100)/100,kx0=k0+ew,ky0=k0+eh,dx0=+S['psx'+pl]||0,dy0=+S['psy'+pl]||0;
  const T=+M.t,B=+M.b,R=+M.r,L=+M.l;if(![T,B,R,L].every(v=>isFinite(v)&&v>=0&&v<=70))return {err:'هر چهار حاشیه را به میلی‌متر بنویسید'};
  const xl=PW/2-(PW/2-ins)*kx0+dx0,xr=PW/2+(PW/2-ins)*kx0+dx0,yt=PH/2-(PH/2-ins)*ky0+dy0,yb=PH/2+(PH/2-ins)*ky0+dy0,sx=(PW-L-R)/(xr-xl),sy=(PH-T-B)/(yb-yt);
  if(!(sx>.7&&sx<1.2&&sy>.7&&sy<1.2))return {err:'این اندازه‌ها با اندازه کاغذ انتخاب‌شده نمی‌خواند؛ کاغذ و عددها را دوباره ببینید'};
  const ox=L-sx*xl,oy=T-sy*yt,e=.8,FL=ins,/* کمتر از حاشیه خود طرح (۵ میلی‌متر) نمی‌شود: چاپگر بی‌نقص = بدون تغییر */ax=Math.max(ox+sx*e,PW-(ox+sx*(PW-e)),FL),ay=Math.max(oy+sy*e,PH-(oy+sy*(PH-e)),FL);
  /* v99.4: کشیدگی عرض/ارتفاعی که کاربر گذاشته می‌ماند؛ اندازه مشترک تا جایی بالا می‌رود که هر دو جهت جا شود */
  const k=Math.min(1.15,Math.max(.85,Math.min((PW-2*ax)/sx/(PW-2*ins)-ew,(PH-2*ay)/sy/(PH-2*ins)-eh))),cl=(v,m)=>Math.max(-m,Math.min(m,v)),r1=v=>Math.round(v*10)/10;
  return {psk:r1(k*100),psx:r1(cl((PW/2-ox)/sx-PW/2,25)),psy:r1(cl((PH/2-oy)/sy-PH/2,25)),mx:r1((PW-(PW-2*ins)*(k+ew)*sx)/2),my:r1((PH-(PH-2*ins)*(k+eh)*sy)/2),sc:Math.round((sx+sy)/2*100)}}
/* v99.8 ردیف‌های برگه فاکتور (div.r / div.a که فقط span دارند) → جدول واقعی؛ ویژگی‌ها (class, style) روی table/td می‌مانند */
function invTbl(h){if(typeof DOMParser==='undefined')return h;const D=new DOMParser().parseFromString('<!doctype html><html><body><div id="ivtb">'+h+'</div></body></html>','text/html'),R=D.getElementById('ivtb');
  R.querySelectorAll('div.r,div.a').forEach(d=>{const ch=[...d.children];if(ch.some(c=>c.tagName!=='SPAN'))return;const t=D.createElement('table'),tb=D.createElement('tbody'),tr=D.createElement('tr');for(const at of d.attributes)t.setAttribute(at.name,at.value);
    ch.forEach(sp=>{const td=D.createElement('td');for(const at of sp.attributes)td.setAttribute(at.name,at.value);while(sp.firstChild)td.appendChild(sp.firstChild);tr.appendChild(td)});
    if(!ch.length){const td=D.createElement('td');td.className='k';tr.appendChild(td)}tb.appendChild(tr);t.appendChild(tb);d.replaceWith(t)});
  return R.innerHTML}
/* v99.5 سبکی که هنگام چاپ مستقیم یک برگه آماده (section.sht) به آن اضافه می‌شود: جای چاپ همان دستگاه (prCal) و برای اندروید
   صفحه ۲۱۰×۱۴۷ (مثل pdfPrintAnd) تا سیستم چاپ خودش برگه را وسط کاغذ بنشاند. html = خود برگه؛ '' یعنی چیزی اضافه نمی‌شود */
function prShtCSS(html,pl){const Q=pageSpec(html),C=prCal(Q.mmW,Q.mmH,pl),PB=pl==='a'&&!Q.a4&&Q.land&&Math.abs(Q.mmW-210)<1&&Q.mmH>=120&&Q.mmH<=148.5?147:0;if(!C&&!PB)return '';
  const kx=C?C.kx:1,ky=C?C.ky:1,dy=(C?C.y:0)+(PB?(PB-Q.mmH)/2:0),n2=v=>(+v).toFixed(2),rt=C&&C.r?` rotate(${C.r}deg)`:'';
  return `<style>${PB?`/*@page{size:A5 landscape}*/@page{size:${Q.mmW}mm ${PB}mm;margin:0}.sht{height:${PB}mm!important}`:''}.sht>.pg{transform:translate(${n2(C?C.x:0)}mm,${n2(dy)}mm) scale(${kx},${ky})${rt};transform-origin:50% 50%}</style>`}
/* v99.3 این دستگاه از کدام راه چاپ می‌گیرد */
/* v100.2: اپ اندروید با چاپگر مستقیم (prnDirect) = راه «d» */
const prPlat=()=>window.AndroidBridge?(prnDirect()?'d':'a'):isIOS()?'i':'w';
/* v99.3 تنظیم جای چاپ برای صفحه‌ای به اندازه mmW×mmH با راه چاپ pl: فقط وقتی صفحه همان کاغذ فاکتور است (همان کاغذ = همان حاشیه چاپگر) → {kx,ky,x,y} یا null (v99.4: عرض و ارتفاع جدا).
   جای اعمال: اپ اندروید روی عکس صفحه‌ها هنگام چاپ (pdfPrintAnd)، کامپیوتر هنگام چاپ (printReport)، آیفون در خود فایل PDF (pdfMake؛ آنجا چاپ از همان فایل است). */
/* v99.9 (عکس پیش‌نمایش چاپ اندروید صاحب اپ: قاب از سمت چپ بیرون صفحه رفته و بریده شده بود): جابه‌جایی و اندازه طوری محدود می‌شود که
   قاب برگه همیشه دست‌کم PRM میلی‌متر داخل صفحه چاپ بماند (چرخش هم حساب می‌شود). cl = عددها محدود شدند */
const PRM=1;
function prCalS(S,mmW,mmH,pl){if(!S||S.paper==='a42')return null;const A4=S.paper==='a4',PW=A4?297:210,PH=S.paper==='a5'?148:S.paper==='b14'?140:210;
  if(Math.abs(mmW-PW)>1||Math.abs(mmH-PH)>1)return null;const ins=5*(A4?297/210:1),PG=pl==='a'&&!A4&&PH<=148.5?147:PH,k=(+S['psk'+pl]||100)/100,r=+S['psr'+pl]||0,sn=Math.abs(Math.sin(r*Math.PI/180));
  const kM=(D,P)=>(P-2*PRM)/(D-2*ins),kx0=Math.max(.8,Math.min(1.25,k+(+S['psw'+pl]||0)/100)),ky0=Math.max(.8,Math.min(1.25,k+(+S['psh'+pl]||0)/100)),kx=Math.min(kx0,kM(PW,PW)),ky=Math.min(ky0,kM(PH,PG));
  const bx=Math.max(0,PW/2-(PW/2-ins)*kx-sn*PH/2*ky-PRM),by=Math.max(0,PG/2-(PH/2-ins)*ky-sn*PW/2*kx-PRM),x0=+S['psx'+pl]||0,y0=+S['psy'+pl]||0,x=Math.max(-bx,Math.min(bx,x0)),y=Math.max(-by,Math.min(by,y0));
  const cl=kx!==kx0||ky!==ky0||Math.abs(x-x0)>.05||Math.abs(y-y0)>.05;return kx!==1||ky!==1||x||y||r?{kx,ky,x,y,r,cl,bx:Math.round(bx*10)/10,by:Math.round(by*10)/10}:null}
/* v100.1 (صاحب اپ: «هر چه ادیت می‌کنم در اندروید نمی‌شود؛ یک قسمت در خود برنامه که از همان‌جا درست کنم و از همان‌جا چاپ بگیرم»):
   تنظیمی که از صفحهٔ چاپ (pvAdj، 15zz-xprint) گذاشته می‌شود اول روی خود همین گوشی می‌ماند (LS m_prcal: {pl:{v:[psk,psw,psh,psx,psy,psr],b}})،
   این پیش‌نمایش موقت فقط برای کاربر مجاز به تنظیم چاپ فعال است. b = عددهای مشترک همان راه در لحظهٔ ذخیره؛
   اگر بعداً تنظیم مشترک (صفحهٔ تنظیمات فاکتور، هر دستگاهی) عوض شود، همان تازه‌تر است و تنظیم این گوشی کنار می‌رود. */
const PRK=['psk','psw','psh','psx','psy','psr'],prK0=k=>k==='psk'?100:0;
function prLoc(){try{const o=JSON.parse(LS.getItem('m_prcal')||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function prLocSet(o){if(!can('inv'))return;try{if(Object.keys(o).length)LS.setItem('m_prcal',JSON.stringify(o));else LS.removeItem('m_prcal')}catch(e){}}
const prShV=(S,pl)=>PRK.map(k=>{const v=+S[k+pl];return isFinite(v)&&S[k+pl]!=null?v:prK0(k)}).join(',');
function prEff(S,pl){if(!can('inv'))return S;const L=prLoc()[pl];if(!S||!L||!Array.isArray(L.v)||L.b!==prShV(S,pl))return S;const o={...S};PRK.forEach((k,i)=>{const v=+L.v[i];o[k+pl]=isFinite(v)?v:prK0(k)});return o}
function prCal(mmW,mmH,pl){let S;try{S=invCfg('sale')}catch(e){return null}pl=pl||prPlat();return prCalS(prEff(S,pl),mmW,mmH,pl)}
// v137.4 خواسته صاحب اپ، فی تعویض طلای وزنی فقط برای نمایش در فاکتور و بدون تغییر مبلغ و ماندهٔ سند.
const invSwapGold=x=>x.t==='buy'&&dkOfX(x)==='swap'&&x.a==='gold'&&!x.pv&&!x.ga&&!x.pul;
function invSwapPrice(x,S){
  if(!invSwapGold(x)||S.swapRate==='off')return null;
  if(S.swapRate!=='750'&&S.swapRate!=='scale'){
    const p=S.buyRate&&buyUnitPrice(x,x,S);return p&&p.view!=='off'?p:null
  }
  // v137.5 خواسته صاحب اپ، مبلغ واقعی ردیف تقسیم بر وزن ترازو یا معادل ۷۵۰ همان ردیف.
  const w=+(x.n??x.w),sum=+x.amount,converted=S.swapRate==='750';
  if(x.sh===1||!(w>0&&sum>0)||!Number.isFinite(w)||!Number.isFinite(sum))return null;
  if(converted&&!ayValid(+x.ay))return null;
  const basis=converted?+(x.q750??costWeight750(w,x.ay)):w;
  if(!(basis>0&&Number.isFinite(basis)))return null;
  return {mode:S.swapRate,view:'col',unit:converted?'گرم ۷۵۰':'گرم',basis,final:Math.round(sum/basis)}
}
// v140.4 خواسته صاحب اپ، خطاب کامل در فاکتور، حتی برای نام‌های بدون عنوان مثل مهلا.
// فقط برای چاپ، مستقل از عنوان‌گذاری فهرست‌ها و اطلاعات ذخیره‌شدهٔ حساب.
const invLadyNames=new Set('مهلا مهلیا مهگل مهشاد مهرسا مهرناز مهرانگیز مهربانو ماهک ماهناز ماهگل ماهرو مهراوه مهکامه آرزو الهه نیایش فاطیما مونا نیکا پریا روژین تارا سودابه آناهیتا آیلین آیسل آتوسا آناهید آرمیتا آرنیکا آلا آیناز آوینا آیلار ارغوان اسرا الینا ایلین الیسا الیکا اندیشه باران بهار بیتا پرنیا پرنیان پرند پانتهآ پانتئا پانیذ پانیز پونه پوپک پارمیس ترنم حدیث حنانه حنا حورا حوری دریا دلسا دیانا رعنا ریما روژینا زهراسادات سانیا سارینا ساینا ستایش سنا سوگند سحرناز سپیتا شادی شایسته شکیلا شاینا شهین شیوا صدف طناز عسل عارفه عذرا فاطی فاطمهزهرا فاطمهسادات فریال فرنوش فرنگیس فریماه کژال گلسا گلنار گیتی گوهر لیانا لیدا میترا مژده مرسده ملیسا مریمسادات نازلی نازگل نازنینزهرا نازنینفاطمه ندا نسیم نیکی نسترن نورا نیلا هدیه یاسنا یلدا یکتا'.split(' '));
const invGentNames=new Set('رجب رجبعلی رجبعلیخان رحمتعلی نعمتالله فرامرز افشین فرشاد فریدون جمشید بهمن پویان آرمان آرین آبتین آراد آریو آرسام اشکان احسان ادریس ارسلان ارشیا اسحاق اهورا ایرج ایلیا ایوب بهداد بهرام برهان بنیامین بهادر بهراد بهنود پیام پوریا پژمان پدرام پارسا پرهام حبیب حبیبالله حجت حیدر حنیف خلیل خسرو خشایار داریوش رادین روحالله رستم رادمان ساسان سبحان سروش سلمان سهراب سهند سیامک شاهرخ شاهین شروین شجاع شکیب طاهر عارف عمران فرزان فیروز فربد فرخ فرود فاضل کامبیز کیان کیارش کیانوش کاوه کسری کوروش مازیار مانی معین مهراد مهرشاد نریمان همایون یحیی یاسین'.split(' '));
function invCustomerName(c){
  const name=clean(cuName(c)),title=clean(c.title||'');
  if(!name||c.grp==='بانک'||c.sys)return [title,name].filter(Boolean).join(' ');
  const prefix=/^(?:(?:جناب[\s‌]+)?آقا[یيى]?|(?:سرکار[\s‌]+)?خانو?م)(?:[\s‌]+|$)/;
  if(title&&!prefix.test(title))return name===title||name.startsWith(title+' ')?name:title+' '+name;
  let plain=name,label=title,match;
  while((match=prefix.exec(plain))){
    if(!label)label=match[0];
    plain=plain.slice(match[0].length)
  }
  if(label)label=/خان/.test(label)?'سرکار خانم':'جناب آقای';
  else{
    // املای عربی، اعراب و نشانه‌های جهت نوشتار فقط برای تشخیص نام یکسان می‌شوند.
    const word=plain.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ۀة]/g,'ه')
      .replace(/[\u061c\u0640\u064b-\u065f\u0670\u200b\u200d-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim().split(/\s+/)[0];
    const lookup=k=>invLadyNames.has(k)?'سرکار خانم':invGentNames.has(k)?'جناب آقای':honor(k);
    const key=word.replace(/‌/g,'');
    label=lookup(key)||(word.includes('‌')?lookup(word.split('‌')[0]):'')
  }
  return [label,plain].filter(Boolean).join(' ')
}
function invDoc(c,t,o){o=o||{};const PF=o.prof||invProf(t),S=o.S?invClean({...INVD,...(INVT[PF]||{}),...o.S}):invCfg(PF);
  // v135.5 خواسته صاحب اپ، اندازهٔ کاغذ و شکل نرخ فقط از تنظیمات فاکتور می‌آیند، روی همهٔ دستگاه‌ها.
  const nl=v=>String(v).replace(/ · (طلبکاریم|بدهکاریم)$/,''),D=dates(t.date),its=t.items||[],xs=t.xr||[],pays=t.pays||[],hMz=+t.mz||(t.rate?Math.round(t.rate*MZK):0),mzOf2=x=>+x.mz||hMz;
  const P=cuBalBefore(c,t),d=txD(t),dX=d.x||{},KO=Object.keys(XA),ko=k=>{const i=KO.indexOf(k);return i<0?99:i};
  const keys=[...new Set([...Object.keys(P.X),...Object.keys(dX)])].filter(k=>Math.round(((P.X[k]||0)+(+dX[k]||0))*100)||+dX[k]||P.X[k]).sort((a,b)=>ko(a)-ko(b));
  const PG=pvGroups(pays,xs),g0=x=>x.a==='gold',
    /* v102.9 (خواسته صاحب اپ): مظنه‌ای که ردیف‌ها واقعاً با آن حساب شده‌اند؛ اگر همه ردیف‌های طلای قیمت‌دار یک مظنه داشته باشند (مثلاً مظنه دستی همان ردیف)
       همان روی فاکتور می‌آید و «هر گرم ۱۸» از همان ساخته می‌شود، نه مظنه روزِ سربرگ سند */
    eMzL=[...new Set([...its.map(it=>+it.mz||hMz),...xs.filter(x=>x.a==='gold'&&(x.t==='sell'||x.t==='buy')&&!x.pgM).map(mzOf2)].filter(Boolean))],
    // نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، در سربرگ فقط یک مظنه چاپ شود. برای چند نرخ از مظنهٔ خود سند استفاده کن.
    saleQuotes=its.length>0&&eMzL.length>0,
    eMz=eMzL.length===1?eMzL[0]:hMz||(saleQuotes?eMzL[0]:0),eOwn=eMz!==hMz,eG18=eOwn?Math.round(eMz/MZK):+t.rate||0,un=x=>g0(x)?'گرم':(XA[x.a]||{}).u||'';
  /* واژه‌های دو طرف حساب: از دید مطلا (طلبکاریم/بدهکاریم) یا از دید مشتری (بدهکار/بستانکار) */
  // v135.6 خواسته صاحب اپ، فی هر ردیف با تنظیمات همان کالا حتی در فاکتور ترکیبی
  const gramRates=xs.map(x=>xrGramRates(x,x,t.rate,S));
  const prices=xs.map((x,i)=>{
    // v137.4 خواسته صاحب اپ، ردیف تعویض حتی در فاکتور فروش ترکیبی از خرید و قلک جداست.
    if(invSwapGold(x))return invSwapPrice(x,S);
    const pool=x.cat==='قلک'&&x.pul;
    // v138.9 خواسته صاحب اپ، همان فی نهایی ردیف با مبلغ دستی یا سود، مستقل از نرخ خام و کلید قلک.
    if(PF==='pul'&&S.pulRate!=='a'&&x.pul&&!pool&&g0(x)&&!x.pv&&!x.ga&&(x.t==='sell'||x.t==='buy')){
      if(S.pulRate==='n')return null;
      const price=gramRates[i]||docGoldRate(x,x,t.rate);
      return price&&price.final>0&&Number.isFinite(price.final)?{...price,view:'col'}:null
    }
    if(pool?!S.qlRate:!S.buyRate)return null;
    const price=gramRates[i]||(!g0(x)&&!x.pul&&buyUnitPrice(x,x,S));
    return price&&price.view!=='off'?price:null
  });
  // v136.0 خواسته صاحب اپ، عنوان ثابت برای فی گرمی حتی در فاکتور ترکیبی.
  // واحد سکهٔ بانکی و ارز مستقل است تا فی یک عدد با فی هر گرم اشتباه نشود.
  const colPrices=prices.filter(p=>p&&p.view!=='note');
  const gramColumn=colPrices.some(p=>p.mode!=='unit');
  // v137.5 خواسته صاحب اپ، عنوان و واحد ستون فی گرم در هر دو مبنا یکسان بماند.
  const printPrice=(price,x)=>{
    if(!price||price.view==='note')return [''];
    const unit=price.mode==='unit'?price.unit:goodsTrade(x)&&S.buyGramUnit?'گرم':'';
    return [nm(price.final)+(unit?' <u class="priceUnit">'+esc(unit)+'</u>':'')]
  };

  const WR=S.wr==='c'?['تسویه','بدهکار','بستانکار']:['تسویه','طلبکاریم','بدهکاریم'],side=v=>!v?WR[0]:v<0?WR[1]:WR[2],cls=v=>v<0?'vd':v>0?'vc':'vz',nm=v=>'<bdi dir="ltr">'+fmt(Math.abs(Math.round(v)))+'</bdi>',sdH=v=>`<em class="sdw ${cls(v)}">${invRowWord(v,S.rowWords)}</em>`,amS=(r,a)=>S.rsd&&r&&r.sd&&!r.dl?a+sdH(r.sd):a,pctT=v=>toFa(String(Math.round(v*100)/100))+'٪',/* v117.9 (صاحب اپ: «سود بیشتر از ۷٪ همان ۷ نوشته شود؛ کمتر از ۷٪ سود واقعی») — سقف، نه گرد کردن: ۶٫۷۱ → ۶٫۷۱، ۷٫۰۱ و ۸ → ۷ */ppN=v=>{const r=Math.round((+v||0)*100)/100,cap=PROFIT_DEF();return S.ppi&&r>cap?cap:r},ppT=v=>toFa(String(ppN(v)))+'٪';
  /* رنگ‌ها: رنگی (کاغذ کرم یا سفید) یا سیاه‌وسفید برای چاپگر لیزری */
  /* v92.1 (صاحب اپ: «سیاه‌وسفید نمی‌خواهم؛ همان رنگ‌ها، فقط خط‌ها و نوشته‌ها پررنگ‌تر»): طلایی و رنگ‌های برگه می‌مانند ولی پرمایه‌تر؛ خط‌ها ضخیم‌تر (مو .۲۲، کادر .۳، طلایی .۳۵/.۶ میلی‌متر)،
     نوشته پایه نیمه‌ضخیم و برچسب‌ها و واحدها ضخیم. border-box است، پس ضخامت خط ارتفاع ردیف‌ها را عوض نمی‌کند */
  /* v92.0 (گزارش صاحب اپ: «چاپ گرفتم، بعضی جاها خیلی کم‌رنگ است»): نوشته‌های ریز و خط‌های نازک رنگ‌های میانی داشتند که چاپگر سیاه‌وسفید آن‌ها را نقطه‌نقطه و کم‌رنگ می‌زند —
     همه پررنگ‌تر شدند (برچسب‌ها، واحدها، توضیح‌ها، خط‌های جدول)؛ حالت سیاه‌وسفید تقریباً مشکی کامل است */
  const C=S.ink==='m'?{pa:'#fff',ink:'#000',ln:'#000',gd:'#222',gl:'#111',mu:'#2b2b2b',hr:'#4a4a4a',h2:'#333',ti:'#ececec',ts:'#d6d6d6',rd:'#000',bl:'#000',gn:'#000',t2:'#111'}:{pa:S.bg==='w'?'#fff':'#fbf7ee',ink:'#14110d',ln:'#221d17',gd:'#b27c0e',gl:'#5a3f08',mu:'#3f372e',hr:'#7d6232',h2:'#4a4136',ti:'#f1e6c9',ts:'#e6cf96',rd:'#8f1127',bl:'#17378a',gn:'#12603f',t2:'#2a2520'};
  /* ---- ردیف‌ها در گروه‌ها: s فروش (کالا و فروش طلا/سکه) · b خرید از مشتری · i دریافت از مشتری (پول، تخفیف، طلا/سکه‌ای که بی‌قیمت گرفته‌ایم) ·
     o پرداخت به مشتری · p مانده قبلی که در همین سند ثبت شده · z هر چیز دیگری که مانده تومانی را جابه‌جا کرده (تبدیل قدیمی مانده به طلا).
     هر ردیف: n نام · e جزئیات کنار نام · c خانه‌های ستون‌ها ([خط اول، خط دوم]) · rv نرخ (برای ستون خودکار «نرخ») · av مبلغ تومانی (جمع گروه) ·
     ردیف بی‌قیمت طلا/سکه به‌جای مبلغ می‌گوید در کدام حساب نشسته است ---- */
  /* v92.2 (صاحب اپ: «فاکتور خیلی قاطی‌پاتی است؛ وزن ۷۵۰ را در پرداخت نزده»): طلا و سکه‌ای که بی‌قیمت تحویل داده یا گرفته‌ایم گروه خودشان را دارند
     (u تحویل به مشتری · v دریافت از مشتری) و از دریافت/پرداخت «وجه» جدا هستند؛ ستون آخر هر ردیف طلا همان وزن ۷۵۰ی است که به حساب طلا می‌نشیند */
  const GR={s:[],b:[],u:[],v:[],w:[],i:[],o:[],p:[],z:[]},XP=[],PHL=[],FST={},r3=v=>Math.round(v*1000)/1000;if((t.items||[]).length)FST.s=-1;
  /* v127.5 خواسته صاحب اپ: فی آبشده بر مبنای همان وزن ۷۵۰ چاپی، بدون تغییر سند */ const abUnit=(ab,amount,w7,base)=>ab&&w7>0&&+amount>0?Math.round(amount/w7):base;
  /* v127.6 خواسته صاحب اپ: درصد و تومان مستقل، بدون تبدیل یا سقف نمایشی */ const entered=(pct,cash,fallback)=>{
    const parts=[];
    if(+pct)parts.push(toFa(String(+pct))+'٪');
    if(+cash)parts.push(fmt(Math.round(+cash))+' تومان');
    if(!parts.length&&+fallback)parts.push(fmt(fallback)+' تومان');
    return parts.length?parts:[''];
  };
  its.forEach(it=>{const J=ajPT(it),ay=+it.ay||750,mz=mzOf2(it),/* v125.2 (صاحب اپ: «۲۶,۰۴۰ زدم با ۱٪، این‌جا چیز دیگری زده»): «فی هر گرم» = قیمت هر گرم ۱۸ که در سند زده شد (همان ستون «وزن ۷۵۰» × فی = مبلغ)، نه قیمت هر گرمِ همان عیار */pg0=Math.round(mz/MZK),ajE=[J.P?toFa(String(J.P))+'٪':'',J.T?fmt(J.T):''].filter(Boolean).join(' + '),w7=r3((+it.w||0)*ay/750),pg=abUnit(it.ab,it.tot,w7,pg0);
    GR.s.push({quote:mz,raw18:pg0,wv:+it.w||0,w7v:w7,prv:+it.prv||0,pb:(+it.gold||0)+(+it.ajv||0),desc:!!dsOf(it),n:esc(it.k+dsP(it)),e:[+it.cnt?qFmt(it.cnt)+' عدد':'',it.sh===1?'شرطی':'',amnOn(it)?'امانت نزد مغازه':''],contact:it.ab&&invLabContact(it).assayContact?.phone,lab:it.lab?esc(it.lab):'',ang:it.ang?esc(toFa(it.ang)):'',w7d:Math.abs(w7-(+it.w||0))>.0005,rv:S.rt==='g'?pg:mz,sd:-1,am:nm(it.tot),av:+it.tot||0,
      c:{w:[wFmt(it.w)+' <u>گرم</u>'],ay:[toFa(ay)],w7:[wFmt(w7)],rt:[fmt(S.rt==='g'?pg:mz)],gv:[+it.gold?fmt(it.gold):''],
        /* v91.5 (خواسته صاحب اپ): «فقط درصد» — اگر اجرت/سود تومانی وارد شده، درصدش از روی مبلغ طلا حساب می‌شود */
        aj:S.aj==='p'?entered(J.P,J.T,it.ajv):!ajE&&!+it.ajv?['']:S.aj==='o'?[+it.gold&&+it.ajv?pctT(it.ajv/it.gold*100):ajE]:S.aj==='t'?[+it.ajv?fmt(it.ajv):'']:S.aj==='b'&&J.P&&+it.ajv?[ajE,fmt(it.ajv)]:[ajE],
        /* v127.7 خواسته صاحب اپ: فقط دو ورودی مستقل سند، بدون تبدیل سود محاسبه‌شده */ pp:[+it.pp?toFa(String(+it.pp))+'٪':''],ppT:[+it.ppT?fmt(Math.round(+it.ppT)):''],tx:[+it.taxv?fmt(it.taxv):'']}});
    /* v113.4 (صاحب اپ: «در فاکتور فروش هم عکس کالا وارد شود»): عکس کالاهای فروخته‌شده هم در نوار عکس‌ها */
    if(S.bph)xrPh(it).forEach(k=>{const im=INVIMG.get(k);if(im)PHL.push({im,f:'s',n:esc(it.k+dsP(it)),w:wFmt(it.w)+' گرم'})})});
  xs.forEach((x,xi)=>{const g=g0(x),m=x.t==='sell'||x.t==='buy',u=un(x),q=g?(x.n!=null?x.n:x.w):(x.n!=null?x.n:x.q),ay=+x.ay||750,bm=x.t==='buy'&&!x.pul&&x.cat!=='آبشده',rvM=g&&m?(bm?Math.round(mzOf2(x)*ay/750):mzOf2(x)):m&&x.pg?+x.pg:0,baseRate=m&&x.pg?+x.pg:0,pv=PG.sx.has(xi),sd=x.t==='out'?-1:1;
    // v136.0 خواسته صاحب اپ، عیار خرید از خود ردیف خوانده می‌شود. برای سکهٔ بدون عیار یا آبشدهٔ شرطی عیار حدس نزن.
    const buy=x.t==='buy'&&goodsTrade(x),coin=g?goldCoinRow(x):XA[x.a]?.k==='c';
    const recorded=+(x.coinAy??x.ay);
    const assay=buy&&!g&&coin&&!ayValid(recorded)?buyPriceRule(S,buyPriceKey(x)).assay:recorded;
    const inName=buy&&(g||coin)&&x.sh!==1&&ayValid(assay)&&S.buyAy!=='off'&&
      (S.cay!=='y'||!g)&&(assay!==750||coin&&S.buyAy==='coins');
    const ayNote=inName?' · عیار '+toFa(assay):'';
    const coinWeight=buy&&!g&&coin&&tradeWeight(x.coinW)?wFmt(x.coinW)+' گرم':'';

    /* ردیفی که به حساب طلا/سکه می‌نشیند (دریافت/تحویل بی‌قیمت یا «پولی»): کنار نامش گفته می‌شود؛ طلای غیر ۷۵۰ با معادل ۷۵۰ که همان عددِ جدول «حساب مشتری» است */
    const acc='در حساب '+(g?'طلا':(XA[x.a]||{}).k==='c'?'سکه':esc((XA[x.a]||{s:x.a}).s)),wA=g?(x.q750!=null?+x.q750:r3((+q||0)*ay/750)):0,aj=g&&!m&&x.q0!=null,w7=aj?+x.q0:wA,gr=gramRates[xi],price=prices[xi],note=price?.view==='note',
      rv=!g&&x.t==='buy'&&!x.pul?0:S.rt==='g'?(gr?gr.raw:abUnit(g&&m&&x.cat==='آبشده',x.amount,w7,baseRate)):buy&&gr?.mode==='750'?mzOf2(x):rvM,w7d=g&&Math.abs(w7-(+q||0))>.0005,jam=aj?+x.amount||0:0;
    /* v91.7: دریافت/تحویل طلا با اجرت و سود (بدون مظنه): درصدها در ستون خودشان، «با اجرت و سود n گرم ۷۵۰» کنار نام؛ اجرت تومانی در ستون مبلغ */
    // v138.9 خواسته صاحب اپ، تغییر فی پولی نمایش خودکار ستون نرخ را عوض نکند.
    const showRate=PF==='pul'&&x.pul&&x.cat!=='قلک'?S.buyRate&&gr&&gr.view!=='note'&&gr.view!=='off':price&&!note;
    const gk=x.t==='sell'?'s':x.t==='buy'?'b':x.t==='in'?'v':'u',gq=g&&!m&&!jam&&!pv,xsd=x.t==='sell'||x.t==='out'?-1:1,xgs=pv||!g?0:x.pul?-xsd:!m?xsd:0;if(!pv&&FST[gk]==null)FST[gk]=xi;
    (pv?XP:GR[gk]).push({xi,quote:g&&m&&!x.pgM?mzOf2(x):0,raw18:g&&m&&!x.pgM?rOfMz(mzOf2(x)):0,showRate,priceNote:note?(price.mode==='unit'?esc(price.label):'فی تمام‌شده هر گرم')+' '+fmt(price.final)+' تومان':'',sw:dkOfX(x)==='swap',wv:g?+q||0:0,w7v:g?(gq?wA:w7):0,kd:g?'g':(XA[x.a]||{}).k==='c'?'c':'f',g7:g&&!m&&!pv?wA:0,gq,desc:!!(dsOf(x)||x.ga&&x.why),n:esc(nl(xrLab(x))+dsP(x))+ayNote,sdw:pv?sd:0,weightSide:xgs,e:pv?[]:[gr&&gr.manual&&gr.pp&&gr.withProfit!==gr.final?'مبلغ دستی':'',x.sh===1?'شرطی':'',coinWeight,+x.cnt?qFmt(x.cnt)+' عدد':'',(m&&x.pul)||jam?acc:'',amnOn(x)&&amnOk(x,'xr')?'امانت نزد مغازه':''],contact:g&&['sell','out'].includes(x.t)&&invLabContact(x).assayContact?.phone,lab:x.lab?esc(x.lab):'',ang:x.ang?esc(toFa(x.ang)):'',w7d,eqA:!gq&&aj&&Math.abs(wA-w7)>.0005,eq:gq?(aj&&Math.abs(wA-w7)>.0005?'با اجرت و سود ':w7d?'معادل ':'')+wFmt(wA)+' گرم ۷۵۰':aj&&Math.abs(wA-w7)>.0005?'با اجرت و سود '+wFmt(wA)+' گرم ۷۵۰':w7d&&(x.pul||!m)?'معادل '+wFmt(w7)+' گرم ۷۵۰':'',rv,
      sd:m||jam?xsd:0,c:{w:[(g?wFmt(q):qFmt(q))+' <u>'+esc(u)+'</u>'],ay:[g&&(!buy||S.cay==='y')&&(!buy||x.sh!==1&&ayValid(x.ay))?toFa(ay):''],w7:[g?wFmt(gq?wA:w7)+(S.rsd&&xgs?' '+sdH(xgs):''):''],rt:[rv?fmt(rv):''],qlRate:printPrice(price,x),gv:[''],aj:aj&&S.aj==='p'?entered(x.ajP,jam):[aj?[+x.ajP?toFa(String(+x.ajP))+'٪':'',jam?fmt(jam):''].filter(Boolean).join(' + '):''],pp:[(aj||x.pul&&x.t==='sell')&&+x.pp?toFa(String(+x.pp))+'٪':''],tx:['']},am:m||jam?nm(x.amount):gq?'—':acc,av:m||jam?+x.amount||0:0,dl:!m&&!jam});
    /* v112.4 (صاحب اپ: «عکس طلاهایی که از مشتری خریده می‌شود در فاکتور چاپ شود»): عکس ردیف‌های خرید و دریافت طلا (پیش‌بارگذاری‌شده در INVIMG) */
    if(S.bph&&!pv&&(x.t==='buy'||x.t==='sell'||(x.t!=='sell'&&g)))xrPh(x).forEach(k=>{const im=INVIMG.get(k);if(im)PHL.push({im,f:x.t==='buy'?'b':x.t==='in'?'r':x.t==='sell'?'s':'o',n:esc(nl(xrLab(x))+dsP(x)),w:(g?wFmt(q):qFmt(q))+' '+esc(u)})})});
  /* v126.8 عکس‌های امانت نزد مغازه در همان نوار عکس فاکتور */if(S.bph)amnPhK(t).forEach(k=>{const im=INVIMG.get(k);if(im)PHL.push({im,f:'a',n:'امانت نزد مغازه',w:''})});
  let inS=0,outS=0,pvS=0,offR=0;const PY={i:[],o:[]};
  // v138.9 خواسته صاحب اپ، شرح پرداخت از ds است. n در پرداخت ممکن است تعداد واریزی باشد.
  const payName=(p,name)=>{
    const text=clean(p.ds||''),why=['adj','bkx','lnk'].includes(p.m)?clean(p.why||''):'';
    const extra=text&&text!==why&&text!==name?' ('+text+')':'';
    return {n:esc(name+extra),desc:!!(extra||why&&why!==name)}
  };
  // v133.5 خواسته صاحب اپ، در چاپ سندهای قبلی هم تخفیف آخرین ردیف پیش از جمع دریافت است.
  eachDocPay(pays,(p,pi)=>{const a=pAmt(p);if(!a){/* v121.6: چک امانی — ردیف با «امانی» بدون مبلغ در جمع */if(p.m==='chk'&&chkV(p)){const o=chkOut(p),bx=[p.cbr?'شعبه '+esc(p.cbr):'',p.cac?'حساب '+esc(toFa(p.cac)):''].filter(Boolean).join('، ');PY[o?'o':'i'].push({sd:0,...payName(p,nl(pyLab(p,1)).replace(/^(دریافت|پرداخت)\s*/,'')),py:o?'پرداخت':'دریافت',off:0,e:['مبلغ چک '+fmt(chkV(p))+' تومان',bx],am:'امانی',av:0})}return}if(PG.sp.has(pi)){pvS+=a;GR.p.push({...payName(p,nl(pyLab(p,1))),sdw:a,e:[],am:nm(a)});return}
    const k=a>0?'دریافت':'پرداخت',off=pyIsDiscount(p),ds=off?'تخفیف':(nl(pyLab(p,1)).replace(/^(دریافت|پرداخت)\s*/,'')||k);
    // v135.0 خواسته صاحب اپ، مشخصات صاحب حساب و شبا از عنوان حواله جدا باشند
    const transfer=!off&&(['dep','cust','hav'].includes(p.m)||p.m==='lnk'&&p.lm==='cust');
    const iban=S.wdi&&invDestination(p);
    if(a>0){inS+=a;if(off)offR=1}else outS-=a;
    PY[a>0?'i':'o'].push({sd:a>0?1:-1,...payName(p,ds),py:k,off,transfer:transfer||!!iban,holder:transfer?invHold(p):'',e:[iban?`شبای مقصد <bdi dir="ltr" class="wib">${iban.replace(/(.{4})(?=.)/g,'$1 ')}</bdi>`:'',S.tn&&p.tn?'پیگیری '+esc(toFa(p.tn)):'',p.m==='chk'?[p.cbr?'شعبه '+esc(p.cbr):'',p.cac?'حساب '+esc(toFa(p.cac)):''].filter(Boolean).join('، '):'',p.pat?pyAtD(p).replace(/\s\S+$/,'')+' ساعت '+hm(p.pat):''],am:nm(a),av:Math.abs(a)})});
  const disc=+t.disc||0;if(disc){PY.i.push({sd:1,n:'تخفیف',py:'دریافت',off:1,e:[],am:nm(disc),av:disc});offR=1}
  /* v107.8 (صاحب اپ: «ستون ردیف را خراب نکند، ولی درصد سود نهایی را بزند؛ در ردیف تخفیف بزند که چقدر از سود کم شده»):
     ردیف کالا همان می‌ماند (مبلغ و سود ثبت‌شده)؛ کنار ردیف «تخفیف» نوشته می‌شود که از سود کم شده و سود نهایی کالاها چند درصد شده است */
  if(S.dpf){const OF=PY.i.filter(r=>r.off),D=OF.reduce((q,r)=>q+r.av,0),IT=GR.s.filter(r=>r.prv>0),P=IT.reduce((q,r)=>q+r.prv,0),PB=IT.reduce((q,r)=>q+r.pb,0);
    if(D>0&&P>0&&PB>0){const pc=(P-D)/PB*100;OF.forEach(r=>{r.e=[...(r.e||[]).filter(Boolean),'از سود '+ppT(P/PB*100)+' کم شد','سود نهایی '+ppT(pc)]})}}
  /* «ردیف‌های دریافت و پرداخت» خاموش: پول‌های هر گروه یک ردیف می‌شوند (نوع‌ها کنار نام) */
  for(const k of ['i','o']){const L=PY[k];if(S.py||L.length<2)GR[k].push(...L);else{
    // v138.9 خواسته صاحب اپ، در حالت جمع هم شرح‌ها بدون نمایش مبلغ تک‌تک پرداخت‌ها چاپ می‌شوند.
    const notes=L.filter(r=>r.desc).map(r=>r.n);
    const sm=L.reduce((s,r)=>s+r.av,0);GR[k].push({sd:k==='i'?1:-1,n:(k==='i'?'دریافت':'پرداخت')+' · '+toFa(L.length)+' فقره',py:'',desc:!!notes.length,e:[[...new Set(L.filter(r=>!r.desc).map(r=>r.n.replace(/ · .*$/,'')))].slice(0,5).concat(notes).join('، ')],am:nm(sm),av:sm,off:L.every(r=>r.off)})}}
  GR.p.push(...XP);
  const sum=k=>GR[k].reduce((s,r)=>s+(r.av||0),0),sold=sum('s'),bought=sum('b'),gc=t.gc||{},gcr=+gc.r||0,N=-Math.round(d.r),oth=N-(sold-bought-sum('i')-sum('v')+sum('o')+sum('u')-pvS);
  if(gcr)GR.z.push({n:'تبدیل مانده به طلا',e:[],c:{w:[wFmt(+gc.g||0)+' <u>گرم</u>']},am:nm(gcr)});if(Math.round(oth+gcr))GR.z.push({n:'سایر (اصلاح)',e:[],am:nm(oth+gcr)});
  /* v94.7 (خواسته صاحب اپ: «تعویض در سند تعویض بخورد»): گروه خرید وقتی همه ردیف‌هایش تعویض است «تعویض از مشتری» نام می‌گیرد (جمع و فرمول هم «تعویض»)؛ قاطی = «خرید و تعویض از مشتری» */
  const swA=GR.b.length>0&&GR.b.every(r=>r.sw),swS=GR.b.some(r=>r.sw),bW=swA?'تعویض':'خرید',bCap=swA?'تعویض از مشتری':swS?'خرید و تعویض از مشتری':'خرید از مشتری';
  const hasS=GR.s.length>0,hasB=GR.b.length>0,goods=hasS||hasB,inL=GR.i.length+GR.v.length,outL=GR.o.length+GR.u.length,io=inL+outL>0,docN=goods?'فاکتور':io?'رسید':'سند';
  /* v107.4 (صاحب اپ: «وقتی آبشده خرید و فروش یا دریافت و پرداخت می‌شود آبشده بخورد؛ پولی و قلک هم؛ نباید فاکتور خرید یا فروش بخورد»):
     وقتی کالای سند فقط آبشده / پولی / قلک است (هیچ کالای ساخته یا خرید و فروش دیگری نیست) عنوان همان است: «فاکتور آبشده» (هر جا آبشده‌ای جابه‌جا شده)، وگرنه «فاکتور پولی» / «فاکتور قلک» */
  const TK=invSpecial(t);
  const TT0=TK?['فاکتور',TK]:hasS?['فاکتور','فروش']:hasB?['فاکتور','خرید']:inL&&!outL?['رسید','دریافت']:outL&&!inL?['رسید','پرداخت']:io&&inS>outS?['رسید','دریافت']:io&&outS>inS?['رسید','پرداخت']:['صورت','حساب'],TTL=S.ttl?S.ttl.split(' ').filter(Boolean):TT0;
  const onlyOff=GR.i.length>0&&GR.i.every(r=>r.off);
  /* نام گروه طلا/سکه از روی خود ردیف‌ها؛ اگر سند هم طلا و هم پول جابه‌جا کرده، گروه پول «وجه» نام می‌گیرد تا با طلا قاطی نشود.
     گروه‌های کالا به ترتیب ثبت در سند می‌آیند (مثلاً تحویل طلا، دریافت طلا، بعد فروش پولی مانده) و گروه‌های پول بعد از آن‌ها */
  /* یکی‌شدن فقط وقتی هر طرف یک ردیف دارد؛ با ردیف‌های بیشتر هر طرف گروه و «جمع» خودش را می‌گیرد تا وزن ۷۵۰ هر طرف زیر ستونش جمع شود */if(GR.u.length===1&&GR.v.length===1){GR.w=[...GR.u,...GR.v].sort((a,b)=>a.xi-b.xi);FST.w=Math.min(FST.u,FST.v)}
  const kdL=k=>{const K=new Set(GR[k].map(r=>r.kd));return [K.has('g')?'طلا':'',K.has('c')?'سکه':'',K.has('f')?'ارز':''].filter(Boolean).join(' و ')||'طلا'},gdx=GR.u.length+GR.v.length>0,vj=gdx?'وجه ':'';
  const GM=[...[['s','فروش به مشتری'],['b',bCap],...(GR.w.length?[['w','تحویل و دریافت '+kdL('w')]]:[['u','تحویل '+kdL('u')+' به مشتری'],['v','دریافت '+kdL('v')+' از مشتری']])].sort((a,b)=>(FST[a[0]]==null?1e9:FST[a[0]])-(FST[b[0]]==null?1e9:FST[b[0]])),['i',onlyOff?'تخفیف':'دریافت '+vj+'از مشتری'+(offR?' و تخفیف':'')],['o','پرداخت '+vj+'به مشتری'],['p','مانده قبلی (ثبت در این '+docN+')'],['z','تبدیل و اصلاح']].filter(g=>GR[g[0]].length);
  const ALLR=GM.flatMap(g=>GR[g[0]]),caps=S.cap==='y'?GM.length>0:S.cap==='n'?false:GM.length>1;
  /* «این فاکتور» چطور به دست آمده، با کلمه (جمع هر گروه روی نوار همان گروه نوشته شده): مثبت‌ها اول؛ اگر با این سند ما بدهکار می‌شویم از همان دید */
  const kf=N<0?-1:1,TM=[['فروش',sold],[bW,-bought],[onlyOff?'تخفیف':'دریافت',-sum('i')],['پرداخت',sum('o')],['اجرت تحویل',sum('u')],['اجرت دریافت',-sum('v')],['مانده ثبت‌شده',-pvS],[gcr?'تبدیل':'اصلاح',oth]].map(([l,v])=>[l,Math.round(v)*kf]).filter(x=>x[1]).sort((a,b)=>(b[1]>0)-(a[1]>0));
  const FM=TM.length>1?TM.map(([l,v],i)=>(i?(v<0?' − ':' + '):(v<0?'− ':''))+l).join(''):'';
  /* ---- مانده‌ها. هر نوع: [مانده قبلی، این سند، مانده نهایی]؛ «این سند» = نهایی − قبلی بعد از گرد کردن، تا سه عددی که چاپ می‌شود دقیقاً با هم بخواند.
     اعشار هر ستون یکدست است (به اندازه‌ای که لازم دارد) تا ممیزها زیر هم بیفتند. طلا: همیشه / فقط وقتی مانده دارد / هرگز؛ سکه و ارز: خودکار / هرگز ---- */
  const KD=[['g','طلا','گرم',3,P.G,d.g],...(S.ax==='n'?[]:keys).map(k=>{const a=XA[k]||{};return [k,a.t||k,a.k==='f'?'':a.u||'',2,P.X[k]||0,+dX[k]||0]}),['r','تومان','',0,P.R,d.r]].map(([k,h,u,mx,p0,d0])=>{const q=10**mx,rd=v=>Math.round(v*q)/q,p=rd(p0),f=rd(p0+d0),dd=rd(f-p),dp=Math.min(mx,Math.max(...[p,dd,f].map(v=>(String(Math.abs(v)).split('.')[1]||'').length)));
    return {k,h,u,v:[p,dd,f],mv:k==='r'?!!(its.length||pays.some(pAmt)||xs.some(x=>+x.amount)||disc||gcr):xs.some(x=>(k==='g'?x.a==='gold':x.a===k)&&(x.pul||x.t==='in'||x.t==='out'))||(k==='g'&&!!gcr),F:v=>toFa(Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp}))}}).filter(K=>K.k!=='g'||S.ag==='y'||(S.ag==='a'&&(K.v.some(Boolean)||K.mv)));
  /* ---- ستون‌ها. هر ستون: خودکار (فقط وقتی داده دارد؛ «نرخ» وقتی ردیفی نرخی جز نرخ بالای برگه دارد، «وزن ۷۵۰» وقتی طلای غیر ۷۵۰ هست) / همیشه / هرگز.
     پهنای هر ستون از بلندترین نوشته‌اش؛ اگر برای نام کالا جا نماند اول ستون‌های خودکارِ کم‌اهمیت‌تر کنار می‌روند و بعد قلم جدول یک پله ریز می‌شود ---- */
  const hRt=S.rt==='g'?eG18:eMz,has=f=>f==='rt'?ALLR.some(r=>r.rv&&(r.rv!==hRt||r.showRate)):f==='w7'?ALLR.some(r=>r.w7d):ALLR.some(r=>r.c&&r.c[f]&&r.c[f][0]);
  ALLR.forEach(r=>{r.c=r.c||{};r.c.lab=[r.lab||''];r.c.ang=[r.ang||'']});
  let UC=INVCOL.map(x=>x[0]).filter(f=>f==='qlRate'?has(f):S['c'+f]==='y'||(S['c'+f]==='a'&&has(f))),fz=1+S.fs*.08;
  // فقط در صورت فعال بودن، وزن معادل تحویل‌های بدون قیمت را کنار مبلغ تراز کن.
  const show750=UC.includes('w7'),G7=show750&&ALLR.some(r=>r.gq);if(G7){UC=UC.filter(f=>f!=='w7');UC.push('w7');const i=KD.findIndex(K=>K.k==='g');if(i>=0&&i<KD.length-2)KD.splice(KD.length-2,0,KD.splice(i,1)[0])}
  // نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، اگر ستون وزن ۷۵۰ خاموش است، جهت طلا کنار وزن موجود باشد.
  if(S.rsd&&!show750&&UC.includes('w'))for(const r of ALLR){
    if(r.weightSide&&r.c.w?.[0])r.c.w[0]+=' '+sdH(r.weightSide)
  }
  // v137.1 خواسته صاحب اپ، تنها متن قابل چاپ در عرض ستون اثر دارد
  const tw=s=>{
    let w=0,txt=String(s||'');
    if(txt.includes('<'))txt=new DOMParser().parseFromString(txt,'text/html').body.textContent;
    for(const ch of txt)w+=/[۰-۹0-9]/.test(ch)?1.95:/[,٬٫.·\s]/.test(ch)?.95:/[٪+]/.test(ch)?2.5:1.35;return w};
  const nW=(s,pt)=>{let w=0;for(const ch of String(s))w+=/[۰-۹]/.test(ch)?2.05:1.05;return w*pt/8.9},KR=KD[KD.length-1],fT=KR.F(KR.v[2]);
  const HN=Object.fromEntries(INVCOL);
  if(!gramColumn&&colPrices.length)HN.qlRate=new Set(colPrices.map(p=>p.unit)).size===1?esc(colPrices[0].label):'فی تمام‌شده';
  HN.rt=saleQuotes&&S.rt==='m'&&!xs.length?'مظنه':S.rt==='g'?(gramRates.some(Boolean)?'فی خام هر گرم':'فی هر گرم'):'نرخ';
  let CW,AMW,FPT,NMW,KW;const SDW=S.rsd&&ALLR.some(r=>r.sd&&!r.dl)?+(Math.max(...[-1,1].map(v=>invRowWord(v,S.rowWords).length))*1.4*6.2/8.9*Math.max(1,fz)+2).toFixed(1):0;const TBW=185.6,MN={w:19,ay:10.5,w7:15,lab:17,ang:13,rt:21,qlRate:27,gv:22,aj:13,pp:15,ppT:20,tx:16},MX={w:30,ay:13,w7:24,lab:34,ang:26,rt:31,qlRate:36,gv:34,aj:34,pp:24,ppT:34,tx:31};
  const lay=()=>{CW={};UC.forEach(f=>{const m=Math.max(tw(HN[f])*.8,...ALLR.map(r=>{const v=(r.c&&r.c[f])||[];return Math.max(tw(v[0]),v[1]?tw(v[1])*.8:0)}),...(f==='w'&&S.sum?[...'sbiouv'].map(k=>{const w=(GR[k]||[]).reduce((a,r)=>a+(r.wv||0),0);return w?tw(wFmt(Math.round(w*1000)/1000)+' گرم')*1.1:0}):f==='w7'&&S.sum?[...'sbiouv'].map(k=>{const w=(GR[k]||[]).reduce((a,r)=>a+(r.w7v||0),0);return w?tw(wFmt(r3(w)))*1.1:0}):[]));CW[f]=Math.min(MX[f]*fz,Math.max(MN[f]*Math.min(1,fz),Math.ceil((m*fz+4.4)*2)/2))});
    /* ستون مبلغ (و ستون تومانِ «حساب مشتری» که درست زیر آن است) به اندازه بلندترین عدد؛ مانده نهایی درشت نوشته می‌شود و اگر خیلی بلند باشد یک پله ریزتر */
    FPT=([12.2,11,10,9].find(pt=>nW(fT,pt*fz)<=37.4)||8.4)*fz;AMW=SDW+Math.min(41,Math.max(30,Math.ceil(Math.max(S.acc?nW(fT,FPT):0,...[...ALLR.map(r=>r.av||0),...GM.map(g=>sum(g[0])),S.acc?KR.v[0]:0,S.acc?KR.v[1]:0,gcr,oth+gcr,pvS].map(v=>nW(fmt(Math.abs(Math.round(v))),8.9*fz)))+3.6)));
    KW=+(8*Math.max(1,fz)).toFixed(1);NMW=TBW-KW-AMW-UC.reduce((s,f)=>s+CW[f],0)};
  /* کمترین پهنای ستون «شرح»: به اندازه بلندترین نام (۲۴ تا ۴۰ میلی‌متر) — برگه آبشده با نام‌های کوتاه جای ستون بیشتری دارد */
  const NMIN=Math.min(40,Math.max(24,Math.ceil(Math.max(0,...ALLR.map(r=>tw(r.n)))*1.12+6)));
  /* جا نشد: ۱) ستون‌های اضافه‌ی خودکار کنار می‌روند ۲) قلم جدول تا ۸۰٪ ریز می‌شود ۳) آخرین چاره: ستون‌های اضافه‌ای که «همیشه» خواسته شده‌اند و بعد مالیات، سود، اجرت، نرخ، عیار (وزن هیچ‌وقت) */
  const requested=UC.slice();
  const XTR=['gv','w7','ang','lab'].filter(f=>!(G7&&f==='w7')),LST=['gv','w7','ang','lab','tx','aj','rt','ay','ppT','pp'].filter(f=>!(G7&&f==='w7'));
  lay();for(let g=0;g<40&&NMW<NMIN*Math.min(1,fz);g++){const dr=XTR.find(x=>UC.includes(x)&&S['c'+x]==='a');if(dr)UC=UC.filter(y=>y!==dr);else if(fz>.8)fz=Math.round((fz-.05)*100)/100;else{const d2=LST.find(x=>UC.includes(x)&&S['c'+x]==='a')||LST.find(x=>UC.includes(x));if(!d2)break;UC=UC.filter(y=>y!==d2)}lay()}
  const z=n=>+(n*fz).toFixed(2),cs=f=>` style="width:${CW[f]}mm${f==='qlRate'?';font-weight:900;color:'+(S.ink==='m'?'#000':'#086657'):''}"`;
  /* ارتفاع‌ها: ردیف یک‌خطی، ردیف دوخطی (درصد و مبلغ زیرش)، نوار گروه، سرستون */
  let RH=Math.max(S.rh,+(4.7*fz).toFixed(1)),RH2=+Math.max(RH*1.36,7.3*fz).toFixed(1),CAPH=+Math.max(4.6,4.6*fz).toFixed(1);const HEADH=+Math.max(5.6,5.4*fz).toFixed(1);
  // ستون خاموش نباید دوباره از راه شرح برگردد. اگر جا کم بود، دادهٔ ستون روشن زیر نام می‌آید.
  const overflow=requested.filter(k=>!UC.includes(k));
  ALLR.forEach(r=>{
    const E=(r.e||[]).filter(v=>v&&(S.ex||r.py!=null||/^در حساب |^امانت نزد مغازه$/.test(v)));
    if(r.priceNote)E.unshift(r.priceNote);
    // نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، فقط اختلاف با مظنهٔ چاپ‌شدهٔ سربرگ را در شرح بنویس، آن هم اگر در ستون نیامده باشد.
    if(saleQuotes&&r.quote){
      const inRate=v=>requested.includes('rt')&&r.rv===v;
      if(eMzL.length>1&&S.g18&&!inRate(r.raw18))E.unshift('هر گرم ۱۸ '+fmt(r.raw18));
      if(S.mz&&r.quote!==eMz&&!inRate(r.quote))E.unshift('مظنه '+fmt(r.quote))
    }
    for(const k of overflow){
      const val=(r.c[k]||[]).filter(Boolean).join(' + ');
      if(val)E.push(HN[k]+' '+val)
    }
    if(S.ex&&show750&&r.eqA&&r.eq)E.push(r.eq);
    if(S.labPhone&&S.clab!=='n'&&r.contact)E.push('تلفن آزمایشگاه <bdi dir="ltr">'+esc(r.contact)+'</bdi>');
    r.x=(S.rsd&&r.sdw?`<em class="${cls(r.sdw)}">${invRowWord(r.sdw,S.rowWords)}</em>`:'')+E.join(' · ');
    r.full=UC.some(f=>r.c[f]&&r.c[f][0]);r.two=!!r.priceNote||UC.some(f=>r.c[f]&&r.c[f][1])
  });
  /* v119.4 (صاحب اپ، عکس فاکتور: «مانده قبلی طلا (مانده از فاکتو…» — «توضیحات فاکتور درست نوشته شود»): نام ردیفی که در ستونش جا نمی‌شود دیگر با «…» بریده نمی‌شود؛
     شرح داخل پرانتز به خط دوم همان ردیف می‌رود (ردیف دوخطی، ارتفاع RH2 که صفحه‌بندی هم حسابش می‌کند) */
  // v135.0 خواسته صاحب اپ، اندازه‌گیری همه حواله‌ها با همان قلم و فاصلهٔ چاپ پیش از صفحه‌بندی
  const transfers=ALLR.filter(r=>r.transfer),havCSS=`
  .havLines{font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl;text-align:right;font-size:${z(8.6)}pt;line-height:1.42;white-space:normal;overflow-wrap:anywhere;font-feature-settings:"tnum";font-variant-numeric:tabular-nums}
  .havLines>div{display:flex;flex-wrap:wrap;column-gap:4mm;align-items:baseline}
  .havLines strong{font-weight:800}
  .havLines .havOwner{font-weight:500;font-size:${z(8.1)}pt}
  .havLines .havMeta{font-weight:500;font-size:${z(7.7)}pt;color:${C.t2};margin-top:.45mm}
  .havLines .havMeta .wib{display:inline-block;direction:ltr;unicode-bidi:isolate;white-space:nowrap;font-size:${z(8.2)}pt;letter-spacing:.08mm;word-spacing:.35mm;font-weight:700;color:${C.ink}}
  .havLines .havTime{margin-inline-start:auto}`;
  if(transfers.length){
    const box=document.createElement('div');
    box.style.cssText=`position:fixed;left:-10000px;top:0;width:${TBW-KW-AMW-6}mm;visibility:hidden;pointer-events:none`;
    const root=box.attachShadow({mode:'closed'});
    const style=document.createElement('style');style.textContent=havCSS;root.appendChild(style);
    const blocks=transfers.map(r=>{
      const pre=!caps&&GM.length>1&&r.py?r.py+' · ':'',meta=r.e.map((e,i)=>e?`<span${i===3?' class="havTime"':''}>${e}</span>`:'').join('');
      r.hav=`<div class="havLines"><div><strong>${pre}${r.n}</strong>${r.holder?`<span class="havOwner">${r.holder}</span>`:''}</div>${meta?`<div class="havMeta">${meta}</div>`:''}</div>`;
      const el=document.createElement('div');el.innerHTML=r.hav;root.appendChild(el);return el
    });
    document.body.appendChild(box);
    try{transfers.forEach((r,i)=>{r.havH=Math.ceil((blocks[i].offsetHeight*25.4/96+1.6)*10)/10})}finally{box.remove()}
  }
  // در شرح خرید و تعویض بدون عیار، تعداد سکه نباید پشت سه‌نقطه بیفتد.
  let countCtx;
  const countFits=(r,av)=>{
    if(S.buyAy!=='off'||!r.x||xs[r.xi]?.t!=='buy'||!(+xs[r.xi].cnt>0))return true;
    const ctx=countCtx||(countCtx=document.createElement('canvas').getContext('2d'));
    if(!ctx)return false;
    const width=(txt,weight,pt)=>{
      ctx.font=weight+' '+z(pt)+'pt Vazirmatn,Tahoma,sans-serif';
      if(/[&<]/.test(txt))txt=new DOMParser().parseFromString(txt,'text/html').body.textContent;
      return ctx.measureText(txt).width*25.4/96
    };
    return width(r.n+' ',700,8.8)+width(r.x,400,6.6)+3.2<=av
  };
  ALLR.forEach(r=>{if(r.transfer)return;const av=(r.full?NMW:TBW-KW-AMW)-2.5,f=Math.max(.8,fz);if(tw(r.n)*f+(r.x?tw(r.x)*.78*f+1.5:0)<=av&&countFits(r,av))return;const n=String(r.n),k=n.indexOf(' (');
    if(k>0){r.n=n.slice(0,k);r.x=n.slice(k+1)+(r.x?' '+r.x:'');r.two=true}else if(r.x)r.two=true;else{r.two=true;r.wn=1}if(r.x){const w=tw(r.x)*1.15*f+3;if(w>av)r.t3=Math.min(4,Math.ceil(w/av))}});
  // v138.9 خواسته صاحب اپ، شرح‌های بلند را با عرض واقعی ستون بسنج تا در PDF به چهار خط محدود نشوند.
  const longRows=ALLR.filter(r=>r.desc&&!r.transfer&&r.two);
  if(longRows.length){
    const box=document.createElement('div');
    box.style.cssText='position:fixed;left:-10000px;top:0;visibility:hidden';
    const root=box.attachShadow({mode:'closed'});
    const nodes=longRows.map(r=>{
      const el=document.createElement('div'),wide=r.full?NMW:TBW-KW-AMW;
      el.style.cssText=`width:${wide-3.6}mm;font:700 ${z(8.8)}pt/1.2 Vazirmatn,Tahoma,sans-serif;direction:rtl;overflow-wrap:anywhere`;
      const pre=!caps&&GM.length>1&&r.py?r.py+' · ':'';
      el.innerHTML=pre+r.n+(r.x?`<div style="font:400 ${z(6.6)}pt/1.18 Vazirmatn,Tahoma,sans-serif">${r.x}</div>`:'');
      root.appendChild(el);return el
    });
    document.body.appendChild(box);
    try{longRows.forEach((r,i)=>{r.noteH=Math.ceil((nodes[i].offsetHeight*25.4/96+1.6)*10)/10})}finally{box.remove()}
  }
  const XLH=()=>+(2.75*fz).toFixed(2),rhOf=r=>r.noteH?Math.max(RH2,r.noteH):r.transfer?Math.max(RH,r.havH):r.t3?+(RH2+(r.t3-1)*XLH()).toFixed(2):r.two?RH2:RH;
  const cell=(r,f)=>{const v=r.c[f]||[];return v[1]?`<span class="d"${cs(f)}><b>${v[0]}</b><i>${v[1]}</i></span>`:`<span${f==='w7'&&G7?' class="c7"':''}${cs(f)}>${v[0]||''}</span>`};
  const row=(r,i,pre)=>r.transfer?`<div class="r hav" style="height:${rhOf(r)}mm"><span class="k">${toFa(i+1)}</span><span class="nm">${r.hav}</span><span class="am${r.dl?' dl':''}">${amS(r,r.am)}</span></div>`:`<div class="r${r.two?' t2':''}${r.noteH?' noteWrap':r.t3?' t3 x'+r.t3:''}"${r.noteH?' style="height:'+rhOf(r)+'mm"':''}><span class="k">${toFa(i+1)}</span><span class="nm${r.two&&r.x?' d':''}${r.wn?' wn':''}"><b>${pre||''}${r.n}</b>${r.x?` <i>${r.x}</i>`:''}</span>${r.full?UC.map(f=>cell(r,f)).join(''):''}<span class="am${r.dl?' dl':''}">${amS(r,r.am)}</span></div>`;
  const DIA='<svg class="dia" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="1.7mm" height="1.7mm"><path d="M5 0L10 5L5 10L0 5Z"/></svg>';
  const capR=tx=>`<div class="r cp"><span class="ct">${DIA}${tx}</span></div>`;
  /* v91.5 (خواسته صاحب اپ: «جمع وزن و مبلغ هر قسمت زیر ردیف‌ها که تمام می‌شود، در یک کادر»): ردیف جمع در پایان هر گروه — وزن طلا در ستون وزن، مبلغ در ستون مبلغ */
  let SMH=+(RH+.8).toFixed(1);const g7S=k=>r3(GR[k].reduce((a,r)=>a+(r.g7||0),0)),smR=(k,lab)=>{const L=GR[k],w=Math.round(L.reduce((a,r)=>a+(r.wv||0),0)*1000)/1000,g7=g7S(k),c7=UC.includes('w7'),/* v125.2: جمع وزن ۷۵۰ گروه هم در ردیف جمع */w7s=r3(L.reduce((a,r)=>a+(r.w7v||0),0));return `<div class="r sm"><span class="k"></span><span class="nm"><b>جمع ${lab}</b>${show750&&g7&&!c7?` <i>${wFmt(g7)} گرم ۷۵۰ در حساب طلا</i>`:''}</span>${UC.map(f=>`<span${f==='w7'&&G7?' class="c7"':''}${cs(f)}>${f==='w'&&w?wFmt(w)+' <u>گرم</u>':f==='w7'?(g7&&G7?wFmt(g7):w7s?wFmt(w7s):''):''}</span>`).join('')}<span class="am${sum(k)?'':' dl'}">${sum(k)?amS(GR[k][0],nm(sum(k))):'—'}</span></div>`};
  /* فضای خالی زیر ردیف‌ها: ساده / ادامه خط ستون‌ها / ردیف‌های خالی خط‌کشی‌شده (شکل فرم) */
  const fillR=h=>{if(h<=.05)return '';if(S.fill==='l')return `<div class="r fl" style="height:${h.toFixed(2)}mm">${ecell}</div>`;if(S.fill==='r')return `<div class="r er">${ecell}</div>`.repeat(Math.round(h/RH));return `<div class="fl" style="height:${h.toFixed(2)}mm"></div>`};
  /* ---- جدول «حساب مشتری». خانه = [طرف حساب][عدد در جعبه هم‌پهنا]، چسبیده به لبه چپ خانه تا یکان‌ها زیر هم بیفتند. صفر = خط تیره کم‌رنگ؛ مانده نهایی صفر (و «این سند» که ردیف داشته ولی سربه‌سر شده) = «تسویه».
     حالت معمول (تا پنج ستون، اگر جا شود): ستون = نوع مانده، سطر = قبلی/این سند/نهایی و سطر نهایی درشت. وگرنه چرخیده: سطر = نوع مانده. سطرهای «مانده قبلی» و «این فاکتور» را می‌شود خاموش کرد ---- */
  const GP=1.2,LGH=S.acc&&S.lg?3.6:0,RJ=[0,1,2].filter(j=>j===2||(j?S.ad:S.ap));let fa=fz,SB,AH,AR,AF,LB,wide,LBX,NBT,CWT,LBT,FPA;
  /* قلم جدول حساب (fa) از قلم ردیف‌ها جداست: جدول چرخیده با عددهای خیلی بلند ریزتر می‌شود تا برای نام مانده‌ها جا بماند */
  const acLay=()=>{const m=Math.max(1,fa);SB=+(12.8*m).toFixed(1);AH=+Math.max(5.2,5*fa).toFixed(1);AR=+Math.max(4.8,4.6*fa).toFixed(1);AF=+Math.max(8,7.6*fa).toFixed(1);FPA=FPT*fa/fz;
    KD.forEach(K=>{K.nb=K.k==='r'?AMW-3.15:Math.ceil((Math.max(...RJ.map(j=>nW(K.F(K.v[j]),j===2?FPA:8.9*fa)))+.8)*2)/2;K.w=K.k==='r'?AMW+SB+GP+.2:Math.max(27,Math.ceil(tw(K.h+(K.u?' '+K.u:''))*.8*fa+4),K.nb+SB+GP+3.4)});
    LB=TBW-KD.reduce((s,K)=>s+K.w,0);wide=fa===fz&&KD.length<=5&&LB>=36*m;LBX=S.an&&LB>=70*m;
    NBT=[0,1,2].map(j=>Math.max(0,...KD.map(K=>Math.ceil((nW(K.F(K.v[j]),(j===2?9.8:8.9)*fa)+.8)*2)/2)));CWT=NBT.map((n,j)=>Math.max(j===2?31:25,n+SB+GP+3.4));LBT=TBW-RJ.reduce((s,j)=>s+CWT[j],0)};
  acLay();for(let g=0;g<8&&!wide&&LBT<31*Math.max(1,fa)&&fa>.72;g++){fa=Math.round((fa-.06)*100)/100;acLay()}
  /* ستون طلای «حساب مشتری» درست زیر ستون «وزن ۷۵۰» (مثل تومان که زیر مبلغ است): ستون وزن ۷۵۰ به پهنای همان خانه می‌شود اگر برای نام کالا جا بماند */
  let G7A=0;if(G7&&S.acc&&wide&&UC[UC.length-1]==='w7'){const Kg=KD.find(K=>K.k==='g'),Kr=KD[KD.length-1];if(Kg&&KD[KD.length-2]===Kg){const off=Kr.w-AMW+3.2,need=+(off+Kg.nb).toFixed(2),d=need-CW.w7;
      if(d>0){if(NMW-d>=NMIN*Math.min(1,fz)){NMW-=d;CW.w7=need;G7A=1}}
      else{/* ستون وزن ۷۵۰ از خانه مانده پهن‌تر است: جعبه عدد مانده طلا پهن می‌شود تا لبه راستش زیر همان عددها بیفتد */const nb=+(CW.w7-off).toFixed(2),w=Math.max(Kg.w,nb+SB+GP+3.4),lb=LB-(w-Kg.w);if(lb>=36*Math.max(1,fa)){Kg.nb=nb;Kg.w=w;LB=lb;LBX=S.an&&LB>=70*Math.max(1,fa);G7A=1}}}}
  const headR=`<div class="r h"><span class="k">ردیف</span><span class="nm">شرح</span>${UC.map(f=>`<span${cs(f)}>${HN[f]}</span>`).join('')}<span class="am">مبلغ (تومان)</span></div>`,ecell=`<span class="k"></span><span class="nm"></span>${UC.map(f=>`<span${cs(f)}></span>`).join('')}<span class="am"></span>`;
  const za=n=>+(n*fa).toFixed(2);
  const acell=(K,j,w,nb,fin)=>{const v=K.v[j];return `<span class="av${fin?' fn':''}${v?'':' c'}${G7A&&K.k==='g'?' g7':''}" style="width:${w}mm">${v?`<em class="${cls(v)}">${side(v)}</em><b class="${cls(v)}" style="width:${nb}mm"><bdi dir="ltr">${K.F(v)}</bdi></b>`:fin||(j===1&&K.mv)?`<em class="vz st">${WR[0]}</em>`:'<b class="z">—</b>'}</span>`};
  const kh=K=>esc(K.h)+(K.u?` <u>${esc(K.u)}</u>`:''),RL=[['مانده قبلی','پیش از این '+docN],['این '+docN,FM||'حاصل ردیف‌های همین '+docN],['مانده نهایی حساب',RJ.length>2?'مانده قبلی و این '+docN+' با هم':'']];
  const AC=!S.acc?'':wide?`<div class="ac"><div class="a ah"><span class="al">${DIA}حساب مشتری</span>${KD.map(K=>`<span style="width:${K.w}mm">${kh(K)}</span>`).join('')}</div>${RJ.map(j=>`<div class="a ${j<2?'ar':'af'}"><span class="al"><b>${RL[j][0]}</b>${LBX&&RL[j][1]?` <i>${RL[j][1]}</i>`:''}</span>${KD.map(K=>acell(K,j,K.w,K.nb,j===2)).join('')}</div>`).join('')}</div>`
    :`<div class="ac tp"><div class="a ah"><span class="al">${DIA}حساب مشتری</span>${RJ.map(j=>`<span${j===2?' class="fn"':''} style="width:${CWT[j]}mm">${RL[j][0]}</span>`).join('')}</div>${KD.map(K=>`<div class="a ar"><span class="al"><b>${kh(K)}</b></span>${RJ.map(j=>acell(K,j,CWT[j],NBT[j],j===2)).join('')}</div>`).join('')}</div>`;
  /* v91.7 (خواسته صاحب اپ: «حساب مشتری از جزئیات فاکتور جدا شود»): جدول حساب مشتری کادر خودش را دارد، با فاصله زیر کادر ردیف‌ها (ACG فاصله + دو خط کادر) */
  const ACG=1.8,ACH=!S.acc?0:ACG+.4+AH+(wide?AR*(RJ.length-1)+AF:AR*KD.length);
  /* v98.9 (خواسته صاحب اپ: «مانده‌ای که باید واریز شود، زمان واریزش در فاکتور قید شود … و پس از آن مانده این فاکتور تسویه است»): زیر «حساب مشتری» واریزی‌های در راه مشتری
     با تاریخ واریز می‌آید (wdSched: همین سند و سندهای پیش از آن) و جمله‌ای که مانده پس از واریز را می‌گوید. یک تاریخ = یک خط؛ چند تاریخ = هر تاریخ یک خط (تا سه خط، بقیه یک‌جا) + خط نتیجه.
     ارتفاعش (WDH) مثل «حساب مشتری» از جای ردیف‌ها کم می‌شود و فقط در برگه آخر است. خط‌ها بلوک ساده با ارتفاع ثابت‌اند (نه flex) تا در PDF گوشی هم همان‌جا بنشینند */
  const WS0=!S.wds?[]:(o.sched||(typeof wdSched==='function'?wdSched(c,t):[])),KRT=KD[KD.length-1],RF=KRT&&KRT.k==='r'?KRT.v[2]:Math.round(P.R+d.r),WST=WS0.reduce((s,x)=>s+x.a,0),WAF=Math.round(RF-WST),TDY=todayISO();
  const wdD=x=>{if(!x.d)return 'در نوبت واریز است';const D2=dates(x.d),ds=`<b>${esc(D2.wd+' '+D2.fa)}</b>`;return x.d>TDY?`تا تاریخ ${ds} واریز خواهد شد`:x.d===TDY?`امروز ${ds} واریز می‌شود`:`در نوبت واریز است <i>(تاریخ واریز ${esc(D2.fa)})</i>`};
  const wdA=a=>`<b class="wa">${nm(a)}</b> تومان`,wdE=!WS0.length?'':Math.abs(WAF)<1?'حساب تومانی مشتری <em class="vz">تسویه</em> است':`مانده حساب ${wdA(WAF)} می‌شود <em class="${cls(WAF)}">(${side(WAF)})</em>`;
  /* یک تاریخ: اگر جا شود همه در یک خط؛ با عددهای خیلی بلند جمله نتیجه به خط دوم می‌رود (پهنا با همان برآورد tw، ضریب از اندازه‌گیری واقعی) */
  /* v109.0 (صاحب اپ): به جای «به حساب مشتری» اسم صاحب حساب(های) مقصد؛ اسم بلند کوتاه می‌شود، بیش از دو حساب = «و N حساب دیگر» */
  const wdHn=(x,L)=>{const H=(x&&x.h)||[];if(!H.length)return 'به حساب مشتری';const q=n=>{n=String(n);return `«<b>${esc(n.length>L?n.slice(0,L-1)+'…':n)}</b>»`};
    const bk=x.b?(/بانک/.test(x.b)?` ${esc(x.b)}`:` بانک ${esc(x.b)}`):'';return H.length===1?`به حساب ${q(H[0])}${bk}`:H.length===2?`به حساب‌های ${q(H[0])} و ${q(H[1])}`:`به حساب‌های ${q(H[0])}، ${q(H[1])} و ${toFa(H.length-2)} حساب دیگر`};
  /* v117.8: برآورد پهنای خط واریزی‌ها محتاط‌تر — با «بانک …» و روز هفته، خط تک‌سطری در برگه چاپی «است» آخرش بریده می‌شد */
  const wFit=l=>tw(l)<=178;
  const wdHf=(x,mk)=>{for(const L of [40,24,16,10]){const l=mk(wdHn(x,L));if(wFit(l))return l}return mk(wdHn(x,8))};
  /* v125.5 (صاحب اپ، عکس فاکتور ۳۶۱۲: «شماره شبا هم در این قسمت باشد»): «… بانک ملت به شبای IR.. …»؛ شبا لاتین و چپ‌به‌راست، چهاررقمی.
     تکه‌های جمله (مبلغ و حساب · شبا · روز · نتیجه) به ترتیب در خط‌ها چیده می‌شوند (wPk)؛ هر چه در خط جا نشد به خط بعد می‌رود، اسم فقط وقتی کوتاه می‌شود که تکه خودش جا نشود */
  const ibF=v=>{v=toEn(String(v||'')).toUpperCase().replace(/[^A-Z0-9]/g,'');return /^IR\d{24}$/.test(v)?v.replace(/(.{4})(?=.)/g,'$1 '):''};
  const wdI=x=>{const f=S.wdi&&x&&x.i?ibF(x.i):'';return f?`به شبای <bdi class="wib" dir="ltr">${f}</bdi>`:''};
  const wPk=P=>{const out=[];let cu='';for(const [t,j] of P){if(!t)continue;if(!cu){cu=t;continue}const c2=cu+(j||' ')+t;if(wFit(c2))cu=c2;else{out.push(cu);cu='<span class="wsp"></span>'+t}}if(cu)out.push(cu);return out};
  let WL=[];if(WS0.length===1){const x=WS0[0];WL=wPk([[wdHf(x,h=>`${DIA}مبلغ ${wdA(x.a)} ${h}`)],[wdI(x),' '],[wdD(x),' '],[`پس از این واریز، ${wdE}`,'<s>·</s>']])}
  else if(WS0.length){const L3=WS0.length>3?WS0.slice(0,2):WS0,RS=WS0.slice(L3.length);/* v109.1: یک خط برای هر حساب (مبلغ · حساب · روز)؛ وقتی همه یک روزند، روز فقط یک‌بار در خط آخر */const sd=WS0.every(x=>x.d===WS0[0].d);
    WL=[];L3.forEach((x,i)=>WL.push(...wPk([[wdHf(x,h=>`${i?'<span class="wsp"></span>':DIA}${i?'و ':'واریزهای در راه: '}${wdA(x.a)} ${h}`)],[wdI(x),' '],[sd?'':wdD(x),' ']])));
    if(RS.length){const lz=RS[RS.length-1],Dz=lz.d?dates(lz.d):null;WL.push(`<span class="wsp"></span>و ${wdA(RS.reduce((s,x)=>s+x.a,0))} در ${toFa(RS.length)} نوبت دیگر${Dz?` تا <b>${esc(Dz.fa)}</b>`:''}`)}
    WL.push(`<span class="wsp"></span>جمع ${wdA(WST)}${sd&&!RS.length?' '+wdD(WS0[0]):''}<s>·</s>پس از این واریزها، ${wdE}`)}
  /* v106.4 (صاحب اپ): زیر واریزی‌های در راه، شماره پیگیری واریزی‌ها و رسید (تنظیمات فاکتور › حساب مشتری؛ خالی = چاپ نمی‌شود) */
  /* v117.8 (صاحب اپ: «بنویسم از ساعت ۱۲ ظهر به بعد؛ این قسمت‌ها در تنظیمات فاکتور قابل تنظیم باشد»): متن ابتدای جمله (wdx) و ساعت تماس (wdh) از تنظیمات؛
     جمله بلند (با ساعت) در دو خط: «… با شماره N» / «ساعت … تماس بگیرید» */
  if(WL.length&&S.wdt){const a=`${esc(S.wdx||WDTX)} با شماره <b class="wa">${telH(S.wdt)}</b>`,b=`${S.wdh?esc(toFa(S.wdh))+' ':''}تماس بگیرید`;
    if(wFit(a+' '+b))WL.push(`<span class="wsp"></span>${a} ${b}`);else WL.push(`<span class="wsp"></span>${a}`,`<span class="wsp"></span>${b}`)}
  /* v126.7 «امانت نزد مغازه» (15zz-zzzz-zsg): کالای فروخته‌ای که مشتری نبرد — یک جمله زیر حساب مشتری؛ تکه‌ها مثل خط واریزی در خط‌ها چیده می‌شوند */
  {const AM=[];its.forEach(it=>{if(amnOn(it))AM.push({o:it,K:'it'})});xs.forEach(x=>{if(amnOn(x)&&amnOk(x,'xr'))AM.push({o:x,K:'xr'})});
    if(AM.length){const S=amnSum(AM),P=AM.length>4?[[`${DIA}<b>امانت نزد مغازه:</b> ${toFa(AM.length)} قلم از کالاهای این فاکتور (کنارشان «امانت نزد مغازه» نوشته شده)`,' ']]:AM.map((z,j)=>[`${j?'':DIA+'<b>امانت نزد مغازه:</b> '}${esc(amnNm(z.o,z.K))} <b class="wa">${amnQ(z.o,z.K)}</b>${j<AM.length-1?'،':''}`,' ']);
      if(AM.length>1)P.push([`جمع <b class="wa">${esc(amnSumTx(S))}</b>`,' · ']);P.push([AM.length>1?'این کالاها فروخته شد و تا تسویه حساب نزد مغازه امانت ماند':'این کالا فروخته شد و تا تسویه حساب نزد مغازه امانت ماند',' · ']);WL.push(...wPk(P))}}
  // v130.2 خواسته صاحب اپ: چاپ نوبت ثبت‌شده همان سند
  if(t.collectDay)WL.unshift(DIA+'<b>'+esc(cashDesc(t))+'</b>');
  const delivery=t.delivery||(c.goldPickup&&pickupMatches(c,t)&&P.G+d.g>0?c.goldPickup:null);
  if(delivery?.day)WL.push(...wPk([[DIA+'تاریخ تحویل آبشده <b>'+esc(pickupText(delivery))+'</b>'],...pickupNote(S).split(/\s+/).map((w,i)=>[esc(w),i?' ':' · '])]));
  const WLH=4,WDH=WL.length?+(WL.length*WLH+1.6).toFixed(1):0,WDS=WL.length?`<div class="wds">${WL.map(l=>`<div class="wl">${l}</div>`).join('')}</div>`:'',HB0=ACH+LGH+WDH;
  /* v112.4 نوار عکس‌ها: فقط در برگه آخر، زیر حساب مشتری؛ تا ۶ عکس در یک ردیف (بیشتر = ۵ عکس + «n عکس دیگر»)؛ جدول، نه flex */
  /* v113.5 تیک «با عکس» در پیش‌نمایش چاپ: خاموش = همین فاکتور بدون نوار عکس (تعداد عکس‌ها در توضیح html می‌ماند تا تیک دیده شود) */
  const PHA=PHL.length;if(INVNOPH)PHL.length=0;
  const PHN=PHL.length,PHC=PHN>6?PHL.slice(0,5):PHL,PHH=PHN?26.6:0;let HB=HB0;const PHS0=
    !PHN?'':`<div class="phs"><div class="pht0">${phTtl(PHL)}</div><table class="pht" style="width:${(PHC.length+(PHN>6?1:0))*29}mm"><tr>${PHC.map(r=>`<td><div class="im" style="background-image:url(${r.im})"></div><div class="cp"><b>${r.w}</b> ${r.n}</div></td>`).join('')}${PHN>6?`<td class="mo"><div class="im"></div><div class="cp"><b>${toFa(PHN-5)}</b> عکس دیگر</div></td>`:''}</tr></table></div>`;let PHS=PHS0;
  const LGD=!LGH?'':!KD.some(K=>RJ.some(j=>K.v[j]))?'<div class="lgd"></div>':`<div class="lgd"><em class="vd">${WR[1]}</em> یعنی مشتری به مطلا بدهکار است<s>·</s><em class="vc">${WR[2]}</em> یعنی ${S.wr==='c'?'مشتری از مطلا طلبکار است':'مطلا به مشتری بدهکار است'}</div>`;
  /* ---- اندازه تکه‌های برگه: سربرگ کوتاه‌تر وقتی نه لوگو هست نه خوشنویسی؛ پانویس به اندازه چیزهایی که روشن است؛ هر چه آزاد شود به قاب ردیف‌ها می‌رسد ---- */
  // v135.7 خواسته صاحب اپ، مشخصات ذخیره‌نشده فقط به پیش‌نمایش پاس داده می‌شود
  const shop=o.shop||(cfgRec()||{}).shop||{},shopL=[[shop.nm],[shop.ad],[shop.tel&&telL(shop.tel).join('، '),2],[shop.ig,1]].map(([v,l])=>[clean(v||''),l]).filter(x=>x[0]).map(([v,l])=>l===2?telH(v):l?'<bdi dir="ltr">'+esc(v)+'</bdi>':esc(v)).join('<s>·</s>');
  const calOK=S.cal&&TTL.length>0&&TTL.every(w=>INVCAL[w]),HDH=S.lp!=='n'||calOK?17:13.4,FTH=S.th?10.4:S.sgc||S.sgs||S.shp?5.6:0,NL=S.note?(tw(S.note)*.74>176?2:1):0,NTH=NL?NL*3.4+.8:0,/* v97.5: کاغذ ۲۱×۱۴ سانت (دسته‌فاکتور) — همان برگه، ۸ میلی‌متر کوتاه‌تر؛ فقط جای ردیف‌ها کم می‌شود */XH=S.paper==='b14'?8:0,ZN=+(117.2-XH-HDH-(FTH?1.2+FTH:0)-NTH).toFixed(2);
  /* ---- چیدن برگه‌ها: نوار و اولین ردیفش از هم جدا نمی‌شوند؛ ردیف آخر باید با «حساب مشتری» در یک برگه جا شود ---- */
  const LNS=[];let rn=0;GM.forEach(([k,cap])=>{GR[k].forEach((r,i)=>LNS.push({r,i:caps?i:rn++,gi:i,cap:caps?cap:'',pre:!caps&&GM.length>1&&r.py?r.py+' · ':''}));if(S.sum&&'sbiouv'.includes(k)&&(GR[k].filter(y=>y.av).length>1||('uv'.includes(k)&&GR[k].filter(y=>y.g7).length>1)))LNS.push({smk:k,lab:{s:'فروش',b:bW,i:'دریافت',o:'پرداخت',u:'تحویل '+kdL('u'),v:'دریافت '+kdL('v')}[k],cap:caps?cap:''})});
  /* v92.2: اگر سند فقط کمی از یک برگه بیشتر است (تا حدود ۱۴٪)، ردیف‌ها و نوارها کمی کوتاه‌تر می‌شوند تا همه‌چیز در همان یک برگه بماند —
     به‌جای برگه دومی که فقط «جمع» و «حساب مشتری» دارد. قلم‌ها عوض نمی‌شوند؛ کف ارتفاع ردیف همان کمینه خوانا است */
  {const meas=()=>{let h=HEADH,lc='';for(const L of LNS){if(L.smk){h+=SMH;continue}if(L.cap&&L.cap!==lc){h+=CAPH;lc=L.cap}h+=rhOf(L.r)}return h};const room=ZN-.4-HB,t0=meas();
    if(t0>room+.01&&t0-HEADH>0){const q=(room-HEADH)/(t0-HEADH);if(q>=.86){const fl=v=>Math.floor(v*q*10)/10,mn=+(4.6*Math.max(1,fz)).toFixed(1),r0=RH,r2=RH2,c0=CAPH,s0=SMH;
      RH=Math.max(mn,fl(RH));RH2=Math.max(+(mn*1.3).toFixed(1),fl(RH2));CAPH=Math.max(3.9,fl(CAPH));SMH=+(RH+.8).toFixed(1);if(meas()>room+.01){RH=r0;RH2=r2;CAPH=c0;SMH=s0}}}}
  const pagin=()=>{const SH=[];let cur={H:[],h:HEADH},lastCap='';
  /* v107.6 (صاحب اپ: «برگه اول باید تا انتهای صفحه برود و لیست را پر کند، بعد برود صفحه بعد»): ردیف‌ها برگه را تا پایین پر می‌کنند؛
     اگر «حساب مشتری» دیگر جا نشد، تنها به برگه بعد می‌رود (پیش‌تر ردیف آخر را هم با خودش می‌برد و برگه اول نیمه‌خالی می‌ماند) */
  LNS.forEach((L,k)=>{if(L.smk){const room=ZN-.4;if(cur.H.length&&cur.h+SMH>room+.01){SH.push(cur);cur={H:[],h:HEADH};lastCap=''}cur.H.push(smR(L.smk,L.lab));cur.h+=SMH;return}
    const rh=rhOf(L.r),need=(L.cap&&L.cap!==lastCap?CAPH:0)+rh,room=ZN-.4;
    if(cur.H.length&&cur.h+need>room+.01){SH.push(cur);cur={H:[],h:HEADH};lastCap=''}
    if(L.cap&&L.cap!==lastCap){cur.H.push(capR(L.cap+(L.gi?' (ادامه)':'')));cur.h+=CAPH;lastCap=L.cap}
    cur.H.push(row(L.r,L.i,L.pre));cur.h+=rh});
  if(cur.h+HB>ZN-.4+.01&&cur.H.length){SH.push(cur);cur={H:[],h:HEADH}}
  SH.push(cur);return SH};let SH=pagin();
  /* v112.4: نوار عکس‌ها اول در جای خالی پایین قاب ردیف‌های یک برگه می‌نشیند (همان قاب، بی برگه اضافه)؛ اگر هیچ برگه‌ای جا نداشت،
     زیر «حساب مشتری» برگه آخر می‌آید و برگه‌بندی با این ارتفاع دوباره انجام می‌شود */
  const flOf=(s,si,n)=>(si===n-1?ZN-LGH-WDH-ACH:ZN)-.4-s.h;let PHI=-1;
  if(PHN){PHI=SH.findIndex((s,si)=>(si<SH.length-1||s.H.length||SH.length===1)&&flOf(s,si,SH.length)>=PHH+.6);if(PHI<0){HB=HB0+PHH;SH=pagin();PHI=SH.findIndex((s,si)=>si<SH.length-1&&flOf(s,si,SH.length)>=PHH+.6)}if(PHI>=0)PHS=''}
  const PHT=PHN&&PHI>=0?`<div class="phi" style="height:${PHH}mm">${PHS0}</div>`:'',PHB=PHI<0?PHH:0;
  const NP=SH.length;
  /* ---- سربرگ و نوار مشتری ---- */
  const ttlH=calOK?Math.min(16,+(16*(S.lp==='r'?62:68)/invCalW(TTL,16,TTL[0]==='صورت'?110:230)).toFixed(2)):0;
  const TT=calOK?invCal(TTL,ttlH,TTL[0]==='صورت'?110:230):`<b class="tp${TTL.join(' ').length>14?' sm':''}">${esc(TTL.join(' '))}</b>`,LG=S.lp==='n'?'':'<span class="lg" role="img" aria-label="طلای مطلا"></span>',cn=S.cn&&typeof cnOf==='function'?cnOf(c,t):null;
  const CUN=invCustomerName(c),cuX=[S.cno&&c.cno?`<span class="ph">شماره ${toFa(c.cno)}</span>`:'',S.ph&&c.phone?`<span class="ph">${telH(c.phone)}</span>`:'',S.nid&&c.nid?`<span class="ph">کد ملی <bdi dir="ltr">${esc(toFa(c.nid))}</bdi></span>`:''].join('');
  /* v128.5 خواسته صاحب اپ: نرخ سربرگ مستقل از ستون فی هر گرم */ const G18=!!S.g18,RT=(t.rate||eOwn||saleQuotes)&&(S.mz||G18)?`<div class="f rt">${G18?`<small>هر گرم ۱۸ عیار</small><b>${fmt(eG18)}</b>`:''}${S.mz?`<small${G18?' class="s2"':''}>${eOwn||saleQuotes&&its.some(i=>+i.mz>0)?'مظنه':'مظنه روز'}</small><b>${fmt(eMz)}</b>`:''}</div>`:'';
  const cuAv=184-13-(S.cno&&c.cno?17:0)-(S.ph&&c.phone?27:0)-(S.nid&&c.nid?34:0)-(RT?(S.mz?41:0)+(G18?46:0)+6:0),cuW=tw(CUN)*1.22,cuC=cuW<=cuAv?'':cuW*.87<=cuAv?' class="l1"':' class="l2"';
  const CP=S.paper==='a42'||S.copy?['نسخه مشتری','نسخه فروشگاه']:[''];
  const pg=(s,si,cp)=>{const last=si===NP-1;let HT=last?ZN-LGH-WDH-PHB:ZN,FL=HT-.4-s.h-(last?ACH:0)-(si===PHI?PHH:0);if(S.fill==='r'){const n=Math.max(0,Math.floor((FL+.01)/RH));HT-=Math.max(0,FL-n*RH);FL=n*RH}else if(FL<3){HT-=Math.max(0,FL);FL=0}
    const sub=[NP>1?`برگه ${toFa(si+1)} از ${toFa(NP)}`:'',cp,cn?`سند ${toFa(cn)} مشتری`:''].filter(Boolean).join(' · ');
    return `<div class="pg"><div class="f1"><div class="f2"><div class="f3">
<div class="hd${S.lp==='r'?' lr':''}">${S.lp==='r'?LG:''}<div class="ttl">${TT}</div>${S.lp==='c'?LG:''}<div class="mt"><div class="mr"><small>شماره</small><b>${toFa(t.no)}</b>${(()=>{const a=t.at0||t.at,d=a?new Date(a):null;return d&&!isNaN(d)?`<i class="tm">ساعت ${hm(d)}</i>`:''})()}</div><div class="mr"><small>تاریخ</small><b>${esc((S.wd&&D.wd?D.wd+' ':'')+D.fa)}</b></div>${sub?`<span class="pgn">${sub}</span>`:''}</div></div>
<div class="cu"><div class="f"><small>مشتری</small><b${cuC}>${esc(CUN)}</b>${cuX}</div>${RT}</div>
<div class="zn">${last&&!s.H.length&&NP>1?'':`<div class="tb" style="height:${(HT-(last?ACH:0)).toFixed(2)}mm">${headR}${s.H.join('')}${fillR(FL)}${si===PHI?PHT:''}</div>`}${last&&AC?`<div class="acw">${AC}</div>`:''}${last?WDS+LGD+PHS:''}</div>
${NL?`<div class="nt${NL>1?' n2':''}">${esc(S.note)}</div>`:''}${FTH?`<div class="ft">${last&&S.sgc?`<div class="sg">امضای مشتری</div>`:'<div class="sg0"></div>'}<div class="mid">${last?(S.th?invCal(['با','سپاس','از','اعتماد','شما'],7.4,200,1):''):`<span class="nx">ادامه در برگه بعد</span>`}${S.shp?`<small>${shopL||'طلا و جواهر مطلا'}</small>`:''}</div>${last&&S.sgs?`<div class="sg">مهر و امضای فروشنده${S.by&&t.by?' · '+esc(t.by):''}</div>`:'<div class="sg0"></div>'}</div>`:''}
</div></div></div></div>`};
  let body=S.paper==='a42'?SH.map((s,si)=>`<section class="sht">${pg(s,si,CP[0])}${pg(s,si,CP[1])}</section>`).join(''):CP.map(cp=>SH.map((s,si)=>`<section class="sht">${pg(s,si,cp)}</section>`).join('')).join('');
  let css=`*{box-sizing:border-box}html,body{margin:0;padding:0;-webkit-text-size-adjust:none;text-size-adjust:none}
body{font-family:Vazirmatn,Tahoma,sans-serif;font-weight:500;color:${C.ink};font-size:8.4pt;font-weight:400;line-height:1.3;direction:rtl;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-feature-settings:"tnum"}
u,em,i,s{text-decoration:none;font-style:normal}
.pg{width:210mm;height:${S.paper==='a42'?148.5:148-XH}mm;padding:5mm;background:${C.pa};overflow:hidden}.pg+.pg{border-top:.25mm dashed ${C.h2}}
.f1{height:${138-XH}mm;border:.2mm solid ${S.frame==='n'?'transparent':C.ln};padding:.35mm}.f2{height:${+(136.9-XH).toFixed(1)}mm;border:.65mm solid ${S.frame==='g'?C.gd:'transparent'};padding:.35mm}.f3{height:${+(134.9-XH).toFixed(1)}mm;border:.2mm solid ${S.frame==='g'?C.ln:'transparent'};padding:2.6mm 5.25mm 0;overflow:hidden}
.hd{height:${HDH}mm;display:flex;align-items:center}.hd>div{flex:1 1 0;min-width:0}.hd .ttl{display:flex;align-items:center}.hd.lr .ttl{justify-content:center}.cal{display:block;flex:none;fill:${C.ink}}
.hd .tp{font-size:${HDH<17?15:19}pt;font-weight:800;white-space:nowrap;line-height:1.2}.hd .tp.sm{font-size:${HDH<17?12.5:14.5}pt}
.hd .lg{flex:0 0 37mm;height:15.6mm;background:url(logo-stamp.png) center/contain no-repeat}.hd.lr .lg{flex:0 0 36mm;background-position:right center}.hd.lr .mt{flex:0 0 47mm}.hd.lr .ttl{padding-inline-start:11mm}
.hd .mt{display:flex;flex-direction:column;align-items:flex-end}.mr{width:47mm;height:${HDH<17?5:6.1}mm;display:flex;align-items:baseline;border-bottom:.22mm solid ${C.h2};padding:0 .8mm}.mr+.mr{margin-top:${HDH<17?.2:.5}mm}.mr small{flex:none;font-size:6.6pt;font-weight:700;color:${C.gl}}.mr b{flex:1;text-align:center;font-size:${HDH<17?9:10}pt;font-weight:700;line-height:${HDH<17?4.6:5.6}mm;white-space:nowrap}.mr i.tm{flex:none;font-style:normal;font-size:6.6pt;font-weight:700;color:${C.gl};white-space:nowrap}/* v104.0: ساعت ثبت سند کنار شماره */.pgn{font-size:${HDH<17?5.4:6}pt;color:${C.mu};line-height:${HDH<17?2.1:2.8}mm;margin-top:.3mm;white-space:nowrap}
.cu{height:8.6mm;margin-top:1.4mm;display:flex;align-items:center;justify-content:space-between;border-top:.35mm solid ${C.gd};border-bottom:.35mm solid ${C.gd};padding:0 1mm}
.cu .f{display:flex;align-items:baseline;min-width:0;overflow:hidden}.cu small{flex:none;font-size:6.6pt;font-weight:700;color:${C.gl};margin-inline-end:2.5mm}.cu b{font-size:10.4pt;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cu b.l1{font-size:9pt}.cu b.l2{font-size:7.8pt}.cu .ph{flex:none;font-size:8.2pt;color:${C.t2};margin-inline-start:3mm;white-space:nowrap}
.cu .rt{flex:none;margin-inline-start:4mm;white-space:nowrap}.cu .rt b{font-size:9.2pt}.cu .rt .s2{margin-inline-start:4mm}
.zn{height:${ZN}mm;margin-top:2.2mm}.tb{border:.3mm solid ${C.ln};overflow:hidden}
.r{display:flex;height:${RH}mm;border-bottom:.22mm solid ${C.hr};font-size:${z(8.4)}pt}.r>span{flex:none;padding:0 1.5mm;line-height:${+(RH-.2).toFixed(2)}mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;border-inline-start:.22mm solid ${C.hr}}.r>span:first-child{border-inline-start:0}
.r .k{width:${KW}mm;color:${C.mu};font-size:${z(7.4)}pt}.r .nm{flex:1 1 0;min-width:0;text-align:right}.r .nm b{font-weight:700;font-size:${z(8.8)}pt}.r .nm i{font-size:${z(6.6)}pt;color:${C.mu};margin-inline-start:2mm}.r .nm i em{font-weight:700}
.r .am{width:${AMW}mm;text-align:right;font-weight:700;font-size:${z(8.9)}pt}.r .c7{font-weight:700;font-size:${z(8.9)}pt${G7A?';text-align:right':''}}.r .am.dl{font-size:${z(7.2)}pt;font-weight:700;color:${C.t2}}.r u{font-size:${z(6.4)}pt;color:${C.mu};margin-inline-start:.6mm}
.r.t2{height:${RH2}mm}.r.t2>span{line-height:${+(RH2-.2).toFixed(2)}mm}.r.t2>span.d{display:flex;flex-direction:column;justify-content:center;align-items:center;line-height:1.22}.r.t2>span.d b{font-weight:400;max-width:100%;overflow:hidden;text-overflow:ellipsis}.r.t2>span.d i{font-size:${z(6.5)}pt;color:${C.mu};max-width:100%;overflow:hidden;text-overflow:ellipsis}
${[2,3,4].map(n=>`.r.x${n}{height:${+(RH2+(n-1)*XLH()).toFixed(2)}mm}.r.x${n}>span{line-height:${+(RH2+(n-1)*XLH()-.2).toFixed(2)}mm}.r.x${n}>span.nm.d i{-webkit-line-clamp:${n}}`).join('')}.r.t3>span.nm.d i{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;line-height:1.18;overflow:hidden}.r.t2>span.nm.wn b{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.2}.r.t2>span.nm.wn{line-height:1.2!important;vertical-align:middle}.r.t2>span.nm.d{align-items:flex-start}.r.t2>span.nm.d b{font-weight:700}.r.t2>span.nm.d i{margin:0}
.r.noteWrap>span.nm b,.r.noteWrap>span.nm i{display:block;white-space:normal;overflow-wrap:anywhere;-webkit-line-clamp:unset;line-height:1.2}
.r.h{height:${HEADH}mm;border-bottom:.6mm solid ${C.gd}}.r.h>span{font-size:${z(6.6)}pt;font-weight:700;color:${C.gl};line-height:${+(HEADH-.5).toFixed(2)}mm}.r.h .k{color:${C.gl};font-size:${z(6.6)}pt}
.r.cp{height:${CAPH}mm;background:${C.ti}}.r.cp>span{line-height:${+(CAPH-.2).toFixed(2)}mm;border:0}.r.cp .ct{flex:1 1 0;min-width:0;text-align:right;font-size:${z(7)}pt;font-weight:700}.r.cp .cs{font-size:${z(6.2)}pt;font-weight:700;color:${C.mu};padding:0}.r.cp .am{font-size:${z(8.3)}pt;color:${C.gl}}
.dia{display:inline-block;vertical-align:middle;margin-inline-end:1.6mm;margin-top:-.4mm;fill:${C.gd}}
.r.fl{border-bottom:0}
.r.sm{height:${SMH}mm;border:solid transparent;border-width:.3mm .6mm .5mm;border-radius:1.8mm;background:${C.ti};background-clip:padding-box;box-shadow:inset 0 0 0 .3mm ${C.gd};box-sizing:border-box}.r.sm>span{line-height:${+(SMH-.8).toFixed(2)}mm;height:${+(SMH-.8).toFixed(2)}mm;border-color:transparent;font-weight:700}.r.sm .nm b{color:${C.gl};font-size:${z(8)}pt}.r.sm .am{font-size:${z(8.9)}pt;font-weight:800;width:${+(AMW-.6).toFixed(2)}mm}.r.sm .k{width:${+(KW-.6).toFixed(2)}mm}.r.sm u{font-weight:500}
.r .am{font-variant-numeric:tabular-nums}.r>span{font-variant-numeric:tabular-nums}
.acw{margin-top:${ACG}mm;border:.3mm solid ${C.ln};overflow:hidden}.ac>.a:first-child{border-top:0}.a{display:flex;border-top:.22mm solid ${C.hr};font-size:${za(8.4)}pt}.a>span{flex:none;padding:0 1.5mm;white-space:nowrap;overflow:hidden;border-inline-start:.22mm solid ${C.hr}}.a>span:first-child{border-inline-start:0}
.a .al{flex:1 1 0;min-width:0;text-align:right;text-overflow:ellipsis}.a .al b{font-size:${za(8.4)}pt;font-weight:700}.ac:not(.tp) .a .al b{display:inline-block;min-width:${za(31)}mm}.a .al i{font-size:${za(6.4)}pt;color:${C.mu};margin-inline-start:2.6mm}.a .al u{font-size:${za(6.2)}pt;font-weight:700;color:${C.mu};margin-inline-start:.8mm}
.a.ah{height:${AH}mm;border-top:.3mm solid ${C.ln};border-bottom:.6mm solid ${C.gd}}.a.ah>span{font-size:${za(6.6)}pt;font-weight:700;color:${C.gl};line-height:${+(AH-.75).toFixed(2)}mm;text-align:center}.a.ah .al{font-size:${za(7)}pt;color:${C.ink};text-align:right}.a.ah u{font-size:${za(6)}pt;font-weight:700;color:${C.mu};margin-inline-start:.6mm}.a.ah+.a{border-top:0}
.a.ar{height:${AR}mm}.a.ar .al{line-height:${+(AR-.2).toFixed(2)}mm}
.a .av{display:flex;align-items:center;justify-content:center}.a .av.g7{justify-content:flex-end}.a .av.c{justify-content:center}.a .av em{flex:0 0 ${SB}mm;text-align:left;font-size:${za(6.6)}pt;font-weight:700;margin-inline-end:${GP}mm}.a .av b{flex:none;text-align:right;font-size:${za(8.9)}pt;font-weight:700;line-height:1}.a .av b.z{font-weight:500;color:${C.h2}}.a .av em.st{flex:none;margin:0;font-size:${za(7.6)}pt}
.a.af{height:${AF}mm;background:${C.ti};border-top:.6mm solid ${C.gd}}.a.af .al{line-height:${+(AF-.5).toFixed(2)}mm}.a.af .al b{font-size:${za(9.6)}pt;font-weight:800}.a.af .av em{font-size:${za(7.4)}pt;font-weight:800}.a.af .av b{font-size:${+FPA.toFixed(2)}pt;font-weight:800}.a.af .av em.st{font-size:${za(9)}pt}
.ac.tp .ah .fn{color:${C.ink}}.ac.tp .av.fn{background:${C.ti}}.ac.tp .av.fn b{font-size:${za(9.8)}pt;font-weight:800}.ac.tp .av.fn em{font-weight:800}
/* v115.9 (صاحب اپ با نمونه فاکتور کاغذی: «ردیف جمع و مانده‌ها پررنگ‌تر و متفاوت چاپ شود»): ردیف جمع گروه و ردیف‌های حساب مشتری
   نوار سایه‌دار با نوشته سیاه‌تر و پررنگ‌تر؛ مانده نهایی تیره‌ترین نوار. اندازه‌ها عوض نمی‌شود */
.r.sm{background:${C.ts};box-shadow:inset 0 0 0 .4mm ${C.ln}}.r.sm .nm b{color:${C.ink};font-weight:900}.r.sm .am{font-weight:900}.r.sm .k,.r.sm .c7{font-weight:900}
.a.ar{background:${C.ti}}.a.ar .al b{font-weight:900;color:${C.ink}}.a.ar .av b{font-weight:800}
.a.af{background:${C.ts};border-top:.7mm solid ${C.ln}}.a.af .al b{font-weight:900;color:${C.ink}}.a.af .av b{font-weight:900}
.ac.tp .av.fn{background:${C.ts}}.ac.tp .av.fn b{font-weight:900}.ac.tp .a.ar .al b{font-weight:900}
.phs{height:${PHH}mm;padding-top:1.4mm;overflow:hidden}.phi{border-top:.22mm solid ${C.hr};padding:0 1.4mm}.phi .phs{height:${+(PHH-.3).toFixed(2)}mm;padding-top:1mm}.pht0{height:3.6mm;line-height:3.6mm;font-size:7pt;font-weight:800;color:${C.gl};white-space:nowrap}
.pht{table-layout:fixed;border-collapse:separate;border-spacing:0;margin-top:.6mm}.pht td{width:29mm;padding:0 0 0 1.4mm;vertical-align:top}.pht .im{height:16.8mm;border:.3mm solid ${C.ln};border-bottom:0;border-radius:1.6mm 1.6mm 0 0;background:${C.ti} center/cover no-repeat}
.pht .cp{height:3.6mm;line-height:3.4mm;border:.3mm solid ${C.ln};border-top:.3mm solid ${C.gd};border-radius:0 0 1.6mm 1.6mm;padding:0 .8mm;font-size:5.8pt;color:${C.t2};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}.pht .cp b{font-weight:800;color:${C.ink}}.pht .mo .im{background:${C.ti}}
.wds{height:${WDH}mm;padding:.9mm 1mm 0;overflow:hidden}.wl{height:${WLH}mm;line-height:${WLH}mm;font-size:7.6pt;font-weight:600;color:${C.t2};white-space:nowrap;overflow:hidden}.wl b{font-weight:800;color:${C.ink}}.wl b.wa{font-size:8.6pt}.wl .wib{font-weight:800;color:${C.ink};font-size:8pt;letter-spacing:.15pt;unicode-bidi:isolate;direction:ltr}.wl i{font-style:normal;font-size:6.6pt;color:${C.mu}}.wl em{font-style:normal;font-weight:800}.wl s{text-decoration:none;margin:0 2mm;color:${C.gd}}.wl .wsp{display:inline-block;width:3.3mm}
.lgd{height:3.6mm;line-height:4mm;font-size:6.3pt;color:${C.t2};white-space:nowrap;overflow:hidden;padding:0 1mm}.lgd em{font-weight:700}.lgd s{margin:0 2mm;color:${C.gd}}
.r .am .sdw,.r .c7 .sdw{font-style:normal;font-weight:700;font-size:${z(6.2)}pt}.r .am .sdw{float:left;margin-inline-start:.8mm;margin-top:${z(.75)}mm;line-height:1}.vd{color:${C.rd}}.vc{color:${C.bl}}.vz{color:${C.gn}}
.nt{height:4.2mm;margin-top:0;padding:.6mm 1mm 0;font-size:6.8pt;line-height:3.4mm;color:${C.t2};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nt.n2{height:7.6mm;white-space:normal}
.ft{height:${FTH}mm;margin-top:1.2mm;display:flex;align-items:flex-end;justify-content:space-between}.sg,.sg0{flex:0 0 46mm;height:3.7mm}.sg{border-top:.22mm solid ${C.mu};text-align:center;font-size:6.4pt;color:${C.mu};line-height:3.5mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ft .mid{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}.ft .mid .cal{fill:${C.gl}}.ft .mid small{font-size:6pt;color:${C.mu};line-height:2.8mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.ft .mid small s{margin:0 1.6mm;color:${C.gd}}.ft .nx{font-size:7pt;font-weight:700;color:${C.gl};line-height:${FTH>6?5:2.8}mm}`;
  /* v97.7 (چاپ صاحب اپ از آیفون: خانه‌های بعد از «شرح» یک ردیف پایین‌تر افتاده بودند — موتور PDF گوشی (SVG foreignObject در WebKit) ردیف‌های flex را
     مثل مرورگر نمی‌چیند). ردیف‌های جدول و «حساب مشتری» دیگر flex نیستند: هر ردیف یک جدول با چیدمان ثابت است (display:table / table-cell)، همان ساختاری که
     گزارش‌ها با آن روی همان گوشی درست چاپ می‌شوند. نشانه‌گذاری و اندازه‌ها همان است. */
  css+=`
.r,.a{display:table;table-layout:fixed;width:100%;border-collapse:separate;border-spacing:0}
.r>span,.a>span{display:table-cell;vertical-align:middle;box-sizing:border-box;line-height:1.15!important}
.r .nm,.r.cp .ct,.a .al{width:auto}
.r.t2>span.d{display:table-cell;text-align:center}.r.t2>span.d b,.r.t2>span.d i{display:block}.r.t2>span.nm.d{text-align:right}
.r.cp .cs{width:1%;white-space:nowrap}
.a .av{display:table-cell;text-align:center;white-space:nowrap}.a .av.g7{text-align:left}.a .av.c{text-align:center}
.a .av em{display:inline-block;width:${SB}mm;vertical-align:middle}.a .av b{display:inline-block;vertical-align:middle}.a .av em.st{width:auto}`;
  /* v121.4 (صاحب اپ با عکس فاکتور: «مانده قبلی، این فاکتور و مانده نهایی وسط در وسط کادر باشد؛ به بالا نزدیک است»).
     ریشه: خانه‌ها line-height:1.15 با قلم ۸٫۴ داشتند و عدد (قلم بزرگ‌تر، line-height:1) و کلمه طرف هر کدام middle بودند؛ جعبه خطی که وسط می‌نشست
     جعبه قلم بود نه جوهر رقم، و رقم‌های فارسی وزیرمتن فقط بالای خط پایه‌اند (پایین ندارند) — پس عدد ~۰٫۵ میلی‌متر بالای وسط می‌افتاد.
     حالا جعبه خط هر خانه دقیقاً ۱em قلم همان عدد است (قلم خانه = قلم عدد، line-height:1)، پس خط پایه = وسط خانه + vBL
     و هر جزء با position:relative به اندازه حساب‌شده جابه‌جا می‌شود تا وسط جوهرش وسط خانه باشد:
     رقم‌ها ۰٫۳۱۵em بالای خط پایه، کلمه‌ها (بدهکاریم/طلبکاریم) ۰٫۱۹em، برچسب‌ها و توضیح‌ها ۰٫۲۵em، «تسویه» ۰٫۱۸em، خط تیره «—» ۰٫۲۵em.
     موتور PDF گوشی متن را روی پیکسل CSS می‌چیند؛ دقت ≈ ±۰٫۱۳ میلی‌متر. */
  /* vBL: خط پایه چند em پایین‌تر از وسط جعبه ۱em است. وزیرمتن: صعود ۲۱۰۰ و نزول ۱۱۰۰ از ۲۰۴۸ = ۱٫۰۲۵۴ و ۰٫۵۳۷؛ کروم (موتور چاپ اندروید و PDF)
     صعود و نزول را به پیکسل گرد می‌کند و نیم‌فاصله منفی را رو به پایین — بدون این، اندازه‌ها بین ۰٫۱۷ تا ۰٫۲۵em می‌پرد (آزمون vc7). */
  const vBL=pt=>{const px=pt*4/3,a=Math.round(1.0254*px),d=Math.round(.537*px);return (a+Math.floor((px-a-d)/2)-px/2)/px},
    vS=(fb,fe,c)=>+((c*fe-vBL(fb)*fb)*.3528).toFixed(3)/* جابه‌جایی (mm) جزئی با قلم fe و وسط جوهر c em بالای خط پایه، در خانه‌ای با قلم fb */,
    vR=za(8.9),vT=za(9.8),vL=za(8.4),vLF=za(9.6);
  const vCell=(sel,fb,fe,fst)=>`${sel}{font-size:${fb}pt}${sel} b{top:${vS(fb,fb,.315)}mm}${sel} b.z{top:${vS(fb,fb,.25)}mm}${sel} em{top:${vS(fb,fe,.19)}mm}${sel} em.st{top:${vS(fb,fst,.18)}mm}`;
  css+=`
.a.ar td.av,.a.af td.av,.a.ar td.al,.a.af td.al{line-height:1!important}
.a .av em,.a .av b{vertical-align:baseline;position:relative;line-height:1}
${vCell('.a.ar .av',vR,za(6.6),za(7.6))}
${vCell('.a.af .av',+FPA.toFixed(2),za(7.4),za(9))}
${vCell('.ac.tp .a.ar .av.fn',vT,za(6.6),za(7.6))}
.a .al b,.a .al i,.a .al u{position:relative}.a.af .al{font-size:${vLF}pt}
.a.ar .al b{top:${vS(vL,vL,.255)}mm}.a.ar .al i{top:${vS(vL,za(6.4),.25)}mm}.a.ar .al u{top:${vS(vL,za(6.2),.25)}mm}
.a.af .al b{top:${vS(vLF,vLF,.255)}mm}.a.af .al i{top:${vS(vLF,za(6.4),.25)}mm}.a.af .al u{top:${vS(vLF,za(6.2),.25)}mm}`;
  const A4=S.paper==='a4',K4=297/210,PW=A4?297:210,PH=S.paper==='a5'?148:S.paper==='b14'?140:A4?210:297;
  /* v99.3: «تنظیم جای چاپ» دیگر داخل خود برگه نیست (پیش‌نمایش و فایل PDF دست نمی‌خورد)؛ فقط هنگام چاپ روی همان دستگاه اعمال می‌شود (prCal). */
  /* v99.8 (عکس پیش‌نمایش چاپ اندروید صاحب اپ: باز خانه‌های بعد از «شرح» و بعد از عنوان «حساب مشتری» یک ردیف پایین‌تر افتاده بودند، یعنی موتور چاپ آن گوشی
     display:table روی div/span را هم مثل جدول نمی‌چیند). ردیف‌ها حالا جدول واقعی HTML هستند (table > tr > td) که هر موتوری درست می‌چیند؛ همان کلاس‌ها و اندازه‌ها. */
  css=css.replace(/>span/g,' td')+(transfers.length?havCSS:'')+invOxCSS(S);body=invTbl(body);
  const KT=A4?K4:1;
  if(KT!==1){css=invScale('<style>'+css+'</style>',KT).slice(7,-8);body=invScale(body,KT)}
  return `<!doctype html><!--phn:${PHA}--><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(invTitle(t))} · ${esc(cuName(c))}</title><style>@page{size:${S.paper==='a5'?'A5 landscape':S.paper==='b14'?'210mm 140mm':A4?'A4 landscape':'A4'};margin:0mm}
@font-face{font-family:Vazirmatn;font-weight:400;font-display:swap;src:url(fonts/Vazirmatn-Regular.woff2) format('woff2')}@font-face{font-family:Vazirmatn;font-weight:500;font-display:swap;src:url(fonts/Vazirmatn-Medium.woff2) format('woff2')}@font-face{font-family:Vazirmatn;font-weight:700;font-display:swap;src:url(fonts/Vazirmatn-Bold.woff2) format('woff2')}@font-face{font-family:Vazirmatn;font-weight:800;font-display:swap;src:url(fonts/Vazirmatn-ExtraBold.woff2) format('woff2')}
.sht{width:${PW}mm;height:${PH}mm;overflow:hidden;background:${C.pa};break-after:page;page-break-after:always}.sht:last-child{break-after:auto;page-break-after:auto}
@media print{.sht{margin:0}}
@media screen{html body{background:transparent!important;box-shadow:none!important;border-radius:0!important;min-height:0!important}html body .sht{margin:0 auto 14px;border-radius:4px;box-shadow:0 10px 34px rgba(16,33,58,.16),0 0 0 1px rgba(16,33,58,.06)}}
</style><style>${css}</style></head><body>${body}</body></html>`}
/* v128.6 خواسته صاحب اپ: تأیید کد سند ثبت‌شده پیش از چاپ */ ACT.invPrint=async()=>{const X=invGet();if(!X)return;try{const t=await confirmPrinted(X.c,X.t);await invImgLoad(t);
  const Y=invGet();if(Y&&Y.c.id==X.c.id&&Y.t.id==t.id&&Y.t.no==t.no)openPrint(()=>invDoc(Y.c,Y.t))}
  catch(e){toast(e.message,true)}};
/* v112.4 عکس‌های ردیف‌های خرید/دریافت طلا برای چاپ: پیش از ساختن فاکتور (همگام) خوانده و کوچک می‌شوند (حداکثر ۷۰۰ پیکسل، JPEG) تا PDF سبک بماند */
const INVIMG=new Map();
/* v113.5 (صاحب اپ: «تیک در چاپ فاکتور؛ پیش‌فرض با عکس، خاموش = بدون عکس»): فقط برای همین پیش‌نمایش؛ هر چاپ تازه دوباره با عکس شروع می‌شود */
let INVNOPH=0;
function pvPhBtn(html){const T=document.querySelector('#pv .pvt');if(!T)return;let b=T.querySelector('.pvph');const n=+((/<!--phn:(\d+)-->/.exec(String(html||''))||[])[1]||0);
  if(!b){T.insertAdjacentHTML('beforeend','<button class="pvph" data-act="pvPh" role="switch"><i></i><span>با عکس</span></button>');b=T.querySelector('.pvph')}
  b.hidden=!(n&&window.__pvh);b.classList.toggle('on',!INVNOPH);b.setAttribute('aria-checked',INVNOPH?'false':'true');b.querySelector('span').textContent=INVNOPH?'بدون عکس':'با عکس'}
ACT.pvPh=()=>{if(!window.__pvh)return;INVNOPH=INVNOPH?0:1;openPrint(window.__pvh,{ph:1})};
/* v116.2 (صاحب اپ: «تعداد چاپ فاکتور در همین صفحه پیش‌نمایش باشد»): «− ۱ نسخه +» کنار «با عکس»؛ فقط برای دکمه «چاپ» همین پیش‌نمایش
   (اشتراک و PDF همان یک نسخه می‌ماند). صفحه‌ها پشت سر هم تکرار می‌شوند (۱،۲،۱،۲)، پس در هر چاپگری یکسان کار می‌کند. هر پیش‌نمایش تازه = ۱ */
let PVCP=1;const PVCPM=20;
const pvCpRep=L=>{const n=Math.max(1,Math.min(PVCPM,PVCP|0));let o=[];for(let i=0;i<n;i++)o=o.concat(L);return o};
function pvCpBtn(html){const T=document.querySelector('#pv .pvt');if(!T)return;let b=T.querySelector('.pvcp');
  if(!b){T.insertAdjacentHTML('beforeend','<span class="pvcp" role="group" aria-label="تعداد نسخه چاپ"><button type="button" data-act="pvCp" data-d="1" aria-label="یک نسخه بیشتر">+</button><b></b><button type="button" data-act="pvCp" data-d="-1" aria-label="یک نسخه کمتر">−</button></span>');b=T.querySelector('.pvcp')}
  b.hidden=!html;b.querySelector('b').innerHTML=toFa(String(PVCP))+'<small>نسخه</small>';b.classList.toggle('on',PVCP>1);b.querySelectorAll('button')[1].disabled=PVCP<=1;b.querySelectorAll('button')[0].disabled=PVCP>=PVCPM}
/* v117.7: رفع — دکمه‌ها کار نمی‌کردند: دستگیره ACT داده‌های دکمه (dataset) را می‌گیرد نه خود دکمه؛ t.dataset خالی بود و خطا می‌داد */
ACT.pvCp=d=>{PVCP=Math.max(1,Math.min(PVCPM,PVCP+(+(d&&d.d)||0)));pvCpBtn(window.__pv||'x');try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}};
/* v113.4 عنوان نوار عکس‌ها از روی آن‌چه در آن هست: فروخته/تحویل‌داده، خریده/دریافتی */
function phTtl(L){const h=f=>L.some(r=>r.f===f),A=[h('s')&&'فروخته‌شده',h('o')&&'تحویل‌داده‌شده'].filter(Boolean),B=[h('b')&&'خریداری‌شده',h('r')&&'دریافتی'].filter(Boolean),j=a=>a.join(' و ');
  /* v126.8 عکس‌های امانت (f:'a') */if(!A.length&&!B.length)return 'عکس طلای امانت نزد مغازه';const am=h('a')?' و امانت نزد مغازه':'';
  return (!B.length?'عکس کالاهای '+j(A)+' به مشتری':!A.length?'عکس طلاهای '+j(B)+' از مشتری':'عکس کالاهای '+j(A)+' به مشتری و '+j(B)+' از مشتری')+am}
async function invImgLoad(t){if(!t)return;const K=[];[...(t.xr||[]),...(t.items||[])].forEach(x=>{if(x)xrPh(x).forEach(k=>{if(k&&!INVIMG.has(k)&&!K.includes(k))K.push(k)})});/* v126.8 عکس‌های امانت */amnPhK(t).forEach(k=>{if(!INVIMG.has(k)&&!K.includes(k))K.push(k)});
  await Promise.all(K.map(async k=>{try{const d=await imgGet(k);if(!d)return;const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=d});
    const sc=Math.min(1,700/Math.max(im.naturalWidth||1,im.naturalHeight||1)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.naturalWidth*sc));cv.height=Math.max(1,Math.round(im.naturalHeight*sc));
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);INVIMG.set(k,cv.toDataURL('image/jpeg',.82))}catch(e){}}))}
/* v125.2 (صاحب اپ، عکس فاکتور ۳۶۰۸: «حواله به «خانم داوودی» نوشته شده؛ اسم صاحب حساب هم باید نوشته شود»): ردیف حواله به واریزی (m:dep) نام صاحب حسابِ
   همان واریزی (و بانکش) را هم دارد؛ حواله به حساب مشتری دیگر (m:cust) فقط وقتی آن حساب یک شبا با صاحب حساب دیگر دارد (حساب درست معلوم است) */
// v130.3 خواسته صاحب اپ: مقصد خود حواله؛ از بین حساب‌های متعدد حدس نزنیم.
function invDestination(p){
  let raw='';
  if(p.m==='dep'||p.m==='wd'){
    const e=depEnt(p);if(!e||e.del)return '';
    const id=p.m==='wd'&&(/^wds(.+)\.[^.]+$/.exec(p.wk||'')||/^wd(.+)$/.exec(p.wk||''))?.[1];
    const part=id&&entries.find(z=>!z.del&&String(z.id)===id&&String(famRoot(z))===String(famRoot(e)));
    if(id&&!part)return '';
    raw=part?.iban||e.iban||(e.splitOf!=null&&entries.find(z=>!z.del&&String(z.id)===String(e.splitOf))?.iban)
  }else if((p.m==='cust'||p.m==='lnk'&&p.lm==='cust')&&pAmt(p)>0){
    const c=CU().find(z=>String(z.id)===String(p.cuId));
    if(!c||!cuSeen(c))return '';
    const L=cuIbL(c);if(L.length===1)raw=L[0].d
  }
  const digits=toEn(String(raw||'')).replace(/[\s-]/g,'').replace(/^IR/i,'');
  return /^\d{24}$/.test(digits)&&ibanOk('IR'+digits)?'IR'+digits:''
}
function invHold(p){try{let h='',b='';
  if(p.m==='dep'){const e=typeof depEnt==='function'?depEnt(p):null;if(!e)return '';h=holdOf(e);if(!h&&e.splitOf!=null)h=holdOf(entries.find(z=>String(z.id)===String(e.splitOf)));b=e.iban?(ibanBank(e.iban)||''):(e.bank||'');
    if(h&&nzName(h)===nzName(typeof depName==='function'?depName(p):''))h=''}
  /* v128.7 خواسته صاحب اپ: صاحب حساب گیرنده حواله */else if((p.m==='cust'||p.m==='lnk'&&p.lm==='cust')&&pAmt(p)>0&&typeof cuIbL==='function'){const c=CU().find(z=>String(z.id)===String(p.cuId)),L=c?cuIbL(c):[];if(L.length===1&&L[0].h&&nzName(L[0].h)!==nzName(c.name||'')){h=L[0].h;b=L[0].d?(ibanBank('IR'+L[0].d)||''):''}}
  if(!h)return '';b=String(b||'').replace(/^بانک\s*/,'');return 'صاحب حساب «'+esc(h)+'»'+(b?' · بانک '+esc(b):'')}catch(e){return ''}}
