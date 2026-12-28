const projects = [
  {
    id: "moma",
    title: "Omron mobile manipulation",
    categories: ["Robotics"],
    label: "ROS 2 / Navigation",
    image: "moma.jpg",
    alt: "LD-250 mobile base and TM12-S arm in the UNSW robotics lab",
    caption: "Physical MoMa platform in the lab at UNSW Sydney.",
    summary: "How can a mobile base and a collaborative arm work together when they speak different control languages?",
    details: {
      "Context & constraints": "For my UNSW master’s thesis, I worked with an Omron LD-250 mobile base and a TM12-S arm. Their controllers operated separately, and the base did not expose the continuous velocity interface that Nav2 normally uses.",
      "System architecture": "My ARCL bridge converted the base’s odometry and LiDAR data into ROS 2 messages and coordinate transforms. I used SLAM Toolbox for mapping, AMCL for localisation and Nav2 for path planning. In Gazebo, I combined ArUco markers and depth data to locate the handle for MoveIt 2.",
      "Key trade-offs": "I translated planned paths into heading and distance commands so the base could retain its own safety controller. Closely spaced poses and delayed feedback led to stop-start movement. I kept grasp testing in simulation while wrist-camera integration remained unresolved.",
      "Verification & testing": "I inspected sensor data in RViz, visually compared maps and sent the physical robot to saved destinations. I tested path translation separately from the base’s built-in GoTo command.",
      "Results": "The physical base reached saved destinations. Nav2 generated paths, but the custom executor only partially followed them. I tested handle localisation and grasp planning in simulation. A complete physical navigation-to-grasp run remains unverified."
    },
    extra: ["gazebo.png", "Simulated mobile manipulator and cart in Gazebo."]
  },
  {
    id: "gimbal",
    title: "Automated orientation calibration",
    categories: ["Mechatronics"],
    label: "CAD / Motion control",
    image: "fixture-support.webp",
    alt: "Close-up of a printed support, fasteners and shaft opening on the orientation fixture",
    caption: "A detail from the bench: the shaft opening and countersunk bolts on the printed support.",
    summary: "I’m building a two-axis fixture to move a sensor through six gravity-referenced positions without manual repositioning.",
    details: {
      "Context & constraints": "The fixture must hold a 2.8 kg device, present each axis to gravity in both directions and account for a bench that may not be level. The operator should only need to load and unload the device.",
      "System architecture": "An Arduino UNO R4 WiFi sends step commands through TB6600 drivers to the nested frames. A BNO085 inertial sensor reports orientation independently of the motor commands. The design uses this signal for levelling and position correction.",
      "Key trade-offs": "I chose rectangular frames over circular rings to simplify fabrication and mounting. I also needed to check how much room the motor bodies left as the inner frame rotated.",
      "Verification & testing": "The sensor initially failed to initialise. With the SparkFun library on Wire1, I obtained quaternion readings. I then compared the visualisation with physical rotation and found that the displayed axes didn’t match the motion.",
      "Results": "I confirmed communication with the sensor. A motor test at a commanded outer angle of 90° reported −1.57° on the IMU’s outer channel and −176.84° on the inner channel. These readings flag a coordinate-mapping problem. The ±0.5° positioning target still needs independent verification across all six poses."
    }
  },
  {
    id: "force",
    title: "Precision force calibration",
    categories: ["Embedded"],
    label: "Embedded / Instrumentation",
    image: "actuator.webp",
    alt: "Linear actuator and load cell mounted inside a metal test fixture on a blue bench",
    caption: "Physical actuator and load-cell setup during bench testing.",
    summary: "I’m developing a force-controlled test rig. With the motor off, I traced a change in the load-cell signal over 100 seconds.",
    details: {
      "Context & constraints": "Testing a pedal force transducer requires a known compressive load. The contact plate must stay aligned while pressing down and remain attached when the actuator retracts.",
      "System architecture": "An Arduino Due controls a DC linear actuator through an H-bridge. An HX711 digitises the reference load-cell signal. My contact-head concept places a spring and a retained sliding plate under the load cell.",
      "Key trade-offs": "I chose to measure force directly because actuator travel alone cannot tell me how hard the fixture is pressing. A captive plate keeps the contact surface inside the housing during retraction, unlike a loose plate.",
      "Verification & testing": "Before tuning the controller, I switched the motor off, left the setup in place and compared the averaged raw readings over 100 seconds. This let me check signal stability without commanding any motion.",
      "Results": "The reading rose from 94,852 to 96,303 counts: a change of 1,451 counts in 100 seconds. That test revealed drift but did not establish its cause or a force error in newtons. Reference-load testing and repeatability checks are still needed."
    },
    extra: ["cutaway.png", "Proposed captive contact head: assembly and cutaway. Dimensions are illustrative."]
  },
  {
    "id": "ugv",
    "title": "UGV navigation & path planning",
    "image": "ugv.webp",
    "alt": "UGV sensor and navigation visualisation in Gazebo and RViz.",
    "caption": "UGV sensor and navigation visualisation in Gazebo and RViz.",
    "categories": [
      "Robotics"
    ],
    "label": "ROS / Gazebo",
    "summary": "I combined A* route planning with local obstacle avoidance for a ground vehicle.",
    "details": {
      "Context & constraints": "A global route needs local adjustments when the vehicle encounters obstacles.",
      "System architecture": "ROS Move Base, waypoint following, costmaps and DWA connected the map to motion commands.",
      "Testing & outcome": "I checked the routes and obstacle data in Gazebo and RViz before adapting the workflow to a UGV.",
      "What I learned": "A simulation workflow needed changes before use on the physical platform."
    },
    "status": null
  },
  {
    "id": "knee",
    "title": "Knee rehabilitation robot",
    "image": "knee.webp",
    "alt": "Knee rehabilitation mechanism CAD model.",
    "caption": "Knee rehabilitation mechanism CAD model.",
    "categories": [
      "Mechatronics",
      "AI & learning"
    ],
    "label": "SolidWorks / ANSYS",
    "summary": "I designed six mechanisms to guide knee movement and built two prototypes for comparison.",
    "details": {
      "Context & constraints": "The mechanism needed to guide knee motion while remaining portable.",
      "System architecture": "I compared mechanical designs in CAD and ANSYS. A separate TensorFlow experiment explored image classification.",
      "Testing & outcome": "Two designs reached prototyping. Limited training images prevented clinical conclusions from the classifier.",
      "What I learned": "Mechanical feasibility and clinical validation are separate requirements. The work is an engineering research prototype."
    },
    "status": null
  },
  {
    "id": "swarm",
    "title": "Cooperative TurtleBot3 swarm",
    "image": "swarm.webp",
    "alt": "Leader–follower experiment in Webots.",
    "caption": "Leader–follower experiment in Webots.",
    "categories": [
      "Robotics"
    ],
    "label": "Webots / Python",
    "summary": "I built a leader–follower simulation to see how robots coordinate their movement.",
    "details": {
      "Context & constraints": "Each follower needs to know how the leader is moving.",
      "System architecture": "A central Webots controller shared motion information between Python controllers.",
      "Testing & outcome": "I tested following behaviour in simulation. Interrupt handling and obstacle avoidance remained open problems.",
      "What I learned": "Coordination alone does not solve collision avoidance; local interruptions must take precedence when obstacles appear."
    },
    "status": null
  },
  {
    "id": "rescue",
    "title": "Borewell rescue robot",
    "image": "rescue.webp",
    "alt": "Borewell rescue mechanism CAD study.",
    "caption": "Borewell rescue mechanism CAD study.",
    "categories": [
      "Mechatronics",
      "Robotics"
    ],
    "label": "CAD / Sensors",
    "summary": "I prototyped a remotely operated soft gripper for narrow rescue spaces.",
    "details": {
      "Context & constraints": "A narrow shaft limits both the reach of a mechanism and the operator’s view.",
      "System architecture": "I modelled the gripper in SolidWorks and combined printed parts with sensors and Arduino control.",
      "Testing & outcome": "I built a prototype and studied the mechanism in ANSYS. Field performance was not established.",
      "What I learned": "A rescue application requires safety and load testing beyond a CAD or motion demonstration."
    },
    "status": null
  },
  {
    "id": "sanitizer",
    "title": "Autonomous sanitising robot",
    "image": "sanitizer.webp",
    "alt": "Physical sanitizing robot with water tank and spraying hardware.",
    "caption": "Physical sanitizing robot with water tank and spraying hardware.",
    "categories": [
      "Embedded",
      "Robotics"
    ],
    "label": "Arduino / Sensors",
    "summary": "I combined ultrasonic obstacle detection with infrared-triggered spraying.",
    "details": {
      "Context & constraints": "The mobile chassis needed to carry a liquid tank while navigating around obstacles.",
      "System architecture": "An Arduino processed range readings for navigation and an infrared signal for spraying.",
      "Testing & outcome": "I tested the control logic in Tinkercad and built a mobile prototype.",
      "What I learned": "Sensor placement and payload support are central to turning a circuit into a mobile prototype."
    },
    "status": null
  },
  {
    "id": "arm",
    "title": "Robot arm kinematics in V-REP",
    "image": "arm.webp",
    "alt": "Manipulator simulation from the original portfolio.",
    "caption": "Manipulator simulation from the original portfolio.",
    "categories": [
      "Robotics",
      "Robotics"
    ],
    "label": "CoppeliaSim / MoveIt",
    "summary": "I explored how joint rotations change the position of a robot’s gripper.",
    "details": {
      "Context & constraints": "Turning an upstream joint changes the pose of every link after it.",
      "System architecture": "I used forward kinematics in CoppeliaSim and explored arm planning in MoveIt.",
      "Testing & outcome": "I compared joint configurations and observed the resulting end-effector poses in simulation.",
      "What I learned": "Kinematics provides the geometric foundation; feasible planning also depends on joint limits and collisions."
    },
    "status": null
  },
  {
    "id": "tug",
    "title": "Airport tug design",
    "image": "tug.webp",
    "alt": "Airport tug design concepts.",
    "caption": "Airport tug design concepts.",
    "categories": [
      "Mechatronics",
      "Robotics"
    ],
    "label": "CAD / ROS 2",
    "summary": "I developed CAD concepts for an airport tug and explored camera integration in simulation.",
    "details": {
      "Context & constraints": "The vehicle and its sensors needed a shared simulation environment.",
      "System architecture": "I worked on tug concepts alongside ROS 2 camera integration in Gazebo and RViz.",
      "Testing & outcome": "I reviewed camera output in simulation and explored task planning with PlanSys2.",
      "What I learned": "Mechanical packaging and sensor placement influence how a platform is represented and tested in simulation."
    },
    "status": null
  },
  {
    "id": "rl",
    "title": "Q-learning in CliffWalking",
    "image": "rl.webp",
    "alt": "Reinforcement-learning development screenshot.",
    "caption": "Reinforcement-learning development screenshot.",
    "categories": [
      "AI & learning"
    ],
    "label": "Python / Reinforcement learning",
    "summary": "I trained a tabular agent to navigate a grid with a penalty for stepping off a cliff.",
    "details": {
      "Context & constraints": "The shortest path runs next to the hazard.",
      "System architecture": "A Python agent updated a table of action values using rewards from the Gym environment.",
      "Testing & outcome": "I implemented the learning loop and studied how the rewards influenced route choice.",
      "What I learned": "Training output needs an explicit evaluation protocol before drawing performance conclusions."
    },
    "status": "Experiment"
  },
  {
    "id": "ocr",
    "title": "Number-plate recognition",
    "image": "ocr.webp",
    "alt": "Original development screenshot from the number-plate recognition experiment.",
    "caption": "Original development screenshot from the number-plate recognition experiment.",
    "categories": [
      "AI & learning"
    ],
    "label": "Python / pytesseract",
    "summary": "An OCR experiment using pytesseract to extract text from a vehicle number plate.",
    "details": {
      "Context & constraints": "Explore how image content can be converted into machine-readable registration text.",
      "System architecture": "I used pytesseract in Python to extract text from a plate image and recorded the output.",
      "Testing & outcome": "I documented the recognition workflow with a development screenshot. I haven’t measured accuracy across different plate formats.",
      "What I learned": "OCR output needs validation across image quality, lighting and plate formats before production use."
    },
    "status": "Experiment"
  },
  {
    "id": "cv-learning",
    "title": "Colour segmentation",
    "example": "mask",
    "alt": "Colour-coded view of simulated crates, drums and room surfaces.",
    "caption": "The simulation supplies these labels. They give me a reference for comparing masks made from colour alone.",
    "categories": [
      "AI & learning"
    ],
    "label": "Python / OpenCV",
    "summary": "I’m learning to separate objects by colour and check where shadows break the mask.",
    "details": {
      "Context & constraints": "How can a camera distinguish the objects in front of it when light or viewpoint changes?",
      "System architecture": "I’m exploring how a change in lighting affects which pixels a colour threshold includes.",
      "Testing & outcome": "The example shows the simulator’s reference classes. I haven’t measured how closely a colour mask matches them.",
      "What I learned": "Lighting, camera perspective and image quality affect how well a method transfers between images."
    },
    "status": "Learning exercise"
  },
  {
    "id": "image-description",
    "title": "Image captioning",
    "example": "rgb",
    "alt": "Simulated camera view of crates and a green drum in an aisle.",
    "caption": "Sample input from the AMR camera simulation.",
    "categories": [
      "AI & learning"
    ],
    "label": "Vision-language models",
    "summary": "How would you describe the path ahead of the robot in one sentence?",
    "details": {
      "Goal": "A learning concept: give an image to an AI model and receive a concise description of what it shows.",
      "Example": "My sample caption: “A low crate sits in the aisle, with a green drum on the right.”",
      "Next step": "Connect a vision-language model and check its captions for missing or invented details. The sample caption is my own."
    },
    "status": "Planned concept"
  }
];

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const modal = $("dialog");
const imageTag = p => p.example ? `<canvas role="img" aria-label="${p.alt}" data-example="${p.example}"></canvas>` : '<img src="assets/images/' + p.image + '" alt="' + p.alt + '" loading="lazy">';
const plus = '<svg aria-hidden="true"><use href="#plus"/></svg>';

