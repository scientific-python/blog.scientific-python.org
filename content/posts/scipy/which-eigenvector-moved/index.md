---
title: "My first eigenvector moved 45 degrees. Should my test fail?"
description: "I used SciPy to reconstruct the same 1 mm displacement in two vibration models. I got 1.000 mm in one and 0.502 mm in the other."
summary: "I changed the stiffness in two vibration models. The 45° turn passed my test. I lost half a millimetre in the model whose first mode barely moved."
date: 2026-12-31
draft: false
tags: ["scipy", "linear algebra", "tutorials"]
displayInList: true
authors: ["Jabrail Khalilov <jabrailkhalil>"]
images: ["images/planes.png"]
---

Suppose I'm testing a program that compresses a recording of three masses
vibrating from side to side. Each frame takes three numbers, one displacement
per mass. I'd like to get by with two.

A **mode** is a pattern of motion at a single frequency. I can store the
two slowest patterns once, then approximate each frame with a mixture of
the two. The two numbers I save per frame are the coefficients that tell
me how much of each pattern to use.

Here's my test case. In one frame the middle mass is 1 mm to the right of
its rest position. The other two are at their rest positions. I change the
stiffness of the model slightly, compute the modes again and compress the
**same original frame** with the new patterns.

I want each frame to come back nearly the same as it did before I
changed the model. Should my test fail if the first pattern turns
almost 45°?

I tried it with SciPy. The reconstructed displacement of the middle mass
was 1.000 mm, rounded to three decimal places. I made the same change
in a second model. This time the first pattern barely moved and I got
only **0.502 mm**.

## What turned?

Draw two perpendicular axes on a sheet of graph paper. Mark a dot. Turn
the axes and the dot gets two new coordinates. Plot those coordinates
on the new axes and you land right back on the dot.

Now hold the dot fixed in space and tilt the sheet. The closest point on
the sheet to the dot can move. That closest point is the **projection**.

[![The solid dot is the snapshot and the ring is its projection. Turning the axes on the sheet leaves them together. Tilting the sheet by 45 degrees separates them.](images/planes.png)](images/planes.png)

On the left we're looking down at the sheet. On the right we're looking
at it edge-on. The dark dot is the original frame and the ring is its
reconstruction. I've drawn both rotations as exactly 45°.

In the model, each mode gives me an axis. The two axes span a plane,
the sheet of paper. Each dot represents a frame. The three coordinates
tell me how far each mass moved along its track. The tracks stay put.
What turns is the pattern of motion.

## Measuring a change in a vibration pattern

In a linear model without damping, the mass matrix $M$ and stiffness
matrix $K$ determine the vibration modes. Each pattern is an **eigenvector**
$v$ with one entry per mass. The corresponding eigenvalue $\lambda$ is the
square of the angular frequency.

$$K v = \lambda M v.$$

The angle in the title is between two **mass-weighted** patterns.
I chose masses of 1, 4 and 9 in the same units. A displacement of 1 mm at
the heaviest mass contributes nine times as much to the squared distance
as 1 mm at the lightest. Multiplying each displacement by the square root
of its mass gives me ordinary Euclidean coordinates for this distance.
I'll put those square roots on the diagonal of $D$, so $M = D^2$.

