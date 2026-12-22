#!/usr/bin/env python3
"""
QHUB H200 Energy Orchestrator
Syntropy-driven, closed-loop power management for NVIDIA H200 GPUs
integrated with solar + fusion + AWG power/water organism.
"""

from __future__ import annotations

import logging
import time
import math
from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple
from enum import Enum
import threading

try:
    import pynvml
    NVML_AVAILABLE = True
except ImportError:
    NVML_AVAILABLE = False
    pynvml = None  # type: ignore

# ---------------------------------------------------------------------------
# Configuration & Domain Model
# ---------------------------------------------------------------------------

class PowerProfile(Enum):
    MAX_PERFORMANCE = "max_perf"
    BALANCED = "balanced"
    MAX_Q = "max_q"          # Efficiency-first (NVIDIA-style)
    SYNTROPY = "syntropy"    # Dynamic QHUB mode

@dataclass
class PowerBudget:
    """Available continuous power from the QHUB organism (W)."""
    solar_kw: float = 0.0
    fusion_kw: float = 5.6          # Typical 8x H200 baseload equivalent
    reserve_fraction: float = 0.10  # Keep headroom
    water_loop_ok: bool = True
    ambient_temp_c: float = 25.0

    @property
    def total_available_w(self) -> float:
        raw = (self.solar_kw + self.fusion_kw) * 1000.0
        return raw * (1.0 - self.reserve_fraction)

@dataclass
class SyntropyState:
    """Live syntropy metrics for one GPU or the cluster."""
    useful_flops_per_watt: float = 0.0
    waste_fraction: float = 1.0
    thermal_margin: float = 1.0
    budget_alignment: float = 0.0
    score: float = 0.0  # [0, 1] higher = more ordered / efficient

@dataclass
class GPUState:
    index: int
    name: str
    power_draw_w: float
    power_limit_w: float
    utilization_pct: float
    temperature_c: float
    memory_used_gb: float
    memory_total_gb: float
    clocks_mhz: Tuple[float, float] = (0.0, 0.0)  # sm, mem

# ---------------------------------------------------------------------------
# NVML Abstraction (with simulation fallback)
# ---------------------------------------------------------------------------

class H200Controller:
    """Thread-safe wrapper around NVML for H200 power and telemetry."""

    def __init__(self, simulate: bool = False):
        self.simulate = simulate or not NVML_AVAILABLE
        self.handles: List[object] = []
        self.device_count = 0
        self._lock = threading.Lock()
        self.logger = logging.getLogger("H200Controller")

        if not self.simulate:
            try:
                pynvml.nvmlInit()
                self.device_count = pynvml.nvmlDeviceGetCount()
                self.handles = [pynvml.nvmlDeviceGetHandleByIndex(i) for i in range(self.device_count)]
                self.logger.info(f"NVML initialized – {self.device_count} GPU(s) detected")
            except Exception as e:
                self.logger.error(f"NVML init failed: {e} – falling back to simulation")
                self.simulate = True

        if self.simulate:
            self.device_count = 8  # Typical HGX H200
            self._sim_limits = [450.0] * self.device_count
            self.logger.info("Running in simulation mode (8x virtual H200)")

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.shutdown()

    def shutdown(self):
        if not self.simulate and NVML_AVAILABLE:
            try:
                pynvml.nvmlShutdown()
            except Exception:
                pass

    def get_state(self, index: int) -> GPUState:
        with self._lock:
            if self.simulate:
                return self._simulate_state(index)
            return self._real_state(index)

    def set_power_limit(self, index: int, watts: float) -> bool:
        """Safely set power management limit (clamped to hardware constraints)."""
        with self._lock:
            if self.simulate:
                self._sim_limits[index] = watts
                self.logger.debug(f"[SIM] GPU {index} power limit → {watts:.1f} W")
                return True

            try:
                handle = self.handles[index]
                min_mw, max_mw = pynvml.nvmlDeviceGetPowerManagementLimitConstraints(handle)
                target_mw = int(max(min_mw, min(max_mw, watts * 1000)))
                pynvml.nvmlDeviceSetPowerManagementLimit(handle, target_mw)
                self.logger.info(f"GPU {index} power limit set to {target_mw/1000:.1f} W")
                return True
            except Exception as e:
                self.logger.error(f"Failed to set power limit on GPU {index}: {e}")
                return False

    def _real_state(self, index: int) -> GPUState:
        handle = self.handles[index]
        name = pynvml.nvmlDeviceGetName(handle)
        if isinstance(name, bytes):  # older pynvml returns bytes, newer returns str
            name = name.decode()
        power_draw = pynvml.nvmlDeviceGetPowerUsage(handle) / 1000.0
        power_limit = pynvml.nvmlDeviceGetPowerManagementLimit(handle) / 1000.0
        util = pynvml.nvmlDeviceGetUtilizationRates(handle)
        temp = pynvml.nvmlDeviceGetTemperature(handle, pynvml.NVML_TEMPERATURE_GPU)
        mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
        return GPUState(
            index=index,
            name=name,
            power_draw_w=power_draw,
            power_limit_w=power_limit,
            utilization_pct=util.gpu,
            temperature_c=float(temp),
            memory_used_gb=mem.used / 1e9,
            memory_total_gb=mem.total / 1e9,
        )

    def _simulate_state(self, index: int) -> GPUState:
        # Realistic H200-like synthetic load that responds to power limit
        base_util = 40 + (index * 5) % 50
        power_limit = self._sim_limits[index]
        power_draw = power_limit * (0.3 + 0.6 * base_util / 100.0)
        return GPUState(
            index=index,
            name=f"NVIDIA H200 (sim-{index})",
            power_draw_w=power_draw,
            power_limit_w=power_limit,
            utilization_pct=base_util,
            temperature_c=45.0 + base_util * 0.3,
            memory_used_gb=80.0,
            memory_total_gb=141.0,
        )

