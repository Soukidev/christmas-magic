'use strict';
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d', { alpha: false });
const TAU = Math.PI * 2;
let seed = 42;

// Seeded randomness keeps the ornament layout consistent between reloads.
function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
}
const randomBetween = (a, b) => a + (b - a) * random();
const randomItem = items => items[Math.floor(random() * items.length)];
let width = 0, height = 0;
let pixelRatio = 1, sceneScale = 1;
let centerX = 0, centerY = 0;
let rotation = 0.4, zoom = 1, time = 0;
let paused = false, snowOn = true, isDragging = false;
let lastFrame = 0;
const foliage = [];
const lights = [];
const balls = [];
const flakes = [];
const stars = [];
const gifts = [];
const greens = ['#234925', '#38673b', '#608b52', '#809b59', '#a5bb7a', '#507d45'];
const gold = ['#fff6d0', '#ffe69c', '#f3c757', '#fffce9', '#b8e8a1'];
const colors = ['#e73839', '#11bd74', '#149de2', '#a54cde', '#f2bc2e', '#f1ead4', '#e75591'];

// The slight oscillation in radius gives the tree its layered shape.
function treeRadius(h) {
    return 3.55 * (1 - h) * (.93 + .07 * Math.cos(h * TAU * 13));
}
for (let i = 0; i < 10500; i++) {
    let h = random() ** 1.12, a = randomBetween(0, TAU), r = treeRadius(h) * randomBetween(.36, 1.08);
    foliage.push({ x: r * Math.cos(a), y: 1 + h * 7.8, z: r * Math.sin(a), r: randomBetween(.012, .042), col: randomItem(greens), phase: randomBetween(0, TAU) });
}
for (let i = 0; i < 1700; i++) {
    let h = random(), a = randomBetween(0, TAU), r = treeRadius(h) * randomBetween(.85, 1.08);
    lights.push({ x: r * Math.cos(a), y: 1 + h * 7.8, z: r * Math.sin(a), r: randomBetween(.014, .041), col: randomItem(gold), phase: randomBetween(0, TAU), bright: random() > .65 });
}
for (let i = 0; i < 850; i++) {
    let h = i / 850, a = h * TAU * 13, r = treeRadius(h) * 1.04;
    lights.push({ x: r * Math.cos(a), y: 1 + h * 7.8, z: r * Math.sin(a), r: randomBetween(.012, .025), col: randomItem(gold), phase: randomBetween(0, TAU), bright: random() > .88 });
}
for (let i = 0; i < 100; i++) {
    let h = randomBetween(.025, .88), a = randomBetween(0, TAU), r = treeRadius(h) * 1.04;
    balls.push({ x: r * Math.cos(a), y: 1 + h * 7.8, z: r * Math.sin(a), r: randomBetween(.104, .165), col: randomItem(colors), phase: randomBetween(0, TAU) });
}
for (let i = 0; i < 260; i++) flakes.push({ x: random(), y: random(), r: randomBetween(.55, 2.3), speed: randomBetween(.017, .075), phase: randomBetween(0, TAU) });
for (let i = 0; i < 125; i++) stars.push({ x: random(), y: random(), r: randomBetween(.3, 1.2), p: randomBetween(0, TAU) });
for (let i = 0; i < 14; i++) {
    let a = i / 14 * TAU + randomBetween(-.15, .15), r = randomBetween(2.45, 3.35);
    gifts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: randomBetween(.55, .97), h: randomBetween(.47, .92), d: randomBetween(.53, .83), col: colors[i % colors.length], angle: randomBetween(-.35, .35) });
}

