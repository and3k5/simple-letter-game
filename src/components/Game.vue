<template>
    <Teleport to="body">
        <canvas id="fx-canvas" ref="fxCanvas" aria-hidden="true"></canvas>
    </Teleport>
    <div
        id="letterContainer"
        :class="{ wrong: wrongIndicator, correct: correctIndicator }"
        @click="handleGameTap"
    >
        <div class="letter-display">
            <template v-if="letterMode != 'lower'">
                {{ letter?.toUpperCase() }}
            </template>
            <template v-if="letterMode != 'upper'">
                {{ letter?.toLowerCase() }}
            </template>
        </div>
        <div class="timing-row" v-if="timing != null">
            {{ Math.round(timing) }} ms
        </div>
    </div>
    <div class="game-controls">
        <button
            type="button"
            class="repeat-sound-button"
            @click="handleRepeatSound"
        >
            <span aria-hidden="true">🔊</span>
            <span>{{ t("nav.repeatSound") }}</span>
        </button>
    </div>
    <input
        type="text"
        class="game-keyboard-input"
        :aria-label="t('game.typeLetter')"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        tabindex="-1"
        ref="virtKeybElem"
        @input="handleTextInput"
        @compositionstart="handleCompositionStart"
        @compositionend="handleCompositionEnd"
    />
</template>

<style lang="css" scoped>
#letterContainer {
    container-type: size;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    justify-content: center;
    align-items: center;
    gap: 0.25rem;
    padding: 0.5rem calc(1rem + env(safe-area-inset-right)) 0
        calc(1rem + env(safe-area-inset-left));
    font-family: sans-serif;
    overflow: hidden;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
}

.letter-display {
    font-size: clamp(2rem, 40vmin, 24rem);
    font-size: clamp(2rem, 58cqmin, 24rem);
    line-height: 1;
    white-space: nowrap;
}

.wrong {
    color: rgb(199, 36, 36);
}

.correct {
    color: rgb(34, 202, 70);
}

#fx-canvas {
    position: fixed;
    top: var(--app-top, 0px);
    left: 0;
    pointer-events: none;
    z-index: 10;
}

.timing-row {
    font-size: 0.9375rem;
    line-height: 1.2;
    white-space: nowrap;
}

@container (max-height: 8rem) {
    .timing-row {
        display: none;
    }
}

.game-controls {
    flex: 0 0 auto;
    display: flex;
    justify-content: center;
    padding: 0.5rem calc(1rem + env(safe-area-inset-right))
        calc(0.75rem + env(safe-area-inset-bottom))
        calc(1rem + env(safe-area-inset-left));
}

.repeat-sound-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0.5rem 1.25rem;
    border: none;
    border-radius: 999px;
    background: var(--fg);
    color: var(--bg);
    font-family: inherit;
    font-size: 1rem;
    line-height: 1.2;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
}

.game-keyboard-input {
    position: fixed;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: 0;
    border: 0;
    opacity: 0;
    background: transparent;
    color: transparent;
    caret-color: transparent;
    font-size: 16px;
    pointer-events: none;
}
</style>

<script setup lang="ts">
import { LetterItem } from "@/locales/LetterItem";
import { LocaleKey } from "@/locales/LocaleKey";
import { useI18n } from "vue-i18n";
import { useAlphabet, useEffectState, useVolume } from "@/store";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import {
    wrongAudio,
    partyAudio,
    correctAudio,
    fartAudio,
    createOmNomAudio,
    catOpen,
    catClosed,
    noiceAudio,
} from "../resources";
import { confetti } from "@tsparticles/confetti";
import { type HookHelper } from "@/utils/hook-helper";
import { Configuration } from "@/Configuration";
import { createExitGameRoute } from "@/navigation/exitGame";

const props = defineProps<
    {
        locale: LocaleKey;
        letter: string;
        hook?: HookHelper | undefined;
        currentIndex?: number | undefined;
    } & Configuration
>();

const alphabet = useAlphabet();
const { t } = useI18n();

