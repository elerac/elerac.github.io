---
title: Changing Depth of Field with a Focal Stack
description: I combined twenty photographs of a garden to simulate apertures from f/5.6 to f/1.0. At f/1.0, the background blurs more than my f/1.8 lens allows.
originalDate: "2018-11-06"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2018/11/06/144710
cover: ./f10.jpg
kind: project
---

My 50 mm lens opens up to f/1.8. I wanted to see what the same garden would look like at f/1.0.

I took twenty photographs at f/1.8, moving the focus from infinity to the closest distance the lens would allow. Compare the original frame at f/1.8 with the **simulated f/1.0** image. Look at the stones behind the plant on the left. The extra blur comes from other frames in the same sequence.

![An original frame with the foreground plant in focus and a gravel path behind it](./input.jpg "Original frame at f/1.8.")
![The composite with more blur on the garden path](./f10.jpg "Simulated f/1.0.")

## From focus stacking to aperture control

A sequence of photos taken at different focus distances is called a *focal stack*. The usual reason to take one is to get everything in focus. Pick the sharpest parts of each photo and put them together, and you get an image like this.

![The all-in-focus composite showing detail in both the foreground foliage and the gravel](./all-in-focus.jpg "All twenty frames combined for maximum depth of field.")

But the stack also contains plenty of out-of-focus detail. At any given point in the garden, I can look through the stack for the amount of blur I want. This lets me adjust the depth of field, the range of distances that appear sharp, after taking the photos.

For example, here’s a **simulated f/5.6**. You can make out more of the path than in the original f/1.8 frame, though it’s still a little soft.

![The f/5.6 composite with less background blur than the original exposure](./f56.jpg "Simulated f/5.6.")

## Capturing the stack

I used a Canon EOS 6D and the EF 50mm f/1.8 II that I’d [modified to control focus with an Arduino](/articles/ef-lens-control.html). I chose the garden because there’s texture almost everywhere. The leaves and gravel give me lots of edges to tell when something comes into focus.

![The camera set up to photograph the garden at twenty focus distances](./setup.jpg "The camera and focus controller.")

## Finding the right frame for each pixel

I followed the approach in *Focal Stack Compositing for Depth of Field Control*, a 2012 Stanford Computer Graphics Laboratory technical report by D. E. Jacobs, J. Baek, and M. Levoy.

![The focal stack and depth map give a blur estimate for each frame. Comparing these estimates with the requested blur determines which pixels go into the composite.](./pipeline.jpg "From the focal stack to a composite image.")

### Estimating depth

An edge usually looks strongest in the frame where it’s in focus. At a sharp edge, the Laplacian filter gives a large positive or negative value. At each pixel, I look for the frame with the largest absolute value and use its focus distance as an estimate of the distance to that part of the scene.

Here’s the resulting depth map. Dark pixels are close to the camera and light pixels are farther away. The estimate went wrong on the sunlit stones where the highlights clipped. Once a patch turns solid white, there’s no texture left to tell which frame is sharpest.

![Estimated depth map with the nearby plant in dark gray and errors on the sunlit stones](./depth.jpg "Estimated depth. Darker pixels are closer to the camera.")

### Estimating blur

Suppose the lens has focal length $f$ and is focused at a distance $Z$. The thin lens equation gives the distance $S$ from the lens to the sensor.

$$
\frac{1}{f} = \frac{1}{S} + \frac{1}{Z}.
$$

For a point in the garden at estimated depth $\hat Z$, I use the same equation to find $\hat S$, the sensor distance that would bring that point into focus. With the sensor at $S$ instead, the light spreads into a disk of radius

$$
|C| = \frac{f}{2N} \left|1 - \frac{S}{\hat S}\right|,
$$

where $N$ is the f-number. When $S = \hat S$, the radius is zero. As the aperture opens and $N$ gets smaller, the disk grows for points away from the plane of focus.

### Choosing the pixels

I calculate this radius for every pixel in each of the twenty frames. Then I repeat the calculation for the focus distance and f-number I want to simulate. For each output pixel, I choose the frame whose blur radius comes closest to the requested one.

For the all-in-focus image I simply request zero blur everywhere. For the f/1.0 image, a frame focused at a different distance can supply more background blur than the frame focused on the plant. The limit is what’s in the stack. If none of the twenty frames has quite the blur I want at a given pixel, I have to settle for the closest match.
