---
title: "Audible on Mac: the iPad app, the browser and a native app"
heading: "How to listen to Audible on a Mac"
description: "Compare three ways to play Audible on a Mac: the iPad app from the App Store, the web player, and Unabridged, a free native app with offline listening."
summary: "The iPad app, the web player and a native app compared."
order: 3
published: 2026-12-30
updated: 2026-12-30
---

You can play Audible books on a Mac with Audible's iPad app, its web player, or Unabridged, a free and open source Mac app that we make. Which of them you can use depends on whether your Mac has Apple silicon or an Intel chip.

| | Audible's iPad app | Web player | Unabridged |
|---|---|---|---|
| Apple silicon Macs | Yes | Yes | Yes, macOS 14 or later |
| Intel Macs | No | Yes | No |
| Works offline | Yes | No | Yes |
| Made for the Mac | No, made for iPad | Runs in a browser | Yes |

To check your chip, open the Apple menu and choose **About This Mac**. M1, M2 and later are Apple silicon.

## Audible's app from the App Store

On Macs with Apple silicon, you can install [Audible's iPad app](https://apps.apple.com/us/app/id379693831). Search the App Store for Audible, and look under **iPhone & iPad Apps** if you don't see it.

This is the official choice, and it can download books for offline listening. It's an iPad app in a window, so it doesn't behave like other Mac apps.

## The web player

Sign in at [audible.com](https://www.audible.com), or your own country's Audible site, and play from your library. It works in the browser on any Mac, including Intel ones, but you need to be online.

## A native Mac app

[Unabridged](/) is made for the desktop and plays the Audible library you already have. You can:

- stream books, or download them to listen offline
- keep your place in step with your phone
- keep a mini player floating above your work
- see the chapter in Control Center, and your book's cover and progress in the Dock
- [read along](/guides/audible-read-along/) as the narrator speaks
- connect an [Audiobookshelf server](/guides/audiobookshelf-desktop-app/) or play your own [MP3 and M4B files](/guides/play-m4b-audiobooks/) beside your Audible books

### Install Unabridged on a Mac

With [Homebrew](https://brew.sh), paste this into Terminal:

```sh
brew install --cask hk-vk/tap/unabridged
```

Without Homebrew:

```sh
curl -fsSL https://github.com/hk-vk/unabridged/releases/latest/download/install.sh | sh
```

You can also download the zip from [GitHub releases](https://github.com/hk-vk/unabridged/releases/latest). The app isn't notarized by Apple, so macOS stops a downloaded copy the first time. Go to **System Settings → Privacy & Security** and choose **Open Anyway**.

## What to know first

Unabridged is unofficial. It isn't made or supported by Audible, so a change on Audible's side can break something until we update the app. Some titles, such as certain Dolby Atmos releases, use a kind of protection it doesn't support. Play those in Audible's own app.

## Which one should you use?

- **You have an Intel Mac:** use the web player.
- **You want the official app:** use the iPad app.
- **You want an app that feels at home on a Mac, or read along:** use [Unabridged](/#install-top).
