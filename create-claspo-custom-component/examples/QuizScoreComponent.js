/**
 * A quiz's result, written by hand as one file with no build: it reads the answers the visitor has chosen
 * in the widget's own fields, adds up their points and shows the score with the result it falls into. The
 * frame that runs it puts Claspo's base classes on window.Claspo before this file runs, so the component
 * extends Claspo.WcElement by name and imports nothing. Its manifest is the JSON file beside it.
 *
 * The quiz counts answers by the export IDs the widget's fields give them (q1_a, q1_b, ...): every answer
 * it counts has an export ID of its own, so a question's text and its answers' labels can change freely.
 */

// the points each answer brings, by its export ID; an answer that is not here brings none
const POINTS = {
  q1_a: 3,
  q1_b: 2,
  q1_c: 1,
  q2_a: 3,
  q2_b: 2,
  q2_c: 1,
};

// from the highest score down: the first result whose score the visitor reaches is theirs
const RESULTS = [
  {minScore: 5, label: 'Oily skin'},
  {minScore: 3, label: 'Combination skin'},
  {minScore: 0, label: 'Dry skin'},
];

const TEMPLATE = `
  <style>
    .quiz-score {
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: center;
    }

    .quiz-score__title {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
    }

    .quiz-score__score {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: var(--quiz-accent-color, currentColor);
    }

    .quiz-score__result {
      min-height: 1.4em;
      margin: 0;
      font-size: 16px;
    }
  </style>
  <div class="quiz-score">
    <h2 class="quiz-score__title" cl-element="title"></h2>
    <p class="quiz-score__score" cl-element="score" aria-live="polite"></p>
    <p class="quiz-score__result" cl-element="result"></p>
  </div>
`;

/**
 * The export IDs of the answers chosen in one field's value. A radio group or a dropdown keeps its chosen
 * answer as {id, exportId}; a checkbox list or choice buttons keep the chosen ones as
 * {[answerId]: exportId}. Any other value, such as a text typed or a consent given, chooses no answer.
 */
function getChosenExportIds(value) {
  if (!value || typeof value !== 'object') {
    return [];
  }

  if (typeof value.exportId === 'string') {
    return [value.exportId];
  }

  return Object.values(value).filter(exportId => typeof exportId === 'string');
}

/** The visitor's score: the points of every answer chosen in any field, or null while no answer counts. */
function getScore(values) {
  const countedExportIds = Object.values(values)
    .flatMap(getChosenExportIds)
    .filter(exportId => Object.prototype.hasOwnProperty.call(POINTS, exportId));

  return countedExportIds.length
    ? countedExportIds.reduce((score, exportId) => score + POINTS[exportId], 0)
    : null;
}

/**
 * A content component: it hands out no prize, and the page sends it the fields the visitor has filled in,
 * the ones a submit would send. `this.services.form.getValues()` answers at once, and
 * `this.services.form.on('change', ...)` hears every change until its `off()`.
 */
class QuizScoreComponent extends Claspo.WcElement {

  formSubscription = null;

  constructor() {
    super();
    this.getRootElement().innerHTML = TEMPLATE;
  }

  connectedCallback() {
    super.connectedCallback();

    this.observeProps((prevProps, props) => {
      this.applyAutoAdaptiveStyles(props.adaptiveStyles, props.styles);
      this.render();
    });

    this.formSubscription = this.services.form.on('change', this.render);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.formSubscription?.off();
  }

  render = () => {
    const content = this.getProps().content || {};
    const score = getScore(this.services.form.getValues());
    const result = score === null ? null : RESULTS.find(candidate => score >= candidate.minScore);

    this.getHostElement().style.setProperty('--quiz-accent-color', content.accentColor || '');
    this.getElement('title').textContent = content.title || '';
    this.getElement('score').textContent = score === null
      ? content.emptyText || ''
      : String(content.scoreText || '').replace('{score}', String(score));
    this.getElement('result').textContent = result ? result.label : '';
  };
}

window.clComponentClass_QuizScoreComponent = QuizScoreComponent;
