import { Obstacle } from "./obstacle";

export class ObstacleRectangle extends Obstacle {
    #width = 0;
    #height = 0;

    #borderRadius = 0;

    #angle = 0;

    constructor(obstacleConfiguration) {
        super({
            ...obstacleConfiguration,
            obstacleType: Obstacle.OBSTACLE_TYPES.RECTANGLE
        });

        this.#width = obstacleConfiguration.width;
        this.#height = obstacleConfiguration.height;

        this.#borderRadius = obstacleConfiguration.borderRadius ?? 0;

        this.#angle = obstacleConfiguration.angle ?? 0;
    
        this.obstacleElement.style.height = `${this.#height}px`;
        this.obstacleElement.style.width = `${this.#width}px`;

        this.obstacleElement.style.borderRadius = `${this.#borderRadius}px`;

        this.obstacleElement.style.transform =
          `translate(${this.xCenter - this.#width / 2}px, ${this.yCenter - this.#height / 2}px)`;
        
        if (this.#angle) {
            this.obstacleElement.style.transform += `rotate(${this.#angle}deg)`
        }
    }

    getCollision(rollerGeometry) {
        const EPSILON = 0.000001;

        const coreHalfWidth = this.#width / 2 - this.#borderRadius;
        const coreHalfHeight = this.#height / 2 - this.#borderRadius;

        const relativeBallX = rollerGeometry.newX - this.xCenter;
        const relativeBallY = rollerGeometry.newY - this.yCenter;

        const angle = this.#angle * Math.PI / 180;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);

        const localBallX = relativeBallX * cosAngle + relativeBallY * sinAngle;
        const localBallY = -relativeBallX * sinAngle + relativeBallY * cosAngle;

        const closestX = Math.min(Math.max(-coreHalfWidth, localBallX), coreHalfWidth);
        const closestY = Math.min(Math.max(-coreHalfHeight, localBallY), coreHalfHeight);

        const distanceX = localBallX - closestX;
        const distanceY = localBallY - closestY;
        const distance = Math.hypot(distanceX, distanceY);

        const collisionDistance = this.#borderRadius + rollerGeometry.radius;

        if (distance >= collisionDistance) {
            return null;
        }

        if (distance > EPSILON) {
            const penetration = collisionDistance - distance;

            const normalX = distanceX / distance;
            const normalY = distanceY / distance;

            const localCorrectionX = normalX * penetration;
            const localCorrectionY = normalY * penetration;

            return {
                correctionX: localCorrectionX * cosAngle - localCorrectionY * sinAngle,
                correctionY: localCorrectionX * sinAngle + localCorrectionY * cosAngle,
                damage: this.damage
            };
        }

        const expandedHalfWidth = this.#width / 2 + rollerGeometry.radius;
        const expandedHalfHeight = this.#height / 2 + rollerGeometry.radius;
        
        const distanceToLeft = localBallX + expandedHalfWidth;
        const distanceToRight = expandedHalfWidth - localBallX;
        const distanceToTop = localBallY + expandedHalfHeight;
        const distanceToBottom = expandedHalfHeight - localBallY;

        const minExitDistance = Math.min(distanceToLeft, distanceToRight, distanceToTop, distanceToBottom);

        if (minExitDistance === distanceToLeft) {
            return {
                correctionX: -distanceToLeft,
                correctionY: 0,
                damage: this.damage
            };
        }

        if (minExitDistance === distanceToRight) {
            return {
                correctionX: distanceToRight,
                correctionY: 0,
                damage: this.damage
            };
        }

        if (minExitDistance === distanceToTop) {
            return {
                correctionX: 0,
                correctionY: -distanceToTop,
                damage: this.damage
            };
        }

        return {
            correctionX: 0,
            correctionY: distanceToBottom,
            damage: this.damage
        };
    }
}