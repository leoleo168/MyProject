/* =====================================================================
   bikes.js — 單車模型庫
   ---------------------------------------------------------------------
   1. 共用材質與小工具(MAT、tube…)
   2. 車種登錄表 BIKES(尺寸、外觀、價格、難度)
   3. buildBike():標準車款依參數組裝;特殊車款(協力車、三輪車、紳士車)
      在 registerBike 裡寫 builder(X) 自己組
   必須在 three.js 載入之後、index.html 主程式之前載入。
   ===================================================================== */

/* ---------- 共用小工具(主程式也會用到) ---------- */
const V3 = THREE.Vector3, P = (x, y, z = 0) => new V3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mk = (c, r = .5, m = .2) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

const KS = 1.7;       // 整台車放大倍率
const LIFT = .25;     // 維修架把車架高多少
const MIN_HIT = .14;  // 零件最小感應範圍(越大越好撿)

/* 共用材質(想換零件顏色改這裡) */
const MAT = {
    silver: mk(0xcbd5e1, .3, .8), dark: mk(0x111827, .6, .3), rubber: mk(0x0b0f19, .9, 0), white: mk(0xf8fafc, .6, 0), saddle: mk(0x1f2937, .8, .1), red: mk(0xdc2626, .6, .1), cassette: mk(0x8b95a5, .35, .8),
    stripe: mk(0x9ca3af, .8, 0), gold: mk(0xd4a017, .3, .8), orange: mk(0xf97316, .45, .3), bottle: mk(0xf1f5f9, .35, .1), tape: mk(0x1b2331, .95, 0), standBlue: mk(0x1d4ed8, .4, .5),
    plastic: mk(0xd1d5db, .7, 0), leather: mk(0x5b3a1e, .8, .05)
};

/* 新零件的中英文名稱(index.html 載入完成後自動合併;新車種有新零件就加在這裡) */
const BIKE_I18N = {
    zh: { p_bar2: '後座把手(協力車)', p_seat2: '後座座管與坐墊', p_bell: '鈴鐺' },
    en: { p_bar2: 'Stoker handlebar', p_seat2: 'Stoker seatpost & saddle', p_bell: 'Bell' }
};
window.addEventListener('DOMContentLoaded', () => {
    if (typeof I18N !== 'undefined') { Object.assign(I18N.zh, BIKE_I18N.zh); Object.assign(I18N.en, BIKE_I18N.en); }
});

/* =====================================================================
   車種登錄表
   registerBike('代號', { ...參數 })
   【標準車款】填尺寸參數(公路車、登山車、BMX)
   【特殊車款】多寫 builder(X) 自己組車架與零件(協力車、三輪車、紳士車)
   【尺寸】R輪半徑 tr胎寬 ft管徑 rax後軸x fax前軸x bb中軸高 stx/sty座管上端 hx/hy頭管上端 hl頭管長
   【傳動】ring大盤半徑 cog飛輪半徑 gears檔數(1=單速) crankAng曲柄角度
   【外觀】col車架顏色 bar把手類型 sv龍頭偏移 post座管長 sad坐墊長 disc碟煞 susp避震 spokes輻條數
           race競賽風格 knobby粗胎 gradient漸層車身 fixedColor固定車色
   【遊戲】psi[下限,上限] psiMax壓力表最大值 diff難度 par標準時間(秒) bolt鎖螺絲秒數 base基本報酬 steps步驟
   【文字】name{zh,en} desc{zh,en} icon(Font Awesome 圖示)
   ===================================================================== */
const BIKES = {};
const STEPS_FULL = ['fork', 'wheelF', 'wheelR', 'bar', 'crank', 'pedalR', 'pedalL', 'derail', 'chain', 'seat', 'brakeF', 'brakeR', 'tune', 'pump'];
function registerBike(key, def) { BIKES[key] = Object.assign({ steps: STEPS_FULL, gears: 1, disc: false, susp: false, spokes: 32, race: false, knobby: false, gradient: null }, def); }
const CFG = BIKES; // 舊名稱別名

/* ---- 公路車 ---- */
registerBike('road', {
    name: { zh: '公路車', en: 'Road Bike' },
    desc: { zh: '競賽碳纖維風格:漸層車架、水壺、多片飛輪、開孔碟盤,夾在維修架上組裝。', en: 'Race-carbon look: gradient frame, bottle, multi-cog cassette, drilled disc rotors — built on a repair stand.' },
    icon: 'fa-bicycle', col: 0x22b5dc, race: true, gradient: [[.30, 0xb8d230], [.40, 0xb8d230], [.54, 0x22b5dc], [.88, 0xa8ece0]],
    R: .34, tr: .014, ft: .019, rax: -.41, fax: .585, bb: .27, stx: -.13, sty: .72, hx: .43, hy: .80, hl: .12, ring: .105, cog: .04, gears: 8, disc: true, susp: false, bar: 'drop', sv: [.075, .01], post: .2, sad: .26,
    psi: [90, 110], psiMax: 140, diff: 3, par: 420, bolt: .8, base: 900
});

/* ---- 登山車 ---- */
registerBike('mtb', {
    name: { zh: '登山車', en: 'Mountain Bike' },
    desc: { zh: '下斜上管、避震前叉、平把、碟式煞車與 9 速變速器。', en: 'Sloping top tube, suspension fork, flat bar, disc brakes and a 9-speed drivetrain.' },
    icon: 'fa-mountain', col: 0x16a34a,
    R: .37, tr: .035, ft: .02, rax: -.51, fax: .70, bb: .32, stx: -.16, sty: .70, hx: .49, hy: .90, hl: .10, ring: .09, cog: .05, gears: 9, disc: true, susp: true, bar: 'flat', sv: [.06, .03], post: .19, sad: .25,
    psi: [30, 40], psiMax: 60, diff: 2, par: 480, bolt: .9, base: 700
});

/* ---- BMX 童車 ---- */
registerBike('bmx', {
    name: { zh: 'BMX 童車', en: 'Youth BMX' },
    desc: { zh: '20 吋粗胎、橘色前叉與升高把手、單速、後夾器煞車。螺絲鎖緊、鏈條張力剛剛好。', en: '20" knobby tires, orange fork and riser bar, single speed, rear caliper brake. Tighten every bolt and get chain tension right.' },
    icon: 'fa-person-biking', col: 0x1fb5e0, knobby: true,
    R: .25, tr: .03, ft: .018, rax: -.42, fax: .57, bb: .25, stx: -.06, sty: .47, hx: .40, hy: .62, hl: .10, ring: .075, cog: .04, gears: 1, disc: false, susp: false, bar: 'bmx', sv: [.04, .05], post: .2, sad: .26, crankAng: 0, spokes: 36,
    psi: [50, 60], psiMax: 90, diff: 1, par: 360, bolt: 1.3, base: 520,
    steps: ['fork', 'wheelF', 'wheelR', 'bar', 'crank', 'pedalR', 'pedalL', 'chain', 'seat', 'brakeR', 'tune', 'pump']
});

/* =====================================================================
   建模工具
   ===================================================================== */
/* 兩點之間的圓管 */
function tube(a, b, r, mat, seg = 10) {
    const d = new V3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return m;
}
/* 沿 Z 軸的圓柱(螺帽、花鼓蓋等) */
function zcyl(x, y, z, rad, len, mat, seg = 8) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; }
/* 沿曲線的管(彎曲車架用) */
function curveTube(pts, r, mat) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 10, r, 8, false), mat); }

/* 漸層管(依高度上色) */
const GRADMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35 });
function gradColor(stops, y, out) {
    if (y <= stops[0][0]) { out.copy(stops[0][1]); return; }
    for (let i = 1; i < stops.length; i++) {
        if (y <= stops[i][0]) { const a = stops[i - 1], b = stops[i]; out.copy(a[1]).lerp(b[1], (y - a[0]) / (b[0] - a[0])); return; }
    }
    out.copy(stops[stops.length - 1][1]);
}
function gradTube(stops, a, b, r, seg = 12) {
    const d = new V3().subVectors(b, a), len = d.length();
    const geo = new THREE.CylinderGeometry(r, r, len, seg, 14);
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
    geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(d, .5), q, new V3(1, 1, 1)));
    const pos = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { gradColor(stops, pos.getY(i), c); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return new THREE.Mesh(geo, GRADMAT);
}

/* =====================================================================
   共用零件模板(自訂車種也會用)
   ===================================================================== */
/* 維修架:C 是夾住車架的位置(車架上一點,z=0) */
function addStand(F, C) {
    const Mesh = THREE.Mesh, PI = Math.PI, y0 = -LIFT, zp = -.3, BL = MAT.standBlue, BK = MAT.dark;
    F.add(tube(P(C.x, y0, zp), P(C.x, C.y - .12, zp), .02, BK, 12));
    F.add(tube(P(C.x, C.y - .12, zp), P(C.x, C.y, zp), .025, BL, 12));
    F.add(tube(P(C.x, C.y, zp), P(C.x, C.y, -.03), .014, BL, 10));
    const cb = new Mesh(new THREE.BoxGeometry(.05, .05, .03), BL); cb.position.set(C.x, C.y, -.03); F.add(cb);
    const pad = new Mesh(new THREE.BoxGeometry(.045, .045, .012), BK); pad.position.set(C.x, C.y, -.016); F.add(pad);
    F.add(zcyl(C.x, C.y, zp, .03, .02, BL, 14));
    const knob = new Mesh(new THREE.SphereGeometry(.018, 10, 10), BK); knob.position.set(C.x + .03, C.y - .06, zp); F.add(knob);
    [-90, 30, 150].forEach(deg => {
        const a = deg * PI / 180, ex = C.x + Math.cos(a) * .4, ez = zp + Math.sin(a) * .4;
        F.add(tube(P(C.x, y0 + .14, zp), P(ex, y0 + .012, ez), .013, BL, 10));
        const foot = new Mesh(new THREE.SphereGeometry(.018, 8, 8), BK); foot.position.set(ex, y0 + .012, ez); F.add(foot);
    });
    const hub = new Mesh(new THREE.CylinderGeometry(.03, .03, .05, 12), BL); hub.position.set(C.x, y0 + .14, zp); F.add(hub);
}

