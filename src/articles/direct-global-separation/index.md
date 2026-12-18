---
title: Separating Direct and Global Illumination
description: I projected a moving checkerboard onto a paper sculpture to see how light bouncing between its folds colored a whiteboard behind it.
originalDate: "2018-06-02"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2018/06/02/191915
cover: ./scene.jpg
kind: project
---

Look just to the right of the paper sculpture. There’s a faint green patch on the whiteboard. I wanted to see how much of the light in this photograph had bounced off something else before reaching the surface I was looking at.

![A colorful paper polyhedron casting a shadow on a whiteboard, with a green tint beside the shadow](./scene.jpg "The scene under uniform illumination.")

I made the polyhedron from colored construction paper and set it on an orange shelf in front of a whiteboard. The deep folds gave light plenty of chances to bounce from one color to another.

## Moving a checkerboard across the scene

I tried a [method by Nayar and colleagues](https://www.cs.columbia.edu/CAVE/projects/separation/) that uses a projector to separate two contributions to the image. The **direct component** comes from light traveling straight from the projector to the point we see. The **global component** includes light that reaches that point by way of other parts of the scene.

![A fine checkerboard projected over the paper sculpture, orange shelf, and whiteboard](./setup.jpg "One of the thirty projected patterns.")

The trick is to move a fine checkerboard across the scene. As a white square gives way to a black one, the direct illumination at a point drops sharply. Light bouncing in from a wide area changes much less, since roughly half of that area stays lit. Comparing the brightest and darkest values at each pixel lets us estimate the two contributions.

I made the squares eight projector pixels on a side and shifted the pattern three pixels at a time. I projected thirty patterns at the projector’s native resolution of 1280 × 800. I photographed each one with a Canon EOS 6D and an EF 40mm f/2.8 STM lens at ISO 100, f/8, and 1/128 s.

## Where the green came from

![The directly lit faces of the polyhedron against a board with no green patch](./direct.jpg "Direct illumination.")
![The recessed faces and a green patch on the whiteboard illuminated by reflected light](./global.jpg "Global illumination.")

The green patch disappears from the direct image and stands out in the global one. My guess is that light reflected off the board or another nearby surface, picked up color from the paper, then bounced back onto the board.

Look inside the folds, too. Some of the brightest parts of the global image are tucked away in those recesses. The faces of the paper point toward one another there, so each face lights up its neighbors.

One spot in the result is misleading. The bright reflection on the whiteboard above and to the right of the sculpture saturated the camera. Once the pixel values clipped, I couldn’t recover the difference between the bright and dark exposures there.

## Reference

S. K. Nayar, G. Krishnan, M. D. Grossberg, and R. Raskar. *Fast Separation of Direct and Global Components of a Scene Using High Frequency Illumination*. ACM SIGGRAPH, 2006, pp. 935–944.
