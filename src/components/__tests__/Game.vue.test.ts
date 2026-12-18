import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import { mount } from "@vue/test-utils";
import Game from "../Game.vue";
import { useAlphabet } from "@/store";
import { createRouter, createWebHistory } from "vue-router";
import { createHookHelper } from "@/utils/hook-helper";
import { userEvent } from "vitest/browser";
import { createI18n } from "vue-i18n";

vi.mock("@/store", () => ({
    useAlphabet: vi.fn(),
    useEffectState: vi.fn().mockReturnValue({ counter: 0 }),
    useVolume: vi.fn().mockReturnValue({ volume: 1 }),
}));

vi.mock("@tsparticles/confetti", () => ({
    confetti: vi.fn(),
}));

describe("Game.vue", () => {
    let router;
    let i18n;

    beforeEach(() => {
        vi.clearAllMocks();
        router = createRouter({
            history: createWebHistory(),
            routes: [
                { name: "next", path: "/:locale/next", redirect: undefined },
                { name: "intro", path: "/", redirect: undefined },
            ],
        });
        i18n = createI18n({
            legacy: false,
            locale: "en",
            messages: {
                en: {
                    nav: { repeatSound: "Repeat sound" },
                    game: { typeLetter: "Type the letter" },
                },
            },
        });

        const mockAlphabet = {
            setAlphabet: vi.fn(),
            getLetterItem: vi.fn().mockReturnValue({
                letter: "A",
                getFile: vi.fn().mockResolvedValue("test.mp3"),
            }),
            containsLetter: vi.fn().mockReturnValue(true),
        };
        (useAlphabet as unknown as Mock).mockReturnValue(mockAlphabet);
    });

    it("displays the letter in upper and lower case", () => {
        const wrapper = mount(Game, {
            props: {
                locale: "da",
                letter: "A",
                letterMode: "",
                animations: "",
            },
            global: {
                plugins: [router, i18n],
            },
        });
        expect(wrapper.text()).toContain("A a");
    });

    it("sets correct indicator when correct key is pressed", async () => {
        const spyObj = { guessedLetter() {} };
        const guessedLetterMock = vi
            .spyOn(spyObj, "guessedLetter")
            .mockImplementation(() => {});

        const hook = createHookHelper();
        const hookSpy = vi.spyOn(hook, "set");

        const wrapper = mount(Game, {
            props: {
                locale: "da",
                letter: "A",
                letterMode: "",
                animations: "",
                hook: hook,
                "onGuessed-letter": function () {
                    spyObj.guessedLetter();
                },
            },
            global: {
                plugins: [router, i18n],
            },
        });

        expect(hookSpy).toBeCalledWith("created");
        expect(hookSpy).toBeCalledWith("mounted");

        const letterContainer = wrapper.get("#letterContainer");

        await userEvent.keyboard("A");
        console.log(hook.getHistory());
        expect(hookSpy).toBeCalledWith("keydown:A");
        expect(hookSpy).toBeCalledWith("handle correct letter");
        expect(guessedLetterMock).toBeCalled();
        expect(letterContainer.classes()).toContain("correct");
    });

    it("handles a correct letter from a text input event", async () => {
        const hook = createHookHelper();
        const hookSpy = vi.spyOn(hook, "set");

        const wrapper = mount(Game, {
            props: {
                locale: "da",
                letter: "A",
                letterMode: "",
                animations: "",
                hook: hook,
            },
            global: {
                plugins: [router, i18n],
            },
        });

        const input = wrapper.get("input.game-keyboard-input");
        await input.setValue("A");

        expect(hookSpy).toBeCalledWith("handle correct letter");
        expect(wrapper.get("#letterContainer").classes()).toContain(
            "correct",
        );
        expect((input.element as HTMLInputElement).value).toBe("");
    });

    it("sets wrong indicator when wrong key is pressed", async () => {
        const hook = createHookHelper();
        const hookSpy = vi.spyOn(hook, "set");

        const wrapper = mount(Game, {
            props: {
                locale: "da",
                letter: "A",
                letterMode: "",
                animations: "",
                hook: hook,
            },
            global: {
                plugins: [router, i18n],
            },
        });

        expect(hookSpy).toBeCalledWith("created");
        expect(hookSpy).toBeCalledWith("mounted");

        const letterContainer = wrapper.get("#letterContainer");

        await userEvent.keyboard("B");
        console.log(hook.getHistory());
        expect(hookSpy).toBeCalledWith("keydown:B");
        expect(hookSpy).toBeCalledWith("handle wrong letter");
        expect(letterContainer.classes()).toContain("wrong");
    });

    // it("plays audio when mounted", async () => {
    //     const audioPlayMock = vi
    //         .spyOn(window.Audio.prototype, "play")
    //         .mockImplementation(() => {});

    //     mount(Game, {
    //         props: {
    //             locale: "da",
    //             letter: "A",
    //             letterMode: "",
    //             animations: "",
    //         },
    //         global: {
    //             plugins: [router, i18n],
    //         },
    //     });

    //     expect(audioPlayMock).toHaveBeenCalled();
    // });

    // it("repeats sound on space key press", async () => {
    //     const wrapper = mount(Game, {
    //         props: {
    //             locale: "da",
    //             letter: "A",
    //             letterMode: "",
    //             animations: "",
    //         },
    //         global: {
    //             plugins: [router, i18n],
    //         },
    //     });

    //     const audioPlayMock = vi
    //         .spyOn(window.Audio.prototype, "play")
    //         .mockImplementation(() => {});
    //     await userEvent.keyboard("{Space}");
    //     await userEvent.keyboard("{/Space}");
    //     expect(audioPlayMock).toHaveBeenCalled();
    // });
});
