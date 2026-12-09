---
kind: 30023
d: 2026-12-09-every-device-and-where-it-stands
title: "Omamobile: 35 devices and where each one stands"
summary: "35 phones and tablets now have someone working on them: two you can use every day, six with most of their hardware in testing, ten in early work, fifteen ports in review and two at their first look. This week the Galaxy S20 FE got its device package and fingerprint unlock, and the Pixel 11 Pro XL booted our kernel."
t: [omamobile, omarchy, linux, mobilelinux, arch, hyprland, pixel]
status: published 2026-12-09 (nostr/events/2026-12-09-every-device-and-where-it-stands.json)
---

A week since the last update. 310 pull requests from 49 contributors are open across the two repositories, and 77 have merged since then. This time, the whole list: every device someone is working on, and where it stands today.

## Every device

35 phones and tablets in all. "Testing" means it works on a contributor's device but hasn't had the checks the Pixel 7 Pro gets. "In review" means the port is in a pull request and nothing of it has merged yet.

**Works, for daily use (2)**

- **Pixel 7 Pro.** The reference phone. Everything in the matrix works: calls, texts and mobile data, the cameras, fingerprint unlock, NFC, location and sleep with the modem up.
- **Pixel 9a.** Installs to its own slot and works: display, GPU, touch, Wi-Fi, Bluetooth, sound, sensors, the modem, NFC and sleep. Location, the cameras and fingerprint unlock are in testing.

**Most of the hardware up, in testing (6)**

- **Pixel 6 Pro.** Boots by itself, with Wi-Fi, sound, sensors, location, charging and haptics. The 120 Hz display and sleep are in testing.
- **Pixel 8 Pro.** The 120 Hz display, the GPU, touch, Bluetooth, haptics and the torch work. Sound, sensors and NFC are in testing, and its fingerprint stack is now merged.
- **Samsung Galaxy S20 FE.** Its device package merged this week, with fingerprint unlock (opt-in) and the shared packages its modem and sensors need. Display, GPU, sound, sensors, Wi-Fi, LTE data and the cameras are in testing, started from RAM.
- **OnePlus 13.** Display, GPU, touch, Wi-Fi, Bluetooth, sound, sensors and the modem, in testing. Its kernel is in the contributor's own tree.
- **Lenovo Tab M10 FHD Plus.** The first tablet. Display, touch, Wi-Fi, Bluetooth, charging and both speakers, now without static.
- **Pixel 4 XL.** Display, GPU, touch, Wi-Fi, sound, sensors and the cameras, in testing.

**Early work (10)**

- **Pixel 7**: GPU, Wi-Fi, Bluetooth, charging, haptics, location, sleep and fingerprint in testing.
- **Pixel 8a**: the GPU, touch and charging in testing; its display driver is in review.
- **Pixel 4**: display, GPU, touch and Wi-Fi in testing, started from RAM.
- **Pixel 11 Pro XL**: our kernel booted it from its own slot for the first time.
- **Pixel 7a**, **Pixel 6**, **Pixel 6a** and **Pixel Fold**: booting to a shell, with the display and more being brought up.
- **OnePlus 6** and **Xiaomi Mi 8**: started from RAM; the Mi 8's device package and install plan are in review.

**Ports in review (15)**

- **Pixel 10a**: nearly everything up on its owner's phone, sleep and the cameras included.
- **Pixel Tablet**, **Pixel 3a**, **Pixel 8**, **Pixel 9 Pro XL**, **Pixel 9 Pro Fold** and **Pixel 11 Pro**.
- **OnePlus 8T**, **OnePlus 7T Pro**, **OnePlus 7T** and **OnePlus 7 Pro**.
- **Motorola razr ultra 2025** and **Moto G Power (2020)**.
- **Samsung Galaxy Tab A7 Lite** and **Redmi Note 11**.

**First look (2)**

- **Pixel 10 Pro XL** and **Nothing Phone (1)**: the stock facts are recorded, and nothing has been written to the phone yet.

## Also this week

- **On-device AI, opt-in.** A llama.cpp build for the phone's CPU and a small local server for it are packaged, built only when you ask for them. No model ships with them.
- **The Pixel 7 Pro's power menu offers Log out,** and its charge guard reads the charge voltage in either unit a kernel reports it in.
- **The Pixel 8 Pro and 8a reconnect over USB** after a cable leaves them stuck.

The full list, cell by cell, is on [the devices page](https://github.com/derekross/omamobile/blob/main/docs/DEVICES.md).

Omamobile is an independent community project built on [Omarchy](https://omarchy.org). It is not an official Omarchy project.