# ---------------------------------------------------------------------------
# Syntropy Engine
# ---------------------------------------------------------------------------

class SyntropyEngine:
    """
    Computes and maximizes syntropy:
    S = (useful_output / energy) * (1 - waste) * thermal_margin * budget_alignment
    Higher S = more ordered, lower-entropy operation.
    """

    def __init__(self, target_efficiency: float = 0.85):
        self.target_efficiency = target_efficiency
        self.logger = logging.getLogger("SyntropyEngine")

    def compute(self, gpu: GPUState, budget_fraction: float) -> SyntropyState:
        # Useful work proxy: utilization weighted by power (higher util at lower power is better)
        useful = (gpu.utilization_pct / 100.0) * max(gpu.power_draw_w, 1.0)
        energy = max(gpu.power_draw_w, 1.0)
        efficiency = useful / energy

        # Waste: idle power or power far above needed
        waste = max(0.0, 1.0 - (gpu.utilization_pct / 100.0))
        if gpu.power_draw_w < gpu.power_limit_w * 0.4 and gpu.utilization_pct < 20:
            waste += 0.2

        # Thermal margin (H200 prefers < 80 °C for longevity)
        thermal = max(0.0, min(1.0, (85.0 - gpu.temperature_c) / 40.0))

        # Budget alignment
        alignment = max(0.0, 1.0 - abs(budget_fraction - 0.9))  # prefer ~90 % of budget

        score = (
            min(1.0, efficiency / 1.2) *
            (1.0 - min(1.0, waste)) *
            thermal *
            alignment
        )

        return SyntropyState(
            useful_flops_per_watt=efficiency,
            waste_fraction=waste,
            thermal_margin=thermal,
            budget_alignment=alignment,
            score=score,
        )

    def recommend_profile(self, state: SyntropyState, available_w: float, demand_high: bool) -> PowerProfile:
        if not demand_high or available_w < 3000:
            return PowerProfile.MAX_Q
        if state.score > 0.75:
            return PowerProfile.SYNTROPY
        return PowerProfile.BALANCED

# ---------------------------------------------------------------------------
# Convergence Controller
# ---------------------------------------------------------------------------

