import type { RaceSnapshot } from '../engine/types';
import type { Roster } from '../session/race-setup';
import { camera, fit, type Camera } from './track-layout';

const ink = '#1a1a2e', red = '#e63946', gold = '#ffcf37', paper = '#fffdf2';
type Pen = CanvasRenderingContext2D;

// Keep only reusable scenery contours. Coordinates that scroll vary each frame.
const contours = new Map<string,Path2D>();
function path(c: Pen, d: string, color?: string, edge = ink, width = 2) {
  let p = contours.get(d);
  if (!p) {
    p = new Path2D(d);
    if (!d.includes('.') && contours.size < 96) contours.set(d,p);
  }
  if (color) { c.fillStyle = color; c.fill(p); }
  if (width) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(p); }
}
function oval(c: Pen, x:number,y:number,rx:number,ry:number,color:string, edge?:string) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  c.fillStyle = color;
  c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 2; c.stroke(); }
}
function label(c: Pen, text:string, x:number, y:number, bg:string, color=ink) {
  c.font = '900 12px Arial, sans-serif';
  const w = c.measureText(text).width/2 + 9;
  c.fillStyle = ink;
  c.fillRect(x-w+2,y-8,w*2,21);
  c.fillStyle = bg;
  c.fillRect(x-w,y-10,w*2,21);
  c.lineWidth = 2; c.strokeStyle = ink; c.strokeRect(x-w,y-10,w*2,21);
  c.textAlign = 'center'; c.fillStyle = color; c.fillText(text,x,y+5);
}
function sparkle(c:Pen,x:number,y:number,size:number) {
  c.save(); c.translate(x,y); c.scale(size,size);
  path(c,'M0 -12 L3 -4 10 0 3 3 0 12 -3 3 -10 0 -3 -4Z',gold);
  c.restore();
}
function tree(c:Pen,x:number,y:number,scale:number) {
  c.save(); c.translate(x,y); c.scale(scale,scale);
  path(c,'M-5 0L-3 -33L4 -39L5 0Z','#bb754f');
  path(c,'M-9 -20 C-37 -12 -39 -49 -22 -51 C-24 -82 17 -85 19 -58 C44 -51 32 -15 12 -20 Q3 -10 -9 -20Z','#64c579');
  path(c,'M-25 -42 Q-18 -55 -14 -52 M-12 -63 L-6 -66 M1 -10L0 -42 M0 -30L12 -43 M0 -22L-11 -32',undefined,'#254f46');
  c.restore();
}
function park(c:Pen,w:number,h:number,offset:number) {
  c.fillStyle='#a5e5f5'; c.fillRect(0,0,w,h);
  c.save(); c.scale(1,h/120);
  oval(c,w-86,37,23,23,'#ffd347',ink);
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    c.save(); c.translate(w-86,37); c.rotate(a);
    path(c,'M28 0L34 1',undefined,ink,1.7); c.restore();
  }
  for (let x=-(offset*.08%340)-220;x<w+180;x+=340) {
    c.save(); c.translate(x,23);
    path(c,'M0 15 Q0 0 15 4 C15 -20 55 -21 58 1 Q80 -8 88 9 Q108 8 106 16 L0 16Z',paper,'#548fa1',1.6);
    path(c,'M16 21l53 -1 M76 20h8 M137 -7q6 -7 10 0q4 -8 11 -2 M169 -2q5 -6 10 -1q4 -6 8 -2',undefined,'#548fa1',1.6);
    c.restore();
  }
  for (let x=-(offset*.22%445)-445;x<w+445;x+=445) {
    c.save(); c.translate(x,0);
    path(c,'M0 99 Q103 -21 225 89 Q337 3 445 99 V128 H0Z','#a0dc8c','#437d67');
    for (let i=0;i<13;i++) path(c,`M${65+i*6} ${65+Math.sin(i*.5)*5}l-5 9`,undefined,'#76b578',1.4);
    path(c,'M-2 88Q86 55 180 91 T445 88 V126 H-2Z','#7ace7d','#427d54');
    c.restore();
  }
  for (let x=-(offset*.46%355)-355;x<w+355;x+=355) {
    tree(c,x+44,104,.68); tree(c,x+95,103,.96);
    c.save(); c.translate(x+165,47);
    path(c,'M0 51V-9M152 51V-10M0 0Q66 31 152 0');
    for(let j=0;j<10;j++) {
      c.save(); c.translate(15*j, 59*(j/10)*(1-j/10));
      c.rotate((5-j)*.07);
      path(c,'M0 0L6 14L13 0Z',[gold,red,paper,'#48b8e8'][j%4],ink,1.5); c.restore();
    }
    c.restore();
  }
  c.fillStyle='#97da61'; c.fillRect(0,99,w,21);
  for(let x=-(offset%62)-64;x<w+62;x+=62) {
    c.save(); c.translate(x,101);
    path(c,'M0 0L62 -1V6H0Z M0 13H62V19H0Z','#fff6d9','#5c4b42',1.5);
    path(c,'M2 20V-7L7 -11L12 -7V20Z',paper,'#5c4b42',1.5); c.restore();
  }
  c.restore();
}

