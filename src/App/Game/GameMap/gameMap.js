import { Obstacle } from "./Obstacles/obstacle";

import { ExitPoint } from "./Triggers/exitPoint";

import { ObstacleCircle } from "./Obstacles/obstacleCircle";
import { ObstacleRectangle } from "./Obstacles/obstacleRectangle";

import { Key } from "./Triggers/key";

import { Mine } from "./Triggers/mine";

export class GameMap {
    #gameMap = null;

    #gameMapConfiguration = {};

    #width = 0;
    #height = 0;

    #spawnPoint = {
        x: 0,
        y: 0
    };

    #exitPoint = null;

    #obstacles = [];
    #triggers = [];

    constructor(mapConfiguration) {
        this.#gameMap = document.createElement("div");
        this.#gameMap.classList.add("map");

        this.#gameMap.style.height = `${mapConfiguration.height}px`;
        this.#gameMap.style.width = `${mapConfiguration.width}px`;

        this.#gameMapConfiguration = mapConfiguration;

        this.#width = mapConfiguration.width;
        this.#height = mapConfiguration.height;

        this.#spawnPoint = { ...mapConfiguration.spawnPoint };
        
        this.#exitPoint = new ExitPoint(mapConfiguration.exitPoint);
        this.#gameMap.appendChild(this.#exitPoint.element);
        this.#triggers.push(this.#exitPoint);

        for(const obstacle of mapConfiguration.obstacles ?? []) {
            const obstacleObj = GameMap.createObstacle(obstacle);
            this.#obstacles.push(obstacleObj);
            this.#gameMap.appendChild(obstacleObj.obstacleElement);
        }

        for (const key of mapConfiguration.keys ?? []) {
            const keyObj = new Key(key);
            this.#triggers.push(keyObj);
            this.#gameMap.appendChild(keyObj.element);
        }

        for (const mine of mapConfiguration.mines ?? []) {
            const mineObj = new Mine(mine);
            this.#triggers.push(mineObj);
            this.#gameMap.appendChild(mineObj.element);
        }
    }

    get mapGeometry() {
        return this.#gameMap.getBoundingClientRect();
    }

    get width() {
        return this.#width;
    }

    get height() {
        return this.#height;
    }

    get obstacles() {
        return this.#obstacles;
    }

    get triggers() {
        return this.#triggers;
    }

    get spawnPoint() {
        return this.#spawnPoint;
    }

    get element() {
        return this.#gameMap;
    }

    get configuration() {
        return this.#gameMapConfiguration;
    }

    get exitPointCenterCords() {
        return this.#exitPoint.centerCords;
    }

    removeTrigger(rmTrigger) {
        rmTrigger.element.remove();
        this.#triggers.filter((trigger) => trigger !== rmTrigger);
    }

    activateExitPoint() {
        this.#exitPoint.activate();
    }

    static createObstacle(obstacleConfiguration) {
        switch (obstacleConfiguration.type) {
        case Obstacle.OBSTACLE_TYPES.CIRCLE:
            return new ObstacleCircle(obstacleConfiguration);

        case Obstacle.OBSTACLE_TYPES.RECTANGLE:
            return new ObstacleRectangle(obstacleConfiguration);
        }
    }
}