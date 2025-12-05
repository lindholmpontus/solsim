package com.solsim.backend;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/simulation")
public class SimulationController {

    private final PhysicsService physicsService;

    public SimulationController(PhysicsService physicsService) {
        this.physicsService = physicsService;
    }

    @GetMapping("/state")
    public List<Planet> getState() {
        return physicsService.getPlanets();
    }

    @PostMapping("/reset")
    public void reset() {
        physicsService.reset();
    }

    // Ny endpoint: /api/simulation/state/withEphemeris?dt=86400&steps=365
    @GetMapping("/state/withEphemeris")
    public List<Map<String, Object>> getStateWithEphemeris(
            @RequestParam(required = false, defaultValue = "86400") double dt,
            @RequestParam(required = false, defaultValue = "365") int steps) {

        List<Planet> base = physicsService.getPlanets();
        Map<Integer, List<Planet.PositionPoint>> allPaths = physicsService.simulateAllEphemerides(dt, steps);

        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = 0; i < base.size(); i++) {
            Planet p = base.get(i);
            Map<String, Object> m = new HashMap<>();
            m.put("name", p.getName());
            m.put("mass", p.getMass());
            m.put("radius", p.getRadius());
            m.put("color", p.getColor());
            m.put("position", p.getPosition());
            m.put("velocity", p.getVelocity());
            m.put("pathPoints", allPaths.get(i)); // lista med PositionPoint
            out.add(m);
        }
        return out;
    }
}
