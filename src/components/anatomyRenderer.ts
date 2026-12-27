export type Pt = [number, number];

export interface Vec2 {
  x: number;
  y: number;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

export function dist(a: Pt, b: Pt): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function unitDir(a: Pt, b: Pt): Vec2 {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d };
}

function fmt(n: number): string {
  return n.toFixed(1);
}

/**
 * Generates a smooth, organically tapered cubic-Bezier limb silhouette
 * (no boxy rectangles or uniform straight lines).
 * `bulgeL` / `bulgeR` add anatomical muscle curvature along left/right sides.
 */
export function buildTaperedLimb(
  p0: Pt,
  p1: Pt,
  r0: number,
  r1: number,
  bulgeL = 0,
  bulgeR = 0,
  midT = 0.4
): string {
  const d = dist(p0, p1);
  if (d < 0.5) {
    const r = Math.max(r0, r1);
    return `M ${fmt(p0[0] - r)} ${fmt(p0[1])} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(
      p0[0] + r
    )} ${fmt(p0[1])} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(p0[0] - r)} ${fmt(
      p0[1]
    )} Z`;
  }

  const u = unitDir(p0, p1);
  const n: Vec2 = { x: -u.y, y: u.x }; // left perpendicular

  const sL: Pt = [p0[0] + n.x * r0, p0[1] + n.y * r0];
  const sR: Pt = [p0[0] - n.x * r0, p0[1] - n.y * r0];
  const eL: Pt = [p1[0] + n.x * r1, p1[1] + n.y * r1];
  const eR: Pt = [p1[0] - n.x * r1, p1[1] - n.y * r1];

  const rMid = lerp(r0, r1, midT);
  const m1T = Math.max(0.18, midT - 0.14);
  const m2T = Math.min(0.84, midT + 0.24);

  const lC1: Pt = [
    lerp(p0[0], p1[0], m1T) + n.x * (rMid + bulgeL),
    lerp(p0[1], p1[1], m1T) + n.y * (rMid + bulgeL),
  ];
  const lC2: Pt = [
    lerp(p0[0], p1[0], m2T) + n.x * (lerp(r0, r1, m2T) + bulgeL * 0.42),
    lerp(p0[1], p1[1], m2T) + n.y * (lerp(r0, r1, m2T) + bulgeL * 0.42),
  ];

  const rC1: Pt = [
    lerp(p0[0], p1[0], m2T) - n.x * (lerp(r0, r1, m2T) + bulgeR * 0.42),
    lerp(p0[1], p1[1], m2T) - n.y * (lerp(r0, r1, m2T) + bulgeR * 0.42),
  ];
  const rC2: Pt = [
    lerp(p0[0], p1[0], m1T) - n.x * (rMid + bulgeR),
    lerp(p0[1], p1[1], m1T) - n.y * (rMid + bulgeR),
  ];

  // Smooth rounded endcaps using outward perpendicular pull
  const cap0 = r0 * 0.85;
  const cap1 = r1 * 0.85;
  const eTipL: Pt = [eL[0] + u.x * cap1, eL[1] + u.y * cap1];
  const eTipR: Pt = [eR[0] + u.x * cap1, eR[1] + u.y * cap1];
  const sTipR: Pt = [sR[0] - u.x * cap0, sR[1] - u.y * cap0];
  const sTipL: Pt = [sL[0] - u.x * cap0, sL[1] - u.y * cap0];

  return [
    `M ${fmt(sL[0])} ${fmt(sL[1])}`,
    `C ${fmt(lC1[0])} ${fmt(lC1[1])}, ${fmt(lC2[0])} ${fmt(lC2[1])}, ${fmt(eL[0])} ${fmt(eL[1])}`,
    `C ${fmt(eTipL[0])} ${fmt(eTipL[1])}, ${fmt(eTipR[0])} ${fmt(eTipR[1])}, ${fmt(eR[0])} ${fmt(eR[1])}`,
    `C ${fmt(rC1[0])} ${fmt(rC1[1])}, ${fmt(rC2[0])} ${fmt(rC2[1])}, ${fmt(sR[0])} ${fmt(sR[1])}`,
    `C ${fmt(sTipR[0])} ${fmt(sTipR[1])}, ${fmt(sTipL[0])} ${fmt(sTipL[1])}, ${fmt(sL[0])} ${fmt(sL[1])}`,
    'Z',
  ].join(' ');
}

