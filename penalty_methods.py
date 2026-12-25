# -*- coding: utf-8 -*-
"""Penalty methods in nonlinear optimization: minimize x**2 subject to x >= 1.

Authors: Sobhan Ebrahimi, Sobhan Eskandari and Ryan Sanei

Run the numerical demonstration with Python 3.8+ (standard library only):
    python penalty_methods.py
    python penalty_methods.py --tol 0.02
Optional figure (needs matplotlib: python -m pip install matplotlib):
    python penalty_methods.py --plot      -> penalty_curves.png and penalty_curves.svg

Conventions (identical in the slides and the report):
    violation   v(x)    = max(0, 1 - x)
    quadratic   Q_r(x)  = x^2 + r * v(x)^2          (no factor 1/2)
    linear      E_r(x)  = x^2 + r * v(x)
    barrier     B_mu(x) = x^2 - mu * ln(x - 1),  x > 1

The solver sees only function values. Closed forms are used only to check
the numerical answers. The finite brackets below are specific to this
one-dimensional example and contain the unique minimizer for every
parameter value used here.
"""

import argparse
from math import inf, isfinite, log, sqrt

R_VALUES = (1, 9, 99, 999, 9999, 99999, 999999)   # quadratic penalty schedule
L1_VALUES = (1, 2, 3)                              # linear (exact) penalty
MU_VALUES = (1.5, 0.22, 0.0202)                    # log barrier
PENALTY_BRACKET = (-1.0, 2.0)
BARRIER_BRACKET = (1.0 + 1e-12, 3.0)
INNER_WIDTH = 1e-10
MAX_ITER = 150
CHECK_TOL = 2e-7


def violation(x):
    """Violation of x >= 1. It is zero when x is at least one."""
    return max(0.0, 1.0 - x)


def quadratic(x, r):
    """Exterior quadratic penalty: objective plus r times the squared violation."""
    return x**2 + r * violation(x)**2


def exact(x, r):
    """Linear (L1) penalty: objective plus r times the violation itself."""
    return x**2 + r * violation(x)


def barrier(x, mu):
    """Log barrier: finite only for x > 1, so check the domain before the logarithm."""
    if x <= 1.0:
        return inf
    return x**2 - mu * log(x - 1.0)


def golden_minimize(fun, left, right, width=INNER_WIDTH, max_iter=MAX_ITER):
    """Golden-section search for a function with one minimum on [left, right]."""
    if not (left < right and width > 0):
        raise ValueError("Check the search interval and inner tolerance.")
    ratio = (sqrt(5.0) - 1.0) / 2.0
    a = right - ratio * (right - left)
    b = left + ratio * (right - left)
    fa, fb = fun(a), fun(b)
    for _ in range(max_iter):
        if right - left <= width:
            return (left + right) / 2.0
        # Discard the part of the interval that cannot contain the minimum.
        if fa <= fb:
            right, b, fb = b, a, fa
            a = right - ratio * (right - left)
            fa = fun(a)
        else:
            left, a, fa = a, b, fb
            b = left + ratio * (right - left)
            fb = fun(b)
    if right - left <= width:
        return (left + right) / 2.0
    raise RuntimeError("The inner search has not reached its tolerance.")


def solve(fun, parameter):
    """Solve one unconstrained subproblem with a fixed parameter (inner loop)."""
    if not isfinite(parameter) or parameter <= 0:
        raise ValueError("Use a finite positive coefficient.")
    left, right = BARRIER_BRACKET if fun is barrier else PENALTY_BRACKET
    return golden_minimize(lambda x: fun(x, parameter), left, right)


def check(x, reference):
    """Compare a numerical answer with the exact formula. The formula is only a check."""
    if not isfinite(x) or abs(x - reference) > CHECK_TOL:
        raise ArithmeticError(f"Numerical result {x} disagrees with {reference}.")


def quadratic_path(tol):
    """Outer loop: raise r until the unrounded violation is at most tol."""
    for r in R_VALUES:
        x = solve(quadratic, r)
        check(x, r / (1 + r))
        yield r, x, violation(x)
        if violation(x) <= tol:
            break


def demonstrate(tol=0.002):
    """Run all three methods and print aligned tables."""
    print("min x^2  subject to  x >= 1.    Constrained optimum: x* = 1, f(x*) = 1")

    print("\n1. Quadratic penalty    Q_r(x) = x^2 + r * max(0, 1-x)^2")
    print(f"{'r':>8} {'x numeric':>13} {'x formula':>13} {'v(x)':>13}"
          f" {'f(x)=x^2':>13} {'Q_r(x)':>13}")
    for r, x, v in quadratic_path(tol):
        print(f"{r:8d} {x:13.7f} {r / (1 + r):13.7f} {v:13.7f}"
              f" {x * x:13.7f} {quadratic(x, r):13.7f}")
    if v <= tol:
        print(f"Stop: v(x) <= {tol:g} first holds at r = {r} in this schedule.")
        if tol < 1:
            print(f"Theory for this example: r >= 1/tol - 1 = {1 / tol - 1:g} would suffice.")
    else:
        print(f"Schedule exhausted at r = {r}: v(x) = {v:.3g} > {tol:g}. "
              "Requested tolerance not reached; extend R_VALUES.")

    print("\n2. Linear (L1) penalty    E_r(x) = x^2 + r * max(0, 1-x)")
    print(f"{'r':>8} {'x numeric':>13} {'x formula':>13} {'v(x)':>13}")
    for r in L1_VALUES:
        x = solve(exact, r)
        reference = min(r / 2, 1.0)
        check(x, reference)
        print(f"{r:8d} {x:13.7f} {reference:13.7f} {violation(x):13.7f}")

    print("\n3. Log barrier    B_mu(x) = x^2 - mu * ln(x-1),  x > 1")
    print(f"{'mu':>8} {'x numeric':>13} {'x formula':>13} {'v(x)':>13} {'gap x-1':>13}")
    for mu in MU_VALUES:
        x = solve(barrier, mu)
        reference = (1 + sqrt(1 + 2 * mu)) / 2
        check(x, reference)
        print(f"{mu:8g} {x:13.7f} {reference:13.7f} {violation(x):13.7f} {x - 1:13.7f}")

    print(f"\nAll displayed minimizers match the analytic solutions within 2e-7.")


