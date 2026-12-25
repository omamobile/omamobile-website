---
kind: 30023
d: 2026-11-28-device-updates
title: "Omamobile: device updates"
summary: "Two weeks of device work: the Pixel 7 Pro sleeps with its modem up again and turns its screen cleanly, the Pixel 9a gets sleep and location, the Pixel 8 Pro gets Bluetooth, haptics and the torch, the Pixel 7 gets its sound and sensors, and a first tablet arrives."
t: [omamobile, omarchy, linux, mobilelinux, arch, hyprland, pixel]
status: published 2026-11-28 (nostr/events/2026-11-28-device-updates.json)
---

It's been two weeks since the last device news. Here is where the phones are.

## Pixel 7 Pro

The 7 Pro sleeps with its modem up again, by default, and a call or a text still wakes it. Mobile data comes back by itself after the network drops it during a sleep.

Two fixes for turning the screen land on the development channel with the next update:

- **The lock screen follows a turn.** Lock the phone on its side and turn it back upright, and the lock screen used to come back squeezed and small. Now it is drawn at the right size.
- **No black screen after a turn.** Since Omarchy 4.5, the wallpaper went black for about a second after every turn while it was redrawn at the new size. Now the old wallpaper stays on screen until the new one is ready.

## Pixel 9a

- **Sleep works,** as an option you turn on, and a double tap wakes the phone.
- **Location:** Omarchy's Location switch gets fixes from GPS, Galileo, BeiDou and GLONASS through the modem. It's in testing until the package ships.
- Calls, texts and mobile data stay an option you turn on.

## Pixel 8 Pro

Bluetooth (pairing and audio), haptics and the torch now work, next to the 120 Hz display, the GPU, touch and storage. The phone also gets a Battery page with a charge limit, and a thermal guard that caps the CPU clocks when it runs hot. The speakers and a microphone work in testing.

## Pixel 7

The Pixel 7's device package now starts its audio and sensor processor as the 7 Pro's does, for the speakers and the sensors, and sets up the torch. Wi-Fi, Bluetooth, the GPU, haptics, location and charging work by hand. All of it is in testing.

## Pixel 8a and Pixel 6 Pro

The Pixel 8a renders its session on the GPU, unlocks by touch, and reads its battery and charges, all in testing. On the Pixel 6 Pro the speakers play through their protection firmware with the phone's own calibration, and charging and haptics work.

## A first tablet

The Lenovo Tab M10 FHD Plus is the first tablet and the first MediaTek device. Early work has its display, touch, Wi-Fi, Bluetooth, battery, charging and speakers up, all in testing.

The full list, cell by cell, is on [the devices page](https://github.com/derekross/omamobile/blob/main/docs/DEVICES.md).

Omamobile is an independent community project built on [Omarchy](https://omarchy.org). It is not an official Omarchy project.
