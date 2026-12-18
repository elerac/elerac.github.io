---
title: Turning a Mirror Ball Photograph into a Panorama
description: I photographed a mirror ball in a park and used the law of reflection to unwrap the scene into a 360-degree panorama.
originalDate: "2019-01-28"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2019/01/28/164054
cover: ./park_probe.jpg
kind: project
---

The camera and tripod in the middle of this panorama are the ones I used to take the picture. You can even see the ground beneath them.

![A panorama of a park at night, with a tripod in the center and buildings on either side.](./park_panorama.jpg)

Here is the photograph I started with. A mirror ball reflects light from almost every direction into the camera. A photograph of the ball is often called a *light probe*.

![The same park reflected in a mirror ball. The buildings curve around the edges of the sphere.](./park_probe.jpg)

## Photographing the ball

I put the ball on a stand in the park and set up the camera on a separate tripod. A long lens lets you move the camera farther away while keeping the ball large in the frame. This makes the camera's reflection smaller and brings the viewing rays closer to parallel, which simplifies the geometry.

![A mirror ball on a stand in the park, with a camera aimed at it from a second tripod.](./setup.jpg)

I cropped the photograph to a square with the ball centered and its outline touching all four sides. In this crop, I could treat the ball as a unit disk.

## Finding a reflection for each pixel

I worked backward from the panorama. For each output pixel, I asked which point on the ball would reflect light from that direction toward the camera. This way every output pixel gets a sample, even where a small part of the photograph stretches across a large area of the panorama.

![Mapping the unit disk of the light probe to a rectangle spanning 360 degrees horizontally and 180 degrees vertically.](./mapping.png)

I used an equirectangular projection. The horizontal angle $\theta$ runs from $-180^\circ$ to $180^\circ$, and the polar angle $\phi$ runs from $0^\circ$ at the top to $180^\circ$ at the bottom. The unit vector pointing from the ball toward the scene is

$$
\mathbf s =
\begin{pmatrix}
\sin\phi \sin\theta \\
\cos\phi \\
-\sin\phi \cos\theta
\end{pmatrix}.
$$

I set the direction toward the camera to $\mathbf v=(0,0,-1)$. The law of reflection says that the surface normal bisects the angle between these two directions. Adding the vectors and normalizing gives

$$
\mathbf n =
\frac{\mathbf s+\mathbf v}{\lVert\mathbf s+\mathbf v\rVert}.
$$

The convenient thing about a unit sphere is that its normal at a point is also the position of that point relative to the center. Under orthographic projection, I can drop the depth coordinate and use $n_x$ and $n_y$ directly.

For a square crop $W$ pixels wide, I convert these components to image coordinates, flipping the vertical axis because image rows count downward.

$$
\begin{aligned}
x &= \frac{W-1}{2}(1+n_x), \\[4pt]
y &= \frac{W-1}{2}(1-n_y).
\end{aligned}
$$

My [Python converter](https://github.com/elerac/ProbePanorma-Converter) uses OpenCV to sample the photograph at these fractional coordinates with bilinear interpolation. The example converts a 1376 × 1376 crop to a 1440 × 720 panorama.

## What happens at the edges?

The buildings near the middle of the panorama look fairly straight. At the left and right edges, the lights stretch into streaks. Both edges meet in the direction opposite the camera, where a narrow band near the outline of the ball has to supply much of the detail.

Exactly opposite the camera, $\mathbf s + \mathbf v$ is zero, so there is no unique normal to choose. Even a little way from that direction, a small error in the crop can pull in pixels from outside the ball. A larger output image can spread those samples farther apart, but it can't recover detail the camera never captured.