/* 輪軸螺帽(兩側各一顆,扭力 30 N·m) */
function axleNuts(ax, half = .085) { return [{ p: P(ax.x, ax.y, half), tool: 'wrench', nm: 30 }, { p: P(ax.x, ax.y, -half), tool: 'wrench', nm: 30 }]; }

/* 踏板(s=+1 右側 / -1 左側) */
function addPedal(G, px, py, s, rmat) {
    const Mesh = THREE.Mesh;
    G.add(tube(P(px, py, s * .09), P(px, py, s * .18), .006, MAT.silver));
    const b = new Mesh(new THREE.BoxGeometry(.1, .016, .07), MAT.dark); b.position.set(px, py, s * .145); G.add(b);
    [-1, 1].forEach(e => { const pn = new Mesh(new THREE.BoxGeometry(.006, .02, .07), MAT.silver); pn.position.set(px + e * .05, py, s * .145); G.add(pn); });
    const rf = new Mesh(new THREE.BoxGeometry(.02, .01, .004), rmat); rf.position.set(px, py + .001, s * .18); G.add(rf);
    G.add(zcyl(px, py, s * .115, .01, .02, MAT.silver, 10));
}

/* 輪組產生器(自訂車種用)
   o = { ax輪軸, R半徑, tr胎寬, spokes輻條數, hubR花鼓半徑, cross輻條交叉, rimT輪圈粗細, seg圓滑度,
         cass飛輪片數(0=無), cog飛輪半徑, pair:[z,z]雙輪, axL輪軸長, rimMat, hubMat, tireMat, spokeCol } */
function makeWheel(o) {
    return () => {
        const Mesh = THREE.Mesh, Grp = THREE.Group, PI = Math.PI;
        const G = new Grp(), sp = new Grp(); sp.position.copy(o.ax);
        const R = o.R, tr = o.tr, rr = R - 2 * tr, hr = o.hubR || .032, seg = o.seg || 48, zs = o.pair || [0];
        const tire = o.tireMat || MAT.rubber, rim = o.rimMat || MAT.silver, hubM = o.hubMat || MAT.silver;
        let vt = null;
        zs.forEach((zo, idx) => {
            const u = new Grp(); u.position.z = zo; sp.add(u);
            u.add(new Mesh(new THREE.TorusGeometry(R - tr, tr, 12, seg), tire));
            [-1, 1].forEach(s => { const sw = new Mesh(new THREE.TorusGeometry(R - tr * 1.6, .0025, 4, seg), MAT.stripe); sw.position.z = s * tr * .82; u.add(sw); });
            u.add(new Mesh(new THREE.TorusGeometry(rr, o.rimT || .009, 8, seg), rim));
            const hub = new Mesh(new THREE.CylinderGeometry(hr * .6, hr * .6, Math.max(.1, hr * 3), 12), hubM); hub.rotation.x = PI / 2; u.add(hub);
            [-1, 1].forEach(s => u.add(zcyl(0, 0, s * hr, hr, .006, hubM, 20)));
            const NS = o.spokes || 32, pts = [], cr = o.cross || .42;
            for (let i = 0; i < NS; i++) {
                const side = i % 2 ? 1 : -1, ah = i / NS * PI * 2, ar = ah + (i % 4 < 2 ? cr : -cr);
                pts.push(Math.cos(ah) * hr, Math.sin(ah) * hr, side * hr, Math.cos(ar) * rr, Math.sin(ar) * rr, 0);
            }
            const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
            const ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: o.spokeCol || 0xcbd5e1 })); ln.raycast = () => { }; u.add(ln);
            if (idx === 0) { // 氣嘴(打氣筒瞄準點)
                const vs = new Mesh(new THREE.CylinderGeometry(.0035, .0035, .03, 6), MAT.silver); vs.position.y = rr - .012; u.add(vs);
                const vc = new Mesh(new THREE.CylinderGeometry(.007, .007, .016, 8), MAT.red); vc.position.y = rr - .033; u.add(vc);
                vt = new THREE.Object3D(); vt.position.set(0, rr - .04, 0); u.add(vt);
                if (o.cass) {
                    const n = o.cass;
                    for (let i = 0; i < n; i++) { const rad = o.cog * (1.2 - .62 * (n > 1 ? i / (n - 1) : 0)); u.add(zcyl(0, 0, .04 + i * .0075, rad, .005, i % 2 ? MAT.silver : MAT.cassette, 24)); }
                    u.add(zcyl(0, 0, .04 + n * .0075 + .004, .012, .008, MAT.dark, 10));
                }
            }
        });
        const axL = o.axL || .17;
        const axle = new Mesh(new THREE.CylinderGeometry(.008, .008, axL, 8), MAT.silver); axle.rotation.x = PI / 2; axle.position.set(o.ax.x, o.ax.y, 0);
        G.add(sp, axle);
        [-1, 1].forEach(s => G.add(zcyl(o.ax.x, o.ax.y, s * (axL / 2 - .005), .014, .012, MAT.silver, 6)));
        G.userData.spin = sp; G.userData.vt = vt; return G;
    };
}

/* 鏈條:兩條直線 + 兩端半圓。A、Bp 是兩個齒盤中心,ra、rb 是半徑,z 是鏈條所在側 */
function chainRun(G, a, b) {
    const Mesh = THREE.Mesh; G.add(tube(a, b, .007, MAT.dark));
    const n = Math.max(8, Math.round(a.distanceTo(b) / .022)), ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n), m = new Mesh(new THREE.BoxGeometry(.016, .014, .014), i % 2 ? MAT.silver : MAT.dark); m.position.copy(p); m.rotation.z = ang; G.add(m); }
}
function chainLoop(G, A, ra, Bp, rb, z) {
    const Mesh = THREE.Mesh, PI = Math.PI;
    chainRun(G, P(A.x, A.y + ra, z), P(Bp.x, Bp.y + rb, z));
    chainRun(G, P(A.x, A.y - ra, z), P(Bp.x, Bp.y - rb, z));
    const a1 = new Mesh(new THREE.TorusGeometry(ra, .01, 6, 16, PI), MAT.dark); a1.rotation.z = -PI / 2; a1.position.set(A.x, A.y, z);
    const a2 = new Mesh(new THREE.TorusGeometry(rb, .01, 6, 16, PI), MAT.dark); a2.rotation.z = PI / 2; a2.position.set(Bp.x, Bp.y, z);
    G.add(a1, a2);
}

/* 後變速器 */
function makeDerail(R, dm) {
    const Mesh = THREE.Mesh, PI = Math.PI, G = new THREE.Group();
    const b = new Mesh(new THREE.BoxGeometry(.03, .06, .025), MAT.dark); b.position.set(R.x + .035, R.y - .045, .07); G.add(b);
    G.add(tube(P(R.x + .02, R.y - .02, .062), P(R.x + .045, R.y - .05, .062), .004, MAT.silver));
    G.add(tube(P(R.x + .03, R.y - .06, .075), P(R.x + .02, R.y - .13, .075), .006, dm));
    const plate = new Mesh(new THREE.BoxGeometry(.018, .085, .004), MAT.dark); plate.position.set(R.x + .028, R.y - .095, .092); plate.rotation.z = .12; G.add(plate);
    [[.035, -.06], [.02, -.13]].forEach(([dx, dy]) => {
        const p = new Mesh(new THREE.CylinderGeometry(.016, .016, .012, 14), dm); p.rotation.x = PI / 2; p.position.set(R.x + dx, R.y + dy, .085); G.add(p);
        const ro = new Mesh(new THREE.CylinderGeometry(.007, .007, .016, 8), MAT.gold); ro.rotation.x = PI / 2; ro.position.set(R.x + dx, R.y + dy, .085); G.add(ro);
    });
    G.add(tube(P(R.x + .04, R.y - .025, .07), P(R.x + .09, R.y + .02, .07), .0035, MAT.dark));
    G.add(tube(P(R.x + .09, R.y + .02, .07), P(R.x + .15, R.y + .06, .07), .0035, MAT.dark));
    return G;
}

/* 座管 + 坐墊。ST=座管上端,Bp=座管下方一點(決定方向),post=露出長度,sad=坐墊長 */
function makeSeatPart(ST, Bp, post, sad, smat) {
    const Mesh = THREE.Mesh, sm = smat || MAT.saddle;
    const sd = new V3().subVectors(ST, Bp).normalize(), stop = ST.clone().addScaledVector(sd, post);
    return {
        b: () => {
            const G = new THREE.Group();
            G.add(tube(ST.clone().addScaledVector(sd, -.06), stop, .014, MAT.dark));
            const s = new Mesh(new THREE.BoxGeometry(sad, .035, .12), sm); s.position.set(stop.x - .01, stop.y + .03, 0); G.add(s);
            const n = new Mesh(new THREE.BoxGeometry(.07, .028, .05), sm); n.position.set(stop.x + sad / 2, stop.y + .032, 0); G.add(n);
            const tail = new Mesh(new THREE.CylinderGeometry(.06, .06, .035, 16), sm); tail.position.set(stop.x - .01 - sad / 2, stop.y + .03, 0); G.add(tail);
            [-1, 1].forEach(z => { G.add(tube(P(stop.x - sad * .42, stop.y + .01, z * .03), P(stop.x + sad * .38, stop.y + .01, z * .015), .0035, MAT.silver)); });
            const cl = new Mesh(new THREE.BoxGeometry(.04, .016, .04), MAT.dark); cl.position.set(stop.x, stop.y + .008, 0); G.add(cl);
            return G;
        },
        bolts: [{ p: P(ST.x, ST.y + .006, .03), tool: 'allen' }, { p: P(stop.x, stop.y + .014, .03), tool: 'allen' }]
    };
}