function prop(c:Pen,kind:string,x:number,y:number,scale:number) {
  c.save(); c.translate(x,y); c.scale(scale,scale);
  if (kind==='snack-stop') {
    path(c,'M-23 -16Q0 -9 23 -16L15 -1Q0 3 -15 -1Z',red);
    path(c,'M-19 -17L-12 -25Q-17 -34 -9 -35 Q-4 -40 -1 -33 L9 -23 Q21 -30 20 -18Z','#fbc570');
    path(c,'M-7 -9h14',undefined,paper,3);
  } else if (kind==='post-scratch') {
    path(c,'M-20 -5L21 -6L24 0H-23Z M-8 -6L-9 -46L8 -44L7 -6Z','#e2a451');
    for(let i=0;i<7;i++)path(c,`M-8 ${-9-i*5}l16 -4`,undefined,'#805131',1.5);
    oval(c,0,-45,12,4,'#c5824c',ink);
    path(c,'M9 -44Q19 -48 20 -33'); oval(c,20,-30,5,5,red,ink);
  } else {
    path(c,'M-24 -3 Q-26 -20 -11 -15 Q3 -21 19 -14 Q27 -13 23 -1Z','#c6b7fc');
    path(c,'M-13 -20h10l-10 9h11M6 -38h14l-14 14h15');
  }
  c.restore();
}

function landmarks(c:Pen,w:number,h:number,top:number,x:(d:number)=>number) {
  for(const [d,word,action] of [[0,'START',''],[90,'SNACKS','snack-stop'],[165,'SCRATCH','post-scratch'],
    [225,'NAP ZONE','nap-slowdown'],[300,'FINISH','']] as const) {
    const pos=x(d);
    if(pos < -100 || pos > w+100) continue;
    c.save(); c.translate(pos,top);
    if (!action) {
      for(let i=0;i<(h-top)/10;i++) for(let j=0;j<2;j++) {
        c.fillStyle = d === 0 ? '#fffdf2b0' : (i+j)%2 ? paper : ink;
        c.fillRect(j*10-10,i*10,10,10);
      }
      path(c,'M0 0V-74',undefined,ink,4);
      path(c,'M2 -73H64L50 -58L64 -44H2Z',red);
      c.fillStyle=paper; c.font='900 12px Arial'; c.textAlign='left'; c.fillText(word,6,-54);
    } else {
      c.fillStyle='#805131'; c.fillRect(-4,-48,8,48);
      if (d===90) {
        path(c,'M-35 0V-45H35V0Z','#ffdf85');
        path(c,'M-44 -39L-33 -57H33L44 -39Z',red);
        for(let j=0;j<7;j++) {
          oval(c,j*12-36,-40,6,6,j%2?paper:red,ink);
        }
      }
      if(d===225) tree(c,-24,0,.68);
      prop(c,action,0,-1,.67);
      label(c,word,0,-62,paper);
      c.strokeStyle='#86693e66'; c.setLineDash([6,9]); c.beginPath(); c.moveTo(0,0); c.lineTo(0,h); c.stroke();
    }
    c.restore();
  }
}

