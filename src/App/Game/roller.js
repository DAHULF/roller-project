export class Roller {
  static DEFAULT_RADIUS = 50;

  #roller = null;
  #rollerVisual = null;

  #innerParts = [];
  #INNER_PARTS_FULL_PULL_DISTANCE = 200;

  #maxAcceleration = 2000;
  #sensitivityCoef = 30;
  #maxSpeed = 2500;

  #rollerRadius = 0;

  #deadZoneRadius = 0;
  #deadSpeedValue = 0.01;
  #attenuationCoef = 0.9;

  #moveTarget = {};

  #rollerCenterCords = {};

  #nextCenterCords = {};

  #rollerSpeed = {
    xSpeed: 0,
    ySpeed: 0
  };

  #lastFrameTime = 0;

  constructor(rollerConfiguration) {
    const rollerRadius = rollerConfiguration.rollerRadius ?? Roller.DEFAULT_RADIUS;

    this.#roller = document.createElement("div");
    this.#roller.classList.add("roller");

    this.#rollerVisual = document.createElement("div");
    this.#rollerVisual.classList.add("roller-visual");
    this.#roller.appendChild(this.#rollerVisual);

    const rollerRingOuter = document.createElement("div");
    rollerRingOuter.classList.add("roller-ring", "roller-ring-outer");
    this.#rollerVisual.appendChild(rollerRingOuter);

    const rollerRingMiddle = document.createElement("div");
    rollerRingMiddle.classList.add("roller-ring", "roller-ring-middle");
    this.#rollerVisual.appendChild(rollerRingMiddle);

    const rollerRingInner = document.createElement("div");
    rollerRingInner.classList.add("roller-ring", "roller-ring-inner");
    this.#rollerVisual.appendChild(rollerRingInner);

    const rollerCore = document.createElement("div");
    rollerCore.classList.add("roller-core");
    this.#rollerVisual.appendChild(rollerCore);

    this.#roller.style.width = `${rollerRadius * 2}px`;
    this.#roller.style.height = `${rollerRadius * 2}px`;

    this.#roller.addEventListener("animationend", (event) => {
        if (event.animationName === "roller-key-border-flash") {
            this.#roller.classList.remove("key-collected");
        }
    });

    this.#rollerRadius = rollerRadius;

    this.#innerParts = [
      {
        element: rollerRingOuter,
        offset: { x: 0, y: 0 },
        speed: { x: 0, y: 0 },
        maxOffsetRatio: 0.12,
        maxOffset: this.#rollerRadius * 0.12,
        stiffness: 45,
        damping: 14
      },
      {
        element: rollerRingMiddle,
        offset: { x: 0, y: 0 },
        speed: { x: 0, y: 0 },
        maxOffsetRatio: 0.25,
        maxOffset: this.#rollerRadius * 0.25,
        stiffness: 60,
        damping: 16
      },
      {
        element: rollerRingInner,
        offset: { x: 0, y: 0 },
        speed: { x: 0, y: 0 },
        maxOffsetRatio: 0.4,
        maxOffset: this.#rollerRadius * 0.4,
        stiffness: 75,
        damping: 18
      },
      {
        element: rollerCore,
        offset: { x: 0, y: 0 },
        speed: { x: 0, y: 0 },
        maxOffsetRatio: 0.6,
        maxOffset: this.#rollerRadius * 0.6,
        stiffness: 90,
        damping: 20
      }
    ];

    this.#deadZoneRadius = rollerRadius / 2;

    const centerCords = {
      x: rollerRadius,
      y: rollerRadius
    }

    this.#moveTarget = { ...centerCords };
    this.#rollerCenterCords = { ...centerCords };
    this.#nextCenterCords = { ...centerCords };
  }

  get rollerElement() {
    return this.#roller;
  }

  get moveTarget() {
    return this.#moveTarget;
  }

  set moveTarget(newMoveTarget) {
    this.#moveTarget = newMoveTarget;
  }

  get rollerCenterCords() {
    return this.#rollerCenterCords;
  }

  set rollerCenterCords(rollerCenterCords) {
    this.#rollerCenterCords = rollerCenterCords;
  }

  get nextCenterCords() {
    return this.#nextCenterCords;
  }

  set nextCenterCords(nextCenterCords) {
    this.#nextCenterCords = nextCenterCords;
  }

  get rollerSpeed() {
    return this.#rollerSpeed;
  }

  set rollerSpeed(rollerSpeed) {
    this.#rollerSpeed = rollerSpeed;
  }

  get rollerRadius() {
    return this.#rollerRadius;
  }

  set rollerRadius(rollerRadius) {
    if (!Number.isFinite(rollerRadius) || rollerRadius <= 0) {
      rollerRadius = Roller.DEFAULT_RADIUS;
    }

    this.#rollerRadius = rollerRadius;
    this.#deadZoneRadius = rollerRadius / 2;

    this.#roller.style.width = `${rollerRadius * 2}px`;
    this.#roller.style.height = `${rollerRadius * 2}px`;

    for (const part of this.#innerParts) {
      part.maxOffset = rollerRadius * part.maxOffsetRatio;
    }

    this.#centerInnerParts();
    this.render();
  }

  updateRollerParams(deltaFrameTime) {
    const targetX = this.#moveTarget.x;
    const isPositiveXDirection = this.#rollerCenterCords.x < targetX;
    const isNegativeXDirection = this.#rollerCenterCords.x > targetX;

    const targetY = this.#moveTarget.y;
    const isPositiveYDirection = this.#rollerCenterCords.y < targetY;
    const isNegativeYDirecton = this.#rollerCenterCords.y > targetY;

    const distanceX = Math.abs(targetX - this.#rollerCenterCords.x);
    const distanceY = Math.abs(targetY - this.#rollerCenterCords.y);
    const distanceModule = Math.sqrt(Math.pow(distanceX, 2) + Math.pow(distanceY, 2));

    const acceleration = Math.min(this.#maxAcceleration, (distanceModule - this.#deadZoneRadius) * this.#sensitivityCoef);
    const accelerationXProjection = (distanceX === 0) ? 0 : (distanceX / distanceModule) * acceleration;
    const accelerationYProjection = (distanceY === 0) ? 0 :(distanceY / distanceModule) * acceleration;

    const isInDeadZone = distanceModule <= this.#deadZoneRadius;

    if (!isInDeadZone) {
      if (isPositiveXDirection) {
        this.#rollerSpeed.xSpeed = this.#rollerSpeed.xSpeed + accelerationXProjection * deltaFrameTime;
      } else if (isNegativeXDirection) {
        this.#rollerSpeed.xSpeed = this.#rollerSpeed.xSpeed - accelerationXProjection * deltaFrameTime;
      }

      if (isPositiveYDirection) {
        this.#rollerSpeed.ySpeed = this.#rollerSpeed.ySpeed + accelerationYProjection * deltaFrameTime;
      } else if (isNegativeYDirecton) {
        this.#rollerSpeed.ySpeed = this.#rollerSpeed.ySpeed - accelerationYProjection * deltaFrameTime;
      }
    }

    const attenuationMult = Math.pow(this.#attenuationCoef, deltaFrameTime / 0.03);
    this.#rollerSpeed.xSpeed *= attenuationMult;
    this.#rollerSpeed.ySpeed *= attenuationMult;

    const speedModule = Math.sqrt(Math.pow(this.#rollerSpeed.xSpeed, 2) + Math.pow(this.#rollerSpeed.ySpeed, 2));
    if (speedModule > this.#maxSpeed) {
      const similarityCoef = this.#maxSpeed / speedModule;
      this.#rollerSpeed.xSpeed *= similarityCoef;
      this.#rollerSpeed.ySpeed *= similarityCoef;
    }

    if (isInDeadZone && speedModule < this.#deadSpeedValue) {
      this.#rollerSpeed.xSpeed = 0;
      this.#rollerSpeed.ySpeed = 0;
    }

    const newX = this.#rollerCenterCords.x + this.#rollerSpeed.xSpeed * deltaFrameTime;
    this.#nextCenterCords.x = newX;

    const newY = this.#rollerCenterCords.y + this.#rollerSpeed.ySpeed * deltaFrameTime;
    this.#nextCenterCords.y = newY;

    this.#updateInnerParts(deltaFrameTime);
  }

  commitPosition() {
    this.#rollerCenterCords = {...this.#nextCenterCords};
  }

  render() {
    this.#roller.style.transform =
          `translate(${this.#rollerCenterCords.x - this.#rollerRadius}px, ${this.#rollerCenterCords.y - this.#rollerRadius}px)`;
  
    this.#renderInnerParts();
  }

  moveInstantly(moveTarget) {
    this.#rollerCenterCords = { ...moveTarget };
    this.#nextCenterCords = { ...moveTarget };
    this.#moveTarget = { ...moveTarget };
    this.render();
  }

  keyPickedUp() {
    this.#roller.classList.add("key-collected");
  }

  destroy() {
    this.#centerInnerParts();
    this.#roller.classList.add("destroying");
  }

  centerAtExit(exitCenterCords) {
    this.#centerInnerParts();
    this.#roller.classList.remove("key-collected");

    this.#rollerSpeed.xSpeed = 0;
    this.#rollerSpeed.ySpeed = 0;

    const distanceToExit = Math.hypot(
      exitCenterCords.x - this.#rollerCenterCords.x,
      exitCenterCords.y - this.#rollerCenterCords.y
    );

    const moveToExit = () => {
      this.#rollerCenterCords = { ...exitCenterCords };
      this.#nextCenterCords = { ...exitCenterCords };
      this.#moveTarget = { ...exitCenterCords };
      this.render();
    };

    if (distanceToExit < 0.5) {
      moveToExit();
      return Promise.resolve();
    }

    this.#roller.classList.add("centering-at-exit");

    return new Promise((resolve) => {
      const handleTransitionEnd = (event) => {
        if (event.target !== this.#roller || event.propertyName !== "transform") {
          return;
        }

        this.#roller.removeEventListener("transitionend", handleTransitionEnd);
        this.#roller.classList.remove("centering-at-exit");
        resolve();
      };

      this.#roller.addEventListener("transitionend", handleTransitionEnd);

      requestAnimationFrame(moveToExit);
    });
  }

  escape() {
    this.#roller.classList.add("escaping");
  }

  reset() {
    this.#roller.classList.toggle("destroying", false);
    this.#roller.classList.toggle("escaping", false);
    this.#roller.classList.toggle("centering-at-exit", false);
    this.#roller.classList.toggle("key-collected", false);

    this.#rollerSpeed = {
      xSpeed: 0,
      ySpeed: 0
    };

    this.#centerInnerParts();
  }

  #updateInnerParts(deltaTime) {
    const directionX =
      this.#moveTarget.x - this.#rollerCenterCords.x;

    const directionY =
      this.#moveTarget.y - this.#rollerCenterCords.y;

    const distance = Math.hypot(directionX, directionY);

    let normalX = 0;
    let normalY = 0;

    if (distance !== 0) {
      normalX = directionX / distance;
      normalY = directionY / distance;
    }

    const pullStrength = Math.min(
      distance / this.#INNER_PARTS_FULL_PULL_DISTANCE,
      1
    );

    for (const part of this.#innerParts) {
      const desiredOffsetX =
        normalX * part.maxOffset * pullStrength;

      const desiredOffsetY =
        normalY * part.maxOffset * pullStrength;

      const errorX = desiredOffsetX - part.offset.x;
      const errorY = desiredOffsetY - part.offset.y;

      const accelerationX =
        errorX * part.stiffness
        - part.speed.x * part.damping;

      const accelerationY =
        errorY * part.stiffness
        - part.speed.y * part.damping;

      part.speed.x += accelerationX * deltaTime;
      part.speed.y += accelerationY * deltaTime;

      part.offset.x += part.speed.x * deltaTime;
      part.offset.y += part.speed.y * deltaTime;

      const offsetDistance = Math.hypot(
        part.offset.x,
        part.offset.y
      );

      if (offsetDistance > part.maxOffset) {
        const correctionFactor =
          part.maxOffset / offsetDistance;

        part.offset.x *= correctionFactor;
        part.offset.y *= correctionFactor;

        part.speed.x = 0;
        part.speed.y = 0;
      }
    }
  }

  #renderInnerParts() {
    for (const part of this.#innerParts) {
      part.element.style.transform =
        `translate(${part.offset.x}px, ${part.offset.y}px)`;
    }
  }

  #centerInnerParts() {
    for (const part of this.#innerParts) {
      part.speed.x = 0;
      part.speed.y = 0;

      part.offset.x = 0;
      part.offset.y = 0;
    }

    this.#renderInnerParts();
  }
}
