var wmSample,wmScratch;

const markShape=['0000000000000000','0000000011100000','0000000011100000','0000000011110000','0000000011111000','0000000011111110','0000000011111110','0000111011100110','0011111011100000','0011111011100000','0111100011100000','0111000011100000','0111000011100000','0111100011100000','0011111111000000','0001111111000000','0000111100000000','0000000000000000'];
function detectMark(d,W,H,channels=4){
 const short=Math.min(W,H),v=new Float32Array(W*H);for(let i=0;i<v.length;i++){let p=i*channels,r=d[p],g=d[p+1],b=d[p+2];v[i]=Math.min(r,g,b)+.25*(Math.max(r,g,b)-Math.min(r,g,b));}
 const pos=[],neg=[];for(let j=0;j<18;j+=2)for(let i=0;i<16;i+=2)(markShape[j][i]==='1'?pos:neg).push([i,j]);let best=null;
 for(const scale of [.065,.075,.085,.095]){const w=Math.round(short*scale),h=Math.round(w*18/16);if(w<8)continue;const step=Math.max(1,Math.floor(w/10));const a=pos.map(([i,j])=>Math.min(w-1,Math.round(i*w/16))+Math.min(h-1,Math.round(j*h/18))*W),b=neg.map(([i,j])=>Math.min(w-1,Math.round(i*w/16))+Math.min(h-1,Math.round(j*h/18))*W);
 for(const X of [0,Math.floor(W*.72)])for(const Y of [0,Math.floor(H*.70)])for(let y=Y;y<Math.min(H-h,Y+Math.floor(H*.29));y+=step)for(let x=X;x<Math.min(W-w,X+Math.floor(W*.28));x+=step){let k=y*W+x,p=0,n=0,pp=0,nn=0;for(let o of a){let z=v[k+o];p+=z;pp+=z*z}for(let o of b){let z=v[k+o];n+=z;nn+=z*z}p/=a.length;n/=b.length;let contrast=p-n,sd=Math.sqrt(Math.max(0,(pp/a.length+nn/b.length)/2-(p*p+n*n)/2));let score=contrast/(sd+25);if(contrast>23&&p>120&&(!best||score>best.score))best={x,y,w,h,score,contrast};}}
 return best&&best.score>1.05?best:null;
}
function markMask(r,W,H){const u=Math.min(W,H),cx=r.x+r.w/2,cy=r.y+r.h/2,iw=u*.075,ih=iw*18/16,top=cy-ih/2,side=cx<W/2?1:-1;const boxes=[{x:cx-iw*.65,y:top-2,right:cx+iw*.65,bottom:top+ih+2},{x:cx-u*.071,y:top+u*.082,right:cx+u*.071,bottom:top+u*.128},{x:cx+side*u*.013-u*.101,y:top+u*.123,right:cx+side*u*.013+u*.101,bottom:top+u*.177}];return boxes.map(b=>({x:Math.max(0,Math.floor(b.x)),y:Math.max(0,Math.floor(b.y)),right:Math.min(W,Math.ceil(b.right)),bottom:Math.min(H,Math.ceil(b.bottom))}));}
let wmCache=null;
function wmRegion(){
 if(!['auto','manual'].includes($('wmMode').value)||!v.videoWidth||v.readyState<2)return null;
 if($('wmMode').value==='manual'){let w=+$('wmW').value/100,h=+$('wmH').value/100,x=Math.min(1-w,+$('wmX').value/100),y=Math.min(1-h,+$('wmY').value/100);return [{x,y,right:x+w,bottom:y+h}];}
 if(wmCache&&wmCache.src===v.currentSrc&&wmCache.time===v.currentTime)return wmCache.boxes;
 wmSample ||= document.createElement('canvas');let scale=288/Math.max(v.videoWidth,v.videoHeight),W=Math.round(v.videoWidth*scale),H=Math.round(v.videoHeight*scale);wmSample.width=W;wmSample.height=H;
 let sc=wmSample.getContext('2d',{willReadFrequently:true});sc.drawImage(v,0,0,W,H);let r=detectMark(sc.getImageData(0,0,W,H).data,W,H);
 let boxes=r?markMask(r,W,H).map(b=>({x:b.x/W,y:b.y/H,right:b.right/W,bottom:b.bottom/H})):null;
 wmCache={src:v.currentSrc,time:v.currentTime,boxes};return boxes;
}
function wmClean(ctx,W,H,g){
 let regions=wmRegion();if(!regions)return false;let boxes=regions.map(r=>({x:Math.max(0,Math.floor((r.x*v.videoWidth-g.sx)/g.sw*W)),y:Math.max(0,Math.floor((r.y*v.videoHeight-g.sy)/g.sh*H)),right:Math.min(W,Math.ceil((r.right*v.videoWidth-g.sx)/g.sw*W)),bottom:Math.min(H,Math.ceil((r.bottom*v.videoHeight-g.sy)/g.sh*H))})).filter(b=>b.right>b.x&&b.bottom>b.y);if(!boxes.length)return false;
 let x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y)),right=Math.max(...boxes.map(b=>b.right)),bottom=Math.max(...boxes.map(b=>b.bottom)),pad=6,l=Math.max(0,x-pad),t=Math.max(0,y-pad),rw=Math.min(W,right+pad)-l,rh=Math.min(H,bottom+pad)-t,n=rw*rh,im=ctx.getImageData(l,t,rw,rh);
 const d=new Float32Array(n*3),mask=new Uint8Array(n),dist=new Uint16Array(n),queue=new Int32Array(n);dist.fill(65535);for(let j=0;j<rh;j++)for(let i=0;i<rw;i++){let p=(j*rw+i)*4,k=(j*rw+i)*3;for(let c=0;c<3;c++)d[k+c]=im.data[p+c];if(boxes.some(b=>i+l>=b.x&&i+l<b.right&&j+t>=b.y&&j+t<b.bottom))mask[j*rw+i]=1;}
 let head=0,tail=0;for(let k=0;k<n;k++)if(!mask[k]){dist[k]=0;queue[tail++]=k;}const dirs=[[-1,0],[1,0],[0,-1],[0,1]];while(head<tail){let k=queue[head++],i=k%rw,j=Math.floor(k/rw);for(const [dx,dy] of dirs){let xx=i+dx,yy=j+dy;if(xx<0||yy<0||xx>=rw||yy>=rh)continue;let q=yy*rw+xx;if(dist[q]!==65535)continue;dist[q]=dist[k]+1;queue[tail++]=q;}}
 for(let z=0;z<tail;z++){let k=queue[z];if(!mask[k])continue;let i=k%rw,j=Math.floor(k/rw),sum=[0,0,0],total=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){let xx=i+dx,yy=j+dy;if(xx<0||yy<0||xx>=rw||yy>=rh||(!dx&&!dy))continue;let q=yy*rw+xx;if(dist[q]>=dist[k])continue;let w=1/(dx*dx+dy*dy);for(let c=0;c<3;c++)sum[c]+=d[q*3+c]*w;total+=w;}if(total)for(let c=0;c<3;c++)d[k*3+c]=sum[c]/total;}
 for(let k=0;k<n;k++)if(mask[k])for(let c=0;c<3;c++)im.data[k*4+c]=Math.round(d[k*3+c]);ctx.putImageData(im,l,t);return true;
}
