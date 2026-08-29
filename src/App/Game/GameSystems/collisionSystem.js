export class CollisionSystem {
    #gameMap = null;
    #roller = null;

    #isRollerDamaged = false;

    constructor(gameMap, roller) {
        this.#gameMap = gameMap;
        this.#roller = roller;
    }

    set gameMap(gameMap) {
        this.#gameMap = gameMap;
    } 

    avoidCollisions() {
        const currentCenterCords = { ...this.#roller.rollerCenterCords };
        const correctedCenterCords = { ...this.#roller.nextCenterCords };
        const correctedSpeed = { ...this.#roller.rollerSpeed };

        let collisions = [];
        let avoidCounter = 3;
        let isDamaged = false;
        do {
            const rollerGeometry = {
                newX: correctedCenterCords.x,
                newY: correctedCenterCords.y,

                currentX: currentCenterCords.x,
                currentY: currentCenterCords.y,

                radius: this.#roller.rollerRadius
            };

            collisions = [...this.#gameMap.obstacles
                            .map((obstacle) => obstacle.getCollision(rollerGeometry)),

                            this.#getVerticalBoundCollision(rollerGeometry),
                            this.#getHorizontalBoundCollision(rollerGeometry)]
                            .filter((collision) => collision !== null);
                            
            for(const collision of collisions) {
                if (collision.damage) {
                    isDamaged = true;
                }

                correctedCenterCords.x += collision.correctionX;
                correctedCenterCords.y += collision.correctionY;

                const penetration = Math.hypot(collision.correctionX, collision.correctionY);
                const normalX = collision.correctionX / penetration;
                const normalY = collision.correctionY / penetration;
                const normalSpeed = correctedSpeed.xSpeed * normalX + correctedSpeed.ySpeed * normalY;

                if (normalSpeed < 0) {
                    correctedSpeed.xSpeed -= normalSpeed * normalX;
                    correctedSpeed.ySpeed -= normalSpeed * normalY;
                }
            }
        } while (collisions.length !== 0 && avoidCounter-- !== 0);

        this.#isRollerDamaged = isDamaged;

        this.#roller.nextCenterCords = correctedCenterCords;
        this.#roller.rollerSpeed = correctedSpeed;
    }

    get isRollerDamaged() {
        return this.#isRollerDamaged;
    }

    #getVerticalBoundCollision(rollerGeometry) {
        const mapHeight = this.#gameMap.height;
    
        let yCollision = 0;
        if (rollerGeometry.newY + rollerGeometry.radius > mapHeight) {
            yCollision = mapHeight - (rollerGeometry.newY + rollerGeometry.radius);
        } else if (rollerGeometry.newY - rollerGeometry.radius < 0) {
            yCollision = rollerGeometry.radius - rollerGeometry.newY;
        }

        if (yCollision === 0) {
            return null;
        }

        return {
            correctionX: 0,
            correctionY: yCollision
        };
    }

    #getHorizontalBoundCollision(rollerGeometry) {
        const mapWidth = this.#gameMap.width;

        let xCollision = 0;
        if (rollerGeometry.newX + rollerGeometry.radius > mapWidth) {
            xCollision = mapWidth - (rollerGeometry.newX + rollerGeometry.radius);
        } else if (rollerGeometry.newX - rollerGeometry.radius < 0) {
            xCollision = rollerGeometry.radius - rollerGeometry.newX;
        }

        if (xCollision === 0) {
            return null;
        }

        return {
            correctionX: xCollision,
            correctionY: 0
        };
    }
}