function showStudy(p) {
  modal.querySelector(".dialog-bar span").textContent = p.status || "Engineering case study";
  modal.querySelector("article").innerHTML = `
    <h2 id="case-title">${p.title}<span>.</span></h2><p>${p.summary}</p>
    <figure>${imageTag(p)}<figcaption>${p.caption}</figcaption></figure>
    <dl>${Object.entries(p.details).map(([key,val]) => `<dt>${key}</dt><dd>${val}</dd>`).join("")}</dl>
    ${p.extra ? `<figure><img src="assets/images/${p.extra[0]}" alt="${p.extra[1]}"><figcaption>${p.extra[1]}</figcaption></figure>` : ""}`;
  modal.showModal();
  modal.scrollTop = 0;
}
const notes={
  moma:['Master’s thesis · UNSW','Robot integration','ROS 2|Nav2|MoveIt 2|ARCL','The LD-250 base and TM12-S arm have separate controllers. The base doesn’t accept the continuous velocity commands Nav2 normally sends.','Get the base to a cart and locate its handle for the arm.','I bridged laser scans and odometry into ROS 2 and translated paths into heading and distance commands. In Gazebo, I combined depth and ArUco markers to locate the handle.','The base reached saved destinations. My path follower still stopped between some moves. I tested the grasp in simulation.'],
  gimbal:['Fixture development','Mechanical design and control','Arduino|BNO085|CAD|Stepper motors','A 2.8 kg device needs to stay secure while a fixture rotates it around two axes.','Align each sensor axis with gravity in both directions, even on a bench that isn’t level.','I designed nested rectangular frames and compared the motor angles with readings from a separate inertial sensor.','The sensor responded, but the reported axes didn’t match the physical motion. The ±0.5° target is still under test.'],
  force:['Bench testing','Instrumentation and control','Arduino Due|HX711|Load cell','A pedal force transducer needs a known load. Actuator travel alone can’t tell me how hard the fixture is pressing.','Apply a controlled compressive force and measure it independently.','I wired the actuator and reference load cell, then isolated the sensor by recording its output with the motor off.','The reading rose by 1,451 counts in 100 seconds. I need a reference load before I can express that drift in newtons.'],
  ugv:['Ground vehicle','Navigation software','ROS|A*|DWA|RViz','Plan a route around fixed obstacles and adjust it as the local map changes.'],
  knee:['Research prototype','Mechanism design','SolidWorks|ANSYS|TensorFlow','Compare ways to guide the knee through a controlled movement.'],
  swarm:['Simulation','Robot coordination','Webots|Python|TurtleBot3','Keep a group of robots following one leader in a shared environment.'],
  rescue:['Freelance project','Design and prototyping','SolidWorks|ANSYS|Arduino','Give an operator remote control of a soft gripper that fits inside a borewell.'],
  sanitizer:['Mobile prototype','Embedded control','Arduino|Ultrasonic|Infrared','Navigate around obstacles and activate the spray when the sensor detects a target.'],
  arm:['Simulation','Kinematics','V-REP|MoveIt','Predict the gripper position from a set of joint angles.'],
  tug:['Vehicle concept','Mechanical modelling','CAD|ROS 2|Gazebo','Check how the proposed camera view changes with its mounting position.'],
  rl:['Experiment','Policy training','Python|Gym|Q-learning','Study how the penalty for falling affects the route an agent takes.'],
  ocr:['Experiment','Image processing','Python|pytesseract','Read the characters on a number plate from an image.'],
  'cv-learning':['Learning exercise','Computer vision','Python|OpenCV','Compare a colour mask with the object labels supplied by the simulator.'],
  'image-description':['Planned concept','Example design','RGB|Vision-language models','A camera sees the scene as pixels. A useful caption has to describe the objects and their positions.','Describe what is visible without guessing what lies beyond the frame.','I chose an example from the AMR simulation and wrote a reference caption: “A low crate sits in the aisle, with a green drum on the right.”','The scene and reference caption are ready. Connecting and evaluating a model is the next step.']
};
const list=$('.cards');
const jump=document.createElement('select');
jump.setAttribute('aria-label','Jump to a project');
$('.section-head').append(jump);
function indexProjects(){
  jump.replaceChildren(new Option('Jump to a project…',''));
  for(const p of projects)if(!document.getElementById(p.id).hidden)jump.add(new Option(p.title,p.id));
}
jump.onchange=()=>{
  if(!jump.value)return;
  const target=document.getElementById(jump.value);
  target.focus({preventScroll:true});target.scrollIntoView({block:'start'});jump.value='';
};
projects.forEach(p=>{
  const card=document.createElement('article'),d=p.details,n=notes[p.id];
  card.id=p.id;card.className='card';card.tabIndex=-1;
  const [kind,role,tags,...copy]=n;
  const fields=copy.length===4?copy:[d['Context & constraints'],copy[0],d['System architecture'],d['Testing & outcome']];
  const terms=['Context','Objective','My contribution',p.id==='image-description'?'Next step':'Outcome'];
  card.innerHTML=`
    <div class="case-strip"><span>${p.label}</span><span>${kind}</span></div>
    <div class="case-body"><div class="case-lead">
      ${p.id==='moma'?'<div class="comparison"><div class="thumb">'+imageTag(p)+'<span>Hardware</span></div><div class="thumb"><img src="assets/images/gazebo.png" alt="Cart and MoMa in Gazebo" loading="lazy"><span>Gazebo</span></div></div>':'<div class="thumb">'+imageTag(p)+'</div>'}
      <h3>${p.title}</h3>
      <p class="role">My role <strong>${role}</strong></p>
      <p>${p.summary}</p>
      <ul>${tags.split('|').map(t=>'<li>'+t+'</li>').join('')}</ul>
    </div>
    <div class="case-copy">
      <dl>${fields.map((v,i)=>'<div><dt><span>'+terms[i]+'</span></dt><dd>'+v+'</dd></div>').join('')}</dl>
      <button aria-label="${p.status?'Explore':'Read case study'}: ${p.title}" aria-haspopup="dialog">${p.example?'Open camera example':p.status?'Explore':'Read case study'} ${plus}</button>
    </div></div>`;
  list.append(card);
  card.querySelector('button').onclick=()=>{
    if(p.example)document.dispatchEvent(new CustomEvent('lab-example',{detail:p.example}));
    else showStudy(p);
  };
});
indexProjects();
$(".dialog-bar button").onclick = () => modal.close();
modal.onclick = e => { if (e.target === modal) modal.close(); };

const filters = all(".filters button");
filters.forEach(button => button.onclick = () => {
  filters.forEach(f => f.setAttribute("aria-pressed", f === button));
  projects.forEach(p => {
    $("#" + p.id).hidden = button !== filters[0] && !p.categories.includes(button.textContent);
  });
  indexProjects();
});

const menu = $(".menu");
function toggleNav(open) {
  menu.setAttribute("aria-expanded", open);
  $("#nav").classList.toggle("open", open);
}
document.addEventListener("click", event => {
  toggleNav(Boolean(event.target.closest(".menu")) && menu.getAttribute("aria-expanded") === "false");
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (menu.getAttribute("aria-expanded") === "true") menu.focus();
    toggleNav(false);
  }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest("header")) toggleNav(false);
});
const links = all("nav a");
const sections = links.map(link => $(link.hash));
function updateLocation() {
  const atBottom = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
  const current = atBottom ? sections.at(-1) : sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .33).at(-1);
  links.forEach((link, i) => {
    if (sections[i] === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
addEventListener("scroll", updateLocation, {passive:true});
addEventListener("resize", updateLocation);
updateLocation();