/**
 * Computes a sculpted shorts segment covering the upper portion of the thigh
 * so the shorts look like fitted athletic compression shorts rather than a stick.
 */
export function buildShortsLegPath(
  hip: Pt,
  knee: Pt,
  coverage = 0.56,
  rHip = 10.5,
  rHem = 8.4
): { path: string; hemStart: Pt; hemEnd: Pt } {
  const hemCenter: Pt = lerpPt(hip, knee, coverage);
  const path = buildTaperedLimb(hip, hemCenter, rHip, rHem, 2.2, 2.0, 0.45);
  const u = unitDir(hip, knee);
  const n: Vec2 = { x: -u.y, y: u.x };
  return {
    path,
    hemStart: [hemCenter[0] + n.x * rHem, hemCenter[1] + n.y * rHem],
    hemEnd: [hemCenter[0] - n.x * rHem, hemCenter[1] - n.y * rHem],
  };
}

export interface TorsoPaths {
  skinPath: string;
  topPath: string;
  shortsPath: string;
  chestHighlight: string;
}

/**
 * Builds an anatomical torso silhouette (side view with chest curve, tapered waist,
 * and glute curve; or front view with athletic V-taper shoulders & hips).
 */
export function buildTorsoPaths(
  shoulder: Pt,
  hip: Pt,
  spineCtrl: Pt,
  options: {
    frontView?: boolean;
    facing?: 1 | -1;
    torsoMode?: 'upright' | 'prone' | 'supine';
  }
): TorsoPaths {
  const { frontView = false, facing = 1, torsoMode = 'upright' } = options;

  if (frontView) {
    const u = unitDir(shoulder, hip);
    const n: Vec2 = { x: -u.y, y: u.x };

    const shW = 18.5;
    const chestW = 16.5;
    const waistW = 11.8;
    const hipW = 15.2;

    const pChest = lerpPt(shoulder, hip, 0.28);
    const pWaist = lerpPt(shoulder, hip, 0.66);
    const pTopHem = lerpPt(shoulder, hip, 0.62);
    const pHipTop = lerpPt(shoulder, hip, 0.8);
    const pHipBot: Pt = [hip[0] + u.x * 11, hip[1] + u.y * 11];

    const skinPath = [
      `M ${fmt(shoulder[0] + n.x * shW)} ${fmt(shoulder[1] + n.y * shW)}`,
      `C ${fmt(pChest[0] + n.x * chestW)} ${fmt(pChest[1] + n.y * chestW)}, ${fmt(
        pWaist[0] + n.x * waistW
      )} ${fmt(pWaist[1] + n.y * waistW)}, ${fmt(hip[0] + n.x * hipW)} ${fmt(
        hip[1] + n.y * hipW
      )}`,
      `Q ${fmt(pHipBot[0])} ${fmt(pHipBot[1])}, ${fmt(hip[0] - n.x * hipW)} ${fmt(
        hip[1] - n.y * hipW
      )}`,
      `C ${fmt(pWaist[0] - n.x * waistW)} ${fmt(pWaist[1] - n.y * waistW)}, ${fmt(
        pChest[0] - n.x * chestW
      )} ${fmt(pChest[1] - n.y * chestW)}, ${fmt(shoulder[0] - n.x * shW)} ${fmt(
        shoulder[1] - n.y * shW
      )}`,
      `Q ${fmt(shoulder[0] - u.x * 8)} ${fmt(shoulder[1] - u.y * 8)}, ${fmt(
        shoulder[0] + n.x * shW
      )} ${fmt(shoulder[1] + n.y * shW)}`,
      'Z',
    ].join(' ');

    const topPath = [
      `M ${fmt(shoulder[0] + n.x * (shW - 1))} ${fmt(shoulder[1] + n.y * (shW - 1))}`,
      `C ${fmt(pChest[0] + n.x * (chestW + 0.5))} ${fmt(
        pChest[1] + n.y * (chestW + 0.5)
      )}, ${fmt(pTopHem[0] + n.x * (waistW + 1.4))} ${fmt(
        pTopHem[1] + n.y * (waistW + 1.4)
      )}, ${fmt(pTopHem[0] + n.x * (waistW + 1.2))} ${fmt(
        pTopHem[1] + n.y * (waistW + 1.2)
      )}`,
      `Q ${fmt(pTopHem[0] + u.x * 2)} ${fmt(pTopHem[1] + u.y * 2)}, ${fmt(
        pTopHem[0] - n.x * (waistW + 1.2)
      )} ${fmt(pTopHem[1] - n.y * (waistW + 1.2))}`,
      `C ${fmt(pTopHem[0] - n.x * (waistW + 1.4))} ${fmt(
        pTopHem[1] - n.y * (waistW + 1.4)
      )}, ${fmt(pChest[0] - n.x * (chestW + 0.5))} ${fmt(
        pChest[1] - n.y * (chestW + 0.5)
      )}, ${fmt(shoulder[0] - n.x * (shW - 1))} ${fmt(
        shoulder[1] - n.y * (shW - 1)
      )}`,
      `Q ${fmt(shoulder[0] + u.x * 9)} ${fmt(shoulder[1] + u.y * 9)}, ${fmt(
        shoulder[0] + n.x * (shW - 1)
      )} ${fmt(shoulder[1] + n.y * (shW - 1))}`,
      'Z',
    ].join(' ');

    const shortsPath = [
      `M ${fmt(pHipTop[0] + n.x * (hipW - 0.4))} ${fmt(
        pHipTop[1] + n.y * (hipW - 0.4)
      )}`,
      `C ${fmt(hip[0] + n.x * (hipW + 1.5))} ${fmt(
        hip[1] + n.y * (hipW + 1.5)
      )}, ${fmt(pHipBot[0] + n.x * (hipW - 1))} ${fmt(
        pHipBot[1] + n.y * (hipW - 1)
      )}, ${fmt(pHipBot[0])} ${fmt(pHipBot[1])}`,
      `C ${fmt(pHipBot[0] - n.x * (hipW - 1))} ${fmt(
        pHipBot[1] - n.y * (hipW - 1)
      )}, ${fmt(hip[0] - n.x * (hipW + 1.5))} ${fmt(
        hip[1] - n.y * (hipW + 1.5)
      )}, ${fmt(pHipTop[0] - n.x * (hipW - 0.4))} ${fmt(
        pHipTop[1] - n.y * (hipW - 0.4)
      )}`,
      `Q ${fmt(pHipTop[0] + u.x * 2)} ${fmt(pHipTop[1] + u.y * 2)}, ${fmt(
        pHipTop[0] + n.x * (hipW - 0.4)
      )} ${fmt(pHipTop[1] + n.y * (hipW - 0.4))}`,
      'Z',
    ].join(' ');

    const chestHighlight = `M ${fmt(pChest[0] - n.x * 6)} ${fmt(
      pChest[1] - n.y * 6
    )} Q ${fmt(pChest[0] + u.x * 3)} ${fmt(pChest[1] + u.y * 3)} ${fmt(
      pChest[0] + n.x * 6
    )} ${fmt(pChest[1] + n.y * 6)}`;

    return { skinPath, topPath, shortsPath, chestHighlight };
  }

  // Side-view athletic torso with real chest/back curvature!
  const u = unitDir(shoulder, hip);
  // Pick normal pointing toward the front (chest) side
  let frontN: Vec2 = { x: u.y, y: -u.x };
  if (torsoMode === 'upright') {
    if (frontN.x * facing < 0) {
      frontN = { x: -frontN.x, y: -frontN.y };
    }
  } else if (torsoMode === 'prone') {
    // Chest faces DOWN toward floor (positive Y)
    if (frontN.y < 0) {
      frontN = { x: -frontN.x, y: -frontN.y };
    }
  } else {
    // Supine: chest faces UP away from floor (negative Y)
    if (frontN.y > 0) {
      frontN = { x: -frontN.x, y: -frontN.y };
    }
  }

  // Sample midpoints using the quadratic spine curve (gives real Cat-Cow arch!)
  const spineAt = (t: number): Pt => [
    (1 - t) * (1 - t) * shoulder[0] +
      2 * (1 - t) * t * spineCtrl[0] +
      t * t * hip[0],
    (1 - t) * (1 - t) * shoulder[1] +
      2 * (1 - t) * t * spineCtrl[1] +
      t * t * hip[1],
  ];

  const ptAt = (t: number, frontOff: number, backOff: number): [Pt, Pt] => {
    const c = spineAt(t);
    return [
      [c[0] + frontN.x * frontOff, c[1] + frontN.y * frontOff],
      [c[0] - frontN.x * backOff, c[1] - frontN.y * backOff],
    ];
  };

  const [fSh, bSh] = ptAt(0.02, 10.5, 9.0);
  const [fChest, bChest] = ptAt(0.28, 13.5, 9.5);
  const [fWaist, bWaist] = ptAt(0.62, 9.6, 8.2);
  const [fHip, bHip] = ptAt(0.92, 10.6, 12.6);
  const [fBot, bBot] = ptAt(1.06, 9.5, 11.2);
  const [fTopHem, bTopHem] = ptAt(0.56, 10.4, 8.8);
  const [fShortTop, bShortTop] = ptAt(0.76, 10.2, 10.4);

  const neckBase: Pt = [
    shoulder[0] - u.x * 7 + frontN.x * 1.5,
    shoulder[1] - u.y * 7 + frontN.y * 1.5,
  ];

  const skinPath = [
    `M ${fmt(fSh[0])} ${fmt(fSh[1])}`,
    `C ${fmt(fChest[0])} ${fmt(fChest[1])}, ${fmt(fWaist[0])} ${fmt(fWaist[1])}, ${fmt(fHip[0])} ${fmt(fHip[1])}`,
    `L ${fmt(fBot[0])} ${fmt(fBot[1])}`,
    `Q ${fmt(hip[0] + u.x * 11)} ${fmt(hip[1] + u.y * 11)}, ${fmt(bBot[0])} ${fmt(bBot[1])}`,
    `L ${fmt(bHip[0])} ${fmt(bHip[1])}`,
    `C ${fmt(bWaist[0])} ${fmt(bWaist[1])}, ${fmt(bChest[0])} ${fmt(bChest[1])}, ${fmt(bSh[0])} ${fmt(bSh[1])}`,
    `Q ${fmt(neckBase[0])} ${fmt(neckBase[1])}, ${fmt(fSh[0])} ${fmt(fSh[1])}`,
    'Z',
  ].join(' ');

  // Fitted athletic terracotta singlet / top
  const topPath = [
    `M ${fmt(fSh[0])} ${fmt(fSh[1])}`,
    `C ${fmt(fChest[0] + frontN.x * 0.8)} ${fmt(
      fChest[1] + frontN.y * 0.8
    )}, ${fmt(fTopHem[0] + frontN.x * 0.6)} ${fmt(
      fTopHem[1] + frontN.y * 0.6
    )}, ${fmt(fTopHem[0])} ${fmt(fTopHem[1])}`,
    `Q ${fmt(spineAt(0.57)[0])} ${fmt(spineAt(0.57)[1])}, ${fmt(bTopHem[0])} ${fmt(
      bTopHem[1]
    )}`,
    `C ${fmt(bChest[0] - frontN.x * 0.8)} ${fmt(
      bChest[1] - frontN.y * 0.8
    )}, ${fmt(bSh[0])} ${fmt(bSh[1])}, ${fmt(bSh[0])} ${fmt(bSh[1])}`,
    `Q ${fmt(neckBase[0] + u.x * 4)} ${fmt(neckBase[1] + u.y * 4)}, ${fmt(
      fSh[0]
    )} ${fmt(fSh[1])}`,
    'Z',
  ].join(' ');

  // Sculpted slate compression shorts pelvis
  const shortsPath = [
    `M ${fmt(fShortTop[0])} ${fmt(fShortTop[1])}`,
    `C ${fmt(fHip[0] + frontN.x * 0.8)} ${fmt(
      fHip[1] + frontN.y * 0.8
    )}, ${fmt(fBot[0] + frontN.x * 0.4)} ${fmt(
      fBot[1] + frontN.y * 0.4
    )}, ${fmt(fBot[0])} ${fmt(fBot[1])}`,
    `Q ${fmt(hip[0] + u.x * 12)} ${fmt(hip[1] + u.y * 12)}, ${fmt(bBot[0])} ${fmt(
      bBot[1]
    )}`,
    `C ${fmt(bHip[0] - frontN.x * 1.4)} ${fmt(
      bHip[1] - frontN.y * 1.4
    )}, ${fmt(bShortTop[0] - frontN.x * 0.6)} ${fmt(
      bShortTop[1] - frontN.y * 0.6
    )}, ${fmt(bShortTop[0])} ${fmt(bShortTop[1])}`,
    `Q ${fmt(spineAt(0.75)[0])} ${fmt(spineAt(0.75)[1])}, ${fmt(
      fShortTop[0]
    )} ${fmt(fShortTop[1])}`,
    'Z',
  ].join(' ');

  const chestHighlight = `M ${fmt(fSh[0] - frontN.x * 3)} ${fmt(
    fSh[1] - frontN.y * 3
  )} Q ${fmt(fChest[0] - frontN.x * 3.5)} ${fmt(
    fChest[1] - frontN.y * 3.5
  )} ${fmt(fTopHem[0] - frontN.x * 3.2)} ${fmt(fTopHem[1] - frontN.y * 3.2)}`;

  return { skinPath, topPath, shortsPath, chestHighlight };
}

