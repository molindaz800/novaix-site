/* The live floor only. All motion follows the office clock, including the camera.
 * The bundled scene owns Three, rig restoration, hand-offs, sleep and pause. */
(() => {
  'use strict';
  const {sin, cos, PI, min, max} = Math;
  const ease = x => {
    x = min(1, max(0, x));
    return x * x * (3 - 2 * x);
  };
  const beat = (t, start, end, fade = .4) =>
    ease((t - start) / fade) * ease((end - t) / fade);
  const gold = 0xffbc66, ice = 0x7ceeff;
  const colors = [0xff87b4, 0x60efb7, gold, 0xff993a, 0xff647d, ice, 0xd096ff, 0x5ff1cd, 0xffd065];

  // Right hands carry the original paperwork. Add gestures before the scene
  // attaches props, using the same pose cache as the hand-off animation.
  function performers({rigs, prime, pairs, savePose, turn, X, Y, Z, Vector3}) {
    const team = rigs.map(rig => rig || prime);
    const lanes = team.map((_, i) => pairs.findIndex(p => p.clerk === i || p.sender === i));
    const tempo = [4.1, 5.3, 5, 3.9, 5.7, 4.7, 4.6, 6.2, 4.9];
    let last = null, pickedAt = 0, greeting = 0, wavePhase = 0;
    const from = new Vector3(), to = new Vector3(), axis = new Vector3();
    const rotation = prime.root.quaternion.clone();

    // Aim each segment from its actual pose. Older skeletons keep the three
    // bones as siblings; newer ones have a joint-local elbow and wrist.
    function greet() {
      if (!greeting) return;
      const {root, arm, flat, head, chest} = team[last];
      const limb = last === 2 ? arm[0] : arm[1]; // Prime holds a tablet on the left.
      const side = last >= 6 || last === 2 ? 1 : -1;
      // These suits have rigid shoulder plates. A nod and a low forearm
      // salute stay inside their range, unlike an overhead wave.
      if (last === 3 || last === 8) {
        const nod = (.5 + .5 * cos(wavePhase * .69)) * greeting;
        chest.rotateX(.13 * nod);
        head.rotateX(.24 * nod);
        turn(limb, 0, X, -.42 * greeting, flat);
        turn(limb, 1, X, -.34 * nod, flat);
        turn(limb, 0, Z, side * .24 * greeting, flat);
        return;
      }
      for (let k = 0; k < 2; k++) {
        const joint = limb[k];
        from.copy(limb[k+1].position);
        if (k === 0) to.set(side, flat ? .36 : -.1, .52);
        else to.set(side * (.18 + .52 * sin(wavePhase)), 1, .37);
        if (flat) from.sub(joint.position);
        else {
          to.applyQuaternion(root.getWorldQuaternion(rotation));
          to.applyQuaternion(joint.getWorldQuaternion(rotation).invert());
        }
        axis.crossVectors(from, to);
        if (axis.lengthSq() > 1e-10)
          turn(limb, k, axis.normalize(), from.angleTo(to) * greeting, flat);
      }
      turn(limb, 2, Z, .45 * cos(wavePhase) * greeting, flat);
    }

    function pose(time, desks, clocks, command, drone, selected) {
      if (selected !== last) { last = selected; pickedAt = time; }
      greeting = 0;
      for (let i = 0; i < team.length; i++) {
        const {root, head, chest, arm, flat} = team[i];
        if (i !== 2) savePose(i); // Prime's seated pose is already saved by the chair.
        const lane = lanes[i], clock = clocks[lane]?.clock;
        const receives = lane >= 0 && pairs[lane].clerk === i;
        const handoff = lane < 0 ? 0 : beat(clock, 2.45, 6.3, .72);
        const busy = drone && pairs[drone.j]?.clerk === i ? drone.reach : 0;
        const age = time - pickedAt;
        const hello = selected === i ? beat(age, 0, 2.35, .48) * (1 - busy) : 0;
        const free = (1 - hello) * (1 - busy);
        const work = desks[i] * free;
        const t = (time + i * 1.73) % tempo[i];
        const action = beat(t, .14, tempo[i] * .64, .48) * work;
        const glance = beat(t, tempo[i] * .63, tempo[i] - .04, .35) * work;
        const breath = sin(time * (2.1 + i * .12) + 2.8 * i);
        const side = i >= 6 ? 1 : -1; // mirrored shoulders in the three newer rigs
        const left = arm[1];
        const lift = a => turn(left, 0, X, -a, flat);
        const bend = a => turn(left, 1, X, -a, flat);
        const open = a => turn(left, 0, Z, side * a, flat);

        head.rotateZ(.041 * breath);
        head.rotateY(.09 * sin(time * 1.63 + i) + .36 * side * glance);
        head.position.y += .011 * breath;
        chest.rotateX(.026 * breath);
        if (lane >= 0) {
          // A lead-in, an open palm from the sender and a delayed double nod
          // from the receiver. Neither hand that holds the file is re-keyed.
          const reply = beat(clock, receives ? 4.24 : 3.05, receives ? 5.68 : 4.39, .31);
          const stride = (1 - desks[i]) * (1 - handoff) * free;
          const step = sin(time * 10.1 + i * 1.6);
          head.rotateX((.12 - .15 * cos(9 * clock)) * reply + .055 * step * stride);
          head.rotateY(-.21 * side * handoff);
          chest.rotateZ(.065 * step * stride);
          lift(.38 * reply * free + .16 * step * stride);
          open(.55 * reply * free);
          bend(.35 * reply * free);
        }

        // Character beats: the rhythm and silhouette should read from the wide shot.
        switch (i) {
          case 0: // Pulse listens, then taps a reply.
            open(.86 * action); lift(.78 * action); bend(.89 * action);
            head.rotateZ(-.22 * action); head.rotateX(.14 * glance);
            lift((.36 + .15 * sin(t * 19)) * glance);
            break;
          case 1: // Ledger checks line items twice and stamps the total.
            head.rotateY(.31 * sin(t * 4.2) * action);
            head.rotateX(.17 * action);
            lift(.41 * action + .75 * glance);
            bend((.54 + .23 * cos(t * 9)) * action);
            chest.rotateX(.13 * glance);
            break;
          case 2: { // Prime looks up from the armrest to follow the courier.
            const send = drone?.signal || 0;
            const cue = beat(command.k, 6.4, 8.84, .55);
            head.rotateX(-.36 * send + .12 * sin(time * 7) * cue);
            head.rotateY(.26 * sin(time * 1.35) * free);
            open(.52 * cue * free); lift(.45 * cue * free);
            break;
          }
          case 3: // Forge tests the controls with a short, percussive motion.
            lift((.64 + .23 * sin(11 * t)) * action);
            bend(.36 * action); open(.49 * glance);
            head.rotateX((.12 + .085 * sin(11 * t)) * action);
            chest.rotateZ(-.12 * action);
            break;
          case 4: // Sentinel scans in both directions and signals the lift.
            head.rotateY(.46 * sin(time * 2.18) * free);
            open(1.05 * action); bend(.65 * action);
            turn(left, 2, Y, .58 * action, flat);
            break;
          case 5: // Chronos checks a wrist display, then looks at the clock.
            lift(.81 * action); bend(.82 * action);
            turn(left, 0, Y, .46 * action, flat);
            head.rotateX(.3 * action - .27 * glance);
            head.rotateY(-.26 * action);
            break;
          case 6: // Synapse sweeps a record from one column to the other.
            lift(.94 * action); bend(.26 * action);
            turn(left, 0, Y, .63 * sin(t * 3) * action, flat);
            chest.rotateY(.19 * sin(t * 3) * action);
            break;
          case 7: // Oracle traces the bars of the report.
            open((.59 + .23 * sin(t * 3)) * action);
            lift(.85 * action); bend(.43 * action);
            head.rotateX(.17 * cos(t * 3) * action);
            break;
          case 8: // Aura thinks for a moment, then dictates a response.
            lift(.43 * action); bend(.68 * action);
            head.rotateZ(.21 * action);
            open(.43 * glance); bend(.42 * glance);
            head.rotateX(.1 * sin(9 * t) * glance);
        }

        if (hello > 0) {
          // Acknowledge the visitor only on selection, not on every camera cut.
          greeting = hello;
          wavePhase = age * 10;
          head.rotateY(-max(-.62, min(.62, root.rotation.y)) * hello);
          head.rotateX(-.22 * hello);
          head.rotateZ(side * .18 * hello);
        }
      }
    }
    return {pose, greet};
  }

  // Pick a real event in the next few seconds, never move actors to manufacture
  // a shot. The viewer can leave at any time by choosing an agent or the map.
  function director({camera, controls, canvas, select, refresh, pairs, rigs, prime, agents, Vector3, reduced, scene}) {
    const button = document.createElement('button');
    const chooser = document.getElementById('meetWho');
    const label = document.createElement('div');
    const tools = document.getElementById('officeTools');
    button.type = 'button';
    button.id = 'officeVisit';
    label.id = 'officeShot';
    label.hidden = true;
    canvas.parentElement.append(label);
    tools.insertBefore(button, chooser);
    const target = new Vector3(), offset = new Vector3();
    const positions = rigs.map(r => (r || prime).root.position);
    const courier = scene.getObjectByName('Luci / correo interno');
    const lobby = new Vector3();
    const visits = [2, 'lift', 'coffee', 3, 0, 'lift', 7, 6, 8, 1];
    let visitIndex = 0, subject = null, rotate;
    let active = false, english, time = 0, cut = 0, count = 0, shot = [], previous = -1;
    const say = (es, en) => english ? en : es;
    function paint() {
      button.textContent = active ? say('Ver plano', 'Map') : say('Visita guiada', 'Guided tour');
      button.title = active ? say('Volver a la oficina entera', 'Return to the whole office') :
        say('Seguir las tareas con la cámara', 'Follow the tasks with the camera');
      button.setAttribute('aria-pressed', String(active));
      label.hidden = !active;
      chooser.options[0].text = active ? say('Seguir…', 'Follow…') : say('Plano', 'Map');
    }
    function stop() {
      if (!active) return;
      active = false;
      controls.enableRotate = rotate;
      paint();
    }
    button.onclick = () => {
      const start = !active;
      select(null);
      if (!start) return;
      active = true;
      rotate = controls.enableRotate;
      controls.enableRotate = false;
      cut = -1; count = 0; previous = -1; visitIndex = 0;
      paint();
      // Entering the tour must not unpause a visitor's paused or reduced-motion view.
      refresh();
    };
    document.addEventListener('keydown', e => {
      if (active && e.key === 'Escape') select(null);
    });
    function update(now, clocks, drone, lang) {
      time = now;
      if (button.hidden) button.hidden = false;
      if (english !== (lang === 'en')) { english = lang === 'en'; paint(); }
      if (!active) return;
      if (time >= cut) {
        const next = clocks.findIndex(({clock, period}, j) =>
          j !== previous && (clock <= 3.8 || clock >= period - 1.15));
        let caption;
        subject = null;
        if (next !== -1) {
          const {sender, clerk} = pairs[next];
          previous = next;
          shot = [sender, clerk];
          caption = [
            say('Dos solicitudes para el CRM', 'Two enquiries for the CRM'),
            say('Revisión de cobros', 'Reviewing payments'),
            say('Una reseña sobre un retraso', 'A review about a delay')
          ][next];
        } else if (courier && drone?.k > .5 && drone.k < 4.9 && !reduced) {
          subject = courier.position;
          shot = [pairs[drone.j].clerk];
          caption = say('Luci entrega el correo', 'Luci delivers the mail');
        } else {
          const visit = visits[visitIndex++ % visits.length];
          if (visit === 'lift') {
            shot = [4, 5];
            caption = say('Control de accesos y agenda', 'Access and scheduling');
          } else if (visit === 'coffee' && !reduced) {
            subject = lobby;
            shot = [];
            caption = say('El café de la oficina', 'Office coffee run');
          } else {
            const i = visit === 'coffee' ? 2 : visit;
            shot = [i];
            caption = i === 2 ? say('Coordinación del equipo', 'Coordinating the team') :
              say('Un turno de trabajo', 'On shift');
          }
        }
        count++;
        cut = time + 6.5;
        label.textContent = shot.length ? shot.map(i => agents[i]).join(' + ') + ' · ' + caption : caption;
      }
    }
    function direct(width, height) {
      if (!active) return false;
      if (subject === lobby) lobby.set(coffeePosition(time), .42, 4.07);
      const a = subject || positions[shot[0]], b = positions[shot[1]] || a;
      const progress = (time - cut + 6.5) / 6.5;
      const track = reduced ? 0 : sin((progress - .5) * PI) * (count % 2 ? 1 : -1);
      const duo = a !== b, hub = shot[0] === 2;
      const span = a.distanceTo(b);
      target.lerpVectors(a, b, .5);
      if (subject === lobby) target.y += .3;
      else if (subject) target.y -= .35; // Room for the robot underneath the drone.
      else target.y += hub ? .78 : .73;
      target.x += hub ? .36 : 0;
      const ratio = width / height;
      const size = max(duo ? 2.74 : 2.45, (hub ? 4.35 : span + (duo ? 2.24 : 2.9)) / ratio);
      camera.top = size * .5;
      camera.right = camera.top * ratio;
      camera.left = -camera.right;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      controls.target.copy(target);
      offset.set(track * 2.7 + .25, 3.8 + .5 * track, 11);
      camera.position.copy(target).add(offset);
      controls.update();
      return true;
    }
    return {update, direct, stop, hide() { stop(); button.hidden = true; }};
  }

  function coffeePosition(time) {
    const t = time % 28;
    return -6.76 + 6.37 * beat(t,0,27,5.25) + 7.07 * beat(t,7.4,19.65,5.27);
  }

  // One batched set per material, not one draw call per key, wheel or diode.
  function setDesign({scene, materials, rigs, Object3D, Color, InstancedMesh, BoxGeometry,
    CylinderGeometry, PlaneGeometry, CanvasTexture, MeshBasicMaterial, MeshStandardMaterial}) {
    const group = new Object3D();
    group.name = 'NOVAIX / Turno de oficina';
    scene.add(group);
    const transform = new Object3D(), tint = new Color();
    function batch(name, geo, mat, capacity) {
      const mesh = new InstancedMesh(geo, mat, capacity);
      mesh.name = name;
      mesh.frustumCulled = false; // Moving instances share one small stage.
      group.add(mesh);
      let count = 0;
      function add(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) {
        transform.position.set(x, y, z);
        transform.rotation.set(rx, ry, rz);
        transform.scale.set(w, h, d);
        transform.updateMatrix();
        mesh.setMatrixAt(count, transform.matrix);
        mesh.setColorAt(count++, tint.setHex(color));
      }
      add.flush = () => {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        count = 0;
      };
      return add;
    }

    const metal = new MeshStandardMaterial({roughness: .66, metalness: .13});
    const bright = new MeshBasicMaterial({toneMapped: false});
    const cube = new BoxGeometry();
    const block = batch('Mobiliario', cube, metal, 260);
    const lamp = batch('Señalética', cube, bright, 120);
    const round = batch('Café / cerámica y ruedas', new CylinderGeometry(.5,.5,1,16), metal, 52);
    const light = batch('Trabajo en curso', cube, bright, 145);
    const moving = batch('Turno / bandejas', cube, metal, 30);
    const paper = 0xffecd0, ink = 0x0b1c2b, teal = 0x1d5260, steel = 0x44576b, oak = 0xab673e;

    // Feathered pools baked once, rather than a shadow map and a light per room.
    const texture = document.createElement('canvas');
    texture.width = texture.height = 96;
    const pen = texture.getContext('2d');
    const falloff = pen.createRadialGradient(48,48,0,48,48,48);
    falloff.addColorStop(0, '#fff');
    falloff.addColorStop(.4, '#ffffff86');
    falloff.addColorStop(1, '#ffffff00');
    pen.fillStyle = falloff;
    pen.fillRect(0,0,96,96);
    const plane = new PlaneGeometry();
    const soft = new MeshBasicMaterial({
      map: new CanvasTexture(texture), transparent: true, depthWrite: false, opacity: .46,
      toneMapped: false
    });
    const pool = batch('Luz de mesa', plane, soft, 32);
    const contact = batch('Sombras de paso', plane, soft, 12);
    const shade = (x,y,z,w,d,c = 0x040c1b) => pool(x,y,z,w,d,1,c,-PI/2);

    // Midnight-blue work surfaces, warm ash and a distinct accent per team.
    const palette = {
      'ala / paredes': 0x345268, 'ala / suelo': 0x2d455b, 'ala / junta': 0xbe7948,
      'yeso de oficina': 0x3e5768, 'caliza': 0x708798, 'cemento': 0x1b2b42,
      'suelo 0': 0x773b56, 'suelo 1': 0x205851, 'suelo 2': 0x4b4670,
      'suelo 3': 0x814732, 'suelo 4': 0x38485c, 'suelo 5': 0x19526d,
      'tile': 0x536e7b, 'tapicería': 0x217177
    };
    const finishes = Object.entries(palette).filter(([name]) => materials[name])
      .map(([name, hex]) => [materials[name].color, materials[name].color.clone(), hex]);
    function visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      for (const [color, old, hex] of finishes) on ? color.setHex(hex) : color.copy(old);
    }
    group.visible = false;
    const screens = [];
    function monitor(x,y,z,accent,chart = false) {
      block(x,y+.135,z,.065,.27,.055,steel);
      block(x,y+.02,z,.29,.04,.16,ink);
      block(x,y+.32,z,.68,.414,.06,ink);
      lamp(x,y+.32,z+.032,.6,.34,.008,0x0c2436);
      lamp(x-.158,y+.449,z+.038,.21,.019,.009,accent);
      screens.push({x,y:y+.32,z:z+.041,accent,chart});
    }
    // A monitor, filing cabinet, brass task light and a potted plant per wing.
    const wings = [
      [-9.72, 2.52, -9.3, -10.14, -6.8, 6],
      [ 9.72, 0, -4.075, 10.03, -2.24, 7],
      [-9.72, 0, -.465, -10.34, 1.56, 8]
    ];
    for (const [x,y,z,dx,dz,key] of wings) {
      const sign = Math.sign(x), color = colors[key];
      const px = x + sign * 1.51;
      block(x,y+.107,z+.147,3.8,.18,.13,ink);
      block(x,y+.65,z+.12,2.4,.51,.06,ink);
      for (let k = 0; k < 12; k++) block(x + (k-5.5)*.198,y+.65,z+.16,.135,.5,.04,steel);
      lamp(x,y+.946,z+.196,2.56,.038,.038,color);
      lamp(x,y-.137,z+(key===6?3.53:3.88),3.7,.029,.03,color);
      block(px,y+.352,z+.49,.68,.69,.58,ink);
      block(px,y+.714,z+.49,.72,.05,.6,oak);
      for (let k=0;k<3;k++) {
        block(px,y+.15+.2*k,z+.788,.6,.167,.022,teal);
        lamp(px,y+.17+.2*k,z+.801,.127,.022,.011,paper);
      }
      for (let k=0;k<5;k++) block(px+.065*(k-2),y+.86,z+.48,.052,.25+.04*(k%2),.18,k===2?color:paper);
      monitor(x - sign*.31, y+.32, z+.51, color, key !== 8);
      block(x - sign*.31,y+.16,z+.51,1.39,.32,.49,teal);
      const lx = dx + sign*.646;
      block(lx,y+.715,dz-.195,.036,.55,.036,oak);
      block(lx-sign*.122,y+.991,dz-.195,.28,.036,.042,oak);
      block(lx-sign*.246,y+.954,dz-.195,.22,.102,.164,ink);
      lamp(lx-sign*.246,y+.899,dz-.195,.213,.024,.155,0xffcf82);
      shade(dx,y+.012,dz,2.5,1.43);
      shade(lx-sign*.225,y+.448,dz-.06,.94,.62,0xffb850);
      const potX=x-sign*1.52;
      block(potX,y+.23,z+.72,.4,.46,.39,oak);
      for (let k=-2;k<=2;k++)
        block(potX+k*.085,y+.59,z+.72+.098*(k%2),.11,.61-.08*Math.abs(k),.103,k%2 ? 0x39916f : 0x66b885,0,0,-k*.32);
    }

    // Reception and the dispatch desk have distinct activities even in wide view.
    monitor(-.78,.82,3.04,ice,true);
    block(5.96,.22,-2.61,.71,.43,.45,ink);
    block(5.96,.445,-2.61,.83,.05,.54,oak);
    monitor(5.96,.47,-2.61,colors[1],true);
    for (const [x,y,z,accent,chart] of [[-4.84,.89,.994,colors[0],false],
      [4.3,.89,-3.987,colors[1],true],[1.82,.848,-2.098,ice,true]]) {
      screens.push({x,y,z,accent,chart});
    }
    for (const [x,y,z,w,color] of [[-4.65,.014,3.657,4,colors[0]], [4.65,.014,3.657,4,0xb7a3ff],
      [5.05,.014,-.66,4,colors[1]],[-5.28,2.47,-5.911,3.61,colors[3]],
      [5.28,2.47,-5.911,3.61,colors[5]],[0,-.249,4.622,16.3,ice]]) {
      lamp(x,y,z,w,.031,.047,color);
    }
    for (const [x,y,z] of [[-4.84,.015,1.04],[4.32,.014,-3.94],[0,-.044,3.1],[-3.1,.015,3.03],
      [1.57,.013,-2.05],[-5.35,2.54,-8.17],[.12,2.54,-8.06],[6.46,2.54,-8.07],[5.41,.016,2.65]]) {
      shade(x,y,z,2.7,1.6);
    }
    // Two print trays, a stack of colour folders and a dispatch light.
    for (const [x,y,z] of [[.85,.82,3.05],[-5.85,.59,.79]]) {
      block(x,y+.118,z,.45,.24,.31,ink);
      block(x,y+.25,z,.463,.04,.336,steel);
      lamp(x,y+.14,z+.161,.369,.073,.02,0x021018);
      lamp(x+.173,y+.211,z+.161,.039,.022,.02,0x6fffb5);
    }
    for(let k=0;k<4;k++)block(.12,.846+.039*k,3.09,.512,.038,.34,[teal,paper,oak,paper][k],0,.041*k);
    block.flush();
    lamp.flush();
    pool.flush();

    // A small coffee rover on the free front aisle. It parks at the lobby,
    // blinks, and heads back without cutting across any of the nine paths.
    function coffee(time) {
      const x = coffeePosition(time);
      const z = 4.07, y = -.038 + .009 * sin(7*time);
      contact(x,-.047,z,1.48,.84,1,ink,-PI/2);
      moving(x,y+.275,z,.72,.37,.48,teal);
      moving(x,y+.29,z+.247,.63,.227,.03,ink);
      moving(x,y+.48,z,.86,.066,.562,oak);
      light(x,y+.108,z+.25,.58,.024,.02,gold);
      const blink = 1 - .93 * beat(time%4.66,3.4,3.61,.083);
      for (const sign of [-1,1]) {
        const cup = x + sign*.181;
        light(x+sign*.116+.03*sin(time*1.9),y+.295,z+.266,.052,.108*blink,.02,ice);
        round(x+.25*sign,y+.086,z,.18,.44,.18,ink,PI/2);
        round(cup,y+.624,z,.215,.23,.215,paper);
        round(cup,y+.741,z,.179,.01,.179,0x472015);
        moving(cup+sign*.124,y+.635,z,.064,.106,.049,paper);
        for (let j = 0; j < 3; j++) {
          const u = (time*.78 + j/3 + sign*.18 + 1)%1;
          const size = .016 * sin(PI*u);
          light(cup+.033*sin(6*u+time),y+.77+.23*u,z,size,.041,size,0xebd2ae,0,0,.4*cos(6*u+time));
        }
      }
    }

    function update(time, clocks) {
      visible(true);
      for (const rig of rigs) {
        if (!rig) continue;
        const {x,y,z} = rig.root.position;
        contact(x+.06, y+.005, z, 1.12, .68, 1, 0x020817, -PI/2);
      }
      for (let j = 0; j < screens.length; j++) {
        const {x,y,z,accent,chart} = screens[j];
        const stamp = Math.floor(time*2.7+j);
        for (let k=0;k<6;k++) {
          if (chart) {
            const h = .074 + .126*(.5+.5*sin(2*time+k*1.6+j));
            light(x-.2+k*.08, y-.104+h/2,z,.05,h,.01,k===stamp%6?paper:accent);
          } else {
            const w = .123+.245*((k*3+stamp%4+1)%7)/7;
            light(x-.226+w/2,y+.081-.038*k,z,w,.017,.01,k===stamp%6?paper:accent);
          }
        }
      }
      for (const [x,y,z,offset] of [[.85,.82,3.05,0],[-5.85,.59,.79,3.8]]) {
        const u = beat((time+offset)%6,0,4,.78);
        moving(x,y+.128,z+.09+u*.175,.31,.013,.26,paper);
        light(x,y+.136,z+.169+u*.175,.17,.004,.014,teal);
      }
      coffee(time);
      contact.flush();
      // Light the relay lane only as a file travels out and back to a desk.
      for (let j = 0; j < clocks.length; j++) {
        const t = clocks[j].clock;
        if (t >= 9.2) continue;
        const [start,end,y,z,agent] = [[-5.6,-9.27,2.549,-6.14,3],[4.82,9,.044,-1.02,1],[-4.83,-9.37,.043,2.31,0]][j];
        const u = ease(min(t/7.9,1)) * .6 + .4 * min(t/8.9,1);
        for(let k=0;k<19;k++) {
          const f=k/18, size = beat(t,0,9.2,.6)*max(0,1-Math.abs(f-u)*6);
          if(size>.03)light(start+(end-start)*f,y,z,.152,.012,.082*size,size>.84?paper:colors[agent]);
        }
      }
      round.flush();
      moving.flush();
      light.flush();
    }
    return {update, hide() { visible(false); }};
  }

  window.createOfficeLife = api => {
    const perform = performers(api);
    const visit = director(api);
    const set = setDesign(api);
    return {
      update(time, desks, clocks, command, drone, selected, lang) {
        visit.update(time, clocks, drone, lang);
        set.update(time, clocks);
        if (!api.reduced) perform.pose(time, desks, clocks, command, drone, selected);
      },
      greet: perform.greet,
      direct: visit.direct,
      stop: visit.stop,
      hide() { visit.hide(); set.hide(); }
    };
  };
})();
