// v135.2 خواسته صاحب اپ، دفتر کار راست‌به‌چپ و عکس واقعی رسیدها، بدون دانلود کتابخانه
// بستهٔ ZIP با روش Store. فایل‌ها فقط مسیرهای ASCII ثابت داخل دفتر کار هستند.
function dayZip(files){
  const enc=new TextEncoder(),table=Uint32Array.from({length:256},(_,i)=>{
    let v=i;for(let j=0;j<8;j++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v
  });
  const dir=[],parts=[];let offset=0,size=0;
  for(const [path,value] of files){
    const name=enc.encode(path),bytes=typeof value==='string'?enc.encode(value):value;
    let crc=-1;for(let i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8);
    const local=new Uint8Array(30+name.length),l=new DataView(local.buffer);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(12,33,true);
    l.setUint32(14,~crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);
    l.setUint16(26,name.length,true);local.set(name,30);
    const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);central.set(local.subarray(4,30),6);
    c.setUint32(42,offset,true);central.set(name,46);
    dir.push(central);parts.push(local,bytes);offset+=local.length+bytes.length;size+=central.length
  }
  if(dir.length>=65535||offset+size>=0xffffffff)throw Error('Workbook too large');
  const end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,dir.length,true);e.setUint16(10,dir.length,true);
  e.setUint32(12,size,true);e.setUint32(16,offset,true);
  const out=new Uint8Array(offset+size+22);let p=0;
  for(const a of [...parts,...dir,end]){out.set(a,p);p+=a.length}
  return out
}
function dayExcelStyles(ns){
  const fonts=[['233654',11,0],['FFFFFF',14,1],['FFFFFF',11,1],['704810',11,1],['123B7E',11,1],['12623E',11,1],['AA233E',11,1]];
  const fills=['none','gray125','142E57','2554AE','F1F6FF','FCE9B8','DCF5E7','FFE7EB'];
  // فونت، رنگ زمینه، قالب عدد، ترازبندی و جهت خواندن
  const formats=[[0,0],[1,2,0,'right'],[2,3],[0,0],[0,4],[4,0,3],[4,4,3],[3,5],[3,5,3],[5,6],[6,7],[0,0,0,'center',1],[0,4,0,'center',1]];
  return `<styleSheet xmlns="${ns}"><fonts count="${fonts.length}">${fonts.map(([rgb,sz,b])=>`<font><name val="Tahoma"/><sz val="${sz}"/>${b?'<b/>':''}<color rgb="FF${rgb}"/></font>`).join('')}</fonts>
    <fills count="${fills.length}">${fills.map((v,i)=>i<2?`<fill><patternFill patternType="${v}"/></fill>`:`<fill><patternFill patternType="solid"><fgColor rgb="FF${v}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
    <borders count="2"><border/><border><bottom style="thin"><color rgb="FFD9E2EF"/></bottom></border></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="${formats.length}">${formats.map(([font,fill,num=0,align='center',dir=2],i)=>`<xf xfId="0" fontId="${font}" fillId="${fill}" numFmtId="${num}" borderId="${i?1:0}" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" applyNumberFormat="1"><alignment horizontal="${align}" vertical="center" wrapText="1" readingOrder="${dir}"/></xf>`).join('')}</cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
}
function dayXlsx(iso,G=dayGroups(iso),FS=fullSettled(iso),pics=[],custom=null){
  const D=dates(iso),files=[],names=new Set(),sheets=[],types=[],links=[];
  const base='http://schemas.openxmlformats.org/',ns=base+'spreadsheetml/2006/main',rel=base+'officeDocument/2006/relationships';
  const xml=v=>esc(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'');
  const col=i=>String.fromCharCode(65+i);
  const put=(path,data)=>files.push([path,data]);
  const part=(path,type,data)=>{
    put(path,data);
    types.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`)
  };
  const relations=(path,list)=>put(path,`<Relationships xmlns="${base}package/2006/relationships">${list.map(([type,target],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${target}"/>`).join('')}</Relationships>`);
  function add(name,headers,widths,rows,total,{money=-1,status=-1,ltr=[],images=false}={}){
    const root=String(name||'منبع').replace(/[\\\/:*?\[\]\x00-\x1f]/g,' ').trim().slice(0,26).replace(/^'+|'+$/g,'')||'منبع';
    let title=root;for(let n=2;names.has(title.toLowerCase());n++)title=root+' '+n;
    names.add(title.toLowerCase());
    const id=sheets.length+1,path='worksheets/sheet'+id+'.xml',last=col(headers.length-1);
    sheets.push(`<sheet name="${xml(title)}" sheetId="${id}" r:id="rId${id}"/>`);links.push(['worksheet',path]);
    function row(values,r,h,style){
      const cells=values.map((v,j)=>{
        const s=style(j),ref=col(j)+r;
        if(typeof v==='number'&&Number.isFinite(v))return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
        return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`
      });
      return `<row r="${r}" ht="${h}" customHeight="1">${cells.join('')}</row>`
    }
    const body=[row(['مطلا   •   '+name+'     |     '+D.fa+'     ·     '+D.iso],1,38,()=>1),row(headers,2,30,()=>2)];
    rows.forEach((v,i)=>{
      const lines=Math.max(...v.map((s,j)=>String(s??'').split('\n').reduce((n,t)=>n+Math.max(1,Math.ceil(t.length/(widths[j]*.85))),0)));
      body.push(row(v,i+3,Math.max(images?156:29,Math.min(390,lines*16+8)),j=>{
        if(j===status&&v[j]===ST.ok[0])return 9;
        if(j===status&&v[j]===ST.fail[0])return 10;
        return (j===money?5:ltr.includes(j)?11:3)+i%2
      }))
    });
    if(total)body.push(row(headers.map((_,j)=>total[j]??''),rows.length+3,32,j=>j===money?8:7));
    part('xl/'+path,'spreadsheetml.worksheet',`<worksheet xmlns="${ns}" xmlns:r="${rel}">
      <sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
      <cols>${widths.map((w,j)=>`<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
      <sheetData>${body.join('')}</sheetData>
      ${rows.length&&!images?`<autoFilter ref="A2:${last}${rows.length+2}"/>`:''}
      <mergeCells count="1"><mergeCell ref="A1:${last}1"/></mergeCells>
      <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
      ${images?'<drawing r:id="rId1"/>':''}</worksheet>`);
    if(images)relations('xl/worksheets/_rels/sheet'+id+'.xml.rels',[['drawing','../drawings/drawing1.xml']])
  }
  if(custom)custom(add);
  else{
  const stat=rows=>bStat({items:rows}),all=stat(G.flatMap(g=>g.rows));
  add('خلاصه',['منبع','تعداد','جمع (تومان)','موفق','ناموفق','تاریخ شمسی','تاریخ میلادی'],[30,12,24,12,12,21,18],
    G.map(g=>{const c=stat(g.rows);return [g.name,c.all,c.sum,c.ok,c.fail,D.fa,D.iso]}),
    ['جمع واریز بانکی',all.all,all.sum,all.ok,all.fail],{money:2,ltr:[6]});
  for(const g of G)add(g.name,['ردیف','نام','شماره فاکتور','مبلغ (تومان)','بانک مقصد','شماره شبا','وضعیت','نوع تسویه','شماره پیگیری','ساعت واریز','یادداشت','منبع','تاریخ'],
    [9,28,17,23,19,37,18,28,26,15,34,25,20],
    g.rows.map((x,i)=>[i+1,x.name,String(x.code??''),+x.amount,x.bank,x.iban,ST[x.st][0],setType(x),String(x.tn??''),x.time,x.note,g.name,D.fa]),
    ['','جمع','',sum(g.rows)],{money:3,status:6,ltr:[2,5,8,9]});
  if(FS.length)add('تسویه با مشتری',['ردیف','نام','شماره فاکتور','مبلغ کل (تومان)','نوع تسویه','نحوه تسویه'],[9,28,17,23,28,60],
    FS.map((x,i)=>[i+1,x.name,String(x.code??''),+x.total,setType(x),(x.settles||[]).map(setLine).join('\n')]),
    ['','جمع','',FS.reduce((s,x)=>s+ +x.total,0)],{money:3,ltr:[2]});
  }
  if(pics.length){
    if(custom)add('تصاویر مشتریان',['عکس','نام','شماره مشتری','گروه','نوع تصویر'],[32,32,17,24,28],
      pics.map(({ref:r})=>['',r.name,r.code,r.group,r.kind]),null,{images:true,ltr:[2]});
    else add('رسیدها',['عکس رسید','نام','شماره فاکتور','مبلغ (تومان)','منبع','شماره پیگیری'],[32,32,17,23,26,25],
      pics.map(({ref:r})=>['',r.name,String(r.code??''),+r.amount,r.src,String(r.tn??'')]),null,{images:true,money:3,ltr:[2,5]});
    const anchors=pics.map(({v,w,h},i)=>{
      const k=Math.min(192/w,192/h),emu=px=>Math.round(px*9525);
      const bin=atob(v.slice(v.indexOf(',')+1)),bytes=new Uint8Array(bin.length);
      for(let j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);
      put('xl/media/r'+(i+1)+'.jpg',bytes);
      return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${emu((216-w*k)/2)}</xdr:colOff><xdr:row>${i+2}</xdr:row><xdr:rowOff>${emu((208-h*k)/2)}</xdr:rowOff></xdr:from>
        <xdr:ext cx="${emu(w*k)}" cy="${emu(h*k)}"/><xdr:pic>
        <xdr:nvPicPr><xdr:cNvPr id="${i+1}" name="رسید ${i+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>
        <xdr:blipFill><a:blip r:embed="rId${i+1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
        <xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`
    });
    part('xl/drawings/drawing1.xml','drawing',`<xdr:wsDr xmlns:xdr="${base}drawingml/2006/spreadsheetDrawing" xmlns:a="${base}drawingml/2006/main" xmlns:r="${rel}">${anchors.join('')}</xdr:wsDr>`);
    relations('xl/drawings/_rels/drawing1.xml.rels',pics.map((_,i)=>['image','../media/r'+(i+1)+'.jpg']))
  }
  part('xl/styles.xml','spreadsheetml.styles',dayExcelStyles(ns));links.push(['styles','styles.xml']);
  part('xl/workbook.xml','spreadsheetml.sheet.main',`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${sheets.join('')}</sheets></workbook>`);
  relations('_rels/.rels',[['officeDocument','xl/workbook.xml']]);
  relations('xl/_rels/workbook.xml.rels',links);
  put('[Content_Types].xml',`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>${types.join('')}</Types>`);
  return dayZip(files)
}
