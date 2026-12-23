/**
 * The Claspo starter game, a wheel of fortune, written by hand as one file with no build. The frame that
 * runs it puts Claspo's base classes on window.Claspo before this file runs, so the game extends
 * Claspo.BaseGamifiedComponent by name and imports nothing. Its manifest is the JSON file beside it.
 *
 * Methods the base class declares as arrow fields (onSpotlightReady, setGamePhase, ...) are overridden
 * with arrow fields here too: a plain method would lose to the base's field. Handlers given to
 * addEventListener are arrow fields as well, so `this` stays the component.
 */

// the wheel's radius in the units of its SVG's viewBox, -100 to 100
const WHEEL_RADIUS = 100;
// the wheel turns this many full times before it stops on the prize this visitor won
const SPIN_TURNS = 5;

/**
 * Where a sector of the wheel lies: sectors run clockwise from the pointer at the top, so sector 0 starts
 * at the pointer. Angles are in degrees, the way an SVG draws them: 0 points right, 90 points down.
 */
function getSectorAngles(index, count) {
  const sweep = 360 / count;
  const start = index * sweep - 90;

  return {start, end: start + sweep, middle: start + sweep / 2};
}

/** The SVG path of one sector: a slice from the centre of a wheel of the given radius. */
function describeSectorPath(index, count, radius = WHEEL_RADIUS) {
  if (count === 1) {
    return `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`;
  }

  const {start, end} = getSectorAngles(index, count);
  const point = angle => [
    (radius * Math.cos(angle * Math.PI / 180)).toFixed(3),
    (radius * Math.sin(angle * Math.PI / 180)).toFixed(3),
  ].join(' ');
  const largeArc = end - start > 180 ? 1 : 0;

  return `M 0 0 L ${point(start)} A ${radius} ${radius} 0 ${largeArc} 1 ${point(end)} Z`;
}

/**
 * How far the wheel turns, clockwise, to stop with the middle of the won sector under the pointer after
 * `turns` full turns. The wheel starts each game unturned.
 */
function getStopRotation(sectorIndex, sectorCount, turns = SPIN_TURNS) {
  const sweep = 360 / sectorCount;
  const sectorMiddleFromPointer = sectorIndex * sweep + sweep / 2;

  return turns * 360 + (360 - sectorMiddleFromPointer) % 360;
}

// how long the wheel turns before it stops on the prize this visitor won
const SPIN_MS = 4000;
// the result stays on screen this long before the game completes and the lead goes out
const RESULT_HOLD_MS = 1500;
// a wheel whose prizes are not known yet shows this many blank sectors
const PLACEHOLDER_SECTORS = 6;
const LABEL_RADIUS = 62;
const LABEL_MAX_LENGTH = 14;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const TEMPLATE = `
  <style>
    .game {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      text-align: center;
    }

    .game__title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
    }

    .wheel {
      position: relative;
      width: min(280px, 100%);
      aspect-ratio: 1;
    }

    .wheel__disc {
      display: block;
      width: 100%;
      height: 100%;
    }

    .wheel__pointer {
      position: absolute;
      top: -6px;
      left: 50%;
      z-index: 1;
      width: 0;
      height: 0;
      border-left: 12px solid transparent;
      border-right: 12px solid transparent;
      border-top: 22px solid var(--wheel-pointer-color, #333);
      transform: translateX(-50%);
    }

    .wheel__label {
      font-size: 11px;
      font-weight: 700;
    }

    .game__button {
      padding: 12px 28px;
      border: 0;
      border-radius: 24px;
      font: inherit;
      font-weight: 700;
      color: #fff;
      cursor: pointer;
    }

    .game__button:disabled {
      opacity: 0.6;
      cursor: default;
    }

    .game__button:focus-visible {
      outline: 3px solid currentColor;
      outline-offset: 3px;
    }

    .game--ready .game__button:not(:disabled) {
      animation: pulse 1.2s ease-in-out infinite;
    }

    .game__result {
      min-height: 1.4em;
      margin: 0;
      font-size: 18px;
      font-weight: 700;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    @media (prefers-reduced-motion: reduce) {
      .game--ready .game__button:not(:disabled) {
        animation: none;
      }
    }
  </style>
  <div class="game" cl-element="game">
    <h2 class="game__title" cl-element="title"></h2>
    <div class="wheel">
      <div class="wheel__pointer" cl-element="pointer" aria-hidden="true"></div>
      <svg class="wheel__disc" cl-element="disc" viewBox="-100 -100 200 200" aria-hidden="true"></svg>
    </div>
    <button class="game__button" type="button" cl-element="button"></button>
    <p class="game__result" cl-element="result" aria-live="polite"></p>
  </div>
`;

function shortenLabel(label) {
  const text = String(label ?? '');

  return text.length > LABEL_MAX_LENGTH ? `${text.slice(0, LABEL_MAX_LENGTH - 1)}…` : text;
}

/**
 * A wheel of fortune, the starter every custom game grows from. It is written as the built-in games are:
 * a class on BaseGamifiedComponent and its manifest. A widget runs it in a sandboxed frame behind the game
 * proxy, which holds the form, the prize pool and the submit, so the game sees its prizes as ids and
 * labels only.
 *
 * What a game must keep, whatever it draws:
 * - it plays only once the form is valid and the game is ready; otherwise it asks the form to show what
 *   is missing (`onSpinClick`);
 * - on start it calls `onGameStarted()` and `claimAndPublishPrize()` once;
 * - it shows the prize `getPrizeOption()` names - the page decided it before the visitor played;
 * - when its result has been shown, `onGameCompleted()` and then `completeSubmitAction()` send the lead.
 */
