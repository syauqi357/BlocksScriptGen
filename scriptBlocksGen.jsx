// Random Blocks Grid v6 (fuller blocks: fewer holes, opacity independent of gradient)

(function () {
    if (!app.documents.length) { alert("Open a document and draw a rectangle first."); return; }
    var doc = app.activeDocument;

    if (!doc.selection || doc.selection.length === 0 || doc.selection[0].typename !== "PathItem") {
        alert("Select a rectangle first.\n\n1. Draw a rectangle (M)\n2. Keep it selected\n3. Run this script again");
        return;
    }
    var src = doc.selection[0];
    var gb = src.geometricBounds; // [left, top, right, bottom]
    var AL = gb[0], AT = gb[1], AW = gb[2] - gb[0], AH = gb[1] - gb[3];
    var targetLayer = src.layer;

    // Dialog (two columns so it fits on small screens)
    var dlg = new Window("dialog", "Random Blocks Grid v6");
    dlg.orientation = "column";
    dlg.alignChildren = "fill";

    var pv = dlg.add("checkbox", undefined, "Live preview");
    pv.value = true;

    var main = dlg.add("group");
    main.orientation = "row";
    main.alignChildren = "top";
    var left = main.add("group"); left.orientation = "column"; left.alignChildren = "fill";
    var right = main.add("group"); right.orientation = "column"; right.alignChildren = "fill";

    // Number stepper: Up/Down arrow keys (Shift = x10) and small -/+ buttons
    function attachStepper(et, o) {
        function bump(dir, mult) {
            var v = parseFloat(et.text);
            if (isNaN(v)) v = o.min;
            v = Math.round((v + dir * o.step * mult) * 100) / 100;
            v = Math.max(o.min, Math.min(o.max, v));
            et.text = String(v);
            update();
        }
        et.addEventListener("keydown", function (e) {
            if (e.keyName == "Up" || e.keyName == "Down") {
                bump(e.keyName == "Up" ? 1 : -1, e.shiftKey ? 10 : 1);
                e.preventDefault();
            }
        });
        return bump;
    }

    function addField(parent, label, value, w, opts) {
        var g = parent.add("group");
        g.add("statictext", undefined, label).preferredSize.width = 150;
        var et = g.add("edittext", undefined, String(value));
        et.preferredSize.width = w || 70;
        if (opts) {
            var bump = attachStepper(et, opts);
            var bm = g.add("button", undefined, "-");
            var bp = g.add("button", undefined, "+");
            bm.preferredSize = [24, 22];
            bp.preferredSize = [24, 22];
            bm.onClick = function () { bump(-1, 1); };
            bp.onClick = function () { bump(1, 1); };
        }
        return et;
    }

    // color swatches (click a swatch to open the system color picker)
    var swatches = [], strip = null;
    function hexNum(h) { var a = parseHex(h, [128, 128, 128]); return (a[0] << 16) | (a[1] << 8) | a[2]; }
    function numHex(n) {
        function p(x) { var t = x.toString(16); return t.length < 2 ? "0" + t : t; }
        return ("#" + p((n >> 16) & 255) + p((n >> 8) & 255) + p(n & 255)).toUpperCase();
    }
    function addColorField(parent, label, value) {
        var g = parent.add("group");
        g.add("statictext", undefined, label).preferredSize.width = 128;
        var sw = g.add("iconbutton", undefined, undefined, { style: "toolbutton" });
        sw.preferredSize = [26, 20];
        var et = g.add("edittext", undefined, String(value));
        et.preferredSize.width = 72;
        sw.onDraw = function () {
            var gx = this.graphics;
            var c = parseHex(et.text, [128, 128, 128]);
            gx.newPath(); gx.rectPath(2, 2, this.size.width - 4, this.size.height - 4);
            gx.fillPath(gx.newBrush(gx.BrushType.SOLID_COLOR, [c[0] / 255, c[1] / 255, c[2] / 255, 1]));
            gx.newPath(); gx.rectPath(2, 2, this.size.width - 4, this.size.height - 4);
            gx.strokePath(gx.newPen(gx.PenType.SOLID_COLOR, [0.2, 0.2, 0.2, 1], 1));
        };
        sw.onClick = function () {
            var n = $.colorPicker(hexNum(et.text));
            if (n !== -1) { et.text = numHex(n); update(); }
        };
        swatches.push(sw);
        return et;
    }
    function refreshColorUI() {
        var k;
        for (k = 0; k < swatches.length; k++) swatches[k].notify("onDraw");
        if (strip) strip.notify("onDraw");
    }

    // LEFT: grid / opacity / layout
    var pGrid = left.add("panel", undefined, "Grid");
    pGrid.alignChildren = "left";
    var fCols = addField(pGrid, "Columns", 12, 70, { step: 1, min: 1, max: 500 });
    var cSquare = pGrid.add("checkbox", undefined, "Square cells (rows auto)");
    cSquare.value = true;
    var fRows = addField(pGrid, "Rows (if not square)", 8, 70, { step: 1, min: 1, max: 500 });
    var fLine = addField(pGrid, "Grid line width (px)", 0.5, 70, { step: 0.1, min: 0, max: 20 });

    var pOp = left.add("panel", undefined, "Opacity");
    pOp.alignChildren = "left";
    var fMin = addField(pOp, "Min opacity (%)", 35, 70, { step: 5, min: 0, max: 100 });
    var fMax = addField(pOp, "Max opacity (%)", 100, 70, { step: 5, min: 0, max: 100 });
    var fEmpty = addField(pOp, "Empty cells chance (%)", 5, 70, { step: 5, min: 0, max: 100 });

    var pGr = left.add("panel", undefined, "Layout / gradient direction");
    pGr.alignChildren = "left";
    var ddDir = pGr.add("dropdownlist", undefined, [
        "None (pure random)", "Left > Right", "Right > Left", "Top > Bottom",
        "Bottom > Top", "Diagonal (TL > BR)", "Radial (center > edge)", "Radial (edge > center)",
        "Z pattern (left > right, then down)", "Snake (zigzag rows)"
    ]);
    ddDir.selection = 8;
    ddDir.preferredSize.width = 240;
    var cOpGrad = pGr.add("checkbox", undefined, "Opacity also follows direction");
    cOpGrad.value = false;
    var fRand = addField(pGr, "Randomness when following (0-100)", 40, 70, { step: 5, min: 0, max: 100 });

    // RIGHT: color / plus / background / seed
    var pCol = right.add("panel", undefined, "Block color");
    pCol.alignChildren = "left";
    var ddMode = pCol.add("dropdownlist", undefined, ["Single color (A)", "Gradient (A > B)"]);
    ddMode.selection = 1;
    ddMode.preferredSize.width = 240;
    var fColA = addColorField(pCol, "Color A", "#1E3A8A");
    var fColB = addColorField(pCol, "Color B", "#F97316");
    var cMid = pCol.add("checkbox", undefined, "Use middle color");
    cMid.value = false;
    var fColM = addColorField(pCol, "Middle color", "#EC4899");
    strip = pCol.add("iconbutton", undefined, undefined, { style: "toolbutton" });
    strip.preferredSize = [240, 18];
    strip.onDraw = function () {
        var gx = this.graphics, W = this.size.width, H = this.size.height, N = 60, k;
        var A = parseHex(fColA.text, [30, 58, 138]), B = parseHex(fColB.text, [249, 115, 22]), M = parseHex(fColM.text, [236, 72, 153]);
        var grad = ddMode.selection.index == 1;
        for (k = 0; k < N; k++) {
            var t = k / (N - 1), c;
            if (!grad) c = A;
            else if (cMid.value) c = t < 0.5 ? mix(A, M, t * 2) : mix(M, B, (t - 0.5) * 2);
            else c = mix(A, B, t);
            gx.newPath(); gx.rectPath(W * k / N, 0, W / N + 1, H);
            gx.fillPath(gx.newBrush(gx.BrushType.SOLID_COLOR, [c[0] / 255, c[1] / 255, c[2] / 255, 1]));
        }
    };
    var fColRand = addField(pCol, "Color randomness (0-100)", 20, 70, { step: 5, min: 0, max: 100 });
    var fLineCol = addColorField(pCol, "Grid line color", "#000000");

    var pPlus = right.add("panel", undefined, "Plus (+) marks");
    pPlus.alignChildren = "left";
    var cPlus = pPlus.add("checkbox", undefined, "Add + on every corner");
    cPlus.value = true;
    var fPlusSize = addField(pPlus, "Arm length (px)", 6, 70, { step: 1, min: 1, max: 100 });
    var fPlusW = addField(pPlus, "Stroke (px)", 1, 70, { step: 0.5, min: 0.1, max: 20 });
    var fPlusCol = addColorField(pPlus, "Color", "#FFFFFF");

    var pBg = right.add("panel", undefined, "Background");
    pBg.alignChildren = "left";
    var cBg = pBg.add("checkbox", undefined, "Show background");
    cBg.value = true;
    var fBg = addColorField(pBg, "Color", "#7A7A7A");

    var pSeed = right.add("panel", undefined, "Randomness seed");
    var gSeed = pSeed.add("group");
    var fSeed = gSeed.add("edittext", undefined, String(Math.floor(Math.random() * 99999)));
    fSeed.preferredSize.width = 80;
    var bRoll = gSeed.add("button", undefined, "Re-roll");
    attachStepper(fSeed, { step: 1, min: 0, max: 99999 });

    var gb2 = dlg.add("group");
    gb2.alignment = "right";
    gb2.add("button", undefined, "Generate", { name: "ok" });
    gb2.add("button", undefined, "Cancel", { name: "cancel" });

    // Helpers
    function num(f, def) { var v = parseFloat(f.text); return isNaN(v) ? def : v; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function parseHex(s, def) {
        s = String(s).replace(/[^0-9a-fA-F]/g, "");
        if (s.length === 3) s = s.charAt(0) + s.charAt(0) + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2);
        if (s.length !== 6) return def;
        return [parseInt(s.substr(0, 2), 16), parseInt(s.substr(2, 2), 16), parseInt(s.substr(4, 2), 16)];
    }
    function rgb(arr) {
        var c = new RGBColor();
        c.red = Math.round(arr[0]); c.green = Math.round(arr[1]); c.blue = Math.round(arr[2]);
        return c;
    }
    function mix(a, b, t) {
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }

    // seeded random (LCG) so the preview doesn't reshuffle when you change unrelated settings
    var state = 1;
    function seedRand(s) { state = (Math.abs(Math.floor(s)) % 4294967296) || 1; }
    function rnd() {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
    }

    // position-based factor 0..1. zt / st = precomputed Z / snake order values.
    function gradT(dirIdx, u, v, zt, st) {
        switch (dirIdx) {
            case 1: return u;
            case 2: return 1 - u;
            case 3: return v;
            case 4: return 1 - v;
            case 5: return (u + v) / 2;
            case 6:
            case 7:
                var dx = u - 0.5, dy = v - 0.5;
                var d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 0.7071);
                return dirIdx == 6 ? d : 1 - d;
            case 8: return zt;
            case 9: return st;
            default: return 0.5;
        }
    }

    // Build
    var current = null;
    function clearCurrent() {
        if (current) { try { current.remove(); } catch (e) {} current = null; }
    }

    function build() {
        clearCurrent();

        var cols = Math.max(1, Math.round(num(fCols, 12)));
        var cellW = AW / cols;
        var rows = cSquare.value ? Math.max(1, Math.round(AH / cellW)) : Math.max(1, Math.round(num(fRows, 8)));
        var cellH = AH / rows;
        var lineW = Math.max(0, num(fLine, 0.5));
        var opMin = clamp(num(fMin, 0), 0, 100), opMax = clamp(num(fMax, 90), 0, 100);
        if (opMin > opMax) { var t0 = opMin; opMin = opMax; opMax = t0; }
        var emptyChance = clamp(num(fEmpty, 35), 0, 100) / 100;
        var dirIdx = ddDir.selection.index;
        var randAmt = clamp(num(fRand, 40), 0, 100) / 100;
        var colRand = clamp(num(fColRand, 20), 0, 100) / 100;
        var arm = Math.max(1, num(fPlusSize, 6));
        var plusW = Math.max(0.1, num(fPlusW, 1));

        var colA = parseHex(fColA.text, [30, 58, 138]);
        var colB = parseHex(fColB.text, [249, 115, 22]);
        var colM = parseHex(fColM.text, [236, 72, 153]);
        var useGrad = ddMode.selection.index == 1;
        var useMid = cMid.value;
        var lineColor = rgb(parseHex(fLineCol.text, [0, 0, 0]));
        var plusColor = rgb(parseHex(fPlusCol.text, [255, 255, 255]));
        var bgColor = rgb(parseHex(fBg.text, [122, 122, 122]));

        function colorAt(t) {
            if (!useGrad) return colA;
            t = clamp(t, 0, 1);
            if (useMid) return t < 0.5 ? mix(colA, colM, t * 2) : mix(colM, colB, (t - 0.5) * 2);
            return mix(colA, colB, t);
        }

        seedRand(num(fSeed, 1));

        var root = targetLayer.groupItems.add();
        root.name = "Random Blocks Grid";
        current = root;

        if (cBg.value) {
            var bg = root.pathItems.rectangle(AT, AL, AW, AH);
            bg.filled = true; bg.fillColor = bgColor; bg.stroked = false; bg.name = "Background";
        }

        // order values for Z / snake. nc, nr = number of items in the pattern
        function orderZ(c, r, nc, nr) { return (nc * nr > 1) ? (r * nc + c) / (nc * nr - 1) : 0; }
        function orderSnake(c, r, nc, nr) {
            var cc = (r % 2 === 0) ? c : (nc - 1 - c);
            return (nc * nr > 1) ? (r * nc + cc) / (nc * nr - 1) : 0;
        }
        function blend(pos, rv, amt) {
            return (dirIdx == 0) ? rv : pos * (1 - amt) + rv * amt;
        }
        var opFollow = cOpGrad.value;
        function opT(pos, rv) { return opFollow ? blend(pos, rv, randAmt) : rv; }

        var blocks = root.groupItems.add();
        blocks.name = "Blocks";
        var r, c;
        for (r = 0; r < rows; r++) {
            for (c = 0; c < cols; c++) {
                // always draw all randoms so settings changes don't reshuffle everything
                var rEmpty = rnd(), rOp = rnd(), rCol = rnd();
                var u = (c + 0.5) / cols, v = (r + 0.5) / rows;
                var pos = gradT(dirIdx, u, v, orderZ(c, r, cols, rows), orderSnake(c, r, cols, rows));

                var rect = blocks.pathItems.rectangle(AT - r * cellH, AL + c * cellW, cellW, cellH);
                var fillRGB = colorAt(blend(pos, rCol, colRand));
                rect.filled = true; rect.fillColor = rgb(fillRGB);
                rect.stroked = lineW > 0;
                if (rect.stroked) { rect.strokeColor = lineColor; rect.strokeWidth = lineW; }
                if (rEmpty < emptyChance) {
                    rect.filled = false;      // keep only the thin grid line
                    rect.opacity = 40;
                } else {
                    rect.opacity = opMin + clamp(opT(pos, rOp), 0, 1) * (opMax - opMin);
                }
                rect.name = "Block " + (r + 1) + "-" + (c + 1);
            }
        }

        if (cPlus.value) {
            var pg = root.groupItems.add();
            pg.name = "Plus Marks";
            var pc = cols + 1, pr = rows + 1;
            for (r = 0; r < pr; r++) {
                for (c = 0; c < pc; c++) {
                    var rp = rnd();
                    var x = AL + c * cellW, y = AT - r * cellH;
                    var ppos = gradT(dirIdx, c / cols, r / rows, orderZ(c, r, pc, pr), orderSnake(c, r, pc, pr));
                    var g = pg.groupItems.add();
                    var h = g.pathItems.add(); h.setEntirePath([[x - arm, y], [x + arm, y]]);
                    var vl = g.pathItems.add(); vl.setEntirePath([[x, y - arm], [x, y + arm]]);
                    var arr = [h, vl], i;
                    for (i = 0; i < 2; i++) {
                        arr[i].filled = false; arr[i].stroked = true;
                        arr[i].strokeWidth = plusW;
                        arr[i].strokeColor = plusColor;
                    }
                    g.opacity = Math.max(5, opMin + clamp(opT(ppos, rp), 0, 1) * (opMax - opMin));
                    g.name = "Plus " + r + "-" + c;
                }
            }
        }
        app.redraw();
    }

    function update() {
        refreshColorUI();
        if (pv.value) build(); else { clearCurrent(); app.redraw(); }
    }

    // Live preview wiring
    var edits = [fCols, fRows, fLine, fMin, fMax, fEmpty, fRand, fColA, fColB, fColM, fColRand,
                 fLineCol, fPlusSize, fPlusW, fPlusCol, fBg, fSeed], i;
    for (i = 0; i < edits.length; i++) edits[i].onChanging = update;
    var checks = [pv, cSquare, cMid, cPlus, cBg, cOpGrad];
    for (i = 0; i < checks.length; i++) checks[i].onClick = update;
    ddDir.onChange = update;
    ddMode.onChange = update;
    bRoll.onClick = function () {
        fSeed.text = String(Math.floor(Math.random() * 99999));
        update();
    };

    if (pv.value) build();

    var result = dlg.show();
    if (result == 1) {
        if (!current) build();   // preview was off: build the final result now
    } else {
        clearCurrent();          // cancelled: remove the preview
        app.redraw();
    }
})();