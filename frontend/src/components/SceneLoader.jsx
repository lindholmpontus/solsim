// SceneLoader.jsx
import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Planet } from './Planet';

export default function SceneLoader() {
    const [planets, setPlanets] = useState([]);
    console.log('rendering SceneLoader')
    useEffect(() => {
        console.debug('SceneLoader mounted — starting fetch to /api/simulation/state/withEphemeris');
        let mounted = true;

        async function load() {
            try {
                const url = '/api/simulation/state/withEphemeris?dt=86400&steps=365';
                console.debug('Fetching URL:', url);

                const res = await fetch(url, { method: 'GET' });
                console.debug('Fetch completed. status=', res.status, res.statusText);

                if (!res.ok) {
                    const text = await res.text();
                    console.error('Server returned non-OK response:', res.status, text);
                    return;
                }

                const data = await res.json();
                console.debug('Parsed JSON. type=', Array.isArray(data) ? 'array' : typeof data);

                if (!mounted) {
                    console.warn('Component unmounted before data processed');
                    return;
                }

                if (!Array.isArray(data)) {
                    console.warn('Expected array but got:', data);
                } else {
                    console.log('planets count', data.length);
                    data.forEach((p, idx) => {
                        console.log(`#${idx}`, p.name, 'points=', p.pathPoints?.length,
                            'sample0=', p.pathPoints?.[0],
                            'sample1=', p.pathPoints?.[1]);
                    });
                }

                setPlanets(data || []);
            } catch (err) {
                console.error('Fetch failed with exception:', err);
            }
        }

        load();

        return () => { mounted = false; };
    }, []);


    return (
        <Canvas camera={{ position: [0, 0, 10], far: 1e8 }}>
            <ambientLight intensity={0.6} />
            <pointLight position={[0, 0, 0]} intensity={2} />
            <OrbitControls />
            {planets.map((p) => (
                <Planet
                    key={p.name}
                    planet={p}
                    orbitFrom="points"
                    showOrbit={true}
                />
            ))}
        </Canvas>
    );
}
