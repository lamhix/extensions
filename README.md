# Extensions for Lamhix

What the store in [Lamhix](https://github.com/lamhix/lamhix) has. In Lamhix, type `store`
and a space, and press Enter on one to install it.

All of them are in [`extensions`](extensions), a folder each.

Lamhix runs them itself and keeps them away from your computer: they can't read your files
or start programs, and they reach only the sites they name.

## Add yours

[Writing an extension](https://github.com/lamhix/lamhix/blob/main/docs/extensions.md)
explains how they work. Then:

1. Fork this repository and clone your fork. With [Node.js](https://nodejs.org) 22 or newer,
   run `npm install` in it once.
2. `npm start my-extension` makes `extensions/my-extension`, a small extension that works,
   puts it in your own Lamhix and shows its page of the store on this computer. It does the
   last two again whenever you save, and says what is still missing.
3. Make it yours: what it does in `main.ts` (or a `main.js`), what it is in
   `extension.toml`, and its icon in `icon.svg`, a square picture of only shapes. Without
   one it has an emoji.
4. Open a pull request with your folder, and nothing else.

`lib/places.ts` finds a city by its name, for an extension that needs one: import it, and it
becomes part of your `main.js`.

`author` is your name or the one you go by; the store shows it beside the extension. Those
by Lamhix itself are marked Official instead. `contributors` are the GitHub names of
everyone who wrote it, for their pictures on its page: add yours when you improve one.
`example.json` is written by `npm start`, from what the extension answers to its `examples`:
the pictures on its page are drawn from it.

Somebody reads every extension, and every change to one, before it is taken in. It should:

- need no account, key or tracking, and name only the sites it needs;
- say in plain words what went wrong when a service doesn't answer;
- be code that can be read: nothing packed, nothing fetched and run.

With each change, `version` goes up by one. People who have the extension get the new
version by themselves, unless it goes to a site that the old one didn't: then Lamhix asks
them first.

## How it gets to people

Whoever has the key of Lamhix's releases runs `npm run release`. It makes `store.json` from
the sources here, the list that Lamhix shows, with the files in it; asks for the password of
the key, signs the list and pushes it. Lamhix looks for a new list every few hours and takes
none without a right signature.

What `npm` runs here, and the website, are made in [lamhix/store](https://github.com/lamhix/store).

## License

[GPL-3.0](LICENSE), as Lamhix itself.