watch(
    () => props.locale,
    (localeKey) => {
        alphabet.setAlphabet(localeKey);
    },
    {
        immediate: true,
    },
);

const currentLetter = ref<LetterItem>();
const router = useRouter();
const correctIndicator = ref(false);
const wrongIndicator = ref(false);
const virtKeybElem = ref<HTMLInputElement>();

const letterAudio = new Audio();
let pendingLetterPlay = false;
let letterLoadId = 0;
let composing = false;
let effectsUnlocked = false;

const startTime = ref<number>(performance.now());
const volume = useVolume();

function isNotAllowedError(error: unknown) {
    return error instanceof Error && error.name === "NotAllowedError";
}

function isAbortError(error: unknown) {
    return error instanceof Error && error.name === "AbortError";
}

function playMedia(audio: HTMLAudioElement) {
    audio.play().catch((error) => {
        if (!isAbortError(error) && !isNotAllowedError(error)) {
            console.error(error);
        }
    });
}

function playLetterSound(restart = false) {
    if (!letterAudio.src) return;
    pendingLetterPlay = false;
    if (restart && !letterAudio.paused) {
        letterAudio.currentTime = 0;
        return;
    }
    letterAudio.play().catch((error) => {
        if (isNotAllowedError(error)) {
            pendingLetterPlay = true;
        } else if (!isAbortError(error)) {
            console.error(error);
        }
    });
}

const deferredEffects = [partyAudio, noiceAudio, fartAudio];

function unlockEffects() {
    if (effectsUnlocked) return;
    effectsUnlocked = true;
    for (const audio of deferredEffects) {
        if (!audio.paused) continue;
        audio.muted = true;
        audio.play().then(
            () => {
                if (!audio.muted) return;
                audio.pause();
                audio.currentTime = 0;
                audio.muted = false;
            },
            () => {
                audio.muted = false;
            },
        );
    }
}

function handleGameGesture() {
    unlockEffects();
    if (pendingLetterPlay) playLetterSound();
}

function repeatLetterSound() {
    unlockEffects();
    playLetterSound(true);
}

watch(
    () => volume.volume,
    (newValue) => {
        letterAudio.volume = newValue;
    },
    {
        immediate: true,
    },
);

watch(
    () => ({ letter: props.letter, index: props.currentIndex }),
    async ({ letter }) => {
        currentLetter.value = alphabet.getLetterItem(letter);
        startTime.value = performance.now();

        const loadId = ++letterLoadId;
        pendingLetterPlay = false;
        letterAudio.pause();
        letterAudio.removeAttribute("src");

        try {
            const file = await currentLetter.value.getFile();
            if (loadId !== letterLoadId) return;
            letterAudio.src = file;
            playLetterSound();
        } catch (e) {
            console.error(e);
        }
    },
    {
        immediate: true,
    },
);

const unloadController = new AbortController();

onBeforeUnmount(() => {
    letterLoadId++;
    unloadController.abort();
    letterAudio.pause();
    letterAudio.removeAttribute("src");
    if (document.activeElement === virtKeybElem.value) {
        virtKeybElem.value?.blur();
    }
});

const images = [catOpen, catClosed].map((x) => {
    const img = new Image();
    img.src = x;
    return img;
});

async function wait(n: number) {
    return new Promise((resolve) => setTimeout(resolve, n));
}

const emit = defineEmits<{
    (e: "guessed-letter"): void;
}>();

const fxState = useEffectState();

async function playAndWait(audio: HTMLAudioElement) {
    audio.muted = false;
    audio.volume = volume.volume;
    if (!audio.paused) {
        audio.currentTime = 0;
    } else {
        playMedia(audio);
    }
    const duration = audio.duration * 1000;
    await wait(duration);
}

const timing = ref<number | undefined>(undefined);
const timingClearTimeout = ref<number | undefined>();

