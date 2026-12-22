#!/usr/bin/env python3
# qhub_geometric_engine.py
# QHUB Research – Structure-preserving geometric integration engine
# Apache-2.0 | Linux / H200 ready

import math
import torch
from dataclasses import dataclass, field
from typing import Callable, List, Dict, Any, Optional, Tuple

# ====================== Diagnostics ======================
@dataclass
class ConservedQuantities:
    energy: float
    momentum_residual: float
    angular_residual: float
    noether_residual: float
    phase_volume_proxy: float
    syntropy_score: float
    time_avg_syntropy: float
    step_rejected: bool = False

@dataclass
class ConservationReport:
    max_energy_drift: float
    mean_syntropy: float
    rejected_steps: int
    final_order_estimate: float
    history: Dict = field(default_factory=dict)

def noether_residual(q: torch.Tensor, p: torch.Tensor, symmetry: str = "translation") -> float:
    if symmetry == "translation":
        eps = 1e-5
        qs = q.clone()
        qs[..., 0] += eps
        return torch.norm(q - qs).item() / eps
    if symmetry == "rotation" and q.shape[-1] >= 2:
        theta = 1e-4
        c, s = math.cos(theta), math.sin(theta)
        qs = q.clone()
        q0, q1 = qs[..., 0].clone(), qs[..., 1].clone()
        qs[..., 0] = c * q0 - s * q1
        qs[..., 1] = s * q0 + c * q1
        return torch.norm(q - qs).item() / theta
    return 0.0

def multi_residuals(q, p, energy_fn, e0):
    e = energy_fn(q, p)
    mom = torch.norm(p.sum(dim=-1) if p.ndim > 1 else p).item()
    if q.shape[-1] >= 2:
        L = q[..., 0] * p[..., 1] - q[..., 1] * p[..., 0]
        ang = torch.abs(L).mean().item() if L.ndim > 0 else abs(L.item())
    else:
        ang = 0.0
    noeth = noether_residual(q, p)
    vol = (torch.norm(q) * torch.norm(p)).item()
    return e, mom, ang, noeth, vol

def syntropy_from_residuals(de, mom, ang, noeth, dvol, e_scale=1.0):
    raw = abs(de) / max(abs(e_scale), 1e-8) + abs(mom) + abs(ang) + noeth * 1e-2 + abs(dvol)
    return float(torch.exp(torch.tensor(-2.0 * raw)).clamp(0.0, 1.0).item())

# ====================== Integrators ======================
def velocity_verlet_embedded(q, p, force_fn: Callable, dt: float):
    f = force_fn(q)
    p_half = p + 0.5 * dt * f
    q_full = q + dt * p_half
    f_full = force_fn(q_full)
    p_full = p_half + 0.5 * dt * f_full

    # embedded error via two half-steps
    dt2 = 0.5 * dt
    p_h = p + 0.5 * dt2 * f
    q_h = q + dt2 * p_h
    f_h = force_fn(q_h)
    p_h2 = p_h + dt2 * f_h  # full kick between the two half-steps
    q_h2 = q_h + dt2 * p_h2
    f_h2 = force_fn(q_h2)
    p_final_half = p_h2 + 0.5 * dt2 * f_h2

    err = (torch.norm(q_full - q_h2) + torch.norm(p_full - p_final_half)).item()
    return q_full, p_full, err

def rk4(q, p, force_fn: Callable, dt: float):
    def a(qq): return force_fn(qq)
    k1q, k1p = p, a(q)
    k2q, k2p = p + 0.5 * dt * k1p, a(q + 0.5 * dt * k1q)
    k3q, k3p = p + 0.5 * dt * k2p, a(q + 0.5 * dt * k2q)
    k4q, k4p = p + dt * k3p, a(q + dt * k3q)
    qn = q + (dt / 6) * (k1q + 2 * k2q + 2 * k3q + k4q)
    pn = p + (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p)
    return qn, pn, 0.0

def forest_ruth(q, p, force_fn: Callable, dt: float):
    theta = 1.0 / (2.0 - 2.0 ** (1.0 / 3.0))
    def half_step(qq, pp, h):
        pp = pp + 0.5 * h * force_fn(qq)
        qq = qq + h * pp
        pp = pp + 0.5 * h * force_fn(qq)
        return qq, pp
    q, p = half_step(q, p, theta * dt)
    q, p = half_step(q, p, (1 - 2 * theta) * dt)
    q, p = half_step(q, p, theta * dt)
    return q, p, 0.0

# ====================== Systems ======================
def harmonic_force(q: torch.Tensor, omega: float = 1.0) -> torch.Tensor:
    return -omega ** 2 * q

def energy_harmonic(q: torch.Tensor, p: torch.Tensor, omega: float = 1.0) -> float:
    return (0.5 * torch.sum(p ** 2) + 0.5 * omega ** 2 * torch.sum(q ** 2)).item()

def kepler_force(q: torch.Tensor, mu: float = 1.0) -> torch.Tensor:
    r = torch.norm(q, dim=-1, keepdim=True).clamp(min=1e-8)
    return -mu * q / (r ** 3)

