import { SOUND_IDS, SOUND_URLS } from "./sounds.js";

export class SoundSystem {
    static SOUNDS = SOUND_IDS;

    static #VOICES_PER_SOUND = 2;
    static #MAX_PENDING_SOUND_AGE = 250;
    static #MIN_SOUND_INTERVALS = new Map([
        [SOUND_IDS.MINE_COUNTDOWN, 200]
    ]);

    #soundsById = new Map();
    #activeSounds = new Set();
    #lastPlaybackTimeById = new Map();

    #muted = false;
    #needsUnlock = true;
    #unlockPromise = null;
    #unlockVersion = 0;
    #pendingSoundRequest = null;

    constructor() {
        this.#soundsById = new Map(
            [...SOUND_URLS].map(([soundId, soundUrl]) => [
                soundId,
                this.#createSoundPool(soundUrl)
            ])
        );

        document.addEventListener("pointerdown", () => {
            this.#unlock();
        }, { capture: true });

        document.addEventListener("keydown", (event) => {
            if (!event.repeat) {
                this.#unlock();
            }
        }, { capture: true });

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                this.#handlePlaybackInterruption();
            }
        });

        window.addEventListener("pagehide", () => {
            this.#handlePlaybackInterruption();
        });

        window.addEventListener("blur", () => {
            this.#handlePlaybackInterruption();
        });
    }

    playSound(soundId) {
        if (this.#muted) {
            return;
        }

        const soundPool = this.#soundsById.get(soundId);
        if (!soundPool) {
            return;
        }

        if (this.#unlockPromise) {
            this.#pendingSoundRequest = {
                soundId,
                requestedAt: performance.now()
            };

            return;
        }

        if (this.#needsUnlock) {
            return;
        }

        const playbackTime = performance.now();
        const minimumInterval =
            SoundSystem.#MIN_SOUND_INTERVALS.get(soundId) ?? 0;
        const lastPlaybackTime =
            this.#lastPlaybackTimeById.get(soundId) ?? -Infinity;

        if (playbackTime - lastPlaybackTime < minimumInterval) {
            return;
        }

        this.#lastPlaybackTimeById.set(soundId, playbackTime);

        const sound = this.#getAvailableSound(soundPool);

        sound.currentTime = 0;
        this.#activeSounds.add(sound);

        sound.play().catch((error) => {
            this.#activeSounds.delete(sound);

            if (error.name === "NotAllowedError") {
                this.#needsUnlock = true;
            }

            console.error(`Failed to play sound "${soundId}":`, error);
        });
    }

    get muted() {
        return this.#muted;
    }

    set muted(muted) {
        this.#muted = muted;

        if (muted) {
            this.#pendingSoundRequest = null;
            this.#stopActiveSounds();
        }
    }

    #createSoundPool(soundUrl) {
        const soundTemplate = new Audio(soundUrl);
        soundTemplate.preload = "auto";

        return Array.from(
            { length: SoundSystem.#VOICES_PER_SOUND },
            () => {
                const sound = soundTemplate.cloneNode(true);
                sound.preload = "auto";

                sound.addEventListener("ended", () => {
                    this.#activeSounds.delete(sound);
                });

                sound.addEventListener("error", () => {
                    this.#activeSounds.delete(sound);
                });

                sound.load();

                return sound;
            }
        );
    }

    #getAvailableSound(soundPool) {
        const availableSound = soundPool.find(
            (sound) => sound.paused || sound.ended
        );

        if (availableSound) {
            return availableSound;
        }

        const reusedSound = soundPool[0];
        reusedSound.pause();
        this.#activeSounds.delete(reusedSound);

        return reusedSound;
    }

    #unlock() {
        if (!this.#needsUnlock || this.#unlockPromise) {
            return;
        }

        const sounds = [...this.#soundsById.values()].flat();
        const unlockVersion = this.#unlockVersion;

        this.#unlockPromise = Promise.allSettled(
            sounds.map((sound) => {
                sound.muted = true;
                sound.currentTime = 0;

                return sound.play().then(() => {
                    sound.pause();
                    sound.currentTime = 0;
                    sound.muted = false;
                });
            })
        ).then((results) => {
            if (unlockVersion !== this.#unlockVersion) {
                return;
            }

            const isUnlocked = results.some(
                (result) => result.status === "fulfilled"
            );

            this.#needsUnlock = !isUnlocked;

            for (const sound of sounds) {
                sound.muted = false;
            }
        }).finally(() => {
            this.#unlockPromise = null;
            this.#playPendingSound();
        });
    }

    #handlePlaybackInterruption() {
        this.#unlockVersion++;
        this.#needsUnlock = true;
        this.#pendingSoundRequest = null;
        this.#stopActiveSounds();
    }

    #playPendingSound() {
        const pendingSoundRequest = this.#pendingSoundRequest;
        this.#pendingSoundRequest = null;

        if (
            !pendingSoundRequest ||
            this.#needsUnlock ||
            this.#muted
        ) {
            return;
        }

        const requestAge = performance.now() -
            pendingSoundRequest.requestedAt;

        if (requestAge > SoundSystem.#MAX_PENDING_SOUND_AGE) {
            return;
        }

        this.playSound(pendingSoundRequest.soundId);
    }

    #stopActiveSounds() {
        for (const sound of this.#activeSounds) {
            sound.pause();
            sound.currentTime = 0;
        }

        this.#activeSounds.clear();
    }
}
