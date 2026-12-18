---
title: Measuring and Rendering Subsurface Scattering in Wax
description: I photographed a laser spot on a block of wax, fitted a dipole model to the glow around it, and used the measurements to render wax in Mitsuba.
originalDate: "2019-10-21"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2019/10/21/123447
cover: ./laser.jpg
kind: project
---

When I aimed a red laser at a block of wax, almost the entire block lit up. Light entered through a tiny spot, scattered inside the wax, and emerged across a much larger area. This is **subsurface scattering**. It also gives materials like marble, skin, and milk much of their distinctive appearance.

![A narrow red beam illuminates one side of a block of wax, producing a glow visible through the top.](./laser.jpg "A block of wax illuminated by a red laser.")

I wanted to see how much of that appearance I could capture by measuring the glow around a single spot. I started with a photograph and ended up with two numbers I could use in a renderer.

## Photographing the glow

I positioned the laser perpendicular to the surface of the wax and photographed it with a Canon EOS 6D and an SMC Takumar 90 mm f/2.8 lens. The center of the spot was much brighter than the outer edges of the glow, so I used HDR photography to capture both.

![The camera, laser, and wax sample arranged for the measurement.](./setup.jpg "The measurement setup.")

For each pixel, I needed two quantities. How far was it from the center of the laser spot? And what fraction of the incident light was coming back out per unit area there?

The first was easy. I measured the width of the wax with a ruler (6.9 cm) and used its width in the image to convert pixel distances to millimeters.

For the second, I needed a reference. Ideally, I would have used a calibrated diffuse reflector with a reflectance above 99%. I didn't have one, so I printed a square of known size on a sheet of copy paper.

![A small laser spot inside the square printed on copy paper.](./paper.jpg)
![The same laser produces a broad halo on the face of the wax.](./wax.jpg)

I modeled the pixel value $p_i$ at distance $r_i$ from the spot as

$$
p_i = K \Phi R_d(r_i),
$$

where $\Phi$ is the radiant flux of the laser, $K$ is a scale factor, and $R_d$ is the radial reflectance profile I wanted to measure.

I could estimate the product $K\Phi$ without measuring either quantity separately. The printed square gave me the area $a$ covered by one pixel on the paper. I summed the pixel values $q_j$ in the reference image and multiplied by that area.

$$
K\Phi \approx a \sum_j q_j,
\qquad
R_d(r_i) \approx \frac{p_i}{a \sum_j q_j}.
$$

Using copy paper made this a rough calibration. Any error in the assumed reflectance of the paper affects the scale of the entire profile.

## Fitting a dipole model

A full description of subsurface scattering would tell us how light arriving at one point from one direction leaves at another point in another direction. The function that relates these quantities is called the bidirectional scattering surface reflectance distribution function (BSSRDF). Sampling all eight dimensions directly would be expensive.

I used the dipole model of Jensen and colleagues to simplify the problem. It approximates multiple scattering in a thick, homogeneous material with a flat surface. Under these assumptions, the spatial part of the model depends only on the distance $r$ between the entry and exit points.

The model represents the spread of light using two sources, one inside the material and a virtual one outside. For each source at distance $z$ from the surface, let $d = \sqrt{r^2+z^2}$. Its contribution to the profile takes the form

$$
D(r,z) = z \left(\sigma_{tr} + \frac{1}{d}\right)
\frac{e^{-\sigma_{tr}d}}{d^2}.
$$

Combining the two contributions gives

$$
R_d(r) = \frac{\alpha'}{4\pi}
\big[D(r,z_r) + D(r,z_v)\big].
$$

Here $\alpha'$ is the reduced albedo and $\sigma_{tr}$ controls how quickly light attenuates. The reduced scattering coefficient $\sigma_s'$ and absorption coefficient $\sigma_a$ determine both quantities.

$$
\begin{aligned}
\sigma_s' &= (1-g)\sigma_s, \\
\sigma_t' &= \sigma_s' + \sigma_a, \\
\alpha' &= \sigma_s'/\sigma_t', \\
\sigma_{tr} &= \sqrt{3\sigma_a\sigma_t'}.
\end{aligned}
$$

The real source sits at depth $z_r = 1/\sigma_t'$. The virtual source distance $z_v$ accounts for light reflected back into the material at the boundary.

$$
\begin{aligned}
z_v &= z_r \left(1 + \frac{4}{3}\frac{1+F_{dr}}{1-F_{dr}}\right), \\
F_{dr} &\approx -\frac{1.440}{\eta^2} + \frac{0.710}{\eta} + 0.668 + 0.0636\eta.
\end{aligned}
$$

I assumed isotropic scattering ($g=0$) and fixed the relative refractive index at $\eta=1.3$. That left two coefficients to estimate by nonlinear fitting.

![Measured reflectance versus distance on a logarithmic vertical scale. The black curve follows the green samples used for fitting. Blue samples at both ends were excluded.](./fit.png "Measured reflectance and the fitted dipole profile.")

The sharp spike within the first millimeter stood out. I suspect the camera picked up some light reflected directly from the surface there. Farther out, the model followed the measured falloff closely.

The fit gave me a **reduced scattering coefficient** of $0.112\,\mathrm{mm}^{-1}$ and an **absorption coefficient** of $0.00711\,\mathrm{mm}^{-1}$. I measured these with a red laser, so the experiment tells us how the wax scatters red light. It doesn't capture how the coefficients vary across the visible spectrum.

## Rendering the wax

I rendered the same cube twice in Mitsuba. With diffuse reflection, each face has a nearly uniform tone. With the measured dipole model, the contrast between faces drops and the edges become darker than the centers of the faces.

![Diffuse reflection gives the cube three sharply separated, flat tones.](./diffuse.png "Diffuse reflection only.")
![With subsurface scattering, the cube has soft gradients across its faces.](./dipole.png "Subsurface scattering.")

I then tried the same material on stacked blocks in a sunlit room and on a dragon. The dragon's thin horns and curved body make it easier to see how the glow changes with the shape.

![Two rendered wax blocks on a wooden table near a bright window.](./scene-a.png "Wax blocks in sunlight.")

![A glossy translucent dragon rendered against a checkerboard.](./scene-b.png "The same material on a dragon.")

## References

- H. W. Jensen, S. R. Marschner, M. Levoy, and P. Hanrahan. *A Practical Model for Subsurface Light Transport*. SIGGRAPH, 2001.
- Y. Mukaigawa. *Measurement and Modeling of Reflection and Scattering*. IPSJ SIG Technical Report, CVIM 172-35, 2010 (in Japanese).
- memoRANDOM. [Bidirectional Scattering Surface Reflectance Distribution Function](https://rayspace.xyz/CG/contents/BSSRDF/) (in Japanese).