/* 前叉(自訂車種用):g 需有 FT、FA、dir;Cr 是叉冠位置 */
function makeFork(g, Cr, mat, r) {
    const Mesh = THREE.Mesh, G = new THREE.Group();
    G.add(tube(g.FT, Cr, .011, MAT.silver));
    G.add(tube(g.FT, g.FT.clone().addScaledVector(g.dir, -.012), .016, MAT.silver, 12));
    const crown = new Mesh(new THREE.BoxGeometry(.04, .03, .13), mat); crown.position.copy(Cr); G.add(crown);
    [-1, 1].forEach(s => {
        G.add(tube(P(Cr.x, Cr.y, s * .055), P(g.FA.x, g.FA.y, s * .055), r, mat));
        const dd = new Mesh(new THREE.BoxGeometry(.03, .04, .012), MAT.dark); dd.position.set(g.FA.x, g.FA.y + .004, s * .056); G.add(dd);
    });
    return G;
}

/* 輪圈煞車與煞車線。
   ax：輪軸；Rw：輪半徑；tr：胎寬；E1：把手端接點。
   cableRoute：可選，回傳從夾器到把手的中途控制點，不含兩端。 */
function rimBrake(ax, Rw, tr, E1, cableRoute) {
    const Mesh = THREE.Mesh, PI = Math.PI, ang = .7;
    const u = P(Math.cos(ang), Math.sin(ang));
    const rr2 = Rw - 2 * tr;
    const K = P(ax.x + u.x * (rr2 + .04), ax.y + u.y * (rr2 + .04));
    const pp = P(ax.x + u.x * (rr2 + .012), ax.y + u.y * (rr2 + .012));

    return {
        b: () => {
            const G = new THREE.Group();
            const bd = new Mesh(new THREE.BoxGeometry(.04, .025, .04), MAT.dark);
            bd.position.copy(K);
            bd.rotation.z = ang;
            G.add(bd);

            [-1, 1].forEach(s => {
                G.add(tube(
                    P(K.x, K.y, s * .012),
                    P(pp.x, pp.y, s * .028),
                    .007, MAT.silver
                ));
                const p = new Mesh(new THREE.BoxGeometry(.03, .02, .008), MAT.red);
                p.position.set(pp.x, pp.y, s * .025);
                p.rotation.z = ang + PI / 2;
                G.add(p);
            });

            const start = P(K.x, K.y, 0);
            const custom = typeof cableRoute === 'function';
            const waypoints = custom
                ? cableRoute(start.clone(), E1.clone())
                : [
                    P(K.x + .01, K.y + .14, -.01),
                    P((K.x + E1.x) / 2, (K.y + E1.y) / 2 + .08, -.06)
                ];

            const curve = new THREE.CatmullRomCurve3(
                [start, ...waypoints, E1], false, 'centripetal'
            );
            G.add(new Mesh(
                new THREE.TubeGeometry(curve, custom ? 48 : 24, .0035, 6, false),
                MAT.dark
            ));
            return G;
        },
        bolts: [
            { p: P(K.x, K.y + .02, 0), tool: 'allen' },
            { p: P(K.x, K.y, .03), tool: 'allen' }
        ]
    };
}

/* 零件註冊:自動置中 + 記錄安裝位置 + 隱形感應盒(讓細小零件好撿) */
function makeReg(B) {
    return (id, builder, bolts) => {
        const Mesh = THREE.Mesh, Grp = THREE.Group;
        const inner = builder(); const box = new THREE.Box3().setFromObject(inner);
        const c = box.getCenter(new V3()), sz = box.getSize(new V3()); inner.position.sub(c);
        const w = new Grp(); w.add(inner);
        const hb = new Mesh(new THREE.BoxGeometry(Math.max(sz.x, MIN_HIT), Math.max(sz.y, MIN_HIT), Math.max(sz.z, MIN_HIT)), new THREE.MeshBasicMaterial());
        hb.visible = false; w.add(hb);
        w.userData = { id, anchor: c, size: sz, rad: clamp(Math.max(sz.x, sz.y, sz.z) * .45, .18, .45), spin: inner.userData.spin, vt: inner.userData.vt };
        B.parts[id] = w; B.bdefs[id] = bolts || [];
    };
}

/* 自訂車種入口:準備好工具箱,交給車種自己的 builder
   builder 必須設定 B.g = { FA:前軸位置, RA:後軸位置 }(打氣瞄準會用到) */
function buildCustom(key, opts) {
    const cf = BIKES[key];
    const B = { cf, g: {}, bikeG: new THREE.Group(), parts: {}, bdefs: {} };
    const col = cf.fixedColor ? cf.col : ((opts.color != null) ? opts.color : cf.col);
    const MF = mk(col, .35, .4), F = new THREE.Group();
    cf.builder({ B, F, cf, MF, reg: makeReg(B) });
    B.bikeG.add(F);
    B.bikeG.scale.setScalar(KS);
    B.bikeG.position.y = LIFT * KS;
    return B;
}

/* =====================================================================
   buildBike(key, opts) — 標準車款(公路車、登山車、BMX)
   opts.color:客戶指定車架顏色(漸層車款會忽略)
   ===================================================================== */
