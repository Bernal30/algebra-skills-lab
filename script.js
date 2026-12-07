/* Calculadora de matrices — reales y complejos */
const MAX = 6;
let mode = "real";
const names = ["A", "B", "C"];
const mats = {};
names.forEach(
  (k) =>
    (mats[k] = {
      r: 2,
      c: 2,
      v: [
        ["", ""],
        ["", ""],
      ],
    }),
);
const $ = (id) => document.getElementById(id);

/* ---------- Números complejos ---------- */
const Z = (re = 0, im = 0) => ({ re, im });
const add = (a, b) => Z(a.re + b.re, a.im + b.im);
const sub = (a, b) => Z(a.re - b.re, a.im - b.im);
const mul = (a, b) => Z(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return Z((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const isZero = (a) => Math.hypot(a.re, a.im) < 1e-10;
const rd = (x) => {
  const r = Math.round(x * 1e4) / 1e4;
  return Object.is(r, -0) ? 0 : r;
};

function fmt(a) {
  const re = rd(a.re),
    im = rd(a.im);
  if (mode === "real" || im === 0) return String(re);
  const imS = Math.abs(im) === 1 ? "" : Math.abs(im);
  if (re === 0) return (im < 0 ? "-" : "") + imS + "i";
  return `${re} ${im < 0 ? "-" : "+"} ${imS}i`;
}

function parse(s) {
  s = s.replace(/\s/g, "").replace(",", ".");
  if (s === "") return Z();
  if (mode === "real") {
    const p = s.split("/"),
      n = Number(p[0]),
      d = p.length > 1 ? Number(p[1]) : 1;
    if (p.length > 2 || isNaN(n) || isNaN(d) || d === 0) throw 0;
    return Z(n / d);
  }
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== s) throw 0;
  let re = 0,
    im = 0;
  for (const t of terms) {
    if (t.endsWith("i")) {
      const c = t.slice(0, -1);
      const n = c === "" || c === "+" ? 1 : c === "-" ? -1 : Number(c);
      if (isNaN(n)) throw 0;
      im += n;
    } else {
      const n = Number(t);
      if (isNaN(n)) throw 0;
      re += n;
    }
  }
  return Z(re, im);
}

/* ---------- Álgebra de matrices (arreglos 2D de complejos) ---------- */
const dims = (M) => ({ r: M.length, c: M[0].length });
const map2 = (A, B, f) => A.map((row, i) => row.map((x, j) => f(x, B[i][j])));
const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]));
const minor = (A, i, j) =>
  A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
function det(A) {
  if (A.length === 1) return A[0][0];
  return A[0].reduce((s, x, j) => {
    const t = mul(x, det(minor(A, 0, j)));
    return j % 2 ? sub(s, t) : add(s, t);
  }, Z());
}
const cof = (A) =>
  A.map((row, i) =>
    row.map((_, j) => {
      const d = A.length === 1 ? Z(1) : det(minor(A, i, j));
      return (i + j) % 2 ? Z(-d.re, -d.im) : d;
    }),
  );
const adj = (A) => transpose(cof(A));
const trace = (A) => A.reduce((s, row, i) => add(s, row[i]), Z());

