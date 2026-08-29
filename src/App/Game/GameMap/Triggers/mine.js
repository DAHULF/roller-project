import { Trigger } from "./trigger";

export class Mine extends Trigger {
    static #TIMER_EPSILON = 1e-9;
    static #MAX_COUNTDOWN_TICKS = 3;
    static #MIN_COUNTDOWN_TICK_INTERVAL = 0.2;

    #mineElement = null;

    #mineRadius = 0;
    #warningRadius = 0;
    #activationRadius = 0;
    #damageRadius = 0;

    #explosionDelay = 0;
    #remainingExplosionTime = 0;

    #isActivated = false;
    #isWarning = false;
    #hasExploded = false;
    #proximity = 0;

    #countdownProgress = 1;
    #visualDirty = true;

    #countdownTicksTotal = 0;
    #countdownTicksRemaining = 0;

    constructor(mineConfiguration) {
        super(mineConfiguration.x, mineConfiguration.y, Trigger.TRIGGER_TYPES.MINE, true);

        this.#mineElement = document.createElement("div");
        this.#mineElement.classList.add("mine");

        this.#mineRadius = mineConfiguration.mineRadius;

        this.#warningRadius = mineConfiguration.warningRadius;
        this.#activationRadius = mineConfiguration.activationRadius;
        this.#damageRadius = mineConfiguration.damageRadius;

        this.#explosionDelay = mineConfiguration.explosionDelayMs / 1000;
        this.#remainingExplosionTime = this.#explosionDelay;

        const availableTickIntervals = Math.floor(
            this.#explosionDelay /
            Mine.#MIN_COUNTDOWN_TICK_INTERVAL +
            Mine.#TIMER_EPSILON
        );

        this.#countdownTicksTotal = Math.min(
            Mine.#MAX_COUNTDOWN_TICKS,
            Math.max(0, availableTickIntervals - 1)
        );
        this.#countdownTicksRemaining = this.#countdownTicksTotal;

