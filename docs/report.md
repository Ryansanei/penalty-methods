# Penalty methods in nonlinear optimization

Sobhan Ebrahimi, Sobhan Eskandari and Ryan Sanei

*This is an English version of our course report. The [Persian original](persian/report-fa.pdf) is also in this repository.*

A device needs at least one unit of input to work. A program that minimizes cost suggests 0.99. That is close to 1, but it breaks the rule. This report uses one simple example to show how penalty methods turn a constrained problem into a sequence of unconstrained ones, why their answers can stay slightly outside the feasible region, and how the shape of the penalty affects accuracy.

**Contents:** [1. Problem](#1-objective-constraint-and-feasible-region) · [2. Quadratic penalty](#2-the-exterior-quadratic-penalty) · [3. Algorithm and convergence](#3-algorithm-and-why-it-converges) · [4. Ill-conditioning](#4-ill-conditioning-and-an-equality-example) · [5. Linear penalty and log barrier](#5-exact-penalty-and-log-barrier) · [6. Numerical experiment](#6-numerical-experiment) · [Sources](#sources)

## 1. Objective, constraint and feasible region

The decision variable is the quantity we choose, and the objective function gives each choice a cost. Constraints say which choices are allowed. The points that satisfy every constraint form the feasible region. The general problem is

$$\min_{x\in\mathbb{R}^n} f(x)\quad\text{subject to}\quad g_i(x)\le 0\ (i=1,\dots,m),\qquad h_j(x)=0\ (j=1,\dots,p).$$

A feasible point $x^\ast$ is a global minimizer if $f(x^\ast)\le f(x)$ for every feasible $x$. Our main example is

$$\min_x\ x^2\quad\text{subject to}\quad x\ge 1.$$

Without the constraint the minimum is at zero. With it, the feasible region is $[1,\infty)$. There the derivative $f'(x)=2x$ is positive, so the function increases and the minimum is at the left end: $x^\ast=1$ and $f(x^\ast)=1$. These two numbers are equal only because of this example.

### Measuring a violation

Write every inequality as "less than or equal to zero". Only the positive part of the left side is a violation. For an equality, a deviation in either direction matters, so we use the absolute value [2]:

$$[u]_+=\max(0,u),\qquad v_i(x)=[g_i(x)]_+,\qquad w_j(x)=|h_j(x)|.$$

In our example the constraint is $1-x\le 0$ and the violation is $v(x)=[1-x]_+$. It is 0.2 at $x=0.8$ and 0 at $x=1.2$. Both points are equally far from the boundary, but only the first is infeasible. If the rule were "exactly one", both would be off by 0.2. Squaring the raw residual $1-x$ would also charge the feasible point 1.2 a penalty of $(1-1.2)^2=0.04$. So we take the positive part first and square afterwards.

## 2. The exterior quadratic penalty

Add up the squared violations and add them to the objective with a positive weight $r$. The new function equals the objective on the feasible region and costs extra elsewhere, so each stage is an unconstrained problem [1]:

$$P_2(x)=\sum_{i=1}^m [g_i(x)]_+^2+\sum_{j=1}^p h_j(x)^2,\qquad Q_r(x)=f(x)+r\,P_2(x),\quad r>0.$$

Some sources, including [1], write the penalty as $\tfrac{\rho}{2}P_2(x)$. The two agree when $\rho=2r$.

### Solving the example

$$Q_r(x)=x^2+r\,[\max(0,1-x)]^2$$

For $x\ge 1$ the penalty is zero and $Q_r(x)=x^2\ge 1$, so the smallest value on this branch is 1, at $x=1$. For $x<1$ the function is smooth:

$$Q_r(x)=x^2+r(1-x)^2,\qquad Q_r'(x)=2x+2r(x-1)=0\ \Rightarrow\ x_r=\frac{r}{1+r}.$$

For every $r>0$ we have $x_r<1$, so the point belongs to this branch. The second derivative is $2(1+r)>0$, so the branch is strictly convex. To compare the branches:

$$Q_r(x_r)=\frac{r^2}{(1+r)^2}+\frac{r}{(1+r)^2}=\frac{r}{1+r}<1.$$

So $x_r$ is the global minimizer of $Q_r$, and it is infeasible. For $r=1$, the point 0.5 has an original cost of 0.25 and a penalty of 0.25. The total, 0.50, beats the feasible point 1. Keep $Q_r(x_r)$, the total cost, separate from $f(x_r)=x_r^2$, the original cost. That $x_r$ and $Q_r(x_r)$ are both $r/(1+r)$ is special to this example.

### How large must r be?

$$v(x_r)=1-x_r=\frac{1}{1+r}\le\varepsilon\iff r\ge\frac1\varepsilon-1,\qquad 0<\varepsilon<1.$$

A violation of at most 0.01 needs $r=99$, and 0.002 needs $r=499$. For every finite $r$ the answer still breaks the constraint. The violation goes to zero only as $r\to\infty$. This formula comes from the structure of this example and is not a general rule.

## 3. Algorithm and why it converges

The method has two loops. The inner loop minimizes the penalized function for a fixed weight. The outer loop measures the violation and raises the weight when needed.

1. Choose $r_0>0$, an inner accuracy $\delta$, an allowed violation $\varepsilon$ and a maximum number of stages $K$.
2. For $k=0,1,\dots,K$, minimize $f+r_kP$ to accuracy $\delta$. If the solver accepts a starting point, start from the previous answer.
3. If the largest violation at $x_k$ is at most $\varepsilon$, report $x_k$ with its objective value and violation, and stop.
4. Otherwise raise the weight, for example $r_{k+1}=10r_k$, and go back to step 2. If the stages run out, say clearly that the accuracy was not reached.

A small violation alone does not mean optimality: $x=2$ is feasible but costs four times the optimum. In nonconvex problems the inner solver usually finds only a local minimum, and the theorem below, which assumes global minimizers, does not apply directly.

### Convergence theorem with a lower bound

Assume that $f$ and $P$ are continuous, that $P\ge 0$ with $P(x)=0$ exactly on the feasible region, that the original problem has a feasible global optimum $x^\ast$, that $f\ge m_0$ everywhere, that $r_k>0$ and $r_k\to\infty$, and that every $x_k$ is a global minimizer of $f+r_kP$. **Then every limit point of $(x_k)$ is optimal for the original problem.** This version is adapted from theorem 16.5 in [2]. The lower bound $m_0$ is a sufficient assumption that shortens the proof.

**Proof.** Since $x^\ast$ is feasible, $P(x^\ast)=0$. Because $x_k$ is a global minimizer,

$$f(x_k)+r_kP(x_k)\le f(x^\ast)+r_kP(x^\ast)=f(x^\ast).$$

Using $f(x_k)\ge m_0$ and dividing by $r_k>0$,

$$0\le P(x_k)\le\frac{f(x^\ast)-f(x_k)}{r_k}\le\frac{f(x^\ast)-m_0}{r_k}\to 0.$$

Let $x_{k_j}\to\bar x$. By continuity $P(\bar x)=0$, so $\bar x$ is feasible. The first inequality and $P\ge 0$ give $f(x_{k_j})\le f(x^\ast)$, and by continuity $f(\bar x)\le f(x^\ast)$. Since $\bar x$ is feasible, $f(\bar x)\ge f(x^\ast)$. Hence $f(\bar x)=f(x^\ast)$ and $\bar x$ is optimal. ∎

The theorem covers existing limit points only. It does not guarantee that a limit point exists or that the whole sequence converges. A bounded sequence in a finite-dimensional space has at least one.

## 4. Ill-conditioning and an equality example

A large weight also has a computational cost [1]. Extend the example with a second variable: minimize $x^2+y^2$ subject to $x\ge 1$. For $x<1$,

$$Q_r(x,y)=x^2+y^2+r(1-x)^2,\qquad H=\mathrm{diag}(2+2r,\,2),\qquad \kappa_2(H)=\frac{2+2r}{2}=1+r.$$

For a symmetric positive definite matrix, the 2-norm condition number is the largest eigenvalue divided by the smallest. It is 10 for $r=9$ and 1000 for $r=999$. The level curves around the minimum are the ellipses $(1+r)(x-x_r)^2+y^2=c$, with axis ratio $\sqrt{1+r}$. In one dimension the condition number is always 1, which is why the second variable is needed.

When the curvature is much larger in one direction, a step that suits one direction is far too long for the other, and gradient descent with a fixed step can become slow. The solver does not have to fail, but this explains why we raise the weight gradually and start from the previous answer. The [gradient descent view](https://ryansanei.github.io/penalty-methods/?view=two) shows this live.

![Level curves for r = 0, 9 and 999](images/conditioning.png)

*Figure 1. Level curves with the same scale in all three frames. The outermost level is c = 0.0004, and all of them lie in x < 1.*

### Sharing one unit of load between two devices

Each device costs the square of its load, and together they must supply exactly one unit. Substituting $y=1-x$ gives the constrained minimum directly:

$$\min_{x+y=1}\ x^2+y^2,\qquad x^2+(1-x)^2=2\left(x-\tfrac12\right)^2+\tfrac12,$$

so $(x^\ast,y^\ast)=(\tfrac12,\tfrac12)$. Now use a penalty. With an equality, both too little and too much load are penalized:

$$Q_r(x,y)=x^2+y^2+r(x+y-1)^2,$$

$$2x+2r(x+y-1)=0,\qquad 2y+2r(x+y-1)=0.$$

Subtracting gives $x=y$, and substituting gives $x(1+2r)=r$. Because $Q_r$ is a strictly convex function plus a convex term, this stationary point is the unique global minimum:

$$x_r=y_r=\frac{r}{1+2r},\qquad |x_r+y_r-1|=\frac{1}{1+2r}.$$

For $r=2$ each device supplies 0.4 and the shortfall is 0.2. As $r$ grows, the shares approach 0.5 and the shortfall approaches 0, but no finite weight satisfies the constraint exactly.

## 5. Exact penalty and log barrier

### The linear penalty and its threshold

The linear or L1 penalty adds up the violations themselves, not their squares:

$$P_1(x)=\sum_{i=1}^m[g_i(x)]_+ +\sum_{j=1}^p|h_j(x)|,\qquad E_r(x)=f(x)+r\,P_1(x).$$

This function is usually not differentiable where a constraint is active. Its key property is exactness: under suitable conditions, if $x^\ast$ is a strict local solution with Lagrange multipliers $\lambda^\ast$, then $x^\ast$ is a local minimizer of $E_r$ for every weight larger than $\lVert\lambda^\ast\rVert_\infty$ [1, theorem 17.3]. In our example $E_r(x)=x^2+r[1-x]_+$. For $r=2$, completing the square gives

$$x<1:\ E_2(x)=x^2+2(1-x)=1+(x-1)^2>1,\qquad x\ge 1:\ E_2(x)=x^2\ge 1.$$

Equality holds only at $x=1$, so the answer is exactly on the boundary. Raising the weight beyond 2 only makes infeasible points more expensive. For $0<r<2$, the left derivative $2x-r$ is zero at $x=r/2<1$, and convexity makes that point the minimum. So for every $r>0$,

$$x_r^{\mathrm{lin}}=\min\left(\frac r2,\,1\right).$$

At the boundary the left derivative is $2-r$ and the right derivative is 2. With $L(x,\lambda)=x^2+\lambda(1-x)$ and $\lambda\ge 0$, stationarity $2x-\lambda=0$ at $x=1$ gives $\lambda^\ast=2$. The general theorem covers weights above 2, and we proved the borderline case $r=2$ directly. The threshold 2 belongs to this problem only.

### Log barrier: approaching from inside

Barrier methods are interior methods for inequality constraints [3]. Exterior penalties make infeasible points expensive. A barrier is finite only inside the feasible region:

$$B_\mu(x)=x^2-\mu\ln(x-1),\qquad x>1,\ \mu>0.$$

As $x$ approaches 1 from the right, $\ln(x-1)\to-\infty$ and so $B_\mu(x)\to+\infty$. Set the derivative to zero and multiply by $x-1$:

$$2x-\frac{\mu}{x-1}=0\ \Rightarrow\ 2x^2-2x-\mu=0\ \Rightarrow\ x(\mu)=\frac{1+\sqrt{1+2\mu}}{2}.$$

The other root is below 1 and outside the domain. Since $B_\mu''(x)=2+\mu/(x-1)^2>0$, the larger root is the unique minimum. For $\mu=1.5,\ 0.22,\ 0.0202$ the answers are 1.50, 1.10 and 1.01. The violation is zero in every case, and $x-1$ is the positive distance to the boundary, not a violation. The parameters move in opposite directions: an exterior penalty raises $r$ and approaches from outside, while a barrier lowers $\mu$ and approaches from inside.

## 6. Numerical experiment

[`penalty_methods.py`](../penalty_methods.py) solves each subproblem with golden-section search. For a function with one minimum in a known interval, it compares the function at two interior points and discards the part that cannot contain the minimum. The search intervals are $[-1,2]$ for the penalties and $[1+10^{-12},3]$ for the barrier, with $\delta=10^{-10}$ and at most 150 iterations.

The solver sees only function values. The exact formulas are used only as a check, and the difference was below $2\times10^{-7}$ in every test. The outer loop tries $r=1, 9, 99, 999,\dots$ and stops when the unrounded violation is at most $\varepsilon=0.002$.

**Table 1. Quadratic penalty, default run**

| r | x, numerical | x, exact | violation | f(x) = x² | Q(x) |
|---:|---:|---:|---:|---:|---:|
| 1 | 0.500 | 0.500 | 0.500 | 0.250000 | 0.500 |
| 9 | 0.900 | 0.900 | 0.100 | 0.810000 | 0.900 |
| 99 | 0.990 | 0.990 | 0.010 | 0.980100 | 0.990 |
| **999** | **0.999** | **0.999** | **0.001** | **0.998001** | **0.999** |

In theory $r\ge 1/\varepsilon-1=499$ is enough, but the program tries only the weights in the table and first meets the condition at $r=999$. The answer 0.999 is still infeasible by 0.001. Its objective value is below the constrained optimum of 1 for that reason only.

```
python penalty_methods.py --tol 0.02    # stops at r = 99
python penalty_methods.py --tol 1e-8    # runs out of weights and says so
```

**Table 2. Linear penalty and log barrier**

| Method | Parameter | x, numerical | x, exact | violation | x − 1 |
|---|---:|---:|---:|---:|---:|
| Linear | r = 1 | 0.500 | 0.500 | 0.500 | – |
| Linear | r = 2 | 1.000 | 1.000 | 0.000 | – |
| Linear | r = 3 | 1.000 | 1.000 | 0.000 | – |
| Barrier | μ = 1.5 | 1.500 | 1.500 | 0.000 | 0.500 |
| Barrier | μ = 0.22 | 1.100 | 1.100 | 0.000 | 0.100 |
| Barrier | μ = 0.0202 | 1.010 | 1.010 | 0.000 | 0.010 |

![Quadratic penalty, linear penalty and log barrier](images/penalty-curves.png)

*Figure 2. Made with `python penalty_methods.py --plot`. The markers are the numerical minima, the dashed line is x = 1, and the shaded area is feasible.*

### Conclusion

The three methods behave differently on the same problem. The minimizer of $Q_{99}$ is 0.99, with a violation of 0.01. The minimizer of $E_2$ is exactly on the boundary. The barrier with $\mu=0.0202$ gives 1.01 with no violation. The answers 0.99 and 1.01 are equally close to the optimum, but only the second is feasible. These are minimizers of three different functions with parameters chosen for this example, so the size of a parameter does not rank the methods. When you judge an approximate answer, report the objective value, the violation and the inner accuracy separately.

## Sources

The examples, the short proof and the numerical results are our own and can be reproduced with `penalty_methods.py`.

1. Jorge Nocedal and Stephen J. Wright, *Numerical Optimization*, 2nd ed., Springer, 2006, chapter 17, §§17.1–17.2 (quadratic penalty, ill-conditioning, exact penalty, theorem 17.3).
2. Carnegie Mellon University, *Convex Optimization*, Fall 2013, [lecture 16, "Penalty Methods"](https://stat.cmu.edu/~ryantibs/convexopt-F13/scribes/lec16.pdf), §§16.1–16.4, theorem 16.5.
3. Stephen Boyd and Lieven Vandenberghe, [*Convex Optimization*](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf), Cambridge University Press, 2004, chapter 11, §§11.2–11.3.
