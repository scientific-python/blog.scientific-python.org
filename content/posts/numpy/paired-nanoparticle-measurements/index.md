---
title: "Checking paired measurements with NumPy in nanoparticle image analysis"
date: 2027-01-01
draft: false
description: "Filter paired core and outer diameters with NumPy before summarising shell-thickness estimates."
tags: ["numpy", "tutorials", "image-processing"]
displayInList: true
authors: ["Luis Gerardo Ochoa Balderrama <RxWhizz>"]
---

A core-shell particle can have an estimated core diameter and outer diameter. A simple thickness estimate is half their difference. The calculation is easy to vectorize, but missing pairs and inconsistent values need an explicit decision before aggregation.

The following example uses illustrative numbers in nanometres. They are synthetic and do not represent measured TEM particles.

```python
import numpy as np

core = np.array([30.0, 42.0, np.nan, 50.0])
outer = np.array([70.0, 68.0, 80.0, 45.0])

paired = np.isfinite(core) & np.isfinite(outer)
consistent = paired & (core > 0) & (outer >= core)
thickness = (outer[consistent] - core[consistent]) / 2

print("Excluded rows:", np.flatnonzero(~consistent))
if thickness.size:
    print("Mean thickness (nm):", thickness.mean())
```

The mask keeps corresponding values together and makes the exclusion rule visible. In this example the retained estimates are 20 and 13 nm. The missing core and the outer diameter smaller than the core are excluded. This rule checks numerical consistency only. It cannot establish whether two contours belong to the same particle or whether the segmentation is correct.

For image-derived data, retain the image identifier, units and review status alongside each pair. Check calibration independently before interpreting pixel measurements in nanometres. Inspect annotated images and report exclusions with the summary. The half-difference is an estimate based on the chosen diameters and may not describe local shell thickness for irregular particles.

In a TEM workflow such as [Corpus](https://github.com/RxWhizz/Corpus), exported measurements can be checked alongside annotated images. Its [API documentation](https://github.com/RxWhizz/Corpus/blob/main/docs/api.md) describes the data and export conventions. Agreement with blind expert measurements on real TEM images has yet to be established.

## Keeping the exclusions

When the arrays come from a table, apply the same mask to the identifiers as to the measurements. This makes it possible to return to the original image for review. For example, with the synthetic arrays above:

```python
particle_ids = np.array(["a", "b", "c", "d"])
print("Review:", particle_ids[~consistent])
print("Retained:", particle_ids[consistent])
```

For a batch, keep the image identifier as well as the particle identifier. Summarising all particles together gives larger images more weight. If the question concerns variation between images, calculate image-level summaries first and state how they are combined.

The author maintains Corpus. The example values are synthetic.

