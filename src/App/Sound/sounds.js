import uiButtonSoundUrl from "../../assets/audio/ui-button.wav";
import keyPickupSoundUrl from "../../assets/audio/key-pickup.wav";
import escapeSoundUrl from "../../assets/audio/escape.wav";
import rollerDestroyedSoundUrl from "../../assets/audio/roller-destroyed.wav";
import victorySoundUrl from "../../assets/audio/victory.wav";
import defeatSoundUrl from "../../assets/audio/defeat.wav";
import mineActivateSoundUrl from "../../assets/audio/mine-activate.wav";
import mineCountdownSoundUrl from "../../assets/audio/mine-countdown.wav";
import mineExplosionSoundUrl from "../../assets/audio/mine-explosion.wav";

export const SOUND_IDS = Object.freeze({
    UI_BUTTON: "ui-button",
    KEY_PICKUP: "key-pickup",
    ESCAPE: "escape",
    ROLLER_DESTROYED: "roller-destroyed",
    VICTORY: "victory",
    DEFEAT: "defeat",
    MINE_ACTIVATED: "mine-activated",
    MINE_COUNTDOWN: "mine-countdown",
    MINE_EXPLOSION: "mine-explosion"
});

export const SOUND_URLS = new Map([
    [SOUND_IDS.UI_BUTTON, uiButtonSoundUrl],
    [SOUND_IDS.KEY_PICKUP, keyPickupSoundUrl],
    [SOUND_IDS.ESCAPE, escapeSoundUrl],
    [SOUND_IDS.ROLLER_DESTROYED, rollerDestroyedSoundUrl],
    [SOUND_IDS.VICTORY, victorySoundUrl],
    [SOUND_IDS.DEFEAT, defeatSoundUrl],
    [SOUND_IDS.MINE_ACTIVATED, mineActivateSoundUrl],
    [SOUND_IDS.MINE_COUNTDOWN, mineCountdownSoundUrl],
    [SOUND_IDS.MINE_EXPLOSION, mineExplosionSoundUrl]
]);