// Cache glow and ornament sprites instead of rebuilding them every frame.
const sprites = new Map();
function getSprite(key, col, type) {
    if (sprites.has(key)) return sprites.get(key);
    let s = document.createElement('canvas');
    s.width = s.height = 96;
    let g = s.getContext('2d'), cx = 48, cy = 48;
    if (type === 'ball') {
        let halo = g.createRadialGradient(cx, cy, 10, cx, cy, 46);
        halo.addColorStop(0, col + '40');
        halo.addColorStop(1, col + '00');
        g.fillStyle = halo;
        g.fillRect(0, 0, 96, 96);
        g.beginPath();
        g.arc(cx, cy, 25, 0, TAU);
        g.fillStyle = col;
        g.fill();
        g.save();
        g.clip();
        let grad = g.createLinearGradient(28, 27, 69, 69);
        grad.addColorStop(0, '#ffffff60');
        grad.addColorStop(.45, '#ffffff00');
        grad.addColorStop(1, '#00000075');
        g.fillStyle = grad;
        g.fillRect(20, 20, 56, 56);
        let shine = g.createRadialGradient(37, 34, 0, 37, 34, 17);
        shine.addColorStop(0, '#ffffffc0');
        shine.addColorStop(1, '#ffffff00');
        g.fillStyle = shine;
        g.fillRect(20, 20, 56, 56);
        g.restore();
        g.fillStyle = '#e9d393';
        g.fillRect(43, 19, 10, 6);
        g.strokeStyle = '#ffe8b0';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(48, 18, 4, Math.PI, TAU);
        g.stroke();
        g.fillStyle = '#ffffffb0';
        g.beginPath();
        g.ellipse(37, 35, 7, 3, -.6, 0, TAU);
        g.fill();
    } else {
        let grad = g.createRadialGradient(cx, cy, 0, cx, cy, 48);
        grad.addColorStop(0, '#fffdeb');
        grad.addColorStop(.12, col);
        grad.addColorStop(.3, col + '75');
        grad.addColorStop(1, col + '00');
        g.fillStyle = grad;
        g.fillRect(0, 0, 96, 96);
    }
    sprites.set(key, s);
    return s;
}
for (const col of colors) getSprite('b' + col, col, 'ball');
for (const col of gold) getSprite('l' + col, col, 'light');

// Match the canvas resolution to the device, while keeping a predictable scene scale.
function resize() {
    let b = canvas.getBoundingClientRect();
    width = b.width;
    height = b.height;
    pixelRatio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    sceneScale = Math.min(width / 8.35, (height - 205) / 10.5);
    centerX = width * .5;
    centerY = Math.min(height * .79, height * .47 + sceneScale * 4.2);
    drawScene();
}
window.addEventListener('resize', resize);
let cosRotation = 1, sinRotation = 0;

// Rotate around the vertical axis, then project onto the canvas.
function project(x, y, z) {
    let xx = x * cosRotation - z * sinRotation, zz = x * sinRotation + z * cosRotation;
    let factor = 18 / (18 - zz);
    return { x: centerX + xx * sceneScale * zoom * factor, y: centerY - y * sceneScale * zoom * factor + zz * sceneScale * zoom * .16, depth: zz, k: factor * sceneScale * zoom }
}
function drawPolygon(pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y): ctx.moveTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = .7;
        ctx.stroke();
    }
}
function shadeColor(hex, m) {
    let v = parseInt(hex.slice(1), 16);
    return 'rgb(' + [v >> 16, (v >> 8) & 255, v & 255].map(x => Math.min(255, Math.round(x * m))).join(',') + ')';
}

