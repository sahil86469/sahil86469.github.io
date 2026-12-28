// Orthographic 3D scene in world units. All geometry is built locally.
(() => {
'use strict';
const el = id => document.getElementById(id);
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const add = (a,b) => a.map((v,i)=>v+b[i]);
const mul = (a,s) => a.map(v=>v*s);
const sub = (a,b) => add(a,mul(b,-1));
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const unit = v => mul(v,1/(Math.hypot(...v)||1));
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const white=[218,227,230],silver=[151,166,178],ink=[32,43,58],black=[13,21,29],green=[9,164,124],led=[49,255,178],bolt=[96,113,129];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const lab=el('lab'), hero=el('model'), arena=el('arena');
let ctx, view, up, right, scale, center, width, height, faces, light, origin;
function begin(canvas,yaw,pitch,span,tall,focus) {
  width=canvas.clientWidth; height=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  }
  ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  right=[cos(yaw),0,-sin(yaw)];
  view=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
  up=cross(view,right);
  light=unit(add(add(mul(right,-.58),up),mul(view,.55)));
  scale=Math.min(width/span,height/tall);
  center=focus;faces=[];origin=[0,0,0];
}
function project(v){
  const q=sub(v,center);
  return [width*.5+dot(q,right)*scale,height*.5-dot(q,up)*scale,dot(q,view)];
}
function face(pts,n,color,offset=0){
  if(dot(n,view)<.00001)return;
  const p=pts.map(project);
  const z=p.reduce((a,b)=>a+b[2],0)/p.length;
  const shine=Math.pow(Math.max(0,dot(n,unit(add(view,light)))),22)*47;
  const k=.66+.45*Math.max(0,dot(n,light))+.1*n[1];
  const fill='rgb('+color.map(c=>Math.round(c*k+shine)).join(',')+')';
  faces.push({p,z:z+offset,fill});
}
function finish(){
  faces.sort((a,b)=>a.z-b.z);
  ctx.lineJoin='round';ctx.lineWidth=.78;
  for(const {p,fill} of faces){
    ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);
    for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);
    ctx.closePath();ctx.fillStyle=ctx.strokeStyle=fill;ctx.fill();ctx.stroke();
  }
}
function shadow(pos,w,d,opacity=.28){
  const [x,y]=project(pos);
  ctx.save();ctx.translate(x,y);ctx.scale(w*scale,d*scale);
  const glow=ctx.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,'rgba(14,37,51,'+opacity+')');glow.addColorStop(1,'transparent');
  ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
