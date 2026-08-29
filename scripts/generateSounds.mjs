import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SAMPLE_RATE = 48_000;
const OUTPUT_DIRECTORY = fileURLToPath(
    new URL("../src/assets/audio/", import.meta.url)
);

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function createSound(duration) {
    return new Float64Array(Math.ceil(duration * SAMPLE_RATE));
}

function envelope(time, duration, attack = 0.01, release = 0.08) {
    const attackGain = attack === 0 ? 1 : clamp(time / attack, 0, 1);
    const releaseGain = release === 0
        ? 1
        : clamp((duration - time) / release, 0, 1);

    return Math.min(attackGain, releaseGain);
}

function waveform(type, phase) {
    const cycle = phase / (Math.PI * 2);

    switch (type) {
    case "triangle":
        return 2 * Math.abs(2 * (cycle - Math.floor(cycle + 0.5))) - 1;
    case "square":
        return Math.sin(phase) >= 0 ? 1 : -1;
    case "saw":
        return 2 * (cycle - Math.floor(cycle + 0.5));
    default:
        return Math.sin(phase);
    }
}

function addTone(samples, {
    start = 0,
    duration,
    frequency,
    endFrequency = frequency,
    amplitude = 0.2,
    type = "sine",
    attack = 0.008,
    release = 0.08,
    tremoloFrequency = 0,
    endTremoloFrequency = tremoloFrequency,
    tremoloDepth = 0
}) {
    const startSample = Math.floor(start * SAMPLE_RATE);
    const sampleCount = Math.floor(duration * SAMPLE_RATE);

    for (let index = 0; index < sampleCount; index++) {
        const outputIndex = startSample + index;

        if (outputIndex >= samples.length) {
            break;
        }

        const time = index / SAMPLE_RATE;
        const progress = time / duration;
        const phase = Math.PI * 2 * (
            frequency * time +
            0.5 * (endFrequency - frequency) * time * progress
        );

        const tremoloRate =
            tremoloFrequency +
            (endTremoloFrequency - tremoloFrequency) * progress;

        const tremolo = tremoloDepth === 0
            ? 1
            : 1 - tremoloDepth * 0.5 +
                Math.sin(Math.PI * 2 * tremoloRate * time) * tremoloDepth * 0.5;

        samples[outputIndex] +=
            waveform(type, phase) *
            amplitude *
            envelope(time, duration, attack, release) *
            tremolo;
    }
}

function createRandom(seed) {
    let state = seed >>> 0;

    return () => {
        state = (state * 1_664_525 + 1_013_904_223) >>> 0;
        return state / 4_294_967_296;
    };
}

function addNoise(samples, {
    start = 0,
    duration,
    amplitude = 0.1,
    attack = 0,
    release = 0.2,
    lowPass = 1,
    highPass = 0,
    seed = 1
}) {
    const random = createRandom(seed);
    const startSample = Math.floor(start * SAMPLE_RATE);
    const sampleCount = Math.floor(duration * SAMPLE_RATE);
    let lowState = 0;
    let previousLowState = 0;

    for (let index = 0; index < sampleCount; index++) {
        const outputIndex = startSample + index;

        if (outputIndex >= samples.length) {
            break;
        }

        const time = index / SAMPLE_RATE;
        const white = random() * 2 - 1;
        lowState += lowPass * (white - lowState);

        const low = lowState;
        const high = lowState - previousLowState;
        previousLowState = lowState;

        const coloredNoise = low * (1 - highPass) + high * highPass;

        samples[outputIndex] +=
            coloredNoise *
            amplitude *
            envelope(time, duration, attack, release);
    }
}

function addSystemClick(samples, start, frequency, amplitude = 0.18) {
    addTone(samples, {
        start,
        duration: 0.055,
        frequency,
        endFrequency: frequency * 1.22,
        amplitude,
        type: "square",
        attack: 0.001,
        release: 0.045
    });

    addNoise(samples, {
        start,
        duration: 0.035,
        amplitude: amplitude * 0.24,
        release: 0.03,
        lowPass: 0.42,
        highPass: 0.82,
        seed: Math.round(start * 10_000 + frequency)
    });
}

function finalize(samples, drive = 1.08) {
    let peak = 0;

    for (let index = 0; index < samples.length; index++) {
        samples[index] = Math.tanh(samples[index] * drive) / Math.tanh(drive);
        peak = Math.max(peak, Math.abs(samples[index]));
    }

    const gain = peak === 0 ? 1 : Math.min(0.92 / peak, 1.3);

    for (let index = 0; index < samples.length; index++) {
        samples[index] *= gain;
    }

    return samples;
}

