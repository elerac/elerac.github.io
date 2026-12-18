---
title: Controlling a Canon EF Lens with an Arduino
description: I wired an Arduino Uno to a Canon EF 50mm f/1.8 II and sent two commands over SPI to move the focus ring back and forth without a camera body.
originalDate: "2018-09-22"
englishDate: "2026-12-18"
originalUrl: https://raccoon15.hatenablog.com/entry/2018/09/22/232827
cover: ./setup.jpg
kind: project
---

With the lens sitting on my desk, I could make the focus ring turn from one end of its range to the other by sending a single byte. A second byte brought it back. I used an Arduino Uno R3 in place of the camera body and four batteries to power the motor.

![The Canon lens wired to an Arduino Uno and a four-cell battery pack on my desk](./setup.jpg)

[Watch the focus ring move on YouTube](https://www.youtube.com/watch?v=IXMLRC09-JE)

**A note on the modification.** I drilled into the lens barrel and soldered wires directly to the circuit board. Modifying a lens can damage both the lens and the camera. If you try this, you do so at your own risk.

## Seven contacts, five wires

I used a Canon EF 50mm f/1.8 II. The camera normally sends commands through the gold contacts on the back of the lens to adjust focus and aperture. For this experiment I wanted to control focus.

![Canon EF 50mm f/1.8 II before modification](./lens.jpg)

Two of the seven contacts supply power to the motor. The other five supply power to the digital circuitry and carry the clock and data signals.

![Rear view of the contacts, from left to right D-GND, CLK, DLC, DCL, VDD, P-GND and VBAT](./contacts.jpg)

I only needed five wires. The motor ground (P-GND) and logic ground (D-GND) appeared to be connected inside my lens, so I used one wire for both. I also left DLC disconnected. That line carries data from the lens back to the camera, and my sketch only sends commands.

## Getting to the circuit board

I removed the screws beside the contacts and lifted off the rear cover to expose the board.

![Removing a screw next to the electrical contacts](./screws.jpg)

![The exposed circuit board and the rear cover beside the lens](./board.jpg)

To route the wires out of the barrel, I drilled a small hole near the focus mode switch, taking care to stop short of the components inside.

![Drilling into the side of the lens barrel near the switch](./barrel.jpg)

Lifting the ribbon cable revealed the solder joints where it met the board. I fed the five wires through the hole and soldered them to those same joints.

![The orange ribbon cable linking the contacts to the circuit board](./ribbon.jpg)

![Five wires routed through the barrel and soldered to the board](./wires.jpg)

Here is the lens after I put the rear cover back on.

![The reassembled lens with five wires emerging from the side](./modified-lens.jpg)

## Connecting the Arduino

I powered the motor from four 1.5 V cells in series. The Arduino supplied power to the logic circuit and sent commands over SPI.

| Lens contact | Connection in my setup |
| --- | --- |
| VBAT | 6 V battery pack, positive terminal |
| P-GND and D-GND | Battery pack negative terminal and Arduino GND |
| VDD | Arduino 5 V |
| CLK | Arduino pin 13 (SCK) |
| DCL | Arduino pin 11 (MOSI) |
| DLC | Left open |

![Circuit diagram showing the separate motor supply and the Arduino connections for logic power, clock and data](./circuit.jpg)

## Moving the focus ring

I picked two commands from the [EF-S protocol notes on Pick and Place](https://pickandplace.wordpress.com/2011/10/05/canon-ef-s-protocol-and-electronic-follow-focus/). The sketch alternates between `0x05` and `0x06`, waiting a second after each command. Here is the code I ran on the Uno.

```cpp
#include <SPI.h>

void SPIWrite(byte cmd) {
  SPI.transfer(cmd);
  delayMicroseconds(250);
}

void setup() {
  SPI.begin();
  SPI.setBitOrder(MSBFIRST);
  SPI.setDataMode(SPI_MODE3);
  SPI.setClockDivider(SPI_CLOCK_DIV128);
  delay(100);
}

void loop() {
  SPIWrite(0x05);  // Turn focus ring to AF min
  delay(1000);
  SPIWrite(0x06);  // Turn focus ring to AF max
  delay(1000);
}
```

The ring turned back and forth as the commands alternated. Since I left the return line disconnected, I checked the motion by watching the ring itself.

## References

- [Lens control notes (PDF)](http://web.media.mit.edu/~bandy/invariant/move_lens.pdf)
- [Canon EF-S Protocol and Electronic Follow Focus](https://pickandplace.wordpress.com/2011/10/05/canon-ef-s-protocol-and-electronic-follow-focus/), Pick and Place