// Extrude a circular or chamfered profile along an arbitrary axis.
let chassisAngle=0;
function rotateY([x,y,z]){
  return [x*cos(chassisAngle)+z*sin(chassisAngle),y,z*cos(chassisAngle)-x*sin(chassisAngle)];
}
function extrude(pos,axis,a,b,rim,len,col,bias=0){
  if(chassisAngle){
    pos=rotateY(pos);axis=rotateY(axis);a=rotateY(a);b=rotateY(b);
  }
  const c=add(origin,pos),half=mul(axis,len/2);
  const points=rim.map(([x,y])=>add(c,add(mul(a,x),mul(b,y))));
  const front=points.map(v=>add(v,half)),back=points.map(v=>sub(v,half));
  face(front,axis,col,bias);face(back,mul(axis,-1),col,bias);
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length;
    const n=unit(cross(sub(points[j],points[i]),axis));
    face([front[i],front[j],back[j],back[i]],n,col,bias);
  }
}
const circles={};
function tube(pos,axis,r,len,col,N=24,bias=0){
  const a=unit(cross(axis,Math.abs(axis[1])>.92?Z:Y)),b=cross(axis,a);
  const rim=circles[N] ||= Array.from({length:N},(_,i)=>[cos(2*PI*i/N),sin(2*PI*i/N)]);
  extrude(pos,axis,a,b,rim.map(([x,y])=>[x*r,y*r]),len,col,bias);
}
function box(pos,w,h,d,col,cut=0,bias=0){
  const x=w/2,z=d/2,t=cut;
  extrude(pos,Y,X,[0,0,-1],t?[[x-t,z],[-x+t,z],[-x,z-t],[-x,-z+t],[-x+t,-z],[x-t,-z],[x,-z+t],[x,z-t]]:[[-x,-z],[x,-z],[x,z],[-x,z]],h,col,bias);
}
function joint(c,axis,r){
  tube(c,axis,r,r*2.16,silver,32,.06);
  for(const side of [-1,1]){
    const disc=(distance,radius,depth,col,bias)=>tube(add(c,mul(axis,distance*r*side)),axis,radius*r,depth*r,col,28,bias);
    disc(.97,1.018,.23,ink,.085);
    disc(1.08,.96,.055,led,.11);
    disc(1.16,.93,.14,ink,.14);
    disc(1.25,.71,.05,bolt,.16);
    disc(1.29,.64,.05,black,.18);
    disc(1.33,.37,.04,silver,.2);
    disc(1.36,.22,.035,ink,.22);
  }
}
function link(a,b,r) {
  const delta=sub(b,a),axis=unit(delta),len=Math.hypot(...delta);
  const segment=(t,w,d,col)=>tube(add(a,mul(delta,t)),axis,w*r,len*d,col,28);
  segment(.5,1,.73,white);
  for(const t of [.155,.845]){
    segment(t,1.08,.092,silver);
    segment(t<.5?.21:.79,1.025,.023,ink);
    segment(t<.5?.23:.77,1.027,.018,green);
  }
}
// Two-link inverse kinematics in the vertical plane of the target.
function robot(x,z,yaw,reach,wristY,gap,spin=0){
  origin=[x,0,z];
  shadow([x,.02,z],1.68,.5,.42);
  for(const side of [-1,1]){
    tube([side*.91,.245,0],X,.232,.18,black);
    tube([side*1.01,.245,0],X,.145,.035,bolt);
    tube([side*1.04,.245,0],X,.08,.03,ink);
  }
  box([0,.205,0],1.92,.19,1.6,black,.27);
  box([0,.41,0],2,.31,1.67,white,.27);
  box([0,.59,0],2.025,.105,1.7,ink,.26);
  box([0,.66,0],2.025,.052,1.7,led,.26);
  box([0,.83,0],2.02,.29,1.7,ink,.25);
  box([0,1,0],2.08,.065,1.76,silver,.22);
  box([0,1.052,0],2.04,.055,1.72,white,.22);
  for(const s of [-1,1]){
    box([0,.82,.86*s],.74,.18,.04,black,.01,.06);
    box([0,.82,.89*s],.31,.068,.023,green,0,.08);
    for(const t of [-1,1]){
      tube([t*.26,.82,.9*s],Z,.059,.045,bolt,16,.09);
      tube([t*.26,.82,.928*s],Z,.038,.03,black,16,.11);
      box([t*.52,.425,.84*s],.25,.044,.02,bolt,0,.1);
    }
    for(let i=0;i<5;i++) box([s*1.016,.827,-.28+i*.14],.025,.15,.052,black,0,.06);
  }
  tube([.65,1.12,.52],Y,.107,.06,[232,167,20],16,.1);
  tube([.65,1.175,.52],Y,.072,.085,[211,47,32],16,.14);
  if(spin==='amr'){
    tube([0,1.15,0],Y,.32,.16,ink);
    tube([0,1.26,0],Y,.29,.08,led);
    tube([0,1.35,0],Y,.32,.12,ink);
    origin=[0,0,0];return;
  }
  tube([0,1.15,0],Y,.49,.16,ink);
  tube([0,1.26,0],Y,.398,.09,green);
  tube([0,1.41,0],Y,.37,.23,white);
  const dir=[sin(yaw),0,cos(yaw)],ax=[cos(yaw),0,-sin(yaw)];
  const shoulder=[0,1.69,0], dy=wristY-shoulder[1],L=1.49;
  const bend=Math.acos(clamp(Math.hypot(reach,dy)/(2*L),0,1));
  const theta=Math.atan2(dy,reach)+bend;
  const elbow=add(shoulder,add(mul(dir,L*cos(theta)),mul(Y,L*sin(theta))));
  const wrist=add(mul(dir,reach),mul(Y,wristY));
  if(spin==='mission'){
    box([0,.425,.87],.57,.15,.05,black,.015,.13);
    box([0,.425,.9],.45,.047,.025,led,0,.16);
    box(add(wrist,[0,-.46,.24]),.22,.16,.13,ink,.025,.16);
    tube(add(wrist,[0,-.55,.24]),Y,.072,.054,green,16,.2);
  }
  link(shoulder,elbow,.244);link(elbow,wrist,.208);
  joint(shoulder,ax,.336);joint(elbow,ax,.297);joint(wrist,ax,.222);
  tube(sub(wrist,[0,.235,0]),Y,.17,.19,silver);
  tube(sub(wrist,[0,.345,0]),Y,.185,.07,black);
  tube(sub(wrist,[0,.394,0]),Y,.182,.04,led);
  tube(sub(wrist,[0,.48,0]),Y,.23,.14,ink);
  for(const side of [-1,1]){
    const base=sub(wrist,[0,.59,0]);
    const finger=add(base,[side*gap,0,0]);
    box(add(base,[side*gap/2,0,0]),gap+.09,.09,.18,silver);
    box(sub(finger,[0,.146,0]),.085,.38,.145,ink);
    box(sub(finger,[side*.026,.23,0]),.08,.18,.158,bolt);
  }
  origin=[0,0,0];
  return {shoulder,elbow,wrist,theta,bend};
}
// Shared orthographic model renderer used by the MoMa lessons.
function mobile(x,z,heading){
  chassisAngle=heading;
  try{ robot(x,z,0,1.04,2.04,.19,'mission'); }
  finally{ chassisAngle=0; }
}
window.momaScene={begin,finish,project,robot,box,tube,shadow,mobile};
// A round starts on the first pickup and ends after three matching releases.
const items=[
  {name:'green circle',glyph:'●',tone:'#007e63',rgb:[8,178,128]},
  {name:'blue triangle',glyph:'▲',tone:'#2158bd',rgb:[47,116,230]},
  {name:'orange square',glyph:'■',tone:'#b65311',rgb:[251,127,39]}
];
const pose={x:0,yaw:-.92,reach:1.93,y:2.36,gap:.34};
const home={...pose}, task=el('task'), stations=el('stations');
let slots=[],held=-1,done=0,miss=0,start=null,frozen=null,busy=false,motion=null;
let orbit=-.32,tilt=.22,gameYaw=-.12,gamePitch=.29;
let dirty=true,visible=true,drag=null,lastFrame=0,best;
try{best=Number(localStorage.getItem('moma-best'))||null;}catch{}
const active=()=>lab.open;
const timeText=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
function sync(){
  el('progress').textContent=done+' / 3 placed';
  el('misses').textContent=miss;
  slots.forEach((s,i)=>{
    const target=held===s.id&&i>=3;
    s.btn.disabled=busy||s.done||done===3||(i<3&&held===s.id);
    s.btn.classList.toggle('target',target);
    s.btn.textContent=s.done?'✓':String(i+1);
    s.btn.setAttribute('aria-label',(i+1)+': '+(i<3?'Pick up ':'Place on ')+items[s.id].name+(i<3?' block':' pad'));
  });
  dirty=true;
}
// The game illustrates the concepts; the ROS examples describe a real robot stack.
const lessons = [
  ['ROS 2 · How robots share data',
   'Robot Operating System 2 connects programs called nodes. A camera node publishes images on a topic, a named channel that a detector can subscribe to.',
   'M5 13h6v6H5zM21 4h6v6h-6zM21 22h6v6h-6zM11 16h5V7h5M16 16v9h5'],
  ['Depth camera · Finding a block',
   'Colour helps identify the block. A depth camera also measures how far away its surface is, so the gripper knows where to stop.',
   'M3 10h11v12H3zM14 14l6-4v12l-6-4zM24 9q5 7 0 14M27 5q8 11 0 22'],
  ['RViz2 · Checking the target',
   'RViz2 is a 3D viewer for ROS 2. Overlay the planned path and the robot model to check that the gripper is heading for the right pad.',
   'M3 5h26v18H3zM16 23v5M10 28h12M7 18l5-6 5 4 7-7M20 9h4v4'],
  ['tf2 · From camera to arm',
   'The camera measures the block from its lens. The arm needs the same point measured from its base. The tf2 library converts between these coordinate systems.',
   'M16 3v15L4 25M16 18l12 7M12 7l4-4 4 4M5 20l-1 5 5 1M23 26l5-1-1-5'],
  ['Inverse kinematics · Reaching the pad',
   'You chose a pad, not a shoulder angle. The game works backwards from the gripper’s target to calculate how far the shoulder and elbow should turn.',
   'M3 28h13M9 28l-2-13 10-9 9 6M22 16l4-4 3 5M3 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  ['LiDAR · Seeing obstacles',
   'LiDAR measures distance with laser light. On my MoMa, I converted laser readings into ROS 2 scans so I could inspect nearby obstacles in RViz2.',
   'M4 10q12-12 24 0M8 14q8-8 16 0M12 18q4-4 8 0M13 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
  ['MoveIt 2 · Planning a safe path',
   'A gripper might reach the pad but hit another block on the way. MoveIt 2 can check the whole arm’s path against obstacles in its model of the scene.',
   'M3 24h5v5H3zM23 3h5v5h-5zM5 24V12q0-7 7-7h11M14 16h12v11H14z']
];
let lessonIndex=0;
function teach(index){
  lessonIndex=(index+lessons.length)%lessons.length;
  const [title,body,icon]=lessons[lessonIndex];
  el('lesson-title').textContent=title;
  el('lesson-body').textContent=body;
  el('lesson-path').setAttribute('d',icon);
}
el('prev-fact').onclick=()=>teach(lessonIndex-1);
el('next-fact').onclick=()=>teach(lessonIndex+1);

function reset(){
  teach(0);
  done=miss=0;start=frozen=motion=null;busy=false;held=-1;
  Object.assign(pose,home);
  gameYaw=-.12;gamePitch=.29;
  el('clock').textContent='00:00';
  el('win').hidden=true;
  task.textContent='Select a block, then its matching pad.';
  stations.replaceChildren();
  const shuffle=()=>{
    const keys=[0,1,2];
    for(let i=2;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [keys[i],keys[j]]=[keys[j],keys[i]];
    }
    return keys;
  };
  const order=[...shuffle(),...shuffle()];
  slots=order.map((id,i)=>{
    const btn=document.createElement('button');
    btn.className='station';btn.style.setProperty('--tone',items[id].tone);
    btn.onclick=()=>select(i);stations.append(btn);
    return {btn,id,x:0,z:0,done:false};
  });
  sync();
}
function complete(){
  frozen=performance.now()-start;
  const timed=timeText(frozen);
  el('clock').textContent=timed;
  if(!miss&&(!best||frozen<best)){
    best=frozen;
    try{localStorage.setItem('moma-best',best)}catch{}
  }
  task.textContent='All blocks matched.';
  el('result').textContent=timed+' · '+miss+(miss===1?' miss':' misses')+(best?' · Best clean round '+timeText(best):'');
  el('win').hidden=false;el('again').focus();
  if(!reduced.matches)for(let i=0;i<42;i++){
    const bit=document.createElement('b');
    const angle=2*PI*i/42,radius=110+Math.random()*310;
    bit.style.cssText='position:absolute;pointer-events:none;left:50%;top:50%;width:7px;height:12px;background:'+items[i%3].tone;
    el('win').before(bit);
    bit.animate([{transform:'scale(.3)'},{transform:'translate('+radius*cos(angle)+'px,'+radius*sin(angle)+'px) rotate(270deg)',offset:.65},{transform:'translate('+radius*1.1*cos(angle)+'px,'+(radius*sin(angle)+90)+'px) rotate(410deg)',opacity:0}],{duration:1050,easing:'ease-out'}).onfinish=()=>bit.remove();
  }
}
function move(values,duration,next){
  motion={from:{...pose},to:values,start:performance.now(),duration:reduced.matches?45:duration,next};
}
function advance(now){
  if(!motion)return;
  const m=motion,t=clamp((now-m.start)/m.duration,0,1);
  const ease=t*t*(3-2*t);
  for(const key in m.to)pose[key]=mix(m.from[key],m.to[key],ease);
  if(t===1){motion=null;m.next();}
}
function select(i){
  const s=slots[i];
  if(!s||s.btn.disabled||busy||!active())return;
  const pickup=held<0;
  if(pickup&&i>=3){task.textContent='Start with a raised block on the left.';return;}
  if(!pickup&&i<3){task.textContent='Place the block you’re holding first.';return;}
  if(!pickup&&s.id!==held){
    task.textContent='Try the '+items[held].name+' pad.';miss++;sync();return;
  }
  if(start===null)start=performance.now();
  teach(done*2+(pickup?1:2));
  busy=true;
  sync();
  task.textContent=(pickup?'Picking up the ':'Placing the ')+items[s.id].name+' block…';
  const x=s.x+(pickup?1.12:-1.12),yaw=Math.atan2(s.x-x,s.z);
  const reach=Math.hypot(s.x-x,s.z);
  move({x,yaw,reach,y:2.1},560+Math.abs(pose.x-x)*85,()=>{
    move({y:1.134},390,()=>{
      move({gap:pickup?.302:.4},170,()=>{
        if(pickup)held=s.id;
        else{held=-1;s.done=true;slots.find(k=>k.id===s.id).done=true;done++;}
        move({y:2.32},380,()=>{
          busy=false;
          task.textContent=pickup?'Find the '+items[s.id].name+' pad.':'Matched! Pick the next block.';
          if(done===3)complete();
          sync();
        });
      });
    });
  });
}
function drawRound(now){
  advance(now);
  begin(arena,gameYaw,gamePitch,10.4,6,[0,1.4,.6]);
  const phone=width<605&&height>width;
  if(phone){
    // Space the banks for small touch screens.
    scale=Math.min(width/7.7,height/8);
    center=[0,1.15,1];
  }
  const labels=[];
  // Keep the end effector attached when the device changes orientation.
  if(!motion && held>=0){
    const i=slots.findIndex(s=>s.id===held);
    pose.x=-(phone ? .69+(2-i)*1.02 : .85+(2-i)*1.38)+1.12;
  }
  slots.forEach((s,i)=>{
    const sign=i<3?-1:1, j=i<3?2-i:i-3;
    s.x=sign*((phone?.69:.85)+j*(phone?1.02:1.38));
    s.z=1.74;
    const {rgb,glyph}=items[s.id],full=i<3?!s.done&&held!==s.id:s.done;
    const [x,y]=project([s.x,0,s.z]);
    shadow([s.x,0,s.z],.72,.2);
    box([s.x,.085,s.z],.92,.16,.82,ink,.1);
    box([s.x,.186,s.z],.88,.058,.8,rgb,.09);
    box([s.x,.22,s.z],.74,.03,.66,white,.08);
    if(full)box([s.x,.47,s.z],.48,.48,.48,rgb,.04);
    const [gx,gy]=project([s.x,full?.47:.1,s.z+(full?.251:.415)]);
    if(full)labels.push({gx,gy,glyph});
    const lower=phone ? .82 : .48;
    s.btn.style.left=clamp(x,23,width-23)+'px';
    const top=Math.min(height-28,y+scale*lower+18);
    s.btn.style.top=top+'px';
    s.btn.style.setProperty('--reach',(top-y+scale*.9)+'px');
    if(!full&&!s.done){
      const [mx,my]=project([s.x,.23,s.z]);
      labels.push({gx:mx,gy:my,glyph,tone:items[s.id].tone});
    }
  });
  robot(pose.x,0,pose.yaw,pose.reach,pose.y,pose.gap);
  if(held>=0){
    const p=[pose.x+sin(pose.yaw)*pose.reach,pose.y-.664,cos(pose.yaw)*pose.reach];
    box(p,.48,.48,.48,items[held].rgb,.04);
    const [gx,gy]=project(add(p,[0,0,.25]));
    labels.push({gx,gy,glyph:items[held].glyph});
  }
  finish();
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const {gx,gy,glyph,tone} of labels){
    ctx.fillStyle=tone||'white';ctx.font='bold '+Math.max(12,scale*(tone?.42:.3))+'px Arial';
    ctx.fillText(glyph,gx,gy);
  }
}
function drawModel(t){
  const wave=reduced.matches?0:sin(t*.0012);
  const facing=sin(-1.43-orbit);
  const depth=cos(-1.43-orbit);
  const target=.48*cos(orbit)+facing*.61;
  begin(hero,orbit,tilt,4.84,4.26,[target*cos(orbit),1.73-.24*depth*sin(tilt),-target*sin(orbit)]);
  robot(.48,0,-1.43,2.14+.085*wave,2.26+.18*wave,.245+.06*wave);
  finish();
}
function camera(canvas){
  const main=canvas===hero;
  const angles=()=>main?[orbit,tilt]:[gameYaw,gamePitch];
  function rotate(yaw,pitch){
    if(main){orbit=yaw;tilt=clamp(pitch,.03,.72);}
    else{gameYaw=clamp(yaw,-.45,.45);gamePitch=clamp(pitch,.17,.52);}
    dirty=true;
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,a:angles()};
  };
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
    rotate(drag.a[0]-(e.clientX-drag.x)*.01,drag.a[1]+(e.clientY-drag.y)*.006);
  };
  canvas.onlostpointercapture=()=>{drag=null;dirty=true;};
  canvas.onkeydown=e=>{
    const [a,b]=angles();
    if(e.key==='Home')rotate(-.32,.22);
    else if(e.key.startsWith('Arrow'))rotate(a+({ArrowLeft:-.14,ArrowRight:.14}[e.key]||0),b+({ArrowUp:.08,ArrowDown:-.08}[e.key]||0));
    else return;
    e.preventDefault();
  };
}
camera(hero);camera(arena);
el('play').onclick=()=>{lab.showModal();reset();};
el('exit').onclick=()=>lab.close();
lab.onclose=()=>{motion=null;drag=null;dirty=true;};
el('reset').onclick=el('again').onclick=reset;
el('front').onclick=()=>{gameYaw=0;gamePitch=.29;dirty=true;};
lab.addEventListener('keydown',e=>{
  if(!e.repeat&&/^[1-6]$/.test(e.key))select(Number(e.key)-1);
});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true;}).observe(hero);
const resize=new ResizeObserver(()=>{dirty=true;});
resize.observe(hero);resize.observe(arena);
function render(now){
  requestAnimationFrame(render);
  if(document.hidden||el("explorer").open)return;
  if(active()){
    if(start!==null&&frozen===null)el('clock').textContent=timeText(Math.max(0,now-start));
    if(dirty||motion)drawRound(now);
  }else if(visible&&(dirty||(!reduced.matches&&now-lastFrame>42))){
    lastFrame=now;drawModel(now);
  }
  dirty=false;
}
requestAnimationFrame(render);
})();
