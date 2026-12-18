---
title: Photometric Stereo, from Simulation to a Desktop Experiment
description: I tested photometric stereo in POV-Ray, then built a camera rig to recover surface normals and albedo from three photographs.
originalDate: "2018-07-14"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2018/07/14/121630
cover: ./20180712234839.jpg
kind: project
---

Look at the rings in this piece of wood. Some parts of the image are dark because the wood itself is dark. Others are dark because the surface faces away from the light. How can we tell the two apart?

![A pair of joined wooden spheres rendered in POV-Ray.](./20180713002228.png)

I rendered the object from directly above under eight different lighting directions. Here is one of the eight images.

![A top view of the wooden spheres with a shadow extending toward the upper left.](./20180712234929.png)

Keeping the camera fixed let me follow the brightness of each point as I moved the light. From those changes I estimated two maps. The **normal map** encodes the orientation of the surface at each pixel. The **albedo map** recovers the wood grain with much of the shading removed.

![The normal map shows two smoothly curved surfaces meeting along a vertical seam.](./20180712234839.jpg)
![The albedo map preserves the rings in the wood across both spheres.](./20181222221745.jpg)

This technique is called **photometric stereo**. After testing it in POV-Ray, I wanted to see what I could recover with a camera, a few LEDs, and just three exposures.

## Solving for one pixel

I used Woodham's Lambertian model. For a matte surface lit by a distant source, the measured intensity $i$ depends on the albedo $\rho$ and the angle between the surface normal $\mathbf n$ and the direction to the light $\mathbf s$. With equal light intensities and no shadows, we can write

$$
i = \rho\,\mathbf n \cdot \mathbf s.
$$

The unknowns always appear together, so I combined them into one vector $\mathbf g = \rho\,\mathbf n$. Each new light gives one linear equation in the three components of $\mathbf g$.

$$
\begin{pmatrix}
i_1 \\ i_2 \\ i_3
\end{pmatrix}
=
\begin{pmatrix}
\mathbf s_1^{\mathsf{T}} \\
\mathbf s_2^{\mathsf{T}} \\
\mathbf s_3^{\mathsf{T}}
\end{pmatrix}
\mathbf g.
$$

Three linearly independent lighting directions are enough to solve this system. With eight lights in the simulation, I could use all eight rows in a least-squares fit. The length of the solution gives the albedo, and its direction gives the normal wherever the albedo is nonzero.

$$
\rho = \lVert \mathbf g \rVert,
\qquad
\mathbf n = \frac{\mathbf g}{\lVert \mathbf g \rVert}.
$$

To visualize the normals, I mapped their $x$, $y$, and $z$ components to red, green, and blue, scaling each from $[-1,1]$ to $[0,255]$. This is what a sphere looks like in that encoding.

![A reference sphere with a blue center, a green upper edge, and a red right edge in the normal map.](./20180714103738.jpg)

## Finding the light directions

The equations assume I know where each light is. A highlight on a glossy sphere gives me that information. Once I know the sphere's center and radius in the image, I can calculate the surface normal $\mathbf h$ at the highlight. Reflecting the viewing direction $\mathbf v$ about that normal gives the direction to the light.

$$
\mathbf s = 2(\mathbf h \cdot \mathbf v)\mathbf h - \mathbf v.
$$

I approximated the viewing direction as constant across the image, with $\mathbf v=(0,0,1)$. In the simulation I used a glossy sphere. For the physical setup, I found an inexpensive globe light bulb. It wasn't perfectly spherical, but it gave me a usable highlight.

![A bright highlight on the glossy calibration sphere in POV-Ray.](./20180712234956.png)
![A round white light bulb mounted in front of a cork background for calibration.](./20180812164824.jpg)

## Building the capture rig

I grouped three white NSSW157T LEDs together for each light source to get enough brightness. I placed the sources at equal distances from the object to keep their intensities similar, and far enough away that the rays reaching the object would be approximately parallel.

![An mbed LPC1114 controller wired to switch the lights.](./20180812164543.jpg)
![Three light sources facing the sample holder on the desk.](./20180813182845.jpg)

I used a Canon EOS 6D with an EF 40mm f/2.8 STM lens. A longer lens at a greater working distance would have brought the setup closer to orthographic projection, but 40 mm was the longest focal length I had.

A Python script ran the experiment. It sent serial commands to an mbed LPC1114 microcontroller that could switch up to eight lights, triggered the camera with `gphoto2`, and called `dcraw -4 -T` to convert the RAW files to linear TIFF images. The linear conversion mattered because the equations assume that doubling the incident light doubles the pixel value.

## Three photographs per object

I tried three lighting directions on four ABS prints and a stone. Each group below shows the object, its estimated normals, and its estimated albedo, in that order. The photographs of the objects include a coin for scale.

### Tapered block

![A tapered white block beside a coin for scale.](./20180813183139.jpg)
![Estimated surface normals of the tapered white block.](./20180813183152.jpg)
![Estimated albedo of the tapered white block.](./20180813183155.jpg)

### Ribbed cylinder

![A ribbed cylinder beside a coin for scale.](./20180813183104.jpg)
![Estimated surface normals of the ribbed cylinder.](./20180813183116.jpg)
![Estimated albedo of the ribbed cylinder.](./20180813183120.jpg)

### Head

![A printed head beside a coin for scale.](./20180813183218.jpg)
![Estimated surface normals of the printed head.](./20180813183228.jpg)
![Estimated albedo of the printed head.](./20180813183232.jpg)

### Animal figurine

![A four-legged animal figurine beside a coin for scale.](./20180813183245.jpg)
![Estimated surface normals of the four-legged animal figurine.](./20180813183256.jpg)
![Estimated albedo of the four-legged animal figurine.](./20180813183259.jpg)

### Stone

![A speckled gray stone beside a coin for scale.](./20180813183033.jpg)
![Estimated surface normals of the speckled gray stone.](./20180813183045.jpg)
![Estimated albedo of the speckled gray stone.](./20180813183049.jpg)

The ribbed cylinder is a useful check on the separation. The ribs stand out in the normal map, as expected, but faint bands also remain in the albedo. With only three lights, the system has just enough equations to fit the three unknowns. A shadow or a highlight can change the solution without leaving a residual to flag the problem.

## Code and sources

- [My Lambertian photometric stereo code on GitHub](https://github.com/elerac/Lambertian-PhotometricStereo)
- Original Japanese posts on [the simulation (July 14, 2018)](https://raccoon15.hatenablog.com/entry/2018/07/14/121630) and [the capture rig and experiments (August 13, 2018)](https://raccoon15.hatenablog.com/entry/2018/08/13/202523).
- Robert J. Woodham. *Photometric Method for Determining Surface Orientation from Multiple Images*. Optical Engineering, 19(1), 1980.