/**
 * Generates an anatomical side-profile (or front-view) head silhouette + sleek hair cap
 * with subtle brow, nose, chin, and nape curves so it never looks like a ball.
 */
export function buildHeadAndHair(
  head: Pt,
  neck: Pt,
  facing: 1 | -1,
  frontView: boolean
): { headPath: string; hairPath: string; ear?: { cx: number; cy: number } } {
  const angleRad = Math.atan2(head[1] - neck[1], head[0] - neck[0]);
  // Base head upright angle is -PI/2; compute relative tilt around head center
  let rotDeg = (angleRad * 180) / Math.PI + 90;
  // Keep side profile head nicely tilted without flipping upside down when supine
  if (rotDeg > 135) rotDeg -= 180;
  if (rotDeg < -135) rotDeg += 180;

  if (frontView) {
    const rx = 10.5;
    const ry = 12.6;
    const [cx, cy] = head;
    const headPath = `M ${fmt(cx - rx)} ${fmt(cy - 1)} C ${fmt(cx - rx)} ${fmt(
      cy - ry
    )}, ${fmt(cx + rx)} ${fmt(cy - ry)}, ${fmt(cx + rx)} ${fmt(
      cy - 1
    )} C ${fmt(cx + rx)} ${fmt(cy + ry * 0.72)}, ${fmt(cx + 5)} ${fmt(
      cy + ry
    )}, ${fmt(cx)} ${fmt(cy + ry)} C ${fmt(cx - 5)} ${fmt(cy + ry)}, ${fmt(
      cx - rx
    )} ${fmt(cy + ry * 0.72)}, ${fmt(cx - rx)} ${fmt(cy - 1)} Z`;

    const hairPath = `M ${fmt(cx - rx - 0.5)} ${fmt(cy - 1)} C ${fmt(
      cx - rx - 1
    )} ${fmt(cy - ry - 1)}, ${fmt(cx + rx + 1)} ${fmt(cy - ry - 1)}, ${fmt(
      cx + rx + 0.5
    )} ${fmt(cy - 1)} C ${fmt(cx + rx - 2)} ${fmt(cy - 6)}, ${fmt(
      cx - rx + 2
    )} ${fmt(cy - 6)}, ${fmt(cx - rx - 0.5)} ${fmt(cy - 1)} Z`;
    return { headPath, hairPath };
  }

  // Transform helper relative to head center, rotated along neck-head axis
  const rad = ((rotDeg * Math.PI) / 180) * 0.72;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const tp = (lx: number, ly: number): string => {
    const sx = lx * facing;
    const wx = head[0] + sx * cos - ly * sin;
    const wy = head[1] + sx * sin + ly * cos;
    return `${fmt(wx)} ${fmt(wy)}`;
  };

  // Sculpted side profile: nape -> crown -> forehead -> nose bridge -> lips -> chin -> jaw
  const headPath = [
    `M ${tp(-7, 10)}`,
    `C ${tp(-13, 6)}, ${tp(-13, -7)}, ${tp(-4, -12)}`,
    `C ${tp(4, -14)}, ${tp(11, -9)}, ${tp(10.5, -2)}`,
    `L ${tp(12.2, 2.2)}`, // subtle nose tip
    `Q ${tp(10.5, 4)}, ${tp(10.2, 6)}`, // lips contour
    `Q ${tp(10.2, 10.6)}, ${tp(5.2, 11.8)}`, // chin
    `Q ${tp(0, 12.2)}, ${tp(-7, 10)}`, // jawline
    'Z',
  ].join(' ');

  const hairPath = [
    `M ${tp(-7.5, 7)}`,
    `C ${tp(-14, 3)}, ${tp(-14, -9)}, ${tp(-4, -13.2)}`,
    `C ${tp(5, -15)}, ${tp(11.5, -10.5)}, ${tp(10.8, -4.5)}`,
    `Q ${tp(6.2, -6.5)}, ${tp(1.5, -5.5)}`,
    `Q ${tp(-2.8, -4.5)}, ${tp(-4.2, 1.5)}`,
    `Q ${tp(-5, 5.2)}, ${tp(-7.5, 7)}`,
    'Z',
  ].join(' ');

  const ex = head[0] + (-3.5 * facing) * cos - 1.5 * sin;
  const ey = head[1] + (-3.5 * facing) * sin + 1.5 * cos;
  return { headPath, hairPath, ear: { cx: ex, cy: ey } };
}

