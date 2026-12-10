import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const UP = new THREE.Vector3(0, 1, 0);

const COLOUR_PATTERNS = [
  [/pearl|white|ivory|snow/i, '#eceff1'],
  [/black|midnight|onyx|obsidian|ebony/i, '#141416'],
  [/red|crimson|ruby|scarlet/i, '#9d1b21'],
  [/blue|navy|azure|ocean|marine/i, '#1b3a6b'],
  [/silver|grey|gray|graphite|gunmetal|titanium|platinum/i, '#7b8087'],
  [/green|olive|emerald|sage/i, '#224d3b'],
  [/brown|bronze|copper|beige|sand|tan/i, '#7a5a3a'],
  [/gold|champagne|bronze gold/i, '#c8a960'],
  [/orange|amber|copper orange/i, '#bf5a1f'],
  [/yellow/i, '#d8b22a'],
];

export const resolveColourHex = (name) => {
  if (typeof name === 'string' && name.trim().startsWith('#')) return name.trim();
  const match = COLOUR_PATTERNS.find(([pattern]) => pattern.test(name || ''));
  return match ? match[1] : '#2f3134';
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function CarViewer3D({ modelName = 'Car', colour = '', colours = [], onColourChange }) {
  const mountRef = useRef(null);
  const apiRef = useRef({});
  const [mode, setMode] = useState('exterior');
  const [spinning, setSpinning] = useState(true);
  const [lights, setLights] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const modeRef = useRef(mode);
  const spinRef = useRef(spinning);

  useEffect(() => {
    modeRef.current = mode;
    const materials = apiRef.current.materials;
    if (materials) {
      if (materials.roof) materials.roof.visible = mode !== 'inside';
      if (materials.glass) materials.glass.opacity = mode === 'inside' ? 0.12 : 0.62;
    }
    if (mode === 'inside') setSpinning(false);
  }, [mode]);

  useEffect(() => {
    spinRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    const materials = apiRef.current.materials;
    if (!materials) return;
    if (materials.headlight) materials.headlight.emissiveIntensity = lights ? 2.6 : 0.5;
    if (materials.beams) {
      materials.beams.forEach((beam) => {
        beam.intensity = lights ? 26 : 0;
      });
    }
  }, [lights]);

  useEffect(() => {
    const target = apiRef.current.targetColor;
    if (target) target.set(resolveColourHex(colour));
  }, [colour]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (error) {
      setFailed(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x060606, 13, 28);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.04, 60);
    camera.position.set(5.35, 2.5, 5.85);
    const cameraLook = new THREE.Vector3(0, 0.78, 0);
    camera.lookAt(cameraLook);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x0a0a0a, 0.6));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(6, 9, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0012;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbfd4ff, 0.8);
    fillLight.position.set(-6, 4, -4);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xd4af37, 24, 20, 2);
    rimLight.position.set(-3.6, 2.4, -5.2);
    scene.add(rimLight);

    const cabinLight = new THREE.PointLight(0xffe8b8, 1.6, 5, 2);
    cabinLight.position.set(0.1, 1.32, 0);
    scene.add(cabinLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 72),
      new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.42, metalness: 0.45 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const goldRing = new THREE.Mesh(
      new THREE.RingGeometry(3.55, 3.62, 96),
      new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    goldRing.rotation.x = -Math.PI / 2;
    goldRing.position.y = 0.012;
    scene.add(goldRing);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(5.1, 5.14, 96),
      new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.012;
    scene.add(outerRing);

    const car = new THREE.Group();
    car.rotation.y = 0.48;
    scene.add(car);

    const paint = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(resolveColourHex(colour)),
      metalness: 0.55,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15,
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x0b1014,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.62,
      envMapIntensity: 1.6,
    });
    const trim = new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.4, roughness: 0.6 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd6d8dc, metalness: 1, roughness: 0.18 });
    const tyre = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95, metalness: 0.05 });
    const rim = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.95, roughness: 0.22 });
    const headlight = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff2cc,
      emissiveIntensity: 0.5,
      metalness: 0.3,
      roughness: 0.25,
    });
    const taillight = new THREE.MeshStandardMaterial({
      color: 0x7c1010,
      emissive: 0xff2f2f,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: 0.3 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.85, metalness: 0.05 });
    const screen = new THREE.MeshStandardMaterial({ color: 0x0a1622, emissive: 0x2f6f9e, emissiveIntensity: 0.9, roughness: 0.3 });

    const rounded = (width, height, depth, radius = 0.12, segments = 5) =>
      new RoundedBoxGeometry(width, height, depth, segments, radius);

    const add = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = material !== glass;
      mesh.receiveShadow = true;
      car.add(mesh);
      return mesh;
    };

    add(rounded(4.15, 0.62, 1.86, 0.24), paint, 0, 0.63, 0);
    add(rounded(1.35, 0.34, 1.72, 0.16), paint, 1.32, 0.94, 0);
    add(rounded(1.05, 0.3, 1.7, 0.14), paint, -1.62, 0.92, 0);
    add(rounded(0.34, 0.3, 1.8, 0.1), trim, 2.02, 0.52, 0);
    add(rounded(0.3, 0.3, 1.8, 0.1), trim, -2.02, 0.54, 0);

    add(rounded(2.4, 0.6, 1.56, 0.2), glass, -0.22, 1.2, 0);
    const roof = add(rounded(1.85, 0.14, 1.5, 0.06), paint, -0.28, 1.48, 0);

    add(rounded(0.1, 0.58, 0.09, 0.03), paint, 0.86, 1.18, 0.74);
    add(rounded(0.1, 0.58, 0.09, 0.03), paint, 0.86, 1.18, -0.74);
    add(rounded(0.1, 0.58, 0.09, 0.03), paint, -1.32, 1.18, 0.72);
    add(rounded(0.1, 0.58, 0.09, 0.03), paint, -1.32, 1.18, -0.72);
    add(rounded(0.09, 0.58, 0.08, 0.03), paint, -0.35, 1.18, 0.78);
    add(rounded(0.09, 0.58, 0.08, 0.03), paint, -0.35, 1.18, -0.78);

    add(rounded(3, 0.03, 0.03, 0.01), gold, -0.05, 0.86, 0.94);
    add(rounded(3, 0.03, 0.03, 0.01), gold, -0.05, 0.86, -0.94);
    add(rounded(3.1, 0.1, 0.12, 0.03), trim, -0.1, 0.36, 0.92);
    add(rounded(3.1, 0.1, 0.12, 0.03), trim, -0.1, 0.36, -0.92);

    add(rounded(0.1, 0.2, 0.92, 0.04), trim, 2.14, 0.66, 0);
    add(rounded(0.05, 0.035, 0.86, 0.01), gold, 2.18, 0.66, 0);
    add(rounded(0.05, 0.035, 0.86, 0.01), gold, 2.18, 0.58, 0);

    add(rounded(0.1, 0.16, 0.42, 0.05), headlight, 2.12, 0.88, 0.62);
    add(rounded(0.1, 0.16, 0.42, 0.05), headlight, 2.12, 0.88, -0.62);
    add(rounded(0.05, 0.05, 0.34, 0.02), gold, 2.16, 0.74, 0.62);
    add(rounded(0.05, 0.05, 0.34, 0.02), gold, 2.16, 0.74, -0.62);

    add(rounded(0.08, 0.14, 0.5, 0.04), taillight, -2.16, 0.92, 0.58);
    add(rounded(0.08, 0.14, 0.5, 0.04), taillight, -2.16, 0.92, -0.58);

    add(rounded(0.2, 0.1, 0.28, 0.05), trim, 0.72, 1.16, 0.95);
    add(rounded(0.2, 0.1, 0.28, 0.05), trim, 0.72, 1.16, -0.95);

    add(rounded(0.18, 0.045, 0.05, 0.02), chrome, 0.18, 0.98, 0.945);
    add(rounded(0.18, 0.045, 0.05, 0.02), chrome, 0.18, 0.98, -0.945);
    add(rounded(0.16, 0.045, 0.05, 0.02), chrome, -0.85, 0.98, 0.945);
    add(rounded(0.16, 0.045, 0.05, 0.02), chrome, -0.85, 0.98, -0.945);

    const makeWheel = (x, z) => {
      const group = new THREE.Group();
      const tyreGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.26, 32);
      tyreGeometry.rotateX(Math.PI / 2);
      const tyreMesh = new THREE.Mesh(tyreGeometry, tyre);
      tyreMesh.castShadow = true;
      tyreMesh.receiveShadow = true;
      group.add(tyreMesh);

      const rimGeometry = new THREE.CylinderGeometry(0.24, 0.24, 0.27, 24);
      rimGeometry.rotateX(Math.PI / 2);
      const rimMesh = new THREE.Mesh(rimGeometry, rim);
      rimMesh.castShadow = true;
      group.add(rimMesh);

      for (let index = 0; index < 5; index += 1) {
        [0.135, -0.135].forEach((face) => {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.02), chrome);
          spoke.rotation.z = (Math.PI / 5) * index;
          spoke.position.z = face;
          group.add(spoke);
        });
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 16), chrome);
      hub.rotation.x = Math.PI / 2;
      group.add(hub);

      group.position.set(x, 0.42, z);
      car.add(group);
    };

    makeWheel(1.35, 0.9);
    makeWheel(1.35, -0.9);
    makeWheel(-1.35, 0.9);
    makeWheel(-1.35, -0.9);

    [
      [1.35, 1],
      [1.35, -1],
      [-1.35, 1],
      [-1.35, -1],
    ].forEach(([x, side]) => {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 28, Math.PI), trim);
      arch.position.set(x, 0.42, side * 0.93);
      arch.rotation.y = side > 0 ? 0 : Math.PI;
      arch.castShadow = true;
      car.add(arch);
    });

    const interior = new THREE.Group();
    car.add(interior);

    const addInterior = (geometry, material, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      interior.add(mesh);
      return mesh;
    };

    addInterior(rounded(2.35, 0.06, 1.5, 0.03), leather, -0.2, 0.82, 0);
    addInterior(rounded(0.4, 0.26, 1.42, 0.06), trim, 0.68, 0.98, 0);
    addInterior(rounded(0.1, 0.2, 1.3, 0.03), paint, 0.9, 1.08, 0);
    addInterior(rounded(0.05, 0.22, 0.42, 0.02), screen, 0.52, 1.02, 0.02);
    addInterior(rounded(0.9, 0.16, 0.22, 0.04), trim, 0.32, 0.9, 0);

    const steering = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 16, 40), leather);
    steering.position.set(0.34, 1.02, 0.36);
    steering.rotation.y = Math.PI / 2;
    interior.add(steering);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 12), trim);
    column.position.set(0.5, 0.95, 0.36);
    column.rotation.z = Math.PI / 2;
    interior.add(column);

    const seat = (x, z, width = 0.46) => {
      addInterior(rounded(0.5, 0.16, width, 0.06), leather, x, 0.92, z);
      const back = addInterior(rounded(0.14, 0.56, width, 0.06), leather, x - 0.26, 1.16, z);
      back.rotation.z = -0.16;
      addInterior(rounded(0.1, 0.16, width * 0.55, 0.04), leather, x - 0.3, 1.47, z);
    };

    seat(0.1, 0.36);
    seat(0.1, -0.36);
    addInterior(rounded(0.5, 0.16, 1.3, 0.06), leather, -0.95, 0.94, 0);
    addInterior(rounded(0.14, 0.5, 1.3, 0.06), leather, -1.2, 1.16, 0);

    const beams = [0.62, -0.62].map((z) => {
      const beam = new THREE.PointLight(0xfff0c8, 0, 14, 2);
      beam.position.set(2.5, 0.8, z);
      car.add(beam);
      return beam;
    });

    const orbit = { zoom: 1, height: 2.5 };
    const desiredPosition = new THREE.Vector3();
    const desiredLook = new THREE.Vector3(0, 0.78, 0);
    const insidePosition = new THREE.Vector3(0.02, 1.22, 0.34);
    const insideLook = new THREE.Vector3(3, 0.98, 0.34);
    let desiredFov = 38;

    const el = renderer.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event) => {
      if (modeRef.current === 'inside') return;
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      setSpinning(false);
      if (el.setPointerCapture) el.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging) return;
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      car.rotation.y += deltaX * 0.008;
      orbit.height = clamp(orbit.height - deltaY * 0.012, 1.15, 5.4);
    };

    const onPointerUp = (event) => {
      dragging = false;
      if (el.releasePointerCapture) el.releasePointerCapture(event.pointerId);
    };

    const onWheel = (event) => {
      event.preventDefault();
      orbit.zoom = clamp(orbit.zoom + Math.sign(event.deltaY) * 0.06, 0.72, 1.35);
    };

    const onContextLost = (event) => {
      event.preventDefault();
      setFailed(true);
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('pointerleave', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('webglcontextlost', onContextLost);

    const resize = () => {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    let visible = true;
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(mount);

    const targetColor = new THREE.Color(resolveColourHex(colour));
    apiRef.current = {
      materials: { paint, glass, roof, headlight, beams },
      targetColor,
      reset: () => {
        orbit.zoom = 1;
        orbit.height = 2.5;
        car.rotation.y = 0.48;
        setMode('exterior');
        setSpinning(true);
      },
    };

    const clock = new THREE.Clock();
    let frame = 0;
    let firstFrame = true;

    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      if (!visible) return;

      if (spinRef.current && modeRef.current === 'exterior' && !dragging) {
        car.rotation.y += delta * 0.38;
      }
      paint.color.lerp(targetColor, Math.min(1, delta * 4));

      if (modeRef.current === 'inside') {
        desiredPosition.copy(insidePosition).applyAxisAngle(UP, car.rotation.y);
        desiredLook.copy(insideLook).applyAxisAngle(UP, car.rotation.y);
        desiredFov = 72;
      } else {
        desiredPosition.set(5.35 * orbit.zoom, orbit.height, 5.85 * orbit.zoom);
        desiredLook.set(0, 0.78, 0);
        desiredFov = 38;
      }

      const ease = Math.min(1, delta * 7);
      camera.position.lerp(desiredPosition, ease);
      cameraLook.lerp(desiredLook, ease);
      camera.lookAt(cameraLook);

      if (Math.abs(camera.fov - desiredFov) > 0.01) {
        camera.fov += (desiredFov - camera.fov) * ease;
        camera.updateProjectionMatrix();
      }

      renderer.render(scene, camera);

      if (firstFrame) {
        firstFrame = false;
        setReady(true);
      }
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('pointerleave', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((object) => {
        if (object.isMesh) {
          object.geometry?.dispose?.();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material?.dispose?.();
        }
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
      apiRef.current = {};
    };
  }, []);

  return (
    <div className="viewer3d">
      <div className="viewer3d-stage" ref={mountRef}>
        {!ready && !failed ? (
          <div className="viewer3d-loader">
            <span className="spinner-border spinner-border-sm" role="status" />
            <span>Building your 3D model…</span>
          </div>
        ) : null}

        {failed ? (
          <div className="viewer3d-fallback">
            <i className="bi bi-badge-3d" />
            <p>This browser could not start WebGL, so the interactive 3D showroom is unavailable. The photo gallery above still works.</p>
          </div>
        ) : null}

        {!failed ? (
          <>
            <span className="viewer3d-badge">
              <i className="bi bi-badge-3d" /> Live 3D
            </span>
            <span className="viewer3d-model">{modelName}</span>
            <span className="viewer3d-hint d-none d-md-inline-flex">
              {mode === 'inside' ? 'Interior · switch to 360° to rotate' : 'Drag to rotate · scroll to zoom'}
            </span>
          </>
        ) : null}
      </div>

      <div className="viewer3d-bar">
        <div className="viewer3d-tabs" role="tablist" aria-label="3D view mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'exterior'}
            className={`v3d-btn ${mode === 'exterior' ? 'active' : ''}`}
            onClick={() => setMode('exterior')}
          >
            <i className="bi bi-arrow-repeat" /> 360° exterior
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'inside'}
            className={`v3d-btn ${mode === 'inside' ? 'active' : ''}`}
            onClick={() => setMode('inside')}
          >
            <i className="bi bi-person-workspace" /> Inside view
          </button>
        </div>

        <div className="viewer3d-tools">
          <button
            type="button"
            className={`v3d-btn ${spinning ? 'active' : ''}`}
            aria-pressed={spinning}
            onClick={() => setSpinning((value) => !value)}
          >
            <i className={`bi ${spinning ? 'bi-pause-circle' : 'bi-play-circle'}`} /> {spinning ? 'Pause spin' : 'Auto spin'}
          </button>
          <button
            type="button"
            className={`v3d-btn ${lights ? 'active' : ''}`}
            aria-pressed={lights}
            onClick={() => setLights((value) => !value)}
          >
            <i className="bi bi-lightbulb" /> Lights
          </button>
          <button type="button" className="v3d-btn" onClick={() => apiRef.current.reset?.()}>
            <i className="bi bi-arrow-counterclockwise" /> Reset
          </button>
        </div>
      </div>

      {colours.length ? (
        <div className="viewer3d-colours">
          <span className="v3d-note">Body colour</span>
          {colours.map((item) => (
            <button
              key={item}
              type="button"
              title={item}
              aria-label={item}
              className={`v3d-swatch ${colour === item ? 'active' : ''}`}
              style={{ background: resolveColourHex(item) }}
              onClick={() => onColourChange?.(item)}
            />
          ))}
          <span className="v3d-current">{colour}</span>
        </div>
      ) : null}
    </div>
  );
}