// Sort the gift faces by depth before drawing the ribbons and bow.
function drawGift(g) {
    let w = g.w / 2, d = g.d / 2, co = Math.cos(g.angle), si = Math.sin(g.angle);
    let p = (x, y, z) => project(g.x + x * co - z * si, y, g.z + x * si + z * co);
    let faces = [{ pts: [p(-w, 0, -d), p(w, 0, -d), p(w, g.h, -d), p(-w, g.h, -d)], side: 'z', v: -d }, { pts: [p(-w, 0, d), p(w, 0, d), p(w, g.h, d), p(-w, g.h, d)], side: 'z', v: d }, { pts: [p(-w, 0, -d), p(-w, 0, d), p(-w, g.h, d), p(-w, g.h, -d)], side: 'x', v: -w }, { pts: [p(w, 0, -d), p(w, 0, d), p(w, g.h, d), p(w, g.h, -d)], side: 'x', v: w }];
    faces.sort((a, b) => a.pts.reduce((s, v) => s + v.depth, 0) - b.pts.reduce((s, v) => s + v.depth, 0));
    for (let f of faces) {
        drawPolygon(f.pts, shadeColor(g.col, f.side === 'x' ? .72: .92), '#ffffff20');
        if (f.side === 'z') drawPolygon([p(-.07, 0, f.v), p(.07, 0, f.v), p(.07, g.h, f.v), p(-.07, g.h, f.v)], '#f5c85b');
        else drawPolygon([p(f.v, 0, -.07), p(f.v, 0, .07), p(f.v, g.h, .07), p(f.v, g.h, -.07)], '#cda044');
    }
    drawPolygon([p(-w, g.h, -d), p(w, g.h, -d), p(w, g.h, d), p(-w, g.h, d)], shadeColor(g.col, 1.25), '#ffffff30');
    drawPolygon([p(-.07, g.h, -d), p(.07, g.h, -d), p(.07, g.h, d), p(-.07, g.h, d)], '#ffdf7e');
    drawPolygon([p(-w, g.h, -.07), p(w, g.h, -.07), p(w, g.h, .07), p(-w, g.h, .07)], '#ffdf7e');
    let v = p(0, g.h, 0), r = v.k * .15;
    ctx.strokeStyle = '#ffdf7d';
    ctx.lineWidth = Math.max(1, r * .23);
    ctx.beginPath();
    ctx.ellipse(v.x - r * .83, v.y - r * .47, r, r * .48, .4, 0, TAU);
    ctx.ellipse(v.x + r * .83, v.y - r * .47, r, r * .48, -.4, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#fff0a2';
    ctx.beginPath();
    ctx.arc(v.x, v.y, r * .32, 0, TAU);
    ctx.fill();
}
function drawStar() {
    let p = project(0, 9.05, 0), r = p.k * .57;
    ctx.save();
    ctx.translate(p.x, p.y);
    let halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.5);
    halo.addColorStop(0, '#ffe7a1aa');
    halo.addColorStop(.3, '#ffc95044');
    halo.addColorStop(1, '#ffca5000');
    ctx.fillStyle = halo;
    ctx.fillRect(-r * 3.5, -r * 3.5, r * 7, r * 7);
    let pts = Array.from({ length: 10 }, (_, i) => ({ x: Math.sin(i * Math.PI / 5) * r * (i % 2 ? .42: 1), y: -Math.cos(i * Math.PI / 5) * r * (i % 2 ? .42: 1) }));
    for (let i = 0; i < 10; i++) {
        drawPolygon([{ x: 0, y: 0 }, pts[i], pts[(i + 1) % 10]], i % 2 ? '#e6a631': '#fff2a1');
    }
    ctx.strokeStyle = '#ffecb0';
    ctx.lineWidth = .9;
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y): ctx.moveTo(p.x, p.y));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
}

