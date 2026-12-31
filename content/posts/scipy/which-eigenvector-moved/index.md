---
title: "My first eigenvector moved 45 degrees. Should my test fail?"
description: "Use SciPy to measure the change in a single direction and in a two-mode approximation when two eigenvalues almost coincide."
summary: "I changed two entries and their symmetric partners in a three-mode system. The first direction rotated by nearly 45 degrees while the plane I kept barely moved. Moving the small spectral gap across the cutoff reversed the result."
date: 2026-12-31
draft: false
tags: ["scipy", "linear algebra", "tutorials"]
displayInList: true
authors: ["Jabrail Khalilov <jabrailkhalil>"]
resources:
  - name: featuredImage
    src: "images/gap.png"
    params:
      description: "Angles for a single mode and a two-mode plane as the coupling increases."
      showOnTop: false
---

A test saves the two lowest vibration modes of a model. On the next run, the
first mode has turned almost 45 degrees. The residual is tiny. Would you
accept the new result?

I worked on [generalized eigenproblems in JAX](https://github.com/jax-ml/jax/pull/41162).
For this experiment I made a system small enough to take apart by hand.
I changed the input slightly between solves. Both solves can be accurate and
the answer to the test can still depend on what the next piece of code does.

## A model with three coordinates

Imagine keeping two modes to approximate displacements. In a generalized
eigenproblem `K v = λ M v`, the stiffness matrix `K` is symmetric and the
mass matrix `M` is positive definite. I'll use masses 1, 4 and 9. Setting
`D` to their square roots lets me choose the uncoupled eigenvalues directly.

```python
import numpy as np
from scipy.linalg import eigh, subspace_angles

D = np.diag([1.0, 2.0, 3.0])
M = D @ D
E = np.array([[0.0, 1.0, 0.0], [1.0, 0.0, 1.0], [0.0, 1.0, 0.0]])


def modes(spectrum, t):
    K = D @ (np.diag(spectrum) + t * E) @ D
    w, V = eigh(K, M)
    error = np.linalg.norm(K @ V - (M @ V) * w) / np.linalg.norm(K @ V)
    U = D @ V
    np.testing.assert_allclose(U.T @ U, np.eye(3), rtol=0, atol=1e-12)
    return U, error
```

Why multiply by `D`? [SciPy's `eigh`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.eigh.html)
returns columns that satisfy `V.T @ M @ V = I` for this problem. A displacement
of one unit along the third coordinate carries nine times the squared mass
norm of the same displacement along the first. In the coordinates `U = D @ V`,
an ordinary dot product measures precisely that mass inner product. Both
solves use **the same** `M`. For a general fixed positive definite mass
matrix, I would use its upper Cholesky factor in place of `D` when
weighting the eigenvectors.

## Two tests of the same change

The first test follows the line spanned by the lowest mode. The second
follows the plane spanned by the two lowest modes. Flipping a column's
sign leaves both unchanged. Swapping the first two columns keeps the
plane but changes which line I follow. For each I use the
largest [principal angle](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.subspace_angles.html).
SciPy returns the angles in descending order, so the one I want comes first.

```python
def compare(spectrum, t):
    before, r0 = modes(spectrum, 0.0)
    after, r1 = modes(spectrum, t)
    angles = []
    for k in (1, 2):
        a, b = before[:, :k], after[:, :k]
        theta = subspace_angles(a, b)[0]
        angles.append(np.degrees(theta))
    return angles[0], angles[1], max(r0, r1)


inside = [1.0, 1.000001, 4.0]
across = [1.0, 2.0, 2.000001]
for spectrum in (inside, across):
    line, plane, residual = compare(spectrum, 1e-4)
    print(f"{line:.4f}°  {plane:.4f}°  {residual:.1e}")
```

| Close pair at zero coupling | First line | Two-mode plane | Larger relative residual |
| --------------------------- | ---------: | -------------: | -----------------------: |
| Modes 1 and 2               |   44.8572° |        0.0019° |              1.5 × 10⁻¹⁶ |
| Modes 2 and 3               |    0.0057° |       44.8582° |              1.4 × 10⁻¹⁶ |

In the first row, the two low modes can rotate almost freely into each
other. Most of that movement stays inside the plane. If my next step
projects a displacement onto those two modes, a check on the first column
alone would send me looking for a large change that the projection barely sees.

In the second row I still keep the first two modes. Now the second mode
has a close neighbour **outside** the retained plane. Checking just the first
mode would miss a large change in the projection.

![Logarithmic plots of the two angles against coupling strength. At a coupling of 0.0001 the line moves nearly 45 degrees on the left and the plane moves nearly 45 degrees on the right.](images/gap.png)

## A check you can do without an eigensolver

Try switching off the coupling between modes 2 and 3 in the first example.
The first two coordinates then form a symmetric two-by-two block with
diagonal entries separated by a gap `g`. Rotating the block until its
off-diagonal entry vanishes gives `tan(2θ) = 2t / g` for the magnitude of
the rotation when `t` is positive. The third coordinate stays put.

```python
gap = inside[1] - inside[0]
theta = 0.5 * np.arctan2(2e-4, gap)
print(f"{np.degrees(theta):.4f}°")  # 44.8568°
```

That explains the scale of the rotation. It also gives a useful control.
With that coupling switched off the plane should stay fixed, even if the
two columns change a great deal. Restoring the coupling gives the small
tilt in the first row.

## What would I put in a regression test?

For a projection I can translate the angle into a quantity in the units my
code actually uses. In mass-weighted coordinates, `A @ A.T` projects onto
the columns of an orthonormal basis `A`. The spectral norm of the
difference of the two projectors is the largest possible change in the
projected vector over all unit inputs.

```python
for spectrum in (inside, across):
    A = modes(spectrum, 0.0)[0][:, :2]
    B = modes(spectrum, 1e-4)[0][:, :2]
    change = np.linalg.norm(A @ A.T - B @ B.T, ord=2)
    angle = compare(spectrum, 1e-4)[1]
    np.testing.assert_allclose(change, np.sin(np.radians(angle)), atol=1e-13, rtol=0)
    print(f"{change:.3g}")
```

I get roughly 0.000033 and 0.705. If the application allows a change of
0.001 on a unit input, the first case passes and the second fails. That
budget is an example. The residual alone can't set it.

For a large system I would compute the angle from the two thin bases and
skip forming the square projectors. If the application follows a particular
physical mode, I'd also check how that mode is identified. A plane can be
perfectly stable while the individual direction I care about changes.

I ran the [checks](https://github.com/jabrailkhalil/jax-reliability-notes/blob/709d574a14f3cdd1a35a4aeb429c3e76f0133e56/cut.py)
on CPU with NumPy 2.3.5 and SciPy 1.18.1. I also repeated the solves with
[JAX 0.12.0 in 64-bit mode](https://github.com/jabrailkhalil/jax-reliability-notes/actions/runs/52963909373).
The displayed angles agreed. The last digits of the residuals can vary
across machines.