/**
 * Generates an athletic sneaker silhouette (upper + white midsole + heel tab)
 * oriented smoothly on the floor or following the leg when elevated.
 */
export function buildSneakerPaths(
  ankle: Pt,
  knee: Pt,
  facing: 1 | -1,
  frontView: boolean,
  onFloor: boolean
): { upper: string; sole: string } {
  if (frontView) {
    const [ax, ay] = ankle;
    const upper = `M ${fmt(ax - 7.5)} ${fmt(ay - 1)} L ${fmt(ax + 7.5)} ${fmt(
      ay - 1
    )} C ${fmt(ax + 9)} ${fmt(ay + 3.5)}, ${fmt(ax + 8.5)} ${fmt(
      ay + 7.5
    )}, ${fmt(ax)} ${fmt(ay + 7.5)} C ${fmt(ax - 8.5)} ${fmt(ay + 7.5)}, ${fmt(
      ax - 9
    )} ${fmt(ay + 3.5)}, ${fmt(ax - 7.5)} ${fmt(ay - 1)} Z`;
    const sole = `M ${fmt(ax - 8)} ${fmt(ay + 6)} Q ${fmt(ax)} ${fmt(
      ay + 8.5
    )} ${fmt(ax + 8)} ${fmt(ay + 6)}`;
    return { upper, sole };
  }

  let angleRad = 0;
  if (!onFloor) {
    // Point toes gently along shin vector
    angleRad = Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 0.45;
    if (facing < 0) angleRad = -angleRad;
  }

  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const tp = (lx: number, ly: number): string => {
    const sx = lx * facing;
    return `${fmt(ankle[0] + sx * cos - ly * sin)} ${fmt(
      ankle[1] + sx * sin + ly * cos
    )}`;
  };

  const upper = [
    `M ${tp(-6.5, -2)}`,
    `L ${tp(4.5, -2)}`,
    `C ${tp(8, 1)}, ${tp(15.5, 1.8)}, ${tp(16.5, 5.2)}`,
    `C ${tp(16.8, 7.6)}, ${tp(14, 8.2)}, ${tp(8, 8.2)}`,
    `L ${tp(-6.2, 8.2)}`,
    `C ${tp(-8.5, 7.8)}, ${tp(-8.5, 1.2)}, ${tp(-6.5, -2)}`,
    'Z',
  ].join(' ');

  const sole = `M ${tp(-7.2, 7.0)} L ${tp(15.8, 6.8)}`;
  return { upper, sole };
}