function buildBike(key, opts = {}) {
    if (BIKES[key].builder) return buildCustom(key, opts);
    const cf = BIKES[key], PI = Math.PI, Mesh = THREE.Mesh, Grp = THREE.Group;
    const isRoad = !!cf.race, isBmx = !!cf.knobby;
    const stops = cf.gradient ? cf.gradient.map(([y, h]) => [y, new THREE.Color(h)]) : null;
    const g = { RA: P(cf.rax, cf.R), FA: P(cf.fax, cf.R), BB: P(0, cf.bb), ST: P(cf.stx, cf.sty), HT: P(cf.hx, cf.hy) };
    g.dir = new V3().subVectors(g.FA, g.HT).normalize();
    g.HB = g.HT.clone().addScaledVector(g.dir, cf.hl);
    g.FT = g.HT.clone().addScaledVector(g.dir, -.07);
    const B = { cf, g, bikeG: new Grp(), parts: {}, bdefs: {} };
    const MF = mk((opts.color != null && !stops) ? opts.color : cf.col, .35, .4);
    const FR = (a, b, r) => stops ? gradTube(stops, a, b, r) : tube(a, b, r, MF);
    const L = (a, b, r, za = 0, zb = za) => FR(P(a.x, a.y, za), P(b.x, b.y, zb), r);
    const blk = (isRoad || isBmx) ? MAT.dark : MAT.silver;

    /* 車架 */
    const F = new Grp(), r = cf.ft;
    F.add(L(g.ST, g.HT, r), L(g.BB, g.HB, r * (isRoad ? 1.3 : 1.2)), L(g.BB, g.ST, r), L(g.HB, g.HT, r * (isRoad ? 1.5 : 1.35)));
    [-1, 1].forEach(s => F.add(L(g.BB, g.RA, .013, s * .035, s * .055), L(g.ST, g.RA, .011, s * .02, s * .055)));
    const shell = new Mesh(new THREE.CylinderGeometry(.03, .03, .09, 12), MAT.silver); shell.rotation.x = PI / 2; shell.position.copy(g.BB); F.add(shell);
    addStand(F, g.BB.clone().lerp(g.ST, .86));

    /* 車架固定細節 */
    [-1, 1].forEach(s => F.add(zcyl(g.BB.x, g.BB.y, s * .05, .036, .014, MAT.silver, 16)));
    F.add(tube(g.HT.clone().addScaledVector(g.dir, -.012), g.HT.clone().addScaledVector(g.dir, .006), .0235, isBmx ? MAT.dark : MAT.silver, 14));
    F.add(tube(g.HB.clone().addScaledVector(g.dir, -.006), g.HB.clone().addScaledVector(g.dir, .014), .0235, isBmx ? MAT.dark : MAT.silver, 14));
    F.add(tube(g.HT.clone().addScaledVector(g.dir, -.014), g.HT.clone().addScaledVector(g.dir, -.05), .0175, MAT.dark, 12));
    {
        const sdn = new V3().subVectors(g.ST, g.BB).normalize();
        F.add(tube(g.ST.clone().addScaledVector(sdn, -.012), g.ST.clone().addScaledVector(sdn, .014), isRoad ? .0215 : .019, MAT.dark, 14));
        F.add(zcyl(g.ST.x + .02, g.ST.y + .004, 0, .006, .034, MAT.silver, 8));
    }
    [-1, 1].forEach(s => { const d = new Mesh(new THREE.BoxGeometry(.034, .044, .012), MAT.dark); d.position.set(g.RA.x - .006, g.RA.y + .004, s * .056); F.add(d); });
    if (cf.gears > 1) { // 水壺架 + 水壺
        const sdn = new V3().subVectors(g.ST, g.BB).normalize(), nn = P(sdn.y, -sdn.x); if (nn.x < 0) nn.multiplyScalar(-1);
        const c = g.BB.clone().addScaledVector(sdn, .27).addScaledVector(nn, .05); c.z = 0;
        F.add(tube(c.clone().addScaledVector(sdn, -.095), c.clone().addScaledVector(sdn, .095), .029, MAT.bottle, 14));
        F.add(tube(c.clone().addScaledVector(sdn, .095), c.clone().addScaledVector(sdn, .12), .014, MAT.orange, 12));
        F.add(tube(c.clone().addScaledVector(sdn, -.06), c.clone().addScaledVector(sdn, -.02), .032, MAT.dark, 12));
        F.add(tube(c.clone().addScaledVector(sdn, .04), c.clone().addScaledVector(sdn, .07), .032, MAT.dark, 12));
    }
    if (cf.decorate) cf.decorate({ F, g, cf, MF, MAT, P, V3, tube, zcyl, THREE, PI });
    B.bikeG.add(F);

    const reg = makeReg(B);
    const Cr = g.HB.clone().addScaledVector(g.dir, .02);

    /* 前叉 */
    reg('fork', () => {
        const G = new Grp(), FM = isBmx ? MAT.orange : MF;
        G.add(tube(g.FT, Cr, .011, isRoad ? MAT.dark : MAT.silver));
        G.add(tube(g.FT, g.FT.clone().addScaledVector(g.dir, -.012), .016, MAT.silver, 12));
        const crown = new Mesh(new THREE.BoxGeometry(.04, .03, .13), cf.susp ? MAT.dark : FM); crown.position.copy(Cr); G.add(crown);
        [-1, 1].forEach(s => {
            const a = P(Cr.x, Cr.y, s * .055), b = P(g.FA.x, g.FA.y, s * .055);
            if (cf.susp) { const m = a.clone().lerp(b, .5); G.add(tube(a, m, .017, MAT.silver), tube(m, b, .022, MAT.dark)); }
            else if (isRoad) G.add(FR(a, b, .014));
            else G.add(tube(a, b, isBmx ? .015 : .012, FM));
            const dd = new Mesh(new THREE.BoxGeometry(.03, .04, .012), isBmx ? MAT.orange : MAT.dark); dd.position.set(g.FA.x, g.FA.y + .004, s * .056); G.add(dd);
        });
        return G;
    }, [{ p: P(Cr.x + .01, Cr.y, .075), tool: 'allen' }]);

    /* 輪組 */
    const wheelB = (ax, rear) => () => {
        const G = new Grp(), sp = new Grp(); sp.position.copy(ax);
        sp.add(new Mesh(new THREE.TorusGeometry(cf.R - cf.tr, cf.tr, 12, 48), MAT.rubber));
        [-1, 1].forEach(s => { const sw = new Mesh(new THREE.TorusGeometry(cf.R - cf.tr * 1.6, .0025, 4, 48), MAT.stripe); sw.position.z = s * cf.tr * .82; sp.add(sw); });
        if (isBmx) { // 越野胎面凸塊
            const kg = new THREE.BoxGeometry(.012, .017, .05);
            for (let i = 0; i < 56; i++) { const a = i / 56 * PI * 2, k = new Mesh(kg, MAT.rubber); k.position.set(Math.cos(a) * (cf.R - .002), Math.sin(a) * (cf.R - .002), 0); k.rotation.z = a; sp.add(k); }
            for (let i = 0; i < 56; i++) { const a = (i + .5) / 56 * PI * 2;[-1, 1].forEach(s => { const k = new Mesh(kg, MAT.rubber); k.scale.set(.8, .9, .4); k.position.set(Math.cos(a) * (cf.R - .012), Math.sin(a) * (cf.R - .012), s * .027); k.rotation.z = a; sp.add(k); }); }
        }
        const rr = cf.R - 2 * cf.tr;
        sp.add(new Mesh(new THREE.TorusGeometry(rr, isRoad ? .012 : .007, 8, 48), isRoad ? MAT.dark : MAT.silver));
        const hub = new Mesh(new THREE.CylinderGeometry(.02, .02, .1, 12), isRoad ? MAT.dark : MAT.silver); hub.rotation.x = PI / 2; sp.add(hub);
        [-1, 1].forEach(s => sp.add(zcyl(0, 0, s * .032, .032, .006, isRoad ? MAT.dark : MAT.silver, 20)));
        const pts = [], NS = cf.spokes;
        for (let i = 0; i < NS; i++) {
            const side = i % 2 ? 1 : -1, ah = i / NS * PI * 2, ar = ah + (i % 4 < 2 ? .42 : -.42);
            pts.push(Math.cos(ah) * .032, Math.sin(ah) * .032, side * .032, Math.cos(ar) * rr, Math.sin(ar) * rr, 0);
        }
        const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: isBmx ? 0x6b3a1e : 0xcbd5e1 })); ln.raycast = () => { }; sp.add(ln);
        const vs = new Mesh(new THREE.CylinderGeometry(.0035, .0035, .03, 6), MAT.silver); vs.position.y = rr - .012; sp.add(vs);
        const vc = new Mesh(new THREE.CylinderGeometry(.007, .007, .016, 8), MAT.red); vc.position.y = rr - .033; sp.add(vc);
        const vt = new THREE.Object3D(); vt.position.set(0, rr - .04, 0); sp.add(vt); G.userData.vt = vt;
        if (rear) {
            const n = Math.max(1, Math.min(cf.gears, 9));
            for (let i = 0; i < n; i++) { const rad = cf.cog * (1.2 - .62 * (n > 1 ? i / (n - 1) : 0)); sp.add(zcyl(0, 0, .04 + i * .0075, rad, .005, i % 2 ? MAT.silver : (isRoad ? MAT.cassette : MAT.silver), 24)); }
            sp.add(zcyl(0, 0, .04 + n * .0075 + .004, .012, .008, MAT.dark, 10));
        }
        if (cf.disc) {
            const ro = new Mesh(new THREE.CylinderGeometry(.08, .08, .003, 28), MAT.silver); ro.rotation.x = PI / 2; ro.position.z = -.04; sp.add(ro);
            for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; sp.add(zcyl(Math.cos(a) * .058, Math.sin(a) * .058, -.04, .0055, .0045, MAT.dark, 8)); }
            sp.add(zcyl(0, 0, -.043, .024, .004, MAT.dark, 14));
        }
        const axle = new Mesh(new THREE.CylinderGeometry(.008, .008, .17, 8), MAT.silver); axle.rotation.x = PI / 2; axle.position.copy(ax);
        G.add(sp, axle);
        [-1, 1].forEach(s => G.add(zcyl(ax.x, ax.y, s * .082, .014, .012, MAT.silver, 6)));
        G.userData.spin = sp; return G;
    };
    reg('wheelF', wheelB(g.FA, false), axleNuts(g.FA));
    reg('wheelR', wheelB(g.RA, true), axleNuts(g.RA));

    /* 龍頭 + 把手 */
    const bc = P(g.FT.x + cf.sv[0], g.FT.y + cf.sv[1]);
    reg('bar', () => {
        const G = new Grp();
        G.add(tube(g.FT, bc, .017, MAT.dark));

        const fp = new Mesh(new THREE.BoxGeometry(.012, .045, .05), MAT.dark);
        fp.position.set(bc.x + .012, bc.y, 0);
        G.add(fp);

        [[-.016, .014], [.016, .014], [-.016, -.014], [.016, -.014]]
            .forEach(([dz, dy]) => {
                const b = new Mesh(
                    new THREE.CylinderGeometry(.0035, .0035, .006, 6),
                    MAT.silver
                );
                b.rotation.z = PI / 2;
                b.position.set(bc.x + .019, bc.y + dy, dz);
                G.add(b);
            });

        const row = (pts, m, rad) => {
            for (let i = 0; i < pts.length - 1; i++) {
                G.add(tube(pts[i], pts[i + 1], rad || (isRoad ? .0125 : .011), m));
            }
        };

        const smoothTube = (pts, radius, material, segments = 32) => {
            const curve = new THREE.CatmullRomCurve3(
                pts, false, 'centripetal'
            );
            G.add(new Mesh(
                new THREE.TubeGeometry(curve, segments, radius, 10, false),
                material
            ));
        };

        const roundedPiece = (center, sx, sy, sz, angle, material) => {
            const mesh = new Mesh(
                new THREE.SphereGeometry(1, 20, 12),
                material
            );
            mesh.position.copy(center);
            mesh.scale.set(sx, sy, sz);
            mesh.rotation.z = angle;
            G.add(mesh);
        };

        if (cf.bar === 'drop' && isRoad) {
            [-1, 1].forEach(s => {
                const at = (x, y, width = .208) => P(
                    bc.x + x, bc.y + y, s * width
                );

                /* 上把與下把用同一根連續曲線，避免接縫和折角。 */
                const tail = at(-.047, -.148);
                smoothTube([
                    at(0, 0, 0),
                    at(0, 0, .085),
                    at(.004, 0, .142),
                    at(.021, -.001, .185),
                    at(.052, -.004),
                    at(.083, -.012),
                    at(.100, -.040),
                    at(.097, -.077),
                    at(.075, -.113),
                    at(.042, -.140),
                    at(.010, -.148),
                    tail
                ], .0125, MAT.tape, 64);

                const cap = new Mesh(
                    new THREE.CylinderGeometry(.0127, .0127, .004, 16),
                    MAT.silver
                );
                cap.rotation.z = PI / 2;
                cap.position.copy(tail);
                G.add(cap);

                /* 握罩貼著上把延伸，前端略微抬高；不使用方塊。 */
                roundedPiece(at(.071, .004), .044, .017, .018, -.06, MAT.rubber);
                roundedPiece(at(.103, .012), .028, .018, .017, .36, MAT.rubber);
                roundedPiece(at(.110, -.015), .018, .020, .015, -.10, MAT.dark);

                /* 拉桿從握罩前方往下，末端朝下把方向微勾。 */
                const leverTip = at(.113, -.108, .211);
                smoothTube([
                    at(.122, -.013, .211),
                    at(.129, -.034, .211),
                    at(.131, -.061, .211),
                    at(.125, -.088, .211),
                    leverTip
                ], .0052, MAT.silver, 24);
                roundedPiece(leverTip, .0052, .0052, .0052, 0, MAT.silver);

                /* 讓煞車線從握罩底部出線，沿上把往頭管走。 */
                smoothTube([
                    at(.083, -.011, .199),
                    at(.052, -.013, .166),
                    at(.016, -.018, .106),
                    at(-.009, -.029, .056),
                    P(g.HB.x + .02, g.HB.y + .05, s * .03)
                ], .0035, MAT.dark, 28);
            });
        }
        else if (cf.bar === 'drop') {
            /* 非公路車若使用彎把，仍保留原本造型。 */
            [-1, 1].forEach(s => {
                row([
                    P(bc.x, bc.y, 0),
                    P(bc.x, bc.y, s * .21),
                    P(bc.x + .08, bc.y, s * .21),
                    P(bc.x + .1, bc.y - .07, s * .21),
                    P(bc.x + .04, bc.y - .15, s * .21),
                    P(bc.x - .02, bc.y - .15, s * .21)
                ], MAT.dark);

                const cap = new Mesh(
                    new THREE.SphereGeometry(.013, 8, 8),
                    MAT.silver
                );
                cap.position.set(bc.x - .02, bc.y - .15, s * .21);
                G.add(cap);
            });
        }
        else if (cf.bar === 'flat') {
            const mtbLever = cf.susp && cf.disc;
            row([P(bc.x, bc.y, -.3), P(bc.x, bc.y, .3)], MAT.dark);

            [-1, 1].forEach(s => {
                const at = (x, y, z) => P(bc.x + x, bc.y + y, s * z);

                // 握把與變速器沿用原位。
                G.add(tube(at(0, 0, .2), at(0, 0, .3), .017, MAT.rubber));
                const sh = new Mesh(new THREE.BoxGeometry(.035, .02, .03), MAT.dark);
                sh.position.copy(at(.01, -.02, .15));
                G.add(sh);

                if (!mtbLever) {
                    G.add(tube(at(.01, 0, .22), at(.09, -.02, .22), .0045, MAT.silver));
                    return;
                }

                // 手把夾環與煞車座：放在握把內側，拉桿從把手前方伸出。
                G.add(tube(at(0, 0, .181), at(0, 0, .199), .016, MAT.dark));

                const body = new Mesh(new THREE.SphereGeometry(1, 16, 10), MAT.dark);
                body.position.copy(at(.017, -.003, .191));
                body.scale.set(.022, .012, .015);
                G.add(body);

                const pivot = new Mesh(new THREE.SphereGeometry(.005, 12, 8), MAT.silver);
                pivot.position.copy(at(.028, .008, .192));
                G.add(pivot);

                // 短拉桿沿握把向外延伸，末端略往握把方向勾回。
                const tip = at(.037, -.009, .276);
                const blade = new THREE.CatmullRomCurve3([
                    at(.028, -.003, .192),
                    at(.039, -.006, .209),
                    at(.047, -.009, .236),
                    at(.045, -.010, .262),
                    tip
                ], false, 'centripetal');

                G.add(new Mesh(
                    new THREE.TubeGeometry(blade, 24, .0048, 10, false),
                    MAT.dark
                ));

                const cap = new Mesh(new THREE.SphereGeometry(.0055, 12, 8), MAT.dark);
                cap.position.copy(tip);
                G.add(cap);
            });
        }
        else { // BMX 升高把手
            const top = bc.y + .2, bx = bc.x - .05;
            [-1, 1].forEach(s => {
                row([P(bc.x, bc.y, s * .04), P(bx, top, s * .16)], MAT.orange, .012);
                G.add(tube(P(bx, top, s * .16), P(bx, top, s * .2), .012, MAT.orange));
                G.add(tube(P(bx, top, s * .2), P(bx, top, s * .31), .0175, MAT.rubber));
                const cap = new Mesh(
                    new THREE.SphereGeometry(.0185, 8, 8),
                    MAT.rubber
                );
                cap.position.set(bx, top, s * .31);
                G.add(cap);
            });
            G.add(tube(
                P(bx + .005, top - .07, -.14),
                P(bx + .005, top - .07, .14),
                .008, MAT.orange
            ));
        }

        return G;
    }, [
        { p: P(g.FT.x, g.FT.y + .02, .025), tool: 'allen' },
        { p: P(bc.x + .03, bc.y, .02), tool: 'allen' }
    ]);

    /* 曲柄 + 大盤 + 踏板 */
    const CL = .17, BB = g.BB, CA = cf.crankAng !== undefined ? cf.crankAng : -PI / 2, rx = Math.cos(CA) * CL, ry = Math.sin(CA) * CL;
    reg('crank', () => {
        const G = new Grp();
        const ring = new Mesh(new THREE.CylinderGeometry(cf.ring, cf.ring, .008, cf.gears > 1 ? 36 : 28), blk); ring.rotation.x = PI / 2; ring.position.set(BB.x, BB.y, .06); G.add(ring);
        G.add(zcyl(BB.x, BB.y, .06, cf.ring + .005, .004, MAT.silver, 48));
        if (isRoad) { const r2 = new Mesh(new THREE.CylinderGeometry(cf.ring * .72, cf.ring * .72, .008, 30), MAT.dark); r2.rotation.x = PI / 2; r2.position.set(BB.x, BB.y, .052); G.add(r2); }
        for (let i = 0; i < 4; i++) { const a = i * PI / 2; G.add(tube(P(BB.x, BB.y, .065), P(BB.x + Math.cos(a) * cf.ring * .8, BB.y + Math.sin(a) * cf.ring * .8, .065), .006, MAT.dark)); }
        for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .3; G.add(zcyl(BB.x + Math.cos(a) * cf.ring * .55, BB.y + Math.sin(a) * cf.ring * .55, .067, .0045, .006, MAT.silver, 6)); }
        const ar = isRoad ? .017 : .015;
        G.add(tube(P(BB.x, BB.y, .075), P(BB.x + rx, BB.y + ry, .09), ar, MAT.dark), tube(P(BB.x, BB.y, -.075), P(BB.x - rx, BB.y - ry, -.09), ar, MAT.dark));
        G.add(zcyl(BB.x + rx, BB.y + ry, .09, .014, .014, MAT.dark, 12), zcyl(BB.x - rx, BB.y - ry, -.09, .014, .014, MAT.dark, 12));
        G.add(zcyl(BB.x, BB.y, .098, .012, .008, MAT.silver, 10), zcyl(BB.x, BB.y, -.098, .012, .008, MAT.silver, 10));
        const ax = new Mesh(new THREE.CylinderGeometry(.01, .01, .2, 8), MAT.silver); ax.rotation.x = PI / 2; ax.position.copy(BB); G.add(ax);
        return G;
    }, [{ p: P(BB.x, BB.y, .105), tool: 'allen' }, { p: P(BB.x, BB.y, -.105), tool: 'allen' }]);
    const pedalB = s => () => { const G = new Grp(); addPedal(G, BB.x + s * rx, BB.y + s * ry, s, isBmx ? MAT.red : MAT.orange); return G; };
    reg('pedalR', pedalB(1), [{ p: P(BB.x + rx, BB.y + ry, .19), tool: 'wrench', nm: 35 }]);
    reg('pedalL', pedalB(-1), [{ p: P(BB.x - rx, BB.y - ry, -.19), tool: 'wrench', nm: 35 }]);

    /* 後變速器(單速車款沒有) */
    if (cf.steps.includes('derail')) reg('derail', () => makeDerail(g.RA, isRoad ? MAT.dark : MAT.silver), [{ p: P(g.RA.x + .012, g.RA.y, .095), tool: 'allen' }]);

    /* 鏈條(加粗版) */
    reg('chain', () => { const G = new Grp(); chainLoop(G, g.BB, cf.ring, g.RA, cf.cog, .062); return G; }, []);

    /* 座管 + 坐墊 */
    const sd = new V3().subVectors(g.ST, g.BB).normalize(), stop = g.ST.clone().addScaledVector(sd, cf.post);
    reg('seat', () => {
        const G = new Grp();
        G.add(tube(g.ST.clone().addScaledVector(sd, -.06), stop, isRoad ? .015 : .013, (isRoad || isBmx) ? MAT.dark : MAT.silver));
        const s = new Mesh(new THREE.BoxGeometry(cf.sad, .035, .12), MAT.saddle); s.position.set(stop.x - .01, stop.y + .03, 0); G.add(s);
        const n = new Mesh(new THREE.BoxGeometry(.07, .028, .05), MAT.saddle); n.position.set(stop.x + cf.sad / 2, stop.y + .032, 0); G.add(n);
        const tail = new Mesh(new THREE.CylinderGeometry(.06, .06, .035, 16), MAT.saddle); tail.position.set(stop.x - .01 - cf.sad / 2, stop.y + .03, 0); G.add(tail);
        [-1, 1].forEach(z => { G.add(tube(P(stop.x - cf.sad * .42, stop.y + .01, z * .03), P(stop.x + cf.sad * .38, stop.y + .01, z * .015), .0035, MAT.silver)); });
        const cl = new Mesh(new THREE.BoxGeometry(.04, .016, .04), MAT.dark); cl.position.set(stop.x, stop.y + .008, 0); G.add(cl);
        return G;
    }, [{ p: P(g.ST.x, g.ST.y + .006, .03), tool: 'allen' }, { p: P(stop.x, stop.y + .014, .03), tool: 'allen' }]);

    /* 煞車：碟煞卡鉗，或輪圈夾器與煞車線 */
    const discBrake = front => {
        const ax = front ? g.FA : g.RA;
        const cp = P(ax.x, ax.y + .075, -.055);
        return {
            b: () => {
                const G = new Grp();
                const m = new Mesh(
                    new THREE.BoxGeometry(.04, .06, .035), MAT.dark
                );
                m.position.copy(cp);
                G.add(m);

                const adp = new Mesh(
                    new THREE.BoxGeometry(.035, .02, .012), MAT.silver
                );
                adp.position.set(cp.x, cp.y + .035, cp.z + .01);
                G.add(adp);

                G.add(tube(
                    P(cp.x, cp.y + .03, cp.z),
                    P(cp.x + .02, cp.y + .07, cp.z + .04),
                    .004, MAT.silver
                ));
                G.add(tube(
                    P(cp.x + .02, cp.y + .07, cp.z + .04),
                    P(cp.x + .05, cp.y + .12, cp.z + .07),
                    .0035, MAT.dark
                ));
                return G;
            },
            bolts: [
                { p: P(cp.x - .012, cp.y + .01, -.078), tool: 'allen' },
                { p: P(cp.x + .012, cp.y + .01, -.078), tool: 'allen' }
            ]
        };
    };

    // 保留原有把手端接點，與 BMX 升高把手的握把內端對齊。
    const E1 = P(bc.x - .05, bc.y + .2, -.2);

    const bmxRearCable = (caliper, lever) => {
        // 用實際上管兩端計算走線，不綁死車架的絕對座標。
        const underTop = t => {
            const p = g.ST.clone().lerp(g.HT, t);
            p.y -= cf.ft + .008;
            p.z = -.014;
            return p;
        };

        // rimBrake() 要求控制點由夾器排到把手，不含兩端。
        return [
            P(caliper.x + .018, caliper.y + .017, -.027),
            P(caliper.x + .065, caliper.y + .024, -.043),
            P(g.ST.x + .024, g.ST.y - .032, -.033),
            underTop(.26),
            underTop(.52),
            underTop(.77),
            underTop(.88),
            // 從上管下方繞到頭管側面，留一小段轉向弧。
            P(g.HT.x - .017, g.HT.y - .021, -.032),
            P(g.HT.x + .031, g.HT.y + .013, -.052),
            P(g.FT.x + .052, g.FT.y + .061, -.084),
            P(lever.x + .034, lever.y - .065, lever.z + .026)
        ];
    };

    const brakeB = front => {
        if (cf.disc) return discBrake(front);

        const ax = front ? g.FA : g.RA;
        if (key === 'bmx' && !front) {
            return rimBrake(ax, cf.R, cf.tr, E1, bmxRearCable);
        }
        return rimBrake(ax, cf.R, cf.tr, E1);
    };

    if (cf.steps.includes('brakeF')) {
        const b = brakeB(true);
        reg('brakeF', b.b, b.bolts);
    }
    {
        const b = brakeB(false);
        reg('brakeR', b.b, b.bolts);
    }

    B.bikeG.scale.setScalar(KS);
    B.bikeG.position.y = LIFT * KS;
    return B;
}

