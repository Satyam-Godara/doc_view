import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DoorOpen, MapPin, Sparkles } from 'lucide-react';

export type BuildingId = 'clinic' | 'pharmacy' | 'home' | 'park';
export type WorldSceneMode = 'town' | 'pharmacy' | 'clinic';
export type InteractiveActionId =
  | 'enter_clinic'
  | 'enter_pharmacy'
  | 'enter_home'
  | 'enter_park'
  | 'fountain_water'
  | 'bench_rest'
  | 'collect_orb'
  | 'room_reports'
  | 'room_meds'
  | 'room_nearby'
  | 'room_chat'
  | 'room_bodymap'
  | 'exit_town';

export interface InteractableMeta {
  id: string;
  label: string;
  subtitle: string;
  action: InteractiveActionId;
  x: number;
  z: number;
  accentHex: string;
  promptY?: number;
}

interface CareVille3DWorldProps {
  playerName: string;
  sceneMode: WorldSceneMode;
  modalOpen: boolean;
  onInteract: (action: InteractiveActionId) => void;
  onExitRoom: () => void;
}

function lerpAngle(a: number, b: number, t: number) {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export function CareVille3DWorld({
  playerName,
  sceneMode,
  modalOpen,
  onInteract,
  onExitRoom,
}: CareVille3DWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modalOpenRef = useRef(modalOpen);
  const onInteractRef = useRef(onInteract);
  const onExitRoomRef = useRef(onExitRoom);

  const [nearest, setNearest] = useState<InteractableMeta | null>(null);
  const [promptPos, setPromptPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [orbsCollected, setOrbsCollected] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    modalOpenRef.current = modalOpen;
  }, [modalOpen]);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    onExitRoomRef.current = onExitRoom;
  }, [onExitRoom]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();

    const isRoom = sceneMode !== 'town';
    const bgColor =
      sceneMode === 'pharmacy' ? '#eefaf5' : sceneMode === 'clinic' ? '#f4f0ff' : '#efeafd';
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.Fog(bgColor, isRoom ? 18 : 24, isRoom ? 38 : 54);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, isRoom ? 8.5 : 13.5, isRoom ? 10.5 : 16.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight('#ffffff', isRoom ? '#d8f3dc' : '#dcd6f7', 1.2);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff8ed', 1.15);
    dirLight.position.set(10, 20, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 50;
    const d = isRoom ? 12 : 19;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const clickableTargets: THREE.Object3D[] = [];
    const interactables: InteractableMeta[] = [];
    const rings: Record<string, THREE.Mesh> = {};
    const animatedProps: { update: (t: number, dt: number) => void }[] = [];
    const collectibleOrbs: { mesh: THREE.Mesh; x: number; z: number; collected: boolean }[] = [];

    let groundMesh: THREE.Mesh;
    const bounds = isRoom ? { minX: -6.2, maxX: 6.2, minZ: -4.2, maxZ: 4.5 } : { minX: -14.5, maxX: 14.5, minZ: -8.5, maxZ: 10 };

    const addInteractRing = (id: string, x: number, z: number, color: string, radius = 1.6) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.22, radius, 36),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.05, z);
      scene.add(ring);
      rings[id] = ring;
    };

    if (sceneMode === 'town') {
      // TOWN GROUND
      groundMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(75, 75),
        new THREE.MeshStandardMaterial({ color: '#eaf4ec', roughness: 0.95 })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      const addPad = (x: number, z: number, rx: number, rz: number, color: string) => {
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(1, 1, 0.04, 32),
          new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
        );
        pad.scale.set(rx, 1, rz);
        pad.position.set(x, 0.02, z);
        pad.receiveShadow = true;
        scene.add(pad);
      };
      addPad(-6.8, -3.2, 4.4, 3.6, '#eae2fc');
      addPad(6.8, -3.2, 4.4, 3.6, '#d9f4e8');
      addPad(0, 6.4, 4.4, 3.5, '#f7e7df');
      addPad(-11.2, 3.6, 4.6, 4.0, '#d8f1df');
      addPad(0, 0.4, 3.0, 2.4, '#ede9fe'); // Central Fountain Plaza

      // Road & Crosswalk
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(30, 0.05, 2.3),
        new THREE.MeshStandardMaterial({ color: '#e2def0', roughness: 0.85 })
      );
      road.position.set(0, 0.025, 2.4);
      road.receiveShadow = true;
      scene.add(road);

      const dashMat = new THREE.MeshStandardMaterial({ color: '#ffffff' });
      for (let i = -13; i <= 13; i += 2.2) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.16), dashMat);
        dash.position.set(i, 0.03, 2.4);
        scene.add(dash);
      }

      // Drifting 3D Clouds
      for (let c = 0; c < 5; c++) {
        const cloud = new THREE.Group();
        const cMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
        [0, 0.8, -0.7].forEach((ox, idx) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(idx === 0 ? 0.9 : 0.65, 12, 12), cMat);
          puff.position.set(ox, idx === 0 ? 0.15 : 0, 0);
          cloud.add(puff);
        });
        cloud.position.set(-14 + c * 7, 8.5 + (c % 2), -9 - (c % 3) * 2);
        scene.add(cloud);
        animatedProps.push({
          update: (_t, dt) => {
            if (prefersReducedMotion) return;
            cloud.position.x += dt * 0.45;
            if (cloud.position.x > 18) cloud.position.x = -18;
          },
        });
      }

      // Animated Central Water Fountain (Playable Hydration Spot!)
      const fountainGroup = new THREE.Group();
      fountainGroup.position.set(0, 0, 0.2);
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.4, 0.45, 24),
        new THREE.MeshStandardMaterial({ color: '#ddd6fe', roughness: 0.5 })
      );
      basin.position.y = 0.22;
      basin.castShadow = true;
      basin.userData = { action: 'fountain_water' };
      fountainGroup.add(basin);
      clickableTargets.push(basin);

      const waterPool = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 0.35, 24),
        new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.2, metalness: 0.15 })
      );
      waterPool.position.y = 0.28;
      fountainGroup.add(waterPool);

      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.25, 0.9, 12),
        new THREE.MeshStandardMaterial({ color: '#c4b5fd' })
      );
      spout.position.y = 0.65;
      fountainGroup.add(spout);

      // Animated water droplets
      const drops: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshBasicMaterial({ color: '#bae6fd' })
        );
        fountainGroup.add(drop);
        drops.push(drop);
      }
      animatedProps.push({
        update: (t) => {
          if (prefersReducedMotion) return;
          drops.forEach((dr, i) => {
            const phase = (t * 2.2 + i * 0.35) % 1;
            const angle = (i / 6) * Math.PI * 2;
            dr.position.set(Math.cos(angle) * phase * 0.75, 1.1 + Math.sin(phase * Math.PI) * 0.55 - phase * 0.6, Math.sin(angle) * phase * 0.75);
          });
        },
      });

      scene.add(fountainGroup);
      interactables.push({
        id: 'fountain',
        label: 'Hydration Fountain',
        subtitle: 'Take a water break',
        action: 'fountain_water',
        x: 0,
        z: 0.2,
        accentHex: '#38bdf8',
        promptY: 1.8,
      });
      addInteractRing('fountain', 0, 0.2, '#38bdf8', 1.75);

      // Pond + Bench in Wellness Park
      const pond = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 1.8, 0.06, 28),
        new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.2 })
      );
      pond.position.set(-11.4, 0.04, 3.6);
      scene.add(pond);

      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.45, 0.65),
        new THREE.MeshStandardMaterial({ color: '#c08457', roughness: 0.8 })
      );
      bench.position.set(-9.2, 0.25, 4.4);
      bench.castShadow = true;
      bench.userData = { action: 'bench_rest' };
      scene.add(bench);
      clickableTargets.push(bench);

      interactables.push({
        id: 'bench',
        label: 'Mindful Bench',
        subtitle: 'Rest & breathe',
        action: 'bench_rest',
        x: -9.2,
        z: 4.4,
        accentHex: '#22c55e',
        promptY: 1.5,
      });
      addInteractRing('bench', -9.2, 4.4, '#22c55e', 1.3);

      // Animated Butterflies in Park
      for (let b = 0; b < 3; b++) {
        const bf = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.12, 0),
          new THREE.MeshBasicMaterial({ color: b === 0 ? '#f472b6' : '#facc15' })
        );
        scene.add(bf);
        animatedProps.push({
          update: (t) => {
            if (prefersReducedMotion) return;
            bf.position.set(
              -11 + Math.sin(t * 1.3 + b * 2) * 2.2,
              1.1 + Math.sin(t * 3 + b) * 0.25,
              3.5 + Math.cos(t * 1.1 + b * 2) * 2.0
            );
            bf.rotation.y = t * 4;
          },
        });
      }

      // Stylized Swaying Trees
      const addTree = (x: number, z: number, scale = 1, leafColor = '#86cf9e') => {
        const group = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16 * scale, 0.22 * scale, 0.9 * scale, 8),
          new THREE.MeshStandardMaterial({ color: '#9c7a63', roughness: 0.9 })
        );
        trunk.position.y = 0.45 * scale;
        trunk.castShadow = true;
        group.add(trunk);

        const foliage = new THREE.Mesh(
          new THREE.SphereGeometry(0.75 * scale, 14, 12),
          new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8 })
        );
        foliage.position.y = 1.25 * scale;
        foliage.castShadow = true;
        group.add(foliage);
        group.position.set(x, 0, z);
        scene.add(group);
        animatedProps.push({
          update: (t) => {
            if (!prefersReducedMotion) group.rotation.z = Math.sin(t * 1.3 + x) * 0.025;
          },
        });
      };
      addTree(-13.6, 1.5, 1.1, '#7bc995');
      addTree(-13.2, 5.5, 0.95, '#95d9ab');
      addTree(-10.8, -4.0, 0.9, '#8dd3a5');
      addTree(11.0, -3.5, 1.05, '#86cf9e');
      addTree(11.4, 5.0, 1.0, '#95d9ab');
      addTree(-5.0, 7.6, 0.9, '#86cf9e');
      addTree(5.0, 7.4, 1.05, '#7bc995');

      // Detailed Buildings (Real Clinic & Pharmacy Storefronts)
      const createTownBuilding = (
        id: string,
        label: string,
        subtitle: string,
        action: InteractiveActionId,
        x: number,
        z: number,
        wallColor: string,
        roofColor: string,
        doorColor: string,
        accentHex: string,
        signType: 'cross' | 'pill' | 'heart'
      ) => {
        const group = new THREE.Group();
        group.position.set(x, 0, z);

        // Stone foundation base
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.28, 3.0),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 })
        );
        base.position.y = 0.14;
        base.receiveShadow = true;
        group.add(base);

        // Main building facade
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(3.6, 2.35, 2.8),
          new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.65 })
        );
        body.position.y = 1.3;
        body.castShadow = true;
        body.receiveShadow = true;
        body.userData = { action };
        group.add(body);
        clickableTargets.push(body);

        // Roof with overhanging eaves
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(3.0, 1.45, 4),
          new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.6 })
        );
        roof.position.y = 3.18;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        roof.userData = { action };
        group.add(roof);
        clickableTargets.push(roof);

        // Glass double-door entrance + canopy awning
        const doorFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 1.45, 0.14),
          new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.4 })
        );
        doorFrame.position.set(0, 0.86, 1.41);
        doorFrame.userData = { action };
        group.add(doorFrame);
        clickableTargets.push(doorFrame);

        const glassDoor = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 1.28, 0.16),
          new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15, metalness: 0.25, opacity: 0.85, transparent: true })
        );
        glassDoor.position.set(0, 0.84, 1.42);
        glassDoor.userData = { action };
        group.add(glassDoor);

        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.14, 0.65),
          new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.5 })
        );
        awning.position.set(0, 1.72, 1.65);
        awning.castShadow = true;
        group.add(awning);

        // Porch steps
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.16, 0.65),
          new THREE.MeshStandardMaterial({ color: '#e2e8f0' })
        );
        step.position.set(0, 0.08, 1.68);
        group.add(step);

        // Storefront glass windows with warm interior glow
        const winMat = new THREE.MeshStandardMaterial({
          color: '#e0f2fe',
          emissive: '#fef9c3',
          emissiveIntensity: 0.45,
          roughness: 0.2,
        });
        [-1.15, 1.15].forEach((wx) => {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.14), winMat);
          win.position.set(wx, 1.28, 1.41);
          group.add(win);
        });

        // Rotating 3D Emblem above roof
        const emblem = new THREE.Group();
        emblem.position.set(0, 4.35, 0);
        if (signType === 'cross') {
          const mat = new THREE.MeshStandardMaterial({ color: '#7c3aed', emissive: '#8b5cf6', emissiveIntensity: 0.35 });
          emblem.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.22), mat));
          emblem.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.22), mat));
        } else if (signType === 'pill') {
          const cap = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.18, 0.4, 6, 12),
            new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#34d399', emissiveIntensity: 0.35 })
          );
          cap.rotation.z = Math.PI / 4;
          emblem.add(cap);
        } else {
          const heart = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28, 1),
            new THREE.MeshStandardMaterial({ color: '#e09f7d', emissive: '#fb923c', emissiveIntensity: 0.25 })
          );
          emblem.add(heart);
        }
        group.add(emblem);
        animatedProps.push({
          update: (t) => {
            if (!prefersReducedMotion) {
              emblem.rotation.y = t * 1.4;
              emblem.position.y = 4.35 + Math.sin(t * 2.2) * 0.1;
            }
          },
        });

        scene.add(group);
        interactables.push({
          id,
          label,
          subtitle,
          action,
          x,
          z: z + 1.95,
          accentHex,
          promptY: 4.0,
        });
        addInteractRing(id, x, z + 1.95, accentHex, 1.55);
      };

      createTownBuilding('clinic', 'Clinic', 'Enter Consultation Room', 'enter_clinic', -6.8, -3.2, '#f3e8ff', '#8b5cf6', '#6d28d9', '#8b5cf6', 'cross');
      createTownBuilding('pharmacy', 'Pharmacy', 'Enter Pharmacy Room', 'enter_pharmacy', 6.8, -3.2, '#ecfdf5', '#34d399', '#059669', '#10b981', 'pill');
      createTownBuilding('home', 'Home', 'Vitals & Family Hub', 'enter_home', 0, 6.4, '#fff7ed', '#e09f7d', '#9a5b3c', '#d97757', 'heart');

      // Collectible Wellness Orbs scattered around the town!
      const orbCoords: [number, number][] = [
        [-3.5, 2.4],
        [3.6, 2.4],
        [-7.5, 1.8],
        [7.4, 1.8],
        [0, 3.8],
      ];
      orbCoords.forEach(([ox, oz]) => {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#fde047', emissiveIntensity: 0.55 })
        );
        orb.position.set(ox, 0.65, oz);
        scene.add(orb);
        collectibleOrbs.push({ mesh: orb, x: ox, z: oz, collected: false });
        animatedProps.push({
          update: (t) => {
            if (!prefersReducedMotion && orb.visible) {
              orb.rotation.y = t * 2.5;
              orb.position.y = 0.65 + Math.sin(t * 3 + ox) * 0.14;
            }
          },
        });
      });
    } else if (sceneMode === 'pharmacy') {
      // PHARMACY 3D INTERIOR ROOM!
      groundMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 12),
        new THREE.MeshStandardMaterial({ color: '#e6f7f0', roughness: 0.6 })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      // Room Walls
      const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5, 0.3), wallMat);
      backWall.position.set(0, 2.5, -5.2);
      scene.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 12), wallMat);
      leftWall.position.set(-7.2, 2.5, 0);
      scene.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 12), wallMat);
      rightWall.position.set(7.2, 2.5, 0);
      scene.add(rightWall);

      // Medicine Shelves along back wall
      const shelfMat = new THREE.MeshStandardMaterial({ color: '#a7f3d0', roughness: 0.6 });
      const bottleColors = ['#8b5cf6', '#38bdf8', '#f472b6', '#fbbf24', '#34d399'];
      [-3.8, 3.8].forEach((sx) => {
        const unit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.6), shelfMat);
        unit.position.set(sx, 1.4, -4.7);
        unit.castShadow = true;
        scene.add(unit);

        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 5; col++) {
            const bottle = new THREE.Mesh(
              new THREE.CylinderGeometry(0.11, 0.11, 0.32, 10),
              new THREE.MeshStandardMaterial({ color: bottleColors[(row + col) % bottleColors.length] })
            );
            bottle.position.set(sx - 1.1 + col * 0.55, 0.95 + row * 0.85, -4.32);
            scene.add(bottle);
          }
        }
      });

      // Pharmacist Counter (Center-Back) -> Medication Safety Checker
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 1.1, 1.1),
        new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.5 })
      );
      counter.position.set(0, 0.55, -2.6);
      counter.castShadow = true;
      counter.userData = { action: 'room_meds' };
      scene.add(counter);
      clickableTargets.push(counter);

      // Friendly 3D Pharmacist NPC behind counter
      const npc = new THREE.Group();
      npc.position.set(0, 0, -3.5);
      const npcBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32, 0.5, 8, 12),
        new THREE.MeshStandardMaterial({ color: '#ffffff' })
      );
      npcBody.position.y = 0.85;
      npc.add(npcBody);
      const npcHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#fde2c8' })
      );
      npcHead.position.y = 1.48;
      npc.add(npcHead);
      scene.add(npc);
      animatedProps.push({
        update: (t) => {
          if (!prefersReducedMotion) npc.position.y = Math.sin(t * 2) * 0.05;
        },
      });

      interactables.push({
        id: 'meds_counter',
        label: 'Pharmacist Counter',
        subtitle: 'Medication Safety Checker',
        action: 'room_meds',
        x: 0,
        z: -1.6,
        accentHex: '#10b981',
        promptY: 2.3,
      });
      addInteractRing('meds_counter', 0, -1.6, '#10b981', 1.4);

      // Report Scanner Kiosk (Left) -> Upload & Explain Report
      const kiosk = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.8, 1.0),
        new THREE.MeshStandardMaterial({ color: '#8b5cf6', roughness: 0.5 })
      );
      kiosk.position.set(-4.6, 0.9, -0.5);
      kiosk.castShadow = true;
      kiosk.userData = { action: 'room_reports' };
      scene.add(kiosk);
      clickableTargets.push(kiosk);

      interactables.push({
        id: 'report_kiosk',
        label: 'Report Scanner',
        subtitle: 'Upload & Explain Lab Reports',
        action: 'room_reports',
        x: -3.5,
        z: -0.5,
        accentHex: '#8b5cf6',
        promptY: 2.2,
      });
      addInteractRing('report_kiosk', -3.5, -0.5, '#8b5cf6', 1.35);

      // Nearby Map Terminal (Right)
      const mapBoard = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.8, 1.0),
        new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.5 })
      );
      mapBoard.position.set(4.6, 0.9, -0.5);
      mapBoard.castShadow = true;
      mapBoard.userData = { action: 'room_nearby' };
      scene.add(mapBoard);
      clickableTargets.push(mapBoard);

      interactables.push({
        id: 'nearby_terminal',
        label: 'Nearby Map Terminal',
        subtitle: 'Find Real Pharmacies & Hospitals',
        action: 'room_nearby',
        x: 3.5,
        z: -0.5,
        accentHex: '#0ea5e9',
        promptY: 2.2,
      });
      addInteractRing('nearby_terminal', 3.5, -0.5, '#0ea5e9', 1.35);

      // Pharmacy Waiting Bench & Illuminated Rx Sign on Back Wall
      const rxSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.75, 0.16),
        new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#34d399', emissiveIntensity: 0.45 })
      );
      rxSign.position.set(0, 3.6, -4.98);
      scene.add(rxSign);

      const glassDivider = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.75, 0.08),
        new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.45, roughness: 0.1 })
      );
      glassDivider.position.set(0, 1.45, -2.15);
      scene.add(glassDivider);

      const waitBench = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.45, 0.7),
        new THREE.MeshStandardMaterial({ color: '#6ee7b7', roughness: 0.7 })
      );
      waitBench.position.set(-4.6, 0.23, 2.4);
      waitBench.castShadow = true;
      scene.add(waitBench);

      // Exit Door (Front)
      const exitMat = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.12, 0.9),
        new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#fda4af', emissiveIntensity: 0.3 })
      );
      exitMat.position.set(0, 0.06, 4.3);
      exitMat.userData = { action: 'exit_town' };
      scene.add(exitMat);
      clickableTargets.push(exitMat);

      interactables.push({
        id: 'exit_door',
        label: 'Exit to CareVille',
        subtitle: 'Return to town square',
        action: 'exit_town',
        x: 0,
        z: 4.1,
        accentHex: '#f43f5e',
        promptY: 1.4,
      });
      addInteractRing('exit_door', 0, 4.1, '#f43f5e', 1.2);
    } else {
      // CLINIC 3D INTERIOR ROOM!
      groundMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 12),
        new THREE.MeshStandardMaterial({ color: '#f3e8ff', roughness: 0.65 })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      const wallMat = new THREE.MeshStandardMaterial({ color: '#faf5ff', roughness: 0.85 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 5, 0.3), wallMat);
      backWall.position.set(0, 2.5, -5.2);
      scene.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 12), wallMat);
      leftWall.position.set(-7.2, 2.5, 0);
      scene.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 12), wallMat);
      rightWall.position.set(7.2, 2.5, 0);
      scene.add(rightWall);

      // Medical Examination Bed (Left side of Clinic)
      const examBed = new THREE.Group();
      examBed.position.set(-4.5, 0, -2.0);
      const bedFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.45, 1.15),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 })
      );
      bedFrame.position.y = 0.45;
      bedFrame.castShadow = true;
      examBed.add(bedFrame);
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.22, 1.05),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })
      );
      mattress.position.y = 0.78;
      examBed.add(mattress);
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.14, 0.75),
        new THREE.MeshStandardMaterial({ color: '#ddd6fe' })
      );
      pillow.position.set(-0.75, 0.92, 0);
      examBed.add(pillow);
      scene.add(examBed);

      // Wall-mounted Vital Monitor with glowing screen
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 0.15),
        new THREE.MeshStandardMaterial({ color: '#1e293b' })
      );
      monitor.position.set(-4.5, 2.3, -4.95);
      scene.add(monitor);
      const monitorScreen = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.7, 0.17),
        new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#34d399', emissiveIntensity: 0.5 })
      );
      monitorScreen.position.set(-4.5, 2.3, -4.94);
      scene.add(monitorScreen);

      // Clinic Medical Cross Wall Sign
      const clinicCross = new THREE.Group();
      clinicCross.position.set(0, 3.6, -4.98);
      const cMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', emissive: '#8b5cf6', emissiveIntensity: 0.4 });
      clinicCross.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.14), cMat));
      clinicCross.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.14), cMat));
      scene.add(clinicCross);

      // Dr. Nova Desk (Center-Back)
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 1.0, 1.2),
        new THREE.MeshStandardMaterial({ color: '#8b5cf6', roughness: 0.5 })
      );
      desk.position.set(0, 0.5, -2.5);
      desk.castShadow = true;
      desk.userData = { action: 'room_chat' };
      scene.add(desk);
      clickableTargets.push(desk);

      // Dr. Nova 3D Avatar
      const docNpc = new THREE.Group();
      docNpc.position.set(0, 0, -3.4);
      const docBody = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32, 0.5, 8, 12),
        new THREE.MeshStandardMaterial({ color: '#ffffff' })
      );
      docBody.position.y = 0.85;
      docNpc.add(docBody);
      const docHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#fde2c8' })
      );
      docHead.position.y = 1.48;
      docNpc.add(docHead);
      scene.add(docNpc);

      interactables.push({
        id: 'doc_desk',
        label: 'Dr. Nova Consultation Desk',
        subtitle: 'Start AI Consultation',
        action: 'room_chat',
        x: 0,
        z: -1.5,
        accentHex: '#7c3aed',
        promptY: 2.3,
      });
      addInteractRing('doc_desk', 0, -1.5, '#7c3aed', 1.45);

      // Body Map Hologram Station (Right)
      const bodyStation = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.85, 1.8, 16),
        new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#c084fc', emissiveIntensity: 0.35 })
      );
      bodyStation.position.set(4.2, 0.9, -0.6);
      bodyStation.userData = { action: 'room_bodymap' };
      scene.add(bodyStation);
      clickableTargets.push(bodyStation);

      interactables.push({
        id: 'body_station',
        label: '3D Body Map Scanner',
        subtitle: 'Point where it hurts',
        action: 'room_bodymap',
        x: 3.1,
        z: -0.6,
        accentHex: '#a855f7',
        promptY: 2.2,
      });
      addInteractRing('body_station', 3.1, -0.6, '#a855f7', 1.35);

      // Exit Door
      const exitMat = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.12, 0.9),
        new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#fda4af', emissiveIntensity: 0.3 })
      );
      exitMat.position.set(0, 0.06, 4.3);
      exitMat.userData = { action: 'exit_town' };
      scene.add(exitMat);
      clickableTargets.push(exitMat);

      interactables.push({
        id: 'exit_door',
        label: 'Exit to CareVille',
        subtitle: 'Return to town square',
        action: 'exit_town',
        x: 0,
        z: 4.1,
        accentHex: '#f43f5e',
        promptY: 1.4,
      });
      addInteractRing('exit_door', 0, 4.1, '#f43f5e', 1.2);
    }

    // Playable Realistic 3D Character ("Alex" / Active Profile)
    const player = new THREE.Group();
    player.position.set(0, 0, isRoom ? 2.6 : 2.5);

    const shadowBlob = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 18),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18 })
    );
    shadowBlob.rotation.x = -Math.PI / 2;
    shadowBlob.position.y = 0.03;
    player.add(shadowBlob);

    // Jacket / Torso
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.68, 14),
      new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.6 })
    );
    torso.position.y = 0.88;
    torso.castShadow = true;
    player.add(torso);

    // Neck
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.1, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: '#f5cba7', roughness: 0.55 })
    );
    neck.position.y = 1.26;
    player.add(neck);

    // Sculpted Head + Ears + Nose
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#f5cba7', roughness: 0.55 })
    );
    head.position.y = 1.5;
    head.castShadow = true;
    player.add(head);

    [-0.25, 0.25].forEach((earX) => {
      const ear = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#f5cba7' })
      );
      ear.position.set(earX, 1.49, 0);
      player.add(ear);
    });

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.09, 8),
      new THREE.MeshStandardMaterial({ color: '#eab896' })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.48, 0.27);
    player.add(nose);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: '#3b1d6e', roughness: 0.75 })
    );
    hair.position.y = 1.54;
    player.add(hair);

    const eyeMat = new THREE.MeshBasicMaterial({ color: '#1e1b4b' });
    [-0.085, 0.085].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eye.position.set(ex, 1.52, 0.23);
      player.add(eye);
    });

    // Arms + Hands
    const armMat = new THREE.MeshStandardMaterial({ color: '#8b5cf6', roughness: 0.6 });
    const handMat = new THREE.MeshStandardMaterial({ color: '#f5cba7', roughness: 0.55 });
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.32, 1.15, 0);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.45, 10), armMat);
    lSleeve.position.y = -0.22;
    leftArm.add(lSleeve);
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), handMat);
    lHand.position.y = -0.47;
    leftArm.add(lHand);
    player.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.32, 1.15, 0);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.45, 10), armMat);
    rSleeve.position.y = -0.22;
    rightArm.add(rSleeve);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), handMat);
    rHand.position.y = -0.47;
    rightArm.add(rHand);
    player.add(rightArm);

    // Legs + Sneakers
    const legMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.13, 0.54, 0);
    const lTrouser = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.48, 10), legMat);
    lTrouser.position.y = -0.24;
    leftLeg.add(lTrouser);
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
    lShoe.position.set(0, -0.49, 0.04);
    leftLeg.add(lShoe);
    player.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.13, 0.54, 0);
    const rTrouser = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.48, 10), legMat);
    rTrouser.position.y = -0.24;
    rightLeg.add(rTrouser);
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
    rShoe.position.set(0, -0.49, 0.04);
    rightLeg.add(rShoe);
    player.add(rightLeg);

    scene.add(player);

    // Input & Raycasting
    const keys: Record<string, boolean> = {};
    let walkTarget: THREE.Vector3 | null = null;
    let currentNearest: InteractableMeta | null = null;

    const triggerAction = (action: InteractiveActionId) => {
      if (action === 'fountain_water') {
        setToast('💧 Hydration break logged! Drinking water keeps you energized.');
      } else if (action === 'bench_rest') {
        setToast('🌿 Mindful pause logged! Take 3 slow deep breaths.');
      }
      if (action === 'exit_town') {
        onExitRoomRef.current();
      } else {
        onInteractRef.current(action);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      keys[k] = true;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        walkTarget = null;
      }
      if (k === 'e' && currentNearest) {
        triggerAction(currentNearest.action);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handlePointerDown = (e: PointerEvent) => {
      if (modalOpenRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableTargets, true);
      if (hits.length > 0) {
        const action = hits[0].object.userData.action as InteractiveActionId | undefined;
        if (action) {
          triggerAction(action);
          return;
        }
      }

      const groundHits = raycaster.intersectObject(groundMesh);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        walkTarget = new THREE.Vector3(
          THREE.MathUtils.clamp(pt.x, bounds.minX, bounds.maxX),
          0,
          THREE.MathUtils.clamp(pt.z, bounds.minZ, bounds.maxZ)
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      let dx = 0;
      let dz = 0;
      if (keys['w'] || keys['arrowup']) dz -= 1;
      if (keys['s'] || keys['arrowdown']) dz += 1;
      if (keys['a'] || keys['arrowleft']) dx -= 1;
      if (keys['d'] || keys['arrowright']) dx += 1;

      let isMoving = false;
      const speed = isRoom ? 5.2 : 6.4;

      if (dx !== 0 || dz !== 0) {
        const len = Math.hypot(dx, dz);
        dx /= len;
        dz /= len;
        player.position.x = THREE.MathUtils.clamp(player.position.x + dx * speed * dt, bounds.minX, bounds.maxX);
        player.position.z = THREE.MathUtils.clamp(player.position.z + dz * speed * dt, bounds.minZ, bounds.maxZ);
        player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(dx, dz), 0.22);
        isMoving = true;
      } else if (walkTarget) {
        const toTarget = walkTarget.clone().sub(player.position);
        const dist = toTarget.length();
        if (dist > 0.2) {
          toTarget.normalize();
          player.position.addScaledVector(toTarget, Math.min(speed * dt, dist));
          player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(toTarget.x, toTarget.z), 0.22);
          isMoving = true;
        } else {
          walkTarget = null;
        }
      }

      // Realistic walking stride + breathing idle
      if (isMoving && !prefersReducedMotion) {
        const swing = Math.sin(elapsed * 13) * 0.52;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.75;
        rightArm.rotation.x = swing * 0.75;
        player.position.y = Math.abs(Math.sin(elapsed * 13)) * 0.09;
      } else {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = 0;
        rightArm.rotation.x = 0;
        player.position.y = prefersReducedMotion ? 0 : Math.sin(elapsed * 2.4) * 0.02;
      }

      // Collectible Orbs check
      for (const orb of collectibleOrbs) {
        if (!orb.collected && Math.hypot(player.position.x - orb.x, player.position.z - orb.z) < 0.9) {
          orb.collected = true;
          orb.mesh.visible = false;
          setOrbsCollected((c) => c + 1);
          setToast('✨ Wellness Star collected! Keep exploring CareVille.');
        }
      }

      animatedProps.forEach((p) => p.update(elapsed, dt));

      // Smooth camera follow
      const camOffsetZ = isRoom ? 8.8 : 14.5;
      const camOffsetY = isRoom ? 7.8 : 13.0;
      const targetCamX = player.position.x * 0.45;
      const targetCamZ = player.position.z * 0.45 + camOffsetZ;
      camera.position.x += (targetCamX - camera.position.x) * 0.09;
      camera.position.z += (targetCamZ - camera.position.z) * 0.09;
      camera.position.y += (camOffsetY - camera.position.y) * 0.09;
      camera.lookAt(player.position.x * 0.55, 0.9, player.position.z * 0.55);

      // Nearest interactable check
      let closest: InteractableMeta | null = null;
      let closestDist = Infinity;
      for (const item of interactables) {
        const dist = Math.hypot(player.position.x - item.x, player.position.z - item.z);
        const ring = rings[item.id];
        if (ring) {
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (dist < 2.4) {
            mat.opacity = 0.9;
            if (!prefersReducedMotion) {
              const s = 1 + Math.sin(elapsed * 4.5) * 0.07;
              ring.scale.set(s, s, 1);
            }
          } else {
            mat.opacity = 0.3;
            ring.scale.set(1, 1, 1);
          }
        }
        if (dist < 2.4 && dist < closestDist) {
          closestDist = dist;
          closest = item;
        }
      }

      if (closest?.id !== currentNearest?.id) {
        currentNearest = closest;
        setNearest(closest);
      }

      if (closest) {
        projVec.set(closest.x, closest.promptY ?? 2.5, closest.z);
        projVec.project(camera);
        setPromptPos({
          x: (projVec.x * 0.5 + 0.5) * (container.clientWidth || 800),
          y: (-projVec.y * 0.5 + 0.5) * (container.clientHeight || 500),
          visible: true,
        });
      } else {
        setPromptPos((p) => (p.visible ? { ...p, visible: false } : p));
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sceneMode]);

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-3xl overflow-hidden border border-violet-200/80 shadow-md bg-[#efeafd]">
      <div ref={mountRef} className="w-full h-full cursor-pointer" />

      {/* Top-Left Player / Room Exit HUD */}
      <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
        <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-violet-100 shadow-sm px-3.5 py-2 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-sm font-bold text-violet-800">
            {playerName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 leading-tight">{playerName}</div>
            <div className="text-[11px] text-slate-500 leading-tight">
              {sceneMode === 'town' ? `Stars: ${orbsCollected}/5` : `Inside ${sceneMode}`}
            </div>
          </div>
        </div>

        {sceneMode !== 'town' && (
          <button
            type="button"
            onClick={onExitRoom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/95 hover:bg-rose-50 text-rose-700 border border-rose-200 shadow-sm text-xs font-bold transition"
          >
            <DoorOpen className="w-4 h-4" />
            Exit to Town
          </button>
        )}
      </div>

      {/* Top-Right Nearest Interaction Card */}
      <div className="absolute top-3.5 right-3.5 bg-white/90 backdrop-blur-md rounded-2xl border border-violet-100 shadow-sm px-3.5 py-2 flex items-center gap-2">
        <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
        <div>
          <div className="text-xs font-bold text-slate-900 leading-tight">
            {nearest ? nearest.label : sceneMode === 'pharmacy' ? 'Pharmacy Room' : sceneMode === 'clinic' ? 'Clinic Room' : 'CareVille Town'}
          </div>
          <div className="text-[11px] text-slate-500 leading-tight">
            {nearest ? nearest.subtitle : 'Wander around or click'}
          </div>
        </div>
      </div>

      {/* Toast for playable props (Fountain, Bench, Stars) */}
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-slate-900/85 text-white text-xs font-semibold shadow-lg backdrop-blur">
          {toast}
        </div>
      )}

      {/* Floating 3D-projected "Press E" prompt */}
      {nearest && promptPos.visible && (
        <button
          type="button"
          onClick={() => {
            if (nearest.action === 'exit_town') onExitRoom();
            else onInteract(nearest.action);
          }}
          style={{ left: `${promptPos.x}px`, top: `${promptPos.y}px` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transition animate-bounce"
        >
          <Sparkles className="w-3 h-3" />
          Press E: {nearest.label}
        </button>
      )}

      {/* Bottom Controls Pill */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 pointer-events-none bg-white/90 backdrop-blur-md rounded-full border border-violet-100 shadow-sm px-4 py-1.5 flex items-center gap-2 text-[11px] text-slate-600 whitespace-nowrap">
        <span className="font-bold text-violet-800 bg-violet-100 px-1.5 py-0.5 rounded">W A S D</span>
        <span>move</span>
        <span className="text-slate-300">•</span>
        <span className="font-bold text-violet-800 bg-violet-100 px-1.5 py-0.5 rounded">E</span>
        <span>interact</span>
        <span className="text-slate-300">•</span>
        <span>click to walk or open</span>
      </div>
    </div>
  );
}