export class RaceCanvas {
  readonly node = document.createElement('canvas');
  private images = new Map<string,HTMLImageElement>();
  private view?: Camera;
  private last = 0;
  private reduce = matchMedia('(prefers-reduced-motion: reduce)');
  constructor() {
    this.node.setAttribute('aria-label','Park racecourse with three lanes. You are in the middle lane.');
    this.node.dataset.testid='race-canvas';
  }
  async load(roster:Roster,signal:AbortSignal) {
    this.clear();
    const images = new Map<string,HTMLImageElement>();
    signal.addEventListener('abort',()=>{ images.forEach(img=>img.removeAttribute('src')); images.clear(); },{once:true});
    await Promise.all(Object.entries(roster.art).map(async ([id,art])=>{
      const img = new Image();
      images.set(id,img); img.src=art.url;
      await img.decode();
      if (!img.naturalWidth || signal.aborted) throw Error('Invalid image');
    }));
    if (!signal.aborted) this.images=images;
  }
  clear() {
    this.images.clear();
    this.view=undefined;
    this.last=0;
    this.node.width=1;
  }
  draw(roster:Roster,snapshot?:RaceSnapshot) {
    const c=this.node.getContext('2d')!;
    const w=this.node.clientWidth, h=this.node.clientHeight, dpi=Math.min(devicePixelRatio,2);
    if(!w || !h) return;
    if(this.node.width!==Math.round(w*dpi)) this.node.width=Math.round(w*dpi);
    if(this.node.height!==Math.round(h*dpi)) this.node.height=Math.round(h*dpi);
    c.setTransform(dpi,0,0,dpi,0,0);
    c.lineCap=c.lineJoin='round';
    const reduced=this.reduce.matches, ms=snapshot?.timeMs ?? 0;
    const distances=roster.setup.racers.map(r=>snapshot?.racers.find(a=>a.id===r.id)?.distance ?? 0);
    const view=this.view=camera(w,distances,this.view,ms-this.last,reduced);
    this.last=ms;
    const x=(d:number)=>(d-view.left)*view.scale;
    const top=Math.max(75,Math.round(h*.255)), lane=(h-top-17)/3;
    const offset=reduced ? 0 : (view.left+55)*view.scale;
    park(c,w,top,offset);
    for(let i=0;i<3;i++) {
      const y=top+lane*i;
      c.fillStyle=i===1?'#ffe6a2':'#f6c596'; c.fillRect(0,y,w,lane+1);
      c.fillStyle=i===1?'#ffd573':'#efb287'; c.fillRect(0,y+lane-9,w,9);
      c.fillStyle=paper;
      for(let j=0;j<16;j++) {
        const sx=(3000+i*49-offset%127)%127 + (j-1)*127;
        c.fillRect(sx,y+lane*.4,16,2); c.fillRect(sx+36,y+lane*.7,6,2);
      }
      c.strokeStyle=ink; c.lineWidth=i===0?3:2;
      c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke();
      c.setLineDash([17,10]); c.strokeStyle=paper; c.lineDashOffset=offset;
      c.beginPath(); c.moveTo(0,y+5); c.lineTo(w,y+5); c.stroke(); c.setLineDash([]);
    }
    landmarks(c,w,h,top,x);
    c.fillStyle='#82ce60'; c.fillRect(0,h-17,w,17);
    path(c,`M0 ${h-17}h${w}`,undefined,ink,2);
    for(let i=0;i<w+92;i+=92) {
      const sx=i-offset%92;
      path(c,`M${sx} ${h-5}l-6 -7m6 7l4 -9m-4 9l9 -5`,undefined,'#336943',1.7);
      oval(c,sx+34,h-10,6,5,paper); oval(c,sx+34,h-10,2.5,2.5,gold);
    }
    roster.setup.racers.forEach(({id},i)=>{
      const img=this.images.get(id);
      if (!img) return;
      const dist=distances[i]!, effect=snapshot?.racers.find(r=>r.id===id)?.effect?.kind;
      const player=id===roster.setup.playerId;
      const ground=top+lane*(i+.86);
      const t=reduced || !ms || dist>=300 ? 0 : ms*.013 + i*1.6;
      const motion=roster.art[id]!.motion;
      const box=Math.min(122,lane*1.13);
      const size=fit(img.naturalWidth,img.naturalHeight,box,box);
      const px=x(dist);
      c.save(); c.translate(px,ground);
      oval(c,0,0,box*.34,5,'#50342244');
      path(c,'M-5 6L0 1L5 6Z',player?red:ink);
      if(effect==='cheer-boost') {
        const radius=box*(.45+.09*Math.sin(t));
        c.beginPath(); c.arc(0,-lane*.34,radius,0,2*Math.PI);
        c.strokeStyle=red; c.lineWidth=4; c.stroke();
        sparkle(c,-51,-lane*.55,1); sparkle(c,47,-lane*.31,1);
      } else if(effect==='chase-burst') {
        path(c,'M-68 -24h32M-75 -35h35M-60 -46h24 M41 -42l10 9 -10 9 M55 -42l10 9 -10 9',undefined,ink,3);
      } else if(effect) prop(c,effect,45,0,.83);
      let dy=0,angle=0;
      if(effect==='snack-stop') angle=.28+.07*Math.sin(t);
      else if(effect==='nap-slowdown') dy=7;
      else if(effect==='post-scratch') angle=.15*Math.sin(2*t);
      else if(t) {
        if(motion==='roll') angle=.28*Math.sin(t);
        else if(motion==='hop') dy=-Math.abs(Math.sin(t*.6))*11;
        else if(motion==='float') dy=-7+4*Math.sin(t*.4);
        else { dy=-Math.abs(Math.sin(t))*5; angle=.055*Math.sin(t); }
      }
      c.save();
      c.translate(0,-Math.min(lane*.37, size.height*.38)+dy);
      c.rotate(angle);
      c.drawImage(img,-size.width/2,-size.height/2,size.width,size.height);
      c.restore();
      if(player) {
        c.save(); c.translate(-51,-lane*.68);
        path(c,'M-22 -11H17L26 0L17 10H-22Z',red);
        c.fillStyle='white'; c.font='900 12px Arial'; c.textAlign='center'; c.fillText('YOU',0,4);
        c.restore();
      }
      if(dist>=300) label(c,`#${snapshot!.standings.indexOf(id)+1}`,44,-lane*.5,paper);
      c.restore();
    });
  }
}
