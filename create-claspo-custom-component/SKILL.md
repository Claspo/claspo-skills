---
name: create-claspo-custom-component
description: >
  Create or change a custom component for one Claspo widget by talking to the user: a component a built-in one
  cannot become through its settings, such as a button that opens one page or another by the answers, or a game
  when the request is for one. You write it as one JavaScript file and its manifest, with no build, and put it into
  the widget's draft in the Claspo editor, where the user sees it on the canvas at once. Use when the user wants such
  a component ("a wheel with falling snowflakes", "make the wheel an ellipse", "a jumping hero who knocks out a
  random bonus"), wants to change the look or the mechanics of the custom component in an open widget, or asks to
  continue working on it, including a quiz whose result reads the answers chosen in the widget's own fields. Needs
  the Claude in Chrome extension, with the user signed in to the Claspo cabinet; no Node.js, no starter. Not for the
  settings of built-in components: the editor's right panel does those.
---

# Create a Claspo custom component

A custom component belongs to **one widget**. It is written like Claspo's own components, a class and its manifest,
and it runs in a sandboxed frame inside that widget. You write the class by hand in **one file with no build**: the
frame gives it Claspo's base classes, so the file imports nothing. Every round of changes goes into **the widget's draft**: the
editor shows the component on the canvas at once, `undo` brings the previous round back, and the site shows it only
after the user saves and publishes the widget. Other widgets never change.

**Two kinds of custom component.** Decide the kind before you write anything:

- a **content component** (`componentType` `TEXT`), the default: a quiz's result, a banner, a button that opens one
  page or another by the visitor's answers, a block that reacts to them. It hands out no prize, and it reads the
  fields the visitor has filled in (see "Reading the widget's fields");
- a **game** (`componentType` `PRIZE_BASED_GAMING`), which hands out the widget's prizes: only when the user asks
  for a game, or when what they describe works like one, with a prize to win, a spin, something to play.

Both kinds start from **Custom game** in the editor's **Games** group. It shows a working wheel of fortune until
your first code replaces it, and that first code decides its kind, which the component keeps: for the other kind,
insert another Custom game. Before a content component, tell the user that it starts from the Custom game's wheel,
which goes with your first round. A custom field of the form is not offered: the widget's own fields collect the
answers, and a content component reads them. Tell the user so before you write anything for a request that needs
one.

**A game is the brand's own.** Before the first game of a conversation, learn what the user sells, to whom, and how the
brand looks: from the widget (its texts, its picture on a screenshot, its theme's colors), from what the user has said,
and from their site when they name it or you can read its address in the cabinet. Open the site in a tab of your own
and only look. Then:

- What is played with is what the brand sells, or what its customers do with it: coffee beans fall into a café's cup, a
  bouquet grows with every flower caught, the marks on a board are a cup and a croissant instead of X and O unless the
  user named them. The game stays easy to recognize.
- Its colors and its words are the brand's, each a setting the user can change (step 3), readable on what they stand
  on, and promising only the prize the widget gives. Draw the goods as simple shapes of your own, never the logo.

**When the user wants a game but names none**, write nothing yet: offer three ideas and let them pick. They have named
one when they say what the visitor does in it, or which known game it is like. A shop, a holiday or a prize names none,
and "come up with some game" leaves the ideas to you, not the pick. Each idea is another mechanic made of what this
brand sells, so that it would make little sense for another shop, with one line on what the visitor does and when they
win. All three are played with one finger on a phone, within a minute. At least two are games you would write, with the
goods in the play and not only in the colors, and the best of these comes first; a built-in game may be the third,
where it suits the brand as it is. A game the user named is built without that question.

A game changes only itself: the rest of the widget keeps its look, its words and every field, except the headline that
invites to play, the page's submit button and, on the phone, the picture and a text above the game that is too long
(step 3). "So that people leave their e-mail" says what the form is for, and takes no field out of it. When the widget
is far from the brand's look, offer to restyle it.

Make the change the user asked for, show it, and wait: the user looks at the canvas and decides the next request.

## What you need

- **Claude in Chrome**, connected to the user's browser, where the user is signed in to the Claspo cabinet. The editor
  runs in a tab of Claude's own tab group that you open yourself (see "Open the editor"). The editor's page exposes
  `window.ClaspoEditorSDK`; everything you do in the widget goes through it.
- **A folder for the user's components**, every component in a folder of its own. Look in the working folder first:
  a `<Name>Component/widget.json` there is a component made before (step 2 writes it). Without one, ask where to keep
  the components, and offer the working folder. A component already in the widget needs no files from anyone: its
  saved code is downloaded from the CDN (step 2).

## Open the editor

Claude in Chrome reaches only the tabs of Claude's own tab group, so the editor runs in a tab you open there
yourself, from the editor's address. A tab the user drags in from another window drops out of the group again, and
can answer every call with `Cannot access a chrome-extension:// URL of different extension`. When the user asks you to
work in the tab they have open, tell them so, and ask for that tab's address.

1. Take the editor's address, `https://<cabinet>/dashboard-ui/#/widget/<id>/variant/<id>/appearance`, from
   `widget.json` in the component's folder; `<cabinet>` is `my.claspo.io` unless the user signs in at another
   address. The first time there is none yet (step 2 of the flow writes it): ask the user for the address of their
   editor tab, or for the widget's ID, which its card in the cabinet's widget list shows. With the ID, the address
   step 3 opens is the widget's publishing page, `https://<cabinet>/dashboard-ui/#/widget/<id>/publishing`: its
   **Edit design** opens the editor, and the tab then has the editor's address. `#/widget/<id>` alone shows the
   widget list. A widget that does not exist yet is made in the cabinet: **Widgets**, **New widget**, **Start from
   scratch**, its goal, layout and appearance, and **Continue in builder** opens its editor. The user makes it, or
   you do on their request. That editor's address ends in `?wizardMode=true`: write it into `widget.json` without
   that ending, since an editor opened with it can delete the widget when it is closed.
2. Keep one editor per widget: two editors of one widget overwrite each other's autosaves. In the same message, ask
   the user to close every other tab with this widget's editor, and wait for their answer.
3. Call `tabs_context_mcp` with `createIfEmpty: true`, `navigate` the group's tab to the address, and wait until the
   page has `window.ClaspoEditorSDK`.

When `tabs_context_mcp` later says the group no longer exists, open the editor again the same way. The tab you
opened before may still be open outside the group, which is why step 2 comes first every time.

To reload the editor, open its address with a query added before its `#` (`/dashboard-ui/?reload=1#/widget/...`): a
changed hash reloads nothing. An editor holding unsaved changes refuses to leave; those include a broken round and any
edit the user made since their last save, so ask before you discard them. When the editor has to reload while it
holds rounds nobody saved (to take a new release of the editor, say), offer the user two ways. The safer one is to
save the widget without publishing, `ClaspoEditorSDK.save()`, as the cabinet then stores the rounds' code. The other
is to reload, with the user confirming the browser's "Leave site?" themselves, and bring the rounds back with Restore
now (below). A save closes the editor (step 5), so either way you open it again.

**The draft and its Restore now.** The editor keeps the widget's unsaved changes as a draft on the server, and opens
the widget as it was last saved. When the draft holds more, the editor says "The widget has a draft that can be
restored at any time" at its top right, with **Restore now**: the button puts the draft in place of what the editor
shows, as one `undo` step. The draft can hold the user's own edits from another tab, or the rounds of an editor that
reloaded since the last save, so ask the user before you press it. This browser keeps the code of the rounds not
saved yet, so the component comes back with the draft; in another browser it shows "This content is unavailable"
until step 4 runs again. The message covers the top of the right panel, the prizes included: read the panel with
`find` or `read_page` while it is there.

## The flow

### 1. Find the component in the widget

In the editor's tab, read the widget's components, one line a node: Claude in Chrome cuts a long string the page
returns, the tree as JSON included.

```js
const lines = [];
const walk = (nodes, depth) => nodes.forEach(node => {
  const caption = node.label || node.text;
  lines.push(`${'  '.repeat(depth)}${node.type} ${node.name} ${node.id}${caption ? ` "${String(caption).slice(0, 30)}"` : ''}`);
  walk(node.children || [], depth + 1);
});
walk(await ClaspoEditorSDK.getComponentTree(), 0);
lines;
```

The custom component is the node named `SysCustomGameComponent`, of type `PRIZE_BASED_GAMING` (the Custom game,
nothing written yet, whichever kind it is to become), or `Org<digits><Name><16 hex digits>` (a version written
before: of type `PRIZE_BASED_GAMING` for a game, `TEXT` for a content component). If the widget has none, ask where
it should go and insert the Custom game:

```js
const componentId = await ClaspoEditorSDK.insertComponent('SysCustomGameComponent', {targetId: '<id of a component>', position: 'before'});
```

If the widget has several custom components, ask which one to change. Keep the node's id for the whole conversation:
it never changes, whatever code the node runs.

### 2. Make the component's folder

Each component gets its own folder, named after its class: `<Name>Component/`, where `<Name>` is a capital letter
followed by letters and digits, named after the component (`QuizResult`, `SnowWheelGame`). It holds two files:

- `<Name>Component.js`: the class `<Name>Component`, written by hand, ending with the line that registers it;
- `<Name>Component.manifest.json`: its manifest as JSON, whose `name` is `<Name>Component` exactly.

For a content component, start from `QuizScoreComponent.js` and its manifest in this skill's `examples/` folder: a
quiz's result that adds up the points of the answers chosen in the widget's fields. For a game that one move
decides (a wheel, a box, a card), start from `WheelGameComponent.js` and its manifest there: a complete wheel of
fortune written this way, the game the editor's Custom game shows. It is drawn for a desktop: as you copy it, bring it
within the limits of "On a phone first" (step 3), with a smaller wheel and gaps, a 44 px button and larger labels. For
a game of skill, played in rounds that can be lost (flying past obstacles, catching what falls, a puzzle against the
clock), start from `StopTheMarkerGameComponent.js` and its manifest. Copy them in, and rename the class, the file names,
the `name` in the manifest and the registration line. Give the manifest's `metaDescription.label` the component's own
name too, in each language it lists: the editor shows it above the canvas when the component is selected.

Beside them, write `widget.json`, `{"editor": "<the editor's address>", "componentId": "<the component's node id>"}`
(a note written before may call the id `gameId`): from it the next round, or the next conversation, opens the editor
and finds the component without asking the user. It is your note, and the editor never gets it.

The next round of the same component changes the same folder. A different component gets a folder of its own.

**A component written before, with no folder here.** Someone else wrote it, or wrote it on another computer: the
widget's saved code is on the CDN as it was written, comments included, so download it and carry on from it; never
start such a component again from an example. Its node's name, `Org<orgId><Name>Component<version>` (step 1), gives
the address: `<orgId>` is the digits after `Org`, `<version>` the 16 hex digits at the end. In the editor's tab:

```js
const [, orgId, className, version] = '<the node name>'.match(/^Org(\d+)([A-Z][A-Za-z0-9]*Component)([0-9a-f]{16})$/);
// the cabinet at my.claspo.io keeps its components on cdn.claspo.io
const base = `https://cdn.claspo.io/custom-components/${orgId}/${className}/${version}/`;
const bundle = await (await fetch(`${base}${className}.js`)).text();
const manifest = await (await fetch(`${base}${className}.manifest.json`)).json();
```

Write them into `<Name>Component/` as `<Name>Component.js` and `<Name>Component.manifest.json` (the manifest
indented, for reading), add `widget.json`, and change them from there. The CDN holds only what a save stored: rounds
nobody saved yet are not there. Read the downloaded code before your first round: the points, pages and settings of
the next round are the ones it has.

### 3. Write it

**The file is the code the frame runs, as written.** No build, no bundler, no npm:

- It imports nothing. Before the file runs, the frame puts Claspo's base classes on `window.Claspo`: `WcElement`, the
  base of every Claspo component, `BaseGamifiedComponent`, the base of every game, and `apiVersion`, the version of
  what `window.Claspo` holds.
- A game is `class <Name>Component extends Claspo.BaseGamifiedComponent { ... }`, a content component
  `class <Name>Component extends Claspo.WcElement { ... }`, and the file's last line registers it:
  `window.clComponentClass_<Name>Component = <Name>Component;`. Without that line the editor refuses the file.
- A method the base class declares as an arrow field (`onSpotlightReady`, `setGamePhase`, `onAllFormControlsValid`) is
  overridden with an arrow field too: a plain method of your class loses to the base's field. A handler you give to
  `addEventListener` is an arrow field as well, so `this` stays the component. `constructor`, `connectedCallback` and
  `disconnectedCallback` stay plain methods, and each calls `super` first.
- The base classes keep names of their own on the component: `state`, `model`, `prize`, `prizePool`, `services`,
  `observers`, `subscriptions`, `gamePhase`, `isStarted` and `delay`. A field of yours called `state` is overwritten
  without an error, and a game behaves as if it were in another state, already won for one. Name yours otherwise,
  such as `stage` or `wonPrize`.
- The code runs as written in the visitor's browser, so write the JavaScript current browsers run (class fields,
  `const`, arrow functions). Keep it readable: a failure names the line in this file.
- A library is pasted into the file, as a function of your own: the frame loads no script from another address.
- The file stays under 2 MB, the manifest under 256 KB as JSON.

**What every game keeps, whatever it draws:**

- It extends `Claspo.BaseGamifiedComponent`.
- Its manifest has the `componentType` `PRIZE_BASED_GAMING` and, in each device's group, the `PRIZE_SETTINGS`
  control on `["content", "prize"]` with a default `content.prize`: they are how the widget's author sets the
  prizes. A game already in the widget keeps the prizes it has (step 4).
- The widget's required fields come first. The press that starts the game, and each press that starts a new round,
  begins with `if (!this.services.form.isValid() || !this.isReadyToPlay()) { this.services.form.markAsTouched();
  return; }`, before any flag, score, timer or text changes. `isReadyToPlay()` is what tells: it is `false` until the
  required fields are filled in and, on a page with a submit button, that button is pressed, while `isValid()` always
  answers `true` in the frame and stays because Claspo's games are written so. `markAsTouched()` has the widget show
  the visitor what is missing. A game that checks at its end instead lets the visitor play and win with an empty form;
  the widget then refuses the prize, and the game, already over, never starts again.
- On a page with a form it stands right above the first field, or above the row when that field shares one with another
  field or with the button, unless the user names a place. It sends the form at its end, so remove that page's submit
  button and tell the user. With the button left, a visitor who has filled in every field presses the game, and nothing
  happens and nothing lights up until that button is pressed.
- Nothing that looks like it can be pressed is disabled before the fields are filled in: not the start button, not the
  cells of a board, not the cards or the boxes. Each takes the press and begins with the check above. A disabled one
  hears no press, so the visitor never learns which field is missing, and nothing redraws the game when the fields are
  filled in. What tells it is `onSpotlightReady = () => { ... }`: turn the prompt "Fill in the fields" into "Press to
  start" there, or start a hint such as a pulsing button. Disable only what the game's own rules close: a cell already
  marked, the board during the other side's move, everything after the win.
- The first press is already the first move where the game allows it: a press on a cell of a board starts the round and
  marks that cell. A start button of its own is for a round that runs by itself from its first second.
- A game reads none of the widget's fields: its `this.services.form` has no values. Answers a result depends on
  belong to a content component.
- It takes the prize once, when it is won: `this.onGameStarted()` and `this.claimAndPublishPrize()`, together. In a
  game that one move decides, that is right after the check above.
- It shows the prize the widget already chose for this visitor: `this.getPrizeOption()` gives its `id` and `label`.
  The game never picks a prize itself; it animates towards the chosen one.
- The prizes on offer, to draw them, are `this.prizePool.getModel().options`, each an `{id, label}`. There is never
  a code among them: codes stay with the widget.
- The words on the screen follow a `stage` of its own, such as `'waiting'`, `'playing'`, `'lost'` and `'won'`.
  `isReadyToPlay()` is `false` before the fields are filled in and `false` again after the win, so a prompt worked out
  from it alone tells the winner to fill in the fields.
- Once the result has been shown, `this.onGameCompleted().then(() => this.completeSubmitAction())` sends the lead.
- It draws after `this.connectToPrizePool(...)` calls back, inside `this.observeProps(...)`, so a change in the right
  panel redraws it, and `disconnectedCallback` clears its timers.

**What a game of skill keeps besides.** A round is played for a while and can be lost, so:

- The prize is taken at the win, never when a round starts: a visitor who loses and leaves would use up a code, and
  after `onGameStarted()` the check above lets no other round start. "Reach 10 points and get 10%" is won at the tenth
  point. A higher score cannot bring a bigger prize, since the widget chose it before the game.
- A lost round leads to the next one. One method starts a round and sets everything back: the score, the positions,
  the speed, the clock. The first round and the one after a loss both go through it, and the prompt says how to play
  again. Only the win is final. A draw is a lost round too: once the round is over, every cell of the board takes the
  press again, the marked ones as well.
- It is easy to win, but only by playing. The lead goes out with the win, so a visitor who never wins leaves nothing:
  start slowly, let a round that goes well be won within half a minute, and let most visitors win at the first or
  second try. Let the code work the sizes out, don't guess them. An opening to fly through is the bird plus two and a
  half times what one press lifts it: `const OPENING = BIRD_HEIGHT + 2.5 * TAP_SPEED ** 2 / (2 * GRAVITY);`. In a play
  area 220 high, a gravity of 420 and a tap speed of 190 make it 123 for a bird 16 high.
- A round nobody plays is lost: a bird left alone falls, and a basket that stands still catches nothing. With places
  drawn at random alone it wins by itself, so what falls starts at least a third of the width away from the catcher.
  Take these lines, with a catcher no wider than a quarter of the area and a new thing every 0.6 seconds:

  ```js
  // the middle of the next thing, `catcherX` being the catcher's middle
  const nextX = (width, size, catcherX) => {
    const x = (catcherX + width * (1 + Math.random()) / 3) % width;
    return Math.min(width - size / 2, Math.max(size / 2, x));
  };
  ```

- It moves things by the time that has passed, not by the frame: one screen draws 60 frames a second, another 120.
- It listens to `pointerdown` on the play area, with `touch-action: none` in its style, so a tap answers at once and
  does not scroll the page. Space and Enter do the same.
- A game with one prize for every winner has `"minOptions": 1` in its `PRIZE_SETTINGS`, as the example does. The
  Custom game it replaces takes no fewer than two, so set the one prize after the first code is in:
  `ClaspoEditorSDK.setPrizePool('<componentId>', {options: [{code: 'PROMO_10', value: '10% off', weight: 1}]})`.

**What every content component keeps:**

- It extends `Claspo.WcElement`, and its manifest has the `componentType` `TEXT` and no `PRIZE_SETTINGS`.
- It draws inside `this.observeProps(...)`, so a change in the right panel redraws it, and on every change it hears
  from the form (below). `disconnectedCallback` calls `off()` on what `this.services.form.on(...)` returned.
- On the editor's canvas nobody fills the fields, so the values are empty there: draw the component's state before
  any answer, and try the answers in the editor's **Preview**.

**Reading the widget's fields.** A content component reads the fields the visitor has filled in, the ones a submit
of the widget would send:

- `this.services.form.getValues()` answers at once with `{<field name>: <value>}` for every field filled in; empty
  fields are left out. It is a copy: changing it changes nothing.
- `this.services.form.on('change', values => { ... })` hears every change, with the new values, until `off()` on
  what it returned. A change reaches the component a moment after the visitor's click, once the field has checked
  its value. Going back to an earlier page takes the answers of the pages left behind out of the values.
- A field's name is the one the editor gave it, not a label, so find answers by their export IDs, which you choose
  when you add the field (see "Adding the questions"). The values are: `{id, exportId}` for a radio group or a
  dropdown; `{<answer id>: <exportId>, ...}` for the chosen answers of a checkbox list or of choice buttons; the
  text typed for a text field; `true` for a consent.
- For a question with several answers use a checkbox list: choice buttons in their multiple-choice mode do not tell
  the form when an answer is taken back.
- The values include whatever else the visitor typed, the email and the phone too. Use them to draw the component;
  send them nowhere.

**Adding the questions.** The fields a quiz reads are built-in components of the widget. When the user asks you for
the questions too, add them through the SDK, in the editor's tab:

```js
// the components the editor offers, with the names insertComponent takes
(await ClaspoEditorSDK.getAvailableComponents()).map(component => `${component.name} ${component.label || ''}`);

// a question with one answer: SysRadioGroupComponent; with several: SysCheckboxListComponent
const questionId = await ClaspoEditorSDK.insertComponent('SysRadioGroupComponent', {targetId: '<id of a component>', position: 'before'});
await ClaspoEditorSDK.setText(questionId, 'How does your skin feel by midday?', {path: ['content', 'label']});
await ClaspoEditorSDK.setInputOptions(questionId, [
  {label: 'Shiny', exportId: 'q1_a'},
  {label: 'Shiny in places', exportId: 'q1_b'},
  {label: 'Tight', exportId: 'q1_c'},
]);
// a question the visitor may skip; describeComponent(id) lists a field's controls with their values
await ClaspoEditorSDK.setComponentProperty(questionId, {control: 'INPUT_VALIDATION'}, {required: false});
```

Give every answer the quiz counts an export ID of its own (`q1_a`, `q2_c`): the component keys its points by them,
so the question's text and the answers' labels can change in the right panel without touching the code. A quiz over
several pages reads the answers of every page the visitor went through.

**Opening a page of the widget.** A content component opens a page the way Claspo's own buttons do: what a click
does belongs to the widget. The manifest's `props.handlers`, beside `props.content`, list `CLICK` handlers, each
naming an element of the component with `relativeSelector` and holding the actions the widget runs when that
element is clicked. A click in the frame only tells the widget which handler fired, and the widget runs that
handler's actions from its own copy of them:

```json
"handlers": [
  {
    "type": "CLICK",
    "relativeSelector": "[data-page=\"even\"]",
    "actions": [{"type": "GO_TO_VIEW", "params": {"viewId": "<the page's id>", "validateForm": false}}]
  }
]
```

- For a button that always opens the same page, the handler names the button itself. A button that opens one page
  or another by the answers is still one button in one component: give the component an empty hidden element for
  each page (`<span data-page="even" hidden></span>`), each named by a handler of its own, and on the button's click
  the code works the page out and clicks that element:
  `this.getRootElement().querySelector('[data-page="even"]').click()`.
- A handler finds its elements once, as the component starts: put them into the markup the constructor writes and
  keep them there, since an element drawn later, or drawn again, fires nothing. A handler without `relativeSelector`
  fires on a click anywhere in the component.
- `GO_TO_VIEW` names the page by its id: the pages are the top-level nodes of the component tree (step 1). Going
  forward, it first checks the widget's fields, as a button with **Require fields** on does, and opens nothing while
  a required field, the email say, is empty; with `"validateForm": false` it opens the page at once.
- The handlers come into the widget with the first code the Custom game takes, as its styles per device do, and
  later rounds keep the ones it has. So add the pages, and write their ids into the manifest, before step 4 first
  runs. To change the handlers later, put the code into a new Custom game (steps 1 and 4) and remove the old
  component with `removeComponent`: the new one has an id of its own for `widget.json`, and starts from the
  manifest's defaults, so first carry into them what the user set in the right panel (`describeComponent` lists it).
- The `ACTIONS` control lets the user choose in the right panel what a click anywhere on the component does, and
  `ClaspoEditorSDK.setClickActions(id, actions)` sets the same. It goes alone in `propertyPaneModel.general`, as
  `{"type": "CONTROL", "name": "ACTIONS", "propPath": ["handlers"], "params": {"origin": true}}`. Both keep one click
  handler for the whole component in place of every handler it has, so a component whose code picks the page has
  no `ACTIONS` control.

Add a page the component opens through the SDK, in the editor's tab:

```js
// an empty page after the one whose id you give; with no argument, after the last page
const pageId = await ClaspoEditorSDK.addView('<id of a page>');
await ClaspoEditorSDK.renameView(pageId, 'Even');
const textId = await ClaspoEditorSDK.insertComponent('SysTextComponent', {targetId: pageId, position: 'inside'});
await ClaspoEditorSDK.setText(textId, 'Your score is even');
```

`insertComponent` puts a component `'before'` or `'after'` its target, or `'inside'` a page or a column. A page
split into columns refuses `'inside'` and gives their ids in `details.columnIds`: insert into one of them.

**What the frame allows.** The component runs in a frame sandboxed to scripts only:

- requests (`fetch`, XHR, WebSocket over `https:` and `wss:`) work on the customer's site only, and are blocked in
  the editor and its previews. A component that shows live data reads `this.services.config.getConfig('sandboxMode')`
  (`'editor'`, `'preview'` or `'site'`) and draws an example of its data outside `'site'`. Scripts and module
  imports from other addresses are blocked everywhere;
- no cookies, no `localStorage`, nothing of the page around the widget;
- pictures as inline SVG, CSS, `data:` URIs, or `https` images; sound is not offered;
- text is in the widget's fonts unless the component names its own: the frame's page sets them on `body` and on
  headings, and the theme's colours are the CSS variables `--cl-schema-<name>`;
- the frame takes the component's height while the host's height in `props.adaptiveStyles` is `auto` (a fixed
  height set in the right panel is the frame's), so the component sets its own height through its layout, from
  20 px up to 2000 px. A height of zero is ignored: a component hidden with `display: none` leaves its frame at the
  height it had last, or at an empty frame's 150 px if it never had one, so a component with nothing to show keeps a
  height above zero, and the frame takes 20 px. Anything drawn outside the component's box is cut off, tooltips
  included;
- honour `prefers-reduced-motion`: shorten or skip the animation, never the result.

**On a phone first.** Most visitors open a widget on a phone and use one thumb. Design the component for the phone, a
game above all, and give the desktop the same thing with more room:

- One finger is enough. Every move is a tap or a drag, through `pointerdown`, `pointermove` and `pointerup`: on a
  desktop these are the mouse. Nothing needs a hover, a right click, two fingers or a keyboard; keys are an extra.
- What is tapped is at least 44 px wide and high, with 8 px to the next one. The component's place on a phone can be
  260 px wide: that is four cells in a row at most, and three are better.
- What is dragged follows the finger from anywhere in the play area, not only when the finger lands on it, and the play
  leaves the bottom of the area to the hand.
- The whole game is seen at once, and the fields with it: a tap on the locked game lights them up, and the visitor has
  to see that. A phone shows about 640 px of its 800, the rest is the browser's. Keep the component within 320 px of
  height, its texts, its button and its padding included, and the play area within 220. A page with a game and a form
  has no room for its picture on the phone: hide it there in the same step that inserts the game, with
  `setComponentProperty('<picture's id>', {control: 'DISPLAY', env: 'mobile'}, false)`, and tell the user. A logo is no
  such picture, and stays.
- With the game in it, the page is at most 640 px high on the phone and 690 on the desktop, where a higher popup
  scrolls. `measurePages()` counts a custom component as 150 px high whatever its own height, so take those away and add
  yours. A game keeps the padding the Custom game came with, 16 px on each side, whatever your manifest says. When the
  page is higher, make the picture lower on that device, also one that is the background of a block, then shorten the
  headline and the text above the game, then make the game lower. A page of a full-screen widget is never lower than
  the screen, so there only the component's own limit counts.
- `touch-action: none` goes on a play area tapped fast or dragged in, or the page scrolls instead of the game;
  `manipulation` on a board of cells or cards, so the page still scrolls from it.
- Texts are 14 px or larger, and nothing the visitor has to know is told by a color alone.
- It stays light: move things by `transform`, about 20 of them at a time at most, and stop `requestAnimationFrame` when
  the round is over.

**Settings the user can change without you.** A setting goes into the manifest twice: a control in
`propertyPaneModel.content` (`TEXT_INPUT`, `COLOR_SELECT`, as Claspo's components use them) and its default in
`props.content`. Read it in the code with a fallback, since a widget keeps the values it had. The manifest is the JSON
file; the class carries none of its own.

The editor takes these controls from a custom component's manifest, and leaves any other out without a word:

- in the device groups of `propertyPaneModel.content`: `TEXT_INPUT`, `NUMBER_INPUT`, `COLOR_SELECT` and
  `IMAGE_SOURCES`, each on a setting under `content` (`"propPath": ["content", "<key>"]`); `SIZE`, and
  `INDENTATION` with its `indentationType`, for the component's box; and a game's `PRIZE_SETTINGS`;
- `ACTIONS`, alone in `propertyPaneModel.general` (see "Opening a page of the widget");
- `SIZE` and `MARGIN` in `floatingControlsModel`, and `COMPONENT_OPERATIONS` and `FOCUS_PARENT_COMPONENT` in
  `contextMenuModel`.

No control picks from a list: take a `TEXT_INPUT` whose label names the choices, or a `NUMBER_INPUT`. A control
keeps only the params Claspo's own controls read, such as `label`, `placeholder` and `validators`, and a label is
plain text: no `<`, at most 500 characters.

A widget keeps its values under the same keys when you put a different component in the same place: a new game in
place of a wheel shows the wheel's title and its "Spin" unless its texts have keys of their own. Give a text whose
meaning changes a new key (`jumpButtonText`, not `buttonText`).

**The manifest is data.** The cabinet stores it as JSON, so it holds no function anywhere: no `displayCondition`, no
`propPathCondition`, no computed values at run time.

**The right panel is built from the manifest's controls**, and a control the editor cannot build leaves the
component without a panel. Shape each control's `params` like the example's manifest does, or like the Custom
game's, which `ClaspoEditorSDK.getComponentSchema('SysCustomGameComponent')` lists with its controls. Each key of a
`SIZE` control in `propertyPaneModel` lists its `options` (`"width": {"options": ["fixed", "fill"]}`,
`"height": {"options": ["fixed", "hug"]}`); a key without them, such as `"height": {"hide": true}`, throws in the
editor's `getOptions`.

Write your own characters and art. Recreating a known game's characters or look (a famous plumber, a famous falling
blocks game) is not something to ship in a client's widget; offer an original one in their spirit.

This skill and its examples hold all a custom component needs. Where the `create-claspo-component` and
`create-claspo-gamified-component` skills are installed, they go further into the craft of Claspo components
(manifests, controls, styles) and into game mechanics (phases, animation patterns, a game spread over several
pages); they are optional, and what this skill says about the frame wins over both.

### 4. Put it into the widget's draft

Move the component's two files into the editor's page and hand them to the SDK. With Claude in Chrome, in the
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

2. Find that field (`find`, "Custom component files") and upload `<Name>Component.js` and
   `<Name>Component.manifest.json` into it with `file_upload`.

3. Hand them to the editor and take the field away:

   ```js
   const input = document.getElementById('cl-custom-component-files');
   const files = [...input.files];
   const manifestFile = files.find(file => file.name.endsWith('.manifest.json'));
   const bundleFile = files.find(file => file !== manifestFile);
   const result = await ClaspoEditorSDK.setCustomGameCode('<componentId>', {
     bundle: await bundleFile.text(),
     manifest: JSON.parse(await manifestFile.text()),
   });
   input.remove();
   // Claude in Chrome can show the component's new name as [BLOCKED: ...], taking it for encoded data
   ({id: result.id, outcome: result.outcome});
   ```

`setCustomGameCode` takes a content component's code as well as a game's. It points the component at the new code
in the widget's draft, keeps its id and its place, and answers `{id, name, previousName, outcome}`. The first code
with the `componentType` `TEXT` makes the Custom game a content component: it takes that manifest's `props` (the
settings' defaults, the styles per device, the handlers) and no prize. Every later round, and every round of a game,
keeps the settings, styles and handlers the component has (a game's prizes too) and adds only the defaults of
settings it did not have. A version takes only code of its own kind: for the other kind, insert another Custom game.
The code stays in the editor until the widget is saved: only then does the cabinet store it.

`outcome` is what the component's frame on the canvas said once it ran the file:

- `{status: 'ready'}`: the component is drawn.
- `{status: 'failed', reason, message}`: it cannot run, and the canvas shows its placeholder. `message` is the error,
  cut to 300 characters, with its line in `<Name>Component.js` where the browser gives it (`SyntaxError: Unexpected
  token ';' (line 14, column 20)`). Fix the file and run this step again: the failed round stays in the draft until
  the next one, and `undo()` takes it back.
- `{status: 'unknown'}`: the frame said nothing in time. Look at the canvas and at the page's console.

The round is in once the editor takes all of it: `outcome.status` is `'ready'`, and when you select the component
(`ClaspoEditorSDK.focusComponent('<componentId>')`) the right panel shows its settings, a game's with the prizes
first. A panel still showing the widget's settings could not be built (see below).

### 5. Play a game, then show it, and wait

A game that is drawn may still not play. Before you show a new game, or one whose mechanics changed, open the editor's
**Preview** and go through what a visitor may do, with real clicks and a screenshot after each:

1. Press the game with a required field of the page empty, on every part a visitor may try first, a cell of the board as
   well as a start button. Nothing starts and nothing changes in the game, and the widget marks the missing fields.
2. Fill in the fields, press the page's submit button if it has one, and press the game again: it starts.
3. In a game of skill, leave the round alone: it is lost, and the next press starts a new one, from zero.
4. Win. The prize is shown, another press does nothing, and the page with the code opens. A win in the Preview uses up
   no code. When a win takes quicker hands than a click between two screenshots, set the goal to one point for a
   round (step 4), win, and take that round back with `undo()`.

5. Switch the Preview to the phone and go through the four again. The whole game is seen at once, the fields that light
   up are in sight, nothing runs past the screen's sides, and every part to press is as wide as a finger.

A step that goes wrong is a fault in the code, whatever `outcome` said: fix it and go through all of them again. Then
tell the user what you tried.

Tell the user what changed and where to look: the canvas, or the editor's **Preview** to try it. A first game copied
from the wheel example looks like the Custom game it replaced, being the same wheel: say that it now runs their own
code, and that the label above the canvas, shown when the component is selected, names their component. Then wait
for their next request, and for it change the same folder and repeat step 4. Each round is one `undo` step in the
editor. The cabinet stores a round as a version of the organization's component only when a widget is saved with it.

Saving and publishing the widget are the user's: say that the site shows the component once they **Save and
publish**. Call `ClaspoEditorSDK.save(true)` only when the user asks you to publish. A save closes the editor: the tab
goes to the widget's publishing page, or back to the page the editor was opened from, and `window.ClaspoEditorSDK`
goes with it, so the next round opens the editor again (see "Open the editor").

On the site the widget appears by the display rules set in the cabinet, which may hold it back for some seconds on
the page. A widget shown once per session appears to a browser session only once, so a second answer is tried in
another browser or a new private session. To look at it there yourself, ask the user for the address of a page with
the project's script.

## When something goes wrong

- **`INVALID_VALUE`** from `setCustomGameCode`: the message names what to fix (the node is not a custom component,
  the manifest holds a function, its `name` or `componentType` is wrong, the code is of the other kind than the
  component, the file does not register the class, or a file is larger than the cabinet stores: the code up to
  2 MB, the manifest up to 256 KB, the class name up to 61 characters).
- **`HOST_REQUEST_FAILED`**: the cabinet did not name the code, and the message gives its reason. Call again; if it
  repeats, tell the user.
- **The widget does not save after a round**: the cabinet refused to store the code when the widget was saved.
  `ClaspoEditorSDK.save()` answers `SAVE_FAILED` with `details.reason` `CUSTOM_GAME_NOT_STORED` and the cabinet's
  reason in `details.message`; after a Save the user pressed, the editor page's console has the same reason. Tell the
  user; fix the component and run step 4 again, or `undo()` back to the round before, and ask the user to save once
  more.
- **`ACTION_NOT_ALLOWED`**: this editor does not take custom components, or it shows a translation: switch to the
  default language first.
- **The canvas shows "The game is unavailable"**, or "This content is unavailable" for a content component: the
  component threw while it loaded, or did not say it was ready within 10 seconds. `outcome.message` from step 4 has
  the error with its line, and so has the page's console; fix the component and run step 4 again. A round nobody
  saved shows "This content is unavailable" in another browser, which does not have its code: run step 4 again there.
- **You need to see what the component sees**, the values it reads or a state of its own: what it writes to
  `console` goes to its frame's own console, apart from the editor page's, and a thrown error reaches
  `outcome.message` cut to 300 characters. Draw it instead, for one round: put it into the component's own text
  (`JSON.stringify(this.services.form.getValues())`, say), run step 4, look at the Preview on a screenshot, and take
  it out in the next round.
- **A button of a content component opens no page in the Preview**: the handlers are not in the component, having
  come after its first round (`(await ClaspoEditorSDK.getComponent('<componentId>')).props.handlers` lists the ones
  it has); a `viewId` names a page the widget no longer has; the element a handler names was drawn after the
  component started; or a required field of the widget is empty while the action checks the fields (see "Opening a
  page of the widget").
- **`Claspo is not defined`**, or a class that extends nothing: the file ran outside the component's frame, or the
  frame is older than the one that gives `window.Claspo`. Tell the user: the editor has to be on the release that has
  it.
- **A content component throws on `this.services.form`** (`Cannot read properties of null`): the frame is older than
  the one that gives content components the fields. Tell the user: the editor has to be on the release that has it.
- **A quiz's result does not change in the preview**: the answers it counts are not among the export IDs its code
  knows. Read the fields' answers with `ClaspoEditorSDK.describeComponent('<field id>')` and match the code to their
  export IDs, or set them with `setInputOptions` (see "Adding the questions").
- **The right panel keeps the widget's settings when the component is selected**: the editor threw while building
  the component's panel, and the page's console names the throw ("Cannot read properties of undefined (reading
  'map')" at `getOptions` is a `SIZE` key without `options`, see step 3). After the throw the panel stops following
  the selection for every component until the page reloads: fix the manifest, reload the editor and bring the
  rounds back with its Restore now (see "Open the editor"), and run step 4 again.
- **Claude in Chrome answers `Cannot access a chrome-extension:// URL of different extension`** for the editor's tab:
  reload the editor; the rounds since the last save come back with its Restore now (see "Open the editor").
- **The component does not react to a click on the canvas**: by design, a click on the editor's canvas selects a
  custom component and never reaches it, so a game does not play there either. Try it in the editor's Preview.
- **In the preview the game does not start although the form is filled**: when the page has a submit button, the
  game waits for it: the visitor presses the button, then plays, as with every Claspo game.
