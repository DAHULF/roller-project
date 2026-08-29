import { Trigger } from "./trigger";

export class ExitPoint extends Trigger {
    #exitPoint = null;

    #exitRadius = 0;
    #activeRadius = 0;

    #WARNING_DURATION = 2000;
    #warningTimeoutId = null;

    constructor(exitConfiguration) {
        super(exitConfiguration.x, exitConfiguration.y, Trigger.TRIGGER_TYPES.EXIT, false);

        this.#exitRadius = exitConfiguration.exitRadius;
        this.#activeRadius = Math.min(exitConfiguration.exitRadius, exitConfiguration.activeRadius);

        this.#exitPoint = document.createElement("div");
        this.#exitPoint.classList.add("exit-point");

        this.#exitPoint.style.setProperty(
            "--exit-active-radius",
            `${Math.min(this.#activeRadius * 1.25, this.#exitRadius * 0.95)}px`
        );
        
        this.#exitPoint.style.width = `${exitConfiguration.exitRadius * 2}px`;
        this.#exitPoint.style.height = `${exitConfiguration.exitRadius * 2}px`;

        this.#exitPoint.style.transform =
          `translate(${this.xCenter - this.#exitRadius}px, ${this.yCenter - this.#exitRadius}px)`;

        const exitPointField = document.createElement("div");
        exitPointField.classList.add("exit-point-field");

        for (let i = 0; i < 4; i++) {
            const exitPointRing = document.createElement("div");
            exitPointRing.classList.add("exit-point-ring");

            exitPointRing.style.setProperty(
                "--ring-index",
                i
            );

            exitPointRing.style.setProperty(
                "--ring-size",
                `${(i + 1) * 24}%`
            );

            exitPointRing.style.setProperty(
                "--ring-max",
                4
            );

            exitPointField.appendChild(exitPointRing);
        }

        this.#exitPoint.appendChild(exitPointField);
    }

    get element() {
        return this.#exitPoint;
    }

    get centerCords() {
        return {
            x: this.xCenter,
            y: this.yCenter
        };
    }

    update(rollerGeometry) {
        return this.isTriggered(rollerGeometry)
            ? [Trigger.TRIGGER_ACTIONS.ENTER_EXIT]
            : [];
    }

    isTriggered(rollerGeometry) {
        if (!this.isActive) {
            return false;
        }

        const distanceX = rollerGeometry.x - this.xCenter;
        const distanceY = rollerGeometry.y - this.yCenter;

        const distance = Math.hypot(distanceX, distanceY);
        const activeDistance = rollerGeometry.radius + this.#activeRadius;

        return distance <= activeDistance;
    }

    startWarning() {
        clearTimeout(this.#warningTimeoutId);

        this.#exitPoint.classList.add("warning");

        this.#warningTimeoutId = setTimeout(() => {
            this.#exitPoint.classList.remove("warning");
        }, this.#WARNING_DURATION);
    }

    activate() {
        clearTimeout(this.#warningTimeoutId);
        this.#exitPoint.classList.remove("warning");
        this.#exitPoint.classList.add("activated");
    }
}
