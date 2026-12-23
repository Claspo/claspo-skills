/**
 * A game of skill, written by hand as one file with no build: a marker runs along a bar, three presses in the
 * coloured zone win, a miss ends the round and the next press starts a new one. The frame that runs it puts
 * Claspo's base classes on window.Claspo before this file runs, so the game extends
 * Claspo.BaseGamifiedComponent by name and imports nothing. Its manifest is the JSON file beside it.
 *
 * Methods the base class declares as arrow fields (onSpotlightReady, setGamePhase, ...) are overridden
 * with arrow fields here too: a plain method would lose to the base's field. Handlers given to
 * addEventListener are arrow fields as well, so `this` stays the component.
 */

const HITS_TO_WIN = 3;
// the marker's place along the bar is 0 to 100, its speed that many a second, a little more after each hit
const START_SPEED = 55;
const SPEED_STEP = 15;
const ZONE_START = 35;
const ZONE_END = 65;
// a frame counts for this long at most: a tab that was hidden would otherwise throw the marker across the bar
const LONGEST_FRAME_MS = 50;
// the won prize stays on screen this long before the game completes and the lead goes out
const RESULT_HOLD_MS = 1800;

const TEMPLATE = `
  <style>
    .game {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      text-align: center;
    }

    .game__score,
    .game__prompt {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
    }

    .game__prompt {
      min-height: 1.4em;
    }

    .game__area {
      display: block;
      width: 100%;
      max-width: 420px;
      cursor: pointer;
      touch-action: none;
      user-select: none;
    }

    .game__area:focus-visible {
      outline: 3px solid var(--zone-color, #673ab7);
      outline-offset: 3px;
    }

    .game__zone {
      fill: var(--zone-color, #673ab7);
    }
  </style>
  <div class="game" cl-element="game">
    <p class="game__score" cl-element="score" aria-live="polite"></p>
    <svg class="game__area" cl-element="area" viewBox="0 0 320 90" role="button" tabindex="0">
      <rect x="10" y="35" width="300" height="20" rx="10" fill="#e5e7eb"/>
      <rect class="game__zone" x="115" y="35" width="90" height="20"/>
      <rect cl-element="marker" x="7" y="20" width="6" height="50" rx="3" fill="#222"/>
    </svg>
    <p class="game__prompt" cl-element="prompt" aria-live="polite"></p>
  </div>
`;

/**
 * What a game of skill must keep, whatever it draws:
 * - the press that starts a round, the first one or the one after a loss, asks for the widget's required fields
 *   before anything of the round changes (`onPress`);
 * - every round starts in one place, which sets everything back (`startRound`), and only the win is final;
 * - the prize is taken once, at the win (`winGame`), never when a round starts: a lost round would use up a code;
 * - when the prize has been shown, `onGameCompleted()` and then `completeSubmitAction()` send the lead.
 */
class StopTheMarkerGameComponent extends Claspo.BaseGamifiedComponent {

  // 'waiting' for the first press, 'playing' a round, a round 'lost', or 'won'
  stage = 'waiting';
  hits = 0;
  position = 0;
  direction = 1;
  lastFrameAt = 0;
  frameRequest = 0;
  resultTimer = 0;

  constructor() {
    super();
    this.getRootElement().innerHTML = TEMPLATE;
    this.getElement('area').addEventListener('pointerdown', this.onPress);
    this.getElement('area').addEventListener('keydown', this.onKeyDown);
  }

  connectedCallback() {
    super.connectedCallback();

    this.connectToPrizePool(() => {
      this.observeProps((prevProps, props) => {
        this.applyAutoAdaptiveStyles(props.adaptiveStyles, props.styles);
        this.render();
      });
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    cancelAnimationFrame(this.frameRequest);
    clearTimeout(this.resultTimer);
  }

  /** The required fields are filled in: the prompt changes from "fill in the fields" to "press to start". */
  onSpotlightReady = () => {
    this.render();
  };

  render = () => {
    const content = this.getProps().content || {};
    const prompts = {
      waiting: this.isReadyToPlay() ? content.startPrompt : content.fieldsPrompt,
      playing: content.playPrompt,
      lost: content.lostPrompt,
      won: String(content.wonText || '').replace('{prize}', this.getPrizeOption()?.label || ''),
    };

    this.getElement('game').style.setProperty('--zone-color', content.zoneColor || '');
    this.getElement('area').setAttribute('aria-label', content.playPrompt || '');
    this.getElement('score').textContent = `${this.hits} / ${HITS_TO_WIN}`;
    this.getElement('prompt').textContent = prompts[this.stage] || '';
    this.drawMarker();
  };

  drawMarker = () => {
    this.getElement('marker').setAttribute('transform', `translate(${this.position * 3} 0)`);
  };

  onKeyDown = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.onPress();
    }
  };

  onPress = () => {
    if (this.stage === 'won') {
      return;
    }

    if (this.stage === 'playing') {
      this.stopMarker();
      return;
    }

    if (!this.services.form.isValid() || !this.isReadyToPlay()) {
      this.services.form.markAsTouched();
      return;
    }

    this.startRound();
  };

  startRound = () => {
    this.stage = 'playing';
    this.hits = 0;
    this.sendMarker();
    this.lastFrameAt = 0;
    this.render();
    this.frameRequest = requestAnimationFrame(this.moveMarker);
  };

  /** Puts the marker back at the start of the bar. */
  sendMarker = () => {
    this.position = 0;
    this.direction = 1;
  };

  /** Moves the marker by the time that has passed: one screen draws 60 frames a second, another 120. */
  moveMarker = (now) => {
    const seconds = this.lastFrameAt ? Math.min(now - this.lastFrameAt, LONGEST_FRAME_MS) / 1000 : 0;
    const speed = START_SPEED + SPEED_STEP * this.hits;

    this.lastFrameAt = now;
    this.position = Math.min(100, Math.max(0, this.position + this.direction * speed * seconds));

    if (this.position === 100) {
      this.direction = -1;
    } else if (this.position === 0) {
      this.direction = 1;
    }

    this.drawMarker();
    this.frameRequest = requestAnimationFrame(this.moveMarker);
  };

  stopMarker = () => {
    if (this.position < ZONE_START || this.position > ZONE_END) {
      this.loseRound();
      return;
    }

    this.hits += 1;

    if (this.hits === HITS_TO_WIN) {
      this.winGame();
      return;
    }

    this.sendMarker();
    this.render();
  };

  loseRound = () => {
    cancelAnimationFrame(this.frameRequest);
    this.stage = 'lost';
    this.render();
  };

  winGame = () => {
    cancelAnimationFrame(this.frameRequest);
    this.stage = 'won';
    this.onGameStarted();
    this.claimAndPublishPrize();
    this.render();

    this.resultTimer = setTimeout(() => {
      this.onGameCompleted().then(() => {
        this.completeSubmitAction();
      });
    }, RESULT_HOLD_MS);
  };
}

window.clComponentClass_StopTheMarkerGameComponent = StopTheMarkerGameComponent;