/* ---------- Interfaz de matrices ---------- */
function buildMatrices() {
  const opts = (n) =>
    Array.from(
      { length: MAX },
      (_, i) => `<option${i + 1 === n ? " selected" : ""}>${i + 1}</option>`,
    ).join("");
  $("matrices").innerHTML = names
    .map(
      (k) => `
    <div class="mat" id="mat-${k}">
      <div class="mat-head"><div><strong>Matriz ${k}</strong><small id="ord-${k}">${mats[k].r} × ${mats[k].c}</small></div>
        <div class="dims">Filas <select data-k="${k}" data-d="r">${opts(mats[k].r)}</select>
        × Columnas <select data-k="${k}" data-d="c">${opts(mats[k].c)}</select></div>
      </div>
      <div class="mat-tools">
        <button type="button" data-k="${k}" data-f="rand">Aleatorios</button>
        <button type="button" data-k="${k}" data-f="zero">Ceros</button>
        <button type="button" data-k="${k}" data-f="id">Identidad</button>
        <button type="button" class="clear" data-k="${k}" data-f="clear">Limpiar</button>
      </div>
      <div class="mat-body"><div class="brackets"><div class="grid" id="grid-${k}"></div></div></div>
    </div>`,
    )
    .join("");
  names.forEach(drawGrid);
  document
    .querySelectorAll(".dims select")
    .forEach((s) =>
      s.addEventListener("change", (e) =>
        resize(
          e.target.dataset.k,
          e.target.dataset.d,
          parseInt(e.target.value),
        ),
      ),
    );
  document
    .querySelectorAll(".mat-tools button")
    .forEach((b) =>
      b.addEventListener("click", () => fill(b.dataset.k, b.dataset.f)),
    );
}
function sync(k) {
  const m = mats[k];
  document.querySelector(`#mat-${k} [data-d="r"]`).value = m.r;
  document.querySelector(`#mat-${k} [data-d="c"]`).value = m.c;
  $("ord-" + k).textContent = `${m.r} × ${m.c}`;
}
function fill(k, t) {
  const m = mats[k];
  if (t === "clear") {
    m.v = m.v.map((r) => r.map(() => ""));
    drawGrid(k);
    return;
  } /* deja los campos vacíos */
  if (t === "id" && m.r !== m.c) {
    m.r = m.c = Math.max(m.r, m.c);
    sync(k);
  } /* la identidad es cuadrada */
  const rnd = () => Math.floor(Math.random() * 19) - 9;
  m.v = Array.from({ length: m.r }, (_, i) =>
    Array.from({ length: m.c }, (_, j) => {
      if (t === "zero") return "0";
      if (t === "id") return i === j ? "1" : "0";
      if (mode === "real") return String(rnd());
      const a = rnd(),
        b = rnd();
      return b === 0 ? String(a) : `${a}${b < 0 ? "-" : "+"}${Math.abs(b)}i`;
    }),
  );
  drawGrid(k);
}
function resize(k, d, n) {
  const m = mats[k];
  m[d] = n;
  m.v = Array.from({ length: m.r }, (_, i) =>
    Array.from({ length: m.c }, (_, j) => (m.v[i] && m.v[i][j]) || ""),
  );
  sync(k);
  drawGrid(k);
}
function drawGrid(k) {
  const m = mats[k],
    g = $("grid-" + k);
  g.style.gridTemplateColumns = `repeat(${m.c}, 62px)`;
  g.innerHTML = "";
  for (let i = 0; i < m.r; i++)
    for (let j = 0; j < m.c; j++) {
      const inp = document.createElement("input");
      inp.value = m.v[i][j];
      inp.placeholder = "0";
      inp.autocomplete = "off";
      inp.addEventListener("input", () => (m.v[i][j] = inp.value));
      g.appendChild(inp);
    }
}
function read(k) {
  const m = mats[k];
  try {
    return m.v.map((row) => row.map(parse));
  } catch {
    throw `Hay un valor no válido en la matriz ${k}. ${mode === "real" ? "Usa números reales (ej. 3, -2.5, 1/2)." : "Usa el formato a+bi (ej. 2+3i, -i, 4)."}`;
  }
}

/* ---------- Operaciones ---------- */
const cx = () =>
  mode === "complex"
    ? " Con complejos se opera con <code>(a+bi)(c+di) = (ac−bd) + (ad+bc)i</code> y la suma se hace por separado en parte real e imaginaria."
    : "";