/* =====================================================================
   協力車（加長交叉車架、雙曲柄、雙座墊、同步鏈條）
   ===================================================================== */
registerBike('tandem', {
    name: { zh: '協力車', en: 'Tandem Bike' },
    desc: {
        zh: '深藍灰加長交叉車架，配有兩組曲柄與踏板、兩個把手、兩個座墊和同步鏈條。',
        en: 'A long dark blue-gray crossover frame with two cranksets, two pedal pairs, two handlebars, two saddles, and a timing chain.'
    },
    icon: 'fa-user-group',
    col: 0x34465c,
    fixedColor: true,
    R: .26, tr: .02, gears: 7, disc: false,
    psi: [50, 70], psiMax: 100, diff: 3, par: 660, bolt: .85, base: 1300,
    steps: [
        'fork', 'wheelF', 'wheelR', 'bar', 'bar2', 'crank',
        'pedalR', 'pedalL', 'derail', 'chain', 'seat', 'seat2',
        'brakeF', 'brakeR', 'tune', 'pump'
    ],

    builder({ B, F, cf, MF, reg }) {
        const PI = Math.PI, Mesh = THREE.Mesh, Grp = THREE.Group;

        // 前段整體前移 .18，後段整體後移 .04。
        const frontX = .18, rearX = -.04;
        const g = {
            RA: P(-.62 + rearX, .26),
            FA: P(.72 + frontX, .26),
            HT: P(.58 + frontX, .80)
        };
        g.dir = new V3().subVectors(g.FA, g.HT).normalize();
        g.HB = g.HT.clone().addScaledVector(g.dir, .12);
        g.FT = g.HT.clone().addScaledVector(g.dir, -.07);
        B.g = g;

        const B1 = P(.28 + frontX, .27), B2 = P(-.25 + rearX, .27);
        const ST1 = P(.17 + frontX, .78), ST2 = P(-.36 + rearX, .76);
        const L = (a, b, r, za = 0, zb = za) =>
            tube(P(a.x, a.y, za), P(b.x, b.y, zb), r, MF);

        /* 加長交叉車架；無後貨架與包包 */
        const rearBrace = ST2.clone().lerp(B2, .16);
        F.add(
            L(B2, g.HT, .021),
            L(rearBrace, B1, .017),
            L(B2, ST2, .019),
            L(B1, ST1, .019),
            L(B2, B1, .021),
            L(B1, g.HB, .024),
            L(g.HB, g.HT, .026)
        );

        [-1, 1].forEach(s => F.add(
            L(B2, g.RA, .013, s * .035, s * .055),
            L(ST2, g.RA, .011, s * .02, s * .055)
        ));

        [B1, B2].forEach(b => F.add(
            zcyl(b.x, b.y, 0, .03, .09, MAT.silver, 12)
        ));

        F.add(
            tube(
                g.HT.clone().addScaledVector(g.dir, -.012),
                g.HT.clone().addScaledVector(g.dir, .006),
                .0235, MAT.silver, 14
            ),
            tube(
                g.HB.clone().addScaledVector(g.dir, -.006),
                g.HB.clone().addScaledVector(g.dir, .014),
                .0235, MAT.silver, 14
            ),
            tube(
                g.HT.clone().addScaledVector(g.dir, -.014),
                g.HT.clone().addScaledVector(g.dir, -.05),
                .0175, MAT.dark, 12
            )
        );

        [-1, 1].forEach(s => {
            const d = new Mesh(new THREE.BoxGeometry(.034, .044, .012), MAT.dark);
            d.position.set(g.RA.x - .006, g.RA.y + .004, s * .056);
            F.add(d);
        });

        addStand(F, B2.clone().lerp(ST2, .55));

        const Cr = g.HB.clone().addScaledVector(g.dir, .02);
        reg('fork', () => makeFork(g, Cr, MF, .014), [
            { p: P(Cr.x + .01, Cr.y, .075), tool: 'allen' }
        ]);
        reg('wheelF',
            makeWheel({ ax: g.FA, R: cf.R, tr: cf.tr, spokes: 36 }),
            axleNuts(g.FA)
        );
        reg('wheelR',
            makeWheel({ ax: g.RA, R: cf.R, tr: cf.tr, spokes: 36, cass: 7, cog: .04 }),
            axleNuts(g.RA)
        );

        /* 機長把手 */
        const bc = P(g.FT.x - .04, g.FT.y + .14);
        reg('bar', () => {
            const G = new Grp();
            G.add(tube(g.FT, bc, .017, MAT.dark));
            G.add(tube(P(bc.x, bc.y, -.26), P(bc.x, bc.y, .26), .011, MAT.dark));
            [-1, 1].forEach(s => {
                G.add(tube(P(bc.x, bc.y, s * .18), P(bc.x, bc.y, s * .26), .017, MAT.rubber));
                G.add(tube(P(bc.x + .01, bc.y, s * .2), P(bc.x + .09, bc.y - .02, s * .2), .0045, MAT.silver));
            });
            return G;
        }, [
            { p: P(g.FT.x, g.FT.y + .02, .025), tool: 'allen' },
            { p: P(bc.x + .02, bc.y, .02), tool: 'allen' }
        ]);

        /* 後座把手：接在前座座桿，把位朝後座延伸 */
        const s0 = P(.158 + frontX, .83);
        const s1 = P(-.08 + rearX + .08, .90);
        reg('bar2', () => {
            const G = new Grp();
            G.add(tube(s0, s1, .014, MAT.dark));
            G.add(tube(P(s1.x, s1.y, -.2), P(s1.x, s1.y, .2), .011, MAT.dark));
            [-1, 1].forEach(s => {
                G.add(tube(P(s1.x, s1.y, s * .14), P(s1.x, s1.y, s * .2), .017, MAT.rubber));
            });
            return G;
        }, [
            { p: P(s0.x, s0.y, .03), tool: 'allen' },
            { p: P(s1.x + .015, s1.y - .004, .02), tool: 'allen' }
        ]);

        /* 兩組曲柄 */
        const CL = .17, CA = -.6;
        const rx = Math.cos(CA) * CL, ry = Math.sin(CA) * CL;

        const ringAt = (G, b, z, rad) => {
            const c = new Mesh(new THREE.CylinderGeometry(rad, rad, .008, 36), MAT.dark);
            c.rotation.x = PI / 2;
            c.position.set(b.x, b.y, z);
            G.add(c, zcyl(b.x, b.y, z, rad + .005, .004, MAT.silver, 48));
        };

        reg('crank', () => {
            const G = new Grp();
            [B1, B2].forEach(b => {
                G.add(
                    tube(P(b.x, b.y, .075), P(b.x + rx, b.y + ry, .09), .016, MAT.dark),
                    tube(P(b.x, b.y, -.075), P(b.x - rx, b.y - ry, -.09), .016, MAT.dark),
                    zcyl(b.x + rx, b.y + ry, .09, .014, .014, MAT.dark, 12),
                    zcyl(b.x - rx, b.y - ry, -.09, .014, .014, MAT.dark, 12),
                    zcyl(b.x, b.y, .098, .012, .008, MAT.silver, 10),
                    zcyl(b.x, b.y, -.098, .012, .008, MAT.silver, 10)
                );

                const ax = new Mesh(new THREE.CylinderGeometry(.01, .01, .2, 8), MAT.silver);
                ax.rotation.x = PI / 2;
                ax.position.set(b.x, b.y, 0);
                G.add(ax);
            });

            ringAt(G, B2, .06, .105);
            ringAt(G, B2, .052, .075);
            ringAt(G, B1, -.06, .07);
            ringAt(G, B2, -.06, .07);

            for (let i = 0; i < 4; i++) {
                const a = i * PI / 2;
                G.add(tube(
                    P(B2.x, B2.y, .065),
                    P(B2.x + Math.cos(a) * .085, B2.y + Math.sin(a) * .085, .065),
                    .006, MAT.dark
                ));
            }
            return G;
        }, [
            { p: P(B1.x, B1.y, .105), tool: 'allen' },
            { p: P(B1.x, B1.y, -.105), tool: 'allen' },
            { p: P(B2.x, B2.y, .105), tool: 'allen' },
            { p: P(B2.x, B2.y, -.105), tool: 'allen' }
        ]);

        /* 左右各裝兩個踏板 */
        const pedalB = s => () => {
            const G = new Grp();
            [B1, B2].forEach(b => addPedal(G, b.x + s * rx, b.y + s * ry, s, MAT.orange));
            return G;
        };
        reg('pedalR', pedalB(1), [B1, B2].map(b => ({
            p: P(b.x + rx, b.y + ry, .19), tool: 'wrench', nm: 35
        })));
        reg('pedalL', pedalB(-1), [B1, B2].map(b => ({
            p: P(b.x - rx, b.y - ry, -.19), tool: 'wrench', nm: 35
        })));

        reg('derail', () => makeDerail(g.RA, MAT.dark), [
            { p: P(g.RA.x + .012, g.RA.y, .095), tool: 'allen' }
        ]);

        /* 右側驅動後輪，左側同步前後曲柄 */
        reg('chain', () => {
            const G = new Grp();
            chainLoop(G, B2, .105, g.RA, .04, .062);
            chainLoop(G, B1, .07, B2, .07, -.062);
            return G;
        }, []);

        const s1p = makeSeatPart(ST1, B1, .16, .26);
        reg('seat', s1p.b, s1p.bolts);
        const s2p = makeSeatPart(ST2, B2, .15, .26);
        reg('seat2', s2p.b, s2p.bolts);

        const E1 = P(bc.x, bc.y, -.2);

        /* =============================================================
           煞車線路徑(座標都是車架座標,未乘 KS)
           想微調線的位置,只改下面各點的數字:
           - 第三個數字是側向 z,負值表示靠左側外面,避免穿進車管
           - 第二個數字是高度 y
           ============================================================= */

        /* 後煞車線:後夾器 → 下到後中軸附近 → 貼著斜管上緣往前爬 → 繞到頭管後方 → 機長把手
           所有點的 z=-.045 是離管子側面的距離,線不會穿進車管 */
        const rearRoute = () => [
            P(-.40, .36, -.045),   // 夾器出來,沿後座管外側往下
            P(-.25, .32, -.045),   // 到斜管起點附近
            P(-.10, .40, -.045),   // 貼斜管上緣(以下四點都在斜管上方 .028)
            P(.10, .50, -.045),
            P(.30, .60, -.045),
            P(.50, .71, -.045),
            P(.65, .78, -.055),   // 到頭管下方
            P(.68, .90, -.07)     // 沿龍頭後方往上,接機長把手
        ];


        /* 前煞車:夾器與安裝點一起轉向叉冠 */
        {
            const ax = g.FA;
            const angle = Math.atan2(Cr.y - ax.y, Cr.x - ax.x) - .7;

            const rotateAtAxle = (p, a) => {
                const x = p.x - ax.x, y = p.y - ax.y;
                const c = Math.cos(a), s = Math.sin(a);
                return P(ax.x + x * c - y * s, ax.y + x * s + y * c, p.z);
            };

            /* 前煞車線:夾器 → 貼著頭管前緣往上 → 到機長把手。
               夾器整組會被旋轉,所以路徑點先反向旋轉,轉回來後剛好是下面寫的位置 */
            const frontWorld = [
                P(.835, .60, -.03),   // 叉冠前方
                P(.835, .72, -.05),   // 頭管前緣外側
                P(.80, .86, -.09),    // 龍頭前方
                P(.74, .97, -.14)     // 接近把手
            ];
            const frontRoute = () => frontWorld.map(p => rotateAtAxle(p, -angle));

            const front = rimBrake(
                ax, cf.R, cf.tr,
                rotateAtAxle(E1, -angle),
                frontRoute
            );
            reg('brakeF', () => {
                const pivot = new Grp();
                const offset = new Grp();
                pivot.position.set(ax.x, ax.y, 0);
                pivot.rotation.z = angle;
                offset.position.set(-ax.x, -ax.y, 0);
                offset.add(typeof front.b === 'function' ? front.b() : front.b);
                pivot.add(offset);
                return pivot;
            }, front.bolts.map(bolt => ({
                ...bolt,
                p: rotateAtAxle(bolt.p, angle)
            })));
        }

        /* 後煞車:使用上面的 rearRoute */
        {
            const rear = rimBrake(g.RA, cf.R, cf.tr, E1, rearRoute);
            reg('brakeR', rear.b, rear.bolts);
        }

    }
});
/* =====================================================================
   🆕 三輪車(兒童三輪車:前輪驅動、雙後輪、塑膠座椅、鈴鐺)
   ===================================================================== */