def plot(filename="penalty_curves"):
    """Optional figure: the three auxiliary functions, the boundary and the numerical minima."""
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        raise SystemExit("For --plot only: python -m pip install matplotlib") from None

    ink, muted, rule = "#10243E", "#435773", "#D9E1EA"
    colors = ("#164ADB", "#7841AB", "#AF4315")
    styles = ("-", (0, (6, 3)), (0, (1.4, 2.2)))
    markers = ("o", "s", "D")
    plt.rcParams.update({"font.size": 10, "axes.edgecolor": ink, "axes.labelcolor": ink,
                         "xtick.color": ink, "ytick.color": ink, "svg.fonttype": "none"})
    fig, axes = plt.subplots(1, 3, figsize=(13.8, 4.8), layout="constrained")
    panels = [
        (quadratic, (1, 3, 9), "Quadratic penalty  Q_r", "r", 0.15, 1.45, (0.25, 2.2),
         ((0, -18), (0, 16), (16, -22))),
        (exact, L1_VALUES, "Linear penalty  E_r", "r", 0.15, 1.45, (0.6, 2.2),
         ((0, -18), (-34, 10), (-34, 10))),
        (barrier, MU_VALUES, "Log barrier  B_mu  (x > 1 only)", "mu", 0.9, 1.9, (0.6, 4.5),
         ((0, -18), (0, 16), (30, -8))),
    ]
    for ax, (fun, params, title, symbol, lo, hi, ylim, offsets) in zip(axes, panels):
        n = 2000
        start = 1.0005 if fun is barrier else lo   # the barrier is drawn only for x > 1
        xs = [start + (hi - start) * i / n for i in range(n + 1)]
        ax.axvspan(1, hi, color="#DEF2EB", zorder=0)
        ax.axvline(1, linestyle=(0, (4, 3)), linewidth=1.3, color=ink, zorder=1)
        ax.text(1.0, ylim[1], "  x = 1", va="top", ha="left", color=ink, fontsize=9)
        ax.text(hi, ylim[0] + 0.03 * (ylim[1] - ylim[0]), "feasible x >= 1 ",
                ha="right", va="bottom", color="#006C5E", fontsize=9)
        if fun is exact:
            offsets = ((0, -18), (14, -16), None)   # r = 2 and r = 3 share the minimum x = 1
        for param, color, ls, mk, off in zip(params, colors, styles, markers, offsets):
            yy = [fun(x, param) for x in xs]
            ax.plot(xs, yy, lw=2.2, color=color, linestyle=ls, zorder=3,
                    label=f"{symbol} = {param:g}")
            x0 = solve(fun, param)
            y0 = fun(x0, param)
            ax.scatter([x0], [y0], s=58, color=color, marker=mk, edgecolor="white",
                       linewidth=1.2, zorder=5)
            if off is not None:
                text = f"x = {x0:.2f}" if fun is not exact or param == 1 else "x = 1.00 (r = 2, 3)"
                ax.annotate(text, (x0, y0), textcoords="offset points", xytext=off,
                            ha="center" if off[0] == 0 else ("right" if off[0] < 0 else "left"),
                            va="center", color=color, fontsize=9, zorder=6,
                            bbox=dict(boxstyle="square,pad=0.15", fc="#FAFBFD", ec="none", alpha=0.9))
        ax.set_title(title, color=ink, fontsize=11, loc="left")
        ax.set(xlabel="x (dimensionless)", xlim=(lo, hi), ylim=ylim)
        ax.grid(axis="y", color=rule, linewidth=0.8)
        ax.spines[["top", "right"]].set_visible(False)
        ax.legend(loc="upper center", ncol=3, fontsize=9, frameon=False,
                  handlelength=2.4, columnspacing=1.1, bbox_to_anchor=(0.5, -0.17))
    axes[0].set_ylabel("value of the auxiliary objective")
    fig.savefig(filename + ".png", dpi=220, facecolor="#FAFBFD")
    fig.savefig(filename + ".svg", facecolor="#FAFBFD")
    plt.close(fig)
    print(f"Saved {filename}.png and {filename}.svg")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Penalty methods demo: min x^2 s.t. x >= 1.")
    parser.add_argument("--plot", action="store_true",
                        help="also save penalty_curves.png/.svg (needs matplotlib)")
    parser.add_argument("--tol", type=float, default=0.002,
                        help="allowed constraint violation in the quadratic loop (default 0.002)")
    args = parser.parse_args()
    if not isfinite(args.tol) or args.tol <= 0:
        parser.error("--tol must be a finite positive number, e.g. --tol 0.002")
    demonstrate(args.tol)
    if args.plot:
        plot()
