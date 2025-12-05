// SolarSystem.jsx — komplett, redo att klistras in
import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Planet } from './Planet';


function CameraUpdater({ focusedPlanet, planets }) {
  const { camera, controls } = useThree();
  const planetsRef = useRef(planets);
  const focusedPlanetRef = useRef(focusedPlanet);
  const previousPositionRef = useRef(null);

  useEffect(() => {
    planetsRef.current = planets;
  }, [planets]);

  useEffect(() => {
    focusedPlanetRef.current = focusedPlanet;
    previousPositionRef.current = null; 

    if (!controls) return;
    const planet = planetsRef.current.find(p => p.name === focusedPlanet);
    if (!planet || !planet.position) return;

    const DISTANCE_SCALE = 1 / 1e9;
    const tx = planet.position.x * DISTANCE_SCALE;
    const ty = planet.position.y * DISTANCE_SCALE;
    const tz = planet.position.z * DISTANCE_SCALE;


    controls.target.set(tx, ty, tz);


    const RADIUS_SCALE = 1 / 1e8;
    let visualRadius = planet.radius * RADIUS_SCALE;

    if (visualRadius < 0.1) visualRadius = 0.1;
    if (planet.name === 'Sun') visualRadius = 2;


    const distanceMultiplier = planet.name === 'Sun' ? 4 : 5;
    const minDistance = 2; 
    const offset = Math.max(visualRadius * distanceMultiplier, minDistance);


    if (!previousPositionRef.current) {
      camera.position.set(tx, ty + offset * 0.5, tz + offset);
      controls.target.set(tx, ty, tz);
      controls.update();
    }
  }, [focusedPlanet, controls, camera]);


  const prevTargetRef = useRef(new THREE.Vector3());
  const nextTargetRef = useRef(new THREE.Vector3());
  const updateTimeRef = useRef(0);

  useEffect(() => {
    const planet = planetsRef.current.find(p => p.name === focusedPlanetRef.current);
    if (!planet || !planet.position) return;

    const DISTANCE_SCALE = 1 / 1e9;


    if (controls) {
      prevTargetRef.current.copy(controls.target);
    }

    nextTargetRef.current.set(
      planet.position.x * DISTANCE_SCALE,
      planet.position.y * DISTANCE_SCALE,
      planet.position.z * DISTANCE_SCALE
    );

    updateTimeRef.current = performance.now();
  }, [planets, controls]); 

  useFrame(() => {
    if (!controls) return;

    const now = performance.now();
    const elapsed = now - updateTimeRef.current;
    const updateInterval = 50;
    let alpha = Math.min(elapsed / updateInterval, 1.0);

    
    const currentTarget = new THREE.Vector3();
    currentTarget.lerpVectors(prevTargetRef.current, nextTargetRef.current, alpha);

   
    const delta = new THREE.Vector3().subVectors(currentTarget, controls.target);


    camera.position.add(delta);
    controls.target.copy(currentTarget);

    controls.update();
  });

  return null;
}

export function SolarSystem() {
  const [planets, setPlanets] = useState([]);
  const [focusedPlanet, setFocusedPlanet] = useState('Sun');
  const stateIntervalRef = useRef(null);


  useEffect(() => {
    let mounted = true;
    async function loadEphemeris() {
      try {

        const res = await fetch('http://localhost:8080/api/simulation/state/withEphemeris?dt=172800&steps=32000');
        if (!res.ok) {
          console.error('Ephemeris fetch failed', res.status, await res.text());
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        const ORBITAL_PERIODS = {
          Mercury: 88,
          Venus: 225,
          Earth: 366,
          Mars: 687,
          Jupiter: 4333,
          Saturn: 10759,
          Uranus: 30685,
          Neptune: 60190
        };

        const normalized = data.map(p => {

          const periodDays = ORBITAL_PERIODS[p.name] || 10000;

  
          const stepsPerOrbit = Math.ceil(periodDays / 2);


          const limit = Math.min(p.pathPoints.length, stepsPerOrbit + 10);

          return {
            ...p,
            pathPoints: (p.pathPoints || []).slice(0, limit).map(pt => ({
              x: Number(pt.x),
              y: Number(pt.y),
              z: Number(pt.z),
              t: pt.t
            }))
          };
        });
        setPlanets(normalized);
      } catch (err) {
        console.error('Failed to load ephemerides', err);
      }
    }
    loadEphemeris();
    return () => { mounted = false; };
  }, []);


  useEffect(() => {
    async function fetchStateOnce() {
      try {
        const res = await fetch('http://localhost:8080/api/simulation/state');
        if (!res.ok) return;

        const live = await res.json();
        setPlanets(prev => {
          const liveMap = new Map(live.map(p => [p.name, p]));
          return prev.length ? prev.map(p => {
            const l = liveMap.get(p.name);
            return l
              ? { ...p, position: l.position, velocity: l.velocity }
              : p;
          }) : live;
        });
      } catch (err) {
        console.error('Failed to fetch live state', err);
      }
    }

    fetchStateOnce();
    stateIntervalRef.current = setInterval(fetchStateOnce, 50);

    return () => {
      if (stateIntervalRef.current) clearInterval(stateIntervalRef.current);
    };
  }, []);

  const handleReset = async () => {
    await fetch('http://localhost:8080/api/simulation/reset', { method: 'POST' });
  };


  const getTargetPosition = () => {
    const planet = planets.find(p => p.name === focusedPlanet);
    if (!planet || !planet.position) return [0, 0, 0];

    const s = 1 / 1e9;
    return [
      planet.position.x * s,
      planet.position.y * s,
      planet.position.z * s
    ];
  };


  const getMaxDistance = () =>
    focusedPlanet === 'Sun' ? 7000 : 1000;

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 10, color: 'white', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h1>Solar System Simulator</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={handleReset} style={{ padding: '10px', cursor: 'pointer' }}>Reset</button>
          {['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(name => (
            <button
              key={name}
              onClick={() => setFocusedPlanet(name)}
              style={{
                padding: '10px',
                cursor: 'pointer',
                backgroundColor: focusedPlanet === name ? '#646cff' : '#1a1a1a'
              }}
            >
              Focus {name}
            </button>
          ))}
        </div>
      </div>

      <Canvas camera={{ position: [0, 200, 400], fov: 60, far: 20000 }}>
        <ambientLight intensity={0.1} />
        <pointLight position={[0, 0, 0]} intensity={2} decay={0} distance={1000} />
        <Stars radius={5000} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

        <OrbitControls
          makeDefault
          target={getTargetPosition()}
          enableDamping
          dampingFactor={0.08}
          minDistance={5}
          maxDistance={getMaxDistance()}
        />

        <CameraUpdater focusedPlanet={focusedPlanet} planets={planets} />

        {planets.map(planet => (
          <Planet key={planet.name} planet={planet} orbitFrom="points" showOrbit={planet.name !== 'Sun'} />
        ))}
      </Canvas>
    </div>
  );
}
