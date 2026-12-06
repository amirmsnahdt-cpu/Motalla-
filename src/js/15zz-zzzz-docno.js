/* ============ v121.7 «کد سند» و «سند» در بخش‌های حساب مشتری (مثل کیمیا) ============
   صاحب اپ (عکس کیمیا: «کد سند ۱۰۸» و «سند ۴» بالای سند): «کد سند و شماره سندها در قسمت‌های حساب مشتری می‌خواهم باشد».
   کد سند = شماره کل برنامه (t.no، یکتا بین همه حساب‌ها)؛ سند = شماره سند همین مشتری (cnOf، ۱، ۲، ۳… — v81.0).
   هر دو کنار هم: سرتیتر صفحه سند (تازه و ویرایش: کاشی آبی سه خط: «کد ۱۰۰۹»، «سند ۵»، روز سند)، صفحه سند ثبت‌شده (سرتیتر و کارت تاریخ)،
   ردیف‌های گردش حساب (عنوان نوع سند + دو برچسب «سند ۴» «کد ۱۰۰۸»). */
const dnKind=t=>invTitle(t).replace(/\s*[0-9۰-۹]+$/,'');
/* شماره سند مشتری برای سندی که الان باز است: ویرایش = شماره همان سند؛ تازه = شماره بعدی همین مشتری */
function dnCnSv(){const c=typeof svCu==='function'&&sv?svCu():null;if(!c)return null;if(sv.edit&&sv.edit.tx!=null){const t=(c.txs||[]).find(z=>String(z.id)===String(sv.edit.tx));const n=t?cnOf(c,t):null;if(n)return n}return cnNext(c)}
function svCnHTML(){const n=dnCnSv();return `<em class="dccn" id="svCn"${n?'':' hidden'}>سند ${n?toFa(n):''}</em>`}
function svCnPaint(){const e=$('svCn');if(e)e.outerHTML=svCnHTML()}
/* عنوان سرتیتر صفحه سند */
function dnSvT(){if(!sv||!sv.edit)return 'سند جدید';const n=dnCnSv();return 'ویرایش سند '+(n?toFa(n)+' · کد '+toFa(sv.edit.no):toFa(sv.edit.no))}
function dnInvT(c,t){const n=cnOf(c,t);return dnKind(t)+(n?' · سند '+toFa(n):'')+' · کد '+toFa(t.no)}
/* دو برچسب کنار عنوان ردیف گردش حساب */
/* عنوان ردیف: نوع سند («فاکتور فروش»، «سند خرید»…) + برچسب «سند ۴» + «کد ۱۰۰۸»؛ سند ساده = «سند ۴» + «کد ۱۰۰۸» (بی‌تکرار) */
function dnRow(c,t){const n=cnOf(c,t),k=dnKind(t),pl=k==='سند'&&n;return {T:pl?'سند '+toFa(n):k,NO:`<span class="dcno">${n&&!pl?`<i class="dcpl">سند ${toFa(n)}</i>`:''}<i class="dcpl k">کد ${toFa(t.no)}</i></span>`}}
