---
name: create-claspo-custom-component
description: >
  Create or change a custom component for one Claspo widget by talking to the user: a game, or another component a
  built-in one cannot become through its settings. You write it in the Claspo components starter (a clone of the
  public Claspo components repository), build it, and put it into the widget's draft in the Claspo editor, where the
  user sees it on the canvas at once. Use when the user wants such a component ("a wheel with falling snowflakes",
  "make the wheel an ellipse", "a jumping hero who knocks out a random bonus"), wants to change the look or the
  mechanics of the custom component in an open widget, asks to continue working on it, or needs the starter set up.
  Needs Node.js and the Claude in Chrome extension, with the user signed in to the Claspo cabinet. Not for the
  settings of built-in components: the editor's right panel does those.
---

# Create a Claspo custom component

A custom component belongs to **one widget**. It is written like Claspo's own components, a class and its manifest,
and it runs in a sandboxed frame inside that widget. Every round of changes goes into **the widget's draft**: the
editor shows the component on the canvas at once, `undo` brings the previous round back, and the site shows it only
after the user saves and publishes the widget. Other widgets never change.

**The editor takes games today.** The user drops **Custom game** from the editor's **Games** group, a working wheel
of fortune, and you turn it into the game they describe. For any other kind of component (a text block, a field, a
banner), tell the user before you write anything that the editor does not take it yet.

Make the change the user asked for, show it, and wait: the user looks at the canvas and decides the next request.

## What you need

- **Claude in Chrome**, connected to the user's browser, where the user is signed in to the Claspo cabinet. The editor
  runs in a tab of Claude's own tab group that you open yourself (see "Open the editor"). The editor's page exposes
  `window.ClaspoEditorSDK`; everything you do in the widget goes through it.
- **Node.js 18.16 or later.**
- **The starter**: a clone of the public Claspo components repository with its dependencies installed.

## Set up the starter

Ask whether the user already has a clone of the Claspo components repository. If they name one, use it. If not:

1. Ask where to keep it: their components will live in it.
2. Clone it there and install its dependencies:

   ```bash
   git clone https://github.com/Claspo/claspo-components-public.git
   cd claspo-components-public
   npm install
   ```

3. Check it: `npm run build` builds Claspo's own components into `out/` in a few seconds, `package.json` has a
   `build:custom` script, and `lib/BaseGamifiedComponent.js` exists. If the script or the base class is missing, this
   clone has no custom component kit: tell the user, and do not write a build of your own.

A clone the user already had may be behind the repository. Run `git pull` in it only when the user agrees: their
components live there.

## Open the editor

Claude in Chrome reaches only the tabs of Claude's own tab group, so the editor runs in a tab you open there
yourself, from the editor's address. A tab the user drags in from another window drops out of the group again, and
can answer every call with `Cannot access a chrome-extension:// URL of different extension`.

1. Take the editor's address, `https://<cabinet>/dashboard-ui/#/widget/<id>/variant/<id>/appearance`, from
   `widget.json` in the component's folder (step 2 of the flow writes it). Without one, ask the user to copy the
   address from their editor tab.
2. Keep one editor per widget: two editors of one widget overwrite each other's autosaves. In the same message, ask
   the user to close every other tab with this widget's editor, and wait for their answer.
3. Call `tabs_context_mcp` with `createIfEmpty: true`, `navigate` the group's tab to the address, and wait until the
   page has `window.ClaspoEditorSDK`.

When `tabs_context_mcp` later says the group no longer exists, open the editor again the same way. The tab you
opened before may still be open outside the group, which is why step 2 comes first every time.

To reload the editor, open its address with a query added before its `#` (`/dashboard-ui/?reload=1#/widget/...`): a
changed hash reloads nothing. An editor holding unsaved changes refuses to leave; those include a broken round and any
edit the user made since their last save, so ask before you discard them.

## The flow

### 1. Find the component in the widget

In the editor's tab, read the widget's components:

```js
const tree = await ClaspoEditorSDK.getComponentTree();
```

The game is the node of type `PRIZE_BASED_GAMING` named `SysCustomGameComponent` (the starter, nothing written yet)
or `Org<digits><Name><16 hex digits>` (a version written before). If the widget has none, ask where the game should
go and insert it:

```js
const gameId = await ClaspoEditorSDK.insertComponent('SysCustomGameComponent', {targetId: '<id of a component>', position: 'before'});
```

If the widget has several custom games, ask which one to change. Keep the node's id for the whole conversation: it
never changes, whatever code the node runs.

### 2. Make the component's folder

Each component gets its own folder in the starter's `src/`, beside Claspo's own components, named after its class:
`src/<Name>Component/`, where `<Name>` is a capital letter followed by letters and digits, named after the component
(`SnowWheelGame`, `JumpingHeroGame`).

