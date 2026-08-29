export class Camera {
    #camera = null;

    #keysCounter = null;
    #keysCounterCurrent = null;
    #keysCounterMaximum = null;

    #gameMap = null;
    #roller = null;

    #width = 0;
    #height = 0;

    #centerX = 0;
    #centerY = 0;

    #DEFAULT_MOVE_DISTANCE = 150;
    #MINIMUM_MOVE_DISTANCE = 5;

    #minimumCalmDistance = 0;
    #moveDistance = 0;

    constructor(gameMap, roller) {
        this.#gameMap = gameMap;
        this.#roller = roller;

        this.#camera = document.createElement("div");
        this.#camera.classList.add("camera");

        this.#createKeysCounter();

        this.#minimumCalmDistance = this.#roller.rollerRadius * 3;
        this.#moveDistance = this.#DEFAULT_MOVE_DISTANCE;
    }

    get element() {
        return this.#camera;
    }

    set gameMap(gameMap) {
        this.#gameMap = gameMap;
    }

    init() {
        const resizeObserver = new ResizeObserver(() => this.#updateViewport());
        resizeObserver.observe(this.#camera);
        this.#updateViewport();
    }

    updateCameraParams() {
        const rollerCenterCords = this.#roller.rollerCenterCords;
        const rollerRadius = this.#roller.rollerRadius;

        let moveY = 0;
        let moveX = 0;

        if (this.#moveDistance === 0) {
            moveY = rollerCenterCords.y - this.#centerY;
            moveX = rollerCenterCords.x - this.#centerX;
        } else {
            const halfHeight = this.#height / 2;
            const halfWidth = this.#width / 2;

            const distanceToTop = (rollerCenterCords.y - rollerRadius) - (this.#centerY - halfHeight);
            const distanceToRight = (this.#centerX + halfWidth) - (rollerCenterCords.x + rollerRadius);
            const distanceToBottom = (this.#centerY + halfHeight) - (rollerCenterCords.y + rollerRadius);
            const distanceToLeft = (rollerCenterCords.x - rollerRadius) - (this.#centerX - halfWidth);

            if (distanceToTop < this.#moveDistance) {
                moveY -= Math.min(this.#moveDistance - distanceToTop, this.#moveDistance);
            } else if (distanceToBottom < this.#moveDistance) {
                moveY += Math.min(this.#moveDistance - distanceToBottom, this.#moveDistance);
            }

            if (distanceToLeft < this.#moveDistance) {
                moveX -= Math.min(this.#moveDistance - distanceToLeft, this.#moveDistance);
            } else if (distanceToRight < this.#moveDistance) {
                moveX += Math.min(this.#moveDistance - distanceToRight, this.#moveDistance);
            }
        }
        
        this.#centerY += moveY;
        this.#centerX += moveX;

        const rollerMoveTarget = this.#roller.moveTarget;
        this.#roller.moveTarget = {
            x: rollerMoveTarget.x + moveX,
            y: rollerMoveTarget.y + moveY
        };
    }

    render() {
        this.#gameMap.element.style.transform =
          `translate(${this.#width / 2 - this.#centerX}px, ${this.#height / 2 - this.#centerY}px)`;
    }

    setKeysProgress(currentValue, maximumValue) {
        this.#keysCounterCurrent.textContent = currentValue;
        this.#keysCounterMaximum.textContent = maximumValue;

        this.#keysCounter.setAttribute(
            "aria-label",
            `Keys collected: ${currentValue} of ${maximumValue}`
        );
    }

    reset() {
        if (!this.#gameMap) {
            return;
        }

        this.#updateViewport();

        const rollerCenterCords = this.#roller.rollerCenterCords;

        this.#centerX = rollerCenterCords.x;
        this.#centerY = rollerCenterCords.y;

        this.#clampCenterToMap();
        this.render();
    }

    #createKeysCounter() {
        this.#keysCounter = document.createElement("div");
        this.#keysCounter.classList.add("camera-keys-counter");
        this.#keysCounter.setAttribute("role", "status");
        this.#keysCounter.setAttribute("aria-live", "polite");

        const keyIcon = document.createElement("span");
        keyIcon.classList.add("camera-keys-counter-icon");
        keyIcon.setAttribute("aria-hidden", "true");

        this.#keysCounterCurrent = document.createElement("span");
        this.#keysCounterCurrent.classList.add("camera-keys-counter-current");

        const separator = document.createElement("span");
        separator.classList.add("camera-keys-counter-separator");
        separator.textContent = "/";
        separator.setAttribute("aria-hidden", "true");

        this.#keysCounterMaximum = document.createElement("span");
        this.#keysCounterMaximum.classList.add("camera-keys-counter-maximum");

        this.#keysCounter.append(
            keyIcon,
            this.#keysCounterCurrent,
            separator,
            this.#keysCounterMaximum
        );

        this.#camera.appendChild(this.#keysCounter);
        this.setKeysProgress(0, 0);
    }

    #updateViewport() {
        this.#width = this.#camera.clientWidth;
        this.#height = this.#camera.clientHeight;

        const minimumViewportSide = Math.min(
            this.#width,
            this.#height
        );

        this.#minimumCalmDistance =
            this.#roller.rollerRadius * 3;

        const availableMoveDistance =
            (minimumViewportSide - this.#minimumCalmDistance) / 2;

        if (availableMoveDistance >= this.#DEFAULT_MOVE_DISTANCE) {
            this.#moveDistance = this.#DEFAULT_MOVE_DISTANCE;
        } else if (availableMoveDistance >= this.#MINIMUM_MOVE_DISTANCE) {
            this.#moveDistance = availableMoveDistance;
        } else {
            this.#moveDistance = 0;
        }

        this.#clampCenterToMap();
    }

    #clampCenterToMap() {
        if (!this.#gameMap) {
            return;
        }

        this.#centerX = this.#clampCenterCoordinate(
            this.#centerX,
            this.#gameMap.width,
            this.#width
        );

        this.#centerY = this.#clampCenterCoordinate(
            this.#centerY,
            this.#gameMap.height,
            this.#height
        );
    }

    #clampCenterCoordinate(center, mapSize, viewportSize) {
        const halfViewportSize = viewportSize / 2;

        const minimumCenter =
            halfViewportSize - this.#moveDistance;

        const maximumCenter =
            mapSize - halfViewportSize + this.#moveDistance;

        if (minimumCenter > maximumCenter) {
            return mapSize / 2;
        }

        return Math.min(
            Math.max(minimumCenter, center),
            maximumCenter
        );
    }
}
