export class TriggerSystem {
    #gameMap = null;
    #roller = null;

    constructor(gameMap, roller) {
        this.#gameMap = gameMap;
        this.#roller = roller;
    }

    set gameMap(gameMap) {
        this.#gameMap = gameMap;
    } 

    update(stepDeltaTime) {
        const rollerGeometry = {
            ...this.#roller.rollerCenterCords,
            radius: this.#roller.rollerRadius
        };

        const triggerEvents = [];

        for (const trigger of this.#gameMap.triggers) {
            const triggerActions = trigger.update(
                rollerGeometry,
                stepDeltaTime
            );

            for (const action of triggerActions) {
                triggerEvents.push({ trigger, action });
            }
        }

        return triggerEvents;
    }

    render() {
        for (const trigger of this.#gameMap.triggers) {
            trigger.render();
        }
    }
}