const OPS = {
  add: {
    label: "A + B",
    bin: true,
    ok: (X, Y) => X.r === Y.r && X.c === Y.c,
    need: "ambas matrices deben tener el mismo orden",
    run: (X, Y) => map2(X, Y, add),
    exp: (a, b) => [
      "Suma de matrices",
      `Se suman los elementos que ocupan la misma posición: <code>(${a}+${b})ᵢⱼ = ${a.toLowerCase()}ᵢⱼ + ${b.toLowerCase()}ᵢⱼ</code>.`,
      [
        "Verifica que ambas matrices tengan el mismo orden m×n.",
        "Suma cada elemento de la primera con el de la misma fila y columna de la segunda.",
        "El resultado conserva el orden m×n.",
      ],
    ],
  },
  sub: {
    label: "A − B",
    bin: true,
    ok: (X, Y) => X.r === Y.r && X.c === Y.c,
    need: "ambas matrices deben tener el mismo orden",
    run: (X, Y) => map2(X, Y, sub),
    exp: (a, b) => [
      "Resta de matrices",
      `Se restan los elementos de la misma posición: <code>(${a}−${b})ᵢⱼ = ${a.toLowerCase()}ᵢⱼ − ${b.toLowerCase()}ᵢⱼ</code>. El orden importa: ${a}−${b} no es igual a ${b}−${a}.`,
      [
        "Verifica que ambas matrices tengan el mismo orden.",
        "Resta cada elemento de la segunda matriz al de la primera en la misma posición.",
        "El resultado conserva el orden original.",
      ],
    ],
  },
  scal: {
    label: "k · A",
    ok: () => true,
    run: (X, _, k) => X.map((r) => r.map((x) => mul(k, x))),
    exp: (a) => [
      "Multiplicación por un escalar",
      `Cada elemento de la matriz se multiplica por el escalar k: <code>(k·${a})ᵢⱼ = k · ${a.toLowerCase()}ᵢⱼ</code>.`,
      [
        "Toma el escalar k.",
        "Multiplícalo por cada uno de los elementos de la matriz.",
        "El orden de la matriz no cambia. Siempre se puede realizar.",
      ],
    ],
  },
  tr: {
    label: "Transpuesta Aᵀ",
    ok: () => true,
    run: (X) => transpose(X),
    exp: (a) => [
      "Matriz transpuesta",
      `Se intercambian filas por columnas: <code>(${a}ᵀ)ᵢⱼ = ${a.toLowerCase()}ⱼᵢ</code>.`,
      [
        "La fila 1 pasa a ser la columna 1, la fila 2 la columna 2, etc.",
        "Si " + a + " es m×n, entonces " + a + "ᵀ es n×m.",
        "Siempre se puede realizar.",
      ],
    ],
  },
  mul: {
    label: "A · B",
    bin: true,
    ok: (X, Y) => X.c === Y.r,
    need: "el número de columnas de la primera matriz debe ser igual al número de filas de la segunda",
    run: (X, Y) =>
      X.map((row) =>
        Y[0].map((_, j) =>
          row.reduce((s, x, k) => add(s, mul(x, Y[k][j])), Z()),
        ),
      ),
    exp: (a, b) => [
      "Multiplicación de matrices",
      `El elemento <code>cᵢⱼ</code> es la suma de los productos de la fila i de ${a} por la columna j de ${b}: <code>cᵢⱼ = Σ ${a.toLowerCase()}ᵢₖ · ${b.toLowerCase()}ₖⱼ</code>.`,
      [
        "Verifica que columnas de la primera = filas de la segunda.",
        "Para cada posición (i,j) multiplica la fila i por la columna j elemento a elemento.",
        "Suma esos productos. Si es m×n por n×p, el resultado es m×p.",
      ],
    ],
  },
  det: {
    label: "Determinante",
    sq: true,
    run: (X) => det(X),
    scalarOut: true,
    exp: (a) => [
      "Determinante",
      `Se calcula por cofactores sobre la primera fila: <code>det(${a}) = Σ (−1)ʲ · a₁ⱼ · det(M₁ⱼ)</code>, donde M₁ⱼ es la submatriz sin la fila 1 y la columna j.`,
      [
        "Debe ser cuadrada.",
        "En 1×1 es el propio elemento; en 2×2 es <code>ad − bc</code>.",
        "En órdenes mayores se expande por cofactores de forma recursiva.",
      ],
    ],
  },
  adj: {
    label: "Adjunta",
    sq: true,
    run: (X) => adj(X),
    exp: (a) => [
      "Matriz adjunta",
      `Es la transpuesta de la matriz de cofactores: <code>adj(${a}) = (Cofactores)ᵀ</code>, con <code>Cᵢⱼ = (−1)ⁱ⁺ʲ · det(Mᵢⱼ)</code>.`,
      [
        "Debe ser cuadrada.",
        "Calcula el cofactor de cada elemento (menor con su signo).",
        "Transpón la matriz de cofactores.",
      ],
    ],
  },
  inv: {
    label: "Inversa",
    sq: true,
    run: (X) => {
      const d = det(X);
      return adj(X).map((r) => r.map((x) => div(x, d)));
    },
    needDet: true,
    exp: (a) => [
      "Matriz inversa",
      `Se obtiene dividiendo la adjunta entre el determinante: <code>${a}⁻¹ = adj(${a}) / det(${a})</code>.`,
      [
        "Debe ser cuadrada y con determinante distinto de cero.",
        "Calcula la adjunta y el determinante.",
        "Divide cada elemento de la adjunta entre el determinante. Se cumple que <code>" +
          a +
          " · " +
          a +
          "⁻¹ = I</code>.",
      ],
    ],
  },
  trz: {
    label: "Traza",
    sq: true,
    run: (X) => trace(X),
    scalarOut: true,
    exp: (a) => [
      "Traza de una matriz",
      `Es la suma de los elementos de la diagonal principal: <code>tr(${a}) = Σ ${a.toLowerCase()}ᵢᵢ</code>.`,
      [
        "Debe ser cuadrada.",
        "Toma los elementos a₁₁, a₂₂, …, aₙₙ.",
        "Súmalos.",
      ],
    ],
  },
};

