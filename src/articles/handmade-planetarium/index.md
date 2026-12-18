---
title: Handmade Planetarium
description: In 2017, our astronomy club rebuilt the projector for our annual planetarium shows. I designed and built the electronics for the projector and its wireless controller.
originalDate: "2017-12-23"
englishDate: "2026-12-18"
cover: ./stars.jpg
kind: project
---

When I was an undergraduate, our astronomy club put on planetarium shows every year for the campus festival and other events. We built both the dome and the projector ourselves.

By 2017, the projector we’d inherited from earlier club members was showing its age. Getting it ready for a show meant connecting a tangle of wires, and the mechanism that turned the sky had stopped working. We decided to rebuild it. I designed and built the electronics for the projector and its wireless controller.

![Club members gathered around the entrance to the dome, with the fabric spread across the floor in front of the blackboard](./classroom.jpg)

## Making room for the sky

The dome we’d made the year before was inflatable, so we could set it up in a lecture hall. In the photograph above, it’s the crumpled pile of black fabric in front of the blackboard.

Here’s what it looked like with air in it.

![The inflated black dome and its white entrance beneath the fluorescent lights of the lecture hall](./dome.jpg)

![Two club members adjusting the projector by lamplight inside the dome](./rehearsal.jpg)

Inside, the projector stood in the middle of the floor. At either end of its tilted shaft was a globe full of tiny holes. Earlier generations of club members had made those globes, choosing the size of each hole according to how bright the corresponding star should be. We kept both of them.

## Getting the stars to move again

A small light bulb sits inside each globe. The filament has to be tiny. Seen through a pinhole, a big filament would spread each star out into a fuzzy patch on the dome.

![A tiny bulb glowing on the workbench with the projector electronics behind it](./filament.jpg)

We used a quiet motor and a set of gears to turn the globes. One small detail is hidden inside the shaft. It’s hollow, so the wires that power the bulbs can run right through the middle without getting wound up as the sky turns.

![An exposed bulb glowing at the end of the projector shaft on the workbench](./bulb.jpg)
![The gears that transfer the motion of the motor to the shaft](./gears.jpg)

## Four knobs in the dark

![The projector and controller boards side by side on the workbench, with the bulb and RGB LED lit](./bench-test.jpg)

Here’s an early test of the electronics on my desk. On the left, I connected the projector board to a motor, a small bulb, and an RGB LED. On the right is the controller, with the four knobs still loose on the desk.

Look closely at the gap between the two boards. There’s no wire running from one to the other. I used a radio link so we could set up the projector without having to run a cable across the floor of the dome.

![The wireless controller with four black knobs, toggle switches, and two indicator lights](./controller.jpg)
![Inside the controller, wires run from the front panel to a battery pack, a microcontroller, and a radio module](./controller-inside.jpg)

There’s still a fair amount of wiring, as you can see when you lift the lid. The difference is that it stays inside the box. The little green light on the panel tells you when the controller and projector are connected.

The first knob controls how fast the stars move. The next two adjust the brightness of the bulbs inside the star globes, and the last one dims the lights in the dome.

![The projector circuit board with the radio module at the upper right and a heat sink along the front edge](./projector-board.jpg)
![The same board mounted on the projector base with its power cable plugged in](./projector-base.jpg)

At the other end of the radio link was the board I built for the projector. Those tiny bulbs drew quite a bit of current. The black fins along the front of the board helped carry heat away from the circuits that dimmed them.

![A hand on the controls with the two star globes in the background](./projector.jpg)

## Borrowing a sunset

We also wanted to bring a little twilight into the dome. We had three full-color lights to work with, one pointing east, one west, and one straight up. The question was how to mix the colors as the sun went down.

![Sampling the color of the western sky in Stellarium on my laptop](./twilight.jpg)

I let the sun set on my laptop. I recorded a sunset in Stellarium, a program that simulates the night sky, and wrote a little program to read the red, green, and blue values of the western sky from each frame. That gave me a sequence of colors I could play back on the lights.

## Inside the dome

The bright object on the left is one of the star globes. Each point of light on the fabric of the dome is the projection of a single pinhole. As the motor turns the globe, the whole field of stars moves with it.

![The glowing pinhole globe at left and a field of stars projected across the inside of the dome](./stars.jpg)

![Numbered tickets for the club’s planetarium shows](./tickets.jpg)
![The club’s handwritten show schedule](./schedule.jpg)

*Adapted from my 2017 Mbed notebook, the club’s rehearsal and festival photographs, and my notes on rebuilding the projector.*