[SciPy's `eigh`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.eigh.html)
returns eigenvalues `w` in increasing order and matching eigenvectors
in the columns of `V`. I use `U = D @ V` to measure angles.
At $t = 0$ the three masses vibrate independently. `spectrum` lists
their squared angular frequencies. The off-diagonal entries of
`E` couple the middle mass to its neighbours, with strength set by $t$.
The second value returned by `modes` measures how closely the computed
patterns satisfy the equation above. I'll use it to check both solves.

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

The assertion checks that the axes in $U$ are perpendicular and have unit
length. This follows from the normalization $V^\top M V = I$ that `eigh`
uses here.

$$U^\top U = V^\top D^\top D V = I.$$

I keep $M$ fixed so both sets of vectors use the same coordinates.

## Getting the millimetre back

I put the three displacements in a vector $x$. For my test frame,
$x = (0, 1, 0)^\top$ in millimetres, so $D x = (0, 2, 0)^\top$.
Let $A$ contain the first two columns of $U$. Taking the dot product of
each column with $D x$ gives the two numbers I save, $c = A^\top D x$.
Multiplying by $A$ gives the closest point on the sheet to $D x$.
I undo the weighting to read off the displacements in millimetres.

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

Both uncoupled models recover the frame exactly. After I turn on the
coupling, the code prints `1.000 mm` and `0.502 mm`. Where did the other
half of the millimetre go?

## Which pair is close?

I keep modes 1 and 2 in both experiments. In `inside` their eigenvalues
start just $10^{-6}$ apart. The coupling $t = 10^{-4}$ is 100 times that
gap, but tiny compared with the gap to mode 3. The axes can turn a long
way within a plane that barely tilts.

In `across` the small gap falls between modes 2 and 3. A mode I keep
mixes with one I discard. Part of the frame now lies outside the plane.

I measure both effects with
[`subspace_angles`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.subspace_angles.html).
With one column I get the smaller angle between two lines, so flipping
an eigenvector's sign has no effect. With two columns I get two
principal angles. The planes share a line, so in exact arithmetic
one angle is zero. The other measures the tilt. SciPy returns the
larger angle first, in radians, so I take `[0]`.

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

If you get 26.45° for the first entry, check which columns you used.
That's the angle between the original eigenvectors in `V`. The table uses
the mass-weighted columns in `U`. In this first model, only the first
mass moves in the original slowest mode. After coupling, the middle
mass moves about half as far in the opposite direction.

The second row explains the missing half. Look at the tilted sheet edge-on.
If the first axis stays fixed and the second turns 45° away from the
original displacement, projecting onto it gives a factor of $\cos 45^\circ$.
Reading off the component along the original direction gives the same
factor again. Their product is $\cos^2 45^\circ = 1/2$.

In the actual calculation the tilt is just under 45°. The reconstruction
puts the middle mass 0.502 mm to the right of rest and the third mass
0.333 mm to the **left**, even though its original displacement was zero.
You can check the latter with `estimate[2]` after the reconstruction loop.

The last number on each line is the larger relative residual of the
two solves. Both lines show less than $2 \times 10^{-16}$ on my machine.
Both sets of modes satisfy their equations closely. That tells me
little about how far a mode can turn when two eigenvalues are close.

## What should the test check?

What if I had picked a frame where only the **first** mass moved?
I'll try both frames in `across`. For each one I measure the change in
the **whole reconstruction** as a fraction of the input's length,
using the same mass weights for both lengths.

```python
before, _ = modes(across, 0.0)
after, _ = modes(across, t)
for frame in ([1, 0, 0], [0, 1, 0]):
    original = reconstruct(before, frame)
    np.testing.assert_allclose(original, frame, rtol=0, atol=1e-12)
    delta = reconstruct(after, frame) - original
    fraction = np.linalg.norm(D @ delta) / np.linalg.norm(D @ frame)
    print(f"{fraction:.3%}")
```

I get **0.007%** and **70.535%**. With a tolerance of 0.1%, the first
frame would have passed. The second would have failed. I want to know
the most the reconstruction can change over **all** nonzero frames.
The sine of the plane's tilt gives me that worst-case fraction.

Write $y = D x$. Doubling the input doubles both projections, so it
suffices to consider inputs of unit length in these coordinates.

If $A$ and $B$ are the old and new orthonormal bases for the two planes,
their projection matrices are $P = AA^\top$ and $Q = BB^\top$. This
is where the graph paper helps. Turning the axes replaces $A$ by $A R$
for a rotation matrix $R$. Since $R R^\top = I$, the projection stays
the same.

$$(A R)(A R)^\top = A A^\top.$$

The maximum of $\lVert Py-Qy\rVert_2$ over all unit vectors $y$ is the
spectral norm of the difference of the two projectors. For subspaces of
the same dimension it equals the sine of the largest principal angle
$\alpha$. This follows from [Theorem 2.9 of Knyazev and Argentati](https://arxiv.org/pdf/math/0508591#page=7).

$$\lVert P-Q\rVert_2 = \sin\alpha.$$

To see why in three dimensions, look along the line where two distinct
planes meet. The projections agree on that line. In the perpendicular
slice, they project onto two lines at angle $\alpha$. In that slice
$P-Q$ has trace zero and determinant $-\sin^2\alpha$, so its eigenvalues
are $\pm\sin\alpha$. Since $P-Q$ is symmetric, its spectral norm is
the largest absolute eigenvalue.

The 0.1% tolerance I chose for this example puts the limit on the
plane's tilt at $\arcsin(0.001)$, about 0.0573°.

For each model I compared the uncoupled modes with the modes at each
coupling in `np.geomspace(1e-8, 1e-2, 109)`. Both axes use logarithmic
scales. The solid curve tracks the first mode. For my test I follow
the **dashed curve**, which tracks the plane.

In `inside` (top), the plane tilts by just 0.0019° at $t = 10^{-4}$.
Follow the dashed curve to $t = 10^{-2}$ and the tilt reaches 0.191°,
more than three times the limit. In `across` (bottom), the tilt already
exceeds the limit at the smallest coupling shown.

[![At a coupling of 0.0001, the dashed curve for plane tilt is below the 0.0573 degree limit when eigenvalues 1 and 2 start close, and above it when eigenvalues 2 and 3 start close. At 0.01 both exceed the limit.](images/gap.png)](images/gap.png)

Back at $t = 10^{-4}$, I can check the formula directly on these small
matrices.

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
The 0.705 means that for some input the two reconstructions differ by
about 70.5% of the input's mass-weighted length. The 0.502 mm above was
one component of one frame. Testing the first eigenvector alone would
have sent me to the wrong model.

In a test suite I'd skip building the square projection matrices.
I pass in the same number of orthonormal columns from each solve,
in the same weighted coordinates.

```python
def check_reconstruction(A, B, limit):
    assert A.shape == B.shape
    change = np.sin(subspace_angles(A, B)[0])
    assert change <= limit, f"{change:.3g} > {limit:g}"


old, _ = modes(inside, 0.0)
new, _ = modes(inside, t)
check_reconstruction(old[:, :2], new[:, :2], limit)
```

Try replacing `inside` with `across` in both calls. The check raises
`AssertionError: 0.705 > 0.001`.

## Why almost 45°?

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

## What I'd keep

I'd let the first mode turn 45° in `inside`. The plane barely tilts
and I recompute the coefficients from each original frame. If all I
had were the old coefficients, I'd need the old basis to interpret them.
If a particular mode mattered in its own right, I'd test it separately.

I'd also check how much motion I lose during compression. Try moving
just the third mass by 1 mm in `inside`. The old reconstruction puts
it at zero. Run `U, _ = modes(inside, 1e-4)` and check
`reconstruct(U, [0, 0, 1])[2]`. I get about $10^{-9}$ mm.
My test passes even though both reconstructions miss almost all the motion.

I ran the examples on CPU with NumPy 2.3.5 and SciPy 1.18.1.
For the table, I repeated the eigensolves with [JAX 0.12.0 in 64-bit mode](https://github.com/jabrailkhalil/jax-reliability-notes/actions/runs/52963909373)
and used [SciPy's `subspace_angles` for both sets of eigenvectors](https://github.com/jabrailkhalil/jax-reliability-notes/blob/709d574a14f3cdd1a35a4aeb429c3e76f0133e56/cut.py#L16-L34).
The four angles in the table agreed to the digits shown. The last digits
of the residuals can vary across machines.
