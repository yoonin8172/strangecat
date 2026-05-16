const imagePath = (fileName) => `./public/images/${fileName}`;

const GAME_CONFIG = {
    images: {
        normal: imagePath("haru-before.png"),
        pop: imagePath("haru-after.png"),
    },

    // 이미지 크기와 위치가 어색하면 여기 숫자만 조정하세요.
    imageLayout: {
        normalWidth: "86vw",
        normalMaxWidth: "520px",
        normalMaxHeight: "82dvh",
        normalTranslateX: "0px",
        normalTranslateY: "0px",
        popWidth: "120vw",
        popMaxWidth: "660px",
        popMaxHeight: "none",
        popTranslateX: "-11vw",
        popTranslateY: "-10vh",
    },

    // 터치 구역은 고양이 이미지 사각형 기준 비율입니다. 0은 왼쪽/위, 1은 오른쪽/아래입니다.
    touchZones: {
        face: { xMin: 0.06, xMax: 0.42, yMin: 0.06, yMax: 0.48 },
        belly: { xMin: 0.42, xMax: 0.78, yMin: 0.34, yMax: 0.76 },
    },

    normalTexts: [
        { text: "골골골골....", x: 58, y: 31, delay: 0 },
        { text: "고로롱고로롱....", x: 58, y: 70, delay: 0.5 },
        { text: "골골골골....", x: 21, y: 72, delay: 1 },
        { text: "그르렁그르렁....", x: 45, y: 80, delay: 1.5 },
    ],

    popTexts: [
        { text: "???", x: 18, y: 31, delay: 0 },
        { text: "???", x: 67, y: 28, delay: 0.2 },
        { text: "???", x: 82, y: 42, delay: 0.4 },
        { text: "???", x: 22, y: 61, delay: 0.6 },
        { text: "???", x: 52, y: 76, delay: 0.8 },
        { text: "???", x: 76, y: 82, delay: 1 },
        { text: "???", x: 36, y: 88, delay: 1.2 },
    ],

    purrTexts: ["고로롱", "고로롱...", "골골골골", "그르렁..."],
    pawEmoji: "🫳",
    heartEmoji: "💗",
    popDurationMs: 3000,
};

const game = document.querySelector("#game");
const cat = document.querySelector("#cat");
const floatTexts = document.querySelector("#floatTexts");
const effectLayer = document.querySelector("#effectLayer");

let isPopped = false;
let isSwapping = false;
let popTimer = null;
let swapTimer = null;
let popTextTimer = null;
let lastTrailAt = 0;
let lastFaceEffectAt = 0;
let purrIndex = 0;

init();

function init() {
    applyLayout("normal");
    cat.src = GAME_CONFIG.images.normal;
    renderFloatingTexts(GAME_CONFIG.normalTexts, "normal");
    preloadImage(GAME_CONFIG.images.pop);

    game.addEventListener("pointerdown", handlePointer, { passive: false });
    game.addEventListener("pointermove", handlePointer, { passive: false });
}

function handlePointer(event) {
    event.preventDefault();
    if (event.type === "pointerdown") {
        game.setPointerCapture(event.pointerId);
    }

    if (isSwapping) return;

    const now = Date.now();
    if (event.type === "pointerdown" || now - lastTrailAt > 80) {
        createPaw(event.clientX, event.clientY);
        lastTrailAt = now;
    }

    const point = getCatPoint(event.clientX, event.clientY);
    if (!point) return;

    if (!isPopped && inZone(point, GAME_CONFIG.touchZones.belly)) {
        triggerPop();
        return;
    }

    if (!isPopped && inZone(point, GAME_CONFIG.touchZones.face) && now - lastFaceEffectAt > 160) {
        createPurr(event.clientX, event.clientY);
        createHeart();
        lastFaceEffectAt = now;
    }
}

function triggerPop() {
    isPopped = true;
    isSwapping = true;
    clearTimeout(popTimer);
    clearTimeout(swapTimer);
    clearTimeout(popTextTimer);

    game.classList.add("is-swapping");
    shakeGame();
    renderFloatingTexts([], "pop");
    createSmokeBurst();
    createFogBurst();
    createShockwaves();
    createImpactFlash();

    swapTimer = setTimeout(() => {
        cat.src = GAME_CONFIG.images.pop;
        applyLayout("pop");
        renderFloatingTexts([], "pop");
        game.classList.remove("is-swapping");
        game.classList.add("is-popped");
        isSwapping = false;

        popTextTimer = setTimeout(() => {
            if (isPopped) {
                renderFloatingTexts(GAME_CONFIG.popTexts, "pop");
            }
        }, 520);
    }, 250);

    popTimer = setTimeout(resetCat, GAME_CONFIG.popDurationMs);
}

function resetCat() {
    isPopped = false;
    isSwapping = false;
    clearTimeout(swapTimer);
    clearTimeout(popTextTimer);
    cat.src = GAME_CONFIG.images.normal;
    game.classList.remove("is-popped", "is-swapping");
    applyLayout("normal");
    renderFloatingTexts(GAME_CONFIG.normalTexts, "normal");
}

