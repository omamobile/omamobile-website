---
kind: 30023
d: 2026-12-02-new-phones-are-arriving
title: "Omamobile: new phones are arriving"
summary: "Five days, three new phones: the Pixel 10a, the Galaxy S20 FE and the Motorola razr ultra 2025 arrive as contributor ports, next to the OnePlus 8T and the Pixel 3a. The Pixel 9a now sleeps by default, the Pixel 8a gets its display driver, and a hotspot, tethering, eSIM and 5G are in review for the Pixel 7 Pro."
t: [omamobile, omarchy, linux, mobilelinux, arch, hyprland, pixel]
status: published 2026-12-02 (nostr/events/2026-12-02-new-phones-are-arriving.json)
---

Five days since the last update, and the list of phones has grown faster than in any week before. 278 pull requests from 44 contributors are open right now. Here is what's in them, and what has landed.

## New phones

All of these run on their owners' phones today and are in review. Nothing here is in a release yet.

- **Pixel 10a.** The newest phone so far. On its owner's 10a: the display at 120 Hz, the GPU, touch, Wi-Fi up to 6 GHz, both speakers and the microphones, the sensors, all three cameras with autofocus, a fingerprint that unlocks, NFC, the torch and charging. It sleeps, too: 364 sleeps on one boot, every one clean. Mobile data works on the eSIM after a start by hand.
- **Samsung Galaxy S20 FE.** The first Samsung phone. Sound, sensors, Wi-Fi, Bluetooth, the torch, fingerprint unlock, USB-C host mode and LTE data work on its owner's phone, started from RAM.
- **Motorola razr ultra 2025.** A flip phone with two screens, and both of them work, with both touchscreens, the GPU, Wi-Fi, the battery and charging. It is early work, started from RAM, with stock Android left in place.
- **OnePlus 8T.** It boots by itself into the Omarchy shell on the GPU, with touch, Wi-Fi, both speakers, the microphone, haptics, charging, the sensors and auto-rotate.
- **Pixel 3a.** The oldest Pixel so far has its first port in review.

## Pixel 9a

**Sleep is on by default.** Until now it was an option you turned on. A double tap still wakes the phone.

## Pixel 8a

The 8a's display driver is in review: the session drawn by the display hardware at up to 120 Hz, with brightness. Its Wi-Fi firmware now comes out of your own factory image with the project's tool, and Bluetooth gets the phone's own address.

## On every phone

- **The power card's three profiles now set the CPU limits,** so Power Saver saves power.
- **Mobile data turns on and off without a password.**
- **A Bluetooth device you disconnect stays disconnected.**
- **The bar keeps clear of a camera hole in the corner.**
- **A lock screen stranded by a shell crash comes back** by itself.
- A Russian layout for the terminal keyboard, and the radio backup tool now runs on macOS.

## In review for the Pixel 7 Pro

A Wi-Fi hotspot tile, USB and Bluetooth tethering, the eSIM when the SIM tray is empty, 5G, Japanese input, and the torch from a held power key. None of it is merged yet. We are reviewing 63 pull requests this round.

The full list, cell by cell, is on [the devices page](https://github.com/derekross/omamobile/blob/main/docs/DEVICES.md).

Omamobile is an independent community project built on [Omarchy](https://omarchy.org). It is not an official Omarchy project.
