<template>
    <div id="introContainer">
        <div class="intro-content">
            <div class="settings-row">
                <div
                    class="letter-col"
                    role="radiogroup"
                    :aria-label="$t('options.letterMode')"
                >
                    <input
                        type="radio"
                        name="letterMode"
                        id="letterMode_off"
                        class="btn-merge-checkbox visually-hidden"
                        value=""
                        :checked="letterMode == null || letterMode == ''"
                        @change="setLetterMode('')"
                    />
                    <label class="btn" for="letterMode_off">Aa</label>
                    <input
                        type="radio"
                        name="letterMode"
                        id="letterMode_upper"
                        class="btn-merge-checkbox visually-hidden"
                        value="upper"
                        :checked="letterMode == 'upper'"
                        @change="setLetterMode('upper')"
                    />
                    <label class="btn" for="letterMode_upper">A</label>
                    <input
                        type="radio"
                        name="letterMode"
                        id="letterMode_lower"
                        class="btn-merge-checkbox visually-hidden"
                        value="lower"
                        :checked="letterMode == 'lower'"
                        @change="setLetterMode('lower')"
                    />
                    <label class="btn" for="letterMode_lower">a</label>
                </div>

                <input
                    type="checkbox"
                    id="animations"
                    class="btn-merge-checkbox visually-hidden"
                    :checked="animations !== 'off'"
                    @change="
                        setAnimations(animations !== 'off' ? 'off' : '')
                    "
                />
                <label class="btn animations-toggle" for="animations">{{
                    $t("options.animations")
                }}</label>
            </div>

            <select
                v-model="lang"
                :aria-label="$t('options.language')"
            >
                <option value="da">Danish</option>
                <option value="en">English</option>
            </select>

            <div class="start-buttons-row">
                <RouterLink
                    :to="{
                        name: 'start-game',
                        params: { locale: lang, mode: 'random' },
                        query: $route.query,
                    }"
                    custom
                    v-slot="{ href, navigate }"
                >
                    <a
                        class="btn start-button"
                        :href="href"
                        @click="navigate"
                        >{{ $t("nav.startRandom") }}</a
                    >
                </RouterLink>
                <RouterLink
                    :to="{
                        name: 'start-game',
                        params: { locale: lang, mode: 'alphabetical' },
                        query: $route.query,
                    }"
                    custom
                    v-slot="{ href, navigate }"
                >
                    <a
                        class="btn start-button"
                        :href="href"
                        @click="navigate"
                        >{{ $t("nav.startAlphabetical") }}</a
                    >
                </RouterLink>
                <button
                    type="button"
                    class="btn start-button"
                    @click="startCustom()"
                >
                    {{ $t("nav.startCustom") }}
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "sass:color";

#introContainer {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    font-family: sans-serif;
    padding: 1rem calc(1rem + env(safe-area-inset-right))
        calc(1rem + env(safe-area-inset-bottom))
        calc(1rem + env(safe-area-inset-left));
}

.intro-content {
    display: flex;
    flex-direction: column;
    gap: clamp(0.75rem, 2vmin, 1.25rem);
    width: 100%;
    max-width: 52rem;
    margin-block: auto;
    align-self: center;
}

select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0.65rem 0.75rem;
    border-radius: 0.5rem;
    font-family: inherit;
    font-size: 1rem;
    line-height: 1.2;
    touch-action: manipulation;
}

$btn-color-light: #00ff00;
$btn-color-dark: #00ff00;

.btn {
    min-width: 0;
    min-height: 2.75rem;
    width: 100%;
    padding: clamp(0.75rem, 2vmin, 1.25rem) clamp(0.75rem, 2.5vmin, 1.5rem);
    border: none;
    border-radius: clamp(12px, 2vmin, 25px);
    background: light-dark($btn-color-light, $btn-color-dark);
    color: #000;
    font-family: inherit;
    font-size: clamp(1rem, 3.5vmin, 1.75rem);
    line-height: 1.2;
    cursor: pointer;
    text-decoration: none;
    text-align: center;
    display: flex;
    justify-content: center;
    align-items: center;
    white-space: normal;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
}

.start-button {
    padding: clamp(1rem, 4.5vmin, 1.75rem) 1rem;
    font-size: clamp(1.125rem, 4.5vmin, 2rem);
}

.start-buttons-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
}

@media (max-width: 480px) {
    .start-buttons-row {
        grid-template-columns: minmax(0, 1fr);
    }
}

.settings-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: stretch;
}

.letter-col {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
    flex: 1 1 15rem;
    min-width: 0;
}

.animations-toggle {
    flex: 1 1 10rem;
    width: auto;
}

.btn-merge-checkbox:not(:checked) + .btn {
    background: light-dark(
        color.scale($btn-color-light, $lightness: 55%),
        color.scale($btn-color-dark, $lightness: -55%)
    );
}

.btn-merge-checkbox:focus-visible + .btn {
    outline: 3px solid var(--focus-ring);
    outline-offset: 3px;
}

@media (hover: hover) and (pointer: fine) {
    .btn:hover {
        filter: brightness(1.06);
    }
}
</style>

<script setup lang="ts">
import { Configuration } from "@/Configuration";
import { useI18n } from "vue-i18n";
import { RouterLink, useRouter } from "vue-router";
import { ref } from "vue";

defineProps<Configuration>();

const router = useRouter();

function setLetterMode(mode: string) {
    router.replace({
        query: {
            ...router.currentRoute.value.query,
            letterMode: mode || undefined,
        },
    });
}

function setAnimations(mode: string) {
    router.replace({
        query: {
            ...router.currentRoute.value.query,
            animations: mode || undefined,
        },
    });
}

const i18n = useI18n();

const lang = ref<"da" | "en">("da");

function startCustom() {
    const word = prompt(i18n.t("prompts.enterCustomWord") as string);
    if (!word) {
        return;
    }
    router.push({
        name: "start-game",
        params: { locale: lang.value, mode: "word" },
        query: {
            ...router.currentRoute.value.query,
            customWord: word,
        },
    });
}
</script>