def energy_kepler(q: torch.Tensor, p: torch.Tensor, mu: float = 1.0) -> float:
    r = torch.norm(q).clamp(min=1e-8).item()
    return (0.5 * torch.sum(p ** 2) - mu / r).item()

# ====================== Engine ======================
class GeometricEngine:
    def __init__(self, dtype=torch.float64, deterministic: bool = False):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.dtype = dtype
        if deterministic:
            torch.use_deterministic_algorithms(True)
        self.trajectory: List = []
        self.callbacks: List[Callable] = []
        self.syntropy_history: List[float] = []
        print(f"QHUB engine on {self.device}"
              f" ({torch.cuda.get_device_name(0) if self.device.type == 'cuda' else 'CPU'})")

    def add_callback(self, fn: Callable):
        self.callbacks.append(fn)

    def _to(self, t: torch.Tensor) -> torch.Tensor:
        return t.to(device=self.device, dtype=self.dtype)

    def step(self, q, p, force_fn, dt=0.01, tol=1e-6,
             integrator="verlet", energy_fn=None, e0=None,
             record=False, step_idx=0):
        q = self._to(q)
        p = self._to(p)

        if integrator == "verlet":
            qn, pn, err = velocity_verlet_embedded(q, p, force_fn, dt)
        elif integrator == "rk4":
            qn, pn, err = rk4(q, p, force_fn, dt)
        elif integrator == "forest_ruth":
            qn, pn, err = forest_ruth(q, p, force_fn, dt)
        else:
            raise ValueError(f"Unknown integrator: {integrator}")

        rejected = err > tol
        if rejected:
            qn, pn = q, p
            dt_new = max(1e-7, 0.75 * dt * (tol / (err + 1e-12)) ** 0.5)
        else:
            dt_new = min(0.1, dt * 1.15) if err < tol * 0.05 else dt

        e_fn = energy_fn or (lambda a, b: 0.0)
        e, mom, ang, noeth, vol = multi_residuals(qn, pn, e_fn, e0 or 0.0)
        de = e - (e0 if e0 is not None else e)
        score = syntropy_from_residuals(de, mom, ang, noeth, 0.0, e_scale=e0 or 1.0)

        self.syntropy_history.append(score)
        window = self.syntropy_history[-100:]
        avg_score = sum(window) / len(window)

        cons = ConservedQuantities(
            energy=e, momentum_residual=mom, angular_residual=ang,
            noether_residual=noeth, phase_volume_proxy=vol,
            syntropy_score=score, time_avg_syntropy=avg_score,
            step_rejected=rejected
        )

        if record:
            self.trajectory.append((qn.detach().cpu(), pn.detach().cpu(), cons))

        for cb in self.callbacks:
            cb(step_idx, qn, pn, cons)

        return qn, pn, cons, dt_new

    def run(self, q, p, force_fn, steps=5000, dt=0.01,
            energy_fn=None, integrator="verlet",
            record_every=500, adaptive=True):
        e0 = energy_fn(q, p) if energy_fn else 0.0
        rejected = 0
        current_dt = dt
        energies = []

        for i in range(steps):
            q, p, cons, new_dt = self.step(
                q, p, force_fn, current_dt,
                energy_fn=energy_fn, e0=e0,
                integrator=integrator,
                record=(i % record_every == 0),
                step_idx=i
            )
            energies.append(cons.energy)
            if cons.step_rejected:
                rejected += 1
            if adaptive:
                current_dt = new_dt

        mean_syn = sum(self.syntropy_history) / max(1, len(self.syntropy_history))
        report = ConservationReport(
            max_energy_drift=abs(energies[-1] - e0),
            mean_syntropy=mean_syn,
            rejected_steps=rejected,
            final_order_estimate=2.0 if integrator == "verlet" else 4.0,
            history={
                "final_energy": energies[-1],
                "syntropy_tail": self.syntropy_history[-20:],
                "energies_sample": energies[::max(1, steps // 10)]
            }
        )
        return q, p, report, energies

    def export_trajectory(self):
        if not self.trajectory:
            return None
        return {
            "q": torch.stack([t[0] for t in self.trajectory]),
            "p": torch.stack([t[1] for t in self.trajectory])
        }

# ====================== Demo / Test ======================
def demo():
    engine = GeometricEngine()
    engine.add_callback(
        lambda i, q, p, c: print(f"step {i:5d} | E={c.energy:.8f} | syntropy={c.syntropy_score:.4f}")
        if i % 1000 == 0 else None
    )

    q = torch.tensor([1.0, 0.5], dtype=torch.float64)
    p = torch.tensor([0.0, 0.3], dtype=torch.float64)

    print(f"\nInitial energy: {energy_harmonic(q, p):.8f}")
    qf, pf, report, energies = engine.run(
        q, p, harmonic_force,
        steps=5000, dt=0.01,
        energy_fn=energy_harmonic,
        integrator="verlet"
    )

    print(f"\nFinal energy: {energies[-1]:.8f}")
    print(f"Energy drift: {abs(energies[-1] - energies[0]):.2e}")
    print(f"Mean syntropy: {report.mean_syntropy:.4f}")
    print(f"Rejected steps: {report.rejected_steps}")
    print(f"Trajectory length: {len(engine.trajectory)}")
    print("Done.")

if __name__ == "__main__":
    demo()