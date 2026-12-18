---
title: Rendering Real Materials with BTFs
description: I wrote a Mitsuba plugin that wraps measured materials around 3D objects. A sheet of blue wool shows what it can do, and a shiny sphere shows where it breaks down.
englishDate: "2026-12-18"
cover: ./cloth_wool.jpg
kind: project
---

How much of the shape of this blue wool did I actually model?

![A bright blue wool cloth draped over a low object, with rows of stitches visible across the folds.](./cloth_wool.jpg "My rendering of the WOOL sample from the University of Bonn’s UBO2003 dataset.")

Here’s the same mesh with a checkerboard on it. You can follow each fold by tracing the edges of the squares. All those little loops of yarn have vanished.

![A gray checkerboard follows the folds of the same sheet, revealing a smooth surface.](./cloth_diffuse_checker.jpg "The cloth mesh with a diffuse checkerboard material.")

I modeled the folds. The detail in the yarn comes from photographs of a real piece of wool, taken at the University of Bonn. I wrote a Python plugin for Mitsuba to use those measurements as a material.

## A photograph for each pair of directions

Imagine photographing a piece of wool from directly above. Keep the camera still and move a lamp around it. A loop of yarn that catches the light in one photograph might cast a tiny shadow in the next. Now tilt the camera and repeat the sequence. Some of the gaps between loops disappear from view.

A **bidirectional texture function** (BTF) records how the surface looks across all those photographs. To look up a color, I need three things. Where am I on the fabric? Which way is the light coming from? And from which direction am I looking at it?

On the draped cloth, the surface turns through a wide range of angles in a single fold. Even with the camera and light fixed, their directions relative to the fabric change all the way around that fold. So I can end up sampling many different photographs just to render one small part of the cloth.

## What happens between photographs?

A sphere makes this particularly easy to see. Its surface turns smoothly from the center to the rim, so a sudden jump in brightness stands out. I used a glossy, tiled material for this test. Look at the reflection just above and to the left of the center of each sphere.

![A sphere with a soft patch of reflected light on the upper left.](./simple_sphere_p1.jpg "p = 1. The highlight is soft and faint.")
![The same tiled sphere with a slightly brighter reflection.](./simple_sphere_p2.jpg "p = 2. The reflection starts to stand out.")
![A more concentrated white highlight on the curved tiles.](./simple_sphere_p4.jpg "p = 4. More of the highlight comes through.")
![A bright patch with angular boundaries on a smooth sphere.](./simple_sphere_p32.jpg "p = 32. Sharp boundaries appear inside the reflection.")

The tricky part is that the light and camera directions I need rarely match a photograph exactly. I find the nearest measured pairs of directions and blend the corresponding pixels. The exponent $p$ controls how strongly I favor the closest match.

For example, suppose one measurement is twice as far from the requested pair as another. With inverse distance weighting, the closer one gets twice the weight when $p = 1$, and **sixteen times** the weight when $p = 4$.

By $p = 32$, a single photograph can dominate the blend. Move a little way across the sphere and a different photograph takes over. Those sharp edges in the reflection give away the spacing of the original measurements.

## Trying other materials

I also like to keep the shape fixed and swap out the measurements. Here are two samples on the same Mitsuba preview model. The gridded pattern of IMPALLA makes it easy to follow the surface around the opening. In CEILING, look for the tiny shadows in the pits along the inner edge.

![Dark mottled tiles separated by bright seams on a rounded material preview object.](./matpreview_impalla.jpg "IMPALLA from UBO2003.")
![A pale, pitted material on the same model with a square opening.](./matpreview_CEILING.jpg "CEILING from ATRIUM.")

The measurements come from the University of Bonn’s [BTF Database Bonn](https://cg.cs.uni-bonn.de/btfdb). I made the interpolation comparison with the [original Mitsuba 2 version](https://github.com/elerac/btf-rendering/tree/c7209b865b1bfe54ee0b6df6d3c3f06e46a7bcad) of my plugin. I’ve since ported it to Mitsuba 3. The [code, scenes, and cloth mesh](https://github.com/elerac/btf-rendering) are on GitHub.