        this.#mineElement.style.setProperty(
            "--mine-radius",
            `${this.#mineRadius}px`
        );

        this.#mineElement.style.setProperty(
            "--damage-radius",
            `${this.#damageRadius}px`
        );

        this.#mineElement.style.setProperty(
            "--mine-border-width",
            `${Math.max(1, this.#mineRadius * 0.035)}px`
        );
        this.#mineElement.style.setProperty(
            "--mine-inner-ring-width",
            `${Math.max(2, this.#mineRadius * 0.11)}px`
        );
        this.#mineElement.style.setProperty(
            "--mine-core-border-width",
            `${Math.max(1, this.#mineRadius * 0.025)}px`
        );

        this.#mineElement.style.transform =
          `translate(${this.xCenter - this.#mineRadius}px, ${this.yCenter - this.#mineRadius}px)`;

        this.#createVisual();
        this.render();
    }

    get element() {
        return this.#mineElement;
    }

    get isActivated() {
        return this.#isActivated;
    }

    update(rollerGeometry, deltaTime) {
        if (!this.isActive) {
            return [];
        }

        const distanceX = rollerGeometry.x - this.xCenter;
        const distanceY = rollerGeometry.y - this.yCenter;

        const distance = Math.hypot(distanceX, distanceY);

        const warningDistance = rollerGeometry.radius + this.#warningRadius;
        const activationDistance =
            rollerGeometry.radius + this.#activationRadius;

        this.#updateWarningState(
            distance,
            warningDistance,
            activationDistance
        );

        if (!this.#isActivated && distance <= activationDistance) {
            this.#activate();

            if (this.#remainingExplosionTime > 0) {
                return [Trigger.TRIGGER_ACTIONS.MINE_ACTIVATED];
            }
        }

        if (!this.#isActivated) {
            return [];
        }

        this.#remainingExplosionTime -= deltaTime;

        if (
            this.#remainingExplosionTime <= Mine.#TIMER_EPSILON
        ) {
            this.#remainingExplosionTime = 0;
        }

        this.#updateCountdownProgress();

        if (this.#remainingExplosionTime > 0) {
            const countdownActions = [];
            const nextTickTime = this.#explosionDelay *
                this.#countdownTicksRemaining /
                (this.#countdownTicksTotal + 1);

            if (
                this.#countdownTicksRemaining > 0 &&
                this.#remainingExplosionTime <= nextTickTime
            ) {
                this.#countdownTicksRemaining--;
                countdownActions.push(
                    Trigger.TRIGGER_ACTIONS.MINE_COUNTDOWN
                );
            }

            return countdownActions;
        }

        const triggerActions = [Trigger.TRIGGER_ACTIONS.MINE_EXPLODED];

        if (this.isTriggered(rollerGeometry)) {
            triggerActions.push(Trigger.TRIGGER_ACTIONS.ROLLER_DAMAGED);
        }

        this.isActive = false;
        this.#isActivated = false;
        this.#hasExploded = true;
        this.#countdownProgress = 0;
        this.#visualDirty = true;

        return triggerActions;
    }

    render() {
        if (!this.#visualDirty) {
            return;
        }

        const danger = this.#hasExploded ? 1 : this.#proximity;
        const isDangerState = this.#isActivated || this.#hasExploded;

        const pulseDuration = 1.6 - danger * 1.3;
        const rotationDuration = isDangerState ? 4 : 18 - danger * 10;
        const blastOpacity = isDangerState
            ? 1
            : Math.max(0, (danger - 0.5) * 1.6);

        const mineColor = isDangerState
            ? "245 52 76"
            : this.#interpolateColor(
                [8, 176, 192],
                [235, 79, 96],
                danger
            );

        const mineBrightColor = isDangerState
            ? "255 188 196"
            : this.#interpolateColor(
                [180, 248, 255],
                [255, 158, 168],
                danger
            );

        this.#mineElement.classList.toggle(
            "warning",
            this.#isWarning && !isDangerState
        );
        this.#mineElement.classList.toggle(
            "activated",
            this.#isActivated && !this.#hasExploded
        );
        this.#mineElement.classList.toggle("exploded", this.#hasExploded);

        this.#mineElement.style.setProperty(
            "--mine-danger",
            danger.toFixed(3)
        );
        this.#mineElement.style.setProperty("--mine-color", mineColor);
        this.#mineElement.style.setProperty(
            "--mine-bright-color",
            mineBrightColor
        );
        this.#mineElement.style.setProperty(
            "--mine-pulse-duration",
            `${pulseDuration.toFixed(3)}s`
        );
        this.#mineElement.style.setProperty(
            "--mine-rotation-duration",
            `${rotationDuration.toFixed(3)}s`
        );
        this.#mineElement.style.setProperty(
            "--mine-blast-opacity",
            blastOpacity.toFixed(3)
        );
        this.#mineElement.style.setProperty(
            "--mine-progress",
            this.#countdownProgress.toFixed(4)
        );
        this.#mineElement.style.setProperty(
            "--mine-progress-length",
            (this.#countdownProgress * 20).toFixed(4)
        );

        this.#visualDirty = false;
    }

    isTriggered(rollerGeometry) {
        if (
            !this.isActive ||
            !this.#isActivated ||
            this.#remainingExplosionTime > 0
        ) {
            return false;
        }

        const distanceX = rollerGeometry.x - this.xCenter;
        const distanceY = rollerGeometry.y - this.yCenter;

        const distance = Math.hypot(distanceX, distanceY);
        const explosionDistance = rollerGeometry.radius + this.#damageRadius;

        return distance <= explosionDistance;
    }

    #createVisual() {
        this.#mineElement.setAttribute("aria-hidden", "true");

        const blastZone = document.createElement("div");
        blastZone.classList.add("mine-blast-zone");

        const mineBody = document.createElement("div");
        mineBody.classList.add("mine-body");

        const progress = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );
        progress.classList.add("mine-progress");
        progress.setAttribute("viewBox", "0 0 100 100");

        for (let segmentIndex = 0; segmentIndex < 3; segmentIndex++) {
            const segment = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "circle"
            );

            segment.classList.add("mine-progress-segment");
            segment.setAttribute("cx", "50");
            segment.setAttribute("cy", "50");
            segment.setAttribute("r", "43");
            segment.setAttribute("pathLength", "100");
            segment.style.setProperty(
                "--segment-angle",
                `${segmentIndex * 120}deg`
            );

            progress.appendChild(segment);
        }

        const innerRing = document.createElement("div");
        innerRing.classList.add("mine-inner-ring");

        const core = document.createElement("div");
        core.classList.add("mine-core");

        mineBody.append(progress, innerRing, core);
        this.#mineElement.append(blastZone, mineBody);
    }

    #updateWarningState(distance, warningDistance, activateDistance) {
        if (this.#isActivated) {
            return;
        }

        const isWarning = distance <= warningDistance;

        if (this.#isWarning !== isWarning) {
            this.#isWarning = isWarning;
            this.#visualDirty = true;
        }

        if (!isWarning) {
            this.#setProximity(0);
            return;
        }

        const warningRange = warningDistance - activateDistance;
        const proximity = warningRange <= 0
            ? 1
            : Math.min(
                1,
                Math.max(0, (warningDistance - distance) / warningRange)
            );

        this.#setProximity(proximity);
    }

    #setProximity(proximity) {
        if (Math.abs(this.#proximity - proximity) < 0.002) {
            return;
        }

        this.#proximity = proximity;
        this.#visualDirty = true;
    }

    #activate() {
        this.#isActivated = true;
        this.#isWarning = false;

        this.#setProximity(1);
        this.#visualDirty = true;
    }

    #updateCountdownProgress() {
        const progress = this.#explosionDelay <= 0
            ? 0
            : Math.min(
                1,
                Math.max(
                    0,
                    this.#remainingExplosionTime / this.#explosionDelay
                )
            );

        if (Math.abs(this.#countdownProgress - progress) < 0.0001) {
            return;
        }

        this.#countdownProgress = progress;
        this.#visualDirty = true;
    }

    #interpolateColor(startColor, endColor, progress) {
        return startColor
            .map((startChannel, channelIndex) => Math.round(
                startChannel +
                (endColor[channelIndex] - startChannel) * progress
            ))
            .join(" ");
    }
}
