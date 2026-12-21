'use strict';
/* NEXO · geometría de piezas de rompecabezas tradicionales.
   Cada borde interior es una curva Bézier compartida por las dos piezas vecinas: la saliente
   de una es exactamente la entrante de la otra. */
(function () {
  NX.Shapes = function (cols, rows, s, seed) {
    const r = NX.rng((seed ^ 0x5bd1e995) >>> 0);
    const J = 0.032, T = 0.1;
    const R = (a, b) => a + (b - a) * r();
    const mk = () => ({ f: r() < 0.5 ? 1 : -1, a: R(-J, J), b: R(-J, J), c: R(-J, J), d: R(-J, J), e: R(-J, J) });
    const H = [], V = [];
    for (let y = 0; y <= rows; y++) { H[y] = []; for (let x = 0; x < cols; x++) H[y][x] = y === 0 || y === rows ? null : mk(); }
    for (let y = 0; y < rows; y++) { V[y] = []; for (let x = 0; x <= cols; x++) V[y][x] = x === 0 || x === cols ? null : mk(); }

    function pts(e, ax, ay, ux, uy, nx, ny) {
      const t = T;
      const P = [[0, 0], [0.2, e.a], [0.5 + e.b + e.d, -t + e.c], [0.5 - t + e.b, t + e.c], [0.5 - 2 * t + e.b - e.d, 3 * t + e.c],
        [0.5 + 2 * t + e.b - e.d, 3 * t + e.c], [0.5 + t + e.b, t + e.c], [0.5 + e.b + e.d, -t + e.c], [0.8, e.e], [1, 0]];
      return P.map(([l, w]) => [ax + ux * l * s + nx * w * s * e.f, ay + uy * l * s + ny * w * s * e.f]);
    }
    function edge(P, e, ax, ay, ux, uy, nx, ny, rev, ox, oy) {
      if (!e) {
        if (rev) P.lineTo(ax - ox, ay - oy);
        else P.lineTo(ax + ux * s - ox, ay + uy * s - oy);
        return;
      }
      const p = pts(e, ax, ay, ux, uy, nx, ny);
      if (!rev) for (let i = 1; i < 10; i += 3) P.bezierCurveTo(p[i][0] - ox, p[i][1] - oy, p[i + 1][0] - ox, p[i + 1][1] - oy, p[i + 2][0] - ox, p[i + 2][1] - oy);
      else for (let i = 8; i > 0; i -= 3) P.bezierCurveTo(p[i][0] - ox, p[i][1] - oy, p[i - 1][0] - ox, p[i - 1][1] - oy, p[i - 2][0] - ox, p[i - 2][1] - oy);
    }
    /* Trazado de la pieza (c, rr) en coordenadas locales: origen en su esquina superior izquierda */
    function path(c, rr) {
      const ox = c * s, oy = rr * s, P = new Path2D();
      P.moveTo(0, 0);
      edge(P, H[rr][c], ox, oy, 1, 0, 0, 1, false, ox, oy);
      edge(P, V[rr][c + 1], ox + s, oy, 0, 1, 1, 0, false, ox, oy);
      edge(P, H[rr + 1][c], ox, oy + s, 1, 0, 0, 1, true, ox, oy);
      edge(P, V[rr][c], ox, oy, 0, 1, 1, 0, true, ox, oy);
      P.closePath();
      return P;
    }
    return { path, pad: Math.ceil(s * 0.37) + 2 };
  };

  /* Elige columnas y filas para un número de piezas y una proporción de imagen */
  NX.gridFor = function (n, aspect) {
    let best = null;
    for (let rows = 2; rows <= 60; rows++) {
      const cols = Math.max(2, Math.round(n / rows));
      const cnt = cols * rows, a = cols / rows;
      const score = Math.abs(cnt - n) / n * 3 + Math.abs(Math.log(a / aspect));
      if (!best || score < best.score) best = { cols, rows, score };
    }
    return { cols: best.cols, rows: best.rows };
  };
})();