async function handleCorrectLetter() {
    props.hook?.set("handle correct letter");
    emit("guessed-letter");
    const stamp = performance.now();
    const time = stamp - startTime.value;

    if (time < 2000) {
        timing.value = time;
        if (timingClearTimeout.value) {
            clearTimeout(timingClearTimeout.value);
        }
        timingClearTimeout.value = setTimeout(
            () => (timing.value = undefined),
            5000,
        );
    } else {
        if (timingClearTimeout.value) {
            clearTimeout(timingClearTimeout.value);
        }
        timing.value = undefined;
    }
    if (props.animations !== "off") {
        const waitPromise = playAndWait(correctAudio);
        correctIndicator.value = true;
        await waitPromise;
        if (unloadController.signal.aborted) return;

        switch (fxState.counter++ % 3) {
            case 0:
                {
                    confetti({
                        particleCount: 200,
                        spread: 180,
                        origin: { y: 0.6 },
                    });

                    await playAndWait(partyAudio);
                    await playAndWait(noiceAudio);
                    await wait(500);
                }
                break;
            case 1:
                {
                    confetti({
                        particleCount: 200,
                        spread: 90,
                        angle: 0,
                        startVelocity: 105,
                        origin: { x: 0 },
                        shapes: ["emoji"],
                        shapeOptions: {
                            emoji: {
                                value: ["💨", "💩", "🧻"],
                            },
                        },
                    });

                    await playAndWait(fartAudio);
                    await playAndWait(noiceAudio);
                    await wait(500);
                }
                break;
            case 2:
                {
                    const omnomAudio = createOmNomAudio();
                    omnomAudio.volume = volume.volume;
                    if (!omnomAudio.paused) {
                        omnomAudio.currentTime = 0;
                    } else {
                        playMedia(omnomAudio);
                    }

                    // Render alternating images across the screen of fxCanvas
                    const ctx = fxCanvas.value?.getContext("2d");

                    const imagesWidth = Math.max(...images.map((x) => x.width));

                    const mostLeft = 0 - imagesWidth;
                    const mostRight = canvasSize.width + 20;
                    let x = mostLeft;

                    const audioContext = new AudioContext();
                    const audioPanNode = audioContext.createStereoPanner();
                    const source =
                        audioContext.createMediaElementSource(omnomAudio);
                    source.connect(audioPanNode);
                    audioPanNode.connect(audioContext.destination);
                    audioPanNode.pan.value = -1;

                    const ctrl = new AbortController();
                    const runPromise = new Promise<void>((resolve) => {
                        ctrl.signal.addEventListener("abort", () => {
                            resolve();
                        });
                    });

                    function drawImage(n: number) {
                        const currentImageIndex =
                            Math.ceil(n / 100) % images.length;
                        if (!fxCanvas.value || !ctx) {
                            omnomAudio.pause();
                            ctrl.abort();
                            return;
                        }
                        ctx.clearRect(
                            0,
                            0,
                            canvasSize.width,
                            canvasSize.height,
                        );
                        const img = images[currentImageIndex];
                        ctx.drawImage(
                            img,
                            x,
                            canvasSize.height - img.height,
                        );
                        x += 15; // Move the image to the right
                        const progress =
                            (x - mostLeft) / (mostRight - mostLeft);
                        audioPanNode.pan.value = progress * 2 - 1;
                        if (x < mostRight) {
                            requestAnimationFrame(drawImage);
                        } else {
                            omnomAudio.pause();
                            ctrl.abort();
                        }
                    }

                    requestAnimationFrame(drawImage);
                    await runPromise;
                    await audioContext.close();
                }
                break;
        }

        correctIndicator.value = false;
    }

    if (unloadController.signal.aborted) return;

    await router.replace({
        name: "next",
        params: {
            locale: props.locale,
        },
        query: router.currentRoute.value.query,
    });
}

async function handleWrongLetter() {
    props.hook?.set("handle wrong letter");
    wrongAudio.volume = volume.volume;
    if (!wrongAudio.paused) {
        wrongAudio.currentTime = 0;
    } else {
        playMedia(wrongAudio);
    }

    const duration = wrongAudio.duration * 1000;
    const waitingPromise = wait(duration);

    wrongIndicator.value = true;
    await wait(100);
    wrongIndicator.value = false;
    await wait(100);
    wrongIndicator.value = true;
    await wait(100);
    wrongIndicator.value = false;

    await waitingPromise;
}

