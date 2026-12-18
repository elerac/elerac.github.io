---
title: Measuring Light Transport with a Computer Monitor
description: I used a monitor as an array of 1,296 light sources and measured how each one contributed to an image of a tabletop scene.
englishDate: "2026-12-18"
cover: ./color.jpg
kind: project
---

I used a computer monitor to light a tabletop scene. The first few seconds of this video show the patterns I displayed while taking measurements. In the second half, I move the light across the scene using only the recorded data.

<figure>
  <video controls playsinline preload="none" width="1280" height="720" poster="/articles/light-transport-matrix/poster.jpg" src="/articles/light-transport-matrix/summary.mp4" aria-label="Measuring light transport and relighting the scene with moving white and colored stripes" aria-describedby="video-note">
    <a href="https://youtu.be/ukuN_gJ85UQ">Watch the experiment on YouTube</a>
  </video>
  <figcaption id="video-note">25 seconds · Silent · The opening sequence contains rapidly flashing patterns.</figcaption>
</figure>

Look at the white highlight on the small glass object in front. As the stripe of light turns from vertical to horizontal, the highlight changes shape. The inset in each image shows the lighting pattern.

![A vertical stripe of light produces a narrow highlight on the green glass object.](./stripe_ver.jpg)
![A horizontal stripe produces a curved highlight across the glass.](./stripe_hor.jpg)

I computed both images from the same set of measurements. The idea was to measure how light travels from each part of a monitor to each pixel of a camera. Once I had that information, I could change the pattern on the screen and predict the photograph without touching the camera.

## A monitor as a light source

I placed a color chart and glass objects next to an EIZO FlexScan EV2451 monitor. A FLIR BFS-U3-23S3C-C color camera looked across the table at the objects.

![The monitor displays a black and white pattern beside the tabletop scene. A small camera faces the glass objects and color chart.](./setup.jpg)

The monitor has 1920 × 1080 pixels. Treating every pixel as a separate light would have meant measuring more than two million sources. I grouped the pixels into 40 × 40 blocks, leaving a grid of 48 × 27 independently controlled lights. I used 480 × 300 images from the camera.

## What the matrix stores

Imagine turning on just one block of the monitor and photographing the scene. Stack the pixels of that photograph into a column. Repeat for every block, placing the columns side by side, and you have the **light transport matrix** $T$.

For one color channel, let $\mathbf p$ contain the brightness of every block on the monitor and let $\mathbf c$ contain the camera pixel values. Assuming a linear response, the image under a new lighting pattern is a weighted sum of those columns.

$$
\mathbf c = T\mathbf p.
$$

In this setup each channel has 144,000 camera samples and 1,296 light sources. That gives $T$ 144,000 rows and 1,296 columns. A column tells me what one light does to the entire image. A row tells me which lights contribute to one camera pixel.

## Measuring several lights at once

A single bright block on an otherwise black screen gives very little light. I used *multiplexed illumination* to turn on many blocks in each exposure. The black and white pattern in the setup photograph is one example. I generated random patterns at several spatial frequencies using the unstructured light method of Couture and colleagues.

For each exposure I saved both the pattern and the photograph. Stacking $N$ such pairs into two matrices gives

$$
\begin{aligned}
P &= [\,\mathbf p_1 \;\cdots\; \mathbf p_N\,], \\
C &= [\,\mathbf c_1 \;\cdots\; \mathbf c_N\,], \\
C &= TP.
\end{aligned}
$$

To separate the contributions of all 1,296 blocks, I need at least 1,296 exposures and a pattern matrix with full row rank. With those conditions met, I can estimate the transport matrix by least squares using the Moore–Penrose pseudoinverse $P^+$.

$$
\widehat T = CP^+.
$$

Multiplexing lets more light reach the camera in each exposure. The reduction in the number of measurements comes from grouping the monitor pixels into blocks.

## Relighting in color

I applied the new pattern separately to each color channel, then combined the three output images. Here I split the monitor into red, green, and blue strips. Notice how the colored light spreads across the wall while individual facets of the glass pick up distinct colors.

![Red, green, and blue bands on the monitor create a gradient on the wall and colored reflections on the glass.](./color.jpg)

## Which lights reach a single pixel?

I also wrote a viewer that lets me move the cursor over the photograph and inspect a row of the matrix. Reshaping that row into the layout of the monitor gives a map of the light sources that contribute to the selected pixel.

![The viewer shows the selected camera pixel on the left and its light transport map on the right. A broad green patch surrounds a compact bright spot.](./screenshot_visualize.jpg)

The map on the right shows two features at once. A broad, dim region is consistent with diffuse reflection from many parts of the screen. A bright, concentrated spot shows the much narrower range of directions contributing to a specular reflection.

## Trying it with the measured data

I shared a [smaller dataset](https://drive.google.com/drive/folders/17oZg4I74cP7B--5BiqbDZqM0fObCukN0?usp=sharing) with a 16 × 9 grid of lights to keep the download manageable. It has 144 sources and the same 480 × 300 camera resolution. The [GitHub repository](https://github.com/elerac/LightTransportMatrix-Acquisition) includes Python scripts for estimating the matrix, relighting the scene, and exploring individual pixels. You can also [watch the opening video on YouTube](https://youtu.be/ukuN_gJ85UQ).

## References

- Y. Y. Schechner, S. K. Nayar, and P. N. Belhumeur. *A Theory of Multiplexed Illumination*. ICCV, 2003.
- V. Couture, N. Martin, and S. Roy. [Unstructured Light Scanning to Overcome Interreflections](https://doi.org/10.1109/ICCV.2011.6126458). ICCV, 2011.