function buildOps() {
  $("ops").innerHTML = Object.entries(OPS)
    .map(([k, o]) => `<button type="button" data-op="${k}">${o.label}</button>`)
    .join("");
  document
    .querySelectorAll("#ops button")
    .forEach((b) => b.addEventListener("click", () => run(b.dataset.op, b)));
}

function show(msg, cls, res = "", exp = null) {
  $("msg").className = "msg " + cls;
  $("msg").innerHTML = msg;
  $("result").innerHTML = res;
  $("explain").hidden = !exp;
  if (exp) $("explain").innerHTML = exp;
}
function matHTML(M) {
  return `<div class="rmat" style="grid-template-columns:repeat(${M[0].length},auto)">${M.flat()
    .map((x) => `<span>${fmt(x)}</span>`)
    .join("")}</div>`;
}

function run(key, btn) {
  document
    .querySelectorAll("#ops button")
    .forEach((b) => b.classList.toggle("on", b === btn));
  const o = OPS[key],
    a = $("main").value,
    b = $("second").value;
  const bad = (why) =>
    show(`Las condiciones de ejecución no son adecuadas: ${why}.`, "error");
  try {
    const X = read(a),
      Y = o.bin ? read(b) : null;
    const dx = dims(X),
      dy = Y && dims(Y);
    if (o.bin && !o.ok(dx, dy))
      return bad(
        `${o.need} (${a} es ${dx.r}×${dx.c} y ${b} es ${dy.r}×${dy.c})`,
      );
    if (o.sq && dx.r !== dx.c)
      return bad(`la matriz ${a} debe ser cuadrada (es ${dx.r}×${dx.c})`);
    if (o.needDet && isZero(det(X)))
      return bad(`el determinante de ${a} es 0, por lo tanto no tiene inversa`);
    const k = key === "scal" ? parse($("scalar").value) : null;
    const R = o.run(X, Y, k);
    const title = {
      add: `${a} + ${b}`,
      sub: `${a} − ${b}`,
      mul: `${a} · ${b}`,
      scal: `k · ${a}`,
      tr: `${a}ᵀ`,
      det: `det(${a})`,
      adj: `adj(${a})`,
      inv: `${a}⁻¹`,
      trz: `tr(${a})`,
    }[key];
    const [h, p, steps] = o.exp(a, b);
    const detalle = key === "scal" ? ` Aquí k = ${fmt(k)}.` : "";
    show(
      `Operación realizada: ${title}`,
      "ok",
      o.scalarOut ? `<span class="scalar">${fmt(R)}</span>` : matHTML(R),
      `<h3>${h}</h3><p>${p}${detalle}${cx()}</p><ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol>`,
    );
  } catch (e) {
    show(
      typeof e === "string"
        ? e
        : `El escalar k no es válido. ${mode === "real" ? "Usa un número real." : "Usa el formato a+bi."}`,
      "error",
    );
  }
}

/* ---------- Modo reales / complejos ---------- */
function setMode(m) {
  mode = m;
  $("m-real").classList.toggle("active", m === "real");
  $("m-complex").classList.toggle("active", m === "complex");
  $("hint-input").textContent =
    m === "real"
      ? "Define el orden (filas × columnas) y escribe números reales. Se aceptan decimales y fracciones (ej. 2.5, -3, 1/2). Un campo vacío vale 0."
      : "Define el orden (filas × columnas) y escribe números complejos en forma a+bi (ej. 2+3i, 4-i, i, 5). Un campo vacío vale 0.";
  $("scalar").placeholder = m === "real" ? "ej. 2" : "ej. 1+2i";
  show("Elige una operación para ver el resultado.", "");
  document
    .querySelectorAll("#ops button")
    .forEach((b) => b.classList.remove("on"));
}
$("m-real").onclick = () => setMode("real");
$("m-complex").onclick = () => setMode("complex");

buildMatrices();
buildOps();
setMode("real");
