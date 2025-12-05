package com.solsim.backend;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;

@Service
public class PhysicsService {

    private List<Planet> planets = new ArrayList<>();
    private static final double G = 6.67430e-11; 


    @PostConstruct
    public void init() {
        reset();
    }

    public void reset() {
        planets.clear();

        planets.add(new Planet("Sun", 1.989e30, 696340000, "#FDB813",
                new Planet.Vector3D(0, 0, 0),
                new Planet.Vector3D(0, 0, 0)));


        planets.add(new Planet("Mercury", 3.3011e23, 2439700, "#A5A5A5",
                new Planet.Vector3D(57.9e9, 0, 0),
                new Planet.Vector3D(0, 47400, 0)));


        planets.add(new Planet("Venus", 4.8675e24, 6051800, "#E3BB76",
                new Planet.Vector3D(108.2e9, 0, 0),
                new Planet.Vector3D(0, 35020, 0)));


        planets.add(new Planet("Earth", 5.972e24, 6371000, "#0077BE",
                new Planet.Vector3D(149.6e9, 0, 0),
                new Planet.Vector3D(0, 29780, 0)));

        planets.add(new Planet("Mars", 6.39e23, 3389500, "#C1440E",
                new Planet.Vector3D(227.9e9, 0, 0),
                new Planet.Vector3D(0, 24077, 0)));


        planets.add(new Planet("Jupiter", 1.898e27, 69911000, "#C88B3A",
                new Planet.Vector3D(778.5e9, 0, 0),
                new Planet.Vector3D(0, 13070, 0)));


        planets.add(new Planet("Saturn", 5.6834e26, 58232000, "#D4C283",
                new Planet.Vector3D(1427.0e9, 0, 0),
                new Planet.Vector3D(0, 9680, 0)));


        planets.add(new Planet("Uranus", 8.6810e25, 25362000, "#BBE1E4",
                new Planet.Vector3D(2871.0e9, 0, 0),
                new Planet.Vector3D(0, 6800, 0)));


        planets.add(new Planet("Neptune", 1.0241e26, 24622000, "#6081FF",
                new Planet.Vector3D(4495.0e9, 0, 0),
                new Planet.Vector3D(0, 5430, 0)));
    }

    public List<Planet> getPlanets() {
        return planets;
    }

    public void update(double dt) {
        stepPhysics(planets, dt);
    }

    private void stepPhysics(List<Planet> targets, double dt) {

        List<Planet.Vector3D> forces = new ArrayList<>();
        for (int i = 0; i < targets.size(); i++) {
            forces.add(new Planet.Vector3D(0, 0, 0));
        }

        for (int i = 0; i < targets.size(); i++) {
            for (int j = i + 1; j < targets.size(); j++) {
                Planet p1 = targets.get(i);
                Planet p2 = targets.get(j);

                Planet.Vector3D r = p2.getPosition().subtract(p1.getPosition());
                double dist = Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z);

                if (dist == 0) {
                    continue;
                }

                double f = (G * p1.getMass() * p2.getMass()) / (dist * dist);

                Planet.Vector3D forceDir = r.multiply(1.0 / dist);
                Planet.Vector3D force = forceDir.multiply(f);

                forces.set(i, forces.get(i).add(force));
                forces.set(j, forces.get(j).subtract(force));
            }
        }


        for (int i = 0; i < targets.size(); i++) {
            Planet p = targets.get(i);
            Planet.Vector3D f = forces.get(i);
            Planet.Vector3D a = f.multiply(1.0 / p.getMass());

            p.setVelocity(p.getVelocity().add(a.multiply(dt)));
            p.setPosition(p.getPosition().add(p.getVelocity().multiply(dt)));
        }
    }

    @org.springframework.scheduling.annotation.Scheduled(fixedRate = 16)
    public void tick() {

        update(3600);
    }

    public Map<Integer, List<Planet.PositionPoint>> simulateAllEphemerides(double dtSeconds, int steps) {

        List<Planet> snapshot = new ArrayList<>();
        for (Planet p : planets) {
            Planet.Vector3D pos = new Planet.Vector3D(p.getPosition().x, p.getPosition().y, p.getPosition().z);
            Planet.Vector3D vel = new Planet.Vector3D(p.getVelocity().x, p.getVelocity().y, p.getVelocity().z);
            snapshot.add(new Planet(p.getName(), p.getMass(), p.getRadius(), p.getColor(), pos, vel));
        }

        Map<Integer, List<Planet.PositionPoint>> allPaths = new HashMap<>();
        for (int i = 0; i < snapshot.size(); i++) {
            allPaths.put(i, new ArrayList<>());
        }

        long t = Instant.now().getEpochSecond();


        double internalDt = 3600; 

        for (int step = 0; step < steps; step++) {

            for (int i = 0; i < snapshot.size(); i++) {
                Planet sp = snapshot.get(i);
                allPaths.get(i)
                        .add(new Planet.PositionPoint(sp.getPosition().x, sp.getPosition().y, sp.getPosition().z, t));
            }

            double timeAdvanced = 0;
            while (timeAdvanced < dtSeconds) {
                double stepSize = Math.min(internalDt, dtSeconds - timeAdvanced);
                stepPhysics(snapshot, stepSize);
                timeAdvanced += stepSize;
            }

            t += (long) dtSeconds;
        }

        return allPaths;
    }
}
