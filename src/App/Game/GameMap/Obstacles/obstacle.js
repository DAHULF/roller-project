export class Obstacle {
    static OBSTACLE_TYPES = {
        RECTANGLE: "obstacle-rectangle",
        CIRCLE: "obstacle-circle"
    };

    #obstacleType = "";
    #damage = false;

    #xCenter = 0;
    #yCenter = 0;

    #obstacleElement = null;

    constructor(obstacleConfiguration) {
        this.#obstacleType = obstacleConfiguration.obstacleType;
        this.#damage = obstacleConfiguration.damage;

        this.#xCenter = obstacleConfiguration.x;
        this.#yCenter = obstacleConfiguration.y;

        this.#obstacleElement = document.createElement("div");
        this.#obstacleElement.classList.add("obstacle", obstacleConfiguration.obstacleType);

        if (this.#damage) {
            this.#obstacleElement.classList.add("obstacle-damage");
        }
    }

    get obstacleType() {
        return this.#obstacleType;
    }

    get damage() {
        return this.#damage;
    }

    get xCenter() {
        return this.#xCenter;
    }

    get yCenter() {
        return this.#yCenter;
    }

    get obstacleElement() {
        return this.#obstacleElement;
    }
}