---
title: "My first eigenvector moved 45 degrees. Should my test fail?"
description: "Can I still reconstruct a 1 mm displacement if a vibration mode turns by 45 degrees? I use SciPy to test what a two-mode approximation keeps."
summary: "I want to save two numbers for each snapshot of three vibrating masses. After a small change to the model, the first vibration mode turns almost 45 degrees. How much does that change the snapshot I get back?"
date: 2026-12-31
draft: false
tags: ["scipy", "linear algebra", "tutorials"]
displayInList: true
authors: ["Jabrail Khalilov <jabrailkhalil>"]
resources:
  - name: featuredImage
    src: "images/planes.png"
    params:
      description: "Two axes can turn on a sheet of paper without tilting the sheet. Tilting the sheet changes the projection of a point onto it."
      showOnTop: false
---

Imagine recording three masses as they vibrate from side to side. Each
frame takes three numbers, one displacement per mass. Can I get by with two?

In one frame the middle mass is 1 mm to the right of its rest position.
The other two are at their rest positions. That's my test case.

A **mode** is a pattern of motion at a single frequency. It tells me how
far the masses move relative to one another. For a long recording I can
store the two slowest patterns once. Then I only need two numbers per
frame, the coefficients of those patterns. To reconstruct a frame I
multiply each pattern by its coefficient and add the results.

Now I change the stiffness of the model slightly and compute the modes
again. The first pattern turns almost 45°. If I take the **same frame** and
work out the two coefficients again, how much of that millimetre do I get back?

I got 1.000 mm, rounded to three decimal places. Then I tried the same
change in a second model. The first pattern barely moved, yet I got
only 0.502 mm.

## What turned?

Draw two perpendicular axes on a sheet of graph paper. A dot on the sheet
has two coordinates. Turn the axes on the sheet and the coordinates change,
but plotting the new coordinates puts the dot right back where it was.

Now hold the dot fixed in space and tilt the sheet. The closest point on
the sheet to the dot can move. That closest point is the **projection**.
On the left we're looking down at the sheet. On the right we're looking
at it edge-on. The dark dot is the original point, the ring its projection.
I've drawn both rotations as exactly 45°.

[![The solid dot is the snapshot and the ring is its projection. Turning the axes on the sheet leaves them together. Tilting the sheet by 45 degrees separates them.](images/planes.png)](images/planes.png)

In my model a point represents a whole frame. Each mode gives me an axis.
The two modes span a plane, just like the sheet of paper. Every point on
it is a frame I can reconstruct exactly.

Which change should a regression test catch? Here's my example, starting
with the model. The code blocks run in order with NumPy and SciPy.

## Three masses, two numbers

In a linear model without damping, the mass matrix $M$ and stiffness
matrix $K$ determine the vibration modes. A mode's shape is a vector $v$
with one entry per mass. This is the **eigenvector** whose direction I'm
tracking. Its eigenvalue $\lambda$ is the square of the angular frequency.
The two satisfy

$$K v = \lambda M v.$$

I chose masses of 1, 4 and 9 in the same units. The diagonal matrix $D$
contains their square roots, so $M = D^2$. In the code, `spectrum` gives
the three eigenvalues when the masses are uncoupled. The parameter $t$
sets the strength of the coupling between adjacent coordinates.

```python
import numpy as np
from scipy.linalg import eigh, subspace_angles

D = np.diag([1.0, 2.0, 3.0])
M = D @ D
E = np.array([[0.0, 1.0, 0.0], [1.0, 0.0, 1.0], [0.0, 1.0, 0.0]])


def modes(spectrum, t):
    K = D @ (np.diag(spectrum) + t * E) @ D
    w, V = eigh(K, M)
    residual = K @ V - (M @ V) * w
    U = D @ V
    np.testing.assert_allclose(U.T @ U, np.eye(3), rtol=0, atol=1e-12)
    return U, np.linalg.norm(residual) / np.linalg.norm(K @ V)
```

