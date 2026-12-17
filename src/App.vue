<template>
    <header class="nav-header">
        <h1>{{ $t("general.title") }}</h1>

        <div class="nav-controls">
            <label class="sound-toggle" for="sound-toggle">
                <input
                    type="checkbox"
                    id="sound-toggle"
                    :checked="volume.volume > 0.5"
                    @click="
                        () =>
                            (volume.volume = volume.volume > 0.5 ? 0 : 1)
                    "
                />
                <span>{{ $t("options.sound") }}</span>
            </label>
            <input
                type="checkbox"
                id="dark-mode-toggle"
                class="visually-hidden"
                v-model="darkMode"
                :aria-label="$t('options.darkMode')"
            />
            <label
                class="visual-dark-mode-toggle"
                for="dark-mode-toggle"
                aria-hidden="true"
            >
                <span class="dot">
                    <img
                        src="/src/resources/sun.png"
                        alt=""
                        class="sun-icon"
                        style="transform: scale(1.3)"
                    />
                    <img
                        src="/src/resources/moon.png"
                        alt=""
                        class="moon-icon"
                    />
                </span>
            </label>
            <RouterLink
                custom
                :to="createExitGameRoute($route)"
                class="back-button"
                v-slot="{ href, navigate }"
            >
                <a
                    class="back-button"
                    :href="exitDisabled ? undefined : href"
                    @click="
                        exitDisabled ? $event.preventDefault() : navigate($event)
                    "
                    :aria-disabled="exitDisabled ? 'true' : undefined"
                    :tabindex="exitDisabled ? -1 : undefined"
                >
                    {{ $t("nav.exitGame") }}
                </a>
            </RouterLink>
        </div>
    </header>
    <RouterView></RouterView>
</template>

<style scoped lang="scss">
@use "sass:color";
@use "variables" as *;

.nav-header {
    background-color: var(--topbar-bg);
    padding: calc(0.5rem + env(safe-area-inset-top))
        calc(0.75rem + env(safe-area-inset-right)) 0.5rem
        calc(0.75rem + env(safe-area-inset-left));
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem 0.75rem;
    color: var(--topbar-fg);
    box-shadow: 0 2px 4px var(--shadow-color);
    flex: 0 0 auto;
}

h1 {
    margin: 0;
    font-size: clamp(1.125rem, 4.5vw, 1.5rem);
    line-height: 1.2;
    flex: 1 1 8rem;
    min-width: 0;
}

.nav-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
}

.sound-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    padding: 0 0.5rem;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
    white-space: nowrap;
}

.sound-toggle input {
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    accent-color: #00a000;
    cursor: pointer;
    touch-action: manipulation;
}

.back-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.75rem;
    background-color: var(--topbar-fg);
    color: var(--topbar-bg);
    padding: 0.5rem 0.875rem;
    border-radius: 4px;
    text-decoration: none;
    font-weight: bold;
    line-height: 1.2;
    white-space: nowrap;
    touch-action: manipulation;
    transition: background-color var(--transition-duration) ease;
}

.back-button:disabled,
.back-button[aria-disabled="true"] {
    opacity: 0.35;
    pointer-events: none;
}

@media (hover: hover) and (pointer: fine) {
    .back-button:hover {
        background-color: light-dark(
            color.scale($light-fg, $lightness: 40%),
            color.scale($dark-fg, $lightness: -20%)
        );
        color: #000;
    }
}

.visual-dark-mode-toggle {
    --dark-mode-toggle-height: 2.75rem;
    width: 5em;
    height: var(--dark-mode-toggle-height);
    position: relative;
    display: block;
    flex: 0 0 auto;
    cursor: pointer;
    touch-action: manipulation;
}

.visual-dark-mode-toggle:before {
    display: block;
    position: absolute;
    top: 0px;
    left: 0px;
    content: "";
    background-color: #777;
    border-radius: var(--dark-mode-toggle-height);
    width: 100%;
    height: 100%;
    cursor: pointer;
    box-shadow: inset 0px 0px 5px 0px black;
}

#dark-mode-toggle:focus-visible + .visual-dark-mode-toggle:before {
    outline: 3px solid var(--focus-ring);
    outline-offset: 2px;
}

#dark-mode-toggle + .visual-dark-mode-toggle > .dot {
    --padding-size: calc(var(--dark-mode-toggle-height) * 0.1);
    display: block;
    position: absolute;
    top: var(--padding-size);
    left: var(--dark-mode-toggle-height);
    margin-left: calc(var(--dark-mode-toggle-height) * -0.9);
    content: "";
    background-color: #eee;
    border-radius: 100px;
    width: calc(var(--dark-mode-toggle-height) * 0.8);
    height: calc(var(--dark-mode-toggle-height) * 0.8);
    box-sizing: border-box;
    cursor: pointer;
    transition: left var(--transition-duration) ease-out;
    box-shadow: inset 2px -2px 10px 0px rgba(0, 0, 0, 0.1);

    user-select: none;

    .sun-icon {
        opacity: 1;
        transition: opacity var(--transition-duration) ease-out;
    }

    .moon-icon {
        opacity: 0;
        transition: opacity var(--transition-duration) ease-in;
    }
}

#dark-mode-toggle:checked + .visual-dark-mode-toggle:before {
    background-color: #0a0;
}

#dark-mode-toggle:checked + .visual-dark-mode-toggle > .dot {
    left: 100%;

    .sun-icon {
        opacity: 0;
        transition: opacity var(--transition-duration) ease-in;
    }

    .moon-icon {
        opacity: 1;
        transition: opacity var(--transition-duration) ease-out;
    }
}

.visual-dark-mode-toggle > .dot img {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
}
</style>

<script setup lang="ts">
import { RouterLink, RouterView, useRoute } from "vue-router";
import { useColorScheme } from "./useColorScheme";
import { computed, onBeforeUnmount, onMounted } from "vue";
import { createExitGameRoute } from "./navigation/exitGame";
import { useVolume } from "./store";
const route = useRoute();
const colorScheme = useColorScheme();
const volume = useVolume();

const darkMode = computed({
    get() {
        return colorScheme.colorScheme === "dark";
    },
    set(value: boolean) {
        colorScheme.colorScheme = value ? "dark" : "light";
    },
});

const exitDisabled = computed(() => route.name !== "game");

const viewportController = new AbortController();

function updateVisibleViewport() {
    const viewport = window.visualViewport;
    if (!viewport || viewport.scale > 1.01) return;
    document.documentElement.style.setProperty(
        "--app-height",
        `${Math.max(1, viewport.height)}px`,
    );
    document.documentElement.style.setProperty(
        "--app-top",
        `${Math.max(0, viewport.offsetTop)}px`,
    );
}

onMounted(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    updateVisibleViewport();
    const { signal } = viewportController;
    viewport.addEventListener("resize", updateVisibleViewport, {
        passive: true,
        signal,
    });
    viewport.addEventListener("scroll", updateVisibleViewport, {
        passive: true,
        signal,
    });
});

onBeforeUnmount(() => {
    viewportController.abort();
});
</script>
