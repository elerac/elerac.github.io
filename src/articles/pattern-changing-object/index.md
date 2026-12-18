---
title: Four Patterns in One 3D Print
description: A single 3D-printed panel shows a cross, a triangle, a heart, or a circle depending on where you stand.
englishDate: "2026-12-18"
cover: ../../../images/pattern_change_3d_print.jpg
kind: project
---

These are four photographs of the same object. Look at the edge of the wooden shelf. In the top two pictures you can see underneath it. In the bottom two you can see its upper surface.

![A square panel photographed from four angles, showing a cross, a triangle, a heart, and a circle](../../../images/pattern_change_3d_print.jpg)

I printed the panel in one piece using three materials: clear, black, and white. Each of the 400 dots is a tiny clear lens with four patches on its curved back, one for each picture.

## How one lens works

Imagine looking through the lens from the upper left. Follow the green lines and you’ll see where your view lands, on the lower right of the lens. Move to the other side and you’ll see the opposite patch instead.

![Cross section of a lens. Green rays connect the viewer on the left to the patch on the right, and red rays connect the viewer on the right to the patch on the left.](./principle.jpg "A slice through one lens showing two of the four viewing directions. The colors trace the light paths. The printed patches are black or white.")

The same thing happens across the whole panel. From any one of the four directions, you see one patch through each lens. Together, those 20 rows of 20 dots form a picture.

## Following a single dot

Here are the four patterns I used to generate the 3D model, in the same order as the photographs. The orange rings mark the same lens in each view.

![Four dot grids with the fourth row, tenth column marked in orange. The marked dot is bright in the triangle and circle and dark in the cross and heart.](./patterns.png "The four 20 × 20 patterns used for the print.")

In the triangle, the marked dot sits just below the tip. In the circle, it’s part of the upper arc. In the other two views it goes dark. The heart has a little dip there, and the arms of the cross are still far apart.

So that lens needs two white patches and two black ones. The four lenses in the middle of the panel are different. They form the intersection of the cross but sit inside the empty outlines of the other three shapes. Each needs just one white patch.

With four patches that can each be black or white, there are only **16 possible combinations**. To build the model, I worked through the grid one position at a time, using the four pictures to tell me which combination to print.

[View the 3D model on Thingiverse](https://www.thingiverse.com/thing:6283379)
