(() => {
  'use strict';
  const $=id=>document.getElementById(id), dlg=$('explorer'), content=$('ex-content');
  const {PI,sin,cos,hypot,atan2,sqrt}=Math, rad=PI/180;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), f=(n,k=2)=>Number(n).toFixed(k);
  let mode,page,redraw,heading=0,cloudOrbit=-.45,worldAngle=-.34,beam=0,frame;
  const icons={
    amr:'M3 10h18v9H3zM5 19v2m14-2v2M8 10V7h8v3M6 14h3m6 0h3M8 4q4-3 8 0',
    arm:'M3 22h10M8 22l-3-9 9-8 6 6m-4 4 4-4 2 5M2 13a3 3 0 1 0 6 0 3 3 0 1 0-6 0M11 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    lidar:'M2 7q10-10 20 0M5 11q7-7 14 0M8 15q4-4 8 0M10 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    camera:'M2 7h5l2-3h6l2 3h5v13H2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0'
  };
  const tabs={amr:{amr:'Overview',lidar:'LiDAR',camera:'Camera'},arm:{forward:'Forward kinematics',inverse:'Inverse kinematics',marker:'Camera & ArUco'}};
  const titles={home:'Explore the robot',amr:'Autonomous mobile robot',lidar:'360° LiDAR',camera:'Through the AMR camera',forward:'From angles to position',inverse:'From position to angles',marker:'From camera to robot base'};
  const tips={
    home:'The mobile base brings the workbench within reach. The wrist camera then gives a close view for grasping. This simplified simulation uses three rotating joints, not the full industrial arm.',
    amr:'The scanner measures how far away obstacles are. The camera adds detail about what they look like. The wheels turn at different speeds to steer the base.',
    lidar:'At 0.65 m, the horizontal scan passes over the low crate. Tilted beams pick it up in 3D. The gaps behind objects are places the laser cannot see.',
    camera:'The camera cloud contains only visible surfaces. Rotate it to see the missing regions behind the crates. Object labels come from the simulated room.',
    forward:'Forward kinematics uses known joint angles and link lengths to predict a point. This example models a two-link arm in a vertical plane.',
    inverse:'Several joint configurations can reach the same point. A robot must also check its joint limits and collision clearance before moving.',
    marker:'The ArUco ID identifies the marker. Distance comes from its observed size, known physical size and camera calibration. A real tilted marker needs a full pose estimate from its four corners.'
  };
  const button=(key,text)=>'<button data-page="'+key+'" aria-pressed="'+(page===key)+'">'+text+'</button>';
  const choice=(key,name,desc)=>'<button class="choice" data-page="'+key+'"><svg viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg><strong>'+name+'</strong><span>'+desc+'</span></button>';
  const canvas=(id,name)=>'<canvas id="'+id+'" aria-label="'+name+'"></canvas>';
  const panel=(id,name,meta)=>'<div class="ex-panel"><div class="view-head"><b>'+name+'</b><small id="'+id+'-meta">'+meta+'</small></div>'+canvas(id,name)+'</div>';
  function slider(id,label,min,max,step,val){
    return '<label class="control-line">'+label+'<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><output id="'+id+'-value" for="'+id+'"></output></label>';
  }
  const value=id=>Number($(id).value);
  function read(id,suffix='',decimals=0){const n=value(id);$(id+'-value').textContent=f(n,decimals)+suffix;return n;}
  let mission;
  function title(k,point){
    mission?.stop(); mission=null;
    cancelAnimationFrame(frame);
    if(k==='arm')k='forward';
    page=k;mode=k==='home'?'home':Object.hasOwn(tabs.amr,k)?'amr':'arm';
    dlg.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    $('ex-title').textContent=titles[k];
    $('ex-kind').textContent='Simulation / '+({home:'MoMa',amr:'Mobile base',arm:'Robotic arm'})[mode];
    $('ex-nav').innerHTML=Object.entries(tabs[mode]||{}).map(([x,y])=>button(x,y)).join('');
    $('ex-tip').textContent=tips[k];dlg.scrollTop=0;
    if(k==='home'){
      mission=window.startMission(content);
      redraw=mission.draw;
    }else if(k==='amr')world(true);
    else if(k==='lidar')lidar();
    else if(k==='camera')camera(point);
    else if(k==='marker')marker();
    else arm(k==='inverse',point);
    redraw();
    frame=requestAnimationFrame(redraw);
  }
  $('explore').onclick=()=>{dlg.showModal();title('home');};
  $('x-close').onclick=()=>dlg.close();
  dlg.onclose=()=>{mission?.stop();cancelAnimationFrame(frame);};
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('[data-page],[data-mode]');
    if(b)title(b.dataset.page||b.dataset.mode);
  });
  content.oninput=()=>redraw();
  function refresh(){if(dlg.open&&redraw){cancelAnimationFrame(frame);frame=requestAnimationFrame(redraw);}}
  if(window.ResizeObserver)new ResizeObserver(refresh).observe(content);
  window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',refresh);
  function surface(id){
    const c=$(id),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
    c.width=Math.round(w*d);c.height=Math.round(h*d);
    const g=c.getContext('2d');g.scale(d,d);g.lineJoin='round';g.lineCap='round';
    return {g,w,h};
  }
  function line(g,pts,color,width=1){
    g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function dot(g,x,y,r,col){g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=col;g.fill();}
  function label(g,t,x,y,color='#d1e5e8',size=12,align='center'){
    g.fillStyle=color;g.font='bold '+size+'px DM, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y);
  }
  function drag(id,fn){
    const c=$(id);let old;
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);old=e.clientX;};
    c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){fn(e.clientX-old);old=e.clientX;redraw();}};
  }
  // Local coordinates: right, forward, elevation in metres. Cylinders use radius r.
  const objects=[
    {x:-1.65,z:3.5,w:1.22,d:1.2,h:1.48,c:[203,139,72],name:'Crate'},
    {x:1.4,z:3.25,r:.5,h:1.37,c:[23,147,132],name:'Drum'},
    {x:.08,z:5.5,w:1.47,d:1.22,h:1.06,c:[203,139,72],name:'Crate'},
    {x:2.64,z:5.9,w:1.18,d:1.2,h:1.93,c:[203,139,72],name:'Crate'},
    {x:-3.2,z:5.6,r:.54,h:1.21,c:[23,147,132],name:'Drum'},
    {x:-.18,z:2.35,w:.64,d:.54,h:.31,c:[203,139,72],name:'Crate'},
    {x:3.26,z:1.42,r:.4,h:1.4,c:[23,147,132],name:'Drum'},
    {x:-2.8,z:-2.2,w:1.4,d:1.1,h:1.15,c:[203,139,72],name:'Crate'},
    {x:1.1,z:-3.3,w:1.2,d:.9,h:1.62,c:[203,139,72],name:'Crate'},
    {x:3.25,z:-1.7,r:.57,h:1.31,c:[23,147,132],name:'Drum'},
    {x:-.4,z:-2.3,r:.41,h:1.1,c:[23,147,132],name:'Drum'},
    {x:-3.5,z:.85,r:.37,h:.91,c:[23,147,132],name:'Drum'}
  ];
  const room=[...objects,...[[0,7.55,10,.1],[0,-4.55,10,.1],[-4.55,1.5,.1,12.2],[4.55,1.5,.1,12.2]].map(([x,z,w,d])=>({x,z,w,d,h:3.6,c:[183,202,207],name:'Wall'}))];
  const floor={name:'Floor',c:[112,133,146]}, ceiling={name:'Ceiling',c:[224,230,234]};
  function world(amr){
    const left=amr?choice('lidar','LiDAR','Scan the room in 360°. Compare a 3D cloud with one horizontal slice.'):choice('amr','AMR','See the room through LiDAR and a depth camera.');
    const right=amr?choice('camera','Camera','Inspect colour, depth and object labels from the robot’s viewpoint.'):choice('arm','Robotic arm','Move the joints and locate an ArUco marker.');
    content.innerHTML='<div class="ex-home">'+left+'<div class="robot-stage">'+
      '<svg class="backup-model" viewBox="0 0 380 258" aria-label="Front view of the mobile base"><path fill="#20354a" d="M79 107h222v106H79zM156 60h68v46h-68z"/><path fill="#bdcdd5" d="M79 107l28-30h166l28 30zM79 174h222v29H79z"/><rect x="159" y="48" width="62" height="42" rx="10" fill="#13253b"/><path stroke="#18c3a0" stroke-width="7" d="M159 68h62M79 163h222"/><circle cx="190" cy="133" r="12" fill="#6ad8db"/><path stroke="#176853" fill="none" d="M159 67H65V40M205 132H330V95"/><g fill="#174b44" font-size="15"><text x="45" y="32">LiDAR</text><text x="302" y="88">Camera</text><text x="149" y="239">Mobile base</text></g></svg>'+
      canvas('world',amr?'AMR with labelled LiDAR, camera and drive wheels':'3D mobile manipulator')+'</div>'+right+'<small id="orbit-hint">Front view · mobile base</small></div>';
    worldAngle=amr?-.42:-.28;
    const c=$('world'),S=window.momaScene;
    drag('world',dx=>{worldAngle-=dx*.01;});
    redraw=()=>{
      if(!S||!c.clientWidth||!c.clientHeight)return;
      const w=c.clientWidth,h=c.clientHeight;
      if(!amr){
        S.begin(c,worldAngle,.19,5.2,4.48,[-.1,1.8,0]);
        S.robot(.46,0,-1.38,2.12,2.3,.31);S.finish();
      }else{
        S.begin(c,worldAngle,.32,4.1,3.2,[0,.72,0]);
        const g=c.getContext('2d');
        for(let i=1;i<4;i++){
          const ring=[];
          for(let j=0;j<=120;j++){
            const a=2*PI*j/120;
            ring.push(S.project([(1.05+i*.26)*cos(a),0,(1.05+i*.26)*sin(a)]));
          }
          line(g,ring,'#badbd3',1);
        }
        S.robot(0,0,0,0,0,0,'amr');S.finish();
        const front=cos(worldAngle)>=0?1:-1,side=sin(worldAngle)>0?1:-1;
        const mark=(name,p,x,y,anchor)=>{
          const [u,v]=S.project(p);
          const end=x+(anchor==='left'?7:-7);
          line(g,[[u,v],[end,y],[x,y]],'#fff',3.7);
          line(g,[[u,v],[end,y],[x,y]],'#08755c',1.6);
          dot(g,u,v,5,'white');dot(g,u,v,3,'#08755c');
          label(g,name,x,y+(name==='Drive wheel'?11:-12),'#075b4a',w<370?13:15,anchor);
        };
        mark('LiDAR',[0,1.38,0],w*.08,h*.2,'left');
        mark('Camera',[.26,.82,.94*front],w*.94,h*.29,'right');
        mark('Drive wheel',[1.04*side,.245,0],side*cos(worldAngle)>0?w*.91:w*.08,h*.88,side*cos(worldAngle)>0?'right':'left');
      }
      c.parentNode.classList.add('rendered');
      $('orbit-hint').textContent='Drag the model to rotate';
    };
  }
  // Horizontal ray intervals are shared by the LiDAR and pinhole camera.
  function intervals(dx,dz){
    const hit=[];
    dx=dx||1e-8;dz=dz||1e-8;
    for(const o of room){
      let near,far,nx,nz;
      if(o.r){
        const a=dx*dx+dz*dz,b=o.x*dx+o.z*dz,d=b*b-a*(o.x*o.x+o.z*o.z-o.r*o.r);
        if(d<0)continue;
        near=(b-sqrt(d))/a;far=(b+sqrt(d))/a;
        nx=(near*dx-o.x)/o.r;nz=(near*dz-o.z)/o.r;
      }else{
        const tx=o.x/dx-Math.abs(o.w/(2*dx)),tz=o.z/dz-Math.abs(o.d/(2*dz));
        near=Math.max(tx,tz);far=Math.min(2*o.x/dx-tx,2*o.z/dz-tz);
        nx=tx>tz?-Math.sign(dx):0;nz=tx>tz?0:-Math.sign(dz);
      }
      if(far>=near&&near>0)hit.push({o,near,far,nx,nz});
    }
    return hit.sort((a,b)=>a.near-b.near);
  }
  function cast(hits,dy,height){
    let t=dy<0?-height/dy:dy>0?(3.6-height)/dy:100,obj=dy>0?ceiling:floor,shade=1,top=false;
    for(const hit of hits){
      if(hit.near>=t)break;
      let entry=hit.near,above=height+entry*dy>hit.o.h;
      if(above){if(dy>=0)continue;entry=(hit.o.h-height)/dy;}
      if(entry>hit.far||entry>=t)continue;
      t=entry;obj=hit.o;top=above;shade=above?1.18:.84-.24*hit.nx-.12*hit.nz;
    }
    return {t,obj,shade,top};
  }
  function headingControl(){return slider('heading','Robot heading',-180,180,1,heading);}
  function orbit(id,turn){
    const c=$(id);
    let x,y;
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;};
    c.onpointermove=e=>{
      if(!c.hasPointerCapture(e.pointerId))return;
      turn((e.clientX-x)*.009,(e.clientY-y)*.008);x=e.clientX;y=e.clientY;redraw();
    };
  }
  const stops=[[242,62,56],[255,172,41],[244,222,78],[42,203,171],[56,137,247],[99,75,201]];
  const ramp=Array.from({length:1001},(_,i)=>{
    const t=i/200,j=Math.min(4,Math.floor(t));
    return stops[j].map((v,k)=>Math.round(v+(t-j)*(stops[j+1][k]-v)));
  });
  const rgbRamp=ramp.map(c=>'rgb('+c.join(',')+')');
  const band=n=>clamp(Math.round((n-2)*1000/6),0,1000);
  const keyBar='<div class="distance-key"><div><b>Red · near</b><b>Violet · far</b></div><i style="background:linear-gradient(90deg,'+stops.map(a=>'rgb('+a+')').join(',')+')"></i><div><span>≤ 2 m</span><span>3.2</span><span>4.4</span><span>5.6</span><span>6.8</span><span>8 m+</span></div></div>';
  function lidar(){
    content.innerHTML='<div class="split scans">'+panel('cloud','3D point cloud','Drag to orbit')+panel('scan','2D laser scan','360° · tap to aim')+'</div><div class="scan-caption">'+keyBar+'<p>Dots show range from the scanner. The white arrow is the AMR front. Each ring is 2 m apart.</p><button id="reset-scan" class="plain">Reset view</button></div><div class="ex-controls">'+headingControl()+slider('beam','Inspect beam',-180,180,1,beam)+'<span class="ex-meta" id="range" aria-live="polite"></span></div>';
    let pitch=.67,last,rows;
    orbit('cloud',(a,b)=>{cloudOrbit+=a;pitch=clamp(pitch+b,.12,1.53);});
    $('reset-scan').onclick=()=>{cloudOrbit=-.45;pitch=.67;$('heading').value=$('beam').value=0;redraw();};
    $('scan').onclick=e=>{
      const box=e.target.getBoundingClientRect();
      $('beam').value=Math.round(atan2(e.clientX-box.left-box.width/2,box.top+box.height/2-e.clientY)/rad);redraw();
    };
    redraw=()=>{
      heading=read('heading','°');beam=read('beam','°');
      const A=surface('cloud'),B=surface('scan');
      const zoom=Math.min((A.w-18)/18,(A.h-24)/(17.7*sin(pitch)+4.4*cos(pitch)));
      const ca=cos(cloudOrbit),sa=sin(cloudOrbit),sp=sin(pitch),cp=cos(pitch);
      function iso(x,z,y){
        return [A.w/2+zoom*(x*ca+z*sa),A.h/2-zoom*((z*ca-x*sa)*sp+(y-1.4)*cp)];
      }
      for(let i=-8;i<=8;i++){
        line(A.g,[iso(i,-8,0),iso(i,8,0)],'#20394c');
        line(A.g,[iso(-8,i,0),iso(8,i,0)],'#20394c');
      }
      const center=[B.w*.5,B.h*.5],s=Math.min(B.h-28,B.w-28)/17.8;
      const flat=(x,z)=>[center[0]+s*x,center[1]-s*z];
      for(let i=2;i<=8;i+=2){
        B.g.beginPath();B.g.arc(...center,s*i,0,2*PI);B.g.strokeStyle='#39536b';B.g.stroke();
        label(B.g,i+' m',...flat(-.707*i,.707*i),'#b2c5cf',10);
      }
      for(let i=0;i<360;i+=30)line(B.g,[center,flat(8*sin(i*rad),8*cos(i*rad))],'#29475b');
      if(last!==heading){
        last=heading;rows=[];
        for(let i=-720;i<720;i++){
          const angle=i/4,dx=sin(angle*rad),dz=cos(angle*rad),world=(angle+heading)*rad;
          const hits=intervals(sin(world),cos(world)),{t,obj}=cast(hits,0,.65),dots=[];
          if(!(i%3))for(let j=-32;j<=32;j+=2){
            const slope=Math.tan(j*rad),r=cast(hits,slope,.65),h=.65+slope*r.t;
            if(r.obj===ceiling)continue;
            dots.push([dx*r.t,dz*r.t,h,rgbRamp[band(r.t*hypot(1,slope))],r.obj===floor?.32:1]);
          }
          rows.push({angle,dx,dz,t,obj,dots});
        }
      }
      const size=clamp(zoom*.064,1.2,2.15);
      for(const {dx,dz,t,dots} of rows){
        dot(B.g,...flat(dx*t,dz*t),1.62,rgbRamp[band(t)]);
        for(const [x,z,h,color,alpha] of dots){
          const [cx,cy]=iso(x,z,h);
          A.g.fillStyle=color;A.g.globalAlpha=alpha;
          A.g.fillRect(cx,cy,size,size);
        }
      }
      A.g.globalAlpha=1;
      const {t,obj,dx,dz}=rows[(beam*4+720)%1440];
      for(const [g,project] of [[A.g,(x,z)=>iso(x,z,.65)],[B.g,flat]]){
        const u=project(0,0),v=project(dx*t,dz*t);
        line(g,[u,v],'#fff',1.4);dot(g,...v,5,'#fff');dot(g,...v,3,rgbRamp[band(t)]);
        const front=project(0,1),dir=atan2(front[1]-u[1],front[0]-u[0]);
        g.save();g.translate(...u);g.rotate(dir);g.beginPath();g.moveTo(11,0);g.lineTo(-7,-7);g.lineTo(-4,0);g.lineTo(-7,7);g.closePath();g.fillStyle='white';g.strokeStyle='#102237';g.lineWidth=2;g.stroke();g.fill();g.restore();
      }
      $('range').textContent=obj.name+' · '+f(t)+' m';
      label(B.g,'Front',B.w/2,13,'#dfecf9',12);
      label(B.g,'Rear',B.w/2,B.h-12,'#dfecf9',12);
      label(A.g,obj.name+' · '+f(t)+' m',14,18,'#fff',13,'left');
    };
  }
  const palette={Floor:'#334558',Ceiling:'#c2cfe4',Crate:'#f59849',Drum:'#32d4bc',Wall:'#7775ca'};
  function camera(initial=0){
    content.innerHTML=`<div class="vision-board">
      <div class="vision-stage">
        <div class="feed"><canvas id="rgb" tabindex="0" aria-label="AMR camera. Select a pixel by tapping or using the arrow keys."></canvas><span class="feed-tag" id="feed-info"></span></div>
        <div id="camera-modes" class="chips"><button>RGB</button><button>Depth</button><button>3D points</button><button>Semantic segmentation</button></div>
        <p id="pixel-hint" class="hint"></p>
      </div>
      <div class="vision-readings"><p class="type" id="pixel-title"></p>
        <div class="sample-box"><canvas id="magnify" width="99" height="99" aria-label="Magnified eleven by eleven RGB neighbourhood"></canvas><div><h3 id="obj-name"></h3><div id="rgb-sample"></div></div></div>
        <p id="cam-about"></p><div class="cam-keys" id="keys"></div>
        <div class="readout" id="probe" aria-live="polite"></div>
        <button class="plain" id="next-view"></button>
      </div>
    </div>
    <div class="ex-controls">${headingControl()}<div class="chips"><button class="plain" id="near-crate">Near crate</button><button class="plain" id="far-crate">Far crate</button><button class="plain" id="recenter">Reset view</button></div></div>
    <section class="pixel-lesson" aria-label="How depth works"><h3>From a pixel to a 3D point</h3>
      <div class="pixel-maths">
        <div><h4>Find the pixel</h4><p>The image has 640 columns and 400 rows. Starting at the top left, <b>u</b> counts across and <b>v</b> counts down. Each pixel stores red, green and blue values from 0 to 255.</p><output id="pixel-formula"></output><p>Colour tells us what a surface looks like. It doesn’t tell us how far away it is.</p></div>
        <div><h4>Measure depth</h4><p>This simulation casts a ray from the lens through the pixel to the first surface. Its forward distance is <b>Z</b>. A stereo camera can instead match the same feature in two aligned images.</p><output id="stereo-formula"></output><p>Example: two lenses 5 cm apart with a focal length of 380 pixels. A nearer feature shifts more between views. The shift shown here is predicted from the simulated depth.</p></div>
        <div><h4>Place the point</h4><p>The optical axis crosses this image at (320, 170). Subtract that point, divide by the focal length, then scale by Z. Camera axes are X right, Y down and Z forward.</p><output id="xyz-formula"></output><p>Repeat for every valid depth pixel to build a cloud. The straight-line range includes all three axes, so it can be longer than Z.</p></div>
      </div></section>`;
    let variant=initial===2?3:initial,px=156,py=148,yaw=-.52,pitch=.32,previous,points;
    const c=$('rgb'),g=c.getContext('2d'),buttons=[...$('camera-modes').children];
    const W=640,H=400,F=380,cx=320,cy=170;
    const raw=document.createElement('canvas');raw.width=c.width=W;raw.height=c.height=H;
    const source=raw.getContext('2d',{willReadFrequently:true});
    const lens=$('magnify').getContext('2d');lens.imageSmoothingEnabled=false;
    function choose(x,y){px=clamp(Math.round(x),0,W-1);py=clamp(Math.round(y),0,H-1);redraw();}
    c.onclick=e=>{
      if(variant===2)return;
      const rect=c.getBoundingClientRect(),s=Math.min(rect.width/W,rect.height/H);
      choose((e.clientX-rect.left-rect.width/2)/s+W/2,(e.clientY-rect.top-rect.height/2)/s+H/2);
    };
    c.onkeydown=e=>{
      const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(!deltas[e.key])return;
      e.preventDefault();const [x,y]=deltas[e.key];
      if(variant===2){yaw+=x*.08;pitch=clamp(pitch+y*.05,-.8,1.35);redraw();}
      else choose(px+x,py+y);
    };
    orbit('rgb',(x,y)=>{if(variant===2){yaw+=x;pitch=clamp(pitch+y,-.8,1.35);}});
    buttons.forEach((b,i)=>b.onclick=()=>{variant=i;redraw();});
    $('next-view').onclick=()=>{variant=(variant+1)%4;redraw();};
    $('recenter').onclick=()=>{$('heading').value=0;yaw=-.52;pitch=.32;variant=0;choose(156,148);};
    $('near-crate').onclick=()=>{$('heading').value=0;choose(285,326);};
    $('far-crate').onclick=()=>{$('heading').value=0;choose(320,230);};
    function plotCloud(X,Y,Z){
      g.fillStyle='#102637';g.fillRect(0,0,W,H);
      const co=cos(yaw),si=sin(yaw),cp=cos(pitch),sp=sin(pitch);
      function project(x,y,z){
        const right=co*x+si*(z-4),forward=co*(z-4)-si*x;
        return [320+right*40,216+40*((y+.55)*cp-forward*sp)];
      }
      for(let i=-7;i<=7;i++)line(g,[project(i,1,0),project(i,1,9)],'#243f53');
      for(let i=0;i<=9;i++)line(g,[project(-7,1,i),project(7,1,i)],'#243f53');
      for(const [x,y,z,rgb] of points){
        const [u,v]=project(x,y,z);
        g.fillStyle=rgb;g.fillRect(u,v,2.2,2.2);
      }
      const eye=project(0,0,0),point=project(X,Y,Z);
      line(g,[eye,point],'#e8f8fa',1.6);
      dot(g,...eye,5,'#fff');label(g,'Lens',eye[0],eye[1]+18,'#fff',15);
      dot(g,...point,9,'white');dot(g,...point,6,'#0a3646');dot(g,...point,3,'#65f4c6');
      label(g,'Z = '+f(Z)+' m',clamp(point[0],68,570),clamp(point[1]-21,43,376),'white',16);
    }
    redraw=()=>{
      heading=read('heading','°');
      if(previous!==heading){
        previous=heading;points=[];
        paintCamera(source,heading,0,-1,-1,points);
      }
      const b=(px-cx)/F,k=(py-cy)/F,a=heading*rad;
      const {t:Z,obj}=cast(intervals(sin(a)+b*cos(a),cos(a)-b*sin(a)),-k,1);
      const X=b*Z,Y=k*Z,range=hypot(X,Y,Z),shift=F*.05/Z;
      const rgb=Array.from(source.getImageData(px,py,1,1).data).slice(0,3);
      lens.fillStyle='#e6ebe6';lens.fillRect(0,0,99,99);lens.drawImage(raw,(5-px)*9,(5-py)*9,W*9,H*9);
      for(let i=0;i<99;i+=9){
        line(lens,[[0,i],[99,i]],'#1327384a');line(lens,[[i,0],[i,99]],'#1327384a');
      }
      lens.strokeStyle='white';lens.lineWidth=2;lens.strokeRect(45,45,9,9);
      $('pixel-title').textContent=['Colour pixel','Depth map','Camera point cloud','Semantic mask'][variant];
      $('obj-name').textContent=obj.name+' · ('+px+', '+py+')';
      $('rgb-sample').innerHTML='<i style="background:rgb('+rgb+')"></i>RGB '+rgb.join(', ');
      $('cam-about').textContent=[
        'The square enlarges 11 × 11 pixels around your selection. The centre cell is one colour sample. Switch to depth to see how far away its surface is.',
        'Each pixel now stores a forward distance. The colour scale makes those numbers visible. Compare the near and far crates below.',
        'Every fourth row and column contributes a point, coloured using its RGB pixel. The white line joins the lens to your selected point.',
        'The pixel now carries an object class instead of a distance. Both crates share one label even though they are at different depths.'
      ][variant];
      $('keys').innerHTML=variant===3?Object.keys(palette).map(k=>'<span class="ex-meta"><i style="--swatch:'+palette[k]+'"></i>'+k+'</span>').join(''):variant===1?keyBar:'';
      $('probe').textContent='Depth Z = '+f(Z)+' m\nRange = '+f(range)+' m\nXYZ = ('+[X,Y,Z].map(n=>f(n)).join(', ')+') m';
      $('next-view').textContent=['See depth →','Build 3D points →','See object classes →','Return to RGB →'][variant];
      $('pixel-formula').textContent='640 × 400 = 256,000 pixels\n(u, v) = ('+px+', '+py+')\n(R, G, B) = ('+rgb.join(', ')+')';
      $('stereo-formula').textContent='Z = focal length × spacing / shift\nShift ≈ '+f(shift,3)+' px\n380 × 0.05 / '+f(shift,3)+' ≈ '+f(Z)+' m';
      $('xyz-formula').textContent='X = ('+px+' − 320) × '+f(Z,3)+' / 380\nY = ('+py+' − 170) × '+f(Z,3)+' / 380\n(X, Y, Z) in metres\n('+[X,Y,Z].map(n=>f(n,3)).join(', ')+')\n√(X² + Y² + Z²) = '+f(range,3)+' m';
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===variant));
      $('feed-info').textContent='Simulated · '+['RGB','Depth','3D points','Classes'][variant];
      $('pixel-hint').textContent=variant===2?'Drag or use arrow keys to rotate. Select a different point in RGB or depth.':'Tap the image or use the arrow keys to select a pixel. Follow the calculation below.';
      c.classList.toggle('orbiting',variant===2);
      if(variant===2){plotCloud(X,Y,Z);return;}
      if(variant===0)g.drawImage(raw,0,0);
      else paintCamera(g,heading,variant===3?2:1,px,py);
      g.beginPath();g.arc(px,py,10,0,2*PI);g.strokeStyle='#0d2134';g.lineWidth=4;g.stroke();g.strokeStyle='white';g.lineWidth=2;g.stroke();dot(g,px,py,2,'white');
    };
  }
  const colours=Object.fromEntries(Object.entries(palette).map(([k,c])=>[k,c.slice(1).match(/../g).map(n=>parseInt(n,16))]));
  function paintCamera(g,heading,variant,px,py,cloud){
      const W=640,H=400,F=380,cy=170;
      const a=heading*rad,buf=g.createImageData(W,H),regions=new Map();

      for(let x=0;x<W;x++){
        const b=(x-W/2)/F,dx=sin(a)+b*cos(a),dz=cos(a)-b*sin(a),hits=intervals(dx,dz);
        for(let y=0;y<H;y++){
          const dy=(cy-y)/F,{t,obj,shade,top}=cast(hits,dy,1);
          const xx=t*dx,zz=t*dz,yy=1+t*dy;
          const i=(y*W+x)*4;
          let col=obj.c,k=shade*(1.085-t*.017);
          if(variant===2){
            col=colours[obj.name];k=1;
            if(x%4===0&&y%4===0){
              const dots=regions.get(obj)||[];
              dots.push([x,y]);regions.set(obj,dots);
            }
          }
          else if(variant===1){
            col=ramp[band(t)];k=1;
          }else if(obj===floor){
            k*=1.08-.015*t;
            if(Math.abs(xx-Math.round(xx))<.009||Math.abs(zz-Math.round(zz))<.009)k*=.73;
            if(Math.abs(Math.abs(xx)-.92)<.026){col=[253,198,81];}
            if(objects.some(o=>Math.abs(xx-o.x)<(o.r||o.w/2)+.15&&Math.abs(zz-o.z)<(o.r||o.d/2)+.13))k*=.66;
          }else if(obj.name==='Crate'){
            const u=Math.abs(xx-obj.x)/(obj.w/2),v=Math.abs(zz-obj.z)/(obj.d/2);
            if(Math.min(u,v)>.88||yy<.065||obj.h-yy<.06)k*=.74;
            else if(!top&&Math.abs(yy/obj.h-.5)<.027)k*=.75;
            if(!top&&Math.abs(xx-obj.x)<.105&&Math.abs(yy-obj.h*.72)<.065)col=[244,239,213];
          }else if(obj.name==='Drum'&&!top){
            if(Math.abs(yy/obj.h-.64)<.068)col=[219,236,224];
            if([.04,.34,.95].some(h=>Math.abs(yy/obj.h-h)<.02))k*=.55;
          }else if(obj.name==='Wall'){
            if(yy<.4)col=[69,87,99];
            else if(yy<.52)col=[17,155,129];
            else if(Math.abs(xx+zz-Math.round(xx+zz))<.006)k*=.7;
          }
          buf.data[i]=col[0]*k;buf.data[i+1]=col[1]*k;buf.data[i+2]=col[2]*k;buf.data[i+3]=255;
          if(cloud&&x%4===0&&y%4===0)cloud.push([b*t,-dy*t,t,'rgb('+buf.data[i]+','+buf.data[i+1]+','+buf.data[i+2]+')']);
        }
      }
      g.putImageData(buf,0,0);
      if(variant===2){
        const placed=[],seen=new Set();
        for(const [obj,pts] of [...regions].sort((a,b)=>b[1].length-a[1].length)){
          if(pts.length<200||seen.has(obj.name))continue;
          const [sx,sy]=pts.reduce(([u,v],[x,y])=>[u+x,v+y],[0,0]);
          let best=null,score=Infinity;
          for(const [x,y] of pts){
            if(x<48||x>592||y<19||y>381||(x<220&&y<70)||hypot(x-px,y-py)<50||placed.some(([u,v])=>Math.abs(x-u)<104&&Math.abs(y-v)<42))continue;
            const nearEdge=x<50||x>590||y<18||y>382||
              [-43,0,43].some(dx=>[-15,0,15].some(dy=>buf.data[((y+dy)*W+x+dx)*4]!==colours[obj.name][0]));
            const cost=hypot(x-sx/pts.length,y-sy/pts.length)+(nearEdge?400:0);
            if(cost<score){best=[x,y];score=cost;}
          }
          if(!best||score>=400)continue;
          placed.push(best);seen.add(obj.name);
          const [x,y]=best;
          g.fillStyle='#0d1d31de';g.beginPath();g.roundRect(x-43,y-15,86,30,7);g.fill();
          label(g,obj.name,x,y,'white',17);
        }
      }

  }
  function paintExamples(){
    document.querySelectorAll('canvas[data-example]').forEach(c=>{
      if(c.dataset.drawn)return;
      c.width=640;c.height=400;
      const g=c.getContext('2d');
      paintCamera(g,0,c.dataset.example==='mask'?2:0,-1,-1);
      c.dataset.drawn='true';
    });
  }
  document.addEventListener('lab-example',e=>{
    heading=0;dlg.showModal();title('camera',e.detail==='mask'?2:0);
  });
  document.addEventListener('draw-examples',paintExamples);
  paintExamples();
  function arm(inverse,point){
    const controls=inverse?slider('j1','Target X',.1,point?1.09:.86,.01,point?.x??.56)+slider('j2','Target Z',.04,.80,.01,point?.z??.32):
        slider('j1','Shoulder',5,110,1,72)+slider('j2','Elbow',-140,0,1,-82);
    content.innerHTML='<div class="split">'+panel('linkage','Arm in side view','X / Z · metres')+'<div class="arm-controls"><p class="type">Two-link model · 0.45 m + 0.35 m</p><h3>'+(inverse?'Choose a wrist target':'Set the joint angles')+'</h3><p>'+(inverse?'Tap the diagram or change the coordinates. The solver calculates a joint pair.':'Move either slider to see how both links contribute to the final wrist position.')+'</p>'+controls+'<div class="readout" id="joint-math" aria-live="polite"></div><span class="hint" id="limits"></span></div></div>';
    if(point){
      const box=content.querySelector('.arm-controls');
      box.querySelector('h3').textContent='Can the arm reach the marker?';
      box.querySelector('p:not(.type)').textContent='Starting at the marker’s X and Z. This side view ignores Y ('+f(point.y)+' m). Move the target to explore the 0.80 m reach limit.';
    }
    const a=.45,b=.35;
    let origin,unit;
    if(inverse)$('linkage').classList.add('target-picker');
    if(inverse)$('linkage').onclick=e=>{
      const rect=e.target.getBoundingClientRect();
      $('j1').value=(e.clientX-rect.left-origin[0])/unit;
      $('j2').value=(origin[1]-e.clientY+rect.top)/unit;redraw();
    };
    redraw=()=>{
      const {g,w,h}=surface('linkage');
      let t,q,x,z,ok=true;
      if(inverse){
        x=read('j1',' m',2);z=read('j2',' m',2);
        const c=(x*x+z*z-a*a-b*b)/(2*a*b);
        ok=Math.abs(c)<=1+1e-8;
        q=-Math.acos(clamp(c,-1,1));
        t=atan2(z,x)-atan2(b*sin(q),a+b*cos(q));
        $('joint-math').textContent=ok?'cos θ₂ = (X² + Z² − L₁² − L₂²) / (2L₁L₂)\nθ₂ = −acos('+f(c,3)+') = '+f(q/rad,1)+'°\nθ₁ = atan2(Z, X) − atan2(L₂ sin θ₂, L₁ + L₂ cos θ₂)\nShoulder = '+f(t/rad,1)+'°':'Target out of reach · '+f(hypot(x,z))+' m\nChoose a distance within 0.10–0.80 m.';
        $('limits').textContent=ok?'This solution keeps the elbow above the line to the target.':'The red cross marks your requested point. The arm stops at its reach limit.';
      }else{
        t=read('j1','°')*rad;q=read('j2','°')*rad;
        x=a*cos(t)+b*cos(t+q);z=a*sin(t)+b*sin(t+q);
        $('joint-math').textContent='X = L₁ cos θ₁ + L₂ cos(θ₁ + θ₂)\nZ = L₁ sin θ₁ + L₂ sin(θ₁ + θ₂)\nWrist = ('+f(x,3)+', '+f(z,3)+') m';
        $('limits').textContent='Angles are relative: the second link points at '+f((t+q)/rad,0)+'° from horizontal.';
      }
      const x1=a*cos(t),z1=a*sin(t),x2=x1+b*cos(t+q),z2=z1+b*sin(t+q);
      const xmin=Math.min(-.13,x1-.07,x2-.07),zmin=Math.min(-.1,z2-.1);
      const xmax=point?1.19:.97;
      unit=Math.min((w-48)/(xmax-xmin),(h-48)/(.91-zmin));origin=[w/2-(xmax+xmin)*unit/2,h/2+(.91+zmin)*unit/2];
      const P=(x,z)=>[origin[0]+x*unit,origin[1]-z*unit];
      const elbow=P(x1,z1),end=P(x2,z2),target=P(x,z);
      g.setLineDash([5,6]);g.strokeStyle='#99bcb1';g.lineWidth=1.25;g.beginPath();g.arc(...origin,.8*unit,-PI/2,0);g.stroke();
      line(g,[P(x,0),target,P(0,z)],'#55998c');g.setLineDash([]);
      line(g,[P(xmin,0),P(xmax-.03,0)],'#729d95');line(g,[P(0,zmin),P(0,.86)],'#729d95');
      label(g,'X',...P(xmax+.01,0),'#08624d');label(g,'Z',...P(0,.91),'#08624d');
      for(let k=.2;k<.9;k+=.2){
        label(g,f(k,1),...P(k,-.062),'#50716f',11);label(g,f(k,1),...P(-.065,k),'#50716f',11);
      }
      const size=clamp(unit*.065,11,29);
      for(const [start,stop] of [[origin,elbow],[elbow,end]]){
        line(g,[start,stop],'#213c53',size);
        line(g,[start,stop],'#cbd9de',size*.77);
        line(g,[start,stop],'#f4f9fa',size*.38);
      }
      for(const p of [origin,elbow,end]){
        dot(g,...p,size*.72,'#112940');dot(g,...p,size*.52,'#14ab89');dot(g,...p,size*.36,'#204054');
      }
      const [tx,tz]=target;
      if(!ok){line(g,[[tx-7,tz-7],[tx+7,tz+7]],'#b03830',3);line(g,[[tx-7,tz+7],[tx+7,tz-7]],'#b03830',3);}
      const msg='('+f(x)+', '+f(z)+') m',lx=clamp(tx,62,w-62),ly=clamp(tz-size-14,15,h-16);
      g.fillStyle=ok?'#087960':'#ab342f';g.beginPath();g.roundRect(lx-58,ly-13,116,26,6);g.fill();label(g,msg,lx,ly,'white');
    };
  }
  function marker(){
    content.innerHTML='<div class="cam-panel"><div class="feed">'+canvas('coordinate','Simulated camera and ArUco target')+'<span class="feed-tag" id="mark-tag"></span></div><div class="readings"><p class="type" id="stage"></p><h3 id="mark-title"></h3><p id="lesson-step"></p><div id="mark-math" class="readout"></div><div class="chips"><button class="plain" id="prev-step">Back</button><button class="button primary" id="next-step">Next step</button><button class="button primary" id="solve-marker" hidden>Try target in IK →</button></div></div></div><div class="ex-controls">'+slider('distance','Marker depth',.34,.97,.01,.50)+slider('offset','Marker right',-.15,.15,.01,.08)+'</div>';
    const c=$('coordinate'),g=c.getContext('2d');
    c.width=960;c.height=600;
    let step=0;
    function showStep(n){
      step=n;redraw();
      if(matchMedia('(max-width:890px)').matches){
        const top=c.getBoundingClientRect().top-dlg.querySelector('header').getBoundingClientRect().bottom;
        dlg.scrollTop+=top-8;
      }
    }
    $('prev-step').onclick=()=>showStep(Math.max(0,step-1));
    $('next-step').onclick=()=>showStep((step+1)%4);
    redraw=()=>{
      const depth=read('distance',' m',2),offset=read('offset',' m',2),F=520,side=.08;
      const cx=320,cy=200,px=F*side/depth,u=cx+offset*F/depth,v=cy+.04*F/depth;
      const d=F*side/px,r=(u-cx)*d/F,down=(v-cy)*d/F;
      // Camera optical right/down/forward -> base forward/left/up.
      const x=.12+d,y=+(.05-r).toFixed(8),z=.42-down;
      $('solve-marker').hidden=step!==3;
      $('solve-marker').onclick=()=>title('inverse',{x,y,z});
      const titles=['Find the four corners','Estimate depth','Recover the 3D point','Transform into the base'];
      const descriptions=[
        'A detector looks for a black square, straightens the image and reads the inner pattern. This simulated tag is ID 0 in the 4×4 dictionary.',
        'The tag faces the camera squarely. Its side is 80 mm and the focal length is 520 px. Move it farther away and its image shrinks.',
        'The image centre is (320, 200) px. Subtract this from the tag centre, then scale by depth divided by focal length.',
        'The fixed camera sits 12 cm forward, 5 cm left and 42 cm above the base origin. Its lens faces forward. Rotate the axes first, then add that offset.'
      ];
      const math=[
        'Centre = ('+f(u,1)+', '+f(v,1)+') px\nSide = '+f(px,1)+' px\nFrame = 640 × 400 px',
        'Z = focal length × size / pixels\nZ = 520 × 0.080 / '+f(px,2)+'\nDepth = '+f(d,3)+' m',
        'Right = ('+f(u,1)+' − 320) × '+f(d)+' / 520\nDown = ('+f(v,1)+' − 200) × '+f(d)+' / 520\nCamera XYZ (m)\n('+f(r,3)+', 0.040, '+f(d,3)+')\nRange = '+f(hypot(r,down,d),3)+' m',
        'Pbase = R × Pcamera + t\nX = '+f(d)+' + 0.12 = '+f(x)+' m\nY = 0.05 '+(r<0?'+':'−')+' '+f(Math.abs(r))+' = '+f(y)+' m\nZ = 0.42 − 0.04 = '+f(z)+' m'
      ];
      $('stage').textContent='Lesson '+(step+1)+' / 4';$('mark-title').textContent=titles[step];
      $('lesson-step').textContent=descriptions[step];$('mark-math').textContent=math[step];
      $('prev-step').disabled=step===0;$('next-step').textContent=step===3?'Replay lesson':'Next step';
      $('mark-tag').textContent=step===3?'BASE FRAME / metres':'SIM CAMERA / ID 0';
      g.setTransform(1.5,0,0,1.5,0,0);
      g.fillStyle='#102337';g.fillRect(0,0,640,400);
      if(step===3){
        const origin=[116,313],P=(X,Y,Z)=>[origin[0]+X*385-Y*165,origin[1]-Z*385-Y*103];
        for(let i=-3;i<=4;i++)line(g,[P(0,i*.1,0),P(1.15,i*.1,0)],'#29475b');
        for(let i=0;i<=11;i++)line(g,[P(i*.1,-.3,0),P(i*.1,.4,0)],'#29475b');
        const cam=P(.12,.05,.42),target=P(x,y,z);
        const axes=(o,ar)=>ar.forEach(([a,b,txt,co])=>{line(g,[o,[o[0]+a,o[1]+b]],co,3);label(g,txt,o[0]+a*1.23,o[1]+b*1.24,co,14);});
        g.setLineDash([6,6]);line(g,[origin,cam],'#8fc5dc',2);line(g,[target,P(x,y,0)],'#e8bc84',2);g.setLineDash([]);
        line(g,[cam,target],'#f6bd72',3);
        axes(origin,[[64,0,'X','#fa947e'],[-42,-26,'Y','#68e3b3'],[0,-55,'Z','#71baff']]);
        axes(cam,[[62,0,'Z','#71baff'],[40,25,'X','#fa947e'],[0,56,'Y','#68e3b3']]);
        for(const p of [cam,origin,target])dot(g,...p,6,'white');
        label(g,'Camera',cam[0],cam[1]-44,'#fff',17);label(g,'(0.12, 0.05, 0.42)',cam[0],cam[1]-22,'#a8cdd6',14);
        label(g,'Base (0, 0, 0)',origin[0],origin[1]+32,'white',16);
        const tagX=clamp(target[0],323,556);
        label(g,'Marker',tagX,63,'#ffc675',17);
        line(g,[[tagX,95],target],'#fdd69d',1);
        label(g,'('+f(x)+', '+f(y)+', '+f(z)+')',tagX,85,'#fdd69d',14);
        label(g,'Base: X forward   ·   Y left   ·   Z up',345,375,'#b7e4df',16);
        return;
      }
      const bg=g.createLinearGradient(0,0,0,400);bg.addColorStop(0,'#405969');bg.addColorStop(1,'#a3bec0');
      g.fillStyle=bg;g.fillRect(0,0,640,400);
      for(let i=-4;i<=4;i++)line(g,[[320+130*i,0],[320+130*i,400]],'#b7ced022',2);
      g.fillStyle='#344a58';g.fillRect(0,317,640,83);
      const half=px/2,h=px*1.05;
      g.fillStyle='#273e4d';g.fillRect(u-h*1.08,v+h,h*2.16,8);
      g.fillStyle='#536f7c';g.fillRect(u-h*.86,v+h+8,h*1.72,400);
      g.fillStyle='#aa6031';g.fillRect(u-h,v-h,2*h,2*h);
      g.fillStyle='#d78e52';g.fillRect(u-h+5,v-h+5,2*h-10,2*h-10);
      g.fillStyle='#e3ac79';g.fillRect(u-8,v-h,16,2*h);
      g.fillStyle='white';g.fillRect(u-half-6,v-half-6,px+12,px+12);
      g.fillStyle='black';g.fillRect(u-half,v-half,px,px);
      // OpenCV DICT_4X4_50, first marker: bytes 181, 50, MSB first.
      g.fillStyle='white';
      for(let i=0;i<16;i++)if(0xb532 & (1<<(15-i)))g.fillRect(u-half+(1+i%4)*px/6,v-half+(1+Math.floor(i/4))*px/6,px/6,px/6);
      for(let i of [-1,1])for(let j of [-1,1])dot(g,u+i*half,v+j*half,4,'#39f5ba');
      if(step===1){
        const y0=v-half-22;
        line(g,[[u-half,y0],[u+half,y0]],'#75ffcb',2);
        for(let i of [-1,1])line(g,[[u+i*half,y0-5],[u+i*half,y0+5]],'#75ffcb',2);
        label(g,f(px,1)+' px',u,y0-17,'white',16);
      }
      if(step===2){
        line(g,[[cx,cy],[u,cy],[u,v]],'#63f1cb',2);
        dot(g,cx,cy,5,'#ffb85a');dot(g,u,v,5,'#27e8ac');
        label(g,'Image centre',cx,cy-88,'white',15);
        line(g,[[cx,cy-75],[cx,cy]],'#ffb85a',1.6);
      }
      g.fillStyle='#102337eb';g.fillRect(0,350,640,50);
      label(g,'Depth '+f(d,3)+' m     ·     Camera range '+f(hypot(r,down,d),3)+' m',320,375,'white',17);
    };
  }
})();
