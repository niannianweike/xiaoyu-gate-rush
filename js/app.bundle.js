(() => {
  // vendor/ts-fsrs/index.mjs
  var State = /* @__PURE__ */ ((State2) => {
    State2[State2["New"] = 0] = "New";
    State2[State2["Learning"] = 1] = "Learning";
    State2[State2["Review"] = 2] = "Review";
    State2[State2["Relearning"] = 3] = "Relearning";
    return State2;
  })(State || {});
  var Rating = /* @__PURE__ */ ((Rating2) => {
    Rating2[Rating2["Manual"] = 0] = "Manual";
    Rating2[Rating2["Again"] = 1] = "Again";
    Rating2[Rating2["Hard"] = 2] = "Hard";
    Rating2[Rating2["Good"] = 3] = "Good";
    Rating2[Rating2["Easy"] = 4] = "Easy";
    return Rating2;
  })(Rating || {});
  var TypeConvert = class _TypeConvert {
    static card(card) {
      return {
        ...card,
        state: _TypeConvert.state(card.state),
        due: _TypeConvert.time(card.due),
        last_review: card.last_review ? _TypeConvert.time(card.last_review) : void 0
      };
    }
    static rating(value) {
      if (typeof value === "string") {
        const firstLetter = value.charAt(0).toUpperCase();
        const restOfString = value.slice(1).toLowerCase();
        const ret = Rating[`${firstLetter}${restOfString}`];
        if (ret === void 0) {
          throw new Error(`Invalid rating:[${value}]`);
        }
        return ret;
      } else if (typeof value === "number") {
        return value;
      }
      throw new Error(`Invalid rating:[${value}]`);
    }
    static state(value) {
      if (typeof value === "string") {
        const firstLetter = value.charAt(0).toUpperCase();
        const restOfString = value.slice(1).toLowerCase();
        const ret = State[`${firstLetter}${restOfString}`];
        if (ret === void 0) {
          throw new Error(`Invalid state:[${value}]`);
        }
        return ret;
      } else if (typeof value === "number") {
        return value;
      }
      throw new Error(`Invalid state:[${value}]`);
    }
    static time(value) {
      const date = new Date(value);
      if (typeof value === "object" && value !== null && !Number.isNaN(Date.parse(value) || +date)) {
        return date;
      } else if (typeof value === "string") {
        const timestamp = Date.parse(value);
        if (!Number.isNaN(timestamp)) {
          return new Date(timestamp);
        } else {
          throw new Error(`Invalid date:[${value}]`);
        }
      } else if (typeof value === "number") {
        return new Date(value);
      }
      throw new Error(`Invalid date:[${value}]`);
    }
    static review_log(log) {
      return {
        ...log,
        due: _TypeConvert.time(log.due),
        rating: _TypeConvert.rating(log.rating),
        state: _TypeConvert.state(log.state),
        review: _TypeConvert.time(log.review)
      };
    }
  };
  Date.prototype.scheduler = function(t, isDay) {
    return date_scheduler(this, t, isDay);
  };
  Date.prototype.diff = function(pre, unit) {
    return date_diff(this, pre, unit);
  };
  Date.prototype.format = function() {
    return formatDate(this);
  };
  Date.prototype.dueFormat = function(last_review, unit, timeUnit) {
    return show_diff_message(this, last_review, unit, timeUnit);
  };
  function date_scheduler(now, t, isDay) {
    return new Date(
      isDay ? TypeConvert.time(now).getTime() + t * 24 * 60 * 60 * 1e3 : TypeConvert.time(now).getTime() + t * 60 * 1e3
    );
  }
  function date_diff(now, pre, unit) {
    if (!now || !pre) {
      throw new Error("Invalid date");
    }
    const diff = TypeConvert.time(now).getTime() - TypeConvert.time(pre).getTime();
    let r = 0;
    switch (unit) {
      case "days":
        r = Math.floor(diff / (24 * 60 * 60 * 1e3));
        break;
      case "minutes":
        r = Math.floor(diff / (60 * 1e3));
        break;
    }
    return r;
  }
  function formatDate(dateInput) {
    const date = TypeConvert.time(dateInput);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    return `${year}-${padZero(month)}-${padZero(day)} ${padZero(hours)}:${padZero(
      minutes
    )}:${padZero(seconds)}`;
  }
  function padZero(num) {
    return num < 10 ? `0${num}` : `${num}`;
  }
  var TIMEUNIT = [60, 60, 24, 31, 12];
  var TIMEUNITFORMAT = ["second", "min", "hour", "day", "month", "year"];
  function show_diff_message(due, last_review, unit, timeUnit = TIMEUNITFORMAT) {
    due = TypeConvert.time(due);
    last_review = TypeConvert.time(last_review);
    if (timeUnit.length !== TIMEUNITFORMAT.length) {
      timeUnit = TIMEUNITFORMAT;
    }
    let diff = due.getTime() - last_review.getTime();
    let i = 0;
    diff /= 1e3;
    for (i = 0; i < TIMEUNIT.length; i++) {
      if (diff < TIMEUNIT[i]) {
        break;
      } else {
        diff /= TIMEUNIT[i];
      }
    }
    return `${Math.floor(diff)}${unit ? timeUnit[i] : ""}`;
  }
  var Grades = Object.freeze([
    Rating.Again,
    Rating.Hard,
    Rating.Good,
    Rating.Easy
  ]);
  var FUZZ_RANGES = [
    {
      start: 2.5,
      end: 7,
      factor: 0.15
    },
    {
      start: 7,
      end: 20,
      factor: 0.1
    },
    {
      start: 20,
      end: Infinity,
      factor: 0.05
    }
  ];
  function get_fuzz_range(interval, elapsed_days, maximum_interval) {
    let delta = 1;
    for (const range of FUZZ_RANGES) {
      delta += range.factor * Math.max(Math.min(interval, range.end) - range.start, 0);
    }
    interval = Math.min(interval, maximum_interval);
    let min_ivl = Math.max(2, Math.round(interval - delta));
    const max_ivl = Math.min(Math.round(interval + delta), maximum_interval);
    if (interval > elapsed_days) {
      min_ivl = Math.max(min_ivl, elapsed_days + 1);
    }
    min_ivl = Math.min(min_ivl, max_ivl);
    return { min_ivl, max_ivl };
  }
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
  function dateDiffInDays(last, cur) {
    const utc1 = Date.UTC(
      last.getUTCFullYear(),
      last.getUTCMonth(),
      last.getUTCDate()
    );
    const utc2 = Date.UTC(
      cur.getUTCFullYear(),
      cur.getUTCMonth(),
      cur.getUTCDate()
    );
    return Math.floor(
      (utc2 - utc1) / 864e5
      /** 1000 * 60 * 60 * 24*/
    );
  }
  var ConvertStepUnitToMinutes = (step) => {
    const unit = step.slice(-1);
    const value = parseInt(step.slice(0, -1), 10);
    if (Number.isNaN(value) || !Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid step value: ${step}`);
    }
    switch (unit) {
      case "m":
        return value;
      case "h":
        return value * 60;
      case "d":
        return value * 1440;
      default:
        throw new Error(`Invalid step unit: ${step}, expected m/h/d`);
    }
  };
  var BasicLearningStepsStrategy = (params, state, cur_step) => {
    const learning_steps = state === State.Relearning || state === State.Review ? params.relearning_steps : params.learning_steps;
    const steps_length = learning_steps.length;
    if (steps_length === 0 || cur_step >= steps_length) return {};
    const firstStep = learning_steps[0];
    const toMinutes = ConvertStepUnitToMinutes;
    const getAgainInterval = () => {
      return toMinutes(firstStep);
    };
    const getHardInterval = () => {
      if (steps_length === 1) return Math.round(toMinutes(firstStep) * 1.5);
      const nextStep = learning_steps[1];
      return Math.round((toMinutes(firstStep) + toMinutes(nextStep)) / 2);
    };
    const getStepInfo = (index) => {
      if (index < 0 || index >= steps_length) {
        return null;
      } else {
        return learning_steps[index];
      }
    };
    const getGoodMinutes = (step) => {
      return toMinutes(step);
    };
    const result = {};
    const step_info = getStepInfo(Math.max(0, cur_step));
    if (state === State.Review) {
      result[Rating.Again] = {
        scheduled_minutes: toMinutes(step_info),
        next_step: 0
      };
      return result;
    } else {
      result[Rating.Again] = {
        scheduled_minutes: getAgainInterval(),
        next_step: 0
      };
      result[Rating.Hard] = {
        scheduled_minutes: getHardInterval(),
        next_step: cur_step
      };
      const next_info = getStepInfo(cur_step + 1);
      if (next_info) {
        const nextMin = getGoodMinutes(next_info);
        if (nextMin) {
          result[Rating.Good] = {
            scheduled_minutes: Math.round(nextMin),
            next_step: cur_step + 1
          };
        }
      }
    }
    return result;
  };
  function DefaultInitSeedStrategy() {
    const time = this.review_time.getTime();
    const reps = this.current.reps;
    const mul = this.current.difficulty * this.current.stability;
    return `${time}_${reps}_${mul}`;
  }
  var StrategyMode = /* @__PURE__ */ ((StrategyMode2) => {
    StrategyMode2["SCHEDULER"] = "Scheduler";
    StrategyMode2["LEARNING_STEPS"] = "LearningSteps";
    StrategyMode2["SEED"] = "Seed";
    return StrategyMode2;
  })(StrategyMode || {});
  var AbstractScheduler = class {
    last;
    current;
    review_time;
    next = /* @__PURE__ */ new Map();
    algorithm;
    strategies;
    elapsed_days = 0;
    // init
    constructor(card, now, algorithm, strategies) {
      this.algorithm = algorithm;
      this.last = TypeConvert.card(card);
      this.current = TypeConvert.card(card);
      this.review_time = TypeConvert.time(now);
      this.strategies = strategies;
      this.init();
    }
    checkGrade(grade) {
      if (!Number.isFinite(grade) || grade < 0 || grade > 4) {
        throw new Error(`Invalid grade "${grade}",expected 1-4`);
      }
    }
    init() {
      const { state, last_review } = this.current;
      let interval = 0;
      if (state !== State.New && last_review) {
        interval = dateDiffInDays(last_review, this.review_time);
      }
      this.current.last_review = this.review_time;
      this.elapsed_days = interval;
      this.current.elapsed_days = interval;
      this.current.reps += 1;
      let seed_strategy = DefaultInitSeedStrategy;
      if (this.strategies) {
        const custom_strategy = this.strategies.get(StrategyMode.SEED);
        if (custom_strategy) {
          seed_strategy = custom_strategy;
        }
      }
      this.algorithm.seed = seed_strategy.call(this);
    }
    preview() {
      return {
        [Rating.Again]: this.review(Rating.Again),
        [Rating.Hard]: this.review(Rating.Hard),
        [Rating.Good]: this.review(Rating.Good),
        [Rating.Easy]: this.review(Rating.Easy),
        [Symbol.iterator]: this.previewIterator.bind(this)
      };
    }
    *previewIterator() {
      for (const grade of Grades) {
        yield this.review(grade);
      }
    }
    review(grade) {
      const { state } = this.last;
      let item;
      this.checkGrade(grade);
      switch (state) {
        case State.New:
          item = this.newState(grade);
          break;
        case State.Learning:
        case State.Relearning:
          item = this.learningState(grade);
          break;
        case State.Review:
          item = this.reviewState(grade);
          break;
      }
      return item;
    }
    buildLog(rating) {
      const { last_review, due, elapsed_days } = this.last;
      return {
        rating,
        state: this.current.state,
        due: last_review || due,
        stability: this.current.stability,
        difficulty: this.current.difficulty,
        elapsed_days: this.elapsed_days,
        last_elapsed_days: elapsed_days,
        scheduled_days: this.current.scheduled_days,
        learning_steps: this.current.learning_steps,
        review: this.review_time
      };
    }
  };
  var Alea = class {
    c;
    s0;
    s1;
    s2;
    constructor(seed) {
      const mash = Mash();
      this.c = 1;
      this.s0 = mash(" ");
      this.s1 = mash(" ");
      this.s2 = mash(" ");
      if (seed == null) seed = Date.now();
      this.s0 -= mash(seed);
      if (this.s0 < 0) this.s0 += 1;
      this.s1 -= mash(seed);
      if (this.s1 < 0) this.s1 += 1;
      this.s2 -= mash(seed);
      if (this.s2 < 0) this.s2 += 1;
    }
    next() {
      const t = 2091639 * this.s0 + this.c * 23283064365386963e-26;
      this.s0 = this.s1;
      this.s1 = this.s2;
      this.c = t | 0;
      this.s2 = t - this.c;
      return this.s2;
    }
    set state(state) {
      this.c = state.c;
      this.s0 = state.s0;
      this.s1 = state.s1;
      this.s2 = state.s2;
    }
    get state() {
      return {
        c: this.c,
        s0: this.s0,
        s1: this.s1,
        s2: this.s2
      };
    }
  };
  function Mash() {
    let n = 4022871197;
    return function mash(data) {
      data = String(data);
      for (let i = 0; i < data.length; i++) {
        n += data.charCodeAt(i);
        let h = 0.02519603282416938 * n;
        n = h >>> 0;
        h -= n;
        h *= n;
        n = h >>> 0;
        h -= n;
        n += h * 4294967296;
      }
      return (n >>> 0) * 23283064365386963e-26;
    };
  }
  function alea(seed) {
    const xg = new Alea(seed);
    const prng = () => xg.next();
    prng.int32 = () => xg.next() * 4294967296 | 0;
    prng.double = () => prng() + (prng() * 2097152 | 0) * 11102230246251565e-32;
    prng.state = () => xg.state;
    prng.importState = (state) => {
      xg.state = state;
      return prng;
    };
    return prng;
  }
  var version = "5.2.3";
  var default_request_retention = 0.9;
  var default_maximum_interval = 36500;
  var default_enable_fuzz = false;
  var default_enable_short_term = true;
  var default_learning_steps = Object.freeze([
    "1m",
    "10m"
  ]);
  var default_relearning_steps = Object.freeze([
    "10m"
  ]);
  var FSRSVersion = `v${version} using FSRS-6.0`;
  var S_MIN = 1e-3;
  var INIT_S_MAX = 100;
  var FSRS5_DEFAULT_DECAY = 0.5;
  var FSRS6_DEFAULT_DECAY = 0.1542;
  var default_w = Object.freeze([
    0.212,
    1.2931,
    2.3065,
    8.2956,
    6.4133,
    0.8334,
    3.0194,
    1e-3,
    1.8722,
    0.1666,
    0.796,
    1.4835,
    0.0614,
    0.2629,
    1.6483,
    0.6014,
    1.8729,
    0.5425,
    0.0912,
    0.0658,
    FSRS6_DEFAULT_DECAY
  ]);
  var W17_W18_Ceiling = 2;
  var CLAMP_PARAMETERS = (w17_w18_ceiling, enable_short_term = default_enable_short_term) => [
    [S_MIN, INIT_S_MAX],
    [S_MIN, INIT_S_MAX],
    [S_MIN, INIT_S_MAX],
    [S_MIN, INIT_S_MAX],
    [1, 10],
    [1e-3, 4],
    [1e-3, 4],
    [1e-3, 0.75],
    [0, 4.5],
    [0, 0.8],
    [1e-3, 3.5],
    [1e-3, 5],
    [1e-3, 0.25],
    [1e-3, 0.9],
    [0, 4],
    [0, 1],
    [1, 6],
    [0, w17_w18_ceiling],
    [0, w17_w18_ceiling],
    [
      enable_short_term ? 0.01 : 0,
      0.8
    ],
    [0.1, 0.8]
  ];
  var clipParameters = (parameters, numRelearningSteps, enableShortTerm = default_enable_short_term) => {
    let w17_w18_ceiling = W17_W18_Ceiling;
    if (Math.max(0, numRelearningSteps) > 1) {
      const value = -(Math.log(parameters[11]) + Math.log(Math.pow(2, parameters[13]) - 1) + parameters[14] * 0.3) / numRelearningSteps;
      w17_w18_ceiling = clamp(+value.toFixed(8), 0.01, 2);
    }
    const clip = CLAMP_PARAMETERS(w17_w18_ceiling, enableShortTerm).slice(
      0,
      parameters.length
    );
    return clip.map(
      ([min, max], index) => clamp(parameters[index] || 0, min, max)
    );
  };
  var migrateParameters = (parameters, numRelearningSteps = 0, enableShortTerm = default_enable_short_term) => {
    if (parameters === void 0) {
      return [...default_w];
    }
    switch (parameters.length) {
      case 21:
        return clipParameters(
          Array.from(parameters),
          numRelearningSteps,
          enableShortTerm
        );
      case 19:
        console.debug("[FSRS-6]auto fill w from 19 to 21 length");
        return clipParameters(
          Array.from(parameters),
          numRelearningSteps,
          enableShortTerm
        ).concat([0, FSRS5_DEFAULT_DECAY]);
      case 17: {
        const w = clipParameters(
          Array.from(parameters),
          numRelearningSteps,
          enableShortTerm
        );
        w[4] = +(w[5] * 2 + w[4]).toFixed(8);
        w[5] = +(Math.log(w[5] * 3 + 1) / 3).toFixed(8);
        w[6] = +(w[6] + 0.5).toFixed(8);
        console.debug("[FSRS-6]auto fill w from 17 to 21 length");
        return w.concat([0, 0, 0, FSRS5_DEFAULT_DECAY]);
      }
      default:
        console.warn("[FSRS]Invalid parameters length, using default parameters");
        return [...default_w];
    }
  };
  var generatorParameters = (props) => {
    const learning_steps = Array.isArray(props?.learning_steps) ? props.learning_steps : default_learning_steps;
    const relearning_steps = Array.isArray(props?.relearning_steps) ? props.relearning_steps : default_relearning_steps;
    const enable_short_term = props?.enable_short_term ?? default_enable_short_term;
    const w = migrateParameters(
      props?.w,
      relearning_steps.length,
      enable_short_term
    );
    return {
      request_retention: props?.request_retention || default_request_retention,
      maximum_interval: props?.maximum_interval || default_maximum_interval,
      w,
      enable_fuzz: props?.enable_fuzz ?? default_enable_fuzz,
      enable_short_term,
      learning_steps,
      relearning_steps
    };
  };
  function createEmptyCard(now, afterHandler) {
    const emptyCard = {
      due: now ? TypeConvert.time(now) : /* @__PURE__ */ new Date(),
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      learning_steps: 0,
      state: State.New,
      last_review: void 0
    };
    if (afterHandler && typeof afterHandler === "function") {
      return afterHandler(emptyCard);
    } else {
      return emptyCard;
    }
  }
  var computeDecayFactor = (decayOrParams) => {
    const decay = typeof decayOrParams === "number" ? -decayOrParams : -decayOrParams[20];
    const factor = Math.exp(Math.pow(decay, -1) * Math.log(0.9)) - 1;
    return { decay, factor: +factor.toFixed(8) };
  };
  function forgetting_curve(decayOrParams, elapsed_days, stability) {
    const { decay, factor } = computeDecayFactor(decayOrParams);
    return +Math.pow(1 + factor * elapsed_days / stability, decay).toFixed(8);
  }
  var FSRSAlgorithm = class {
    param;
    intervalModifier;
    _seed;
    constructor(params) {
      this.param = new Proxy(
        generatorParameters(params),
        this.params_handler_proxy()
      );
      this.intervalModifier = this.calculate_interval_modifier(
        this.param.request_retention
      );
      this.forgetting_curve = forgetting_curve.bind(this, this.param.w);
    }
    get interval_modifier() {
      return this.intervalModifier;
    }
    set seed(seed) {
      this._seed = seed;
    }
    /**
     * @see https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm#fsrs-5
     *
     * The formula used is: $$I(r,s) = (r^{\frac{1}{DECAY}} - 1) / FACTOR \times s$$
     * @param request_retention 0<request_retention<=1,Requested retention rate
     * @throws {Error} Requested retention rate should be in the range (0,1]
     */
    calculate_interval_modifier(request_retention) {
      if (request_retention <= 0 || request_retention > 1) {
        throw new Error("Requested retention rate should be in the range (0,1]");
      }
      const { decay, factor } = computeDecayFactor(this.param.w);
      return +((Math.pow(request_retention, 1 / decay) - 1) / factor).toFixed(8);
    }
    /**
     * Get the parameters of the algorithm.
     */
    get parameters() {
      return this.param;
    }
    /**
     * Set the parameters of the algorithm.
     * @param params Partial<FSRSParameters>
     */
    set parameters(params) {
      this.update_parameters(params);
    }
    params_handler_proxy() {
      const _this = this;
      return {
        set: function(target, prop, value) {
          if (prop === "request_retention" && Number.isFinite(value)) {
            _this.intervalModifier = _this.calculate_interval_modifier(
              Number(value)
            );
          } else if (prop === "w") {
            value = migrateParameters(
              value,
              target.relearning_steps.length,
              target.enable_short_term
            );
            _this.forgetting_curve = forgetting_curve.bind(this, value);
            _this.intervalModifier = _this.calculate_interval_modifier(
              Number(target.request_retention)
            );
          }
          Reflect.set(target, prop, value);
          return true;
        }
      };
    }
    update_parameters(params) {
      const _params = generatorParameters(params);
      for (const key in _params) {
        const paramKey = key;
        this.param[paramKey] = _params[paramKey];
      }
    }
    /**
       * The formula used is :
       * $$ S_0(G) = w_{G-1}$$
       * $$S_0 = \max \lbrace S_0,0.1\rbrace $$
    
       * @param g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
       * @return Stability (interval when R=90%)
       */
    init_stability(g) {
      return Math.max(this.param.w[g - 1], 0.1);
    }
    /**
     * The formula used is :
     * $$D_0(G) = w_4 - e^{(G-1) \cdot w_5} + 1 $$
     * $$D_0 = \min \lbrace \max \lbrace D_0(G),1 \rbrace,10 \rbrace$$
     * where the $$D_0(1)=w_4$$ when the first rating is good.
     *
     * @param {Grade} g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
     * @return {number} Difficulty $$D \in [1,10]$$
     */
    init_difficulty(g) {
      const d = this.param.w[4] - Math.exp((g - 1) * this.param.w[5]) + 1;
      return +d.toFixed(8);
    }
    /**
     * If fuzzing is disabled or ivl is less than 2.5, it returns the original interval.
     * @param {number} ivl - The interval to be fuzzed.
     * @param {number} elapsed_days t days since the last review
     * @return {number} - The fuzzed interval.
     **/
    apply_fuzz(ivl, elapsed_days) {
      if (!this.param.enable_fuzz || ivl < 2.5) return Math.round(ivl);
      const generator = alea(this._seed);
      const fuzz_factor = generator();
      const { min_ivl, max_ivl } = get_fuzz_range(
        ivl,
        elapsed_days,
        this.param.maximum_interval
      );
      return Math.floor(fuzz_factor * (max_ivl - min_ivl + 1) + min_ivl);
    }
    /**
     *   @see The formula used is : {@link FSRSAlgorithm.calculate_interval_modifier}
     *   @param {number} s - Stability (interval when R=90%)
     *   @param {number} elapsed_days t days since the last review
     */
    next_interval(s, elapsed_days) {
      const newInterval = Math.min(
        Math.max(1, Math.round(s * this.intervalModifier)),
        this.param.maximum_interval
      );
      return this.apply_fuzz(newInterval, elapsed_days);
    }
    /**
     * @see https://github.com/open-spaced-repetition/fsrs4anki/issues/697
     */
    linear_damping(delta_d, old_d) {
      return +(delta_d * (10 - old_d) / 9).toFixed(8);
    }
    /**
     * The formula used is :
     * $$\text{delta}_d = -w_6 \cdot (g - 3)$$
     * $$\text{next}_d = D + \text{linear damping}(\text{delta}_d , D)$$
     * $$D^\prime(D,R) = w_7 \cdot D_0(4) +(1 - w_7) \cdot \text{next}_d$$
     * @param {number} d Difficulty $$D \in [1,10]$$
     * @param {Grade} g Grade (rating at Anki) [1.again,2.hard,3.good,4.easy]
     * @return {number} $$\text{next}_D$$
     */
    next_difficulty(d, g) {
      const delta_d = -this.param.w[6] * (g - 3);
      const next_d = d + this.linear_damping(delta_d, d);
      return clamp(
        this.mean_reversion(this.init_difficulty(Rating.Easy), next_d),
        1,
        10
      );
    }
    /**
     * The formula used is :
     * $$w_7 \cdot \text{init} +(1 - w_7) \cdot \text{current}$$
     * @param {number} init $$w_2 : D_0(3) = w_2 + (R-2) \cdot w_3= w_2$$
     * @param {number} current $$D - w_6 \cdot (R - 2)$$
     * @return {number} difficulty
     */
    mean_reversion(init2, current) {
      return +(this.param.w[7] * init2 + (1 - this.param.w[7]) * current).toFixed(
        8
      );
    }
    /**
     * The formula used is :
     * $$S^\prime_r(D,S,R,G) = S\cdot(e^{w_8}\cdot (11-D)\cdot S^{-w_9}\cdot(e^{w_{10}\cdot(1-R)}-1)\cdot w_{15}(\text{if} G=2) \cdot w_{16}(\text{if} G=4)+1)$$
     * @param {number} d Difficulty D \in [1,10]
     * @param {number} s Stability (interval when R=90%)
     * @param {number} r Retrievability (probability of recall)
     * @param {Grade} g Grade (Rating[0.again,1.hard,2.good,3.easy])
     * @return {number} S^\prime_r new stability after recall
     */
    next_recall_stability(d, s, r, g) {
      const hard_penalty = Rating.Hard === g ? this.param.w[15] : 1;
      const easy_bound = Rating.Easy === g ? this.param.w[16] : 1;
      return +clamp(
        s * (1 + Math.exp(this.param.w[8]) * (11 - d) * Math.pow(s, -this.param.w[9]) * (Math.exp((1 - r) * this.param.w[10]) - 1) * hard_penalty * easy_bound),
        S_MIN,
        36500
      ).toFixed(8);
    }
    /**
     * The formula used is :
     * $$S^\prime_f(D,S,R) = w_{11}\cdot D^{-w_{12}}\cdot ((S+1)^{w_{13}}-1) \cdot e^{w_{14}\cdot(1-R)}$$
     * enable_short_term = true : $$S^\prime_f \in \min \lbrace \max \lbrace S^\prime_f,0.01\rbrace, \frac{S}{e^{w_{17} \cdot w_{18}}} \rbrace$$
     * enable_short_term = false : $$S^\prime_f \in \min \lbrace \max \lbrace S^\prime_f,0.01\rbrace, S \rbrace$$
     * @param {number} d Difficulty D \in [1,10]
     * @param {number} s Stability (interval when R=90%)
     * @param {number} r Retrievability (probability of recall)
     * @return {number} S^\prime_f new stability after forgetting
     */
    next_forget_stability(d, s, r) {
      return +clamp(
        this.param.w[11] * Math.pow(d, -this.param.w[12]) * (Math.pow(s + 1, this.param.w[13]) - 1) * Math.exp((1 - r) * this.param.w[14]),
        S_MIN,
        36500
      ).toFixed(8);
    }
    /**
     * The formula used is :
     * $$S^\prime_s(S,G) = S \cdot e^{w_{17} \cdot (G-3+w_{18})}$$
     * @param {number} s Stability (interval when R=90%)
     * @param {Grade} g Grade (Rating[0.again,1.hard,2.good,3.easy])
     */
    next_short_term_stability(s, g) {
      const sinc = Math.pow(s, -this.param.w[19]) * Math.exp(this.param.w[17] * (g - 3 + this.param.w[18]));
      const maskedSinc = g >= 3 ? Math.max(sinc, 1) : sinc;
      return +clamp(s * maskedSinc, S_MIN, 36500).toFixed(8);
    }
    /**
     * The formula used is :
     * $$R(t,S) = (1 + \text{FACTOR} \times \frac{t}{9 \cdot S})^{\text{DECAY}}$$
     * @param {number} elapsed_days t days since the last review
     * @param {number} stability Stability (interval when R=90%)
     * @return {number} r Retrievability (probability of recall)
     */
    forgetting_curve;
    /**
     * Calculates the next state of memory based on the current state, time elapsed, and grade.
     *
     * @param memory_state - The current state of memory, which can be null.
     * @param t - The time elapsed since the last review.
     * @param {Rating} g Grade (Rating[0.Manual,1.Again,2.Hard,3.Good,4.Easy])
     * @returns The next state of memory with updated difficulty and stability.
     */
    next_state(memory_state, t, g) {
      const { difficulty: d, stability: s } = memory_state ?? {
        difficulty: 0,
        stability: 0
      };
      if (t < 0) {
        throw new Error(`Invalid delta_t "${t}"`);
      }
      if (g < 0 || g > 4) {
        throw new Error(`Invalid grade "${g}"`);
      }
      if (d === 0 && s === 0) {
        return {
          difficulty: clamp(this.init_difficulty(g), 1, 10),
          stability: this.init_stability(g)
        };
      }
      if (g === 0) {
        return {
          difficulty: d,
          stability: s
        };
      }
      if (d < 1 || s < S_MIN) {
        throw new Error(
          `Invalid memory state { difficulty: ${d}, stability: ${s} }`
        );
      }
      const r = this.forgetting_curve(t, s);
      const s_after_success = this.next_recall_stability(d, s, r, g);
      const s_after_fail = this.next_forget_stability(d, s, r);
      const s_after_short_term = this.next_short_term_stability(s, g);
      let new_s = s_after_success;
      if (g === 1) {
        let [w_17, w_18] = [0, 0];
        if (this.param.enable_short_term) {
          w_17 = this.param.w[17];
          w_18 = this.param.w[18];
        }
        const next_s_min = s / Math.exp(w_17 * w_18);
        new_s = clamp(+next_s_min.toFixed(8), S_MIN, s_after_fail);
      }
      if (t === 0 && this.param.enable_short_term) {
        new_s = s_after_short_term;
      }
      const new_d = this.next_difficulty(d, g);
      return { difficulty: new_d, stability: new_s };
    }
  };
  var BasicScheduler = class extends AbstractScheduler {
    learningStepsStrategy;
    constructor(card, now, algorithm, strategies) {
      super(card, now, algorithm, strategies);
      let learningStepStrategy = BasicLearningStepsStrategy;
      if (this.strategies) {
        const custom_strategy = this.strategies.get(StrategyMode.LEARNING_STEPS);
        if (custom_strategy) {
          learningStepStrategy = custom_strategy;
        }
      }
      this.learningStepsStrategy = learningStepStrategy;
    }
    getLearningInfo(card, grade) {
      const parameters = this.algorithm.parameters;
      card.learning_steps = card.learning_steps || 0;
      const steps_strategy = this.learningStepsStrategy(
        parameters,
        card.state,
        // In the original learning steps setup (Again = 5m, Hard = 10m, Good = FSRS),
        // not adding 1 can cause slight variations in the memory state’s ds.
        this.current.state === State.Learning && grade !== Rating.Again && grade !== Rating.Hard ? card.learning_steps + 1 : card.learning_steps
      );
      const scheduled_minutes = Math.max(
        0,
        steps_strategy[grade]?.scheduled_minutes ?? 0
      );
      const next_steps = Math.max(0, steps_strategy[grade]?.next_step ?? 0);
      return {
        scheduled_minutes,
        next_steps
      };
    }
    /**
     * @description This function applies the learning steps based on the current card's state and grade.
     */
    applyLearningSteps(nextCard, grade, to_state) {
      const { scheduled_minutes, next_steps } = this.getLearningInfo(
        this.current,
        grade
      );
      if (scheduled_minutes > 0 && scheduled_minutes < 1440) {
        nextCard.learning_steps = next_steps;
        nextCard.scheduled_days = 0;
        nextCard.state = to_state;
        nextCard.due = date_scheduler(
          this.review_time,
          Math.round(scheduled_minutes),
          false
          /** true:days false: minute */
        );
      } else {
        nextCard.state = State.Review;
        if (scheduled_minutes >= 1440) {
          nextCard.learning_steps = next_steps;
          nextCard.due = date_scheduler(
            this.review_time,
            Math.round(scheduled_minutes),
            false
            /** true:days false: minute */
          );
          nextCard.scheduled_days = Math.floor(scheduled_minutes / 1440);
        } else {
          nextCard.learning_steps = 0;
          const interval = this.algorithm.next_interval(
            nextCard.stability,
            this.elapsed_days
          );
          nextCard.scheduled_days = interval;
          nextCard.due = date_scheduler(this.review_time, interval, true);
        }
      }
    }
    newState(grade) {
      const exist = this.next.get(grade);
      if (exist) {
        return exist;
      }
      const next = TypeConvert.card(this.current);
      next.difficulty = clamp(this.algorithm.init_difficulty(grade), 1, 10);
      next.stability = this.algorithm.init_stability(grade);
      this.applyLearningSteps(next, grade, State.Learning);
      const item = {
        card: next,
        log: this.buildLog(grade)
      };
      this.next.set(grade, item);
      return item;
    }
    learningState(grade) {
      const exist = this.next.get(grade);
      if (exist) {
        return exist;
      }
      const { state, difficulty, stability } = this.last;
      const next = TypeConvert.card(this.current);
      next.difficulty = this.algorithm.next_difficulty(difficulty, grade);
      next.stability = this.algorithm.next_short_term_stability(stability, grade);
      this.applyLearningSteps(
        next,
        grade,
        state
        /** Learning or Relearning */
      );
      const item = {
        card: next,
        log: this.buildLog(grade)
      };
      this.next.set(grade, item);
      return item;
    }
    reviewState(grade) {
      const exist = this.next.get(grade);
      if (exist) {
        return exist;
      }
      const interval = this.elapsed_days;
      const { difficulty, stability } = this.last;
      const retrievability = this.algorithm.forgetting_curve(interval, stability);
      const next_again = TypeConvert.card(this.current);
      const next_hard = TypeConvert.card(this.current);
      const next_good = TypeConvert.card(this.current);
      const next_easy = TypeConvert.card(this.current);
      this.next_ds(
        next_again,
        next_hard,
        next_good,
        next_easy,
        difficulty,
        stability,
        retrievability
      );
      this.next_interval(next_hard, next_good, next_easy, interval);
      this.next_state(next_hard, next_good, next_easy);
      this.applyLearningSteps(next_again, Rating.Again, State.Relearning);
      next_again.lapses += 1;
      const item_again = {
        card: next_again,
        log: this.buildLog(Rating.Again)
      };
      const item_hard = {
        card: next_hard,
        log: super.buildLog(Rating.Hard)
      };
      const item_good = {
        card: next_good,
        log: super.buildLog(Rating.Good)
      };
      const item_easy = {
        card: next_easy,
        log: super.buildLog(Rating.Easy)
      };
      this.next.set(Rating.Again, item_again);
      this.next.set(Rating.Hard, item_hard);
      this.next.set(Rating.Good, item_good);
      this.next.set(Rating.Easy, item_easy);
      return this.next.get(grade);
    }
    /**
     * Review next_ds
     */
    next_ds(next_again, next_hard, next_good, next_easy, difficulty, stability, retrievability) {
      next_again.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Again
      );
      const nextSMin = stability / Math.exp(
        this.algorithm.parameters.w[17] * this.algorithm.parameters.w[18]
      );
      const s_after_fail = this.algorithm.next_forget_stability(
        difficulty,
        stability,
        retrievability
      );
      next_again.stability = clamp(+nextSMin.toFixed(8), S_MIN, s_after_fail);
      next_hard.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Hard
      );
      next_hard.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Hard
      );
      next_good.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Good
      );
      next_good.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Good
      );
      next_easy.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Easy
      );
      next_easy.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Easy
      );
    }
    /**
     * Review next_interval
     */
    next_interval(next_hard, next_good, next_easy, interval) {
      let hard_interval, good_interval;
      hard_interval = this.algorithm.next_interval(next_hard.stability, interval);
      good_interval = this.algorithm.next_interval(next_good.stability, interval);
      hard_interval = Math.min(hard_interval, good_interval);
      good_interval = Math.max(good_interval, hard_interval + 1);
      const easy_interval = Math.max(
        this.algorithm.next_interval(next_easy.stability, interval),
        good_interval + 1
      );
      next_hard.scheduled_days = hard_interval;
      next_hard.due = date_scheduler(this.review_time, hard_interval, true);
      next_good.scheduled_days = good_interval;
      next_good.due = date_scheduler(this.review_time, good_interval, true);
      next_easy.scheduled_days = easy_interval;
      next_easy.due = date_scheduler(this.review_time, easy_interval, true);
    }
    /**
     * Review next_state
     */
    next_state(next_hard, next_good, next_easy) {
      next_hard.state = State.Review;
      next_hard.learning_steps = 0;
      next_good.state = State.Review;
      next_good.learning_steps = 0;
      next_easy.state = State.Review;
      next_easy.learning_steps = 0;
    }
  };
  var LongTermScheduler = class extends AbstractScheduler {
    newState(grade) {
      const exist = this.next.get(grade);
      if (exist) {
        return exist;
      }
      this.current.scheduled_days = 0;
      this.current.elapsed_days = 0;
      const next_again = TypeConvert.card(this.current);
      const next_hard = TypeConvert.card(this.current);
      const next_good = TypeConvert.card(this.current);
      const next_easy = TypeConvert.card(this.current);
      this.init_ds(next_again, next_hard, next_good, next_easy);
      const first_interval = 0;
      this.next_interval(
        next_again,
        next_hard,
        next_good,
        next_easy,
        first_interval
      );
      this.next_state(next_again, next_hard, next_good, next_easy);
      this.update_next(next_again, next_hard, next_good, next_easy);
      return this.next.get(grade);
    }
    init_ds(next_again, next_hard, next_good, next_easy) {
      next_again.difficulty = clamp(
        this.algorithm.init_difficulty(Rating.Again),
        1,
        10
      );
      next_again.stability = this.algorithm.init_stability(Rating.Again);
      next_hard.difficulty = clamp(
        this.algorithm.init_difficulty(Rating.Hard),
        1,
        10
      );
      next_hard.stability = this.algorithm.init_stability(Rating.Hard);
      next_good.difficulty = clamp(
        this.algorithm.init_difficulty(Rating.Good),
        1,
        10
      );
      next_good.stability = this.algorithm.init_stability(Rating.Good);
      next_easy.difficulty = clamp(
        this.algorithm.init_difficulty(Rating.Easy),
        1,
        10
      );
      next_easy.stability = this.algorithm.init_stability(Rating.Easy);
    }
    /**
     * @see https://github.com/open-spaced-repetition/ts-fsrs/issues/98#issuecomment-2241923194
     */
    learningState(grade) {
      return this.reviewState(grade);
    }
    reviewState(grade) {
      const exist = this.next.get(grade);
      if (exist) {
        return exist;
      }
      const interval = this.elapsed_days;
      const { difficulty, stability } = this.last;
      const retrievability = this.algorithm.forgetting_curve(interval, stability);
      const next_again = TypeConvert.card(this.current);
      const next_hard = TypeConvert.card(this.current);
      const next_good = TypeConvert.card(this.current);
      const next_easy = TypeConvert.card(this.current);
      this.next_ds(
        next_again,
        next_hard,
        next_good,
        next_easy,
        difficulty,
        stability,
        retrievability
      );
      this.next_interval(next_again, next_hard, next_good, next_easy, interval);
      this.next_state(next_again, next_hard, next_good, next_easy);
      next_again.lapses += 1;
      this.update_next(next_again, next_hard, next_good, next_easy);
      return this.next.get(grade);
    }
    /**
     * Review next_ds
     */
    next_ds(next_again, next_hard, next_good, next_easy, difficulty, stability, retrievability) {
      next_again.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Again
      );
      const s_after_fail = this.algorithm.next_forget_stability(
        difficulty,
        stability,
        retrievability
      );
      next_again.stability = clamp(stability, S_MIN, s_after_fail);
      next_hard.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Hard
      );
      next_hard.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Hard
      );
      next_good.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Good
      );
      next_good.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Good
      );
      next_easy.difficulty = this.algorithm.next_difficulty(
        difficulty,
        Rating.Easy
      );
      next_easy.stability = this.algorithm.next_recall_stability(
        difficulty,
        stability,
        retrievability,
        Rating.Easy
      );
    }
    /**
     * Review/New next_interval
     */
    next_interval(next_again, next_hard, next_good, next_easy, interval) {
      let again_interval, hard_interval, good_interval, easy_interval;
      again_interval = this.algorithm.next_interval(
        next_again.stability,
        interval
      );
      hard_interval = this.algorithm.next_interval(next_hard.stability, interval);
      good_interval = this.algorithm.next_interval(next_good.stability, interval);
      easy_interval = this.algorithm.next_interval(next_easy.stability, interval);
      again_interval = Math.min(again_interval, hard_interval);
      hard_interval = Math.max(hard_interval, again_interval + 1);
      good_interval = Math.max(good_interval, hard_interval + 1);
      easy_interval = Math.max(easy_interval, good_interval + 1);
      next_again.scheduled_days = again_interval;
      next_again.due = date_scheduler(this.review_time, again_interval, true);
      next_hard.scheduled_days = hard_interval;
      next_hard.due = date_scheduler(this.review_time, hard_interval, true);
      next_good.scheduled_days = good_interval;
      next_good.due = date_scheduler(this.review_time, good_interval, true);
      next_easy.scheduled_days = easy_interval;
      next_easy.due = date_scheduler(this.review_time, easy_interval, true);
    }
    /**
     * Review/New next_state
     */
    next_state(next_again, next_hard, next_good, next_easy) {
      next_again.state = State.Review;
      next_again.learning_steps = 0;
      next_hard.state = State.Review;
      next_hard.learning_steps = 0;
      next_good.state = State.Review;
      next_good.learning_steps = 0;
      next_easy.state = State.Review;
      next_easy.learning_steps = 0;
    }
    update_next(next_again, next_hard, next_good, next_easy) {
      const item_again = {
        card: next_again,
        log: this.buildLog(Rating.Again)
      };
      const item_hard = {
        card: next_hard,
        log: super.buildLog(Rating.Hard)
      };
      const item_good = {
        card: next_good,
        log: super.buildLog(Rating.Good)
      };
      const item_easy = {
        card: next_easy,
        log: super.buildLog(Rating.Easy)
      };
      this.next.set(Rating.Again, item_again);
      this.next.set(Rating.Hard, item_hard);
      this.next.set(Rating.Good, item_good);
      this.next.set(Rating.Easy, item_easy);
    }
  };
  var Reschedule = class {
    fsrs;
    /**
     * Creates an instance of the `Reschedule` class.
     * @param fsrs - An instance of the FSRS class used for scheduling.
     */
    constructor(fsrs2) {
      this.fsrs = fsrs2;
    }
    /**
     * Replays a review for a card and determines the next review date based on the given rating.
     * @param card - The card being reviewed.
     * @param reviewed - The date the card was reviewed.
     * @param rating - The grade given to the card during the review.
     * @returns A `RecordLogItem` containing the updated card and review log.
     */
    replay(card, reviewed, rating) {
      return this.fsrs.next(card, reviewed, rating);
    }
    /**
     * Processes a manual review for a card, allowing for custom state, stability, difficulty, and due date.
     * @param card - The card being reviewed.
     * @param state - The state of the card after the review.
     * @param reviewed - The date the card was reviewed.
     * @param elapsed_days - The number of days since the last review.
     * @param stability - (Optional) The stability of the card.
     * @param difficulty - (Optional) The difficulty of the card.
     * @param due - (Optional) The due date for the next review.
     * @returns A `RecordLogItem` containing the updated card and review log.
     * @throws Will throw an error if the state or due date is not provided when required.
     */
    handleManualRating(card, state, reviewed, elapsed_days, stability, difficulty, due) {
      if (typeof state === "undefined") {
        throw new Error("reschedule: state is required for manual rating");
      }
      let log;
      let next_card;
      if (state === State.New) {
        log = {
          rating: Rating.Manual,
          state,
          due: due ?? reviewed,
          stability: card.stability,
          difficulty: card.difficulty,
          elapsed_days,
          last_elapsed_days: card.elapsed_days,
          scheduled_days: card.scheduled_days,
          learning_steps: card.learning_steps,
          review: reviewed
        };
        next_card = createEmptyCard(reviewed);
        next_card.last_review = reviewed;
      } else {
        if (typeof due === "undefined") {
          throw new Error("reschedule: due is required for manual rating");
        }
        const scheduled_days = date_diff(due, reviewed, "days");
        log = {
          rating: Rating.Manual,
          state: card.state,
          due: card.last_review || card.due,
          stability: card.stability,
          difficulty: card.difficulty,
          elapsed_days,
          last_elapsed_days: card.elapsed_days,
          scheduled_days: card.scheduled_days,
          learning_steps: card.learning_steps,
          review: reviewed
        };
        next_card = {
          ...card,
          state,
          due,
          last_review: reviewed,
          stability: stability || card.stability,
          difficulty: difficulty || card.difficulty,
          elapsed_days,
          scheduled_days,
          reps: card.reps + 1
        };
      }
      return { card: next_card, log };
    }
    /**
     * Reschedules a card based on its review history.
     *
     * @param current_card - The card to be rescheduled.
     * @param reviews - An array of review history objects.
     * @returns An array of record log items representing the rescheduling process.
     */
    reschedule(current_card, reviews) {
      const collections = [];
      let cur_card = createEmptyCard(current_card.due);
      for (const review of reviews) {
        let item;
        review.review = TypeConvert.time(review.review);
        if (review.rating === Rating.Manual) {
          let interval = 0;
          if (cur_card.state !== State.New && cur_card.last_review) {
            interval = date_diff(review.review, cur_card.last_review, "days");
          }
          item = this.handleManualRating(
            cur_card,
            review.state,
            review.review,
            interval,
            review.stability,
            review.difficulty,
            review.due ? TypeConvert.time(review.due) : void 0
          );
        } else {
          item = this.replay(cur_card, review.review, review.rating);
        }
        collections.push(item);
        cur_card = item.card;
      }
      return collections;
    }
    calculateManualRecord(current_card, now, record_log_item, update_memory) {
      if (!record_log_item) {
        return null;
      }
      const { card: reschedule_card, log } = record_log_item;
      const cur_card = TypeConvert.card(current_card);
      if (cur_card.due.getTime() === reschedule_card.due.getTime()) {
        return null;
      }
      cur_card.scheduled_days = date_diff(
        reschedule_card.due,
        cur_card.due,
        "days"
      );
      return this.handleManualRating(
        cur_card,
        reschedule_card.state,
        TypeConvert.time(now),
        log.elapsed_days,
        update_memory ? reschedule_card.stability : void 0,
        update_memory ? reschedule_card.difficulty : void 0,
        reschedule_card.due
      );
    }
  };
  var FSRS = class extends FSRSAlgorithm {
    strategyHandler = /* @__PURE__ */ new Map();
    Scheduler;
    constructor(param) {
      super(param);
      const { enable_short_term } = this.parameters;
      this.Scheduler = enable_short_term ? BasicScheduler : LongTermScheduler;
    }
    params_handler_proxy() {
      const _this = this;
      return {
        set: function(target, prop, value) {
          if (prop === "request_retention" && Number.isFinite(value)) {
            _this.intervalModifier = _this.calculate_interval_modifier(
              Number(value)
            );
          } else if (prop === "enable_short_term") {
            _this.Scheduler = value === true ? BasicScheduler : LongTermScheduler;
          } else if (prop === "w") {
            value = migrateParameters(
              value,
              target.relearning_steps.length,
              target.enable_short_term
            );
            _this.forgetting_curve = forgetting_curve.bind(this, value);
            _this.intervalModifier = _this.calculate_interval_modifier(
              Number(target.request_retention)
            );
          }
          Reflect.set(target, prop, value);
          return true;
        }
      };
    }
    useStrategy(mode, handler) {
      this.strategyHandler.set(mode, handler);
      return this;
    }
    clearStrategy(mode) {
      if (mode) {
        this.strategyHandler.delete(mode);
      } else {
        this.strategyHandler.clear();
      }
      return this;
    }
    getScheduler(card, now) {
      const schedulerStrategy = this.strategyHandler.get(
        StrategyMode.SCHEDULER
      );
      const Scheduler = schedulerStrategy || this.Scheduler;
      const instance = new Scheduler(card, now, this, this.strategyHandler);
      return instance;
    }
    /**
     * Display the collection of cards and logs for the four scenarios after scheduling the card at the current time.
     * @param card Card to be processed
     * @param now Current time or scheduled time
     * @param afterHandler Convert the result to another type. (Optional)
     * @example
     * ```typescript
     * const card: Card = createEmptyCard(new Date());
     * const f = fsrs();
     * const recordLog = f.repeat(card, new Date());
     * ```
     * @example
     * ```typescript
     * interface RevLogUnchecked
     *   extends Omit<ReviewLog, "due" | "review" | "state" | "rating"> {
     *   cid: string;
     *   due: Date | number;
     *   state: StateType;
     *   review: Date | number;
     *   rating: RatingType;
     * }
     *
     * interface RepeatRecordLog {
     *   card: CardUnChecked; //see method: createEmptyCard
     *   log: RevLogUnchecked;
     * }
     *
     * function repeatAfterHandler(recordLog: RecordLog) {
     *     const record: { [key in Grade]: RepeatRecordLog } = {} as {
     *       [key in Grade]: RepeatRecordLog;
     *     };
     *     for (const grade of Grades) {
     *       record[grade] = {
     *         card: {
     *           ...(recordLog[grade].card as Card & { cid: string }),
     *           due: recordLog[grade].card.due.getTime(),
     *           state: State[recordLog[grade].card.state] as StateType,
     *           last_review: recordLog[grade].card.last_review
     *             ? recordLog[grade].card.last_review!.getTime()
     *             : null,
     *         },
     *         log: {
     *           ...recordLog[grade].log,
     *           cid: (recordLog[grade].card as Card & { cid: string }).cid,
     *           due: recordLog[grade].log.due.getTime(),
     *           review: recordLog[grade].log.review.getTime(),
     *           state: State[recordLog[grade].log.state] as StateType,
     *           rating: Rating[recordLog[grade].log.rating] as RatingType,
     *         },
     *       };
     *     }
     *     return record;
     * }
     * const card: Card = createEmptyCard(new Date(), cardAfterHandler); //see method:  createEmptyCard
     * const f = fsrs();
     * const recordLog = f.repeat(card, new Date(), repeatAfterHandler);
     * ```
     */
    repeat(card, now, afterHandler) {
      const instance = this.getScheduler(card, now);
      const recordLog = instance.preview();
      if (afterHandler && typeof afterHandler === "function") {
        return afterHandler(recordLog);
      } else {
        return recordLog;
      }
    }
    /**
     * Display the collection of cards and logs for the card scheduled at the current time, after applying a specific grade rating.
     * @param card Card to be processed
     * @param now Current time or scheduled time
     * @param grade Rating of the review (Again, Hard, Good, Easy)
     * @param afterHandler Convert the result to another type. (Optional)
     * @example
     * ```typescript
     * const card: Card = createEmptyCard(new Date());
     * const f = fsrs();
     * const recordLogItem = f.next(card, new Date(), Rating.Again);
     * ```
     * @example
     * ```typescript
     * interface RevLogUnchecked
     *   extends Omit<ReviewLog, "due" | "review" | "state" | "rating"> {
     *   cid: string;
     *   due: Date | number;
     *   state: StateType;
     *   review: Date | number;
     *   rating: RatingType;
     * }
     *
     * interface NextRecordLog {
     *   card: CardUnChecked; //see method: createEmptyCard
     *   log: RevLogUnchecked;
     * }
     *
    function nextAfterHandler(recordLogItem: RecordLogItem) {
      const recordItem = {
        card: {
          ...(recordLogItem.card as Card & { cid: string }),
          due: recordLogItem.card.due.getTime(),
          state: State[recordLogItem.card.state] as StateType,
          last_review: recordLogItem.card.last_review
            ? recordLogItem.card.last_review!.getTime()
            : null,
        },
        log: {
          ...recordLogItem.log,
          cid: (recordLogItem.card as Card & { cid: string }).cid,
          due: recordLogItem.log.due.getTime(),
          review: recordLogItem.log.review.getTime(),
          state: State[recordLogItem.log.state] as StateType,
          rating: Rating[recordLogItem.log.rating] as RatingType,
        },
      };
      return recordItem
    }
     * const card: Card = createEmptyCard(new Date(), cardAfterHandler); //see method:  createEmptyCard
     * const f = fsrs();
     * const recordLogItem = f.repeat(card, new Date(), Rating.Again, nextAfterHandler);
     * ```
     */
    next(card, now, grade, afterHandler) {
      const instance = this.getScheduler(card, now);
      const g = TypeConvert.rating(grade);
      if (g === Rating.Manual) {
        throw new Error("Cannot review a manual rating");
      }
      const recordLogItem = instance.review(g);
      if (afterHandler && typeof afterHandler === "function") {
        return afterHandler(recordLogItem);
      } else {
        return recordLogItem;
      }
    }
    /**
     * Get the retrievability of the card
     * @param card  Card to be processed
     * @param now  Current time or scheduled time
     * @param format  default:true , Convert the result to another type. (Optional)
     * @returns  The retrievability of the card,if format is true, the result is a string, otherwise it is a number
     */
    get_retrievability(card, now, format = true) {
      const processedCard = TypeConvert.card(card);
      now = now ? TypeConvert.time(now) : /* @__PURE__ */ new Date();
      const t = processedCard.state !== State.New ? Math.max(date_diff(now, processedCard.last_review, "days"), 0) : 0;
      const r = processedCard.state !== State.New ? this.forgetting_curve(t, +processedCard.stability.toFixed(8)) : 0;
      return format ? `${(r * 100).toFixed(2)}%` : r;
    }
    /**
     *
     * @param card Card to be processed
     * @param log last review log
     * @param afterHandler Convert the result to another type. (Optional)
     * @example
     * ```typescript
     * const now = new Date();
     * const f = fsrs();
     * const emptyCardFormAfterHandler = createEmptyCard(now);
     * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now);
     * const { card, log } = repeatFormAfterHandler[Rating.Hard];
     * const rollbackFromAfterHandler = f.rollback(card, log);
     * ```
     *
     * @example
     * ```typescript
     * const now = new Date();
     * const f = fsrs();
     * const emptyCardFormAfterHandler = createEmptyCard(now, cardAfterHandler);  //see method: createEmptyCard
     * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now, repeatAfterHandler); //see method: fsrs.repeat()
     * const { card, log } = repeatFormAfterHandler[Rating.Hard];
     * const rollbackFromAfterHandler = f.rollback(card, log, cardAfterHandler);
     * ```
     */
    rollback(card, log, afterHandler) {
      const processedCard = TypeConvert.card(card);
      const processedLog = TypeConvert.review_log(log);
      if (processedLog.rating === Rating.Manual) {
        throw new Error("Cannot rollback a manual rating");
      }
      let last_due;
      let last_review;
      let last_lapses;
      switch (processedLog.state) {
        case State.New:
          last_due = processedLog.due;
          last_review = void 0;
          last_lapses = 0;
          break;
        case State.Learning:
        case State.Relearning:
        case State.Review:
          last_due = processedLog.review;
          last_review = processedLog.due;
          last_lapses = processedCard.lapses - (processedLog.rating === Rating.Again && processedLog.state === State.Review ? 1 : 0);
          break;
      }
      const prevCard = {
        ...processedCard,
        due: last_due,
        stability: processedLog.stability,
        difficulty: processedLog.difficulty,
        elapsed_days: processedLog.last_elapsed_days,
        scheduled_days: processedLog.scheduled_days,
        reps: Math.max(0, processedCard.reps - 1),
        lapses: Math.max(0, last_lapses),
        learning_steps: processedLog.learning_steps,
        state: processedLog.state,
        last_review
      };
      if (afterHandler && typeof afterHandler === "function") {
        return afterHandler(prevCard);
      } else {
        return prevCard;
      }
    }
    /**
     *
     * @param card Card to be processed
     * @param now Current time or scheduled time
     * @param reset_count Should the review count information(reps,lapses) be reset. (Optional)
     * @param afterHandler Convert the result to another type. (Optional)
     * @example
     * ```typescript
     * const now = new Date();
     * const f = fsrs();
     * const emptyCard = createEmptyCard(now);
     * const scheduling_cards = f.repeat(emptyCard, now);
     * const { card, log } = scheduling_cards[Rating.Hard];
     * const forgetCard = f.forget(card, new Date(), true);
     * ```
     *
     * @example
     * ```typescript
     * interface RepeatRecordLog {
     *   card: CardUnChecked; //see method: createEmptyCard
     *   log: RevLogUnchecked; //see method: fsrs.repeat()
     * }
     *
     * function forgetAfterHandler(recordLogItem: RecordLogItem): RepeatRecordLog {
     *     return {
     *       card: {
     *         ...(recordLogItem.card as Card & { cid: string }),
     *         due: recordLogItem.card.due.getTime(),
     *         state: State[recordLogItem.card.state] as StateType,
     *         last_review: recordLogItem.card.last_review
     *           ? recordLogItem.card.last_review!.getTime()
     *           : null,
     *       },
     *       log: {
     *         ...recordLogItem.log,
     *         cid: (recordLogItem.card as Card & { cid: string }).cid,
     *         due: recordLogItem.log.due.getTime(),
     *         review: recordLogItem.log.review.getTime(),
     *         state: State[recordLogItem.log.state] as StateType,
     *         rating: Rating[recordLogItem.log.rating] as RatingType,
     *       },
     *     };
     * }
     * const now = new Date();
     * const f = fsrs();
     * const emptyCardFormAfterHandler = createEmptyCard(now, cardAfterHandler); //see method:  createEmptyCard
     * const repeatFormAfterHandler = f.repeat(emptyCardFormAfterHandler, now, repeatAfterHandler); //see method: fsrs.repeat()
     * const { card } = repeatFormAfterHandler[Rating.Hard];
     * const forgetFromAfterHandler = f.forget(card, date_scheduler(now, 1, true), false, forgetAfterHandler);
     * ```
     */
    forget(card, now, reset_count = false, afterHandler) {
      const processedCard = TypeConvert.card(card);
      now = TypeConvert.time(now);
      const scheduled_days = processedCard.state === State.New ? 0 : date_diff(now, processedCard.due, "days");
      const forget_log = {
        rating: Rating.Manual,
        state: processedCard.state,
        due: processedCard.due,
        stability: processedCard.stability,
        difficulty: processedCard.difficulty,
        elapsed_days: 0,
        last_elapsed_days: processedCard.elapsed_days,
        scheduled_days,
        learning_steps: processedCard.learning_steps,
        review: now
      };
      const forget_card = {
        ...processedCard,
        due: now,
        stability: 0,
        difficulty: 0,
        elapsed_days: 0,
        scheduled_days: 0,
        reps: reset_count ? 0 : processedCard.reps,
        lapses: reset_count ? 0 : processedCard.lapses,
        learning_steps: 0,
        state: State.New,
        last_review: processedCard.last_review
      };
      const recordLogItem = { card: forget_card, log: forget_log };
      if (afterHandler && typeof afterHandler === "function") {
        return afterHandler(recordLogItem);
      } else {
        return recordLogItem;
      }
    }
    /**
     * Reschedules the current card and returns the rescheduled collections and reschedule item.
     *
     * @template T - The type of the record log item.
     * @param {CardInput | Card} current_card - The current card to be rescheduled.
     * @param {Array<FSRSHistory>} reviews - The array of FSRSHistory objects representing the reviews.
     * @param {Partial<RescheduleOptions<T>>} options - The optional reschedule options.
     * @returns {IReschedule<T>} - The rescheduled collections and reschedule item.
     *
     * @example
     * ```typescript
     * const f = fsrs()
     * const grades: Grade[] = [Rating.Good, Rating.Good, Rating.Good, Rating.Good]
     * const reviews_at = [
     *   new Date(2024, 8, 13),
     *   new Date(2024, 8, 13),
     *   new Date(2024, 8, 17),
     *   new Date(2024, 8, 28),
     * ]
     *
     * const reviews: FSRSHistory[] = []
     * for (let i = 0; i < grades.length; i++) {
     *   reviews.push({
     *     rating: grades[i],
     *     review: reviews_at[i],
     *   })
     * }
     *
     * const results_short = scheduler.reschedule(
     *   createEmptyCard(),
     *   reviews,
     *   {
     *     skipManual: false,
     *   }
     * )
     * console.log(results_short)
     * ```
     */
    reschedule(current_card, reviews = [], options = {}) {
      const {
        recordLogHandler,
        reviewsOrderBy,
        skipManual = true,
        now = /* @__PURE__ */ new Date(),
        update_memory_state: updateMemoryState = false
      } = options;
      if (reviewsOrderBy && typeof reviewsOrderBy === "function") {
        reviews.sort(reviewsOrderBy);
      }
      if (skipManual) {
        reviews = reviews.filter((review) => review.rating !== Rating.Manual);
      }
      const rescheduleSvc = new Reschedule(this);
      const collections = rescheduleSvc.reschedule(
        options.first_card || createEmptyCard(),
        reviews
      );
      const len = collections.length;
      const cur_card = TypeConvert.card(current_card);
      const manual_item = rescheduleSvc.calculateManualRecord(
        cur_card,
        now,
        len ? collections[len - 1] : void 0,
        updateMemoryState
      );
      if (recordLogHandler && typeof recordLogHandler === "function") {
        return {
          collections: collections.map(recordLogHandler),
          reschedule_item: manual_item ? recordLogHandler(manual_item) : null
        };
      }
      return {
        collections,
        reschedule_item: manual_item
      };
    }
  };
  var fsrs = (params) => {
    return new FSRS(params || {});
  };

  // data/words_pep.js
  var PEP_UNITS = [
    {
      "id": "g3s1-u1",
      "grade": "g3s1",
      "gradeLabel": "3\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u81EA\u7136 \xB7 Nature",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g3s1-u1",
        "name": "\u81EA\u7136",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g3s1-u1-cloud",
          "unitId": "g3s1-u1",
          "en": "cloud",
          "zh": "\u4E91",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "cloud"
          ],
          "tricky": "",
          "example": "What does \u201Ccloud\u201D mean?",
          "exampleZh": "\u201Ccloud\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s1-u1-river",
          "unitId": "g3s1-u1",
          "en": "river",
          "zh": "\u6CB3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "river"
          ],
          "tricky": "",
          "example": "What does \u201Criver\u201D mean?",
          "exampleZh": "\u201Criver\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s1-u1-leaf",
          "unitId": "g3s1-u1",
          "en": "leaf",
          "zh": "\u53F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "leaf"
          ],
          "tricky": "",
          "example": "What does \u201Cleaf\u201D mean?",
          "exampleZh": "\u201Cleaf\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s1-u1-stone",
          "unitId": "g3s1-u1",
          "en": "stone",
          "zh": "\u77F3\u5934",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "stone"
          ],
          "tricky": "",
          "example": "What does \u201Cstone\u201D mean?",
          "exampleZh": "\u201Cstone\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g3s2-u1",
      "grade": "g3s2",
      "gradeLabel": "3\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u5730\u70B9 \xB7 Places",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g3s2-u1",
        "name": "\u5730\u70B9",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g3s2-u1-park",
          "unitId": "g3s2-u1",
          "en": "park",
          "zh": "\u516C\u56ED",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "park"
          ],
          "tricky": "",
          "example": "What does \u201Cpark\u201D mean?",
          "exampleZh": "\u201Cpark\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s2-u1-bridge",
          "unitId": "g3s2-u1",
          "en": "bridge",
          "zh": "\u6865",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bridge"
          ],
          "tricky": "",
          "example": "What does \u201Cbridge\u201D mean?",
          "exampleZh": "\u201Cbridge\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s2-u1-farm",
          "unitId": "g3s2-u1",
          "en": "farm",
          "zh": "\u519C\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "farm"
          ],
          "tricky": "",
          "example": "What does \u201Cfarm\u201D mean?",
          "exampleZh": "\u201Cfarm\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g3s2-u1-market",
          "unitId": "g3s2-u1",
          "en": "market",
          "zh": "\u5E02\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "market"
          ],
          "tricky": "",
          "example": "What does \u201Cmarket\u201D mean?",
          "exampleZh": "\u201Cmarket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g4s1-u1",
      "grade": "g4s1",
      "gradeLabel": "4\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u52A8\u4F5C \xB7 Actions",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g4s1-u1",
        "name": "\u52A8\u4F5C",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g4s1-u1-walk",
          "unitId": "g4s1-u1",
          "en": "walk",
          "zh": "\u8D70",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "walk"
          ],
          "tricky": "",
          "example": "What does \u201Cwalk\u201D mean?",
          "exampleZh": "\u201Cwalk\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s1-u1-jump",
          "unitId": "g4s1-u1",
          "en": "jump",
          "zh": "\u8DF3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "jump"
          ],
          "tricky": "",
          "example": "What does \u201Cjump\u201D mean?",
          "exampleZh": "\u201Cjump\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s1-u1-draw",
          "unitId": "g4s1-u1",
          "en": "draw",
          "zh": "\u753B",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "draw"
          ],
          "tricky": "",
          "example": "What does \u201Cdraw\u201D mean?",
          "exampleZh": "\u201Cdraw\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s1-u1-climb",
          "unitId": "g4s1-u1",
          "en": "climb",
          "zh": "\u722C",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "climb"
          ],
          "tricky": "",
          "example": "What does \u201Cclimb\u201D mean?",
          "exampleZh": "\u201Cclimb\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g4s2-u1",
      "grade": "g4s2",
      "gradeLabel": "4\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u7269\u54C1 \xB7 Things",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g4s2-u1",
        "name": "\u7269\u54C1",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g4s2-u1-lamp",
          "unitId": "g4s2-u1",
          "en": "lamp",
          "zh": "\u706F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "lamp"
          ],
          "tricky": "",
          "example": "What does \u201Clamp\u201D mean?",
          "exampleZh": "\u201Clamp\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s2-u1-clock",
          "unitId": "g4s2-u1",
          "en": "clock",
          "zh": "\u949F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "clock"
          ],
          "tricky": "",
          "example": "What does \u201Cclock\u201D mean?",
          "exampleZh": "\u201Cclock\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s2-u1-basket",
          "unitId": "g4s2-u1",
          "en": "basket",
          "zh": "\u7BEE\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "basket"
          ],
          "tricky": "",
          "example": "What does \u201Cbasket\u201D mean?",
          "exampleZh": "\u201Cbasket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g4s2-u1-bottle",
          "unitId": "g4s2-u1",
          "en": "bottle",
          "zh": "\u74F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bottle"
          ],
          "tricky": "",
          "example": "What does \u201Cbottle\u201D mean?",
          "exampleZh": "\u201Cbottle\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g5s1-u1",
      "grade": "g5s1",
      "gradeLabel": "5\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u81EA\u7136 \xB7 Nature",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g5s1-u1",
        "name": "\u81EA\u7136",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g5s1-u1-cloud",
          "unitId": "g5s1-u1",
          "en": "cloud",
          "zh": "\u4E91",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "cloud"
          ],
          "tricky": "",
          "example": "What does \u201Ccloud\u201D mean?",
          "exampleZh": "\u201Ccloud\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s1-u1-river",
          "unitId": "g5s1-u1",
          "en": "river",
          "zh": "\u6CB3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "river"
          ],
          "tricky": "",
          "example": "What does \u201Criver\u201D mean?",
          "exampleZh": "\u201Criver\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s1-u1-leaf",
          "unitId": "g5s1-u1",
          "en": "leaf",
          "zh": "\u53F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "leaf"
          ],
          "tricky": "",
          "example": "What does \u201Cleaf\u201D mean?",
          "exampleZh": "\u201Cleaf\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s1-u1-stone",
          "unitId": "g5s1-u1",
          "en": "stone",
          "zh": "\u77F3\u5934",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "stone"
          ],
          "tricky": "",
          "example": "What does \u201Cstone\u201D mean?",
          "exampleZh": "\u201Cstone\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g5s2-u1",
      "grade": "g5s2",
      "gradeLabel": "5\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u5730\u70B9 \xB7 Places",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g5s2-u1",
        "name": "\u5730\u70B9",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g5s2-u1-park",
          "unitId": "g5s2-u1",
          "en": "park",
          "zh": "\u516C\u56ED",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "park"
          ],
          "tricky": "",
          "example": "What does \u201Cpark\u201D mean?",
          "exampleZh": "\u201Cpark\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s2-u1-bridge",
          "unitId": "g5s2-u1",
          "en": "bridge",
          "zh": "\u6865",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bridge"
          ],
          "tricky": "",
          "example": "What does \u201Cbridge\u201D mean?",
          "exampleZh": "\u201Cbridge\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s2-u1-farm",
          "unitId": "g5s2-u1",
          "en": "farm",
          "zh": "\u519C\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "farm"
          ],
          "tricky": "",
          "example": "What does \u201Cfarm\u201D mean?",
          "exampleZh": "\u201Cfarm\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g5s2-u1-market",
          "unitId": "g5s2-u1",
          "en": "market",
          "zh": "\u5E02\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "market"
          ],
          "tricky": "",
          "example": "What does \u201Cmarket\u201D mean?",
          "exampleZh": "\u201Cmarket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g6s1-u1",
      "grade": "g6s1",
      "gradeLabel": "6\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u52A8\u4F5C \xB7 Actions",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g6s1-u1",
        "name": "\u52A8\u4F5C",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g6s1-u1-walk",
          "unitId": "g6s1-u1",
          "en": "walk",
          "zh": "\u8D70",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "walk"
          ],
          "tricky": "",
          "example": "What does \u201Cwalk\u201D mean?",
          "exampleZh": "\u201Cwalk\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s1-u1-jump",
          "unitId": "g6s1-u1",
          "en": "jump",
          "zh": "\u8DF3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "jump"
          ],
          "tricky": "",
          "example": "What does \u201Cjump\u201D mean?",
          "exampleZh": "\u201Cjump\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s1-u1-draw",
          "unitId": "g6s1-u1",
          "en": "draw",
          "zh": "\u753B",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "draw"
          ],
          "tricky": "",
          "example": "What does \u201Cdraw\u201D mean?",
          "exampleZh": "\u201Cdraw\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s1-u1-climb",
          "unitId": "g6s1-u1",
          "en": "climb",
          "zh": "\u722C",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "climb"
          ],
          "tricky": "",
          "example": "What does \u201Cclimb\u201D mean?",
          "exampleZh": "\u201Cclimb\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "g6s2-u1",
      "grade": "g6s2",
      "gradeLabel": "6\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u7269\u54C1 \xB7 Things",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-g6s2-u1",
        "name": "\u7269\u54C1",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "g6s2-u1-lamp",
          "unitId": "g6s2-u1",
          "en": "lamp",
          "zh": "\u706F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "lamp"
          ],
          "tricky": "",
          "example": "What does \u201Clamp\u201D mean?",
          "exampleZh": "\u201Clamp\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s2-u1-clock",
          "unitId": "g6s2-u1",
          "en": "clock",
          "zh": "\u949F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "clock"
          ],
          "tricky": "",
          "example": "What does \u201Cclock\u201D mean?",
          "exampleZh": "\u201Cclock\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s2-u1-basket",
          "unitId": "g6s2-u1",
          "en": "basket",
          "zh": "\u7BEE\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "basket"
          ],
          "tricky": "",
          "example": "What does \u201Cbasket\u201D mean?",
          "exampleZh": "\u201Cbasket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "g6s2-u1-bottle",
          "unitId": "g6s2-u1",
          "en": "bottle",
          "zh": "\u74F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bottle"
          ],
          "tricky": "",
          "example": "What does \u201Cbottle\u201D mean?",
          "exampleZh": "\u201Cbottle\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    }
  ];

  // data/words_joinin.js
  var JOININ_UNITS = [
    {
      "id": "demo-b-g3s1-u1",
      "grade": "g3s1",
      "gradeLabel": "3\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u5730\u70B9 \xB7 Places",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g3s1-u1",
        "name": "\u5730\u70B9",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g3s1-u1-park",
          "unitId": "demo-b-g3s1-u1",
          "en": "park",
          "zh": "\u516C\u56ED",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "park"
          ],
          "tricky": "",
          "example": "What does \u201Cpark\u201D mean?",
          "exampleZh": "\u201Cpark\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s1-u1-bridge",
          "unitId": "demo-b-g3s1-u1",
          "en": "bridge",
          "zh": "\u6865",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bridge"
          ],
          "tricky": "",
          "example": "What does \u201Cbridge\u201D mean?",
          "exampleZh": "\u201Cbridge\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s1-u1-farm",
          "unitId": "demo-b-g3s1-u1",
          "en": "farm",
          "zh": "\u519C\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "farm"
          ],
          "tricky": "",
          "example": "What does \u201Cfarm\u201D mean?",
          "exampleZh": "\u201Cfarm\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s1-u1-market",
          "unitId": "demo-b-g3s1-u1",
          "en": "market",
          "zh": "\u5E02\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "market"
          ],
          "tricky": "",
          "example": "What does \u201Cmarket\u201D mean?",
          "exampleZh": "\u201Cmarket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g3s2-u1",
      "grade": "g3s2",
      "gradeLabel": "3\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u52A8\u4F5C \xB7 Actions",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g3s2-u1",
        "name": "\u52A8\u4F5C",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g3s2-u1-walk",
          "unitId": "demo-b-g3s2-u1",
          "en": "walk",
          "zh": "\u8D70",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "walk"
          ],
          "tricky": "",
          "example": "What does \u201Cwalk\u201D mean?",
          "exampleZh": "\u201Cwalk\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s2-u1-jump",
          "unitId": "demo-b-g3s2-u1",
          "en": "jump",
          "zh": "\u8DF3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "jump"
          ],
          "tricky": "",
          "example": "What does \u201Cjump\u201D mean?",
          "exampleZh": "\u201Cjump\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s2-u1-draw",
          "unitId": "demo-b-g3s2-u1",
          "en": "draw",
          "zh": "\u753B",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "draw"
          ],
          "tricky": "",
          "example": "What does \u201Cdraw\u201D mean?",
          "exampleZh": "\u201Cdraw\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g3s2-u1-climb",
          "unitId": "demo-b-g3s2-u1",
          "en": "climb",
          "zh": "\u722C",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "climb"
          ],
          "tricky": "",
          "example": "What does \u201Cclimb\u201D mean?",
          "exampleZh": "\u201Cclimb\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g4s1-u1",
      "grade": "g4s1",
      "gradeLabel": "4\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u7269\u54C1 \xB7 Things",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g4s1-u1",
        "name": "\u7269\u54C1",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g4s1-u1-lamp",
          "unitId": "demo-b-g4s1-u1",
          "en": "lamp",
          "zh": "\u706F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "lamp"
          ],
          "tricky": "",
          "example": "What does \u201Clamp\u201D mean?",
          "exampleZh": "\u201Clamp\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s1-u1-clock",
          "unitId": "demo-b-g4s1-u1",
          "en": "clock",
          "zh": "\u949F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "clock"
          ],
          "tricky": "",
          "example": "What does \u201Cclock\u201D mean?",
          "exampleZh": "\u201Cclock\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s1-u1-basket",
          "unitId": "demo-b-g4s1-u1",
          "en": "basket",
          "zh": "\u7BEE\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "basket"
          ],
          "tricky": "",
          "example": "What does \u201Cbasket\u201D mean?",
          "exampleZh": "\u201Cbasket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s1-u1-bottle",
          "unitId": "demo-b-g4s1-u1",
          "en": "bottle",
          "zh": "\u74F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bottle"
          ],
          "tricky": "",
          "example": "What does \u201Cbottle\u201D mean?",
          "exampleZh": "\u201Cbottle\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g4s2-u1",
      "grade": "g4s2",
      "gradeLabel": "4\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u81EA\u7136 \xB7 Nature",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g4s2-u1",
        "name": "\u81EA\u7136",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g4s2-u1-cloud",
          "unitId": "demo-b-g4s2-u1",
          "en": "cloud",
          "zh": "\u4E91",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "cloud"
          ],
          "tricky": "",
          "example": "What does \u201Ccloud\u201D mean?",
          "exampleZh": "\u201Ccloud\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s2-u1-river",
          "unitId": "demo-b-g4s2-u1",
          "en": "river",
          "zh": "\u6CB3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "river"
          ],
          "tricky": "",
          "example": "What does \u201Criver\u201D mean?",
          "exampleZh": "\u201Criver\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s2-u1-leaf",
          "unitId": "demo-b-g4s2-u1",
          "en": "leaf",
          "zh": "\u53F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "leaf"
          ],
          "tricky": "",
          "example": "What does \u201Cleaf\u201D mean?",
          "exampleZh": "\u201Cleaf\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g4s2-u1-stone",
          "unitId": "demo-b-g4s2-u1",
          "en": "stone",
          "zh": "\u77F3\u5934",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "stone"
          ],
          "tricky": "",
          "example": "What does \u201Cstone\u201D mean?",
          "exampleZh": "\u201Cstone\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g5s1-u1",
      "grade": "g5s1",
      "gradeLabel": "5\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u5730\u70B9 \xB7 Places",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g5s1-u1",
        "name": "\u5730\u70B9",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g5s1-u1-park",
          "unitId": "demo-b-g5s1-u1",
          "en": "park",
          "zh": "\u516C\u56ED",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "park"
          ],
          "tricky": "",
          "example": "What does \u201Cpark\u201D mean?",
          "exampleZh": "\u201Cpark\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s1-u1-bridge",
          "unitId": "demo-b-g5s1-u1",
          "en": "bridge",
          "zh": "\u6865",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bridge"
          ],
          "tricky": "",
          "example": "What does \u201Cbridge\u201D mean?",
          "exampleZh": "\u201Cbridge\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s1-u1-farm",
          "unitId": "demo-b-g5s1-u1",
          "en": "farm",
          "zh": "\u519C\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "farm"
          ],
          "tricky": "",
          "example": "What does \u201Cfarm\u201D mean?",
          "exampleZh": "\u201Cfarm\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s1-u1-market",
          "unitId": "demo-b-g5s1-u1",
          "en": "market",
          "zh": "\u5E02\u573A",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "market"
          ],
          "tricky": "",
          "example": "What does \u201Cmarket\u201D mean?",
          "exampleZh": "\u201Cmarket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g5s2-u1",
      "grade": "g5s2",
      "gradeLabel": "5\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u52A8\u4F5C \xB7 Actions",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g5s2-u1",
        "name": "\u52A8\u4F5C",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g5s2-u1-walk",
          "unitId": "demo-b-g5s2-u1",
          "en": "walk",
          "zh": "\u8D70",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "walk"
          ],
          "tricky": "",
          "example": "What does \u201Cwalk\u201D mean?",
          "exampleZh": "\u201Cwalk\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s2-u1-jump",
          "unitId": "demo-b-g5s2-u1",
          "en": "jump",
          "zh": "\u8DF3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "jump"
          ],
          "tricky": "",
          "example": "What does \u201Cjump\u201D mean?",
          "exampleZh": "\u201Cjump\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s2-u1-draw",
          "unitId": "demo-b-g5s2-u1",
          "en": "draw",
          "zh": "\u753B",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "draw"
          ],
          "tricky": "",
          "example": "What does \u201Cdraw\u201D mean?",
          "exampleZh": "\u201Cdraw\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g5s2-u1-climb",
          "unitId": "demo-b-g5s2-u1",
          "en": "climb",
          "zh": "\u722C",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "climb"
          ],
          "tricky": "",
          "example": "What does \u201Cclimb\u201D mean?",
          "exampleZh": "\u201Cclimb\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g6s1-u1",
      "grade": "g6s1",
      "gradeLabel": "6\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u7269\u54C1 \xB7 Things",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g6s1-u1",
        "name": "\u7269\u54C1",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g6s1-u1-lamp",
          "unitId": "demo-b-g6s1-u1",
          "en": "lamp",
          "zh": "\u706F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "lamp"
          ],
          "tricky": "",
          "example": "What does \u201Clamp\u201D mean?",
          "exampleZh": "\u201Clamp\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s1-u1-clock",
          "unitId": "demo-b-g6s1-u1",
          "en": "clock",
          "zh": "\u949F",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "clock"
          ],
          "tricky": "",
          "example": "What does \u201Cclock\u201D mean?",
          "exampleZh": "\u201Cclock\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s1-u1-basket",
          "unitId": "demo-b-g6s1-u1",
          "en": "basket",
          "zh": "\u7BEE\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "basket"
          ],
          "tricky": "",
          "example": "What does \u201Cbasket\u201D mean?",
          "exampleZh": "\u201Cbasket\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s1-u1-bottle",
          "unitId": "demo-b-g6s1-u1",
          "en": "bottle",
          "zh": "\u74F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "bottle"
          ],
          "tricky": "",
          "example": "What does \u201Cbottle\u201D mean?",
          "exampleZh": "\u201Cbottle\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    },
    {
      "id": "demo-b-g6s2-u1",
      "grade": "g6s2",
      "gradeLabel": "6\u5E74\u7EA7",
      "unitLabel": "\u793A\u4F8B 1",
      "title": "\u81EA\u7136 \xB7 Nature",
      "icon": "\u2726",
      "themeColor": "#3b82f6",
      "bossName": "\u8BCD\u6C47\u6311\u6218",
      "sticker": {
        "id": "st-demo-b-g6s2-u1",
        "name": "\u81EA\u7136",
        "icon": "\u2726",
        "desc": "\u5B8C\u6210\u793A\u4F8B\u5173\u5361"
      },
      "words": [
        {
          "id": "demo-b-g6s2-u1-cloud",
          "unitId": "demo-b-g6s2-u1",
          "en": "cloud",
          "zh": "\u4E91",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "cloud"
          ],
          "tricky": "",
          "example": "What does \u201Ccloud\u201D mean?",
          "exampleZh": "\u201Ccloud\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s2-u1-river",
          "unitId": "demo-b-g6s2-u1",
          "en": "river",
          "zh": "\u6CB3",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "river"
          ],
          "tricky": "",
          "example": "What does \u201Criver\u201D mean?",
          "exampleZh": "\u201Criver\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s2-u1-leaf",
          "unitId": "demo-b-g6s2-u1",
          "en": "leaf",
          "zh": "\u53F6\u5B50",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "leaf"
          ],
          "tricky": "",
          "example": "What does \u201Cleaf\u201D mean?",
          "exampleZh": "\u201Cleaf\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        },
        {
          "id": "demo-b-g6s2-u1-stone",
          "unitId": "demo-b-g6s2-u1",
          "en": "stone",
          "zh": "\u77F3\u5934",
          "phonetic": "",
          "emoji": "\u2726",
          "syllables": [
            "stone"
          ],
          "tricky": "",
          "example": "What does \u201Cstone\u201D mean?",
          "exampleZh": "\u201Cstone\u201D\u662F\u4EC0\u4E48\u610F\u601D\uFF1F"
        }
      ]
    }
  ];

  // data/wordbooks.js
  var SEMESTERS = [
    {
      "id": "g3s1",
      "label": "\u4E09\u5E74\u7EA7\u4E0A\u518C",
      "short": "\u4E09\u4E0A"
    },
    {
      "id": "g3s2",
      "label": "\u4E09\u5E74\u7EA7\u4E0B\u518C",
      "short": "\u4E09\u4E0B"
    },
    {
      "id": "g4s1",
      "label": "\u56DB\u5E74\u7EA7\u4E0A\u518C",
      "short": "\u56DB\u4E0A"
    },
    {
      "id": "g4s2",
      "label": "\u56DB\u5E74\u7EA7\u4E0B\u518C",
      "short": "\u56DB\u4E0B"
    },
    {
      "id": "g5s1",
      "label": "\u4E94\u5E74\u7EA7\u4E0A\u518C",
      "short": "\u4E94\u4E0A"
    },
    {
      "id": "g5s2",
      "label": "\u4E94\u5E74\u7EA7\u4E0B\u518C",
      "short": "\u4E94\u4E0B"
    },
    {
      "id": "g6s1",
      "label": "\u516D\u5E74\u7EA7\u4E0A\u518C",
      "short": "\u516D\u4E0A"
    },
    {
      "id": "g6s2",
      "label": "\u516D\u5E74\u7EA7\u4E0B\u518C",
      "short": "\u516D\u4E0B"
    }
  ];
  var SEMESTER_SHORT_LABELS = Object.fromEntries(
    SEMESTERS.map((s) => [s.id, s.short])
  );
  var CLIMB_TIERS = SEMESTERS.map((s, idx) => ({
    tier: idx,
    semester: s.id,
    label: s.label,
    short: s.short,
    title: `\u7B2C ${idx + 1} \u9636 \xB7 ${s.label}`,
    modeHint: idx <= 1 ? "\u542C\u97F3\u9009\u8BCD\u4E3A\u4E3B \xB7 \u592F\u5B9E\u6838\u5FC3\u57FA\u7840" : idx <= 3 ? "\u9009\u8BCD + \u81EA\u7136\u62FC\u8BFB \xB7 \u5F3A\u5316\u6613\u6DF7\u5206\u8FA8" : idx <= 5 ? "\u7CBE\u82F1\u76F2\u542C + \u62FC\u8BFB + \u62FC\u5199\u8FDB\u9636" : "\u5168\u9898\u578B\u6DF7\u5408\u7A81\u51FB + \u9AD8\u9636\u6613\u6DF7\u5927\u6311\u6218"
  }));
  var CONFUSABLE_CLUSTERS = [
    [
      "red",
      "bed",
      "head",
      "bread",
      "read"
    ],
    [
      "pen",
      "ten",
      "hen",
      "men",
      "open"
    ],
    [
      "bag",
      "big",
      "pig",
      "dig",
      "leg"
    ],
    [
      "cat",
      "cap",
      "hat",
      "fat",
      "mat",
      "rat",
      "bat"
    ],
    [
      "book",
      "look",
      "cook",
      "foot",
      "good",
      "food"
    ],
    [
      "ear",
      "bear",
      "pear",
      "near",
      "hear",
      "wear",
      "year",
      "dear"
    ],
    [
      "eye",
      "bye",
      "my",
      "fly",
      "shy",
      "sky"
    ],
    [
      "nose",
      "rose",
      "close",
      "those",
      "whose"
    ],
    [
      "hand",
      "band",
      "land",
      "sand",
      "stand",
      "and"
    ],
    [
      "face",
      "race",
      "place",
      "space",
      "cake"
    ],
    [
      "rice",
      "nice",
      "ice",
      "mice",
      "dice"
    ],
    [
      "bike",
      "like",
      "hike",
      "kite",
      "white",
      "write"
    ],
    [
      "duck",
      "luck",
      "truck",
      "clock",
      "sock",
      "black",
      "back"
    ],
    [
      "tree",
      "three",
      "green",
      "sheep",
      "sleep",
      "sweet",
      "street"
    ],
    [
      "boat",
      "coat",
      "goat",
      "road"
    ],
    [
      "car",
      "card",
      "park",
      "dark",
      "star",
      "far",
      "arm",
      "farm"
    ],
    [
      "tall",
      "ball",
      "wall",
      "hall",
      "small",
      "fall",
      "call",
      "all"
    ],
    [
      "sun",
      "fun",
      "run",
      "gun",
      "mum",
      "one"
    ],
    [
      "hot",
      "not",
      "dog",
      "box",
      "fox",
      "lot"
    ],
    [
      "cold",
      "old",
      "gold",
      "hold",
      "told"
    ],
    [
      "cool",
      "pool",
      "school",
      "fool",
      "tool"
    ],
    [
      "fish",
      "dish",
      "wish",
      "wash"
    ],
    [
      "ship",
      "shop",
      "shoe",
      "short",
      "shirt",
      "skirt"
    ],
    [
      "chair",
      "hair",
      "fair",
      "pair",
      "stair"
    ],
    [
      "day",
      "may",
      "way",
      "say",
      "play",
      "stay",
      "today"
    ],
    [
      "night",
      "light",
      "right",
      "bright",
      "eight"
    ],
    [
      "rain",
      "train",
      "pain",
      "paint",
      "wait"
    ],
    [
      "snow",
      "slow",
      "show",
      "know",
      "window",
      "yellow",
      "shadow"
    ],
    [
      "cow",
      "how",
      "now",
      "brown",
      "down",
      "town"
    ],
    [
      "house",
      "mouse",
      "mouth",
      "month",
      "south"
    ],
    [
      "thirteen",
      "fourteen",
      "fifteen",
      "sixteen",
      "seventeen",
      "eighteen",
      "nineteen"
    ],
    [
      "thirty",
      "forty",
      "fifty",
      "sixty",
      "seventy",
      "eighty",
      "ninety",
      "twenty"
    ],
    [
      "tuesday",
      "thursday",
      "sunday",
      "monday",
      "friday",
      "saturday",
      "wednesday"
    ],
    [
      "january",
      "february",
      "june",
      "july",
      "april",
      "august"
    ],
    [
      "younger",
      "older",
      "taller",
      "shorter",
      "longer",
      "thinner",
      "heavier",
      "bigger",
      "smaller",
      "stronger",
      "smarter",
      "lower",
      "faster",
      "better"
    ],
    [
      "uncle",
      "aunt",
      "auntie",
      "cousin",
      "grandma",
      "grandad"
    ],
    [
      "kitchen",
      "chicken",
      "children"
    ],
    [
      "work",
      "walk",
      "word",
      "world",
      "warm"
    ],
    [
      "quiet",
      "quite",
      "quick"
    ],
    [
      "letter",
      "better",
      "later",
      "water"
    ],
    [
      "weather",
      "sweater",
      "father",
      "mother",
      "brother",
      "together"
    ],
    [
      "plane",
      "plant",
      "plan",
      "plate",
      "play"
    ],
    [
      "glass",
      "class",
      "grass",
      "pass"
    ],
    [
      "clean",
      "clear",
      "clever"
    ],
    [
      "wear",
      "where",
      "there",
      "here"
    ],
    [
      "live",
      "like",
      "love",
      "life",
      "left"
    ],
    [
      "study",
      "sunny",
      "funny",
      "bunny",
      "cloudy",
      "windy",
      "rainy",
      "snowy"
    ],
    [
      "diary",
      "dictionary",
      "dirty"
    ],
    [
      "cinema",
      "camera"
    ],
    [
      "habit",
      "rabbit"
    ],
    [
      "hero",
      "heroine"
    ],
    [
      "desert",
      "dessert"
    ],
    [
      "dairy",
      "diary"
    ]
  ];
  var ALL_UNITS = [...PEP_UNITS, ...JOININ_UNITS];
  var ALL_WORDS = ALL_UNITS.flatMap((unit) => unit.words);
  var UNIT_MAP = new Map(ALL_UNITS.map((unit) => [unit.id, unit]));
  var WORD_MAP = new Map(ALL_WORDS.map((word) => [word.id, word]));
  function getEditionUnits(edition = "pep") {
    return edition === "joinin" ? JOININ_UNITS : PEP_UNITS;
  }
  function getEditionWords(edition = "pep") {
    return getEditionUnits(edition).flatMap((u) => u.words);
  }
  function getUnitById(unitId) {
    return UNIT_MAP.get(unitId) || null;
  }
  function getWordById(wordId) {
    return WORD_MAP.get(wordId) || null;
  }

  // data/math_curriculum.js
  var MATH_GRADES = [
    { id: "g1", grade: 1, label: "\u4E00\u5E74\u7EA7", short: "1\u5E74\u7EA7", desc: "20\u4EE5\u5185\u52A0\u51CF \xB7 \u51D1\u5341\u6CD5" },
    { id: "g2", grade: 2, label: "\u4E8C\u5E74\u7EA7", short: "2\u5E74\u7EA7", desc: "\u767E\u4EE5\u5185\u52A0\u51CF \xB7 \u4E5D\u4E5D\u4E58\u6CD5" },
    { id: "g3", grade: 3, label: "\u4E09\u5E74\u7EA7", short: "3\u5E74\u7EA7", desc: "\u8868\u5185\u9664\u6CD5 \xB7 \u4E24\u4F4D\u6570\xD7\u4E00\u4F4D\u6570" },
    { id: "g4", grade: 4, label: "\u56DB\u5E74\u7EA7", short: "4\u5E74\u7EA7", desc: "\u4E09\u4F4D\u6570\u52A0\u51CF \xB7 \u4E24\u4F4D\u6570\u4E58\u6CD5" },
    { id: "g5", grade: 5, label: "\u4E94\u5E74\u7EA7", short: "5\u5E74\u7EA7", desc: "\u5C0F\u6570\u56DB\u5219 \xB7 \u7B80\u6613\u65B9\u7A0B\u6C42 x" },
    { id: "g6", grade: 6, label: "\u516D\u5E74\u7EA7", short: "6\u5E74\u7EA7", desc: "\u5206\u6570\u767E\u5206\u6570 \xB7 \u5E38\u89C1\u5E73\u65B9\u901F\u7B97" }
  ];
  var randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  var pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  var shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  function buildNumericDistractors(answer, deltas = [-1, 1, -2, 2, -10, 10, -3, 3], allowZero = true) {
    const minVal = allowZero ? 0 : 1;
    const set = /* @__PURE__ */ new Set([String(answer)]);
    const pool = shuffle(deltas);
    for (const d of pool) {
      const cand = answer + d;
      if (cand >= minVal && !set.has(String(cand))) {
        set.add(String(cand));
        if (set.size >= 3) break;
      }
    }
    let step = 1;
    while (set.size < 3) {
      const cand = answer + step;
      if (cand >= minVal) set.add(String(cand));
      step = step > 0 ? -step : -step + 1;
    }
    return Array.from(set).filter((v) => v !== String(answer)).slice(0, 2);
  }
  function makeG1() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const a2 = randInt(5, 9);
      const b = randInt(11 - a2, 9);
      const ans2 = a2 + b;
      return {
        prompt: `${a2} + ${b} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-1, 1, -2, 2, 10, -10]),
        explain: `${a2} + ${b} = ${ans2}`
      };
    }
    if (kind === 1) {
      const a2 = randInt(11, 18);
      const b = randInt(a2 % 10 + 1, 9);
      const ans2 = a2 - b;
      return {
        prompt: `${a2} - ${b} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-1, 1, -2, 2, 10]),
        explain: `${a2} - ${b} = ${ans2}`
      };
    }
    const a = randInt(1, 9);
    const ans = 10 - a;
    return {
      prompt: `${a} + ( ? ) = 10`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-1, 1, -2, 2], false),
      explain: `${a} + ${ans} = 10`
    };
  }
  function makeG2() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const a2 = randInt(2, 9);
      const b2 = randInt(2, 9);
      const ans2 = a2 * b2;
      const near = [
        (a2 - 1) * b2,
        (a2 + 1) * b2,
        a2 * (b2 - 1),
        a2 * (b2 + 1),
        ans2 + 10,
        ans2 - 10,
        ans2 + 1,
        ans2 - 1
      ].map((x) => x - ans2).filter((d) => d !== 0);
      return {
        prompt: `${a2} \xD7 ${b2} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, near, false),
        explain: `${a2} \xD7 ${b2} = ${ans2}`
      };
    }
    if (kind === 1) {
      const a2 = randInt(24, 78);
      const b2 = randInt(13, 95 - a2);
      const ans2 = a2 + b2;
      return {
        prompt: `${a2} + ${b2} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-10, 10, -1, 1, -9, 9]),
        explain: `${a2} + ${b2} = ${ans2}`
      };
    }
    const a = randInt(45, 96);
    const b = randInt(15, a - 12);
    const ans = a - b;
    return {
      prompt: `${a} - ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -1, 1, -2, 2]),
      explain: `${a} - ${b} = ${ans}`
    };
  }
  function makeG3() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const b2 = randInt(2, 9);
      const q = randInt(2, 9);
      const a2 = b2 * q;
      return {
        prompt: `${a2} \xF7 ${b2} = ?`,
        answer: String(q),
        distractors: buildNumericDistractors(q, [-1, 1, -2, 2, 3], false),
        explain: `${a2} \xF7 ${b2} = ${q}`
      };
    }
    if (kind === 1) {
      const a2 = randInt(12, 38);
      const b2 = randInt(3, 8);
      const ans2 = a2 * b2;
      return {
        prompt: `${a2} \xD7 ${b2} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-10, 10, -b2, b2, -2, 2], false),
        explain: `${a2} \xD7 ${b2} = ${ans2}`
      };
    }
    const a = randInt(2, 8) * 100;
    const b = randInt(1, 7) * 100;
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-100, 100, -200, 200, -10, 10]),
      explain: `${a} + ${b} = ${ans}`
    };
  }
  function makeG4() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const pairs = [
        [25, 4],
        [25, 8],
        [25, 12],
        [25, 16],
        [125, 8],
        [15, 12],
        [18, 15],
        [24, 15],
        [12, 14],
        [16, 15],
        [14, 15]
      ];
      const [a2, b2] = pick(pairs);
      const ans2 = a2 * b2;
      return {
        prompt: `${a2} \xD7 ${b2} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-10, 10, -20, 20, -100, 100], false),
        explain: `${a2} \xD7 ${b2} = ${ans2}`
      };
    }
    if (kind === 1) {
      const a2 = randInt(12, 40);
      const b2 = randInt(3, 8);
      const c = randInt(2, 7);
      const ans2 = a2 + b2 * c;
      const trap = (a2 + b2) * c;
      const deltas = [trap - ans2, -10, 10, -2, 2].filter((d) => d !== 0);
      return {
        prompt: `${a2} + ${b2} \xD7 ${c} = ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, deltas, false),
        explain: `\u5148\u4E58\u9664\u540E\u52A0\u51CF\uFF1A${a2} + ${b2 * c} = ${ans2}`
      };
    }
    const a = randInt(180, 520);
    const b = randInt(110, 390);
    const ans = a + b;
    return {
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-100, 100, -10, 10, -20, 20]),
      explain: `${a} + ${b} = ${ans}`
    };
  }
  function makeG5() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const aTenths = pick([12, 15, 25, 35, 45, 5, 8, 6]);
      const b2 = randInt(2, 6);
      const aStr = (aTenths / 10).toFixed(1);
      const ans = Number((aTenths * b2 / 10).toFixed(1));
      const trapA = Number((ans * 10).toFixed(1));
      const trapB = Number(Math.max(0.2, ans + 0.5).toFixed(1));
      const trapC = Number(Math.max(0.2, ans - 0.5).toFixed(1));
      const trapD = Number((ans + 1).toFixed(1));
      const dist2 = [];
      for (const t of [trapA, trapB, trapC, trapD]) {
        const s = String(t);
        if (s !== String(ans) && !dist2.includes(s)) dist2.push(s);
      }
      return {
        prompt: `${aStr} \xD7 ${b2} = ?`,
        answer: String(ans),
        distractors: dist2.slice(0, 2),
        explain: `${aStr} \xD7 ${b2} = ${ans}`
      };
    }
    if (kind === 1) {
      const x = randInt(3, 18);
      const k = randInt(2, 5);
      const offset = randInt(4, 15);
      const rhs = k * x + offset;
      return {
        prompt: `${k}x + ${offset} = ${rhs}, x=?`,
        answer: String(x),
        distractors: buildNumericDistractors(x, [-1, 1, -2, 2, 3], false),
        explain: `${k}\xD7${x} + ${offset} = ${rhs}`
      };
    }
    const a = randInt(15, 85);
    const b = randInt(12, 65);
    const sum = ((a + b) / 10).toFixed(1).replace(/\.0$/, "");
    const d1 = ((a + b + 10) / 10).toFixed(1).replace(/\.0$/, "");
    const d2 = (Math.max(10, a + b - 5) / 10).toFixed(1).replace(/\.0$/, "");
    const dist = [d1, d2, String(Number(sum) + 2)].filter((s) => s !== sum).slice(0, 2);
    return {
      prompt: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`,
      answer: sum,
      distractors: dist,
      explain: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ${sum}`
    };
  }
  function makeG6() {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const table = [
        { prompt: "25% \xD7 36 = ?", ans: "9", dist: ["12", "8"] },
        { prompt: "20% \xD7 45 = ?", ans: "9", dist: ["10", "15"] },
        { prompt: "50% \xD7 68 = ?", ans: "34", dist: ["32", "24"] },
        { prompt: "75% \xD7 16 = ?", ans: "12", dist: ["10", "8"] },
        { prompt: "1/4 + 3/4 = ?", ans: "1", dist: ["1/2", "4/8"] },
        { prompt: "3/5 = ( ? )%", ans: "60", dist: ["35", "75"] },
        { prompt: "3/4 = ( ? )%", ans: "75", dist: ["65", "80"] },
        { prompt: "1/8 = ( ? )%", ans: "12.5", dist: ["18", "25"] },
        { prompt: "3/8 = ( ? )", ans: "0.375", dist: ["0.38", "0.625"] },
        { prompt: "12\xB2 = ?", ans: "144", dist: ["124", "164"] },
        { prompt: "15\xB2 = ?", ans: "225", dist: ["215", "255"] },
        { prompt: "25\xB2 = ?", ans: "625", dist: ["525", "650"] },
        { prompt: "3.14 \xD7 4 = ?", ans: "12.56", dist: ["12.46", "13.56"] },
        { prompt: "3.14 \xD7 2 = ?", ans: "6.28", dist: ["6.18", "6.48"] }
      ];
      const row = pick(table);
      return {
        prompt: row.prompt,
        answer: row.ans,
        distractors: row.dist,
        explain: `${row.prompt.replace("?", row.ans)}`
      };
    }
    if (kind === 1) {
      const k = randInt(2, 6);
      const a = randInt(2, 5);
      const b = randInt(3, 7);
      const ans2 = b * k;
      return {
        prompt: `${a} : ${b} = ${a * k} : ?`,
        answer: String(ans2),
        distractors: buildNumericDistractors(ans2, [-k, k, -2, 2, -1, 1], false),
        explain: `\u6BD4\u503C\u4E0D\u53D8\uFF0C\u6269\u5927 ${k} \u500D\u5F97 ${ans2}`
      };
    }
    const n = pick([11, 13, 14, 16, 17, 18, 19]);
    const ans = n * n;
    return {
      prompt: `${n} \xD7 ${n} = ?`,
      answer: String(ans),
      distractors: buildNumericDistractors(ans, [-10, 10, -2, 2, -20, 20], false),
      explain: `${n}\xB2 = ${ans}`
    };
  }
  var GENERATORS = { g1: makeG1, g2: makeG2, g3: makeG3, g4: makeG4, g5: makeG5, g6: makeG6 };
  function generateMathQuestion(gradeId = "g2") {
    const gen = GENERATORS[gradeId] || makeG2;
    const q = gen();
    const options = shuffle([
      { label: q.answer, isCorrect: true },
      { label: q.distractors[0], isCorrect: false },
      { label: q.distractors[1], isCorrect: false }
    ]);
    return {
      id: `math_${gradeId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject: "math",
      mode: "math_calc",
      prompt: q.prompt,
      answer: q.answer,
      explain: q.explain,
      options
    };
  }
  function generateStrategyGate(squadCount = 6) {
    const n = Math.max(1, squadCount);
    let good, alt;
    if (n <= 7) {
      const addBig = randInt(6, 10);
      good = { label: `+${addBig} \u961F\u5458`, apply: (c) => c + addBig, delta: addBig, badge: "\u589E\u63F4" };
      alt = { label: "\xD72 \u7FFB\u500D", apply: (c) => c * 2, delta: n, badge: "\u500D\u589E" };
    } else if (n <= 22) {
      const addMed = randInt(4, 9);
      good = { label: "\xD72 \u7FFB\u500D", apply: (c) => c * 2, delta: n, badge: "\u8D85\u503C" };
      alt = { label: `+${addMed} \u961F\u5458`, apply: (c) => c + addMed, delta: addMed, badge: "\u7A33\u5065" };
    } else {
      const addSmall = randInt(8, 14);
      good = { label: "\xD72 \u7FFB\u500D", apply: (c) => c * 2, delta: n, badge: "\u500D\u589E" };
      alt = { label: `+${addSmall} \u961F\u5458`, apply: (c) => c + addSmall, delta: addSmall, badge: "\u8865\u7ED9" };
    }
    const pair = Math.random() < 0.5 ? [good, alt] : [alt, good];
    return {
      isStrategy: true,
      lanes: 2,
      prompt: "\u26A1 \u7B56\u7565\u589E\u76CA\u95E8\uFF01\u9009\u6536\u76CA\u66F4\u9AD8\u7684\u4E00\u4FA7\uFF01",
      options: pair
    };
  }

  // js/edu_core.js
  var STORAGE_KEY = "xiaoyu_gate_rush_v1";
  var scheduler = fsrs(generatorParameters({
    enable_fuzz: true,
    enable_short_term: true
  }));
  var HEROES = [
    {
      id: "fish_captain",
      name: "\u5C0F\u9C7C\u961F\u957F",
      tag: "\u8FDE\u5BF9\u589E\u5458 +1",
      desc: "\u521D\u59CB 6 \u540D\u961F\u5458\uFF0C\u6BCF\u6B21\u8FDE\u7EED\u7B54\u5BF9\u989D\u5916\u591A\u53EC\u5524 +1 \u4F4D\u5C0F\u9C7C\u961F\u53CB\u3002",
      price: 0,
      startSquad: 6,
      startShield: 0,
      boostBonus: 1,
      coinBonus: 1,
      bountyBonus: 1,
      speedGrace: 1,
      accent: "#00B4D8"
    },
    {
      id: "bubble_knight",
      name: "\u56E2\u56E2\u9A91\u58EB",
      tag: "\u5F00\u5C40 1 \u5C42\u62A4\u76FE",
      desc: "\u5F00\u5C40\u81EA\u5E26 1 \u5C42\u6CE1\u6CE1\u62A4\u76FE\uFF0C\u9996\u6B21\u649E\u9519\u95E8\u514D\u6263\u961F\u5458\uFF0C\u7A33\u624E\u7A33\u6253\uFF01",
      price: 0,
      startSquad: 6,
      startShield: 1,
      boostBonus: 1,
      coinBonus: 1,
      bountyBonus: 1,
      speedGrace: 1,
      accent: "#FF7A00"
    },
    {
      id: "spark_cat",
      name: "\u55B5\u545C\u6280\u5E08",
      tag: "\u6C2E\u6C14 +35% \xB7 \u661F\u5E01 +15%",
      desc: "\u6BCF\u6B21\u7B54\u5BF9\u5F69\u8679\u6C2E\u6C14\u52A0\u901F\u5EF6\u957F 35%\uFF0C\u672C\u5C40\u661F\u5E01\u7ED3\u7B97\u989D\u5916 +15%\u3002",
      price: 40,
      startSquad: 6,
      startShield: 0,
      boostBonus: 1.35,
      coinBonus: 1.15,
      bountyBonus: 1,
      speedGrace: 1,
      accent: "#EC4899"
    },
    {
      id: "star_deer",
      name: "\u9E7F\u9E23\u661F\u4F7F",
      tag: "\u76F2\u542C +25% \xB7 \u5BBD\u5BB9\u51CF\u901F",
      desc: "\u4ECE\u5BB9\u89C2\u5BDF\u8DEF\u51B5\uFF08\u95E8\u901F\u5FAE\u964D 12%\uFF09\uFF0C\u76F2\u542C\u51B2\u523A\u8D4F\u91D1\u989D\u5916 +25%\u3002",
      price: 60,
      startSquad: 6,
      startShield: 0,
      boostBonus: 1,
      coinBonus: 1.05,
      bountyBonus: 1.25,
      speedGrace: 0.88,
      accent: "#8B5CF6"
    }
  ];
  var ENGLISH_MODES = [
    { id: "zh_to_en", label: "\u770B\u4E49\u649E\u8BCD", desc: "\u9759\u9ED8\u8BFB\u4E2D\u6587\u91CA\u4E49 \xB7 \u649E\u7834\u6B63\u786E\u82F1\u6587\u95E8" },
    { id: "en_to_zh", label: "\u770B\u8BCD\u649E\u4E49", desc: "\u770B\u82F1\u6587\u5355\u8BCD \xB7 \u649E\u7834\u6B63\u786E\u4E2D\u6587\u95E8" },
    { id: "listen_en", label: "\u76F2\u542C\u51B2\u523A +35%", desc: "\u4EC5\u542C\u7F8E\u97F3\u53D1\u97F3 \xB7 \u76F2\u9009\u82F1\u6587\u5149\u95E8\u9AD8\u8D4F\u91D1" }
  ];
  var SPEED_MODES = [
    { id: "relaxed", label: "\u8F7B\u677E", desc: "\u4F4E\u5E74\u7EA7\u53CB\u597D" },
    { id: "normal", label: "\u6807\u51C6", desc: "\u63A8\u8350\u8282\u594F" },
    { id: "turbo", label: "\u6781\u901F", desc: "\u51B2\u699C\u6311\u6218" }
  ];
  var DEFAULT_SAVE = {
    subject: "english",
    // 'english' | 'math'
    edition: "pep",
    // 'pep' | 'joinin'
    semester: "g3s1",
    unitId: "g3s1-u1",
    engScope: "unit",
    // 'unit' | 'semester' | 'wrong'
    engMode: "zh_to_en",
    // 'zh_to_en' | 'en_to_zh' | 'listen_en'
    mathGrade: "g2",
    speed: "normal",
    heroId: "fish_captain",
    stars: 50,
    totalRuns: 0,
    bestScore: 0,
    unlockedHeroes: ["fish_captain", "bubble_knight"],
    wrongWords: {},
    // edition -> [wordId...]
    wrongMath: [],
    // [{ prompt, answer, explain }]
    fsrsCards: {},
    // wordId -> serialized FSRS card
    playSecondsToday: 0,
    lastPlayDate: ""
  };
  function todayKey() {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
      }
      const parsed = JSON.parse(raw);
      const merged = {
        ...DEFAULT_SAVE,
        ...parsed,
        wrongWords: { ...parsed.wrongWords || {} },
        fsrsCards: { ...parsed.fsrsCards || {} },
        unlockedHeroes: Array.isArray(parsed.unlockedHeroes) ? Array.from(/* @__PURE__ */ new Set(["fish_captain", "bubble_knight", ...parsed.unlockedHeroes])) : [...DEFAULT_SAVE.unlockedHeroes]
      };
      if (merged.lastPlayDate !== todayKey()) {
        merged.playSecondsToday = 0;
        merged.lastPlayDate = todayKey();
      }
      return merged;
    } catch {
      return { ...DEFAULT_SAVE, lastPlayDate: todayKey() };
    }
  }
  function persistSave(save2) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save2));
    } catch {
    }
  }
  function getHero(heroId) {
    return HEROES.find((h) => h.id === heroId) || HEROES[0];
  }
  function getUnitsForSemester(edition, semesterId) {
    return getEditionUnits(edition).filter((u) => (u.grade || u.semester) === semesterId);
  }
  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }
  var CONFUSABLE_LOOKUP = (() => {
    const map = /* @__PURE__ */ new Map();
    for (const group of CONFUSABLE_CLUSTERS) {
      for (const w of group) {
        const k = w.toLowerCase();
        if (!map.has(k)) map.set(k, /* @__PURE__ */ new Set());
        for (const peer of group) {
          if (peer.toLowerCase() !== k) map.get(k).add(peer.toLowerCase());
        }
      }
    }
    return map;
  })();
  function pickConfusableWords(target, poolWords, need = 2) {
    const targetEn = target.en.toLowerCase();
    const targetZh = target.zh.trim();
    const candidates = poolWords.filter(
      (w) => w.id !== target.id && w.en.toLowerCase() !== targetEn && w.zh.trim() !== targetZh
    );
    const clusterPeers = CONFUSABLE_LOOKUP.get(targetEn) || /* @__PURE__ */ new Set();
    const scored = candidates.map((w) => {
      const en = w.en.toLowerCase();
      let score = 0;
      if (clusterPeers.has(en)) score += 100;
      const dist = levenshtein(targetEn, en);
      score += Math.max(0, 12 - dist * 2);
      if (en[0] === targetEn[0]) score += 4;
      if (en.slice(-2) === targetEn.slice(-2)) score += 3;
      if (Math.abs(en.length - targetEn.length) <= 1) score += 2;
      return { w, score: score + Math.random() * 1.8 };
    });
    scored.sort((a, b) => b.score - a.score);
    const chosen = [];
    const seenEn = /* @__PURE__ */ new Set([targetEn]);
    const seenZh = /* @__PURE__ */ new Set([targetZh]);
    for (const item of scored) {
      const en = item.w.en.toLowerCase();
      const zh = item.w.zh.trim();
      if (seenEn.has(en) || seenZh.has(zh)) continue;
      seenEn.add(en);
      seenZh.add(zh);
      chosen.push(item.w);
      if (chosen.length >= need) break;
    }
    return chosen;
  }
  function shuffle2(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function buildEnglishPool(save2) {
    const edition = save2.edition || "pep";
    const allEditionWords = getEditionWords(edition);
    if (save2.engScope === "wrong") {
      const ids = save2.wrongWords?.[edition] || [];
      const list = ids.map((id) => getWordById(id)).filter(Boolean);
      if (list.length >= 3) return { targetPool: list, distractorPool: allEditionWords };
    }
    if (save2.engScope === "semester") {
      const units = getUnitsForSemester(edition, save2.semester);
      const words = units.flatMap((u) => u.words);
      if (words.length >= 3) return { targetPool: words, distractorPool: allEditionWords };
    }
    const unit = getUnitById(save2.unitId) || getUnitsForSemester(edition, save2.semester)[0] || getEditionUnits(edition)[0];
    return {
      targetPool: unit ? unit.words : allEditionWords.slice(0, 12),
      distractorPool: allEditionWords
    };
  }
  function selectNextEnglishWord(save2, usedIds) {
    const { targetPool, distractorPool } = buildEnglishPool(save2);
    const wrongSet = new Set(save2.wrongWords?.[save2.edition] || []);
    const now = Date.now();
    let candidates = targetPool.filter((w) => !usedIds.has(w.id));
    if (!candidates.length) candidates = targetPool;
    const ranked = candidates.map((w) => {
      let prio = Math.random() * 4;
      if (wrongSet.has(w.id)) prio += 12;
      const rawCard = save2.fsrsCards?.[w.id];
      if (!rawCard) {
        prio += 6;
      } else if (rawCard.due && new Date(rawCard.due).getTime() <= now) {
        prio += 10;
      }
      return { w, prio };
    });
    ranked.sort((a, b) => b.prio - a.prio);
    const target = ranked[0].w;
    const distractors = pickConfusableWords(target, distractorPool, 2);
    const mode = save2.engMode || "zh_to_en";
    let prompt = target.zh;
    let options = [];
    if (mode === "en_to_zh") {
      prompt = target.en;
      options = shuffle2([
        { label: target.zh, isCorrect: true, word: target },
        ...distractors.map((d) => ({ label: d.zh, isCorrect: false, word: d }))
      ]);
    } else {
      prompt = mode === "listen_en" ? "\u{1F50A} \u542C\u7F8E\u97F3\u9009\u5355\u8BCD" : target.zh;
      options = shuffle2([
        { label: target.en, isCorrect: true, word: target },
        ...distractors.map((d) => ({ label: d.en, isCorrect: false, word: d }))
      ]);
    }
    return {
      id: target.id,
      subject: "english",
      mode,
      word: target,
      prompt,
      answer: mode === "en_to_zh" ? target.zh : target.en,
      explain: `${target.en} \xB7 ${target.zh}`,
      options
    };
  }
  function recordEnglishAnswer(save2, wordObj, isCorrect) {
    if (!wordObj?.id) return;
    const edition = save2.edition || "pep";
    if (!save2.wrongWords[edition]) save2.wrongWords[edition] = [];
    const list = save2.wrongWords[edition];
    if (isCorrect) {
      const idx = list.indexOf(wordObj.id);
      if (idx !== -1) list.splice(idx, 1);
    } else if (!list.includes(wordObj.id)) {
      list.unshift(wordObj.id);
      if (list.length > 80) list.pop();
    }
    try {
      const raw = save2.fsrsCards[wordObj.id];
      const card = raw ? { ...createEmptyCard(), ...raw, due: new Date(raw.due) } : createEmptyCard();
      const rating = isCorrect ? Rating.Good : Rating.Again;
      const next = scheduler.next(card, /* @__PURE__ */ new Date(), rating);
      save2.fsrsCards[wordObj.id] = {
        ...next.card,
        due: next.card.due.toISOString(),
        last_review: next.card.last_review ? next.card.last_review.toISOString() : (/* @__PURE__ */ new Date()).toISOString()
      };
    } catch {
    }
  }
  function buildRunQueue(save2, gatesPerRun = 10, strategyInterval = 3) {
    const items = [];
    const usedIds = /* @__PURE__ */ new Set();
    for (let i = 1; i <= gatesPerRun; i++) {
      const isStrat = i < gatesPerRun && i % strategyInterval === 0;
      if (isStrat) {
        items.push({ index: i, kind: "strategy" });
      } else if (save2.subject === "math") {
        const q = generateMathQuestion(save2.mathGrade || "g2");
        items.push({ index: i, kind: "question", question: q });
      } else {
        const q = selectNextEnglishWord(save2, usedIds);
        usedIds.add(q.id);
        items.push({ index: i, kind: "question", question: q });
      }
    }
    return items;
  }

  // data/word_audio_map.js
  var WORD_AUDIO_MAP = {};

  // js/audio.js
  var SFX_FILES = /* @__PURE__ */ new Set([
    "click",
    "type",
    "error",
    "reload",
    "impact",
    "hurt",
    "shield",
    "combo",
    "support",
    "success",
    "failure",
    "low_health"
  ]);
  var COMBO_FREQS = [523.25, 587.33, 659.25, 698.46];
  var SUNNY_CHORD = [523.25, 659.25, 783.99, 1046.5];
  var ctx = null;
  var compressor = null;
  var masterGain = null;
  var sfxGain = null;
  var muted = false;
  var activeVoices = 0;
  var maxVoices = 12;
  var sfxBuffers = /* @__PURE__ */ new Map();
  var preloadStarted = false;
  var fetchBlocked = false;
  var activeWordAudio = null;
  var currentSpeakToken = 0;
  function ensureCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -6;
        compressor.knee.value = 6;
        compressor.ratio.value = 12;
        compressor.attack.value = 3e-3;
        compressor.release.value = 0.12;
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : 0.78;
        sfxGain = ctx.createGain();
        sfxGain.gain.value = 0.72;
        sfxGain.connect(compressor);
        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended" && !document.hidden) {
      ctx.resume().catch(() => {
      });
    }
    return ctx;
  }
  function unlockAudio() {
    const c = ensureCtx();
    if (!c) return false;
    if (!preloadStarted) {
      preloadStarted = true;
      preloadSfx().catch(() => {
      });
    }
    return true;
  }
  async function preloadSfx() {
    if (fetchBlocked || typeof location !== "undefined" && location.protocol === "file:") {
      fetchBlocked = true;
      return;
    }
    const c = ensureCtx();
    if (!c) return;
    for (const name of SFX_FILES) {
      try {
        const resp = await fetch(`./assets/sfx/${name}.ogg`);
        if (!resp.ok) continue;
        const arr = await resp.arrayBuffer();
        const buf = await c.decodeAudioData(arr);
        sfxBuffers.set(name, buf);
      } catch {
        fetchBlocked = true;
        break;
      }
    }
  }
  function setMuted(val) {
    muted = !!val;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.78, ctx.currentTime, 0.02);
    }
    if (muted) {
      stopAllVoice();
    }
    return muted;
  }
  function isMuted() {
    return muted;
  }
  function stopAllVoice() {
    currentSpeakToken += 1;
    if (activeWordAudio) {
      try {
        activeWordAudio.pause();
        activeWordAudio.currentTime = 0;
      } catch {
      }
      activeWordAudio = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
      }
    }
  }
  function playSynthTone(freq, endFreq, duration = 0.12, type = "triangle", gainVal = 0.16, delaySec = 0) {
    if (muted || document.hidden) return;
    const c = ensureCtx();
    if (!c || !sfxGain || activeVoices >= maxVoices) return;
    activeVoices += 1;
    const t0 = c.currentTime + delaySec;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + duration);
    osc.connect(g);
    g.connect(sfxGain);
    osc.onended = () => {
      activeVoices = Math.max(0, activeVoices - 1);
    };
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }
  function playSfx(name) {
    if (muted || document.hidden) return;
    const c = ensureCtx();
    if (!c || !sfxGain) return;
    const buf = sfxBuffers.get(name);
    if (buf && activeVoices < maxVoices) {
      activeVoices += 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.value = 0.55;
      src.connect(g);
      g.connect(sfxGain);
      src.onended = () => {
        activeVoices = Math.max(0, activeVoices - 1);
      };
      src.start();
      return;
    }
    switch (name) {
      case "click":
        playSynthTone(540, 720, 0.06, "triangle", 0.14);
        break;
      case "combo":
        playSynthTone(660, 1180, 0.14, "triangle", 0.18);
        break;
      case "error":
      case "hurt":
        playSynthTone(240, 110, 0.18, "sawtooth", 0.14);
        break;
      case "shield":
        playSynthTone(420, 880, 0.2, "sine", 0.18);
        break;
      case "success":
        SUNNY_CHORD.forEach((f, i) => playSynthTone(f, f * 1.02, 0.22, "triangle", 0.14, i * 0.055));
        break;
      case "failure":
        playSynthTone(330, 150, 0.3, "triangle", 0.16);
        break;
      case "impact":
        playSynthTone(180, 80, 0.09, "triangle", 0.15);
        break;
      default:
        playSynthTone(520, 660, 0.08, "sine", 0.13);
    }
  }
  function playComboScale(streak = 1) {
    if (muted || document.hidden) return;
    const idx = Math.min(COMBO_FREQS.length - 1, Math.max(0, (streak - 1) % 4));
    const f = COMBO_FREQS[idx];
    playSynthTone(f, f * 1.12, 0.14, "triangle", 0.2);
    if (streak > 0 && streak % 4 === 0) {
      SUNNY_CHORD.forEach((cf, i) => playSynthTone(cf, cf, 0.2, "sine", 0.12, 0.06 + i * 0.04));
    }
  }
  function resolveWordAudioUrl(wordText) {
    if (!wordText) return null;
    const clean = String(wordText).trim().toLowerCase();
    const mapped = WORD_AUDIO_MAP[clean] || WORD_AUDIO_MAP[clean.replace(/[?!.,]+$/g, "")];
    if (!mapped) return null;
    if (!/^(?:https?:|data:|blob:|\/|\.?\.\/|assets\/)/i.test(mapped)) {
      return `./assets/audio/${mapped}`;
    }
    return mapped.startsWith("./") || mapped.startsWith("http") || mapped.startsWith("data:") ? mapped : `./${mapped}`;
  }
  function speakWord(wordText) {
    if (muted || !wordText || document.hidden) return Promise.resolve(false);
    const token = ++currentSpeakToken;
    if (activeWordAudio) {
      try {
        activeWordAudio.pause();
        activeWordAudio.currentTime = 0;
      } catch {
      }
      activeWordAudio = null;
    }
    const url = resolveWordAudioUrl(wordText);
    if (url) {
      return new Promise((resolve) => {
        const audio = new Audio(url);
        activeWordAudio = audio;
        audio.volume = 0.92;
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          if (activeWordAudio === audio) activeWordAudio = null;
          resolve(ok);
        };
        audio.onended = () => done(true);
        audio.onerror = () => {
          if (token !== currentSpeakToken) return done(false);
          speakViaTtsFallback(wordText, "en-US", token).then(done);
        };
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (token !== currentSpeakToken) return done(false);
            speakViaTtsFallback(wordText, "en-US", token).then(done);
          });
        }
      });
    }
    return speakViaTtsFallback(wordText, "en-US", token);
  }
  function speakViaTtsFallback(text, lang, token) {
    if (muted || typeof window === "undefined" || !window.speechSynthesis) {
      return Promise.resolve(false);
    }
    return new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        u.rate = 0.95;
        u.onend = () => resolve(token === currentSpeakToken);
        u.onerror = () => resolve(false);
        window.speechSynthesis.speak(u);
      } catch {
        resolve(false);
      }
    });
  }
  function getAudioTelemetry() {
    return {
      muted,
      hasContext: !!ctx,
      contextState: ctx?.state || "none",
      activeVoices,
      sfxLoaded: sfxBuffers.size,
      wordAudioTotal: Object.keys(WORD_AUDIO_MAP).length
    };
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAllVoice();
        if (ctx && ctx.state === "running") ctx.suspend().catch(() => {
        });
      } else if (!muted && ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
    });
    window.addEventListener("blur", () => {
      stopAllVoice();
    });
  }

  // js/input.js
  var LaneInputController = class {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.getLaneCount = typeof options.getLaneCount === "function" ? options.getLaneCount : () => 3;
      this.getCurrentLane = typeof options.getCurrentLane === "function" ? options.getCurrentLane : () => 1;
      this.isActive = typeof options.isActive === "function" ? options.isActive : () => true;
      this.onSetLane = typeof options.onSetLane === "function" ? options.onSetLane : () => {
      };
      this.onStepLane = typeof options.onStepLane === "function" ? options.onStepLane : () => {
      };
      this.onReplayAudio = typeof options.onReplayAudio === "function" ? options.onReplayAudio : () => {
      };
      this.onTogglePause = typeof options.onTogglePause === "function" ? options.onTogglePause : () => {
      };
      this.onFirstGesture = typeof options.onFirstGesture === "function" ? options.onFirstGesture : () => {
      };
      this.pointerId = null;
      this.downX = 0;
      this.downY = 0;
      this.swiped = false;
      this.hasGesture = false;
      this.swipeThreshold = 26;
      this._onPointerDown = (e) => this._handleDown(e);
      this._onPointerMove = (e) => this._handleMove(e);
      this._onPointerUp = (e) => this._handleUp(e);
      this._onKeyDown = (e) => this._handleKey(e);
      canvas?.addEventListener("pointerdown", this._onPointerDown, { passive: false });
      window.addEventListener("pointermove", this._onPointerMove, { passive: true });
      window.addEventListener("pointerup", this._onPointerUp, { passive: true });
      window.addEventListener("pointercancel", this._onPointerUp, { passive: true });
      window.addEventListener("keydown", this._onKeyDown);
    }
    _markGesture() {
      if (!this.hasGesture) {
        this.hasGesture = true;
      }
      this.onFirstGesture();
    }
    _canvasNormX(clientX) {
      const rect = this.canvas?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return 0.5;
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    }
    _handleDown(e) {
      if (e.button !== void 0 && e.button !== 0) return;
      this._markGesture();
      if (!this.isActive()) return;
      e.preventDefault();
      if (this.pointerId !== null) return;
      this.pointerId = e.pointerId ?? 1;
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.swiped = false;
    }
    _handleMove(e) {
      if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
      if (!this.isActive()) return;
      const dx = e.clientX - this.downX;
      if (!this.swiped && Math.abs(dx) >= this.swipeThreshold) {
        this.swiped = true;
        this.onStepLane(dx > 0 ? 1 : -1);
        this.downX = e.clientX;
      }
    }
    _handleUp(e) {
      if (this.pointerId === null || (e.pointerId ?? 1) !== this.pointerId) return;
      const dx = e.clientX - this.downX;
      const dy = e.clientY - this.downY;
      const wasSwiped = this.swiped;
      this.pointerId = null;
      this.swiped = false;
      if (!this.isActive() || wasSwiped) return;
      if (Math.hypot(dx, dy) < 22) {
        const nx = this._canvasNormX(e.clientX);
        const count = Math.max(2, this.getLaneCount());
        const lane = Math.min(count - 1, Math.max(0, Math.floor(nx * count)));
        this.onSetLane(lane);
      }
    }
    _handleKey(e) {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      this._markGesture();
      const k = e.key;
      if (k === "p" || k === "P" || k === "Escape") {
        if (this.isActive()) {
          e.preventDefault();
          this.onTogglePause();
        }
        return;
      }
      if (!this.isActive()) return;
      if (k === "ArrowLeft" || k === "a" || k === "A") {
        e.preventDefault();
        this.onStepLane(-1);
      } else if (k === "ArrowRight" || k === "d" || k === "D") {
        e.preventDefault();
        this.onStepLane(1);
      } else if (k === "1" || k === "2" || k === "3") {
        e.preventDefault();
        const idx = Number(k) - 1;
        const count = this.getLaneCount();
        if (idx < count) this.onSetLane(idx);
      } else if (k === " ") {
        e.preventDefault();
        this.onReplayAudio();
      }
    }
    destroy() {
      this.canvas?.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointermove", this._onPointerMove);
      window.removeEventListener("pointerup", this._onPointerUp);
      window.removeEventListener("pointercancel", this._onPointerUp);
      window.removeEventListener("keydown", this._onKeyDown);
    }
  };

  // js/engine.js
  var LOGICAL_W = 450;
  var LOGICAL_H = 800;
  var DEFAULT_TUNING = {
    speeds: {
      relaxed: { label: "\u8F7B\u677E", zPerSec: 0.25, gateSpacing: 1.18 },
      normal: { label: "\u6807\u51C6", zPerSec: 0.34, gateSpacing: 1.05 },
      turbo: { label: "\u6781\u901F", zPerSec: 0.44, gateSpacing: 0.96 }
    },
    gatesPerRun: 10,
    strategyInterval: 3,
    boostDurationSec: 2.4,
    boostSpeedMult: 1.42,
    bossRatio: 0.62,
    squadRenderCap: 40,
    squadMax: 999
  };
  var HORIZON_Y = 218;
  var ROAD_TOP_HALF = 56;
  var ROAD_BOT_HALF = 212;
  var PLAYER_Z = 0.89;
  function clamp2(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function rand(a, b) {
    return a + Math.random() * (b - a);
  }
  var GateRushEngine = class {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.cb = callbacks;
      this.tuning = structuredClone(DEFAULT_TUNING);
      this.sprites = {
        heroes: {},
        boss: [],
        scenic: []
      };
      this._loadSprites();
      this.rafId = 0;
      this.lastTs = 0;
      this.animTime = 0;
      this.state = {
        phase: "idle",
        // 'idle' | 'running' | 'paused' | 'boss' | 'won' | 'lost'
        subject: "english",
        heroId: "fish_captain",
        speedId: "normal",
        laneCount: 3,
        targetLane: 1,
        visualLane: 1,
        squad: 6,
        shield: 0,
        streak: 0,
        maxStreak: 0,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        boostTimer: 0,
        shake: 0,
        flash: 0,
        distance: 0,
        gatesCleared: 0,
        totalGates: 10,
        bossHp: 0,
        bossMaxHp: 0,
        bossHitPulse: 0,
        bossCarry: 0,
        bossClock: 0,
        peakTheorySquad: 16,
        isBlindAudio: false,
        activeGate: null,
        upcomingQueue: [],
        wrongLog: []
      };
      this.particles = [];
      this.floats = [];
      this.rings = [];
      this._lastWidth = 0;
      this._lastHeight = 0;
      this._onResize = () => this.resize();
      window.addEventListener("resize", this._onResize);
      this.resize();
      this._startLoop();
    }
    _loadSprites() {
      const heroes = ["fish_captain", "bubble_knight", "spark_cat", "star_deer"];
      for (const h of heroes) {
        this.sprites.heroes[h] = [];
        for (let i = 1; i <= 4; i++) {
          const im = new Image();
          im.src = `./assets/sprites/heroes/${h}/n-${i}.png`;
          this.sprites.heroes[h].push(im);
        }
      }
      for (let i = 1; i <= 4; i++) {
        const b = new Image();
        b.src = `./assets/sprites/enemies/boss-${i}.png`;
        this.sprites.boss.push(b);
        const s = new Image();
        s.src = `./assets/sprites/props/scenic-${i}.png`;
        this.sprites.scenic.push(s);
      }
    }
    setTuning(data) {
      if (!data || typeof data !== "object") return;
      this.tuning = {
        ...DEFAULT_TUNING,
        ...data,
        speeds: { ...DEFAULT_TUNING.speeds, ...data.speeds || {} }
      };
    }
    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (w !== this._lastWidth || h !== this._lastHeight) {
        this.canvas.width = w;
        this.canvas.height = h;
        this._lastWidth = w;
        this._lastHeight = h;
      }
    }
    _startLoop() {
      const tick = (ts) => {
        const dt = this.lastTs ? Math.min(0.04, (ts - this.lastTs) / 1e3) : 0.016;
        this.lastTs = ts;
        this.animTime += dt;
        if (!document.hidden) {
          if (this.state.phase === "running" || this.state.phase === "boss") {
            this._update(dt);
          } else {
            this._updateFx(dt);
          }
        }
        this._render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    startRun(cfg) {
      const { subject, hero, speedId, queue, isBlindAudio } = cfg;
      const s = this.state;
      s.phase = "running";
      s.subject = subject;
      s.heroId = hero.id;
      s.heroObj = hero;
      s.speedId = speedId || "normal";
      s.squad = hero.startSquad || 6;
      s.shield = hero.startShield || 0;
      s.streak = 0;
      s.maxStreak = 0;
      s.score = 0;
      s.correctCount = 0;
      s.wrongCount = 0;
      s.boostTimer = 0;
      s.shake = 0;
      s.flash = 0;
      s.distance = 0;
      s.gatesCleared = 0;
      s.totalGates = queue.length;
      s.bossHp = 0;
      s.bossMaxHp = 0;
      s.bossCarry = 0;
      s.bossClock = 0;
      s.bossHitPulse = 0;
      s.isBlindAudio = !!isBlindAudio;
      s.upcomingQueue = [...queue];
      s.wrongLog = [];
      s.activeGate = null;
      s.laneCount = 3;
      s.targetLane = 1;
      s.visualLane = 1;
      this.particles = [];
      this.floats = [];
      this.rings = [];
      s.peakTheorySquad = Math.round((hero.startSquad + queue.length * 3.5) * 1.6);
      this._spawnNextGate(0.06);
    }
    pause() {
      if (this.state.phase === "running" || this.state.phase === "boss") {
        this._prevPhase = this.state.phase;
        this.state.phase = "paused";
      }
    }
    resume() {
      if (this.state.phase === "paused") {
        this.state.phase = this._prevPhase || "running";
      }
    }
    stopToIdle() {
      this.state.phase = "idle";
      this.state.activeGate = null;
    }
    setLane(lane) {
      const s = this.state;
      if (s.phase !== "running") return;
      const clamped = clamp2(lane, 0, s.laneCount - 1);
      if (clamped !== s.targetLane) {
        s.targetLane = clamped;
        this.cb.onLaneStep?.();
      }
    }
    stepLane(delta) {
      this.setLane(this.state.targetLane + delta);
    }
    _spawnNextGate(startZ = 0.02) {
      const s = this.state;
      if (!s.upcomingQueue.length) {
        s.activeGate = null;
        this._enterBoss();
        return;
      }
      const item = s.upcomingQueue.shift();
      let gate;
      if (item.kind === "strategy") {
        const strat = generateStrategyGate(s.squad);
        gate = {
          index: item.index,
          isStrategy: true,
          lanes: 2,
          prompt: strat.prompt,
          options: strat.options,
          z: startZ,
          resolved: false
        };
        s.laneCount = 2;
        s.targetLane = clamp2(s.targetLane, 0, 1);
        s.visualLane = clamp2(s.visualLane, 0, 1);
      } else {
        gate = {
          index: item.index,
          isStrategy: false,
          lanes: 3,
          question: item.question,
          prompt: item.question.prompt,
          options: item.question.options,
          z: startZ,
          resolved: false
        };
        const prevLanes = s.laneCount;
        s.laneCount = 3;
        if (prevLanes === 2) {
          s.targetLane = s.targetLane === 0 ? 0 : 2;
        }
        s.targetLane = clamp2(s.targetLane, 0, 2);
      }
      s.activeGate = gate;
      this.cb.onGateSpawn?.(gate);
    }
    _enterBoss() {
      const s = this.state;
      s.phase = "boss";
      s.laneCount = 3;
      s.targetLane = 1;
      const ratio = this.tuning.bossRatio || 0.62;
      s.bossMaxHp = Math.max(8, Math.round(s.peakTheorySquad * ratio));
      s.bossHp = s.bossMaxHp;
      s.bossCarry = 0;
      s.bossClock = 0;
      this.cb.onBossStart?.(s.bossMaxHp);
    }
    _update(dt) {
      const s = this.state;
      this._updateFx(dt);
      s.visualLane += (s.targetLane - s.visualLane) * Math.min(1, dt * 15);
      if (s.phase === "running") {
        const spCfg = this.tuning.speeds[s.speedId] || this.tuning.speeds.normal;
        const heroGrace = s.heroObj?.speedGrace || 1;
        const boostMult = s.boostTimer > 0 ? this.tuning.boostSpeedMult || 1.42 : 1;
        if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
        const zRate = spCfg.zPerSec * heroGrace * boostMult;
        s.distance += zRate * dt * 220;
        if (s.activeGate) {
          s.activeGate.z += zRate * dt;
          if (!s.activeGate.resolved && s.activeGate.z >= PLAYER_Z) {
            this._resolveGate(s.activeGate);
          }
          if (s.activeGate && s.activeGate.z >= 1.06) {
            this._spawnNextGate(0.03);
          }
        }
      } else if (s.phase === "boss") {
        s.bossClock += dt;
        if (s.bossHitPulse > 0) s.bossHitPulse = Math.max(0, s.bossHitPulse - dt * 5);
        if (s.bossClock > 0.45) {
          const rate = Math.max(s.squad, s.bossHp) / 2.2;
          s.bossCarry += rate * dt;
          const dmg = Math.min(s.squad, s.bossHp, Math.floor(s.bossCarry));
          if (dmg > 0) {
            s.bossCarry -= dmg;
            s.squad -= dmg;
            s.bossHp -= dmg;
            s.bossHitPulse = 1;
            s.shake = Math.max(s.shake, 4);
            this._burst(LOGICAL_W * 0.5, 360, "#FFE066", 5);
            this.cb.onBossClashTick?.();
          }
        }
        if (s.bossHp <= 0) {
          s.phase = "won";
          s.score += s.squad * 25 + 300;
          this._confetti(LOGICAL_W * 0.5, 320, 70);
          this.cb.onFinish?.(true, this._buildResult());
        } else if (s.squad <= 0) {
          s.phase = "lost";
          this.cb.onFinish?.(false, this._buildResult());
        }
      }
    }
    _resolveGate(gate) {
      const s = this.state;
      gate.resolved = true;
      s.gatesCleared += 1;
      const lane = clamp2(s.targetLane, 0, gate.lanes - 1);
      const chosen = gate.options[lane];
      const gx = this._laneX(lane, gate.lanes, PLAYER_Z);
      const gy = this._zToY(PLAYER_Z) - 42;
      if (gate.isStrategy) {
        const before = s.squad;
        s.squad = clamp2(chosen.apply(before), 1, this.tuning.squadMax || 999);
        const gained = s.squad - before;
        s.score += gained * 15;
        s.boostTimer = (this.tuning.boostDurationSec || 2.4) * 0.7 * (s.heroObj?.boostBonus || 1);
        this._burst(gx, gy, "#FFD166", 24);
        this._floatText(gx, gy - 20, `${chosen.label} (+${gained})`, "#FFE066");
        this.cb.onStrategyGate?.(chosen, gained);
        return;
      }
      const q = gate.question;
      if (chosen.isCorrect) {
        s.correctCount += 1;
        s.streak += 1;
        s.maxStreak = Math.max(s.maxStreak, s.streak);
        const heroExtra = s.heroId === "fish_captain" && s.streak >= 2 ? 1 : 0;
        const add = 3 + Math.min(3, Math.floor(s.streak / 2)) + heroExtra;
        s.squad = clamp2(s.squad + add, 1, this.tuning.squadMax || 999);
        const blindMult = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
        s.score += Math.round((100 + s.streak * 20) * blindMult);
        s.boostTimer = (this.tuning.boostDurationSec || 2.4) * (s.heroObj?.boostBonus || 1);
        s.flash = 0.14;
        this._burst(gx, gy, "#4ADE80", 26);
        this.rings.push({ x: gx, y: gy, life: 0.3 });
        this._floatText(gx, gy - 24, `+${add} \u961F\u53CB!`, "#FFF7AE");
        this.cb.onGateAnswer?.(q, true, chosen);
      } else {
        s.wrongCount += 1;
        s.streak = 0;
        s.boostTimer = 0;
        s.shake = 10;
        s.wrongLog.push({
          subject: q.subject,
          prompt: q.prompt,
          chosen: chosen.label,
          answer: q.answer,
          explain: q.explain,
          word: q.word || null
        });
        if (s.shield > 0) {
          s.shield -= 1;
          this._burst(gx, gy, "#38BDF8", 22);
          this._floatText(gx, gy - 24, "\u62A4\u76FE\u6321\u4F4F\u5566!", "#BAE6FD");
        } else {
          const loss = Math.max(1, Math.floor(s.squad * 0.35));
          s.squad = Math.max(1, s.squad - loss);
          this._burst(gx, gy, "#FB7185", 22);
          this._floatText(gx, gy - 24, `-${loss} \u961F\u53CB`, "#FECDD3");
        }
        this.cb.onGateAnswer?.(q, false, chosen);
      }
    }
    forcePassGate(correct = true) {
      const g = this.state.activeGate;
      if (!g || g.resolved) return false;
      if (!g.isStrategy) {
        const targetIdx = g.options.findIndex((o) => o.isCorrect === correct);
        if (targetIdx >= 0) {
          this.state.targetLane = targetIdx;
          this.state.visualLane = targetIdx;
        }
      }
      g.z = PLAYER_Z;
      this._resolveGate(g);
      this._spawnNextGate(0.05);
      return true;
    }
    jumpToBoss() {
      this.state.upcomingQueue = [];
      this.state.activeGate = null;
      this._enterBoss();
    }
    _buildResult() {
      const s = this.state;
      const totalQ = Math.max(1, s.correctCount + s.wrongCount);
      const acc = Math.round(s.correctCount / totalQ * 100);
      const stars = s.phase === "won" ? acc >= 85 ? 3 : acc >= 65 ? 2 : 1 : 0;
      const blindBonus = s.isBlindAudio ? 1.35 * (s.heroObj?.bountyBonus || 1) : 1;
      const coinMult = s.heroObj?.coinBonus || 1;
      const baseCoins = s.correctCount * 4 + (s.phase === "won" ? 18 : 6);
      const coins = Math.max(4, Math.round(baseCoins * blindBonus * coinMult));
      return {
        won: s.phase === "won",
        stars,
        accuracy: acc,
        correctCount: s.correctCount,
        wrongCount: s.wrongCount,
        maxStreak: s.maxStreak,
        remainingSquad: s.squad,
        remainingBossHp: s.bossHp,
        score: s.score,
        coins,
        wrongLog: [...s.wrongLog]
      };
    }
    _updateFx(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt;
        f.y -= 52 * dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      if (this.state.shake > 0) this.state.shake = Math.max(0, this.state.shake - dt * 28);
      if (this.state.flash > 0) this.state.flash = Math.max(0, this.state.flash - dt);
    }
    _burst(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x,
          y,
          vx: rand(-190, 190),
          vy: rand(-260, 40),
          life: rand(0.45, 0.85),
          size: rand(3, 6),
          color
        });
      }
      if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
    }
    _confetti(x, y, count = 60) {
      const palette = ["#FFD166", "#06D6A0", "#118AB2", "#EF476F", "#FFFFFF"];
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + rand(-120, 120),
          y: y + rand(-40, 40),
          vx: rand(-240, 240),
          vy: rand(-340, -80),
          life: rand(0.9, 1.6),
          size: rand(4, 8),
          color: palette[i % palette.length]
        });
      }
    }
    _floatText(x, y, text, color) {
      this.floats.push({ x, y, text, color, life: 1.05 });
    }
    _zToY(z) {
      return HORIZON_Y + (LOGICAL_H - HORIZON_Y) * (0.14 * z + 0.86 * z * z);
    }
    _roadHalfAt(z) {
      return ROAD_TOP_HALF + (ROAD_BOT_HALF - ROAD_TOP_HALF) * z;
    }
    _laneX(laneIdx, laneCount, z) {
      const half = this._roadHalfAt(z);
      const norm = (laneIdx + 0.5) / laneCount * 2 - 1;
      return LOGICAL_W * 0.5 + norm * half * 0.9;
    }
    _render() {
      const ctx2 = this.ctx;
      if (!ctx2) return;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      if (cw <= 0 || ch <= 0) return;
      ctx2.setTransform(cw / LOGICAL_W, 0, 0, ch / LOGICAL_H, 0, 0);
      ctx2.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx2.save();
      if (this.state.shake > 0) {
        ctx2.translate(rand(-this.state.shake, this.state.shake), rand(-this.state.shake, this.state.shake));
      }
      this._drawBackdrop(ctx2);
      this._drawRoad(ctx2);
      this._drawScenicProps(ctx2);
      if (this.state.phase === "running" && this.state.activeGate) {
        this._drawGate(ctx2, this.state.activeGate);
      }
      if (this.state.phase === "boss" || this.state.phase === "won" || this.state.phase === "lost") {
        this._drawBossArena(ctx2);
      }
      if (this.state.phase !== "idle") {
        this._drawSquad(ctx2);
      } else {
        this._drawIdlePreview(ctx2);
      }
      this._drawParticlesAndFloats(ctx2);
      ctx2.restore();
      if (this.state.flash > 0) {
        ctx2.save();
        ctx2.globalAlpha = Math.min(0.28, this.state.flash * 1.6);
        ctx2.fillStyle = "#FFFFFF";
        ctx2.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx2.restore();
      }
    }
    _drawBackdrop(ctx2) {
      const sky = ctx2.createLinearGradient(0, 0, 0, HORIZON_Y);
      sky.addColorStop(0, "#38BDF8");
      sky.addColorStop(0.65, "#93E4FF");
      sky.addColorStop(1, "#E0F7FA");
      ctx2.fillStyle = sky;
      ctx2.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 4);
      ctx2.fillStyle = "#FFF59D";
      ctx2.beginPath();
      ctx2.arc(385, 62, 26, 0, Math.PI * 2);
      ctx2.fill();
      const cloudOffset = this.animTime * 10 % (LOGICAL_W + 120);
      const drawCloud = (cx, cy, s) => {
        ctx2.fillStyle = "rgba(255,255,255,0.88)";
        ctx2.beginPath();
        ctx2.arc(cx, cy, 18 * s, 0, Math.PI * 2);
        ctx2.arc(cx + 16 * s, cy - 6 * s, 22 * s, 0, Math.PI * 2);
        ctx2.arc(cx + 34 * s, cy, 16 * s, 0, Math.PI * 2);
        ctx2.fill();
      };
      drawCloud((cloudOffset - 60) % (LOGICAL_W + 80), 92, 0.9);
      drawCloud((cloudOffset + 210) % (LOGICAL_W + 100) - 40, 128, 0.72);
      ctx2.fillStyle = "#0EA5E9";
      ctx2.fillRect(0, HORIZON_Y - 26, LOGICAL_W, 28);
      ctx2.fillStyle = "#34D399";
      ctx2.beginPath();
      ctx2.moveTo(0, HORIZON_Y);
      ctx2.quadraticCurveTo(80, HORIZON_Y - 26, 175, HORIZON_Y);
      ctx2.quadraticCurveTo(320, HORIZON_Y - 30, 450, HORIZON_Y);
      ctx2.lineTo(450, HORIZON_Y + 6);
      ctx2.lineTo(0, HORIZON_Y + 6);
      ctx2.fill();
      const grass = ctx2.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
      grass.addColorStop(0, "#6EE7B7");
      grass.addColorStop(0.4, "#34D399");
      grass.addColorStop(1, "#10B981");
      ctx2.fillStyle = grass;
      ctx2.fillRect(0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y);
    }
    _drawRoad(ctx2) {
      ctx2.fillStyle = "#F59E0B";
      ctx2.beginPath();
      ctx2.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF - 8, HORIZON_Y);
      ctx2.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF + 8, HORIZON_Y);
      ctx2.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF + 16, LOGICAL_H);
      ctx2.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF - 16, LOGICAL_H);
      ctx2.closePath();
      ctx2.fill();
      const roadGrad = ctx2.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
      roadGrad.addColorStop(0, "#FEF3C7");
      roadGrad.addColorStop(0.5, "#FDE68A");
      roadGrad.addColorStop(1, "#FCD34D");
      ctx2.fillStyle = roadGrad;
      ctx2.beginPath();
      ctx2.moveTo(LOGICAL_W * 0.5 - ROAD_TOP_HALF, HORIZON_Y);
      ctx2.lineTo(LOGICAL_W * 0.5 + ROAD_TOP_HALF, HORIZON_Y);
      ctx2.lineTo(LOGICAL_W * 0.5 + ROAD_BOT_HALF, LOGICAL_H);
      ctx2.lineTo(LOGICAL_W * 0.5 - ROAD_BOT_HALF, LOGICAL_H);
      ctx2.closePath();
      ctx2.fill();
      const scrollPhase = this.state.distance * 8e-3 % 1;
      for (let i = 0; i < 12; i++) {
        const z = (i / 12 + scrollPhase) % 1;
        const y = this._zToY(z);
        const half = this._roadHalfAt(z);
        ctx2.fillStyle = "rgba(217, 119, 6, 0.22)";
        ctx2.fillRect(LOGICAL_W * 0.5 - half, y, half * 2, 1.5 + z * 2.5);
      }
      const lanes = this.state.laneCount || 3;
      ctx2.save();
      ctx2.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx2.lineWidth = 3;
      ctx2.setLineDash([16, 14]);
      ctx2.lineDashOffset = -(this.state.distance * 1.4);
      for (let i = 1; i < lanes; i++) {
        const norm = i / lanes * 2 - 1;
        ctx2.beginPath();
        ctx2.moveTo(LOGICAL_W * 0.5 + norm * ROAD_TOP_HALF * 0.9, HORIZON_Y);
        ctx2.lineTo(LOGICAL_W * 0.5 + norm * ROAD_BOT_HALF * 0.9, LOGICAL_H);
        ctx2.stroke();
      }
      ctx2.restore();
      if (this.state.phase === "running") {
        const topL = LOGICAL_W * 0.5 + (this.state.visualLane / lanes * 2 - 1) * ROAD_TOP_HALF * 0.9;
        const topR = LOGICAL_W * 0.5 + ((this.state.visualLane + 1) / lanes * 2 - 1) * ROAD_TOP_HALF * 0.9;
        const botL = LOGICAL_W * 0.5 + (this.state.visualLane / lanes * 2 - 1) * ROAD_BOT_HALF * 0.9;
        const botR = LOGICAL_W * 0.5 + ((this.state.visualLane + 1) / lanes * 2 - 1) * ROAD_BOT_HALF * 0.9;
        ctx2.fillStyle = "rgba(14, 165, 233, 0.16)";
        ctx2.beginPath();
        ctx2.moveTo(topL, HORIZON_Y);
        ctx2.lineTo(topR, HORIZON_Y);
        ctx2.lineTo(botR, LOGICAL_H);
        ctx2.lineTo(botL, LOGICAL_H);
        ctx2.closePath();
        ctx2.fill();
      }
      if (this.state.boostTimer > 0) {
        ctx2.fillStyle = "rgba(56, 189, 248, 0.85)";
        for (let i = 0; i < 8; i++) {
          const yy = (i * 110 + this.animTime * 900) % LOGICAL_H;
          const xx = i % 2 === 0 ? 16 : LOGICAL_W - 22;
          ctx2.fillRect(xx, yy, 5, 42);
        }
      }
    }
    _drawScenicProps(ctx2) {
      const scroll = this.state.distance * 4e-3 % 1;
      for (let i = 0; i < 5; i++) {
        const z = (i / 5 + scroll) % 1;
        if (z < 0.04) continue;
        const y = this._zToY(z);
        const half = this._roadHalfAt(z);
        const size = 24 + z * 58;
        const imL = this.sprites.scenic[i % this.sprites.scenic.length];
        const imR = this.sprites.scenic[(i + 1) % this.sprites.scenic.length];
        if (imL?.complete && imL.naturalWidth) {
          ctx2.drawImage(imL, LOGICAL_W * 0.5 - half - size * 1.05, y - size * 0.9, size, size);
        }
        if (imR?.complete && imR.naturalWidth) {
          ctx2.drawImage(imR, LOGICAL_W * 0.5 + half + size * 0.05, y - size * 0.9, size, size);
        }
      }
    }
    _drawGate(ctx2, gate) {
      const z = clamp2(gate.z, 0.02, 1.05);
      const y = this._zToY(z);
      const scale = 0.25 + z * 0.92;
      const gateH = 88 * scale;
      const totalRoadW = this._roadHalfAt(z) * 1.85;
      const laneW = totalRoadW / gate.lanes - 6 * scale;
      for (let i = 0; i < gate.lanes; i++) {
        const opt = gate.options[i];
        const cx = this._laneX(i, gate.lanes, z);
        const x = cx - laneW * 0.5;
        const topY = y - gateH;
        const isSelected = i === this.state.targetLane;
        let bodyColor = "#0EA5E9";
        let borderColor = "#0369A1";
        let topCap = "#38BDF8";
        if (gate.isStrategy) {
          const isMult = opt.label.includes("\xD7");
          bodyColor = isMult ? "#8B5CF6" : "#F97316";
          borderColor = isMult ? "#5B21B6" : "#C2410C";
          topCap = isMult ? "#A78BFA" : "#FB923C";
        } else if (isSelected) {
          bodyColor = "#0284C7";
          borderColor = "#FEF08A";
          topCap = "#7DD3FC";
        }
        ctx2.save();
        ctx2.fillStyle = borderColor;
        this._roundRect(ctx2, x - 3, topY - 3, laneW + 6, gateH + 6, 12 * scale);
        ctx2.fill();
        ctx2.fillStyle = bodyColor;
        this._roundRect(ctx2, x, topY, laneW, gateH, 10 * scale);
        ctx2.fill();
        ctx2.fillStyle = topCap;
        this._roundRect(ctx2, x + 3, topY + 3, Math.max(4, laneW - 6), Math.max(4, 14 * scale), 6 * scale);
        ctx2.fill();
        if (z > 0.14) {
          this._drawFittedGateText(ctx2, opt.label, cx, topY + gateH * 0.56, laneW * 0.86, gateH * 0.65, scale);
        }
        if (isSelected && z > 0.25) {
          ctx2.fillStyle = "#FEF08A";
          ctx2.beginPath();
          ctx2.arc(cx, y + 6 * scale, 5 * scale, 0, Math.PI * 2);
          ctx2.fill();
        }
        ctx2.restore();
      }
    }
    _drawFittedGateText(ctx2, rawText, cx, cy, maxW, maxH, scale) {
      const text = String(rawText || "");
      ctx2.save();
      ctx2.fillStyle = "#FFFFFF";
      ctx2.strokeStyle = "#0F172A";
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      let fontSize = Math.round(25 * scale);
      ctx2.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      if (ctx2.measureText(text).width <= maxW) {
        ctx2.lineWidth = Math.max(2, fontSize * 0.16);
        ctx2.strokeText(text, cx, cy);
        ctx2.fillText(text, cx, cy);
        ctx2.restore();
        return;
      }
      let lines = [text];
      if (text.includes(" ")) {
        const parts = text.split(" ");
        const mid = Math.ceil(parts.length / 2);
        lines = [parts.slice(0, mid).join(" "), parts.slice(mid).join(" ")];
      } else if (text.length >= 6) {
        const mid = Math.ceil(text.length / 2);
        lines = [text.slice(0, mid), text.slice(mid)];
      }
      fontSize = Math.round(20 * scale);
      while (fontSize > 9) {
        ctx2.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
        const widest = Math.max(...lines.map((l) => ctx2.measureText(l).width));
        if (widest <= maxW && lines.length * fontSize * 1.15 <= maxH) break;
        fontSize -= 1;
      }
      ctx2.lineWidth = Math.max(2, fontSize * 0.16);
      const lineH = fontSize * 1.15;
      const startY = cy - (lines.length - 1) * lineH * 0.5;
      lines.forEach((line, idx) => {
        const ly = startY + idx * lineH;
        ctx2.strokeText(line, cx, ly);
        ctx2.fillText(line, cx, ly);
      });
      ctx2.restore();
    }
    _drawBossArena(ctx2) {
      const s = this.state;
      const bx = LOGICAL_W * 0.5;
      const by = 344 + s.bossHitPulse * -6;
      const frameIdx = Math.floor(this.animTime * 5) % 4;
      const bossImg = this.sprites.boss[frameIdx];
      ctx2.save();
      ctx2.fillStyle = "#EF4444";
      this._roundRect(ctx2, 85, 174, 280, 30, 12);
      ctx2.fill();
      ctx2.fillStyle = "#FFFFFF";
      ctx2.font = "900 14px system-ui, sans-serif";
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.fillText("\u7EC8\u70B9\u5B88\u62A4\u517D \xB7 \u5168\u519B\u51B2\u950B\uFF01", bx, 189);
      ctx2.fillStyle = "rgba(15, 23, 42, 0.25)";
      ctx2.beginPath();
      ctx2.ellipse(bx, by + 68, 72, 20, 0, 0, Math.PI * 2);
      ctx2.fill();
      if (s.bossHp > 0 || s.phase !== "won") {
        if (bossImg?.complete && bossImg.naturalWidth) {
          const size = 158 + Math.sin(this.animTime * 4) * 4;
          ctx2.drawImage(bossImg, bx - size * 0.5, by - size * 0.5, size, size);
        } else {
          ctx2.fillStyle = "#334155";
          ctx2.beginPath();
          ctx2.arc(bx, by, 54, 0, Math.PI * 2);
          ctx2.fill();
        }
        const ratio = s.bossMaxHp > 0 ? clamp2(s.bossHp / s.bossMaxHp, 0, 1) : 0;
        ctx2.fillStyle = "#1E293B";
        this._roundRect(ctx2, bx - 78, by - 96, 156, 22, 11);
        ctx2.fill();
        ctx2.fillStyle = "#F43F5E";
        if (ratio > 0) {
          this._roundRect(ctx2, bx - 75, by - 93, Math.max(8, 150 * ratio), 16, 8);
          ctx2.fill();
        }
        ctx2.fillStyle = "#FFFFFF";
        ctx2.font = "900 12px system-ui, sans-serif";
        ctx2.fillText(`HP ${s.bossHp} / ${s.bossMaxHp}`, bx, by - 85);
      }
      ctx2.restore();
    }
    _drawSquad(ctx2) {
      const s = this.state;
      const isBoss = s.phase === "boss" || s.phase === "won" || s.phase === "lost";
      const cx = isBoss ? LOGICAL_W * 0.5 : LOGICAL_W * 0.5 + ((s.visualLane + 0.5) / (s.laneCount || 3) * 2 - 1) * this._roadHalfAt(PLAYER_Z) * 0.9;
      const cy = isBoss ? 500 - Math.min(80, s.bossClock * 38) : this._zToY(PLAYER_Z) - 10;
      const frames = this.sprites.heroes[s.heroId] || this.sprites.heroes.fish_captain;
      const fIdx = Math.floor(this.animTime * 10) % 4;
      const leadImg = frames?.[fIdx];
      const cap = Math.min(s.squad, this.tuning.squadRenderCap || 40);
      for (let i = cap - 1; i >= 1; i--) {
        const ang = i * 2.399963;
        const rad = Math.sqrt(i) * 14.5;
        const fx = clamp2(cx + Math.cos(ang) * rad, 48, LOGICAL_W - 48);
        const fy = cy + 18 + Math.sin(ang) * rad * 0.52;
        const bounce = Math.abs(Math.sin(this.animTime * 11 + i)) * 5;
        const sz = 36;
        const fImg = frames?.[(fIdx + i) % 4];
        ctx2.fillStyle = "rgba(15, 23, 42, 0.2)";
        ctx2.beginPath();
        ctx2.ellipse(fx, fy + 8, 12, 4.5, 0, 0, Math.PI * 2);
        ctx2.fill();
        if (fImg?.complete && fImg.naturalWidth) {
          ctx2.drawImage(fImg, fx - sz * 0.5, fy - sz * 0.85 - bounce, sz, sz);
        } else {
          ctx2.fillStyle = s.heroObj?.accent || "#0EA5E9";
          ctx2.beginPath();
          ctx2.arc(fx, fy - 12 - bounce, 10, 0, Math.PI * 2);
          ctx2.fill();
        }
      }
      const tilt = clamp2((s.targetLane - s.visualLane) * 0.24, -0.25, 0.25);
      const bounceLead = Math.abs(Math.sin(this.animTime * 11)) * 6;
      ctx2.save();
      ctx2.translate(cx, cy - bounceLead);
      ctx2.rotate(tilt);
      if (s.shield > 0) {
        ctx2.strokeStyle = "rgba(56, 189, 248, 0.9)";
        ctx2.fillStyle = "rgba(56, 189, 248, 0.18)";
        ctx2.lineWidth = 3;
        ctx2.beginPath();
        ctx2.arc(0, -24, 34, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.stroke();
      }
      if (leadImg?.complete && leadImg.naturalWidth) {
        ctx2.drawImage(leadImg, -30, -58, 60, 60);
      } else {
        ctx2.fillStyle = "#0284C7";
        ctx2.beginPath();
        ctx2.arc(0, -24, 20, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.restore();
      ctx2.save();
      const tagW = 68;
      const tagY = cy - 76;
      ctx2.fillStyle = "#0F172A";
      this._roundRect(ctx2, cx - tagW * 0.5, tagY, tagW, 24, 12);
      ctx2.fill();
      ctx2.fillStyle = "#FDE047";
      ctx2.font = "900 14px system-ui, sans-serif";
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.fillText(`\xD7${s.squad}`, cx, tagY + 12);
      ctx2.restore();
    }
    _drawIdlePreview(ctx2) {
      const frames = this.sprites.heroes[this.state.heroId] || this.sprites.heroes.fish_captain;
      const fImg = frames?.[Math.floor(this.animTime * 8) % 4];
      const cx = LOGICAL_W * 0.5 + Math.sin(this.animTime * 1.4) * 60;
      const cy = this._zToY(PLAYER_Z) - 10 - Math.abs(Math.sin(this.animTime * 9)) * 6;
      if (fImg?.complete && fImg.naturalWidth) {
        ctx2.drawImage(fImg, cx - 34, cy - 64, 68, 68);
      }
    }
    _drawParticlesAndFloats(ctx2) {
      for (const r of this.rings) {
        ctx2.save();
        ctx2.globalAlpha = clamp2(r.life / 0.3, 0, 1);
        ctx2.strokeStyle = "#FFFFFF";
        ctx2.lineWidth = 4;
        ctx2.beginPath();
        ctx2.arc(r.x, r.y, 16 + (1 - r.life / 0.3) * 48, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.restore();
      }
      for (const p of this.particles) {
        ctx2.fillStyle = p.color;
        ctx2.beginPath();
        ctx2.arc(p.x, p.y, Math.max(1.5, p.size * p.life), 0, Math.PI * 2);
        ctx2.fill();
      }
      for (const f of this.floats) {
        ctx2.save();
        ctx2.globalAlpha = clamp2(f.life * 1.4, 0, 1);
        ctx2.font = '900 22px "PingFang SC", system-ui, sans-serif';
        ctx2.textAlign = "center";
        ctx2.strokeStyle = "#0F172A";
        ctx2.lineWidth = 4;
        ctx2.strokeText(f.text, f.x, f.y);
        ctx2.fillStyle = f.color;
        ctx2.fillText(f.text, f.x, f.y);
        ctx2.restore();
      }
    }
    _roundRect(ctx2, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx2.beginPath();
      ctx2.moveTo(x + rr, y);
      ctx2.arcTo(x + w, y, x + w, y + h, rr);
      ctx2.arcTo(x + w, y + h, x, y + h, rr);
      ctx2.arcTo(x, y + h, x, y, rr);
      ctx2.arcTo(x, y, x + w, y, rr);
      ctx2.closePath();
    }
    destroy() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this._onResize);
    }
  };

  // js/app.js
  var $ = (id) => document.getElementById(id);
  var save = loadSave();
  var engine = null;
  var inputCtrl = null;
  var correctionTimer = null;
  var eyeTickTimer = null;
  var eyeBannerShownThisSession = false;
  var BUILTIN_TUNING = {
    speeds: {
      relaxed: { label: "\u8F7B\u677E", desc: "\u9002\u5408 1\u20132 \u5E74\u7EA7 \xB7 \u6162\u901F\u5BBD\u95F4\u8DDD", zPerSec: 0.25, gateSpacing: 1.18 },
      normal: { label: "\u6807\u51C6", desc: "\u63A8\u8350\u8282\u594F \xB7 \u987A\u7545\u5FC3\u7B97\u53CD\u5E94", zPerSec: 0.34, gateSpacing: 1.05 },
      turbo: { label: "\u6781\u901F", desc: "\u9AD8\u5E74\u7EA7\u6311\u6218 \xB7 \u6781\u901F\u98CE\u9A70\u7535\u63A3", zPerSec: 0.44, gateSpacing: 0.96 }
    },
    gatesPerRun: 10,
    strategyInterval: 3,
    boostDurationSec: 2.4,
    boostSpeedMult: 1.42,
    bossRatio: 0.62,
    squadRenderCap: 40,
    squadMax: 999,
    eyeGuardMinutes: 15
  };
  async function loadOptionalTuning() {
    if (typeof location !== "undefined" && location.protocol === "file:") {
      return BUILTIN_TUNING;
    }
    try {
      const resp = await fetch("./data/tuning.json");
      if (resp.ok) return await resp.json();
    } catch {
    }
    return BUILTIN_TUNING;
  }
  function getHeroAvatarUrl(heroId) {
    return `./assets/sprites/heroes/${heroId}/portrait.png`;
  }
  function renderLobby() {
    const isEng = save.subject === "english";
    $("tabSubjEnglish").classList.toggle("active", isEng);
    $("tabSubjMath").classList.toggle("active", !isEng);
    $("panelEnglishCfg").classList.toggle("hidden", !isEng);
    $("panelMathCfg").classList.toggle("hidden", isEng);
    $("btnEdPep").classList.toggle("active", save.edition === "pep");
    $("btnEdJoinIn").classList.toggle("active", save.edition === "joinin");
    const semSel = $("selSemester");
    semSel.innerHTML = SEMESTERS.map(
      (s) => `<option value="${s.id}" ${s.id === save.semester ? "selected" : ""}>${s.label}</option>`
    ).join("");
    const units = getUnitsForSemester(save.edition, save.semester);
    if (!units.some((u) => u.id === save.unitId) && units[0]) {
      save.unitId = units[0].id;
    }
    const unitSel = $("selUnit");
    const wrongCount = (save.wrongWords?.[save.edition] || []).length;
    unitSel.innerHTML = [
      ...units.map((u) => {
        const label = [u.unitLabel, u.title].filter(Boolean).join(" \xB7 ") || u.id;
        return `<option value="${u.id}" ${u.id === save.unitId ? "selected" : ""}>${label} (${u.words.length}\u8BCD)</option>`;
      })
    ].join("");
    unitSel.disabled = save.engScope !== "unit";
    $("scopeUnit").classList.toggle("active", save.engScope === "unit");
    $("scopeSem").classList.toggle("active", save.engScope === "semester");
    $("scopeWrong").classList.toggle("active", save.engScope === "wrong");
    $("wrongBadge").textContent = wrongCount > 0 ? `(${wrongCount})` : "";
    $("scopeWrong").disabled = wrongCount < 3;
    if (save.engScope === "wrong" && wrongCount < 3) {
      save.engScope = "unit";
      $("scopeUnit").classList.add("active");
      $("scopeWrong").classList.remove("active");
      unitSel.disabled = false;
    }
    $("engModeRow").innerHTML = ENGLISH_MODES.map(
      (m) => `<button type="button" class="chip-btn ${save.engMode === m.id ? "active" : ""}" data-eng-mode="${m.id}">${m.label}</button>`
    ).join("");
    $("mathGradeGrid").innerHTML = MATH_GRADES.map(
      (g) => `<button type="button" class="grade-btn ${save.mathGrade === g.id ? "active" : ""}" data-math-grade="${g.id}"><strong>${g.short}</strong><span>${g.desc}</span></button>`
    ).join("");
    $("speedRow").innerHTML = SPEED_MODES.map(
      (sp) => `<button type="button" class="chip-btn ${save.speed === sp.id ? "active" : ""}" data-speed="${sp.id}">${sp.label}</button>`
    ).join("");
    const heroHtml = HEROES.map((h) => {
      const unlocked = save.unlockedHeroes.includes(h.id);
      const selected = save.heroId === h.id;
      const badge = unlocked ? selected ? "\u51FA\u6218\u4E2D" : "\u5DF2\u62E5\u6709" : `\u2B50${h.price}`;
      return `
      <button type="button" class="hero-card ${selected ? "active" : ""} ${unlocked ? "" : "locked"}" data-hero="${h.id}">
        <img src="${getHeroAvatarUrl(h.id)}" alt="${h.name}" class="hero-thumb">
        <div class="hero-meta">
          <div class="hero-name">${h.name} <span class="hero-tag">${badge}</span></div>
          <div class="hero-skill">${h.tag}</div>
        </div>
      </button>`;
    }).join("");
    $("heroGridLobby").innerHTML = heroHtml;
    const sideHeroes = $("sideHeroList");
    if (sideHeroes) sideHeroes.innerHTML = heroHtml;
    $("lobbyStars").textContent = save.stars;
    $("lobbyBest").textContent = save.bestScore;
    if ($("sideStars")) $("sideStars").textContent = save.stars;
    if ($("sideRuns")) $("sideRuns").textContent = save.totalRuns;
    if ($("sideMins")) $("sideMins").textContent = Math.floor((save.playSecondsToday || 0) / 60);
    if (engine) {
      engine.state.heroId = save.heroId;
      engine.state.heroObj = getHero(save.heroId);
    }
  }
  function showOverlay(name) {
    $("overlayLobby").classList.toggle("hidden", name !== "lobby");
    $("overlayPause").classList.toggle("hidden", name !== "paused");
    $("overlayResult").classList.toggle("hidden", name !== "result");
    $("hudTop").classList.toggle("hidden", name !== "playing" && name !== "paused");
    $("questionDock").classList.toggle("hidden", name !== "playing");
  }
  function updatePlayingHud() {
    if (!engine) return;
    const s = engine.state;
    $("hudSquad").textContent = s.squad;
    $("hudStreak").textContent = s.streak > 1 ? `\u{1F525}\xD7${s.streak}` : "\u7A33\u6B65";
    $("hudShield").textContent = s.shield > 0 ? `\u{1F6E1}\uFE0F${s.shield}` : "";
    $("hudShield").classList.toggle("hidden", s.shield <= 0);
    const curIdx = s.phase === "boss" ? s.totalGates : Math.min(s.totalGates, s.gatesCleared + 1);
    $("hudProgress").textContent = s.phase === "boss" ? "Boss \u51B3\u6218" : `${curIdx}/${s.totalGates}`;
    if ($("sideLiveSquad")) $("sideLiveSquad").textContent = s.squad;
    if ($("sideLiveScore")) $("sideLiveScore").textContent = s.score;
    if ($("sideLiveAcc")) {
      const t = s.correctCount + s.wrongCount;
      $("sideLiveAcc").textContent = t > 0 ? `${Math.round(s.correctCount / t * 100)}%` : "\u2014";
    }
  }
  function updateQuestionBanner(gate) {
    const dock = $("questionDock");
    const promptEl = $("questionPrompt");
    const subEl = $("questionSub");
    const audioBtn = $("btnReplayWord");
    if (!gate) {
      promptEl.textContent = "\u5168\u5458\u51B2\u950B\uFF01\u649E\u788E\u7EC8\u70B9\u5927\u58A8\u6C34\u602A\uFF01";
      subEl.textContent = "\u81EA\u52A8\u51B2\u523A\u5BF9\u649E\u4E2D";
      audioBtn.classList.add("hidden");
      dock.classList.remove("strategy");
      return;
    }
    if (gate.isStrategy) {
      dock.classList.add("strategy");
      promptEl.textContent = gate.prompt;
      subEl.textContent = "\u5FEB\u901F\u5FC3\u7B97\u5BF9\u6BD4\u5DE6\u53F3\u4E24\u95E8\u589E\u76CA";
      audioBtn.classList.add("hidden");
      return;
    }
    dock.classList.remove("strategy");
    const q = gate.question;
    if (q.subject === "english") {
      const isBlind = q.mode === "listen_en";
      promptEl.textContent = isBlind ? "\u{1F3A7} \u542C\u97F3\u8FA8\u8BCD \xB7 \u5207\u9053\u649E\u95E8" : q.prompt;
      subEl.textContent = isBlind ? "\u76F2\u542C +35% \u661F\u5E01 \xB7 \u70B9\u53F3\u65B9\u5587\u53ED\u6216\u6309 Space \u91CD\u542C" : "\u5DE6\u53F3\u6ED1\u52A8\u6216\u70B9\u8D5B\u9053\u5207\u9053\uFF08\u53EF\u6309 \u{1F50A} \u542C\u7F8E\u97F3\uFF09";
      audioBtn.classList.remove("hidden");
      if (isBlind) {
        speakWord(q.word.en);
      }
    } else {
      promptEl.textContent = q.prompt;
      subEl.textContent = "\u5FC3\u7B97\u53E3\u7B97 \xB7 \u649E\u7A7F\u6B63\u786E\u5F97\u6570\u5149\u95E8";
      audioBtn.classList.add("hidden");
    }
  }
  function showGentleCorrection(text) {
    const bar = $("correctionBar");
    bar.textContent = `\u{1F4A1} \u6B63\u89E3\uFF1A${text}`;
    bar.classList.remove("hidden");
    if (correctionTimer) clearTimeout(correctionTimer);
    correctionTimer = setTimeout(() => {
      bar.classList.add("hidden");
    }, 1150);
  }
  function pushSideWrongItem(item) {
    const list = $("sideWrongStream");
    if (!list) return;
    if (list.dataset.empty === "1") {
      list.innerHTML = "";
      list.dataset.empty = "0";
    }
    const li = document.createElement("div");
    li.className = "side-wrong-item";
    li.innerHTML = `<span>${item.prompt}</span><strong>${item.answer}</strong>`;
    list.prepend(li);
  }
  function startGame() {
    unlockAudio();
    stopAllVoice();
    playSfx("click");
    const gatesPerRun = engine.tuning.gatesPerRun || 10;
    const strategyInterval = engine.tuning.strategyInterval || 3;
    const queue = buildRunQueue(save, gatesPerRun, strategyInterval);
    const hero = getHero(save.heroId);
    const sideList = $("sideWrongStream");
    if (sideList) {
      sideList.innerHTML = '<div class="muted-empty">\u672C\u5C40\u6682\u672A\u9519\u9898\uFF0C\u7EE7\u7EED\u4FDD\u6301\uFF01</div>';
      sideList.dataset.empty = "1";
    }
    $("correctionBar").classList.add("hidden");
    showOverlay("playing");
    engine.startRun({
      subject: save.subject,
      hero,
      speedId: save.speed,
      queue,
      isBlindAudio: save.subject === "english" && save.engMode === "listen_en"
    });
    updatePlayingHud();
    updateQuestionBanner(engine.state.activeGate);
  }
  function renderResult(won, res) {
    save.totalRuns += 1;
    save.stars += res.coins;
    save.bestScore = Math.max(save.bestScore, res.score);
    persistSave(save);
    $("resBadge").textContent = won ? "\u{1F3C6} \u51B2\u950B\u5927\u6377\uFF01" : "\u{1F4AA} \u6218\u672F\u64A4\u9000 \xB7 \u7ECF\u9A8C\u5DF2\u4FDD\u5B58";
    $("resStars").textContent = won ? "\u2605".repeat(res.stars) + "\u2606".repeat(3 - res.stars) : "\u2606\u2606\u2606";
    $("resScore").textContent = res.score;
    $("resAcc").textContent = `${res.accuracy}%`;
    $("resCoins").textContent = `+${res.coins}`;
    $("resSquad").textContent = res.remainingSquad;
    const wrongBox = $("resWrongList");
    if (!res.wrongLog.length) {
      wrongBox.innerHTML = '<div class="res-perfect">\u{1F389} \u672C\u5C40\u5168\u5BF9\u65E0\u9519\u9898\uFF0C\u5C0F\u9C7C\u5C0F\u961F\u6EE1\u5206\u901A\u5173\uFF01</div>';
    } else {
      wrongBox.innerHTML = res.wrongLog.map((item, idx) => {
        const btn = item.word ? `<button type="button" class="mini-audio-btn" data-speak="${item.word.en}">\u{1F50A}</button>` : "";
        return `
        <div class="res-wrong-row">
          <div class="res-wrong-main">
            <span class="res-wrong-q">${idx + 1}. ${item.prompt}</span>
            <span class="res-wrong-ans">\u6B63\u89E3\uFF1A<b>${item.answer}</b>\uFF08\u8BEF\u9009\uFF1A${item.chosen}\uFF09</span>
          </div>
          ${btn}
        </div>`;
      }).join("");
    }
    const wrongEngCount = (save.wrongWords?.[save.edition] || []).length;
    $("btnRetryWrong").classList.toggle("hidden", save.subject !== "english" || wrongEngCount < 3);
    showOverlay("result");
    renderLobby();
  }
  function bindEvents() {
    $("tabSubjEnglish").addEventListener("click", () => {
      unlockAudio();
      playSfx("click");
      save.subject = "english";
      persistSave(save);
      renderLobby();
    });
    $("tabSubjMath").addEventListener("click", () => {
      unlockAudio();
      playSfx("click");
      save.subject = "math";
      persistSave(save);
      renderLobby();
    });
    $("btnEdPep").addEventListener("click", () => {
      unlockAudio();
      playSfx("click");
      save.edition = "pep";
      persistSave(save);
      renderLobby();
    });
    $("btnEdJoinIn").addEventListener("click", () => {
      unlockAudio();
      playSfx("click");
      save.edition = "joinin";
      persistSave(save);
      renderLobby();
    });
    $("selSemester").addEventListener("change", (e) => {
      save.semester = e.target.value;
      const units = getUnitsForSemester(save.edition, save.semester);
      if (units[0]) save.unitId = units[0].id;
      persistSave(save);
      renderLobby();
    });
    $("selUnit").addEventListener("change", (e) => {
      save.unitId = e.target.value;
      persistSave(save);
      renderLobby();
    });
    $("scopeUnit").addEventListener("click", () => {
      save.engScope = "unit";
      persistSave(save);
      renderLobby();
    });
    $("scopeSem").addEventListener("click", () => {
      save.engScope = "semester";
      persistSave(save);
      renderLobby();
    });
    $("scopeWrong").addEventListener("click", () => {
      save.engScope = "wrong";
      persistSave(save);
      renderLobby();
    });
    $("engModeRow").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-eng-mode]");
      if (!btn) return;
      unlockAudio();
      playSfx("click");
      save.engMode = btn.dataset.engMode;
      persistSave(save);
      renderLobby();
    });
    $("mathGradeGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-math-grade]");
      if (!btn) return;
      unlockAudio();
      playSfx("click");
      save.mathGrade = btn.dataset.mathGrade;
      persistSave(save);
      renderLobby();
    });
    $("speedRow").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-speed]");
      if (!btn) return;
      unlockAudio();
      playSfx("click");
      save.speed = btn.dataset.speed;
      persistSave(save);
      renderLobby();
    });
    const handleHeroClick = (e) => {
      const card = e.target.closest("[data-hero]");
      if (!card) return;
      unlockAudio();
      const id = card.dataset.hero;
      const hero = getHero(id);
      if (save.unlockedHeroes.includes(id)) {
        playSfx("click");
        save.heroId = id;
        persistSave(save);
        renderLobby();
      } else if (save.stars >= hero.price) {
        playSfx("success");
        save.stars -= hero.price;
        save.unlockedHeroes.push(id);
        save.heroId = id;
        persistSave(save);
        renderLobby();
      } else {
        playSfx("error");
      }
    };
    $("heroGridLobby").addEventListener("click", handleHeroClick);
    $("sideHeroList")?.addEventListener("click", handleHeroClick);
    $("btnStartRun").addEventListener("click", startGame);
    $("btnReplayWord").addEventListener("click", () => {
      unlockAudio();
      const q = engine?.state.activeGate?.question;
      if (q?.word) speakWord(q.word.en);
    });
    $("btnMuteToggle").addEventListener("click", () => {
      unlockAudio();
      const m = setMuted(!isMuted());
      $("btnMuteToggle").textContent = m ? "\u{1F507}" : "\u{1F50A}";
    });
    $("btnPauseToggle").addEventListener("click", () => {
      if (!engine) return;
      if (engine.state.phase === "running" || engine.state.phase === "boss") {
        engine.pause();
        stopAllVoice();
        showOverlay("paused");
      }
    });
    $("btnResume").addEventListener("click", () => {
      engine?.resume();
      showOverlay("playing");
    });
    $("btnRestartRun").addEventListener("click", startGame);
    $("btnBackLobby").addEventListener("click", () => {
      stopAllVoice();
      engine?.stopToIdle();
      showOverlay("lobby");
    });
    $("btnPlayAgain").addEventListener("click", startGame);
    $("btnRetryWrong").addEventListener("click", () => {
      save.subject = "english";
      save.engScope = "wrong";
      persistSave(save);
      startGame();
    });
    $("btnResultLobby").addEventListener("click", () => {
      stopAllVoice();
      engine?.stopToIdle();
      showOverlay("lobby");
    });
    $("resWrongList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-speak]");
      if (!btn) return;
      unlockAudio();
      speakWord(btn.dataset.speak);
    });
    $("btnEyeGuardClose")?.addEventListener("click", () => {
      $("eyeGuardToast").classList.add("hidden");
    });
  }
  function setupEyeGuard() {
    eyeTickTimer = setInterval(() => {
      if (document.hidden || !engine) return;
      if (engine.state.phase === "running" || engine.state.phase === "boss") {
        save.playSecondsToday = (save.playSecondsToday || 0) + 5;
        persistSave(save);
        if ($("sideMins")) $("sideMins").textContent = Math.floor(save.playSecondsToday / 60);
        const limitSec = (engine.tuning.eyeGuardMinutes || 15) * 60;
        if (!eyeBannerShownThisSession && save.playSecondsToday >= limitSec) {
          eyeBannerShownThisSession = true;
          $("eyeGuardToast")?.classList.remove("hidden");
        }
      }
    }, 5e3);
  }
  function setupDebugApi() {
    window.__xiaoyuDebug = {
      getState: () => {
        const s = engine?.state || {};
        const q = s.activeGate?.question || null;
        return {
          phase: s.phase,
          subject: s.subject,
          edition: save.edition,
          mathGrade: save.mathGrade,
          engMode: save.engMode,
          heroId: s.heroId,
          squad: s.squad,
          shield: s.shield,
          streak: s.streak,
          score: s.score,
          laneCount: s.laneCount,
          targetLane: s.targetLane,
          visualLane: s.visualLane,
          gatesCleared: s.gatesCleared,
          totalGates: s.totalGates,
          bossHp: s.bossHp,
          bossMaxHp: s.bossMaxHp,
          activeGate: s.activeGate ? {
            index: s.activeGate.index,
            isStrategy: s.activeGate.isStrategy,
            lanes: s.activeGate.lanes,
            z: Number(s.activeGate.z.toFixed(3)),
            prompt: s.activeGate.prompt,
            options: s.activeGate.options.map((o) => ({ label: o.label, isCorrect: !!o.isCorrect }))
          } : null,
          activeWord: q?.word?.en || null,
          audio: getAudioTelemetry(),
          stars: save.stars,
          wrongWordsCount: (save.wrongWords?.[save.edition] || []).length
        };
      },
      setLane: (lane) => engine?.setLane(lane),
      forcePassGate: (correct = true) => engine?.forcePassGate(correct),
      jumpToBoss: () => engine?.jumpToBoss(),
      tuning: {
        get: () => engine?.tuning,
        set: (patch) => engine?.setTuning(patch)
      },
      runSelfTests: () => {
        const results = {};
        const c = $("gameCanvas");
        const rect = c.getBoundingClientRect();
        const s = engine.state;
        const finiteOk = Number.isFinite(s.squad) && Number.isFinite(s.score) && Number.isFinite(s.visualLane);
        results.finiteState = { pass: finiteOk, detail: `squad=${s.squad}, score=${s.score}` };
        results.canvasProportional = {
          pass: rect.width > 0 && rect.height > 0 && Math.abs(rect.width / rect.height - 9 / 16) < 0.03,
          detail: `${Math.round(rect.width)}x${Math.round(rect.height)}`
        };
        let dupCount = 0;
        for (const g of MATH_GRADES) {
          const prev = save.subject;
          save.subject = "math";
          save.mathGrade = g.id;
          for (let i = 0; i < 5; i++) {
            const q = buildRunQueue(save, 1, 99)[0].question;
            const labels = new Set(q.options.map((o) => o.label));
            if (labels.size !== 3 || q.options.filter((o) => o.isCorrect).length !== 1) dupCount += 1;
          }
          save.subject = prev;
        }
        results.mathOptionsUnique = { pass: dupCount === 0, detail: `dups=${dupCount}` };
        const applePath = resolveWordAudioUrl("apple");
        const pathOk = applePath === null;
        results.audioPathRegex = { pass: pathOk, detail: String(applePath) };
        return results;
      }
    };
  }
  async function init() {
    const canvas = $("gameCanvas");
    engine = new GateRushEngine(canvas, {
      onLaneStep: () => playSfx("click"),
      onGateSpawn: (gate) => {
        updatePlayingHud();
        updateQuestionBanner(gate);
      },
      onGateAnswer: (q, isCorrect) => {
        if (isCorrect) {
          playComboScale(engine.state.streak);
          if (q.subject === "english" && q.word && q.mode !== "listen_en") {
            speakWord(q.word.en);
          }
        } else {
          playSfx("hurt");
          showGentleCorrection(q.explain || q.answer);
          pushSideWrongItem({ prompt: q.prompt, answer: q.answer });
        }
        if (q.subject === "english" && q.word) {
          recordEnglishAnswer(save, q.word, isCorrect);
          persistSave(save);
        }
        updatePlayingHud();
      },
      onStrategyGate: () => {
        playSfx("combo");
        updatePlayingHud();
      },
      onBossStart: () => {
        stopAllVoice();
        playSfx("shield");
        updatePlayingHud();
        updateQuestionBanner(null);
      },
      onBossClashTick: () => {
        playSfx("impact");
        updatePlayingHud();
      },
      onFinish: (won, res) => {
        stopAllVoice();
        playSfx(won ? "success" : "failure");
        renderResult(won, res);
      }
    });
    const tuning = await loadOptionalTuning();
    engine.setTuning(tuning);
    inputCtrl = new LaneInputController(canvas, {
      getLaneCount: () => engine?.state.laneCount || 3,
      getCurrentLane: () => engine?.state.targetLane ?? 1,
      isActive: () => engine?.state.phase === "running",
      onSetLane: (lane) => engine?.setLane(lane),
      onStepLane: (d) => engine?.stepLane(d),
      onReplayAudio: () => {
        const q = engine?.state.activeGate?.question;
        if (q?.word) speakWord(q.word.en);
      },
      onTogglePause: () => {
        if (engine.state.phase === "running" || engine.state.phase === "boss") {
          engine.pause();
          stopAllVoice();
          showOverlay("paused");
        } else if (engine.state.phase === "paused") {
          engine.resume();
          showOverlay("playing");
        }
      },
      onFirstGesture: () => unlockAudio()
    });
    bindEvents();
    renderLobby();
    showOverlay("lobby");
    setupEyeGuard();
    setupDebugApi();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
