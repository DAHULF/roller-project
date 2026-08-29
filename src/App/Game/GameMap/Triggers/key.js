import { Trigger } from "./trigger";

export class Key extends Trigger {
    #key = null;

    #keyRadius = 0;
    #activeRadius = 0;

    constructor(keyConfiguration) {
        super(keyConfiguration.x, keyConfiguration.y, Trigger.TRIGGER_TYPES.COLLECTIBLE, false);

        this.#keyRadius = keyConfiguration.keyRadius ?? 6;
        this.#activeRadius = Math.min(this.#keyRadius * 3 / 4, keyConfiguration.activeRadius ?? 7.5);

        this.#key = document.createElement("div");
        this.#key.classList.add("key");
        
        this.#key.style.width = `${this.#keyRadius * 2}px`;
        this.#key.style.height = `${this.#keyRadius * 2}px`;

        this.#key.style.transform =
          `translate(${this.xCenter - this.#keyRadius}px, ${this.yCenter - this.#keyRadius}px)`;
    }

    get element() {
        return this.#key;
    }

    update(rollerGeometry) {
        return this.isTriggered(rollerGeometry)
            ? [Trigger.TRIGGER_ACTIONS.COLLECT]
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
}