function applyLayout(mode) {
    const layout = GAME_CONFIG.imageLayout;
    const prefix = mode === "pop" ? "pop" : "normal";

    cat.style.setProperty("--cat-width", layout[`${prefix}Width`]);
    cat.style.setProperty("--cat-max-width", layout[`${prefix}MaxWidth`]);
    cat.style.setProperty("--cat-max-height", layout[`${prefix}MaxHeight`]);
    cat.style.setProperty("--cat-x", layout[`${prefix}TranslateX`]);
    cat.style.setProperty("--cat-y", layout[`${prefix}TranslateY`]);
}

function renderFloatingTexts(texts, mode) {
    floatTexts.replaceChildren();
    floatTexts.classList.toggle("is-pop-texts", mode === "pop");

    texts.forEach((item) => {
        const text = document.createElement("span");
        text.className = "float-text";
        text.textContent = item.text;
        text.style.left = `${item.x}%`;
        text.style.top = `${item.y}%`;
        text.style.animationDelay = mode === "pop" ? "0s" : `${item.delay}s`;
        floatTexts.append(text);
    });
}

function getCatPoint(clientX, clientY) {
    const rect = cat.getBoundingClientRect();

    if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
    ) {
        return null;
    }

    return {
        x: (clientX - rect.left) / rect.width,
        y: (clientY - rect.top) / rect.height,
    };
}

function inZone(point, zone) {
    return (
        point.x >= zone.xMin &&
        point.x <= zone.xMax &&
        point.y >= zone.yMin &&
        point.y <= zone.yMax
    );
}

function createPaw(clientX, clientY) {
    const paw = document.createElement("span");
    paw.className = "touch-paw";
    paw.textContent = GAME_CONFIG.pawEmoji;
    paw.style.left = `${clientX}px`;
    paw.style.top = `${clientY}px`;
    effectLayer.append(paw);
    removeAfterAnimation(paw);
}

function createPurr(clientX, clientY) {
    const purr = document.createElement("span");
    purr.className = "purr-pop";
    purr.textContent = GAME_CONFIG.purrTexts[purrIndex % GAME_CONFIG.purrTexts.length];
    purr.style.left = `${clientX}px`;
    purr.style.top = `${clientY}px`;
    purrIndex += 1;
    effectLayer.append(purr);
    removeAfterAnimation(purr);
}

function createHeart() {
    const heart = document.createElement("span");
    const rect = cat.getBoundingClientRect();
    const startX = rect.left + rect.width * randomBetween(0.25, 0.72);
    const startY = rect.top + rect.height * randomBetween(0.18, 0.58);

    heart.className = "heart";
    heart.textContent = GAME_CONFIG.heartEmoji;
    heart.style.left = `${startX}px`;
    heart.style.top = `${startY}px`;
    heart.style.setProperty("--drift-x", `${randomBetween(-46, 46)}px`);
    effectLayer.append(heart);
    removeAfterAnimation(heart);
}

function createSmokeBurst() {
    const rect = cat.getBoundingClientRect();

    for (let i = 0; i < 18; i += 1) {
        const smoke = document.createElement("span");
        const startX = rect.left + rect.width * randomBetween(0.38, 0.72);
        const startY = rect.top + rect.height * randomBetween(0.42, 0.72);

        smoke.className = "smoke";
        smoke.style.left = `${startX}px`;
        smoke.style.top = `${startY}px`;
        smoke.style.setProperty("--smoke-x", `${randomBetween(-86, 86)}px`);
        smoke.style.setProperty("--smoke-y", `${randomBetween(-92, -28)}px`);
        smoke.style.animationDelay = `${i * 0.03}s`;
        effectLayer.append(smoke);
        removeAfterAnimation(smoke);
    }
}

function createFogBurst() {
    const rect = cat.getBoundingClientRect();

    for (let i = 0; i < 7; i += 1) {
        const fog = document.createElement("span");
        const startX = rect.left + rect.width * randomBetween(0.24, 0.78);
        const startY = rect.top + rect.height * randomBetween(0.42, 0.76);

        fog.className = "fog";
        fog.style.left = `${startX}px`;
        fog.style.top = `${startY}px`;
        fog.style.setProperty("--fog-size", `${randomBetween(90, 150)}px`);
        fog.style.setProperty("--fog-x", `${randomBetween(-70, 70)}px`);
        fog.style.setProperty("--fog-y", `${randomBetween(-60, 24)}px`);
        fog.style.animationDelay = `${i * 0.05}s`;
        effectLayer.append(fog);
        removeAfterAnimation(fog);
    }
}

function createShockwaves() {
    const rect = cat.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.55;
    const centerY = rect.top + rect.height * 0.54;

    for (let i = 0; i < 2; i += 1) {
        const wave = document.createElement("span");
        wave.className = "shockwave";
        wave.style.left = `${centerX}px`;
        wave.style.top = `${centerY}px`;
        wave.style.animationDelay = `${i * 0.12}s`;
        effectLayer.append(wave);
        removeAfterAnimation(wave);
    }
}

function createImpactFlash() {
    const flash = document.createElement("span");
    flash.className = "impact-flash";
    effectLayer.append(flash);
    removeAfterAnimation(flash);
}

function shakeGame() {
    game.classList.remove("is-shaking");
    void game.offsetWidth;
    game.classList.add("is-shaking");
    setTimeout(() => game.classList.remove("is-shaking"), 420);
}

function removeAfterAnimation(element) {
    element.addEventListener("animationend", () => element.remove(), { once: true });
}

function randomBetween(min, max) {
    return min + Math.random() * (max - min);
}

function preloadImage(src) {
    const image = new Image();
    image.src = src;
}
