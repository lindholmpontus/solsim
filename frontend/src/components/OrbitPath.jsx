// OrbitPath.jsx
import React, { useMemo } from 'react';
import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;
const DISTANCE_SCALE = 1 / 1e9; // samma som i Planet.jsx

// r(θ) = a(1 - e²) / (1 + e cosθ)
// Om orbitalElements används (du använder pathPoints just nu)
function computeEllipsePoints({ a, e = 0, incl = 0, argPeri = 0, longAsc = 0 }, segments = 256) {
  const pts = [];
  const aScaled = a * DISTANCE_SCALE;

  const inclR = incl * DEG2RAD;
  const argPeriR = argPeri * DEG2RAD;
  const longAscR = longAsc * DEG2RAD;

  const rot = new THREE.Matrix4()
    .multiply(new THREE.Matrix4().makeRotationZ(longAscR))
    .multiply(new THREE.Matrix4().makeRotationX(inclR))
    .multiply(new THREE.Matrix4().makeRotationZ(argPeriR));

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const r = (aScaled * (1 - e * e)) / (1 + e * Math.cos(theta));

    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);

    const v = new THREE.Vector3(x, y, 0).applyMatrix4(rot);
    pts.push(v);
  }

  return pts;
}

export function OrbitPath({ orbitalElements = null, pathPoints = null, segments = 256, color = '#888', tubeRadius = 0.006 }) {
  // Bygg punktlista
  const points = useMemo(() => {
    if (pathPoints && pathPoints.length > 1) {
      // Från backend – pathPoints är SI meter
      return pathPoints.map(
        p => new THREE.Vector3(
          p.x * DISTANCE_SCALE,
          p.y * DISTANCE_SCALE,
          p.z * DISTANCE_SCALE
        )
      );
    } else if (orbitalElements) {
      // analytisk ellips
      return computeEllipsePoints(orbitalElements, segments);
    }
    return [];
  }, [pathPoints, orbitalElements, segments]);

  // Skapa en smooth Catmull-Rom-kurva
  const curve = useMemo(() => {
    if (points.length < 3) return null;
    return new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.01);
  }, [points]);

  // TubeGeometry (går alltid att se, ignorerar ej linewidth)
  const tubeGeom = useMemo(() => {
    if (!curve) return null;
    return new THREE.TubeGeometry(curve, points.length * 2, tubeRadius, 8, true);
  }, [curve, points, tubeRadius]);

  if (!tubeGeom) return null;

  return (
    <mesh geometry={tubeGeom} frustumCulled={false}>
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.9}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
