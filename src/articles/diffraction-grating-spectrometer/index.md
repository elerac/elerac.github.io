---
title: Building a Simple Diffraction Grating Spectrometer
description: I taped a diffraction grating to a camera lens and used two utility knife blades to make a slit. The resulting photographs reveal how halogen and fluorescent lamps differ.
originalDate: "2019-02-20"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2019/02/20/004931
cover: ./fluorescent.png
kind: project
---

The thin blue line on the left of this photograph is an image of a slit about as wide as a sheet of paper is thick. The bright green and red lines are images of the very same slit, each formed by a different wavelength of light from a fluorescent lamp.

![Fluorescent lamp spectrum with a narrow blue line on the left, bright green lines near the center and a red line on the right](./fluorescent.png)

## Comparing the two lamps

Here is what I saw when I photographed a **halogen lamp**. The colors form a continuous band from blue through green to red.

![Halogen lamp spectrum showing a continuous band of color across the frame](./halogen.png)

Look back at the **fluorescent lamp** spectrum, just to the right of the bright green region. You can pick out two fine yellow lines side by side. In the halogen photograph, the same part of the spectrum blends into a broad band of color.

The fluorescent lamp also produces a faint background of color between the bright lines. The photographs show where the light is concentrated, but assigning wavelengths to individual lines would require calibrating the camera's pixel positions against known wavelengths.

## Turning a camera into a spectrometer

I placed a narrow slit between the lamp and the camera and mounted a transmission diffraction grating in front of the lens. The grating bends light by an angle that depends on its wavelength. The camera therefore sees a series of images of the slit spread out across the frame.

![Light travels from the lamp through an off-axis slit to a grating in front of the camera. Red and blue light appear to come from different positions.](./optical-layout.png)

For the grating, I used [holographic diffraction grating film from Edmund Optics](https://www.edmundoptics.jp/f/Holographic-Diffraction-Grating-Film/11661/) with 500 lines per millimeter. I taped the film to a step-up ring and screwed the ring onto the lens.

![Diffraction grating film held against a step-up ring with strips of yellow tape](./grating.jpg)

## Setting the slit width

The width of the slit matters because two nearby wavelengths produce slightly displaced images of it. If the slit is too wide, the images overlap and the two lines merge.

I made the slit from the edges of two utility knife blades. To set the gap, I used a sheet of ordinary copy paper as a spacer. That gave me a slit roughly 0.10 mm wide, based on the thickness of the paper.