function encodeWav(samples) {
    const bytesPerSample = 2;
    const dataSize = samples.length * bytesPerSample;
    const buffer = Buffer.alloc(44 + dataSize);

    buffer.write("RIFF", 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write("WAVE", 8);
    buffer.write("fmt ", 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(SAMPLE_RATE, 24);
    buffer.writeUInt32LE(SAMPLE_RATE * bytesPerSample, 28);
    buffer.writeUInt16LE(bytesPerSample, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write("data", 36);
    buffer.writeUInt32LE(dataSize, 40);

    for (let index = 0; index < samples.length; index++) {
        const sample = clamp(samples[index], -1, 1);
        const integer = sample < 0
            ? Math.round(sample * 32_768)
            : Math.round(sample * 32_767);

        buffer.writeInt16LE(integer, 44 + index * bytesPerSample);
    }

    return buffer;
}

function createUiButtonSound() {
    const sound = createSound(0.22);

    addTone(sound, {
        duration: 0.11,
        frequency: 720,
        endFrequency: 1_060,
        amplitude: 0.24,
        type: "triangle",
        release: 0.08
    });
    addTone(sound, {
        start: 0.025,
        duration: 0.14,
        frequency: 1_440,
        endFrequency: 1_180,
        amplitude: 0.1,
        release: 0.1
    });
    addSystemClick(sound, 0, 1_900, 0.09);

    return finalize(sound);
}

function createKeyPickupSound() {
    const sound = createSound(0.58);
    const notes = [620, 930, 1_260, 1_680];

    notes.forEach((frequency, index) => {
        addTone(sound, {
            start: index * 0.075,
            duration: 0.25,
            frequency,
            endFrequency: frequency * 1.08,
            amplitude: 0.16 - index * 0.018,
            type: index % 2 === 0 ? "triangle" : "sine",
            attack: 0.006,
            release: 0.16
        });
    });
    addNoise(sound, {
        start: 0.04,
        duration: 0.3,
        amplitude: 0.035,
        release: 0.26,
        lowPass: 0.5,
        highPass: 0.9,
        seed: 41
    });

    return finalize(sound);
}

function createEscapeSound() {
    const sound = createSound(1.8);
    const escapeStart = 0.864;

    addTone(sound, {
        duration: escapeStart,
        frequency: 108,
        endFrequency: 214,
        amplitude: 0.11,
        type: "triangle",
        attack: 0.035,
        release: 0.12,
        tremoloFrequency: 9,
        endTremoloFrequency: 28,
        tremoloDepth: 0.82
    });
    addTone(sound, {
        start: 0.02,
        duration: escapeStart - 0.02,
        frequency: 236,
        endFrequency: 418,
        amplitude: 0.065,
        type: "sine",
        attack: 0.02,
        release: 0.1,
        tremoloFrequency: 12,
        endTremoloFrequency: 34,
        tremoloDepth: 0.72
    });

    [0.1, 0.24, 0.36, 0.47, 0.57, 0.66, 0.74, 0.81].forEach(
        (start, index) => addSystemClick(sound, start, 710 + index * 68, 0.085)
    );

    [480, 720, 960].forEach((frequency, index) => {
        addTone(sound, {
            start: escapeStart + index * 0.018,
            duration: 0.78,
            frequency,
            endFrequency: frequency * 0.985,
            amplitude: 0.14 - index * 0.025,
            type: "sine",
            attack: 0.008,
            release: 0.66
        });
    });

    addTone(sound, {
        start: escapeStart,
        duration: 0.24,
        frequency: 1_820,
        endFrequency: 820,
        amplitude: 0.075,
        type: "triangle",
        attack: 0.002,
        release: 0.21
    });

    addTone(sound, {
        start: escapeStart,
        duration: 0.86,
        frequency: 238,
        endFrequency: 106,
        amplitude: 0.055,
        type: "sine",
        attack: 0.004,
        release: 0.76
    });

    return finalize(sound, 1.2);
}

function createMineActivateSound() {
    const sound = createSound(0.64);

    addSystemClick(sound, 0, 2_180, 0.12);

    [0.055, 0.31].forEach((start, index) => {
        addTone(sound, {
            start,
            duration: 0.17,
            frequency: 610 + index * 90,
            endFrequency: 610 + index * 90,
            amplitude: 0.2,
            type: "sine",
            attack: 0.003,
            release: 0.12
        });
        addTone(sound, {
            start,
            duration: 0.14,
            frequency: 1_220 + index * 180,
            endFrequency: 1_220 + index * 180,
            amplitude: 0.07,
            type: "triangle",
            attack: 0.002,
            release: 0.1
        });
    });

    addTone(sound, {
        start: 0.31,
        duration: 0.3,
        frequency: 176,
        endFrequency: 132,
        amplitude: 0.075,
        type: "sine",
        attack: 0.004,
        release: 0.25
    });

    return finalize(sound, 1.18);
}

function createMineCountdownSound() {
    const sound = createSound(0.16);

    addTone(sound, {
        duration: 0.125,
        frequency: 940,
        endFrequency: 940,
        amplitude: 0.24,
        type: "sine",
        attack: 0.002,
        release: 0.09
    });
    addTone(sound, {
        duration: 0.105,
        frequency: 1_880,
        endFrequency: 1_880,
        amplitude: 0.06,
        type: "triangle",
        attack: 0.001,
        release: 0.08
    });
    addSystemClick(sound, 0, 2_700, 0.045);

    return finalize(sound);
}

function createMineExplosionSound() {
    const sound = createSound(1.28);

    addNoise(sound, {
        duration: 1.14,
        amplitude: 0.78,
        attack: 0.001,
        release: 1.06,
        lowPass: 0.036,
        highPass: 0.04,
        seed: 803
    });
    addNoise(sound, {
        duration: 0.27,
        amplitude: 0.5,
        attack: 0,
        release: 0.25,
        lowPass: 0.62,
        highPass: 0.94,
        seed: 804
    });
    addTone(sound, {
        duration: 1.08,
        frequency: 76,
        endFrequency: 29,
        amplitude: 0.62,
        type: "sine",
        attack: 0.002,
        release: 0.98
    });
    addTone(sound, {
        duration: 0.16,
        frequency: 2_400,
        endFrequency: 720,
        amplitude: 0.11,
        type: "triangle",
        release: 0.14
    });

    [0, 0.026, 0.074, 0.138].forEach((start, index) => {
        addSystemClick(sound, start, 2_900 - index * 330, 0.16 - index * 0.02);
    });

    return finalize(sound, 1.45);
}

function createRollerDestroyedSound() {
    const sound = createSound(0.88);

    addTone(sound, {
        duration: 0.75,
        frequency: 1_080,
        endFrequency: 82,
        amplitude: 0.18,
        type: "triangle",
        attack: 0.002,
        release: 0.44,
        tremoloFrequency: 23,
        endTremoloFrequency: 5,
        tremoloDepth: 0.88
    });
    addTone(sound, {
        duration: 0.64,
        frequency: 118,
        endFrequency: 43,
        amplitude: 0.32,
        type: "sine",
        attack: 0.001,
        release: 0.55
    });
    addNoise(sound, {
        duration: 0.72,
        amplitude: 0.2,
        release: 0.66,
        lowPass: 0.24,
        highPass: 0.68,
        seed: 901
    });

    [0, 0.038, 0.11, 0.19, 0.34, 0.49].forEach((start, index) => {
        addSystemClick(
            sound,
            start,
            3_100 - index * 360,
            index < 2 ? 0.15 : 0.085
        );
    });

    addTone(sound, {
        start: 0.42,
        duration: 0.36,
        frequency: 310,
        endFrequency: 56,
        amplitude: 0.09,
        type: "sine",
        attack: 0.002,
        release: 0.3
    });

    return finalize(sound, 1.3);
}

function createVictorySound() {
    const sound = createSound(1.42);
    const notes = [440, 554.37, 659.25, 880];

    notes.forEach((frequency, index) => {
        addTone(sound, {
            start: index * 0.2,
            duration: index === notes.length - 1 ? 0.7 : 0.35,
            frequency,
            endFrequency: frequency * 1.015,
            amplitude: index === notes.length - 1 ? 0.16 : 0.13,
            type: "triangle",
            attack: 0.012,
            release: index === notes.length - 1 ? 0.52 : 0.22
        });
        addTone(sound, {
            start: index * 0.2,
            duration: index === notes.length - 1 ? 0.68 : 0.3,
            frequency: frequency * 2,
            endFrequency: frequency * 2.01,
            amplitude: 0.035,
            release: index === notes.length - 1 ? 0.5 : 0.2
        });
    });

    return finalize(sound);
}

function createDefeatSound() {
    const sound = createSound(1.48);
    const notes = [430, 310, 218, 154];

    notes.forEach((frequency, index) => {
        addTone(sound, {
            start: index * 0.21,
            duration: index === notes.length - 1 ? 0.72 : 0.36,
            frequency,
            endFrequency: frequency * 0.92,
            amplitude: 0.16,
            type: "triangle",
            attack: 0.012,
            release: index === notes.length - 1 ? 0.58 : 0.25,
            tremoloFrequency: index === notes.length - 1 ? 6 : 0,
            tremoloDepth: index === notes.length - 1 ? 0.3 : 0
        });
    });
    addNoise(sound, {
        start: 0.42,
        duration: 0.8,
        amplitude: 0.035,
        release: 0.7,
        lowPass: 0.12,
        highPass: 0.3,
        seed: 1_204
    });

    return finalize(sound);
}

const sounds = new Map([
    ["ui-button.wav", createUiButtonSound()],
    ["key-pickup.wav", createKeyPickupSound()],
    ["escape.wav", createEscapeSound()],
    ["mine-activate.wav", createMineActivateSound()],
    ["mine-countdown.wav", createMineCountdownSound()],
    ["mine-explosion.wav", createMineExplosionSound()],
    ["roller-destroyed.wav", createRollerDestroyedSound()],
    ["victory.wav", createVictorySound()],
    ["defeat.wav", createDefeatSound()]
]);

await mkdir(OUTPUT_DIRECTORY, { recursive: true });

for (const [filename, samples] of sounds) {
    const outputPath = path.join(OUTPUT_DIRECTORY, filename);
    await writeFile(outputPath, encodeWav(samples));

    console.log(
        `${filename}: ${(samples.length / SAMPLE_RATE).toFixed(2)}s`
    );
}
