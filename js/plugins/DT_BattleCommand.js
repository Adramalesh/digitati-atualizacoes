//=============================================================================
// DT_BattleCommand.js
//=============================================================================
/*:
 * @plugindesc v1.0 Menu de acoes da unidade no mapa de batalha com cara de
 * interface digital (Visual DigiTati). Requer DT_ActorMenus acima.
 * @author Walter
 *
 * @param Animation
 * @text Animacao de abrir e fechar
 * @desc O painel se monta a partir de uma linha de luz e os comandos entram
 * um a um. Desligado = abre e fecha como uma janela comum.
 * @type boolean
 * @default true
 *
 * @param Link Line
 * @text Linha ate a unidade
 * @desc Trilha de circuito ligando o comando escolhido a unidade no mapa.
 * @type boolean
 * @default true
 *
 * @param Text Decode
 * @text Nomes decodificando
 * @desc Ao abrir e ao trocar de comando, o nome aparece como codigo que vira
 * texto.
 * @type boolean
 * @default true
 *
 * @help
 * ============================================================================
 * Menu de acoes da unidade (mapa de batalha)
 * ============================================================================
 *
 * So muda o visual do menu que abre ao escolher uma unidade no mapa de
 * batalha (Atacar, Habilidades, Item, Estado, Esperar...), tambem no preparo
 * da batalha, e do menu do oponente (DT_OpponentInfo). Comandos, icones e
 * regras continuam vindo do SRPG_core, BOB_BattleCommandList e DT_ActorMenus.
 *
 * - Painel de cantos cortados, com grade, linhas de varredura e uma faixa de
 *   luz descendo, na cor do personagem (DT_CharacterColors).
 * - Ao abrir: uma linha de luz sai da unidade, o painel se desdobra e os
 *   comandos entram um a um.
 * - Comando escolhido: barra que desliza ate ele, seta, brilho passando,
 *   icone em moldura hexagonal acesa e uma trilha de circuito ate a unidade,
 *   com um pulso de dados correndo por ela.
 * - Ao fechar: o painel se recolhe numa linha e some na direcao da unidade.
 *
 * O menu aceita comandos durante a animacao (ela nao atrasa o jogador).
 * Desligar este plugin volta o visual anterior (DT_ActorMenus).
 *
 * Ordem: depois do DT_ActorMenus.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.styleBattleCommandWindow || !UI.battleCommandIcon || !UI.windowTheme) {
        console.error('DT_BattleCommand: DT_ActorMenus precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_BattleCommand');

    function flag(name, fallback) {
        var value = params[name];
        if (value === undefined || value === '') return fallback;
        return String(value) !== 'false';
    }

    var ANIMATE = flag('Animation', true);
    var LINK = flag('Link Line', true);
    var DECODE = flag('Text Decode', true);

    var WIDTH = 236;
    var PADDING = 10;
    var ROW_H = 40;
    var INSET = 3;          // painel desenhado 3 px para dentro da janela
    var CUT = 12;           // cantos cortados do painel
    var BAR_X = 5;
    var BAR_INSET = 3;      // barra de selecao 3 px para dentro da linha
    var SELECT_DX = 6;      // comando escolhido anda para a direita
    var HEX_R = 15;
    var HEX_X = 6 + 14;     // centro do hexagono (contents), sem deslocamento
    var TEXT_X = 42;
    var GLYPHS = '01#/<>[]ABCDEF';
    var MP_COLOR = '#c49bff';
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';

    // Linha do tempo em quadros.
    var LINE_END = 5;           // linha de luz cresce
    var UNFOLD_START = 4;
    var UNFOLD_END = 11;        // painel se desdobra
    var LINK_FRAMES = 6;        // trilha sai da unidade
    var ROW_START = 8;
    var ROW_STEP = 1.2;
    var ROW_FRAMES = 7;
    var DECODE_FRAMES = 9;
    var SELECT_FRAMES = 6;
    var SELECT_DECODE = 6;
    var OUTRO_FRAMES = 9;
    var SHINE_FRAMES = 28;
    var SHINE_PERIOD = 120;
    var SCAN_FRAMES = 140;
    var SCAN_PERIOD = 210;
    var PULSE_FRAMES = 34;
    var PULSE_PERIOD = 80;

    //=========================================================================
    // Helpers
    //=========================================================================

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function ease(t) {
        t = clamp01(t);
        return 1 - Math.pow(1 - t, 3);
    }

    function rgba(theme, alpha) {
        return 'rgba(' + theme.rgb + ', ' + alpha + ')';
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').trim();
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function firstCost(actor, skill) {
        if (!actor || !skill) return null;
        var mp = actor.skillMpCost(skill);
        if (mp > 0) return { text: mp + ' ' + TextManager.mpA, color: MP_COLOR };
        var tp = actor.skillTpCost(skill);
        if (tp > 0) return { text: tp + ' ' + TextManager.tpA, color: GOOD };
        var hp = actor.skillHpCost ? actor.skillHpCost(skill) : 0;
        if (hp > 0) return { text: hp + ' ' + TextManager.hpA, color: '#ffb0b0' };
        return null;
    }

    // Retangulo com os cantos superior esquerdo e inferior direito cortados.
    function cutPath(ctx, x, y, w, h, c) {
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x, y + h);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    function hexPath(ctx, cx, cy, r) {
        ctx.beginPath();
        for (var i = 0; i < 6; i++) {
            var a = Math.PI / 3 * i - Math.PI / 2;
            var px = cx + Math.cos(a) * r;
            var py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    // Nome "decodificando": a parte ja revelada no texto normal, o resto em
    // caracteres aleatorios na cor do tema.
    function drawDecoded(bitmap, name, x, y, w, h, progress, color, codeColor) {
        bitmap.textColor = color;
        if (progress >= 1) {
            bitmap.drawText(name, x, y, w, h);
            return;
        }
        var shown = Math.floor(name.length * progress);
        var head = name.slice(0, shown);
        var tail = '';
        for (var i = shown; i < name.length; i++) {
            var ch = name.charAt(i);
            tail += ch === ' ' ? ' ' : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
        }
        if (head) bitmap.drawText(head, x, y, w, h);
        var hw = head ? bitmap.measureTextWidth(head) : 0;
        bitmap.textColor = codeColor;
        bitmap.drawText(tail, x + hw, y, Math.max(1, w - hw), h);
    }

    //=========================================================================
    // Trilha ate a unidade (pontos em coordenadas da janela)
    //=========================================================================

    function linkPoints(sx, sy, ex, ey) {
        var dy = ey - sy;
        if (Math.abs(dy) < 2) return [[sx, sy], [ex, sy]];
        var mx = sx + Math.max(1, Math.min(9, ex - sx - 3));
        var c = Math.min(6, Math.abs(dy) / 2, mx - sx, ex - mx);
        var dir = dy > 0 ? 1 : -1;
        return [[sx, sy], [mx - c, sy], [mx, sy + c * dir], [mx, ey - c * dir], [mx + c, ey], [ex, ey]];
    }

    function segLength(a, b) {
        return Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
    }

    function pathLength(points) {
        var total = 0;
        for (var i = 1; i < points.length; i++) total += segLength(points[i - 1], points[i]);
        return total;
    }

    function pointAt(points, dist) {
        for (var i = 1; i < points.length; i++) {
            var len = segLength(points[i - 1], points[i]);
            if (dist <= len || i === points.length - 1) {
                var t = len > 0 ? clamp01(dist / len) : 1;
                return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
                    points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t];
            }
            dist -= len;
        }
        return points[points.length - 1];
    }

    function tracePartial(ctx, points, length) {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (var i = 1; i < points.length && length > 0; i++) {
            var len = segLength(points[i - 1], points[i]);
            if (length >= len) {
                ctx.lineTo(points[i][0], points[i][1]);
            } else {
                var t = length / len;
                ctx.lineTo(points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
                    points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t);
            }
            length -= len;
        }
    }

    //=========================================================================
    // Desenho das pecas
    //=========================================================================

    // rows: [{ y, h }] em coordenadas da janela (marcas do trilho).
    function drawPanel(bitmap, theme, rows) {
        var ctx = bitmap._context;
        var x = INSET;
        var y = INSET;
        var w = bitmap.width - INSET * 2;
        var h = bitmap.height - INSET * 2;
        bitmap.clear();
        ctx.save();
        cutPath(ctx, x, y, w, h, CUT);
        var fill = ctx.createLinearGradient(0, y, 0, y + h);
        var device = window.DTUI && window.DTUI.isDigivice && window.DTUI.isDigivice();
        fill.addColorStop(0, device ? 'rgba(20, 27, 36, 0.96)' : 'rgba(12, 26, 52, 0.96)');
        fill.addColorStop(1, device ? 'rgba(7, 10, 14, 0.97)' : 'rgba(5, 11, 24, 0.97)');
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.clip();
        // Grade
        ctx.fillStyle = rgba(theme, 0.05);
        for (var gx = x + 6; gx < x + w; gx += 12) ctx.fillRect(gx, y, 1, h);
        for (var gy = y + 6; gy < y + h; gy += 12) ctx.fillRect(x, gy, w, 1);
        // Linhas de varredura
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (var sy = y; sy < y + h; sy += 3) ctx.fillRect(x, sy, w, 1);
        // Brilho no topo
        var top = ctx.createLinearGradient(0, y, 0, y + 36);
        top.addColorStop(0, rgba(theme, 0.16));
        top.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = top;
        ctx.fillRect(x, y, w, 36);
        ctx.restore();
        // Borda + cantos cortados acesos
        ctx.save();
        cutPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, CUT);
        ctx.strokeStyle = rgba(theme, 0.42);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + CUT + 16);
        ctx.lineTo(x + 1, y + CUT);
        ctx.lineTo(x + CUT, y + 1);
        ctx.lineTo(x + CUT + 26, y + 1);
        ctx.moveTo(x + w - 1, y + h - CUT - 16);
        ctx.lineTo(x + w - 1, y + h - CUT);
        ctx.lineTo(x + w - CUT, y + h - 1);
        ctx.lineTo(x + w - CUT - 26, y + h - 1);
        ctx.stroke();
        ctx.restore();
        // Pixels no canto de cima
        for (var i = 0; i < 3; i++) {
            bitmap.fillRect(x + w - 10 - i * 6, y + 3, 3, 3, rgba(theme, (0.85 - i * 0.25).toFixed(2)));
        }
        // Trilho da esquerda com uma marca por comando
        if (rows.length > 0) {
            var railX = x + 5;
            var r0 = rows[0].y + 6;
            var last = rows[rows.length - 1];
            var r1 = last.y + last.h - 6;
            bitmap.fillRect(railX, r0, 1, Math.max(1, r1 - r0), rgba(theme, 0.22));
            rows.forEach(function (row) {
                bitmap.fillRect(railX - 1, Math.round(row.y + row.h / 2 - 3), 3, 6, rgba(theme, 0.4));
            });
        }
        bitmap._setDirty();
    }

    function drawBar(bitmap, theme) {
        var ctx = bitmap._context;
        var w = bitmap.width;
        var h = bitmap.height;
        bitmap.clear();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h - 8);
        ctx.lineTo(w - 8, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        var fill = ctx.createLinearGradient(0, 0, w, 0);
        fill.addColorStop(0, rgba(theme, 0.42));
        fill.addColorStop(0.55, rgba(theme, 0.16));
        fill.addColorStop(1, rgba(theme, 0.05));
        ctx.fillStyle = fill;
        ctx.fill();
        var line = ctx.createLinearGradient(0, 0, w, 0);
        line.addColorStop(0, rgba(theme, 0.9));
        line.addColorStop(0.7, rgba(theme, 0.22));
        line.addColorStop(1, rgba(theme, 0.5));
        ctx.fillStyle = line;
        ctx.fillRect(0, 0, w, 1);
        ctx.fillRect(0, h - 1, w - 8, 1);
        ctx.restore();
        bitmap.fillRect(0, 0, 3, h, theme.color);
        // Marcas na ponta direita
        for (var i = 0; i < 3; i++) {
            bitmap.fillRect(w - 12 - i * 5, Math.round((h - 10) / 2), 2, 10, rgba(theme, (0.7 - i * 0.2).toFixed(2)));
        }
        bitmap._setDirty();
    }

    function drawShine(bitmap) {
        var ctx = bitmap._context;
        bitmap.clear();
        var grad = ctx.createLinearGradient(0, 0, bitmap.width, 0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        bitmap._setDirty();
    }

    function drawChevron(bitmap, theme) {
        var ctx = bitmap._context;
        bitmap.clear();
        ctx.save();
        ctx.fillStyle = theme.color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(bitmap.width, bitmap.height / 2);
        ctx.lineTo(0, bitmap.height);
        ctx.lineTo(2, bitmap.height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Quadradinhos de "dados" piscando na ponta da barra.
    function drawBits(bitmap, theme) {
        bitmap.clear();
        for (var i = 0; i < 5; i++) {
            var s = Math.random() < 0.3 ? 3 : 2;
            var bx = Math.floor(Math.random() * (bitmap.width - s));
            var by = Math.floor(Math.random() * (bitmap.height - s));
            bitmap.fillRect(bx, by, s, s, rgba(theme, (0.2 + Math.random() * 0.4).toFixed(2)));
        }
    }

    function drawScan(bitmap, theme) {
        var ctx = bitmap._context;
        bitmap.clear();
        var grad = ctx.createLinearGradient(0, 0, 0, bitmap.height);
        grad.addColorStop(0, rgba(theme, 0));
        grad.addColorStop(0.75, rgba(theme, 0.10));
        grad.addColorStop(0.92, rgba(theme, 0.22));
        grad.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        bitmap._setDirty();
    }

    // Linha de luz da abertura (painel ainda fechado).
    function drawBeam(bitmap, theme) {
        var w = bitmap.width;
        bitmap.clear();
        bitmap.fillRect(0, 1, w, 5, rgba(theme, 0.22));
        bitmap.fillRect(0, 2, w, 3, rgba(theme, 0.55));
        bitmap.fillRect(0, 3, w, 1, theme.light || '#ffffff');
        bitmap.fillRect(w - 8, 0, 8, 7, rgba(theme, 0.6));
        bitmap.fillRect(w - 5, 2, 5, 3, '#ffffff');
    }

    function drawPulse(bitmap, theme) {
        var ctx = bitmap._context;
        var r = bitmap.width / 2;
        bitmap.clear();
        var grad = ctx.createRadialGradient(r, r, 0, r, r, r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.35, rgba(theme, 0.8));
        grad.addColorStop(1, rgba(theme, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        bitmap._setDirty();
    }

    // points: coordenadas do bitmap. progress < 1: trilha crescendo a partir
    // da unidade.
    function drawLink(bitmap, points, theme, progress) {
        var ctx = bitmap._context;
        var fromUnit = points.slice().reverse();
        var len = pathLength(fromUnit) * progress;
        bitmap.clear();
        ctx.save();
        ctx.lineJoin = 'miter';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 5;
        tracePartial(ctx, fromUnit, len);
        ctx.stroke();
        ctx.strokeStyle = rgba(theme, 0.95);
        ctx.lineWidth = 2;
        tracePartial(ctx, fromUnit, len);
        ctx.stroke();
        // No da unidade
        var end = points[points.length - 1];
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(end[0] + 0.75, end[1] - 3.25, 6.5, 6.5);
        ctx.restore();
        bitmap.fillRect(Math.round(end[0] + 3), Math.round(end[1] - 1), 2, 2, theme.light || '#ffffff');
        // No do painel
        if (progress >= 1) {
            bitmap.fillRect(Math.round(points[0][0] - 1), Math.round(points[0][1] - 3), 3, 6, theme.color);
        }
        bitmap._setDirty();
    }

    //=========================================================================
    // Estado da animacao
    //=========================================================================

    function createFx(win) {
        var fx = {
            key: '',
            anim: null,
            t: 0,
            frame: 0,
            selFrom: -1,
            selT: 99,
            barY: null,
            dirty: false,
            shineT: 0,
            scanT: 0,
            pulseT: 0,
            linkKey: '',
            linkPoints: null,
            theme: null
        };
        fx.link = new Sprite();
        fx.layer = new Sprite();
        fx.panel = new Sprite();
        fx.scan = new Sprite();
        fx.bar = new Sprite();
        fx.shine = new Sprite();
        fx.bits = new Sprite();
        fx.chevron = new Sprite();
        fx.pulse = new Sprite();
        fx.beam = new Sprite();
        fx.shine.blendMode = PIXI.BLEND_MODES.ADD;
        fx.pulse.blendMode = PIXI.BLEND_MODES.ADD;
        fx.pulse.anchor.x = 0.5;
        fx.pulse.anchor.y = 0.5;
        fx.layer.addChild(fx.panel);
        fx.layer.addChild(fx.scan);
        fx.layer.addChild(fx.bar);
        fx.bar.addChild(fx.shine);
        fx.bar.addChild(fx.bits);
        fx.layer.addChild(fx.chevron);
        // Atras do texto (o contents vem depois); linha de luz por cima.
        win.addChildAt(fx.layer, 1);
        win.addChildAt(fx.link, 1);
        win.addChild(fx.pulse);
        win.addChild(fx.beam);
        fx.link.visible = false;
        fx.pulse.visible = false;
        fx.beam.visible = false;
        win._dtc = fx;
        return fx;
    }

    function visibleRows(win) {
        var rows = [];
        var top = win.topIndex();
        var count = Math.min(win.maxItems() - top, win.maxPageItems());
        for (var i = 0; i < count; i++) {
            var rect = win.itemRect(top + i);
            rows.push({ y: win.padding + rect.y, h: rect.height });
        }
        return rows;
    }

    // Refaz os bitmaps quando a janela muda de tamanho, de cor ou de lista.
    function refreshArt(win) {
        var fx = win._dtc;
        var theme = UI.windowTheme(win);
        var key = [win.width, win.height, theme.color, win.maxItems(), win.topIndex()].join(':');
        if (fx.key === key) return;
        var colorChanged = !fx.theme || fx.theme.color !== theme.color;
        fx.key = key;
        fx.theme = theme;
        var w = Math.max(1, win.width);
        var h = Math.max(1, win.height);
        fx.panel.bitmap = new Bitmap(w, h);
        drawPanel(fx.panel.bitmap, theme, visibleRows(win));
        var barW = Math.max(16, w - BAR_X * 2);
        var barH = ROW_H - BAR_INSET * 2;
        if (colorChanged || !fx.bar.bitmap || fx.bar.bitmap.width !== barW) {
            fx.bar.bitmap = new Bitmap(barW, barH);
            drawBar(fx.bar.bitmap, theme);
            fx.shine.bitmap = new Bitmap(48, barH);
            drawShine(fx.shine.bitmap);
            fx.bits.bitmap = new Bitmap(40, barH - 8);
            fx.bits.x = barW - 64;
            fx.bits.y = 4;
            fx.chevron.bitmap = new Bitmap(7, 12);
            drawChevron(fx.chevron.bitmap, theme);
            fx.pulse.bitmap = new Bitmap(10, 10);
            drawPulse(fx.pulse.bitmap, theme);
        }
        fx.scan.bitmap = new Bitmap(Math.max(1, w - INSET * 2 - 2), 26);
        drawScan(fx.scan.bitmap, theme);
        fx.scan.x = INSET + 1;
        fx.beam.bitmap = new Bitmap(Math.max(1, w - INSET * 2), 7);
        drawBeam(fx.beam.bitmap, theme);
        fx.linkKey = '';
    }

    function introLength(win) {
        var rows = Math.max(1, Math.min(win.maxItems(), win.maxPageItems()));
        return ROW_START + (rows - 1) * ROW_STEP + Math.max(ROW_FRAMES, DECODE ? DECODE_FRAMES : 0);
    }

    function startIntro(win) {
        var fx = win._dtc;
        fx.anim = 'in';
        fx.t = 0;
        fx.selFrom = -1;
        fx.selT = 99;
        fx.barY = null;
        fx.shineT = SHINE_PERIOD - 10;
        fx.pulseT = 0;
        fx.linkKey = '';
        fx.dirty = true;
        win.contentsOpacity = 255;
        // O setup do SRPG_core roda depois do update das janelas: sem isso o
        // 1o quadro mostraria os nomes prontos e o painel ainda fechado.
        fx.layer.scale.x = 0;
        fx.layer.x = win.width;
        if (win.contents) Window_Selectable.prototype.refresh.call(win);
    }

    function startOutro(win) {
        var fx = win._dtc;
        fx.anim = 'out';
        fx.t = 0;
        fx.linkKey = '';
    }

    // Deslocamento, opacidade e decodificacao de uma linha agora.
    function rowState(win, index) {
        var fx = win._dtc;
        var st = { dx: 0, alpha: 1, decode: 1 };
        if (!fx) return st;
        var selected = index === win.index();
        var selK = ease(fx.selT / SELECT_FRAMES);
        if (selected) {
            st.dx = SELECT_DX * selK;
            if (DECODE && fx.selT < SELECT_DECODE) st.decode = fx.selT / SELECT_DECODE;
        } else if (index === fx.selFrom) {
            st.dx = SELECT_DX * (1 - selK);
        }
        if (fx.anim === 'in') {
            var k = fx.t - (ROW_START + (index - win.topIndex()) * ROW_STEP);
            var p = ease(k / ROW_FRAMES);
            st.alpha = p;
            st.dx += 16 * (1 - p);
            if (DECODE) st.decode = Math.min(st.decode, clamp01(k / DECODE_FRAMES));
        }
        return st;
    }

    function drawRow(win, index) {
        var command = win._list[index];
        if (!command) return;
        var theme = UI.windowTheme(win);
        var st = rowState(win, index);
        var rect = win.itemRect(index);
        var c = win.contents;
        c.clearRect(rect.x, rect.y, rect.width, rect.height);
        if (st.alpha <= 0.01) return;
        var selected = index === win.index();
        var enabled = win.isCommandEnabled(index);
        var cy = rect.y + rect.height / 2;
        var hx = rect.x + HEX_X + st.dx;
        c.paintOpacity = Math.round(255 * st.alpha * (enabled ? 1 : 0.45));
        // Separador
        if (index < win.maxItems() - 1) {
            c.fillRect(rect.x + TEXT_X, rect.y + rect.height - 1, rect.width - TEXT_X - 4, 1, 'rgba(255, 255, 255, 0.06)');
        }
        // Icone na moldura hexagonal
        var ctx = c._context;
        ctx.save();
        hexPath(ctx, hx, cy, HEX_R);
        ctx.fillStyle = selected ? rgba(theme, 0.30) : 'rgba(255, 255, 255, 0.04)';
        ctx.fill();
        ctx.lineWidth = selected ? 1.5 : 1;
        ctx.strokeStyle = selected ? theme.color : rgba(theme, 0.32);
        ctx.stroke();
        ctx.restore();
        c._setDirty();
        if (command.icon) UI.drawIconScaled(c, command.icon, Math.round(hx - 12), Math.round(cy - 12), 24);
        var right = rect.x + rect.width - 8;
        // Habilidade direto no menu (BOB_BattleCommandList "Skill:x"): custo.
        if (command.symbol === 'customSkill' && command.ext && win._actor) {
            var cost = firstCost(win._actor, command.ext);
            if (cost) {
                c.fontSize = 13;
                c.textColor = win._actor.canPaySkillCost(command.ext) ? cost.color : BAD;
                var cw = c.measureTextWidth(cost.text);
                c.drawText(cost.text, right - cw, rect.y, cw, rect.height, 'right');
                right -= cw + 8;
            }
        }
        var name = stripCodes(win.commandName(index));
        var tx = rect.x + TEXT_X + st.dx;
        fitFont(c, name, right - tx, 18, 12);
        var color = !enabled ? UI.MUTED : selected ? '#ffffff' : '#cfdcea';
        drawDecoded(c, name, tx, rect.y, right - tx, rect.height, st.decode, color, theme.light || theme.color);
        c.paintOpacity = 255;
        win.resetFontSettings();
    }

    function startSelect(win, last) {
        var fx = win._dtc;
        if (!fx) return;
        fx.selFrom = last;
        fx.selT = 0;
        fx.shineT = 0;
    }

    //=========================================================================
    // Atualizacao por quadro
    //=========================================================================

    function updateBar(win, alpha) {
        var fx = win._dtc;
        var bar = fx.bar;
        var index = win.index();
        if (index < 0 || index >= win.maxItems() || win.openness <= 0 || !bar.bitmap) {
            bar.visible = false;
            fx.chevron.visible = false;
            return;
        }
        var rect = win.itemRect(index);
        var targetY = win.padding + rect.y + BAR_INSET;
        if (fx.barY === null || Math.abs(targetY - fx.barY) < 0.5) {
            fx.barY = targetY;
        } else {
            fx.barY += (targetY - fx.barY) * 0.4;
        }
        var appear = 1;
        if (fx.anim === 'in') {
            appear = ease((fx.t - (ROW_START + (index - win.topIndex()) * ROW_STEP)) / ROW_FRAMES);
        }
        var active = win.active;
        bar.visible = true;
        bar.x = BAR_X;
        bar.y = Math.round(fx.barY);
        bar.opacity = 255 * appear * alpha * (active ? 1 : 0.55);
        // Brilho passando
        fx.shineT = (fx.shineT + 1) % SHINE_PERIOD;
        var shineK = fx.shineT / SHINE_FRAMES;
        fx.shine.visible = active && shineK < 1;
        if (fx.shine.visible) {
            var travel = bar.bitmap.width * 0.8;
            fx.shine.x = -48 + (travel + 48) * shineK;
            fx.shine.opacity = 255 * Math.sin(Math.PI * shineK);
        }
        // Dados piscando
        fx.bits.visible = active;
        if (active && fx.frame % 6 === 0 && fx.bits.bitmap) drawBits(fx.bits.bitmap, fx.theme);
        // Seta
        var chevron = fx.chevron;
        chevron.visible = true;
        chevron.opacity = bar.opacity;
        chevron.x = 11 + (active ? Math.round((Math.sin(fx.frame / 8) + 1) * 1.5) : 0);
        chevron.y = bar.y + Math.round((bar.bitmap.height - 12) / 2);
    }

    function updateScan(win) {
        var fx = win._dtc;
        var scan = fx.scan;
        fx.scanT = (fx.scanT + 1) % SCAN_PERIOD;
        var k = fx.scanT / SCAN_FRAMES;
        scan.visible = k < 1 && win.openness > 0 && !!scan.bitmap;
        if (!scan.visible) return;
        var room = win.height - INSET * 2 - scan.bitmap.height;
        scan.y = INSET + Math.round(room * k);
        scan.opacity = 255 * Math.sin(Math.PI * k);
    }

    function linkEvent(win) {
        if (win._dtLinkEvent) return win._dtLinkEvent;
        if (win instanceof Window_ActorCommand && $gameSystem.isSRPGMode() && $gameTemp.activeEvent) {
            return $gameTemp.activeEvent() || null;
        }
        return null;
    }

    function hideLink(fx) {
        fx.link.visible = false;
        fx.pulse.visible = false;
        fx.linkPoints = null;
    }

    function updateLink(win, progress, alpha) {
        var fx = win._dtc;
        var ev = LINK && win.openness > 0 ? linkEvent(win) : null;
        if (!ev || fx.barY === null || !fx.bar.bitmap) {
            hideLink(fx);
            return;
        }
        var tw = $gameMap.tileWidth();
        var th = $gameMap.tileHeight();
        var sx = win.width - INSET;
        // Altura da barra ja com a escala da abertura/fechamento.
        var sy = Math.round(fx.layer.y + (fx.barY + fx.bar.bitmap.height / 2) * fx.layer.scale.y);
        // O SRPG_core encosta o menu no quadrado da unidade: a trilha entra
        // um pouco nele.
        var ex = Math.round(ev.screenX() - win.x - tw / 2 + 10);
        var ey = Math.round(ev.screenY() - win.y - th / 2);
        if (ex - sx < 6) {
            hideLink(fx);
            return;
        }
        var key = [sx, sy, ex, ey, fx.theme.color, Math.round(progress * 24)].join(':');
        if (key !== fx.linkKey) {
            fx.linkKey = key;
            var points = linkPoints(sx, sy, ex, ey);
            var bx = sx - 6;
            var by = Math.min(sy, ey) - 8;
            var bw = ex - bx + 12;
            var bh = Math.abs(ey - sy) + 16;
            var bitmap = fx.link.bitmap;
            if (!bitmap || bitmap.width < bw || bitmap.height < bh) {
                bitmap = new Bitmap(bw, bh);
                fx.link.bitmap = bitmap;
            }
            drawLink(bitmap, points.map(function (p) {
                return [p[0] - bx, p[1] - by];
            }), fx.theme, progress);
            fx.link.x = bx;
            fx.link.y = by;
            fx.linkPoints = points;
        }
        fx.link.visible = true;
        fx.link.opacity = 255 * alpha * (win.active ? 1 : 0.6);
        // Pulso de dados do menu ate a unidade
        fx.pulseT = (fx.pulseT + 1) % PULSE_PERIOD;
        var k = fx.pulseT / PULSE_FRAMES;
        fx.pulse.visible = win.active && !fx.anim && k < 1 && !!fx.linkPoints;
        if (fx.pulse.visible) {
            var at = pointAt(fx.linkPoints, pathLength(fx.linkPoints) * k);
            fx.pulse.x = at[0];
            fx.pulse.y = at[1];
            fx.pulse.opacity = 255 * Math.min(1, Math.sin(Math.PI * k) * 1.6);
        }
    }

    function updateBeam(win, sx, intensity) {
        var beam = win._dtc.beam;
        beam.visible = intensity > 0.01 && !!beam.bitmap && win.openness > 0;
        if (!beam.visible) return;
        var w = beam.bitmap.width;
        beam.scale.x = sx;
        beam.x = INSET + w * (1 - sx);
        beam.y = Math.round(win.height / 2 - beam.bitmap.height / 2);
        beam.opacity = 255 * intensity;
    }

    function updateCommandFx(win) {
        var fx = win._dtc;
        if (win.opacity !== 0) win.opacity = 0;
        fx.frame++;
        refreshArt(win);
        var lineScale = Math.min(1, 2 / Math.max(1, win.height));
        var sx = 1;
        var sy = 1;
        var contentsAlpha = 1;
        var linkAlpha = 1;
        var linkProgress = 1;
        var beam = 0;
        if (fx.anim === 'in') {
            fx.t++;
            var unfold = ease((fx.t - UNFOLD_START) / (UNFOLD_END - UNFOLD_START));
            sx = ease(fx.t / LINE_END);
            sy = lineScale + (1 - lineScale) * unfold;
            linkProgress = ease(fx.t / LINK_FRAMES);
            beam = 1 - unfold;
            if (fx.t >= introLength(win)) fx.anim = null;
        } else if (fx.anim === 'out') {
            fx.t++;
            var fold = ease((fx.t - 1) / 6);
            contentsAlpha = 1 - clamp01(fx.t / 3);
            sy = lineScale + (1 - lineScale) * (1 - fold);
            sx = 1 - ease((fx.t - 5) / (OUTRO_FRAMES - 5));
            linkAlpha = 1 - clamp01(fx.t / OUTRO_FRAMES);
            beam = fold;
            if (fx.t >= OUTRO_FRAMES) {
                fx.anim = null;
                win._closing = false;
                win.openness = 0;
                sx = 1;
                sy = 1;
                contentsAlpha = 1;
                beam = 0;
            }
        } else if (!ANIMATE) {
            sy = win.openness / 255;
        }
        fx.layer.visible = win.openness > 0;
        fx.layer.scale.x = sx;
        fx.layer.x = win.width * (1 - sx);
        fx.layer.scale.y = sy;
        fx.layer.y = win.height / 2 * (1 - sy);
        win.contentsOpacity = 255 * contentsAlpha;
        updateBar(win, contentsAlpha);
        updateScan(win);
        updateLink(win, linkProgress, linkAlpha);
        updateBeam(win, sx, beam);
        // Linhas animando: redesenha (e mais uma vez quando param).
        var animating = fx.anim === 'in' || fx.selT <= Math.max(SELECT_FRAMES, SELECT_DECODE);
        if (fx.selT < 99) fx.selT++;
        if ((animating || fx.dirty) && win.contents) {
            Window_Selectable.prototype.refresh.call(win);
            fx.dirty = animating;
        }
    }

    //=========================================================================
    // Visual aplicado na janela de comandos
    //=========================================================================

    // _dtBase: classe da janela (Window_ActorCommand no menu da unidade;
    // Window_Command em menus novos, ex.: DT_OpponentInfo).
    var METHODS = {
        windowWidth: function () {
            return WIDTH;
        },
        standardPadding: function () {
            return PADDING;
        },
        lineHeight: function () {
            return ROW_H;
        },
        updateCursor: function () {
            this.setCursorRect(0, 0, 0, 0);
        },
        update: function () {
            this._dtBase.update.call(this);
            updateCommandFx(this);
        },
        select: function (index) {
            var last = this.index();
            this._dtBase.select.call(this, index);
            if (last !== index) startSelect(this, last);
        },
        drawItem: function (index) {
            drawRow(this, index);
        }
    };

    // Abre na hora (o MV so mostra o contents com openness 255) e anima por
    // conta propria; fecha depois da animacao de saida.
    var ANIM_METHODS = {
        open: function () {
            var restart = !this.isOpen() || this._closing;
            this._opening = false;
            this._closing = false;
            this.openness = 255;
            if (restart) startIntro(this);
        },
        close: function () {
            if (this.openness <= 0 || this._closing) return;
            this._opening = false;
            this._closing = true;
            startOutro(this);
        },
        updateOpen: function () {
        },
        updateClose: function () {
        }
    };

    function assign(target, methods) {
        Object.keys(methods).forEach(function (name) {
            target[name] = methods[name];
        });
    }

    function styleBattleCommandWindow(win, base) {
        if (!win || win._dtBattleCommand) return;
        win._dtBattleCommand = true;
        win._dtBase = base || Window_ActorCommand.prototype;
        assign(win, METHODS);
        if (ANIMATE) assign(win, ANIM_METHODS);
        // Menu da unidade: cor do personagem. Menus sem ator (ex.: oponente)
        // seguem o tema atual.
        win.dtColorSubject = function () {
            return this._actor || null;
        };
        // Menu do oponente: setup(evento, ...) diz para onde vai a trilha.
        if (typeof win.setup === 'function') {
            var baseSetup = win.setup;
            win.setup = function (subject) {
                this._dtLinkEvent = subject instanceof Game_CharacterBase ? subject : null;
                return baseSetup.apply(this, arguments);
            };
        }
        createFx(win);
        win.opacity = 0;
        win.updatePadding();
        win.move(win.x, win.y, win.windowWidth(), win.windowHeight());
        win.createContents();
    }

    // DT_ActorMenus (menu da unidade) e DT_OpponentInfo chamam pelo DTUI.
    UI.styleBattleCommandWindow = styleBattleCommandWindow;
})();
