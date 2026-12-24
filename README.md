# Extensions for Lamhix

What the store in [Lamhix](https://github.com/lamhix/lamhix) has. In Lamhix, type `store`
and a space, and press Enter on one to install it.

All of them are in [`extensions`](extensions), a folder each.

Lamhix runs them itself and keeps them away from your computer: they can't read your files
or start programs, and they reach only the sites they name.

## Add yours

An extension is a folder:

```
extensions/my-extension/
  extension.toml   its name, the word that opens it, who made it, the sites it asks
  main.ts          what it does (or main.js)
  icon.svg         its icon, a square picture of only shapes; without one it has an emoji
```

`main.ts` has one function. It gets what was typed after the word, and returns the rows to
show:

```ts
export const search: Lamhix.Search = (typed) => [
  { title: typed.toUpperCase(), subtitle: "Enter copies it" },
];
```

[Writing an extension](https://github.com/lamhix/lamhix/blob/main/docs/extensions.md) has
everything else it can do: ask a site, remember things, open and paste. To make one:

1. Fork this repository and clone your fork. With [Node.js](https://nodejs.org) 22 or newer,
   run `npm install` in it once.
2. `npm start my-extension` makes `extensions/my-extension`, a small extension that works,
   and puts it in your own Lamhix to try. It does that again whenever you save, and says what
   is still missing.
3. Change its files until it does what you want.
4. Commit your folder, and nothing else, and push it to your fork. On GitHub, open your fork
   and press Contribute, then Open pull request.

`lib/places.ts` finds a city by its name, for an extension that needs one: import it, and it
becomes part of your `main.js`.

`category` is where it is in the store: `everyday`, `developers`, `knowledge`, `design`, `fun`,
or `other` if none of them fits. If you miss one, say so in the pull request: once a few of a
kind are in `other`, they get their own.

`author` is your name or the one you go by; the store shows it beside the extension. Those
by Lamhix itself are marked Official instead. `contributors` are the GitHub names of
everyone who wrote it, for their pictures on its page: add yours when you improve one.
`examples` are searches that show what it does. The store runs them itself and plays what they
answer on its page. One that shows little before something is saved in it, as notes do, says in
`saved.json` what to start with.

Somebody reads every extension, and every change to one, before it is taken in. It should:

- need no account, key or tracking, and name only the sites it needs;
- say in plain words what went wrong when a service doesn't answer;
- be code that can be read: nothing packed, nothing fetched and run.

With each change, `version` goes up by one. People who have the extension get the new
version by themselves, unless it goes to a site that the old one didn't: then Lamhix asks
them first.

## How it gets to people

Once it is taken in, it goes out with the next list of the store, which is signed: Lamhix
takes no other. There is nothing more for you to do.

## License

[GPL-3.0](LICENSE), as Lamhix itself.
