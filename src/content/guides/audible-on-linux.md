---
title: "Audible on Linux: every way to listen"
heading: "How to listen to Audible on Linux"
description: "Audible has no official Linux app. Compare the web player, Libation and Unabridged, a free native Audible app for Ubuntu, Debian, Fedora and Arch."
summary: "The web player, Libation and a native app, and when to use each."
order: 1
published: 2026-12-30
updated: 2026-12-30
---

Audible doesn't make a Linux app. You can still listen on Linux in three ways: in the browser, by downloading your books with Libation, or in Unabridged, a free and open source Audible app that we make.

| | Web player | Libation | Unabridged |
|---|---|---|---|
| Install needed | No | Yes | Yes |
| Main job | Listening | Downloading and organising | Listening |
| Works offline | No | Yes, in another player | Yes |
| Open source | No | Yes | Yes |

## Listen in the browser

Sign in at [audible.com](https://www.audible.com), or your own country's Audible site, open your library and press play. There's nothing to install.

It needs an internet connection, and your book lives in a browser tab. If you only listen on your computer now and then, this may be all you need.

## Download your books with Libation

[Libation](https://github.com/rmcrackan/Libation) is an open source library manager. It downloads the audiobooks you've bought and saves them as files you can open in the player of your choice.

Choose it if you want an archive of your books. Your place in that other player won't follow you to the Audible app on your phone.

## Use a native Audible app

[Unabridged](/) signs in to your Audible account and shows your library in a desktop app. You can stream a book or download it for later, and your place stays in step with your phone. It has chapters, a sleep timer, speeds from 0.75× to 2.5× and a mini player. Your desktop's media controls work too.

It can also show the words as the narrator speaks. The transcript is made on your computer, so you don't need the ebook. See [how to read along with an audiobook](/guides/audible-read-along/). If you also self-host books, Unabridged connects to [Audiobookshelf](/guides/audiobookshelf-desktop-app/) and plays [local MP3 and M4B files](/guides/play-m4b-audiobooks/) in the same app.

### Install Unabridged on Linux

You need a 64-bit Intel or AMD computer. It works on Ubuntu 22.04 or later, Debian 12 or later, Fedora 36 or later, and rolling distributions such as Arch. Mint, Pop!_OS and elementary OS work too. Paste this into a terminal:

```sh
curl -fsSL https://github.com/hk-vk/unabridged/releases/latest/download/install.sh | sh
```

It installs into `~/.local`, doesn't use `sudo`, and adds Unabridged to your apps menu. You can [read the script](https://github.com/hk-vk/unabridged/blob/main/tools/install.sh) before you run it.

### If there's no sound

Audible books use AAC audio. Unabridged plays it through GStreamer, and some distributions leave out the plugin. The installer tells you if it's missing. Install it with the line for your system:

```sh
# Ubuntu and Debian
sudo apt install gstreamer1.0-plugins-good gstreamer1.0-libav

# Fedora
sudo dnf install gstreamer1-plugins-good gstreamer1-plugin-libav

# Arch
sudo pacman -S gst-plugins-good gst-libav
```

## What to know first

Unabridged is unofficial. It isn't made or supported by Audible, so a change on Audible's side can break something until we update the app. Some titles, such as certain Dolby Atmos releases, use a kind of protection it doesn't support. Play those in Audible's own app or on its website.

## Which one should you use?

- **You listen on your computer once in a while:** use the web player.
- **You want your books as files:** use Libation.
- **You listen on Linux often, or offline:** use [Unabridged](/#install-top).
