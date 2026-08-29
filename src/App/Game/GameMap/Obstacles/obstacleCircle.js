import { Obstacle } from "./obstacle";

export class ObstacleCircle extends Obstacle {
    #radius = 0;

    constructor(obstacleConfiguration) {
        super({
            ...obstacleConfiguration,
            obstacleType: Obstacle.OBSTACLE_TYPES.CIRCLE
        });

        this.#radius = obstacleConfiguration.radius;

        this.obstacleElement.style.height = `${this.#radius * 2}px`;
        this.obstacleElement.style.width = `${this.#radius * 2}px`;

        this.obstacleElement.style.transform =
          `translate(${this.xCenter - this.#radius}px, ${this.yCenter - this.#radius}px)`;
    }

    getCollision(rollerGeometry) {
        const EPSILON = 0.000001;

        const distanceX = rollerGeometry.newX - this.xCenter;
        const distanceY = rollerGeometry.newY - this.yCenter;

        const distance = Math.hypot(distanceX, distanceY);
        const penetration = Math.max(rollerGeometry.radius + this.#radius - distance, 0);

        if (penetration <= 0) {
            return null;
        }

        let normalX;
        let normalY;

        if (distance > EPSILON) {
            normalX = distanceX / distance;
            normalY = distanceY / distance;
        } else {
            const previousDistanceX = rollerGeometry.currentX - this.xCenter;
            const previousDistanceY = rollerGeometry.currentY - this.yCenter;
            const previousDistance = Math.hypot(previousDistanceX, previousDistanceY);

            if (previousDistance > EPSILON) {
                normalX = previousDistanceX / previousDistance;
                normalY = previousDistanceY / previousDistance;
            } else {
                normalX = 1;
                normalY = 0;
            }
        }

        return {
            correctionX: normalX * penetration,
            correctionY: normalY * penetration,
            damage: this.damage
        };
    }
}