The folder holds two files at least, as the components in `src/` do:

- `<Name>Component.js`, whose default export is the class `<Name>Component`, with the manifest as its
  `static define = {manifest}`;
- `<Name>.manifest.js`, whose `name` is `<Name>Component` exactly.

Beside them, write `widget.json`, `{"editor": "<the editor's address>", "gameId": "<the game's node id>"}`: from it
the next round, or the next conversation, opens the editor and finds the game without asking the user.

The next round of the same component changes the same folder. A different component gets a folder of its own.

### 3. Write it

Read `lib/BaseGamifiedComponent.js` and a component in `src/` close to what you write first: they are the reference
for the class and its manifest.

**What every game keeps, whatever it draws:**

- It extends `BaseGamifiedComponent` from the starter's `lib/` (`import BaseGamifiedComponent from
  '../../lib/BaseGamifiedComponent';` from `src/<Name>Component/`).
- Its manifest has the `componentType` `PRIZE_BASED_GAMING` and the `PRIZE_SETTINGS` control with a default
  `content.prize`, as the `create-claspo-gamified-component` skill describes: they are how the widget's author sets
  the prizes.
- It plays only when `this.services.form.isValid() && this.isReadyToPlay()`. Otherwise it calls
  `this.services.form.markAsTouched()`, so the widget shows the visitor what is missing, and does nothing else.
- On start it calls `this.onGameStarted()` and `this.claimAndPublishPrize()` once.
- It shows the prize the widget already chose for this visitor: `this.getPrizeOption()` gives its `id` and `label`.
  The game never picks a prize itself; it animates towards the chosen one.
- The prizes on offer, to draw them, are `this.prizePool.getModel().options`, each an `{id, label}`. There is never
  a code among them: codes stay with the widget.
- Once the result has been shown, `this.onGameCompleted().then(() => this.completeSubmitAction())` sends the lead.
- It draws after `this.connectToPrizePool(...)` calls back, inside `this.observeProps(...)`, so a change in the right
  panel redraws it, and `disconnectedCallback` clears its timers.

**What the frame allows.** The component runs in a frame sandboxed to scripts only:

- requests (`fetch`, XHR, WebSocket over `https:` and `wss:`) work on the customer's site only, and are blocked in
  the editor and its previews. A component that shows live data reads `this.services.config.getConfig('sandboxMode')`
  (`'editor'`, `'preview'` or `'site'`) and draws an example of its data outside `'site'`. Scripts and module
  imports from other addresses are blocked everywhere;
- no cookies, no `localStorage`, nothing of the page around the widget;
- pictures as inline SVG, CSS, `data:` URIs, or `https` images; sound is not offered;
- text is in the widget's fonts unless the component names its own: the frame's page sets them on `body` and on
  headings, and the theme's colours are the CSS variables `--cl-schema-<name>`;
- the frame takes the component's height, so the component sets its own height through its layout (keep it under
  2000 px), and anything drawn outside the component's box is cut off, tooltips included;
- honour `prefers-reduced-motion`: shorten or skip the animation, never the result.

**Settings the user can change without you.** A setting goes into the manifest twice: a control in
`propertyPaneModel.content` (`TEXT_INPUT`, `COLOR_SELECT`, as Claspo's components use them) and its default in
`props.content`. Read it in the code with a fallback, since a widget keeps the values it had.

A widget keeps its values under the same keys when you put a different component in the same place: a new game in
place of a wheel shows the wheel's title and its "Spin" unless its texts have keys of their own. Give a text whose
meaning changes a new key (`jumpButtonText`, not `buttonText`).

**The manifest is data.** The cabinet stores it as JSON, so it holds no function anywhere: no `displayCondition`, no
`propPathCondition`, no computed values at run time.

**The right panel is built from the manifest's controls**, and a control the editor cannot build leaves the game
without a panel. Shape each control's `params` like the starter game's, which
`ClaspoEditorSDK.getComponentSchema('SysCustomGameComponent')` lists with its controls. Each key of a `SIZE` control
in `propertyPaneModel` lists its `options` (`"width": {"options": ["fixed", "fill"]}`,
`"height": {"options": ["fixed", "hug"]}`); a key without them, such as `"height": {"hide": true}`, throws in the
editor's `getOptions`.

Write your own characters and art. Recreating a known game's characters or look (a famous plumber, a famous falling
blocks game) is not something to ship in a client's widget; offer an original one in their spirit.

For the craft of Claspo components in general (manifests, controls, styles) see the `create-claspo-component`
skill, and for game mechanics (phases, animation patterns, a game spread over several pages) the
`create-claspo-gamified-component` skill. What this skill says about the frame wins over both.

### 4. Build

From the starter's root:

```bash
npm run build:custom -- src/<Name>Component
```

It writes `out/custom/<Name>Component/<Name>Component.js` and `<Name>Component.manifest.json`, and prints both paths,
their sizes and the component's type. A build error names the file and line: fix it and build again. A manifest
refused for holding a function names the path of that function. The repository's full build (`npm run build`)
empties `out/`: build the component again after it.

### 5. Put it into the widget's draft

Move the two files the build printed into the editor's page and hand them to the SDK. With Claude in Chrome, in the
editor's tab:

1. Add a file field to the page:

   ```js
   document.getElementById('cl-custom-component-files')?.remove();
   const input = document.createElement('input');
   input.type = 'file';
   input.multiple = true;
   input.id = 'cl-custom-component-files';
   input.setAttribute('aria-label', 'Custom component files');
   input.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647';
   document.body.appendChild(input);
   ```

2. Find that field (`find`, "Custom component files") and upload the two files into it with `file_upload`.

3. Hand them to the editor and take the field away:

   ```js
   const input = document.getElementById('cl-custom-component-files');
   const files = [...input.files];
   const manifestFile = files.find(file => file.name.endsWith('.manifest.json'));
   const bundleFile = files.find(file => file !== manifestFile);
   const result = await ClaspoEditorSDK.setCustomGameCode('<gameId>', {
     bundle: await bundleFile.text(),
     manifest: JSON.parse(await manifestFile.text()),
   });
   input.remove();
   result;
   ```

`setCustomGameCode` points the game at the new code in the widget's draft, keeps the game's prizes, place and
settings, and answers `{id, name, previousName}`. The canvas redraws the game at once. The code stays in the editor
until the widget is saved: only then does the cabinet store it.

The round is in once the editor takes all of it: select the game (`ClaspoEditorSDK.focusComponent('<gameId>')`), and
the canvas draws it, the right panel shows its settings with the prizes first, and the page's console holds no error
from the editor. A panel still showing the widget's settings could not be built (see below).

### 6. Show it, and wait

Tell the user what changed and where to look: the canvas, or the editor's **Preview** to play it. Then wait for their
next request, and for it change the same folder, build, and repeat step 5. Each round is one `undo` step in the
editor. The cabinet stores a round as a version of the organization's component only when a widget is saved with it.

Saving and publishing the widget are the user's: say that the site shows the component once they **Save and
publish**. Call `ClaspoEditorSDK.save(true)` only when the user asks you to publish.

## When something goes wrong

- **`INVALID_VALUE`** from `setCustomGameCode`: the message names what to fix (the node is not a custom game, the
  manifest holds a function, its `name` or `componentType` is wrong, the bundle does not register the class, or a file
  is larger than the cabinet stores: the bundle up to 2 MB, the manifest up to 256 KB, the class name up to 61
  characters). `npm run build:custom` checks most of them before you get there.
- **`HOST_REQUEST_FAILED`**: the cabinet did not name the code, and the message gives its reason. Call again; if it
  repeats, tell the user.
- **The widget does not save after a round**: the cabinet refused to store the code when the widget was saved.
  `ClaspoEditorSDK.save()` answers `SAVE_FAILED` with `details.reason` `CUSTOM_GAME_NOT_STORED` and the cabinet's
  reason in `details.message`; after a Save the user pressed, the editor page's console has the same reason. Tell the
  user; fix the game, build, run step 5 again, or `undo()` back to the round before, and ask the user to save once
  more.
- **`ACTION_NOT_ALLOWED`**: this editor does not take custom components, or it shows a translation: switch to the
  default language first.
- **The canvas shows "The game is unavailable"**: the game threw while it loaded, or did not say it was ready within
  10 seconds. The page's console has the error the frame reported; fix the game and run step 5 again. A round nobody
  saved shows this too in another browser, which does not have its code: run step 5 again there.
- **The right panel keeps the widget's settings when the game is selected**: the editor threw while building the
  game's panel, and the page's console names the throw ("Cannot read properties of undefined (reading 'map')" at
  `getOptions` is a `SIZE` key without `options`, see step 3). After the throw the panel stops following the selection
  for every component until the page reloads: fix the manifest, build, reload the editor (see "Open the editor"), and
  run step 5 again.
- **Claude in Chrome answers `Cannot access a chrome-extension:// URL of different extension`** for the editor's tab:
  reload the editor (see "Open the editor"); the draft keeps every round.
- **The game does not react to a click on the canvas**: by design, the editor's canvas does not play games. Play it
  in the editor's Preview.
- **In the preview the game does not start although the form is filled**: when the page has a submit button, the
  game waits for it: the visitor presses the button, then plays, as with every Claspo game.