registerBike('trike', {
    name: { zh: '三輪車', en: 'Tricycle' },
    desc: { zh: '兒童三輪車:踏板直接裝在前輪,兩顆後輪、塑膠座椅與小鈴鐺。零件少,適合新手上路。', en: 'Kids\' trike: pedals mount straight on the front wheel, twin rear wheels, a molded seat and a little bell. Few parts — great for beginners.' },
    icon: 'fa-baby', col: 0x6ee7c8,
    R: .16, tr: .03, gears: 1, disc: false,
    psi: [15, 20], psiMax: 30, diff: 1, par: 300, bolt: 1.2, base: 420,
    steps: ['fork', 'wheelF', 'wheelR', 'bar', 'bell', 'pedalR', 'pedalL', 'seat', 'pump'],
    builder({ B, F, cf, MF, reg }) {
        const PI = Math.PI, Mesh = THREE.Mesh, Grp = THREE.Group;
        const g = { FA: P(.34, .16), RA: P(-.30, .12), HT: P(.27, .50) };
        g.dir = new V3().subVectors(g.FA, g.HT).normalize();
        g.HB = g.HT.clone().addScaledVector(g.dir, .14);
        g.FT = g.HT.clone().addScaledVector(g.dir, -.07);
        B.g = g;
        /* 車架:頭管 + 彎曲主管通到後軸 */
        F.add(tube(g.HT.clone().addScaledVector(g.dir, -.01), g.HB, .026, MF, 12));
        F.add(curveTube([P(g.HB.x, g.HB.y), P(.18, .31), P(.02, .29), P(-.15, .22), P(-.30, .12)], .022, MF));
        F.add(zcyl(g.RA.x, g.RA.y, 0, .03, .1, MAT.silver, 12));
        const bt = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: .4, metalness: .1 }); // 小水壺(裝飾)
        F.add(tube(P(.13, .34, .06), P(.04, .31, .06), .03, bt, 14));
        F.add(tube(P(.10, .325, .06), P(.07, .318, .06), .034, MAT.dark, 12));
        addStand(F, P(.05, .29));

        const Cr = g.HB.clone().addScaledVector(g.dir, .02);
        reg('fork', () => makeFork(g, Cr, MF, .014), [{ p: P(Cr.x + .01, Cr.y, .075), tool: 'allen' }]);
        reg('wheelF', makeWheel({ ax: g.FA, R: cf.R, tr: cf.tr, spokes: 6, cross: .3, hubR: .03, rimT: .012, seg: 40 }), axleNuts(g.FA));
        /* 後軸:左右兩顆輪子共用一根長軸 */
        reg('wheelR', makeWheel({ ax: g.RA, R: .12, tr: .026, spokes: 6, cross: .3, hubR: .03, rimT: .012, seg: 40, pair: [-.2, .2], axL: .56 }), axleNuts(g.RA, .275));

        /* 把手:細長龍頭 + 橫把 */
        const bc = P(.236, .70);
        reg('bar', () => {
            const G = new Grp();
            G.add(tube(g.FT, bc, .016, MAT.dark));
            G.add(tube(P(bc.x, bc.y, -.2), P(bc.x, bc.y, .2), .012, MAT.dark));
            [-1, 1].forEach(s => G.add(tube(P(bc.x, bc.y, s * .14), P(bc.x, bc.y, s * .2), .019, MAT.rubber)));
            return G;
        }, [{ p: P(g.FT.x, g.FT.y + .02, .025), tool: 'allen' }, { p: P(bc.x + .02, bc.y, .02), tool: 'allen' }]);
        /* 鈴鐺 */
        reg('bell', () => {
            const G = new Grp();
            const base = new Mesh(new THREE.CylinderGeometry(.03, .03, .015, 16), MAT.gold); base.position.set(bc.x, bc.y + .03, .07); G.add(base);
            const dome = new Mesh(new THREE.SphereGeometry(.035, 16, 10, 0, PI * 2, 0, PI / 2), MAT.red); dome.position.set(bc.x, bc.y + .038, .07); G.add(dome);
            G.add(zcyl(bc.x, bc.y + .012, .07, .012, .03, MAT.dark, 8));
            return G;
        }, [{ p: P(bc.x + .02, bc.y + .02, .07), tool: 'allen' }]);

        /* 前輪踏板(曲柄臂直接接在前輪軸心) */
        const CL = .11, CA = -1.0, rx = Math.cos(CA) * CL, ry = Math.sin(CA) * CL, FA = g.FA;
        const pedalB = s => () => {
            const G = new Grp(), px = FA.x + s * rx, py = FA.y + s * ry;
            G.add(tube(P(FA.x, FA.y, s * .09), P(px, py, s * .09), .01, MAT.dark));
            addPedal(G, px, py, s, MAT.red); return G;
        };
        reg('pedalR', pedalB(1), [{ p: P(FA.x + rx, FA.y + ry, .19), tool: 'wrench', nm: 35 }]);
        reg('pedalL', pedalB(-1), [{ p: P(FA.x - rx, FA.y - ry, -.19), tool: 'wrench', nm: 35 }]);

        /* 塑膠桶型座椅 */
        const sp = P(-.02, .275);
        reg('seat', () => {
            const G = new Grp();
            G.add(tube(P(sp.x, sp.y, 0), P(sp.x, sp.y + .08, 0), .016, MAT.dark));
            const base = new Mesh(new THREE.BoxGeometry(.22, .03, .2), MAT.plastic); base.position.set(sp.x - .01, sp.y + .095, 0); G.add(base);
            const back = new Mesh(new THREE.BoxGeometry(.03, .17, .2), MAT.plastic); back.position.set(sp.x - .12, sp.y + .18, 0); back.rotation.z = -.2; G.add(back);
            [-1, 1].forEach(s => { const lip = new Mesh(new THREE.BoxGeometry(.22, .06, .02), MAT.plastic); lip.position.set(sp.x - .02, sp.y + .12, s * .1); G.add(lip); });
            return G;
        }, [{ p: P(sp.x, sp.y + .01, .03), tool: 'allen' }, { p: P(sp.x, sp.y + .06, .03), tool: 'allen' }]);
    }
});

