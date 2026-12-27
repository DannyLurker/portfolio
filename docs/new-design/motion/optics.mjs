// Project photographic surfaces with a pinhole camera. All distances in the
// exploded rig are relative to the optical axis at the center of the frame.
import sharp from "sharp";
const W = 1920, H = 1080;
const ease = x => (x=Math.max(0,Math.min(x,1)), x*x*(3-2*x));
async function texture(path) {
  const {data,info} = await sharp(path).removeAlpha().raw().toBuffer({resolveWithObject:true});
  return {data,w:info.width,h:info.height};
}
const [opening,side,assembly,iris] = await Promise.all([
  "public/lens/opening.png","docs/new-design/motion/side.png",
  "public/lens/assembly.png","docs/new-design/motion/iris.png"
].map(texture));

function sample(frame,i,tex,u,v,light=0) {
  const x=Math.floor(u), y=Math.floor(v);
  if(x<0||x>=tex.w-1||y<0||y>=tex.h-1)return;
  const dx=u-x,dy=v-y,a=(y*tex.w+x)*3,b=a+tex.w*3,p=tex.data;
  for(let c=0;c<3;c++){
    const t=p[a+c]*(1-dx)+p[a+c+3]*dx;
    const s=p[b+c]*(1-dx)+p[b+c+3]*dx;
    const value=t*(1-dy)+s*dy;
    frame[i+c]=Math.min(255,value+light*(c===2?1:c===1?.64:.38)*Math.min(1,value/38));
  }
}

function product(frame,f) {
  frame.fill(255);
  const src=f<36?opening:side;
  const t=ease((f%36)/35);
  const focal=1100, distance=1520-160*t, k=focal/distance;
  for(let y=0;y<H;y++){
    const v=(y-H/2)/k+src.h/2;
    if(v<0||v>=src.h-1)continue;
    for(let x=660;x<W;x++){
      const u=(x-1260)/k+src.w/2;
      const sweep=(u+.26*v-200-1550*t)/130;
      sample(frame,(y*W+x)*3,src,u,v,54/(1+sweep*sweep));
    }
  }
}

// Layer limits in the reference photograph. The barrel curves around
// the sensor, and each glass element sits at a different depth.
const parts = [
  [0,542,290], [542,680,610], [680,795,739], [795,1070,935],
  [1070,1194,1132], [1194,1258,1226], [1258,1326,1292],
  [1326,1464,1395], [1464,1672,1568]
];
function assemblyPass(frame,f){
  frame.fill(0);
  const pull=ease((f-72)/47),track=ease((f-132)/47);
  const distance=1400+400*pull-690*track;
  const aim=836+track*(360-610*track);
  const beam=1440-850*track;
  for(const [left,right,center] of parts){
    const z=(center-836)*.21*(1-pull+track);
    const scale=1920/(distance-z);
    const position=836+(center-836)*(.70+.30*pull);
    const cx=960+(position-aim)*scale;
    const start=Math.max(0,Math.floor(cx+(left-center-20)*scale));
    const end=Math.min(W,Math.ceil(cx+(right-center+20)*scale));
    for(let y=0;y<H;y++){
      const v=470+(y-540+65*track)/scale;
      if(v<200||v>690)continue;
      const bow=16*Math.min(1,((v-470)/120)**2);
      const lo=left===795?790+bow:left;
      const hi=right===795?790+bow:right;
      for(let x=start;x<end;x++){
        const u=center+(x-cx)/scale;
        if(u<lo||u>=hi)continue;
        const idx=(y*W+x)*3;
        // Empty space is transparent between the optical components.
        const p=(Math.round(v)*assembly.w+Math.round(u))*3;
        const solid = (center===935 && v>330 && v<600 && u>798+0.0033*(v-470)**2 && u<1020) || (center===610 && v>375 && v<562 && u>574 && u<652);
        if(!solid && assembly.data[p]+assembly.data[p+1]+assembly.data[p+2]<11)continue;
        const light=f<132?0:85/(1+((u-beam)/60)**2);
        sample(frame,idx,assembly,u,v,light);
      }
    }
  }
}

function aperturePass(frame,f){
  // Match the Direct3D macro rail and its 10x fly-through replica. The
  // GPU provides the moving nine-sided aperture matte and the near clip.
  const align=ease((f-180)/35),open=ease((f-216)/35),fly=ease((f-252)/35);
  const focal=W*(f<252?100:24)/36;
  const distance=f<216?.60-.25*align:f<252?.35-.085*open:(.636-.534*fly)/10;
  const magnification=focal*.042/(distance*600);
  const yaw=(1-align)*.44,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const angle=.48*open,ca=Math.cos(angle),sa=Math.sin(angle);
  for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
      const i=(y*W+x)*3;
      if(f>=216 && frame[i+1]>245 && frame[i]<10 && frame[i+2]<10)continue;
      frame[i]=frame[i+1]=frame[i+2]=0;
      const screenX=(x-960)/focal;
      const depth=cos/(cos-screenX*sin);
      const u=(x-960)*depth/(magnification*cos),v=(y-540)*depth/magnification;
      const rr=u*u+v*v;
      if(rr>625*625)continue;
      if(rr<380*380){
        // Separate the moving blade carrier from the fixed metal mount.
        sample(frame,i,iris,627+u*ca+v*sa,620+v*ca-u*sa);
      } else {
        sample(frame,i,iris,627+u,620+v);
      }
    }
  }
}

export function expose(frame,f){
  if(f<72)product(frame,f);
  else if(f<180)assemblyPass(frame,f);
  else if(f<288)aperturePass(frame,f);
}
