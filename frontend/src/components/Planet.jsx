// Planet.jsx
import React, { useRef, useEffect } from 'react';
import { useLoader, useFrame } from '@react-three/fiber';
import { TextureLoader, Vector3 } from 'three';
import * as THREE from 'three';
import { Trail } from '@react-three/drei';
import { OrbitPath } from './OrbitPath';
import sunTexture from '../assets/textures/sun.jpg';
import earthTexture from '../assets/textures/earth.jpg';
import marsTexture from '../assets/textures/mars.jpg';
import jupiterTexture from '../assets/textures/jupiter.jpg';
import mercuryTexture from '../assets/textures/mercury.jpg';
import venusTexture from '../assets/textures/venus.jpg';
import saturnTexture from '../assets/textures/saturn.jpg';
import uranusTexture from '../assets/textures/uranus.jpg';
import neptuneTexture from '../assets/textures/neptune.jpg';

const DISTANCE_SCALE = 1 / 1e9; 
const RADIUS_SCALE = 1 / 1e8;

const whiteTexture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
const textureMap = {
  Sun: sunTexture,
  Mercury: mercuryTexture,
  Venus: venusTexture,
  Earth: earthTexture,
  Mars: marsTexture,
  Jupiter: jupiterTexture,
  Saturn: saturnTexture,
  Uranus: uranusTexture,
  Neptune: neptuneTexture,
};

export function Planet({ planet, showOrbit = true, orbitFrom = 'elements'  }) {
  const meshRef = useRef();
  const texture = useLoader(TextureLoader, textureMap[planet.name] || sunTexture);


  const x0 = (planet.position?.x || 0) * DISTANCE_SCALE;
  const y0 = (planet.position?.y || 0) * DISTANCE_SCALE;
  const z0 = (planet.position?.z || 0) * DISTANCE_SCALE;

  let radius = planet.radius * RADIUS_SCALE;
  if (radius < 0.1) radius = 0.1;
  if (planet.name === 'Sun') radius = 2;


  const prevPosRef = useRef(new THREE.Vector3(x0, y0, z0));
  const nextPosRef = useRef(new THREE.Vector3(x0, y0, z0));
  const updateTimeRef = useRef(0);


  useEffect(() => {
    if (!planet.position) return;


    if (meshRef.current) {
      prevPosRef.current.copy(meshRef.current.position);
    }


    nextPosRef.current.set(
      planet.position.x * DISTANCE_SCALE,
      planet.position.y * DISTANCE_SCALE,
      planet.position.z * DISTANCE_SCALE
    );

    updateTimeRef.current = performance.now();
  }, [planet.position]);

  useFrame(() => {
    if (!meshRef.current) return;

    const now = performance.now();
    const elapsed = now - updateTimeRef.current;
    const updateInterval = 50; 


    let alpha = Math.min(elapsed / updateInterval, 1.0);


    meshRef.current.position.lerpVectors(prevPosRef.current, nextPosRef.current, alpha);
  });


  const trailLength = planet.trailLength || 40;


  return (
    <>
      {showOrbit && (
        <OrbitPath
          orbitalElements={orbitFrom === 'elements' ? planet.orbitalElements : null}
          pathPoints={orbitFrom === 'points' ? planet.pathPoints : null}
          color={planet.color || '#888'}
          segments={512}
          tubeRadius={planet.name === 'Sun' ? 0.02 : 0.006} 
        />
      )}

      <mesh ref={meshRef} position={[x0, y0, z0]}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial
          map={texture}
          emissive={planet.name === 'Sun' ? 0xffff00 : 0x000000}
          emissiveIntensity={planet.name === 'Sun' ? 2 : 0}
          emissiveMap={planet.name === 'Sun' ? texture : null}
        />
      </mesh>
    </>
  );

}
