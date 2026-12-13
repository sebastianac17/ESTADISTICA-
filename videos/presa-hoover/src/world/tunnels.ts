import * as THREE from "three";
import { rw, center } from "./terrain";

export const TR = 0.75;          // radio del túnel (15 m de diámetro)
export const TY = 0.95;          // altura del eje
/** 4 túneles: 0,1 pared izquierda (interior, exterior); 2,3 pared derecha */
const def = [
  { side: -1, off: 2.6, zin: -31, zout: 31 },
  { side: -1, off: 5.6, zin: -38, zout: 37 },
  { side: 1, off: 2.6, zin: -30, zout: 30 },
  { side: 1, off: 5.6, zin: -37, zout: 36 },
];
export const TUNNELS = def.map((d, i) => {
  const xa = (z: number) => center(z) + d.side * (rw(z) + 0.35);
  const xm = (z: number) => center(z) + d.side * (rw(z) + d.off);
  const pts = [
    new THREE.Vector3(xa(d.zin) - d.side * 1.2, TY, d.zin - 2.5),
    new THREE.Vector3(xa(d.zin), TY, d.zin),
    new THREE.Vector3(xm(d.zin + 7), TY, d.zin + 7),
    new THREE.Vector3(xm(-10), TY, -10),
    new THREE.Vector3(xm(10), TY, 10),
    new THREE.Vector3(xm(d.zout - 7), TY, d.zout - 7),
    new THREE.Vector3(xa(d.zout), TY, d.zout),
    new THREE.Vector3(xa(d.zout) - d.side * 1.2, TY, d.zout + 2.5),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const near = (q: THREE.Vector3) => { let best = 0, bd = 1e9; for (let k = 0; k <= 2000; k++) { const u = k / 2000; const dd = curve.getPointAt(u).distanceTo(q); if (dd < bd) { bd = dd; best = u; } } return best; };
  return { ...d, i, curve, uIn: near(pts[1]), uOut: near(pts[6]), plug: i % 2 === 0 ? 1 / 3 : 1 / 2 };
});
/** posición/tangente en u (0..1) */
/** curva recortada entre portales (para geometría) */
export class SubCurve extends THREE.Curve<THREE.Vector3> {
  constructor(public c: THREE.Curve<THREE.Vector3>, public a: number, public b: number) { super(); }
  getPoint(u: number, o = new THREE.Vector3()) { return o.copy(this.c.getPointAt(this.a + (this.b - this.a) * u)); }
}
export const at = (i: number, u: number) => ({ p: TUNNELS[i].curve.getPointAt(u), t: TUNNELS[i].curve.getTangentAt(u) });
