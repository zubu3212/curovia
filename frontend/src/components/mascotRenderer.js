import {
  CatmullRomCurve3, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, OrthographicCamera, Scene, Shape, ShapeGeometry, SphereGeometry,
  SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';

export function mountMascot(canvas, interaction, onFirstFrame, onGreeting) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const robot = new Group();
  scene.add(robot, new HemisphereLight(0xe0f4ee, 0x91aeb8, 1.25));
  const key = new DirectionalLight(0xfff5e8, 1.4);
  key.position.set(-3, 5, 5);
  const rim = new DirectionalLight(0x5cf2e7, 1.25);
  rim.position.set(3, 2, -4);
  scene.add(key, rim);

  const camera = new OrthographicCamera();
  camera.position.set(0, 0.36, 7);
  camera.lookAt(0, 0.06, 0);
  const sphere = new SphereGeometry(1, 40, 28);

  const shell = new MeshPhongMaterial({ color: 0xddeee8, shininess: 42, specular: 0x718f8f });
  const mint = new MeshPhongMaterial({ color: 0x72cfc1, shininess: 56, specular: 0xa6ddd6 });
  const ring = new MeshPhongMaterial({ color: 0xc6dedc, shininess: 45 });
  const glass = new MeshPhongMaterial({ color: 0x050e13, shininess: 85, specular: 0x233a43 });
  const screen = new MeshBasicMaterial({ color: 0x50f2f1 });
  const blush = new MeshBasicMaterial({ color: 0xf29fb6 });
  const heartbeatInk = new MeshBasicMaterial({ color: 0x145d61 });

  const oval = (material, position, dimensions, tilt = 0, parent = robot) => {
    const mesh = new Mesh(sphere, material);
    mesh.position.set(...position);
    mesh.scale.set(...dimensions);
    mesh.rotation.z = tilt;
    parent.add(mesh);
  };

  oval(mint, [0, .057, 0], [.42, .19, .36]);
  oval(shell, [0, -.76, 0], [.86, .86, .69]);
  oval(shell, [0, .94, 0], [1.01, .93, .79]);
  oval(mint, [0, 1.79, .145], [.39, .078, .29]);
  oval(ring, [0, .83, .543], [.78, .71, .31]);
  oval(glass, [0, .83, .581], [.735, .665, .306]);

  const eyeShape = new Shape();
  eyeShape.moveTo(-.166, -.028);
  eyeShape.bezierCurveTo(-.183, .139, .177, .139, .174, -.025);
  eyeShape.bezierCurveTo(.17, -.071, .057, -.038, 0, -.044);
  eyeShape.bezierCurveTo(-.055, -.05, -.159, -.078, -.166, -.028);
  const eyeGeometry = new ShapeGeometry(eyeShape, 22);
  const wavingArm = new Group();
  wavingArm.position.set(.748, -.39, .015);
  robot.add(wavingArm);
  const eyes = [-1, 1].map((side) => {
    oval(mint, [side * .93, .78, -.015], [.175, .265, .248]);
    oval(mint, [side * .748, -.39, .015], [.205, .24, .223]);
    const arm = side === 1 ? wavingArm : robot;
    const armShift = side === 1 ? wavingArm.position : { x: 0, y: 0, z: 0 };
    oval(shell, [side * .920 - armShift.x, -.60 - armShift.y, .055 - armShift.z], [.173, .35, .203], side * .24, arm);
    oval(mint, [side * .961 - armShift.x, -.865 - armShift.y, .093 - armShift.z], [.153, .097, .174], side * .24, arm);
    oval(shell, [side * .976 - armShift.x, -.951 - armShift.y, .107 - armShift.z], [.167, .155, .182], side * .20, arm);
    const eye = new Mesh(eyeGeometry, screen);
    eye.position.set(side * .285, .862, .883);
    eye.rotation.y = side * .15;
    robot.add(eye);
    oval(blush, [side * .428, .700, .823], [.075, .027, .017], side * .12);
    return eye;
  });

  const smileShape = new Shape();
  smileShape.moveTo(-.11, .012);
  smileShape.quadraticCurveTo(0, -.073, .11, .012);
  smileShape.quadraticCurveTo(.084, -.074, 0, -.086);
  smileShape.quadraticCurveTo(-.084, -.074, -.11, .012);
  const smile = new Mesh(new ShapeGeometry(smileShape, 20), screen);
  smile.position.set(0, .706, .887);
  robot.add(smile);

  const heart = new Shape();
  heart.moveTo(0, .085);
  heart.bezierCurveTo(-.115, .235, -.278, .155, -.25, .025);
  heart.bezierCurveTo(-.228, -.076, -.112, -.155, 0, -.25);
  heart.bezierCurveTo(.112, -.155, .228, -.076, .25, .025);
  heart.bezierCurveTo(.278, .155, .115, .235, 0, .085);
  const badge = new Mesh(new ExtrudeGeometry(heart, {
    depth: .033, bevelSize: .014, bevelThickness: .012, bevelSegments: 3, curveSegments: 20,
  }), mint);
  badge.position.set(0, -.67, .652);
  robot.add(badge);

  const pulse = new CatmullRomCurve3([
    [-.171, -.69], [-.086, -.69], [-.046, -.648], [-.008, -.737],
    [.037, -.607], [.074, -.69], [.167, -.69],
  ].map(([x, y]) => new Vector3(x, y, .704)), false, 'catmullrom', 0);
  robot.add(new Mesh(new TubeGeometry(pulse, 36, .011, 8, false), heartbeatInk));

  let lastAngle;
  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const halfHeight = 2.07;
    const halfWidth = halfHeight * width / height;
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    lastAngle = undefined;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let automaticAngle = 0;
  let startTime;
  let firstFrame = true;
  let lastTime = 0;
  let greetingStart = null;
  let greetedThisPass = false;
  const greetingDuration = 1450;
  let frame;
  const draw = (time) => {
    if (!canvas.clientWidth || !canvas.clientHeight) {
      frame = requestAnimationFrame(draw);
      return;
    }
    startTime ??= time;
    const seconds = Math.min((time - (lastTime || time)) / 1000, .05);
    lastTime = time;
    if (!reducedMotion.matches && !interaction.current.dragging && greetingStart === null && time - startTime > 450) {
      automaticAngle = (automaticAngle - seconds * Math.PI / 6) % (2 * Math.PI);
    }
    const angle = automaticAngle + interaction.current.angle * Math.PI / 180;
    const frontDistance = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    if (frontDistance > .58) greetedThisPass = false;
    if (!greetedThisPass && frontDistance < .33) {
      greetedThisPass = true;
      greetingStart = time;
      onGreeting(true);
    }
    if (greetingStart !== null && (time - greetingStart >= greetingDuration || frontDistance > .58)) {
      greetingStart = null;
      onGreeting(false);
    }
    if (angle !== lastAngle || !reducedMotion.matches) {
      robot.rotation.y = angle;
      const waveTime = greetingStart === null ? 0 : time - greetingStart;
      const lift = Math.max(0, Math.min(1, waveTime / 240, (greetingDuration - waveTime) / 250));
      wavingArm.rotation.z = reducedMotion.matches ? 0 : lift * (2.05 + .26 * Math.sin(waveTime / 100));
      const phase = (time - startTime) % 6500;
      const openness = !reducedMotion.matches && phase > 6150 && phase < 6320
        ? Math.max(.12, Math.abs(phase - 6235) / 85) : 1;
      for (const eye of eyes) eye.scale.y = openness;
      renderer.render(scene, camera);
      lastAngle = angle;
      if (firstFrame) {
        firstFrame = false;
        onFirstFrame();
      }
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    const geometries = new Set();
    const materials = new Set();
    robot.traverse((object) => {
      if (object.isMesh) {
        geometries.add(object.geometry);
        materials.add(object.material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
  };
}
