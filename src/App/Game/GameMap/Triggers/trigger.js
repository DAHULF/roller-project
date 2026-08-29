export class Trigger {
    static TRIGGER_TYPES = {
        EXIT: "trigger-exit",
        COLLECTIBLE: "trigger-collectible",
        MINE: "trigger-mine"
    };

    static TRIGGER_ACTIONS = {
        ENTER_EXIT: "enter-exit",
        COLLECT: "collect",
        MINE_ACTIVATED: "mine-activated",
        MINE_COUNTDOWN: "mine-countdown",
        MINE_EXPLODED: "mine-exploded",
        ROLLER_DAMAGED: "roller-damaged"
    };

    #xCenter = 0;
    #yCenter = 0;

    #triggerType = "";
    #damage = false;

    #isActive = true;

    constructor(xCent, yCent, triggerType, damage) {
        this.#xCenter = xCent;
        this.#yCenter = yCent;
        this.#triggerType = triggerType;
        this.#damage = damage;
    }

    get xCenter() {
        return this.#xCenter;
    }

    get yCenter() {
        return this.#yCenter;
    }

    get triggerType() {
        return this.#triggerType;
    }

    get isActive() {
        return this.#isActive;
    }

    set isActive(isActive) {
        this.#isActive = isActive;
    }

    update() {
        return [];
    }

    render() {}
}