// The sleigh loops across the sky; the reindeer legs use a separate motion cycle.
function drawSleigh() {
    let k = Math.max(.5, Math.min(1.15, width / 650)), x = ((time * 75 + width * .6) % (width + 430 * k)) - 350 * k, y = Math.max(62, centerY - 10.2 * sceneScale) + Math.sin(time * 1.6) * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.fillStyle = '#ffe5a0';
    ctx.strokeStyle = '#ffe5a0';
    ctx.lineCap = 'round';
    ctx.shadowColor = '#ffcc66';
    ctx.shadowBlur = 8;
    const ellipse = (x, y, a, b, rot = 0) => {
        ctx.beginPath();
        ctx.ellipse(x, y, a, b, rot, 0, TAU);
        ctx.fill();
    };
    const line = (pts, w = 2) => {
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach((p, i) => i ? ctx.lineTo(...p): ctx.moveTo(...p));
        ctx.stroke();
    };
    ellipse(18, 3, 17, 20, -.3);
    ellipse(41, 8, 15, 17);
    ellipse(43, -13, 9, 10);
    ctx.beginPath();
    ctx.moveTo(35, -20);
    ctx.lineTo(39, -36);
    ctx.lineTo(53, -20);
    ctx.fill();
    ellipse(39, -36, 3, 3);
    ctx.beginPath();
    ctx.moveTo(1, 11);
    ctx.quadraticCurveTo(27, 20, 65, 9);
    ctx.quadraticCurveTo(60, 36, 18, 31);
    ctx.closePath();
    ctx.fill();
    line([[2, 37], [59, 37], [73, 31], [78, 23]], 2.5);
    line([[16, 28], [16, 37]], 2);
    line([[55, 28], [55, 37]], 2);
    for (let i = 0; i < 3; i++) {
        let a = 103 + i * 75, b = Math.sin(time * 5 + i) * 3;
        ellipse(a, b, 17, 9, -.1);
        ellipse(a + 14, b - 9, 6, 13, .6);
        ellipse(a + 24, b - 20, 7, 4, .1);
        ellipse(a + 29, b - 18, 5, 3);
        line([[a + 20, b - 23], [a + 18, b - 37], [a + 12, b - 41]], 1.7);
        line([[a + 23, b - 24], [a + 26, b - 37], [a + 31, b - 40]], 1.7);
        line([[a + 19, b - 32], [a + 12, b - 33]], 1.5);
        line([[a + 26, b - 31], [a + 33, b - 33]], 1.5);
        let d = Math.sin(time * 8 + i) * 8;
        line([[a - 11, b + 6], [a - 15 + d, b + 17], [a - 8 + d, b + 22]], 2.4);
        line([[a + 11, b + 5], [a + 15 - d, b + 14], [a + 23 - d, b + 16]], 2.4);
        line([[a - 16, b], [a - 22, b - 5]], 2);
        line([[a - 38, b + 4], [a - 17, b + 2]], 1);
    }
    ctx.restore();
    for (let i = 0; i < 16; i++) {
        let px = x - i * 9 * k, py = y + 25 + Math.sin(i * .7 + time * 4) * 6;
        ctx.globalAlpha = (1 - i / 17) * .65;
        ctx.fillStyle = '#ffe9ad';
        ctx.beginPath();
        ctx.arc(px, py, (1.6 - i * .04) * k, 0, TAU);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

// Draw the backdrop, distant gifts, depth-sorted tree, foreground gifts and snow.
function drawScene() {
    if (!width || !height) return;
    cosRotation = Math.cos(rotation);
    sinRotation = Math.sin(rotation);
    let bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#040712');
    bg.addColorStop(.65, '#08101e');
    bg.addColorStop(1, '#17171b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    for (let s of stars) {
        ctx.globalAlpha = .32 + .3 * (.5 + .5 * Math.sin(time * 1.5 + s.p));
        ctx.fillStyle = '#dce5ff';
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, TAU);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawSleigh();
    let ground = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, sceneScale * 4.7 * zoom);
    ground.addColorStop(0, '#b8983d33');
    ground.addColorStop(.45, '#8e793c17');
    ground.addColorStop(1, '#b8983d00');
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(1, .25);
    ctx.translate(-centerX, -centerY);
    ctx.fillStyle = ground;
    ctx.fillRect(centerX - sceneScale * 5 * zoom, centerY - sceneScale * 5 * zoom, sceneScale * 10 * zoom, sceneScale * 10 * zoom);
    ctx.restore();
    let order = gifts.map(g => ({ g, z: project(g.x, 0, g.z).depth })).sort((a, b) => a.z - b.z);
    for (let item of order.filter(o => o.z < 0)) drawGift(item.g);
    let pts = [];
    for (let v of foliage) pts.push({ v, p: project(v.x, v.y, v.z), type: 0 });
    for (let v of lights) pts.push({ v, p: project(v.x, v.y, v.z), type: 1 });
    for (let v of balls) pts.push({ v, p: project(v.x, v.y, v.z), type: 2 });
    pts.sort((a, b) => a.p.depth - b.p.depth);
    for (let{ v, p, type }of pts) {
        let r = Math.max(.65, v.r * p.k);
        if (type === 0) {
            ctx.globalAlpha = .46 + .44 * (.5 + .5 * Math.sin(v.phase + time * .8));
            ctx.fillStyle = v.col;
            ctx.fillRect(p.x - r, p.y - r, r * 3.2, r * 1.22);
        } else if (type === 1) {
            ctx.globalAlpha = .52 + .48 * (.5 + .5 * Math.sin(time * 3 + v.phase));
            if (v.bright) {
                let d = r * 8;
                ctx.drawImage(sprites.get('l' + v.col), p.x - d / 2, p.y - d / 2, d, d);
            }
            ctx.fillStyle = v.col;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, TAU);
            ctx.fill();
        } else {
            ctx.globalAlpha = 1;
            let d = r * 3.84;
            ctx.drawImage(sprites.get('b' + v.col), p.x - d / 2, p.y - d / 2, d, d);
        }
    }
    ctx.globalAlpha = 1;
    for (let item of order.filter(o => o.z >= 0)) drawGift(item.g);
    drawStar();
    if (snowOn) {
        for (let f of flakes) {
            let x = (f.x * width + Math.sin(time * .8 + f.phase) * 22 + width) % width, y = ((f.y + time * f.speed) % 1) * height;
            ctx.globalAlpha = .35 + f.r * .19;
            ctx.fillStyle = '#e7f1ff';
            ctx.beginPath();
            ctx.arc(x, y, f.r, 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
}

// Clamp elapsed time so returning to a background tab does not cause a jump.
function animate(now) {
    const dt = Math.min(.045, (now - lastFrame) / 1000 || 0);
    lastFrame = now;
    if (!paused) {
        time += dt;
        if (!isDragging) rotation += dt * .28;
        drawScene();
    }
    requestAnimationFrame(animate);
}

// One pointer rotates the tree; two pointers control zoom.
const pointers = new Map();
let previousDistance = 0;
canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    isDragging = true;
    previousDistance = 0;
});
canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    let old = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
        let[a, b] = [...pointers.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (previousDistance) zoom = Math.max(.65, Math.min(1.5, zoom * dist / previousDistance));
        previousDistance = dist;
    } else if (pointers.size === 1) rotation += (e.clientX - old.x) * .009;
    drawScene();
});
for (let event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, e => {
    pointers.delete(e.pointerId);
    isDragging = pointers.size > 0;
    previousDistance = 0;
});
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom = Math.max(.65, Math.min(1.5, zoom * Math.exp(-e.deltaY * .001)));
    drawScene();
}, { passive: false });
const pause = document.getElementById('pause'), snow = document.getElementById('snow');
function updateControls() {
    pause.textContent = paused ? '▶ Play': 'Ⅱ Pause';
    pause.setAttribute('aria-pressed', paused);
    snow.setAttribute('aria-pressed', snowOn);
}
pause.onclick = () => {
    paused = !paused;
    updateControls();
    drawScene();
};
snow.onclick = () => {
    snowOn = !snowOn;
    updateControls();
    drawScene();
};
document.getElementById('reset').onclick = () => {
    rotation = .4;
    zoom = 1;
    time = 0;
    drawScene();
};
let full = document.getElementById('full');
if (!document.documentElement.requestFullscreen) full.remove();
else full.onclick = async () => {
    try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
    } catch {
        full.textContent = 'Unavailable';
    }
};
document.addEventListener('fullscreenchange', () => {
    full.textContent = document.fullscreenElement ? '⊟ Exit fullscreen': '⛶ Fullscreen';
});
updateControls();
resize();
requestAnimationFrame(animate);