const effectLock = ref(false);
const wrongLock = ref(false);

async function submitCharacter(character: string) {
    if (character === " ") {
        repeatLetterSound();
        return;
    }
    const activeLetter = currentLetter.value;
    if (!activeLetter) return;

    if (character.toLowerCase() === activeLetter.letter.toLowerCase()) {
        if (effectLock.value) return;
        effectLock.value = true;
        try {
            await handleCorrectLetter();
        } finally {
            effectLock.value = false;
        }
    } else if (alphabet.containsLetter(character)) {
        if (wrongLock.value) return;
        wrongLock.value = true;
        try {
            await handleWrongLetter();
        } finally {
            wrongLock.value = false;
        }
    }
}

function consumeInputValue() {
    const elem = virtKeybElem.value;
    if (!elem) return;
    const text = elem.value;
    elem.value = "";
    for (const character of text) {
        void submitCharacter(character);
    }
}

function handleTextInput(event: Event) {
    handleGameGesture();
    if (composing || (event as InputEvent).isComposing) return;
    consumeInputValue();
}

function handleCompositionStart() {
    composing = true;
}

function handleCompositionEnd() {
    composing = false;
    handleGameGesture();
    consumeInputValue();
}

function isInteractiveTarget(target: EventTarget | null) {
    return (
        target instanceof HTMLElement &&
        target !== virtKeybElem.value &&
        target.closest("a, button, input, select, textarea") !== null
    );
}

window.addEventListener(
    "keydown",
    (ev) => {
        props.hook?.set("keydown:" + ev.key);

        if (ev.isComposing) return;

        if (ev.key === "Escape") {
            if (!ev.repeat) {
                router.push(createExitGameRoute(router.currentRoute.value));
            }
            return;
        }

        if (ev.ctrlKey || ev.altKey || ev.metaKey) return;

        if (ev.key === " ") {
            if (isInteractiveTarget(ev.target)) return;
            ev.preventDefault();
            if (!ev.repeat) repeatLetterSound();
            return;
        }

        if (document.activeElement === virtKeybElem.value) {
            if (ev.repeat && ev.key.length === 1) ev.preventDefault();
            return;
        }

        if (ev.key.length !== 1) return;
        ev.preventDefault();
        if (ev.repeat) return;
        handleGameGesture();
        void submitCharacter(ev.key);
    },
    {
        passive: false,
        signal: unloadController.signal,
    },
);

function focusKeyboard() {
    const elem = virtKeybElem.value;
    if (!elem || document.activeElement === elem) return;
    elem.focus({ preventScroll: true });
}

function handleGameTap() {
    handleGameGesture();
    focusKeyboard();
}

function handleRepeatSound() {
    repeatLetterSound();
    focusKeyboard();
}

const fxCanvas = ref<HTMLCanvasElement>();
const canvasSize = { width: 1, height: 1 };

function resizeCanvas() {
    const viewport = window.visualViewport;
    const width = Math.max(
        1,
        Math.round(viewport?.width ?? window.innerWidth),
    );
    const height = Math.max(
        1,
        Math.round(viewport?.height ?? window.innerHeight),
    );
    canvasSize.width = width;
    canvasSize.height = height;
    if (!fxCanvas.value) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.value.width = Math.round(width * ratio);
    fxCanvas.value.height = Math.round(height * ratio);
    fxCanvas.value.style.width = `${width}px`;
    fxCanvas.value.style.height = `${height}px`;
    const ctx = fxCanvas.value.getContext("2d");
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
}

props.hook?.set("created");

onMounted(() => {
    props.hook?.set("mounted");
    resizeCanvas();
    focusKeyboard();
});

window.addEventListener("resize", resizeCanvas, {
    passive: true,
    signal: unloadController.signal,
});

window.visualViewport?.addEventListener("resize", resizeCanvas, {
    passive: true,
    signal: unloadController.signal,
});
</script>