[SciPy's `eigh`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.eigh.html)
orders the modes by increasing eigenvalue. The residual measures how closely
the computed modes satisfy the equation for **their own** stiffness matrix.
Both solutions can satisfy their equations to high precision and still give
me different reconstructions.

How do I measure distance on the graph paper? I use the mass-weighted
distance, so a 1 mm error at the heaviest mass counts nine times as much
in the **squared** distance as the same error at the lightest mass.
Multiplying a displacement $x$ by $D$ takes care of that weighting.

In these coordinates the mode shapes form ordinary perpendicular unit axes.
The normalization that `eigh` gives me is $V^\top M V = I$, so for $U = D V$,

$$U^\top U = V^\top D^\top D V = I.$$

I use the same $M$ for both solves. For a fixed, non-diagonal, symmetric
positive definite $M$, its [upper Cholesky factor](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.cholesky.html)
can do the weighting instead.

## Getting the millimetre back

Let $A$ contain the first two columns of $U$. The two numbers I save are
the entries of $c = A^\top D x$. Multiplying by $A$ gives the closest
point on the sheet. I undo the weighting to read off the displacements
in millimetres.

$$\hat{x} = D^{-1} A c.$$

```python
def reconstruct(U, x):
    A = U[:, :2]
    c = A.T @ (D @ x)
    return np.linalg.solve(D, A @ c)


x = np.array([0.0, 1.0, 0.0])  # mm
inside = [1.0, 1.000001, 4.0]
across = [1.0, 2.0, 2.000001]
t = 1e-4

for spectrum in (inside, across):
    before, _ = modes(spectrum, 0.0)
    after, _ = modes(spectrum, t)
    np.testing.assert_allclose(reconstruct(before, x), x, rtol=0, atol=1e-12)
    estimate = reconstruct(after, x)
    print(f"{estimate[1]:.3f} mm")
```

Before I turn on the coupling, both models recover the snapshot exactly.
Afterwards the code prints `1.000 mm` and `0.502 mm`. Where did the other
half of the millimetre go?

## Which pair is close?

I keep modes 1 and 2 in both experiments. In the first, their eigenvalues
start just $10^{-6}$ apart. The coupling $t = 10^{-4}$ is 100 times that
gap, but tiny compared with the gap to mode 3. The axes can turn a long
way within a plane that barely tilts.

In the second experiment the small gap falls between modes 2 and 3. Now
a mode I keep mixes with one I discard. Part of the frame lies outside
the new plane.

I can measure both effects with
[`subspace_angles`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.subspace_angles.html).
For a line I take the smaller angle between the two directions, so reversing
an eigenvector's sign has no effect. For two planes in three dimensions,
the tilt is the angle between their normal lines. In both cases I want
the largest principal angle, which SciPy returns first.

```python
def angle(before, after, k):
    return subspace_angles(before[:, :k], after[:, :k])[0]


for spectrum in (inside, across):
    before, r0 = modes(spectrum, 0.0)
    after, r1 = modes(spectrum, t)
    line = np.degrees(angle(before, after, 1))
    plane = np.degrees(angle(before, after, 2))
    print(f"{line:.4f}°  {plane:.4f}°  {max(r0, r1):.1e}")
```

| Close pair | First mode | Plane tilt |
| ---------- | ---------: | ---------: |
| 1 & 2      |   44.8572° |    0.0019° |
| 2 & 3      |    0.0057° |   44.8582° |

The second row explains the missing half. Look at the tilted sheet edge-on
again. If the first axis stays fixed and the second turns 45° away from
the original displacement, projecting onto it gives a factor of $\cos 45^\circ$.
Reading off the component along the original direction gives the same
factor again. Their product is $\cos^2 45^\circ = 1/2$.

That's the idealized picture. In the calculation the tilt is just under
45°. The reconstruction puts the middle mass 0.502 mm to the right of rest
and the third mass 0.333 mm to the **left**, even though its original
displacement was zero. You can check the latter with `estimate[2]` after
the reconstruction loop.

On my machine the larger of the two relative residuals was about
$1.5 \times 10^{-16}$ in the first experiment and $1.4 \times 10^{-16}$
in the second.

Each curve below compares a coupled model with its own uncoupled starting
point. Both axes use logarithmic scales. The markers show the values in the
table at $t = 10^{-4}$.

[![Angles as coupling increases on logarithmic axes. When modes 1 and 2 start close, the first mode turns much more than the plane. When modes 2 and 3 start close, the plane tilts much more than the first mode turns.](images/gap.png)](images/gap.png)

## Where does 45° come from?

Switch off the coupling between coordinates 2 and 3 in the first model.
To see the matrix that acts on $D v$, multiply the mode equation by
$D^{-1}$ on the left. Since $M=D^2$, this gives

$$(D^{-1} K D^{-1})(D v) = \lambda D v.$$

The first two rows and columns of that matrix form a block with $a = 1$
and gap $g = 10^{-6}$.

$$H = \begin{pmatrix} a & t \\\\ t & a+g \end{pmatrix}.$$

Take a unit vector $u = (\cos\theta,-\sin\theta)^\top$. If it's an
eigenvector, multiplying by $H$ can only scale it. The result must have
zero component along the perpendicular vector
$p = (\sin\theta,\cos\theta)^\top$. Expanding $p^\top H u = 0$ gives

$$2t\cos(2\theta) = g\sin(2\theta).$$

The lower mode starts at $\theta=0$ when $t=0$. Following it as $t$
increases gives $\theta = \tfrac{1}{2}\arctan(2t/g)$. When $t$ is much
larger than $g$, the angle approaches 45°.

```python
gap = inside[1] - inside[0]
theta = 0.5 * np.arctan2(2 * t, gap)
print(f"{np.degrees(theta):.4f}°")  # 44.8568°
```

At this coupling the third mode stays above the other two. The plane
therefore stays exactly fixed. Restoring the link to the third coordinate
gives the small tilt and the slightly different angle in the first row.

## What would I put in a regression test?

So far I've looked at one frame. For the test I want the largest change
in the **whole reconstruction** relative to the size of the input. I measure
both in the weighted coordinates $y = D x$. Since the projections are linear,
I can restrict the search to inputs of unit length.

If $A$ and $B$ are the old and new orthonormal bases for the two planes,
their projection matrices are $P = AA^\top$ and $Q = BB^\top$. This
is where the graph paper helps. Turning the axes replaces $A$ by $A R$
for a rotation matrix $R$. Since $R R^\top = I$, the projection stays
the same.

$$(A R)(A R)^\top = A A^\top.$$

The maximum of $\lVert Py-Qy\rVert_2$ over all unit vectors $y$ is the
spectral norm of the difference of the two projectors. For subspaces of
the same dimension it equals the sine of the largest principal angle
$\alpha$.

$$\lVert P-Q\rVert_2 = \sin\alpha.$$

To see why in three dimensions, look along the line where two distinct
planes meet. The projections agree on that line. In the perpendicular
slice, they project onto two lines at angle $\alpha$. In that slice
$P-Q$ has trace zero and determinant $-\sin^2\alpha$, so its eigenvalues
are $\pm\sin\alpha$. Since $P-Q$ is symmetric, its spectral norm is
the largest absolute eigenvalue.

For this example I'll allow a change of 0.001 per unit of input, measuring
both in the mass-weighted norm.

```python
limit = 1e-3
for spectrum in (inside, across):
    before, _ = modes(spectrum, 0.0)
    after, _ = modes(spectrum, t)
    A, B = before[:, :2], after[:, :2]
    change = np.linalg.norm(A @ A.T - B @ B.T, ord=2)
    worst_case = np.sin(angle(before, after, 2))
    np.testing.assert_allclose(change, worst_case, atol=1e-13, rtol=0)
    verdict = "pass" if worst_case <= limit else "fail"
    print(f"{worst_case:.3g}  {verdict}")
```

The first model **passes** ($0.000033$). The second **fails** ($0.705$).
A test that flagged a large rotation of the first eigenvector would have
sent me to the wrong model.

For a large system I'd compute the angle using just the retained columns
and skip building the square projection matrices. If I needed to track a
particular vibration pattern, I'd test that pattern separately. The plane
can stay put while the pattern turns.

I ran the examples on CPU with NumPy 2.3.5 and SciPy 1.18.1. Having worked on
[generalized eigenproblems in JAX](https://github.com/jax-ml/jax/pull/41162),
I also [checked the angles](https://github.com/jabrailkhalil/jax-reliability-notes/blob/709d574a14f3cdd1a35a4aeb429c3e76f0133e56/cut.py)
with [JAX 0.12.0 in 64-bit mode](https://github.com/jabrailkhalil/jax-reliability-notes/actions/runs/52963909373).
The displayed angles agreed. The last digits of the residuals can vary
across machines.