/* =====================================================================
   🆕 古董紳士車(大前輪小後輪,踏板直接裝在前輪軸心)
   ===================================================================== */
registerBike('penny', {
    name: { zh: '古董紳士車', en: 'Penny-Farthing' },
    desc: { zh: '十九世紀的高輪車:巨大的前輪、迷你後輪、彎曲的背骨車架。沒有鏈條也沒有變速,但要爬到高處裝零件。', en: 'A 19th-century high-wheeler: giant front wheel, tiny rear wheel, curved backbone frame. No chain, no gears — but the parts are up high.' },
    icon: 'fa-user-tie', col: 0x1f2937,
    R: .55, tr: .012, gears: 1, disc: false,
    psi: [40, 55], psiMax: 80, diff: 2, par: 420, bolt: 1, base: 850,
    steps: ['fork', 'wheelF', 'wheelR', 'bar', 'pedalR', 'pedalL', 'seat', 'pump'],
    builder({ B, F, cf, MF, reg }) {
        const PI = Math.PI, Mesh = THREE.Mesh, Grp = THREE.Group;
        const g = { FA: P(0, .55), RA: P(-.8, .14) }; B.g = g;
        /* 背骨車架:從頭管彎到小後輪(全程在大輪外側,不會穿過輪子) */
        F.add(curveTube([P(-.03, 1.16), P(-.22, 1.12), P(-.45, .99), P(-.64, .78), P(-.76, .52), P(-.8, .3)], .014, MF));
        F.add(tube(P(0, 1.125, 0), P(0, 1.2, 0), .024, MAT.dark, 12)); // 頭管套筒
        [-1, 1].forEach(s => {
            F.add(tube(P(-.8, .3, 0), P(-.8, .14, s * .056), .01, MF));
            const d = new Mesh(new THREE.BoxGeometry(.03, .04, .012), MAT.dark); d.position.set(-.8, .144, s * .062); F.add(d);
        });
        const step = new Mesh(new THREE.BoxGeometry(.05, .012, .07), MAT.dark); step.position.set(-.74, .5, .03); F.add(step); // 上車踏腳
        addStand(F, P(-.6, .82));

        /* 前叉 + 轉向軸(叉腳在大輪兩側) */
        reg('fork', () => {
            const G = new Grp();
            [-1, 1].forEach(s => {
                G.add(tube(P(0, 1.125, s * .06), P(0, .55, s * .06), .012, MAT.dark));
                const dd = new Mesh(new THREE.BoxGeometry(.03, .04, .012), MAT.dark); dd.position.set(0, .554, s * .062); G.add(dd);
            });
            const cr = new Mesh(new THREE.BoxGeometry(.04, .03, .13), MF); cr.position.set(0, 1.125, 0); G.add(cr);
            G.add(tube(P(0, 1.125, 0), P(0, 1.22, 0), .015, MAT.silver, 12));
            return G;
        }, [{ p: P(.012, 1.19, .03), tool: 'allen' }]);

        /* 輪組:大前輪(60 根輻條) + 小後輪(20 根) */
        reg('wheelF', makeWheel({ ax: g.FA, R: cf.R, tr: cf.tr, spokes: 60, hubR: .04, seg: 72, cross: .3, rimT: .007, spokeCol: 0x9ca3af }), axleNuts(g.FA));
        reg('wheelR', makeWheel({ ax: g.RA, R: .14, tr: .012, spokes: 20, hubR: .02, seg: 40, rimT: .006, spokeCol: 0x9ca3af }), axleNuts(g.RA));

        /* 把手 */
        reg('bar', () => {
            const G = new Grp();
            G.add(tube(P(0, 1.2, 0), P(0, 1.26, 0), .013, MAT.dark));
            G.add(tube(P(0, 1.26, -.24), P(0, 1.26, .24), .011, MAT.dark));
            [-1, 1].forEach(s => {
                G.add(tube(P(0, 1.26, s * .17), P(0, 1.26, s * .24), .017, MAT.rubber));
                G.add(tube(P(.02, 1.26, s * .12), P(.1, 1.235, s * .12), .0045, MAT.silver));
            });
            return G;
        }, [{ p: P(.012, 1.215, .02), tool: 'allen' }, { p: P(.012, 1.255, .03), tool: 'allen' }]);

        /* 踏板:曲柄臂直接接在大輪軸心 */
        const CL = .15, CA = -1.2, rx = Math.cos(CA) * CL, ry = Math.sin(CA) * CL, FA = g.FA;
        const pedalB = s => () => {
            const G = new Grp(), px = FA.x + s * rx, py = FA.y + s * ry;
            G.add(tube(P(FA.x, FA.y, s * .09), P(px, py, s * .09), .012, MAT.dark));
            addPedal(G, px, py, s, MAT.gold); return G;
        };
        reg('pedalR', pedalB(1), [{ p: P(FA.x + rx, FA.y + ry, .19), tool: 'wrench', nm: 35 }]);
        reg('pedalL', pedalB(-1), [{ p: P(FA.x - rx, FA.y - ry, -.19), tool: 'wrench', nm: 35 }]);

        /* 皮革坐墊(裝在背骨上、頭管後方) */
        const sp = makeSeatPart(P(-.22, 1.12), P(-.22, 1.0), .04, .26, MAT.leather);
        reg('seat', sp.b, sp.bolts);
    }
});

/* =====================================================================
   📌 新增標準車款範例(貼到上方「車種登錄」區):
   registerBike('city',{
     name:{zh:'通勤車',en:'City Bike'},
     desc:{zh:'直立騎姿、平把、單速。',en:'Upright, flat bar, single speed.'},
     icon:'fa-bicycle',col:0xa855f7,
     R:.34,tr:.025,ft:.02,rax:-.42,fax:.6,bb:.28,stx:-.15,sty:.78,hx:.45,hy:.80,hl:.12,
     ring:.09,cog:.045,gears:1,disc:false,bar:'flat',sv:[.06,.03],post:.16,sad:.26,
     psi:[50,65],psiMax:90,diff:1,par:380,bolt:1,base:600,
     steps:['fork','wheelF','wheelR','bar','crank','pedalR','pedalL','chain','seat','brakeR','tune','pump']
   });
   特殊車款:加 builder({B,F,cf,MF,reg}){...},參考協力車、三輪車、紳士車。
   builder 必須設定 B.g={FA,RA},並至少註冊 wheelF、wheelR 兩個零件(打氣步驟會用)。
   ===================================================================== */
/* END OF FILE — 看到這行代表檔案完整 */
