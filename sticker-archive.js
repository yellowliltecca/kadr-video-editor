// One uncompressed ZIP entry; the inner filename survives iOS renaming the download.
async function archiveSticker(file) {
  const name = new TextEncoder().encode(file.name);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  crc = (crc ^ 0xffffffff) >>> 0;
  function header(size, fields) {
    const view = new DataView(new ArrayBuffer(size));
    for (const [offset, width, value] of fields) {
      if (width === 4) view.setUint32(offset, value, true);
      else view.setUint16(offset, value, true);
    }
    return view.buffer;
  }
  const date = new Date();
  const day = ((date.getFullYear()-1980)<<9) | ((date.getMonth()+1)<<5) | date.getDate();
  const time = (date.getHours()<<11) | (date.getMinutes()<<5) | (date.getSeconds()>>1);
  const local = header(30, [[0,4,0x04034b50],[4,2,20],[6,2,0x0800],[10,2,time],[12,2,day],[14,4,crc],[18,4,bytes.length],[22,4,bytes.length],[26,2,name.length]]);
  const directory = header(46, [[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x0800],[12,2,time],[14,2,day],[16,4,crc],[20,4,bytes.length],[24,4,bytes.length],[28,2,name.length]]);
  const end = header(22, [[0,4,0x06054b50],[8,2,1],[10,2,1],[12,4,46+name.length],[16,4,30+name.length+bytes.length]]);
  return new File([local,name,bytes,directory,name,end],file.name.replace(/\.webm$/i,".zip"),{type:"application/zip"});
}
function isAppleMobile(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints>1 && /Mac/.test(navigator.platform));
}
function canShareFile(file){
  try{return !!(file&&navigator.share&&navigator.canShare?.({files:[file]}));}
  catch{return false;}
}
