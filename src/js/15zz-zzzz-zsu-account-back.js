// v133.2 خواسته صاحب اپ، برگشت از حساب، سند و پنجره‌ها به همان ورودی.
// فقط وضعیت رابط در حافظهٔ همین نشست می‌ماند. اطلاعات حساب در تاریخچهٔ مرورگر نمی‌رود.
const cuTrail=[],cuTop=()=>cuTrail[cuTrail.length-1];
function cuCancelTemp(n){
  const frame=cuTop();
  if(!navBack||frame?.from!==n||!sv||frame.draft!==sv||sv.edit||svRows())return false;
  sv=null;WD=null;CK=null;draftLS.set('m_svd',frame.old);return true
}
let cuSerial=0,cuPopTo=null;
const cuGroupPath=[];
function cuGroupBack(){
  if(cur!=='custs'||CD.open||!$('ov').classList.contains('hide'))return false;
  const prev=cuGroupPath.pop();
  if(!prev||prev.user!==ME?.id||prev.to!==cuF.g)return false;
  cuListRestore(prev.list);ls.set('m_cuf',cuF);render();
  $('view').scrollTop=prev.y;cuDrawerRestore(prev.top);return true
}
const cuListState=()=>({q:cuQ,date:cuDt,filters:{...cuF},limit:cuLim,txLimit:cuN});
function cuListRestore(p){
  cuQ=p.q;cuDt=p.date;cuF={...p.filters};cuLim=p.limit;cuN=p.txLimit
}
function cuTravel(n){
  if(n===cur)return null;
  if(navBack&&cur==='inv'&&n==='settings'&&invV?.reviewPos!=null)
    return {user:ME?.id,from:n,reviewPos:invV.reviewPos};
  const last=cuTop();
  if(navBack&&last?.child===cur&&last.from===n&&last.user===ME?.id){
    if(last.due?.filter&&dueCan())Object.assign(HS,last.due.filter);
    if(last.buyList&&hsPayCan())Object.assign(HS,last.buyList.filter);
    if(last.day){
      ldKey=last.day.key;ldQ=last.day.q;
      hubOpen.clear();for(const [k,v] of last.day.groups)hubOpen.set(k,v)
    }
    return cuTrail.pop()
  }
  // v138.5 خواسته صاحب اپ، بازگشت از واریزهای امروز و سند خرید به فهرست و موقعیت قبلی.
  if(!navBack&&cur==='home'&&n==='lday'){
    cuTrail.length=0;cuGroupPath.length=0;
    cuTrail.push({key:++cuSerial,user:ME?.id,from:cur,child:n});
    return null
  }
  if(!navBack&&cur==='audit'&&['inv','ent'].includes(n)&&dueLeaving){
    cuTrail.push({key:++cuSerial,user:ME?.id,from:cur,child:n,due:dueLeaving});
    return null
  }
  if(!navBack&&cur==='audit'&&n==='inv'&&hsLeavingList){
    cuTrail.push({key:++cuSerial,user:ME?.id,from:cur,child:n,buyList:hsLeavingList});
    return null
  }
  // v137.6 خواسته صاحب اپ، جست‌وجو و گروه‌های روز فقط در حافظهٔ همان کاربر بمانند.
  if(!navBack&&cur==='lday'&&['inv','cust','ent'].includes(n)){
    const input=$('ldq');if(input)clearTimeout(input._t);
    cuTrail.push({key:++cuSerial,user:ME?.id,from:cur,child:n,
      due:dueLeaving,day:{key:ldKey,q:input?.value??ldQ,groups:new Map(hubOpen)}});
    return null
  }
  if(!navBack&&(['custs','banks','cust'].includes(cur)&&['cust','inv','sell','ent'].includes(n)||
     cuTrail.length&&['inv','ent'].includes(cur)&&['inv','ent','sell'].includes(n))){
    cuTrail.push({key:++cuSerial,user:ME?.id,from:cur,child:n,
      // v134.2 خواسته صاحب اپ، در بازگشت به حساب مشتریان گروه و فیلترها بمانند و جستجو پاک شود.
      list:cur==='custs'?{...cuListState(),q:''}:cur==='banks'?cuListState():null,
      stm:cur==='cust'?STM.q:undefined});
  }else if(navBack&&last?.child==='sell'&&last.list&&n==='cust'){
    // ثبت موفق از فهرست، سند واسط را از مسیر حذف می‌کند.
    last.child='cust';last.replace=true;delete last.draft;delete last.old;delete last.iban
  }else{cuTrail.length=0;cuGroupPath.length=0}
  return null
}
function cuHistoryState(){
  const last=cuTop();
  return last?.child===cur?{n:cur,cuTurn:last.key}:{n:cur}
}
function cuHistoryPush(frame){
  try{
    // v136.7 خواسته صاحب اپ، سند ثبت‌شده بلافاصله پس از حساب باز می‌شود.
    // نمایش را معطل مرورگر نکن، ولی پلهٔ فاکتور را بعد از برگشت به حساب بساز.
    if(cuPopTo?.account&&cur==='inv'&&cuTop()?.from==='cust'){
      cuPopTo.invoice=cuHistoryState();return
    }
    const last=cuTop(),state=history.state;
    if(navBack&&cur==='cust'&&!sv&&state?.n==='sell'){
      // تسویه یک پله روی فرم سند است. اگر از خود حساب آمده‌ایم آن حساب
      // از قبل زیر فرم است، وگرنه خود فرم را با حساب جایگزین می‌کنیم.
      const reuse=frame?.from==='cust'&&frame.key===state.cuTurn;
      const steps=Number(!!state.ck)+Number(reuse);
      if(last)delete last.replace;
      if(steps){
        cuPopTo={account:cuHistoryState(),user:ME?.id};
        history.go(-steps);return
      }
      history.replaceState(cuHistoryState(),'');return
    }
    // برگشت داخل برنامه هم باید همان یک مرحله را از تاریخچهٔ مرورگر بردارد.
    if(frame&&history.state?.cuTurn===frame.key&&!history.state.ck){
      cuPopTo=cur;history.back();return
    }
    // v136.2 خواسته صاحب اپ، در ورود مستقیم، فهرست جای حساب بسته‌شده را بگیرد تا برگشت بعدی دوباره حساب را باز نکند.
    if(navBack&&cur==='custs'&&history.state?.n==='cust'&&!frame){
      history.replaceState(cuHistoryState(),'');return
    }
    if(last?.replace){
      delete last.replace;
      history.replaceState(cuHistoryState(),'');return
    }
    history.pushState(cuHistoryState(),'')
  }catch(_){cuPopTo=null}
}
function cuReopen(frame){
  if(!frame||cur!==frame.from||frame.user!==ME?.id)return;
  // نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، بازگشت به همان نقطهٔ فهرست اصلاح سند.
  if(frame.reviewPos&&isAdmin())return drRestore(frame.reviewPos);
  if(frame.due&&dueCan()&&$('ov').classList.contains('hide'))dueOpen(frame.due);
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. بازگشت از حساب به همان جست‌وجوی شماره‌ها.
  // v140.1 خواسته صاحب اپ، برگشت از سند به همان گزارش خرید و فروش.
  if(frame.trade&&cur==='custs')tradeRestore(frame.trade);
  if(frame.phoneBook&&cur==='custs'&&$('ov').classList.contains('hide'))cuPhoneBookOpen(frame.phoneBook);
  if(frame.buyList&&cur==='audit'&&hsPayCan()&&$('ov').classList.contains('hide')){
    const {day,top,inner}=frame.buyList;
    ACT.hsBuyList({day});
    const box=$('sheet').querySelector('.hsBuyList');
    if(box){$('sheet').scrollTop=top;box.scrollTop=inner}
  }
  if(frame.drawer!=null)cuDrawerRestore(frame.drawer);
  if(frame.iban)cibRestore(frame.iban)
}
function cuDrawerTop(){
  return CD.open&&CD.k==='cu'&&cur==='custs'?cdEl()?.querySelector('.cdsc2')?.scrollTop||0:null
}
function cuDrawerRestore(top){
  if(top==null||cur!=='custs'||!$('ov').classList.contains('hide'))return;
  CD.ok='';cdOpen(0,'cu');
  const sc=cdEl()?.querySelector('.cdsc2');if(sc)sc.scrollTop=top
}
// برگشت گوشی، کشیدن پنجره و کلید خروج یک مرحله برمی‌گردند. ضربدر دسترسی‌ها کل آن را می‌بندد.
function cuLayerBack(exit=false){
  if($('birthWheel')?.open){$('birthWheel').close();return true}
  if($('cntp')&&CUNT){ACT.cuTypeX();return true}
  const s=$('sheet');
  if(!s||$('ov').classList.contains('hide'))return false;
  if(s.querySelector('#quoteRead')){s.style.transform='';ACT.qReadBack();return true}
  // v134.0 خواسته صاحب اپ، برگشت در انتخاب پوشه فقط یک سطح بالا می‌رود.
  if(cur==='backups'&&s.querySelector('#bkDestSheet')){
    s.style.transform='';
    if(exit||!bkDbBack())closeSheet();
    return true
  }
  if(s.querySelector('[data-act="ckDiscardBack"]')){ACT.ckDiscardBack();return true}
  if(s.querySelector('[data-act="pickupCancel"]')){ACT.pickupCancel();return true}
  if(s.querySelector('[data-act="pickupBack"]')){ACT.pickupBack();return true}
  if(s.querySelector('.hsBuyList')){
    // WebKit پس از popstate گاهی موقعیت صفحهٔ زیرین را به ابتدای گزارش می‌برد.
    const view=$('view'),top=view.scrollTop;
    closeSheet();
    requestAnimationFrame(()=>{if(cur==='audit'&&$('ov').classList.contains('hide'))view.scrollTop=top});
    return true
  }
  if(s.querySelector('.gaHead')){
    s.style.transform='';
    if(!exit&&GAC.stack.length)ACT.gacReturn();
    else{const top=GAC.drawer;GAC.drawer=null;closeSheet();cuDrawerRestore(top)}
    return true
  }
  if(s.querySelector('.cntsh')&&CUNT){ACT.cuTypeX();return true}
  const origin=s.querySelector('.cuf2')?.cuOrigin;
  if(origin){
    const name=clean($('cuN').value);
    // v133.3 خواسته صاحب اپ، برگشت به انتخاب نوع، کد دستی واردشده را نگه می‌دارد.
    const draft={...origin.o,name,cno:$('cuNo').value,qlkCode:$('cuQlk').value,phone:$('cuP').value,nid:$('cuM').value,
      birthDate:cuBirthISO($('cuBirth').value),note:$('cuA').value,title:cuT,av:CUF.av,idImgs:CUF.ids.slice(),
      bk:{iban:$('cuBI').value,card:dg($('cuBK').value),holder:$('cuBH').value,acct:$('cuAcct').value}};
    closeSheet();cuTypeOpen(draft,name?'cuP':'cuN',origin.drawer);return true
  }
  if(s.querySelector('.calg')&&cal.o?.onBack){s.style.transform='';cal.o.onBack();return true}
  if(s.querySelector('.wdw')&&WD){s.style.transform='';ACT.wdBack();return true}
  // v137.5 خواسته صاحب اپ، با برگشت گوشی از جزئیات حساب بانکی فهرست باز بماند.
  // v137.5 خواسته صاحب اپ، برگشت گوشی فقط پنجرهٔ فهرست کالا را ببندد.
  if(s.querySelector('.ivKinds')){closeSheet();$('ivPriceKind')?.focus({preventScroll:true});return true}
  if(s.querySelector('.cibDetails')){s.style.transform='';if(exit)closeSheet();else ACT.cibReturn();return true}
  if(s.querySelector('.cibw2')){closeSheet();return true}
  return false
}
function cuBrowserBack(e){
  if(cuPopTo!==null){
    const expected=cuPopTo;cuPopTo=null;
    if(expected.account){
      // v136.7 فقط مسیر را همگام کن. این رویداد نباید سند تازه‌ای بسازد یا پیش‌نویس را باز کند.
      if(expected.user===ME?.id)try{
        if(cur==='cust'&&cuHistoryState().cuTurn===expected.account.cuTurn)history.replaceState(expected.account,'');
        else if(cur==='inv'&&expected.invoice&&cuTop()?.key===expected.invoice.cuTurn){
          history.replaceState(expected.account,'');history.pushState(expected.invoice,'')
        }
      }catch(_){}
      return true
    }
    if(e.state?.n===expected)return true
  }
  // v134.8 خواسته صاحب اپ، برگشت در پیش‌نمایش فقط عکس را می‌بندد.
  if(cur==='sell'&&sv&&(PCF||rowPhotoBusy===sv)){
    const state=cuHistoryState();
    if(!$('ov').classList.contains('hide')&&$('sheet').querySelector('.ckw,.galg'))state.ck=1;
    try{history.pushState(state,'')}catch(_){}
    if(PCF)ACT.pcfNo();else toast('ذخیرهٔ عکس هنوز تمام نشده است');
    return true
  }
  // v134.8 خواسته صاحب اپ، برگشت گوشی روی ردّ قدیمی فرم پایان‌یافته، سند سفید نسازد.
  if(e.state?.n==='sell'&&cur!=='sell'&&!sv&&!draftLS.get('m_svd',null)&&$('ov').classList.contains('hide')){
    const next=cuTop()?.child===cur?cuTop().from:PARENT[cur]||'home';
    if(next!=='sell'&&next!==cur){
      navBack=true;go(next,true);
      try{history.replaceState(cuHistoryState(),'')}catch(_){}
      return true
    }
  }
  const s=$('sheet'),layer=$('cntp')&&CUNT||!$('ov').classList.contains('hide')&&(
    s.querySelector('#quoteRead,.myTrade,.hsBuyList,.gaHead,.cntsh,.wdw,.cibw2,.ivKinds,.cuf2,.cufs,#bkDestSheet,[data-act=ckDiscardBack],[data-act=pickupBack],[data-act=pickupCancel]')||s.querySelector('.calg')&&cal.o?.onBack);
  if(layer){
    // این پنجره‌ها جای صفحه را نگرفته‌اند. پلهٔ صفحه را پیش از بستن پنجره برگردان.
    const state=cuHistoryState();
    if(cur==='sell'&&sv&&(pickupDraft?.draft===sv||s.querySelector('[data-act=ckDiscardBack]')))state.ck=1;
    if(WD&&!WD.ibanFrom&&(s.querySelector('.wdw')||s.querySelector('.calg')&&cal.o?.onBack))state.ck=1;
    try{history.pushState(state,'')}catch(_){}
    ACT.close();return true
  }
  if(cuGroupBack()){
    try{history.pushState(cuHistoryState(),'')}catch(_){}
    return true
  }
  // v136.2 خواسته صاحب اپ، وقتی خانه پشت حساب است، برگشت گوشی هم مثل فلش برنامه فهرست مشتریان را باز کند.
  if(cur==='cust'&&PARENT.cust==='custs'&&(e.state?.n||'home')==='home'&&can('debt')&&
     !CD.open&&!CD.sub&&$('ov').classList.contains('hide')){
    leaveTo();return true
  }
  const last=cuTop();
  if(last?.child===cur&&last.from===e.state?.n&&last.user===ME?.id&&$('ov').classList.contains('hide')&&!CD.sub){
    leaveTo({pop:1});return true
  }
  return false
}