/**
 * Generates a natural contoured hand (flat planted palm when on floor/bench,
 * or smoothly extending tapered hand in open air).
 */
export function buildHandPath(
  wrist: Pt,
  elbow: Pt,
  facing: 1 | -1,
  planted: boolean
): string {
  if (planted && wrist[1] > 180) {
    // Grounded flat hand aligned to floor surface
    const dir = facing;
    const [wx, wy] = wrist;
    return [
      `M ${fmt(wx - 4.2 * dir)} ${fmt(wy - 2.6)}`,
      `C ${fmt(wx + 2 * dir)} ${fmt(wy - 4.2)}, ${fmt(wx + 11 * dir)} ${fmt(
        wy - 1.5
      )}, ${fmt(wx + 13.5 * dir)} ${fmt(wy + 1.4)}`,
      `Q ${fmt(wx + 11 * dir)} ${fmt(wy + 3.2)}, ${fmt(wx + 2 * dir)} ${fmt(
        wy + 2.8
      )}`,
      `L ${fmt(wx - 4.2 * dir)} ${fmt(wy + 2.2)}`,
      'Z',
    ].join(' ');
  }

  // Open hand extending along forearm direction
  const u = unitDir(elbow, wrist);
  const tip: Pt = [wrist[0] + u.x * 11, wrist[1] + u.y * 11];
  return buildTaperedLimb(wrist, tip, 4.2, 2.2, 0.9, 0.6, 0.38);
}

/**
 * Returns a clean dashed quadratic arc showing the primary joint's path of travel.
 */
export function buildMotionTrail(
  startPt: Pt,
  endPt: Pt,
  curveOffset = 10
): { d: string; mid: Pt } {
  const dx = endPt[0] - startPt[0];
  const dy = endPt[1] - startPt[1];
  const distLen = Math.hypot(dx, dy);
  if (distLen < 4) return { d: '', mid: startPt };

  const nx = -dy / distLen;
  const ny = dx / distLen;
  const ctrl: Pt = [
    (startPt[0] + endPt[0]) / 2 + nx * curveOffset,
    (startPt[1] + endPt[1]) / 2 + ny * curveOffset,
  ];
  const d = `M ${fmt(startPt[0])} ${fmt(startPt[1])} Q ${fmt(ctrl[0])} ${fmt(
    ctrl[1]
  )} ${fmt(endPt[0])} ${fmt(endPt[1])}`;
  const mid: Pt = [
    0.25 * startPt[0] + 0.5 * ctrl[0] + 0.25 * endPt[0],
    0.25 * startPt[1] + 0.5 * ctrl[1] + 0.25 * endPt[1],
  ];
  return { d, mid };
}
