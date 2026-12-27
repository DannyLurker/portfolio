// Run from the portfolio root after guide.py lens. Use uncompressed Direct3D
// output so no chroma subsampling touches the nine blade edges.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";

const web = process.argv.includes("--web");
const {expose} = await import("./optics.mjs");
const review = process.argv.includes("--review");
const root = web || review ? ".motion/studio" : ".motion/cpp-motion-guide";
const info = JSON.parse(readFileSync(root+"/renders/lens/lens-guide.json","utf8"));
const cwd = resolve(root,".build",info.engine_source.slice(0,16));
const W=1920,H=1080,size=W*H*3;
const smooth = v => (v=Math.min(1,Math.max(0,v)), v*v*(3-2*v));
const screens = await Promise.all(["bhinneka","breeze-resort","dokter-property"].map(async name=>{
  const src = sharp("public/projects/"+name+".png");
  const {width,height}=await src.metadata();
  // Keep browser scrollbars and the development badge outside the shot.
  if(name!=="breeze-resort")src.extract({left:0,top:0,width:width-18,height:height-48});
  return src.resize(W,H,{fit:"cover",position:"centre"}).removeAlpha().raw().toBuffer();
}));

const label = (x,y,text,px,color="#f5f9ff",anchor="start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial" font-size="${px}" fill="${color}">${text}</text>`;
const overlay = async text => {
  const pixels=await sharp(Buffer.from(`<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">${text}</svg>`)).ensureAlpha().raw().toBuffer();
  const indices=[];
  for(let i=0;i<W*H;i++)if(pixels[i*4+3])indices.push(i);
  return (frame,alpha)=>{
    for(const i of indices){
      const a=alpha*pixels[i*4+3]/255;
      for(let c=0;c<3;c++)frame[i*3+c]=frame[i*3+c]*(1-a)+pixels[i*4+c]*a;
    }
  };
};
const ink=review?"#101114":"#f5f9ff";
const intro=await overlay(label(110,474,"Danny Ng",96,ink)+label(114,541,"Software Engineering Student &amp; Intern",30,review?"#1855df":"#9dcbff")+
  label(114,631,"From vision to reality",34,ink));
const layers=await Promise.all([0,1,2].map(active=>overlay(["Frontend","Backend","Infrastructure"].map((title,i)=>
  label(475+485*i,982,title,48,i===active?"#68bbff":"#e1e9f4","middle")).join(""))));
const gallery=await overlay(["Bhinneka","Breeze Resort","Dokter Property"].map((title,i)=>
  label(960+584*(i-1),773,title,38,ink,"middle")+label(960+584*(i-1),818,"Prototype",26,review?"#525963":"#a7bfd9","middle")).join(""));

function composite(frame,f){
  if(web || review) expose(frame,f);
  if(!web && f<72)intro(frame,smooth((72-f)/6));
  if(!web && f>=132&&f<180)layers[f<156?0:f<169?1:2](frame,1);
  if(f<180)return;
  const panels=f>=288;
  const d=1.55+3.95*smooth((f-288)/47);
  const width=panels?W*35/36*1.6/d:W*(1.76-.76*smooth((f-252)/35));
  const spacing=width*1.72/1.6;
  const focus=1-smooth((f-252)/35);
  const power=smooth((f-216)/28);
  for(let y=0;y<H;y++){
    const v=Math.max(0,Math.min(H-1,Math.floor((y-H/2)*W/width+H*(.5-.09*focus))));
    for(let x=0;x<W;x++){
      const i=(y*W+x)*3;
      if(frame[i+1]<245||frame[i]>10||frame[i+2]>10)continue;
      const screen=panels?Math.round((x-W/2)/spacing):0;
      const u=Math.max(0,Math.min(W-1,Math.floor((x-W/2-screen*spacing)*W/width+W*(.5+.19*focus))));
      const j=(v*W+u)*3, texture=screens[screen+1];
      for(let c=0;c<3;c++)frame[i+c]=texture[j+c]*power+8*(1-power);
    }
  }
  if(!web && f>=325)gallery(frame,smooth((f-325)/10));
}
const source=spawn(resolve(cwd,"lens-"+info.film_source.slice(0,16)+".exe"),["0","360","0","0"],{cwd,stdio:["ignore","pipe","inherit"]});
const encoder=spawn("ffmpeg",["-y","-v","error","-f","rawvideo","-pix_fmt","rgb24","-s","1920x1080","-r","24","-i","pipe:0","-an","-vf","scale=out_color_matrix=bt709,format=yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-crf",web?"22":"17","-preset","fast","-g",web?"8":"12","-bf","0","-movflags","+faststart",web?"public/lens/optics.mp4":"docs/new-design/motion/through-the-lens.mp4"],{stdio:["pipe","ignore","inherit"]});
const done=Promise.all([once(source,"close"),once(encoder,"close")]);
let frame=Buffer.allocUnsafe(size),pos=0,f=0;
for await (const chunk of source.stdout){
  for(let start=0;start<chunk.length;){
    const n=chunk.copy(frame,pos,start,start+size-pos);
    pos+=n;start+=n;
    if(pos===size){
      composite(frame,f++);
      if(!encoder.stdin.write(frame))await once(encoder.stdin,"drain");
      frame=Buffer.allocUnsafe(size);pos=0;
    }
  }
}
encoder.stdin.end();
if((await done).some(([code])=>code!==0)||f!==360||pos)throw Error("Incomplete render");
console.log("Completed",f,"frames");
