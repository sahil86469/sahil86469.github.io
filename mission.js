// A planar arm demonstration and a small grid-based navigation exercise.
(() => {
  const cols=16, rows=10, start=[2,7], dock=[13,2];
  const racks=[[3,2,3,2],[7,5,2,4],[10,2,1,2],[12,6,3,1],[12,0,3,1]];
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  const free=([x,y])=>x>=0 && x<cols && y>=0 && y<rows &&
    !racks.some(([i,j,w,h])=>x>=i && x<i+w && y>=j && y<j+h);
  function path(from,to){
    const queue=[[from]], seen=new Set([String(from)]);
    for(const route of queue){
      const [x,y]=route.at(-1);
      if(same([x,y],to)) return route;
      for(const p of [[x+1,y],[x,y-1],[x-1,y],[x,y+1]]){
        if(free(p) && !seen.has(String(p))){
          seen.add(String(p));
          queue.push([...route,p]);
        }
      }
    }
    return [];
  }

  window.startMission=host=>{
    host.innerHTML=`
    <div class="mission">
      <section class="sheet">
        <div class="rail"><h3>Robot anatomy</h3><button id="reach" aria-pressed="false">Show workspace</button></div>
        <canvas id="anatomy" tabindex="0" aria-label="3D mobile manipulator. Drag or use left and right arrows to rotate. Home resets the view."></canvas>
        <div class="notes">
          <h4>RRR arm <span id="jointValues"></span></h4>
          <p id="workText">Three revolute joints: the shoulder lifts, the elbow changes reach and the wrist keeps the gripper pointing down.</p>
          <h4>Autonomous mobile robot</h4>
          <p>The front camera sees objects. The lower LiDAR measures distances to obstacles around the base.</p>
        </div>
      </section>
      <section class="sheet">
        <div class="rail"><h3 id="feedTitle">3D navigation</h3><div class="drive-tools"><button id="viewMode">2D map</button><button id="restart">Reset</button></div></div>
        <div class="monitor">
          <canvas id="route" tabindex="0" aria-label="Select a waypoint or the pickup ring. Use arrow keys to move and Enter to drive." aria-describedby="guide"></canvas>
          <div id="wrist" hidden>
            <svg viewBox="0 0 480 300" aria-hidden="true">
              <defs><pattern id="mat" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" stroke="#65797c" stroke-width="1"/></pattern></defs>
              <rect width="480" height="300" fill="#48595d"/><rect width="480" height="300" fill="url(#mat)"/>
              <g stroke="#cce9df" stroke-width="2"><path d="M30 60V30H60M420 30H450V60M450 240V270H420M60 270H30V240"/></g>
              <g id="fingers" fill="#1c292e" stroke="#aec0c1" stroke-width="4">
                <path id="jawL" d="M-60 116H129V184H-60Z"/><path id="jawR" d="M540 116H351V184H540Z"/>
              </g>
            </svg>
            <button id="cube" aria-label="Pick up the orange block">
              <svg viewBox="0 0 100 100" aria-hidden="true"><rect x="1" y="1" width="98" height="98" rx="7" fill="#be5214"/><rect x="5" y="4" width="90" height="89" rx="4" fill="#ff993d"/><path stroke="#fff2be" d="M40 50H60M50 40V60"/></svg>
            </button>
            <span id="cameraTag">WRIST CAM · SIM</span>
          </div>
        </div>
        <div class="notes" aria-live="polite">
          <div id="key"><span>AMR</span><span>LiDAR hits</span><span>Pickup</span></div>
          <h4 id="phase"></h4><p id="guide"></p>
          <button id="advance"></button>
        </div>
      </section>
    </div>`;
    const get=id=>host.querySelector('#'+id);
    const model=get('anatomy'), map=get('route'), S=window.momaScene;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let state, route, cursor, pos, yaw, show, progress, frame, waypoint;
    let flat=false, heading=Math.PI/2, zoom=0, floorPoint;
    get('viewMode').onclick=()=>{
      flat=!flat;
      updateView();
      drawMap();
    };
    function updateView(){
      set('viewMode',flat?'3D view':'2D map');
      set('feedTitle',flat?'2D navigation':'3D navigation');
    }
    const set=(id,text)=>get(id).textContent=text;
    function status(title,guide,action){
      set('phase',title);set('guide',guide);set('advance',action);
      get('advance').hidden=!action;
    }
    function reset(){
      cancelAnimationFrame(frame);
      state='ready';route=[];cursor=dock;pos=start;yaw=show?0:-.12;progress=0;waypoint=null;
      get('wrist').hidden=true;get('key').hidden=map.hidden=false;
      map.tabIndex=0;get('cube').disabled=false;
      zoom=0;heading=Math.PI/2;flat=false;
      get('viewMode').hidden=false;updateView();
      status('Choose a destination','Select the pickup ring to drive straight there, or click open floor to add a stop on the way.','Drive to pickup →');
      draw();
    }
    function animate(duration,update,done){
      const t=performance.now();
      const step=now=>{
        const v=reduced?1:Math.max(0,Math.min(1,(now-t)/duration));
        update(v);
        if(v<1)frame=requestAnimationFrame(step);
        else done();
      };
      frame=requestAnimationFrame(step);
    }
    function drive(goal){
      if(state!=='ready')return;
      if(!free(goal)){
        set('guide','That cell is occupied. Select the open floor or the green pickup ring.');
        return;
      }
      state='moving';map.tabIndex=-1;
      waypoint=goal;
      route=[...path(start,goal),...path(goal,dock).slice(1)];
      status('Driving to the workbench','The route follows free cells. Each blue dot marks the first surface hit by a simulated laser beam.','');
      const angle=i=>Math.atan2(route[i+1][0]-route[i][0],route[i+1][1]-route[i][1]);
      const turn=(from,to,v)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*v;
      const smooth=v=>v*v*(3-2*v);
      animate((route.length-1)*305+950,v=>{
        zoom=smooth(Math.min(1,v*7));
        const t=Math.min(1,Math.max(0,(v-.09)/.85))*(route.length-1);
        const i=Math.min(Math.floor(t),route.length-2);
        heading=turn(i?angle(i-1):Math.PI/2,angle(i),smooth(Math.min(1,(t-i)*3)));
        if(v>.94)heading=turn(heading,Math.PI,smooth((v-.94)/.06));
        pos=route[i].map((a,k)=>a+(t-i)*(route[i+1][k]-a));
        drawMap();
      },()=>{
        state='camera';yaw=-.12;get('viewMode').hidden=true;
        map.hidden=get('key').hidden=true;get('wrist').hidden=false;
        set('feedTitle','Wrist camera');
        status('Select the orange block','The base has stopped. The wrist camera looks down between the gripper fingers. Select the block to lower the arm, close the fingers and lift.','');
        draw();get('cube').focus({preventScroll:true});
      });
    }
    get('cube').onclick=()=>{
      if(state!=='camera')return;
      state='lifting';get('cube').disabled=true;
      status('Grasping the block','The wrist compensates as the shoulder and elbow rotate, keeping the fingers vertical.','');
      animate(2500,v=>{progress=v;draw();},()=>{
        state='done';set('feedTitle','Wrist camera · holding');
        status('Block lifted','The base stayed still during the grasp. Watch the three joint angles change together on another run.','Run again');
        get('advance').focus({preventScroll:true});
      });
    };
    get('advance').onclick=()=>{if(state==='done'){reset();map.focus();}else drive(dock);};
    get('restart').onclick=reset;
    map.onclick=e=>{
      const r=map.getBoundingClientRect();
      const x=e.clientX-r.left,y=e.clientY-r.top;
      drive(flat?[Math.floor(x*cols/r.width),Math.floor(y*rows/r.height)]:floorPoint(x,y));
    };
    map.onkeydown=e=>{
      if(state!=='ready')return;
      const delta={ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0]}[e.key];
      if(delta){
        e.preventDefault();
        cursor=cursor.map((v,i)=>Math.max(0,Math.min([cols,rows][i]-1,v+delta[i])));
        set('guide','Cell '+(cursor[0]+1)+', '+(cursor[1]+1)+' · '+(!free(cursor)?'Occupied':same(cursor,dock)?'Pickup · Enter to drive':'Free · Enter to drive via this cell'));
        drawMap();
      }else if(e.key==='Enter'||e.key===' '){e.preventDefault();drive(cursor);}
    };
    function drawMap(){
      if(!flat)return drawWorld();
      const g=map.getContext('2d'),d=Math.min(devicePixelRatio,2);
      map.width=Math.round(map.clientWidth*d);map.height=Math.round(map.clientHeight*d);
      g.setTransform(map.width/cols,0,0,map.height/rows,0,0);
      g.fillStyle='#11252e';g.fillRect(0,0,cols,rows);
      g.fillStyle='#25404a';
      for(let x=0;x<cols;x++)g.fillRect(x,0,.025,rows);
      for(let y=0;y<rows;y++)g.fillRect(0,y,cols,.025);
      g.lineWidth=.04;g.strokeStyle='#869ca1';g.fillStyle='#415761';
      for(const r of racks){g.fillRect(...r);g.strokeRect(...r);}
      function circle(x,y,r,color,outline=false){
        g.beginPath();g.arc(x,y,r,0,Math.PI*2);
        if(outline){g.strokeStyle=color;g.stroke();}else{g.fillStyle=color;g.fill();}
      }
      const [x,y]=pos.map(v=>v+.5);
      for(let r=1;r<=4;r++)circle(x,y,r,'#30545d',true);
      // March rays from the robot to the first occupied cell or boundary.
      for(let n=0;n<300;n++){
        const a=n*Math.PI/150, dx=Math.cos(a)*.04,dy=Math.sin(a)*.04;
        let u=x,v=y;
        while(free([Math.floor(u),Math.floor(v)])){u+=dx;v+=dy;}
        circle(u-dx,v-dy,.045,'#75daff');
      }
      const green='#9ff4a1';
      g.lineWidth=.085;g.strokeStyle=green;g.setLineDash(route.length?[]:[.2,.14]);
      g.beginPath();
      for(const [i,j] of route.length?route:path(start,dock))g.lineTo(i+.5,j+.5);
      g.stroke();g.setLineDash([]);
      if(waypoint)circle(waypoint[0]+.5,waypoint[1]+.5,.18,'#fff');
      circle(13.5,2.5,.45,green,true);circle(13.5,2.5,.18,green);
      g.fillStyle=green;g.font='bold .45px DM, sans-serif';g.textAlign='center';g.fillText('PICKUP',13.5,1.75);
      circle(x,y,.44,'#fff');circle(x,y,.31,'#14896f');circle(x,y,.14,'#fff');
      if(state==='ready'&&map.matches(':focus-visible')){
        g.strokeStyle='white';g.strokeRect(cursor[0],cursor[1],1,1);
      }
    }
    // Render the same grid and laser intersections in an oblique, tracking view.
    function drawWorld(){
      const scale=2.7, w=map.clientWidth,h=map.clientHeight;
      if(!w||!h)return;
      const g=map.getContext('2d');
      const lerp=(a,b)=>a+(b-a)*zoom;
      const point=(x,y,z=0)=>[x*scale,z,y*scale];
      const [x,y]=pos.map(n=>n+.5);
      S.begin(map,lerp(-.23,-.49),lerp(.84,.48),scale*lerp(18.6,6.7),scale*lerp(11.6,4.3),
        point(lerp(8,x),lerp(5,y),lerp(.38,1.4)));
      const project=(...args)=>S.project(point(...args));
      const [ox,oy]=project(0,0),[xx,xy]=project(1,0),[yx,yy]=project(0,1);
      const a=xx-ox,b=xy-oy,c=yx-ox,d=yy-oy;
      floorPoint=(u,v)=>[Math.floor(((u-ox)*d-(v-oy)*c)/(a*d-b*c)),
        Math.floor(((v-oy)*a-(u-ox)*b)/(a*d-b*c))];
      function trace(points,color,width=1,fill=false){
        g.beginPath();
        for(const p of points)g.lineTo(...project(...p));
        g.strokeStyle=color;g.lineWidth=width;g.stroke();
        if(fill){g.fillStyle=fill;g.fill();}
      }
      function ring(x,y,r,color,width){
        trace(Array.from({length:65},(_,i)=>[x+r*Math.cos(i*Math.PI/32),y+r*Math.sin(i*Math.PI/32)]),color,width);
      }
      g.fillStyle='#11232e';g.fillRect(0,0,w,h);
      trace([[0,0],[cols,0],[cols,rows],[0,rows],[0,0]],'#83a4ad',2,'#273f4b');
      for(let i=0;i<=cols;i++)trace([[i,0],[i,rows]],'#44616c');
      for(let j=0;j<=rows;j++)trace([[0,j],[cols,j]],'#44616c');
      const green='#acff98';
      g.setLineDash(route.length?[]:[5,4]);
      trace((route.length?route:path(start,dock)).map(([u,v])=>[u+.5,v+.5,.03]),green,2.5+zoom*2);
      g.setLineDash([]);
      if(waypoint)ring(waypoint[0]+.5,waypoint[1]+.5,.25,'white',2);
      ring(13.5,2.5,.47,green,3);ring(13.5,2.5,.14,green,3);
      ring(x,y,.57,'#64e6df',1.6);
      for(const [i,j,n,m] of racks){
        const bench=j===0;
        for(let u=i;u<i+n;u++)for(let v=j;v<j+m;v++){
          const center=z=>point(u+.5,v+.5,z);
          const height=bench?1.05:1.95;
          S.shadow(center(.01),2,.95,.32);
          S.box(center(height/2),2.59,height,2.59,bench?[144,163,168]:[89,121,140],.07);
          S.box(center(height+.06),2.64,.12,2.64,bench?[211,221,216]:[137,166,178],.09);
          if(!bench){
            S.box(center(height+.135),.28,.04,2.52,[68,95,111],0,.08);
            S.box(point(u+.5,v+.99,1.32),.65,.33,.035,[238,226,185],0,.1);
          }
        }
        if(bench)S.box(point(13.5,.6,1.54),.75,.74,.75,[255,143,44],.04);
      }
      S.mobile(x*scale,y*scale,heading);
      S.finish();
      // Display first returns as an overlay, like a scan in RViz.
      g.fillStyle='#77deff';
      for(let i=0;i<360;i++){
        const rad=i*Math.PI/180;
        const dx=Math.cos(rad)*.04,dy=Math.sin(rad)*.04;
        let u=x,v=y;
        while(free([Math.floor(u),Math.floor(v)])){u+=dx;v+=dy;}
        const [sx,sy]=project(u,v,.42);
        g.fillRect(sx-1,sy-1,2+zoom,2+zoom);
      }
      if(state==='ready'){
        const [px,py]=project(13.5,2.5);
        g.fillStyle='#11232e';g.fillRect(px-27,py-31,54,15);
        g.font='bold 11px DM, sans-serif';g.textAlign='center';g.fillStyle=green;
        g.fillText('PICKUP',px,py-20);
        if(map.matches(':focus-visible')){
          const [i,j]=cursor;
          trace([[i,j],[i+1,j],[i+1,j+1],[i,j+1],[i,j]],'#fff',2);
        }
      }
    }
    map.onfocus=map.onblur=()=>{if(!map.hidden)drawMap();};
    function drawRobot(){
      const w=model.clientWidth,h=model.clientHeight;
      if(!w||!h)return;
      const g=model.getContext('2d'),front=-Math.PI/2;
      const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
      const down=ease(progress/.42),grasp=ease((progress-.42)/.18),up=ease((progress-.6)/.4);
      const wristY=2.3-down*.84+up*1.03;
      const reach=2.12, focus=[-.49,1.83,0];
      S.begin(model,yaw,.16,show?7.4:5.95,show?5.6:4.85,show?[0,2.4,0]:focus);
      if(show){
        const points=[];
        for(let n=0;n<=120;n++){
          const angle=Math.PI*n/120;
          points.push(S.project([2.98*Math.cos(angle),1.69+2.98*Math.sin(angle),0]));
        }
        g.beginPath();
        for(const [x,y] of points)g.lineTo(x,y);
        g.closePath();g.fillStyle='#0f916c1c';g.fill();
        g.setLineDash([5,4]);g.strokeStyle='#27836f';g.lineWidth=1.4;g.stroke();g.setLineDash([]);
      }
      if(map.hidden){
        S.box([-reach,.23,0],1.08,.46,.83,[131,155,157],.05);
        S.box([-reach,.51,0],1.22,.1,.96,[203,215,216],.04);
        S.box([-reach,.69+1.03*up,0],.28,.26,.28,[255,136,34],.02);
      }
      const arm=S.robot(0,0,front,reach,wristY,.31-.12*grasp,'mission');
      S.finish();
      const angles=[arm.theta,-2*arm.bend,front-arm.theta+2*arm.bend];
      set('jointValues',angles.map((a,i)=>'J'+(i+1)+' '+Math.round(a*180/Math.PI)+'°').join('  ·  '));
      const font=w<410?10:12;
      function pin(text,point,left,row){
        const [x,y]=S.project(point),tx=left?10:w-10,ty=h*row;
        g.font='bold '+font+'px DM, sans-serif';
        const length=g.measureText(text).width,end=tx+(left?1:-1)*(length+6);
        g.beginPath();g.moveTo(x,y);g.lineTo(end,ty);
        g.strokeStyle='white';g.lineWidth=3;g.stroke();
        g.strokeStyle='#146553';g.lineWidth=1.15;g.stroke();
        g.fillStyle='#146553';g.beginPath();g.arc(x,y,3.6,0,Math.PI*2);g.fill();
        g.strokeStyle='#fff';g.stroke();
        g.textAlign=left?'left':'right';g.textBaseline='middle';
        g.lineWidth=4;g.strokeStyle='#f6f9f5';g.strokeText(text,tx,ty);
        g.fillStyle='#12493e';g.fillText(text,tx,ty);
      }
      pin('J1 · Shoulder',arm.shoulder,false,.32);
      pin('J2 · Elbow',arm.elbow,false,.095);
      pin('J3 · Wrist',arm.wrist,true,.17);
      pin('Wrist cam',[-reach,wristY-.5,.24],true,.56);
      pin('AMR camera',[0,.82,.91],false,.64);
      pin('LiDAR',[0,.425,.91],false,.87);
      get('jawL').setAttribute('transform','translate('+62*grasp+' 0)');
      get('jawR').setAttribute('transform','translate('+(-62*grasp)+' 0)');
      get('cube').style.transform='scale('+(0.75+.25*down)+')';
    }
    get('reach').onclick=()=>{
      show=!show;
      if(show)yaw=0;
      get('reach').setAttribute('aria-pressed',String(show));
      set('reach',show?'Hide workspace':'Show workspace');
      set('workText',show?'Shaded area: the upper half of the wrist’s ideal reach. Two equal links set the outer radius. Joint limits, the base and nearby objects reduce usable space.':'Three revolute joints: the shoulder lifts, the elbow changes reach and the wrist keeps the gripper pointing down.');
      drawRobot();
    };
    let last;
    model.onpointerdown=e=>{last=e.clientX;model.setPointerCapture(e.pointerId);};
    model.onpointermove=e=>{
      if(!model.hasPointerCapture(e.pointerId))return;
      yaw+=(last-e.clientX)*.012;last=e.clientX;drawRobot();
    };
    model.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();yaw=e.key==='Home'?-.12:yaw+(e.key==='ArrowLeft'?-.14:.14);drawRobot();
    };
    function draw(){drawRobot();if(!map.hidden)drawMap();}
    reset();
    return {draw,stop:()=>cancelAnimationFrame(frame)};
  };
})();