class ConvergenceController:
    """
    Closed-loop adaptive controller.
    Drives cluster power draw toward available budget while maximizing syntropy.
    Uses proportional + integral action with constraint projection and damping.
    """

    def __init__(self, kp: float = 0.4, ki: float = 0.05, max_step_w: float = 50.0):
        self.kp = kp
        self.ki = ki
        self.max_step_w = max_step_w
        self.integral = 0.0
        self.last_error = 0.0
        self.logger = logging.getLogger("ConvergenceController")

    def compute_target_limits(
        self,
        gpus: List[GPUState],
        budget: PowerBudget,
        syntropy_scores: List[float],
    ) -> List[float]:
        total_draw = sum(g.power_draw_w for g in gpus)
        available = budget.total_available_w
        error = available - total_draw

        # Integral with anti-windup
        self.integral = max(-2000, min(2000, self.integral + error * 0.1))
        control = self.kp * error + self.ki * self.integral

        # Distribute control signal weighted by inverse syntropy (help weaker GPUs less aggressively)
        n = len(gpus)
        weights = [1.0 / max(0.1, s) for s in syntropy_scores]
        wsum = sum(weights)
        deltas = [(control / n) * (w / (wsum / n)) for w in weights]

        targets = []
        for i, gpu in enumerate(gpus):
            delta = max(-self.max_step_w, min(self.max_step_w, deltas[i]))
            new_limit = gpu.power_limit_w + delta
            # Soft preference for 400–550 W efficiency sweet spot on H200
            new_limit = max(250.0, min(700.0, new_limit))
            targets.append(new_limit)

        self.logger.debug(
            f"Convergence: draw={total_draw:.0f}W avail={available:.0f}W "
            f"error={error:.0f} integral={self.integral:.0f}"
        )
        return targets

# ---------------------------------------------------------------------------
# Main Orchestrator
# ---------------------------------------------------------------------------

class QHUBH200Orchestrator:
    """
    Top-level closed-loop orchestrator.
    Run continuously; it will converge the H200 cluster to the highest
    syntropy point allowed by the current solar + fusion budget.
    """

    def __init__(
        self,
        simulate: bool = False,
        loop_interval_s: float = 5.0,
        log_level: int = logging.INFO,
    ):
        logging.basicConfig(
            level=log_level,
            format="%(asctime)s | %(name)-18s | %(levelname)-8s | %(message)s",
        )
        self.logger = logging.getLogger("QHUBOrchestrator")
        self.interval = loop_interval_s
        self.running = False

        self.gpu_ctrl = H200Controller(simulate=simulate)
        self.syntropy = SyntropyEngine()
        self.controller = ConvergenceController()

        self.budget = PowerBudget()
        self._thread: Optional[threading.Thread] = None

    def update_budget(self, solar_kw: float, fusion_kw: float, water_ok: bool = True):
        self.budget.solar_kw = solar_kw
        self.budget.fusion_kw = fusion_kw
        self.budget.water_loop_ok = water_ok
        self.logger.info(
            f"Budget updated: solar={solar_kw:.2f} kW fusion={fusion_kw:.2f} kW "
            f"available={self.budget.total_available_w:.0f} W"
        )

    def _control_cycle(self):
        gpus = [self.gpu_ctrl.get_state(i) for i in range(self.gpu_ctrl.device_count)]
        if not gpus:
            return

        total_draw = sum(g.power_draw_w for g in gpus)
        budget_frac = total_draw / max(1.0, self.budget.total_available_w)

        states = [self.syntropy.compute(g, budget_frac) for g in gpus]
        scores = [s.score for s in states]
        avg_score = sum(scores) / len(scores)

        targets = self.controller.compute_target_limits(gpus, self.budget, scores)

        for i, target in enumerate(targets):
            self.gpu_ctrl.set_power_limit(i, target)

        self.logger.info(
            f"Cycle complete | GPUs={len(gpus)} draw={total_draw:.0f}W "
            f"avail={self.budget.total_available_w:.0f}W "
            f"syntropy={avg_score:.3f} water_ok={self.budget.water_loop_ok}"
        )

    def start(self):
        if self.running:
            return
        self.running = True
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
        self.logger.info("QHUB H200 Orchestrator started")

    def stop(self):
        self.running = False
        if self._thread:
            self._thread.join(timeout=10)
        self.gpu_ctrl.shutdown()
        self.logger.info("Orchestrator stopped")

    def _run_loop(self):
        while self.running:
            try:
                self._control_cycle()
            except Exception as e:
                self.logger.exception(f"Control cycle error: {e}")
            time.sleep(self.interval)

# ---------------------------------------------------------------------------
# Example Usage
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    # Production: simulate=False when real H200s are present
    orch = QHUBH200Orchestrator(simulate=True, loop_interval_s=3.0)

    # Inject live power from QHUB sensors
    orch.update_budget(solar_kw=2.4, fusion_kw=4.8, water_ok=True)

    orch.start()

    try:
        # Run for demonstration
        time.sleep(30)
    finally:
        orch.stop()