class WheelGameComponent extends Claspo.BaseGamifiedComponent {

  timers = [];

  constructor() {
    super();
    this.getRootElement().innerHTML = TEMPLATE;
    this.getElement('button').addEventListener('click', this.onSpinClick);
  }

  connectedCallback() {
    super.connectedCallback();

    // the wheel is drawn once the prizes are known: it has to know where it will stop
    this.connectToPrizePool(() => {
      this.observeProps((prevProps, props) => {
        this.applyAutoAdaptiveStyles(props.adaptiveStyles, props.styles);
        this.render(props.content || {});
      });
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.clearTimers();
  }

  onSpotlightReady = () => {
    this.getElement('game').classList.add('game--ready');
  };

  /** The prizes on the wheel, as ids and labels; blank sectors while there are none. */
  getSectors = () => {
    const options = this.prizePool?.getModel?.()?.options;

    if (Array.isArray(options) && options.length) {
      return options.map(option => ({id: option.id, label: option.label}));
    }

    return Array.from({length: PLACEHOLDER_SECTORS}, (item, index) => ({id: `placeholder-${index}`, label: ''}));
  };

  render = (content) => {
    this.clearTimers();

    const game = this.getElement('game');
    const button = this.getElement('button');

    game.classList.toggle('game--ready', this.isReadyToPlay());
    game.style.setProperty('--wheel-pointer-color', content.altSectorColor || '');
    this.getElement('title').textContent = content.title || '';
    this.getElement('result').textContent = '';
    button.textContent = content.buttonText || '';
    button.style.background = content.sectorColor || '';
    button.disabled = false;
    this.drawWheel(this.getSectors(), content);
  };

  drawWheel = (sectors, content) => {
    const disc = this.getElement('disc');
    const colors = [content.sectorColor, content.altSectorColor];

    disc.style.transition = 'none';
    disc.style.transform = 'rotate(0deg)';
    disc.replaceChildren(...sectors.flatMap((sector, index) => {
      const slice = document.createElementNS(SVG_NAMESPACE, 'path');
      const label = document.createElementNS(SVG_NAMESPACE, 'text');
      const {middle} = getSectorAngles(index, sectors.length);

      // with an odd number of prizes the last sector meets the first in the same colour: it is drawn lighter
      const isLastOfOdd = sectors.length > 1 && sectors.length % 2 === 1 && index === sectors.length - 1;
      // a label in the lower half of the wheel would read upside down: it is turned the other way round
      const isUpsideDown = ((middle + 90) % 360 + 360) % 360 > 90 && ((middle + 90) % 360 + 360) % 360 < 270;

      slice.setAttribute('d', describeSectorPath(index, sectors.length));
      slice.setAttribute('fill', colors[index % 2] || '#999');
      slice.setAttribute('fill-opacity', isLastOfOdd ? '0.7' : '1');
      slice.setAttribute('stroke', '#fff');
      slice.setAttribute('stroke-width', '1');

      label.setAttribute('class', 'wheel__label');
      label.setAttribute('fill', content.labelColor || '#fff');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('dominant-baseline', 'middle');
      // the label sits halfway out along the middle of its sector, its baseline across the sector
      label.setAttribute('transform', isUpsideDown
        ? `rotate(${middle - 90}) translate(0 ${LABEL_RADIUS})`
        : `rotate(${middle + 90}) translate(0 ${-LABEL_RADIUS})`);
      label.textContent = shortenLabel(sector.label);

      return [slice, label];
    }));
  };

  /**
   * As in every built-in game: the game starts once the form is valid and the game is ready, otherwise
   * the form shows what is missing. The prize is claimed as the wheel starts to turn, and the game
   * submits once its result has been shown.
   */
  onSpinClick = () => {
    if (!this.services.form.isValid() || !this.isReadyToPlay()) {
      this.services.form.markAsTouched();
      return;
    }

    this.onGameStarted();
    this.claimAndPublishPrize();

    const sectors = this.getSectors();
    const prize = this.getPrizeOption();
    const wonIndex = Math.max(0, sectors.findIndex(sector => prize && String(sector.id) === String(prize.id)));
    const label = prize?.label || sectors[wonIndex]?.label || '';
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spinMs = reduceMotion ? 0 : SPIN_MS;
    const disc = this.getElement('disc');

    this.getElement('game').classList.remove('game--ready');
    this.getElement('button').disabled = true;
    disc.style.transition = `transform ${spinMs}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)`;
    disc.style.transform = `rotate(${getStopRotation(wonIndex, sectors.length)}deg)`;

    this.timers.push(setTimeout(() => {
      this.getElement('result').textContent = String(this.getProps().content?.resultText || '').replace('{prize}', label);
    }, spinMs));

    this.timers.push(setTimeout(() => {
      this.onGameCompleted().then(() => {
        this.completeSubmitAction();
      });
    }, spinMs + RESULT_HOLD_MS));
  };

  clearTimers = () => {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  };
}

// the frame finds the game's class here, by the name in its manifest
window.clComponentClass_WheelGameComponent = WheelGameComponent;
