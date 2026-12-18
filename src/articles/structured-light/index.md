---
title: 3D Scanning with Structured Light
description: I projected 22 black-and-white patterns onto a paper cup and a calibration cube, then reconstructed their surfaces from photographs taken with one camera.
originalDate: "2019-05-10"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2019/05/10/122302
cover: ./setup.jpg
kind: project
---

Pick a point halfway down the side of a plain white paper cup. If I show you a photo of the cup from a different angle, could you find the same point again?

That’s the problem with using a stereo pair of cameras to measure a smooth, featureless surface. Once you find the same point in both views, you can triangulate its position. On a white cup, though, one patch looks much like the next.

I replaced one of the cameras with a projector and gave the cup some temporary stripes.

![Vertical stripes of light falling across an upside-down paper cup, with a camera aimed at it from a tripod](./setup.jpg "The camera and projector during a scan.")

## Giving each column a code

Imagine turning on a single projector pixel and taking a photo to see where the spot lands. Repeat this for every pixel and you have a map from the projector to the camera. You’d also be there for quite a while.

I only needed to know which **column** of the projector illuminated each point. A column defines a plane of light. A camera pixel defines a ray. Where that ray crosses the plane is the 3D point I’m looking for.

![A projector casts a sequence of striped patterns onto a sphere, and a camera views the distorted stripes from the side](./pattern.png "Each camera pixel records a sequence of light and dark values.")

To identify many columns at once, I assigned each column a binary number using Gray code. Adjacent columns differ by just one bit. Each projected image shows one bit of the code across all columns, with white for 1 and black for 0.

For example, ten patterns can distinguish $2^{10}=1024$ columns. I can also project the inverse of each pattern and compare the two photos at each camera pixel. Whichever photo is brighter tells me the bit, even when some parts of the object reflect much more light than others.

For these scans I projected **eleven patterns and their eleven inverses**. Decoding the sequence gave me a projector column $X_p$ for each camera pixel $(X_c,Y_c)$ where I could read the stripes.

## From a column to a 3D point

Calibration gives me two projection matrices in the same world coordinate system. The camera matrix $C$ has three rows. For the projector I keep just the two rows needed to compute its horizontal coordinate, forming the matrix $P$.

For a point $V=(X,Y,Z)^\mathsf{T}$, let $\tilde V=(X,Y,Z,1)^\mathsf{T}$ be its homogeneous coordinates. The two projections have separate scale factors $h_c$ and $h_p$.

$$
\begin{aligned}
h_c \begin{pmatrix} X_c \\ Y_c \\ 1 \end{pmatrix}
&= C\tilde V, \\[6pt]
h_p \begin{pmatrix} X_p \\ 1 \end{pmatrix}
&= P\tilde V.
\end{aligned}
$$

The last row of each projection gives its scale factor. Substituting those rows into the other equations leaves three linear equations for $X$, $Y$, and $Z$.

To write them compactly, let $c_i$ and $p_i$ denote the first three entries of row $i$ of each matrix, written as row vectors. The fourth entries are $C_{i4}$ and $P_{i4}$. Then

$$
\begin{aligned}
Q &= \begin{pmatrix}
c_1-X_c c_3 \\
c_2-Y_c c_3 \\
p_1-X_p p_2
\end{pmatrix}, \\[6pt]
F &= \begin{pmatrix}
X_c C_{34}-C_{14} \\
Y_c C_{34}-C_{24} \\
X_p P_{24}-P_{14}
\end{pmatrix}.
\end{aligned}
$$

I solve $QV=F$ at each decoded camera pixel. When $Q$ is invertible, the solution is $V=Q^{-1}F$.

## The scans

The taper of the cup is easy to see in the reconstruction. The scan also shows where the measurements run out along the right edge.

![An inverted white paper cup on a dark surface](./cup.jpg "Paper cup.")
![Reconstructed surface with a tapered wall and an open seam at the right](./cup-scan.png "Reconstructed cup.")

I also scanned the box I used for calibration. Here the three flat faces meet at sharp angles, and you can still make out the marks along the edges.

![A white cube with small black markings along its edges](./box.jpg "Calibration cube.")
![A 3D view of the top and two sides of the cube](./box-scan.png "Reconstructed cube.")

[Watch the 3D scanning results on YouTube](https://www.youtube.com/watch?v=gjwnfe1Qq4c)
