//=============================================================================
// DT_DTerminal.js
//=============================================================================
/*:
 * @plugindesc v1.0 D-Terminal moderno: tela de apps, E-mail, Site Desapega e
 * visual novo do Glossario (mesma linguagem do DT_UpdateSystem).
 * @author Walter
 *
 * @param Apps
 * @text Apps do D-Terminal
 * @type struct<DTApp>[]
 * @desc Apps mostrados na tela inicial, na ordem.
 * @default ["{\"name\":\"E-mail\",\"subtitle\":\"Caixa de entrada\",\"icon\":\"2491\",\"type\":\"mail\",\"glossary\":\"\",\"commonEvent\":\"0\",\"show\":\"\"}","{\"name\":\"Site Desapega\",\"subtitle\":\"Mercado online de Agentes\",\"icon\":\"208\",\"type\":\"shop\",\"glossary\":\"\",\"commonEvent\":\"0\",\"show\":\"\"}","{\"name\":\"Cartas\",\"subtitle\":\"Coleção de cartas\",\"icon\":\"914\",\"type\":\"glossary\",\"glossary\":\"3 Cartas 1\",\"commonEvent\":\"0\",\"show\":\"$gameSwitches.value(67)\"}","{\"name\":\"Digipédia\",\"subtitle\":\"Banco de dados Digimon\",\"icon\":\"189\",\"type\":\"glossary\",\"glossary\":\"1 Digipédia 1\",\"commonEvent\":\"0\",\"show\":\"\"}","{\"name\":\"Dicas\",\"subtitle\":\"Dicas e informações\",\"icon\":\"190\",\"type\":\"glossary\",\"glossary\":\"2 Dicas 1\",\"commonEvent\":\"0\",\"show\":\"\"}","{\"name\":\"Desligar\",\"subtitle\":\"Fechar o D-Terminal\",\"icon\":\"0\",\"type\":\"close\",\"glossary\":\"\",\"commonEvent\":\"0\",\"show\":\"\"}"]
 *
 * @param Logo Icon
 * @text Icone do D-Terminal
 * @type number
 * @default 882
 *
 * @param Currency Icon
 * @text Icone da moeda
 * @type number
 * @default 464
 *
 * @param Boot SE
 * @text SE ao ligar
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Interface beep 82
 *
 * @param Style
 * @text Estilo do visual
 * @type select
 * @option Digivice
 * @option Padrão
 * @desc Estilo inicial. Digivice: cantos cortados, paineis como telas de
 * LCD, numeros em LCD e barras em blocos. Padrão: visual arredondado.
 * O jogador troca em Opcoes (vale para todos os saves).
 * @default Digivice
 *
 * @param Style Option Name
 * @text Nome da opcao de estilo
 * @desc Nome da opcao na tela de Opcoes. Vazio = sem opcao (fica o
 * estilo do parametro acima).
 * @default Estilo do visual
 *
 * @help
 * ============================================================================
 * D-Terminal
 * ============================================================================
 *
 * Comando de plugin:
 *   DTerminal Open
 *     Abre a tela inicial do D-Terminal e espera ela fechar (o evento
 *     continua no comando seguinte depois de "Desligar").
 *
 * Tipos de app:
 *   mail        Caixa de entrada. Os e-mails, a chegada e os lidos/nao lidos
 *               vem do DT_Email.js (sem Eventos Comuns).
 *   shop        Vitrine do Site Desapega. Itens, encomenda e entrega vem do
 *               DT_Desapega.js (sem Eventos Comuns).
 *   glossary    Chama o SceneGlossary (argumentos do GLOSSARY_CALL).
 *   commonEvent Roda um Evento Comum dentro do D-Terminal.
 *   close       Desliga o D-Terminal.
 *
 * O Scene_Glossary (Cartas, Digipedia, Dicas) ganha o visual novo em
 * qualquer lugar em que for aberto.
 *
 * Avisos (popups) no canto inferior direito, no mapa e na batalha:
 * DTUI.pushToast(...) e usado pelo DT_Email e pelo DT_Desapega. Avisos que
 * chegam juntos ficam empilhados (ate 3 na tela; os outros esperam a vez).
 * Se o jogador sair do mapa com um aviso na tela, ele volta ao retornar.
 */
/*~struct~DTApp:
 * @param name
 * @text Nome
 *
 * @param subtitle
 * @text Subtitulo
 *
 * @param icon
 * @text Icone
 * @type number
 * @default 0
 *
 * @param type
 * @text Tipo
 * @type select
 * @option mail
 * @option shop
 * @option glossary
 * @option commonEvent
 * @option close
 * @default commonEvent
 *
 * @param glossary
 * @text Argumentos do Glossario
 * @desc Para o tipo glossary. Ex.: 3 Cartas 1
 *
 * @param commonEvent
 * @text Evento Comum
 * @desc Para o tipo commonEvent.
 * @type common_event
 * @default 0
 *
 * @param show
 * @text Condicao para aparecer
 * @desc Codigo JS. Vazio = sempre aparece.
 */

window.Imported = window.Imported || {};
window.Imported.DT_DTerminal = true;

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_DTerminal');

    var DEFAULT_APPS = [
        { name: 'E-mail', subtitle: 'Caixa de entrada', icon: 2491, type: 'mail', glossary: '', commonEvent: 0, show: '' },
        { name: 'Site Desapega', subtitle: 'Mercado online de Agentes', icon: 208, type: 'shop', glossary: '', commonEvent: 0, show: '' },
        { name: 'Cartas', subtitle: 'Coleção de cartas', icon: 914, type: 'glossary', glossary: '3 Cartas 1', commonEvent: 0, show: '$gameSwitches.value(67)' },
        { name: 'Digipédia', subtitle: 'Banco de dados Digimon', icon: 189, type: 'glossary', glossary: '1 Digipédia 1', commonEvent: 0, show: '' },
        { name: 'Dicas', subtitle: 'Dicas e informações', icon: 190, type: 'glossary', glossary: '2 Dicas 1', commonEvent: 0, show: '' },
        { name: 'Desligar', subtitle: 'Fechar o D-Terminal', icon: 0, type: 'close', glossary: '', commonEvent: 0, show: '' }
    ];

    function parseApps(raw) {
        if (!raw) return DEFAULT_APPS;
        try {
            return JSON.parse(raw).map(function (json) {
                var data = JSON.parse(json);
                return {
                    name: String(data.name || ''),
                    subtitle: String(data.subtitle || ''),
                    icon: Number(data.icon || 0),
                    type: String(data.type || 'commonEvent'),
                    glossary: String(data.glossary || ''),
                    commonEvent: Number(data.commonEvent || 0),
                    show: String(data.show || '')
                };
            });
        } catch (e) {
            console.error('DT_DTerminal: parametro Apps invalido', e);
            return DEFAULT_APPS;
        }
    }

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    var _apps = parseApps(params['Apps']);
    var _logoIcon = paramNumber('Logo Icon', 882);
    var _currencyIcon = paramNumber('Currency Icon', 464);
    var _bootSe = params['Boot SE'] !== undefined ? String(params['Boot SE']) : 'Interface beep 82';
    // Estilo do visual: 1 = Padrao, 2 = Digivice. O parametro e o valor
    // inicial; a opcao (ConfigManager) guarda a escolha do jogador.
    var STYLE_SYMBOL = 'dtUiStyle';
    var STYLE_LABELS = ['Padrão', 'Digivice'];
    var _styleDefault = /^padr/i.test(String(params['Style'] || 'Digivice').trim()) ? 1 : 2;
    var _styleOptionName = params['Style Option Name'] === undefined ? 'Estilo do visual'
        : String(params['Style Option Name']).trim();
    var _styleOverride = null;

    //=========================================================================
    // Paleta e helpers de desenho (mesma linguagem do DT_UpdateSystem.js)
    //=========================================================================

    var ACCENT = '#4fd8ff';
    var ACCENT_SOFT = 'rgba(79, 216, 255, 0.35)';
    // No Digivice, o fillRoundRect troca estas cores pelo fundo de tela.
    var PANEL_BG = 'rgba(8, 16, 34, 0.88)';
    var CARD_BG = 'rgba(12, 22, 44, 0.92)';
    var MUTED = '#9fb3c8';
    var DARK_TEXT = '#08111f';
    var GOLD = '#ffc440';
    var GOLD_TEXT = '#ffd77a';
    var POWER = '#ff7a7a';

    //=========================================================================
    // Tema de cor. O ciano e o tema base; janelas e telas de um personagem
    // desenham com o tema dele (DT_CharacterColors). UI.ACCENT,
    // UI.ACCENT_SOFT e UI.accent(alfa) leem o tema atual na hora do desenho:
    // a pilha de UI.withTheme, senao o tema da cena, senao o base.
    //=========================================================================

    function hexToRgb(hex) {
        var n = parseInt(String(hex).replace('#', ''), 16) || 0;
        return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }

    function rgbToHex(rgb) {
        return '#' + rgb.map(function (v) {
            var s = Math.round(Math.max(0, Math.min(255, v))).toString(16);
            return s.length < 2 ? '0' + s : s;
        }).join('');
    }

    function mixRgb(a, b, t) {
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }

    // Mesma cor, mais escura e um pouco menos saturada (inicio das barras).
    function deepRgb(rgb) {
        var r = rgb[0] / 255;
        var g = rgb[1] / 255;
        var b = rgb[2] / 255;
        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        var l = (max + min) / 2;
        var d = max - min;
        var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        var h = 0;
        if (d > 0) {
            if (max === r) h = ((g - b) / d) % 6;
            else if (max === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
        }
        h = (h * 60 + 360) % 360;
        s *= 0.9;
        l *= 0.68;
        var c = (1 - Math.abs(2 * l - 1)) * s;
        var x = c * (1 - Math.abs((h / 60) % 2 - 1));
        var m = l - c / 2;
        var parts = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
            : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
        return parts.map(function (v) {
            return (v + m) * 255;
        });
    }

    // color: destaque; soft: bordas; tint/pill: fundos; deep -> color:
    // gradiente das barras; light: texto claro tingido.
    function makeTheme(hex, extra) {
        var rgb = hexToRgb(hex);
        var text = rgb.join(', ');
        var theme = {
            key: '',
            name: '',
            color: rgbToHex(rgb),
            rgb: text,
            soft: 'rgba(' + text + ', 0.35)',
            tint: 'rgba(' + text + ', 0.10)',
            pill: 'rgba(' + text + ', 0.22)',
            deep: rgbToHex(deepRgb(rgb)),
            light: rgbToHex(mixRgb(rgb, [255, 255, 255], 0.7))
        };
        Object.keys(extra || {}).forEach(function (k) {
            theme[k] = extra[k];
        });
        return theme;
    }

    var BASE_THEME = makeTheme(ACCENT, { deep: '#2a7fff', light: '#c8f3ff', soft: ACCENT_SOFT });
    var _themeStack = [];

    function currentTheme() {
        if (_themeStack.length > 0) return _themeStack[_themeStack.length - 1];
        var resolver = window.DTUI && window.DTUI.sceneThemeResolver;
        var theme = resolver ? resolver() : null;
        return theme || BASE_THEME;
    }

    // Desenha fn com o tema (null = mantem o atual).
    function withTheme(theme, fn, thisArg) {
        if (!theme) return fn.call(thisArg);
        _themeStack.push(theme);
        try {
            return fn.call(thisArg);
        } finally {
            _themeStack.pop();
        }
    }

    function accent(alpha) {
        return 'rgba(' + currentTheme().rgb + ', ' + alpha + ')';
    }

    // Janela com dono (dtColorSubject: ator/battler) usa o tema dele.
    function windowTheme(win) {
        var subject = win && win.dtColorSubject ? win.dtColorSubject() : null;
        return subject && window.DTUI.themeFor ? window.DTUI.themeFor(subject) : currentTheme();
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    //=========================================================================
    // Estilo Digivice (parametro "Estilo do visual"): cantos cortados a 45
    // graus, paineis como telas de LCD (pontos + linhas de varredura), selos
    // em etiqueta de pontas cortadas e barras em blocos. Os plugins DT chamam
    // UI.fillRoundRect / drawPill / drawBar na hora de desenhar, entao a troca
    // vale para todas as telas. Circulos (w = h, r = metade) continuam redondos.
    //=========================================================================

    function styleLevel(value) {
        var n = Number(value);
        return n === 1 || n === 2 ? n : _styleDefault;
    }

    function isDigivice() {
        if (_styleOverride !== null) return _styleOverride;
        if (!_styleOptionName) return _styleDefault === 2;
        return styleLevel(ConfigManager[STYLE_SYMBOL]) === 2;
    }

    // Desenha fn com um estilo fixo (previa da tela de Opcoes).
    function withStyle(digivice, fn, thisArg) {
        var saved = _styleOverride;
        _styleOverride = !!digivice;
        try {
            return fn.call(thisArg);
        } finally {
            _styleOverride = saved;
        }
    }

    // Estilo trocado com a tela aberta: redesenha as janelas da cena.
    function refreshStyle() {
        var scene = SceneManager._scene;
        if (!scene) return;
        var visit = function (node) {
            if (node instanceof Window) {
                if (node._dtPanel) node._dtPanel._w = -1;
                if (typeof node.refresh === 'function') {
                    try {
                        node.refresh();
                    } catch (e) {
                        console.warn('DT_DTerminal: refresh do estilo', e);
                    }
                }
            }
            (node.children || []).forEach(visit);
        };
        visit(scene);
    }

    // Cores de painel antigas (azul-marinho) viram o fundo escuro de tela.
    var PANEL_FILL_RE = /^rgba\(\s*(?:8,\s*16,\s*34|12,\s*22,\s*44|10,\s*16,\s*30|10,\s*14,\s*30|6,\s*12,\s*28|6,\s*16,\s*28|11,\s*16,\s*21|14,\s*20,\s*26)\s*,\s*([\d.]+)\s*\)$/;
    var SCREEN_RGB = '11, 16, 21';

    function screenFill(alpha) {
        return 'rgba(' + SCREEN_RGB + ', ' + alpha + ')';
    }

    function panelAlpha(fill) {
        if (typeof fill !== 'string') return -1;
        var m = PANEL_FILL_RE.exec(fill);
        return m ? Number(m[1]) : -1;
    }

    function chamferPath(ctx, x, y, w, h, c) {
        c = Math.max(0, Math.min(c, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + c);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h - c);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    // Etiqueta: lados retos e pontas cortadas (no lugar da pilula).
    function tagPath(ctx, x, y, w, h, k) {
        ctx.beginPath();
        ctx.moveTo(x, y + h / 2);
        ctx.lineTo(x + k, y);
        ctx.lineTo(x + w - k, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w - k, y + h);
        ctx.lineTo(x + k, y + h);
        ctx.closePath();
    }

    function shapePath(ctx, x, y, w, h, r) {
        if (r <= 0 || !isDigivice()) {
            roundRectPath(ctx, x, y, w, h, r);
            return;
        }
        if (Math.abs(w - h) < 1 && r >= Math.min(w, h) / 2 - 0.5) {
            roundRectPath(ctx, x, y, w, h, r);
        } else if (w > h && r >= h / 2 - 0.5) {
            tagPath(ctx, x, y, w, h, Math.max(2, Math.round(h * 0.38)));
        } else {
            chamferPath(ctx, x, y, w, h, Math.max(1.5, Math.round(r * 0.75)));
        }
    }

    // Textura de tela (pontos + varredura), feita uma vez.
    var _screenTexture = null;
    function screenTexture() {
        if (!_screenTexture) {
            var canvas = document.createElement('canvas');
            canvas.width = 4;
            canvas.height = 4;
            var t = canvas.getContext('2d');
            t.fillStyle = 'rgba(255, 255, 255, 0.035)';
            t.fillRect(1, 1, 1, 1);
            t.fillStyle = 'rgba(0, 0, 0, 0.20)';
            t.fillRect(0, 3, 4, 1);
            _screenTexture = canvas;
        }
        return _screenTexture;
    }

    function drawScreenTexture(ctx, x, y, w, h, r, alpha) {
        ctx.save();
        shapePath(ctx, x, y, w, h, r);
        ctx.clip();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = ctx.createPattern(screenTexture(), 'repeat');
        ctx.fillRect(x, y, w, h);
        var glare = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 60));
        glare.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glare;
        ctx.fillRect(x, y, w, Math.min(h, 60));
        ctx.restore();
    }

    function fillRoundRect(bitmap, x, y, w, h, r, fill, stroke, lineWidth) {
        if (w <= 0 || h <= 0) return;
        r = Math.min(r, w / 2, h / 2);
        var ctx = bitmap._context;
        var alpha = isDigivice() ? panelAlpha(fill) : -1;
        if (alpha >= 0) fill = screenFill(alpha);
        ctx.save();
        shapePath(ctx, x, y, w, h, r);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        ctx.restore();
        if (alpha > 0 && w >= 90 && h >= 34) drawScreenTexture(ctx, x, y, w, h, r, alpha);
        if (stroke) {
            ctx.save();
            shapePath(ctx, x, y, w, h, r);
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth || 2;
            ctx.stroke();
            ctx.restore();
        }
        bitmap._setDirty();
    }

    function drawIconScaled(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var iconSet = ImageManager.loadSystem('IconSet');
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        bitmap.blt(iconSet, iconIndex % 16 * pw, Math.floor(iconIndex / 16) * ph, pw, ph, x, y, size, size);
    }

    // Selo arredondado (etiqueta no Digivice); alignRight: x e a borda
    // direita. Retorna a largura.
    function drawPill(bitmap, text, x, y, h, fill, stroke, color, fontSize, alignRight) {
        bitmap.fontSize = fontSize;
        var w = bitmap.measureTextWidth(text) + (isDigivice() ? 26 : 20);
        var px = alignRight ? x - w : x;
        fillRoundRect(bitmap, px, y, w, h, h / 2, fill, stroke, 1.5);
        bitmap.textColor = color;
        bitmap.drawText(text, px, y, w, h, 'center');
        return w;
    }

    // Medidor em blocos (Digivice). c1 = base, c2 = topo de cada bloco.
    function drawSegBar(bitmap, x, y, w, h, rate, c1, c2, count) {
        if (w <= 0 || h <= 0) return;
        var ctx = bitmap._context;
        var gap = h >= 8 ? 2 : 1;
        if (!count) count = Math.max(4, Math.round((w + gap) / (Math.max(5, h * 0.7) + gap)));
        var bw = (w - gap * (count - 1)) / count;
        rate = Math.max(0, Math.min(1, rate));
        var lit = rate > 0 ? Math.max(1, Math.round(rate * count)) : 0;
        ctx.save();
        for (var i = 0; i < count; i++) {
            var bx = Math.round(x + i * (bw + gap));
            var bwi = Math.max(1, Math.round(x + (i + 1) * (bw + gap) - gap) - bx);
            if (i < lit) {
                var g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, c2);
                g.addColorStop(1, c1);
                ctx.fillStyle = g;
                ctx.fillRect(bx, y, bwi, h);
                if (h >= 6) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
                    ctx.fillRect(bx, y, bwi, Math.max(1, Math.round(h * 0.15)));
                }
            } else {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
                ctx.fillRect(bx, y, bwi, h);
                if (h >= 6 && bwi >= 3) {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(bx + 0.5, y + 0.5, bwi - 1, h - 1);
                }
            }
        }
        ctx.restore();
        bitmap._setDirty();
    }

    function drawBar(bitmap, x, y, w, h, rate) {
        var theme = currentTheme();
        if (isDigivice()) {
            drawSegBar(bitmap, x, y, w, h, rate, theme.deep, theme.color);
            return;
        }
        fillRoundRect(bitmap, x, y, w, h, h / 2, 'rgba(255, 255, 255, 0.12)', null);
        if (rate <= 0) return;
        var fillW = Math.max(h, Math.floor(w * Math.min(1, rate)));
        bitmap.gradientFillRect(x + 1, y + 1, fillW - 2, h - 2, theme.deep, theme.color);
    }

    // Digitos de LCD de 7 segmentos. Segmentos de largura cheia (cantos
    // encostados): le como digito de pixel mesmo pequeno. Os apagados ficam
    // visiveis em "off", como num visor de verdade.
    var LCD_SEGMENTS = {
        '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd',
        '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': ''
    };

    function lcdDigitWidth(h) {
        return Math.round(h * 0.62);
    }

    function lcdGap(h) {
        return Math.max(2, Math.round(h * 0.2));
    }

    function drawLcdDigit(ctx, ch, x, y, h, on, off) {
        var w = lcdDigitWidth(h);
        var t = Math.max(2, Math.round(h * 0.17));
        var m = Math.round((h - t) / 2);
        var lit = LCD_SEGMENTS[ch] || '';
        var segs = {
            a: [x, y, w, t], g: [x, y + m, w, t], d: [x, y + h - t, w, t],
            f: [x, y, t, m + t], b: [x + w - t, y, t, m + t],
            e: [x, y + m, t, h - m], c: [x + w - t, y + m, t, h - m]
        };
        var keys = Object.keys(segs);
        if (off) {
            ctx.fillStyle = off;
            keys.forEach(function (k) {
                if (lit.indexOf(k) < 0) ctx.fillRect(segs[k][0], segs[k][1], segs[k][2], segs[k][3]);
            });
        }
        ctx.fillStyle = on;
        keys.forEach(function (k) {
            if (lit.indexOf(k) >= 0) ctx.fillRect(segs[k][0], segs[k][1], segs[k][2], segs[k][3]);
        });
    }

    // Largura de um texto em LCD (so digitos, '-' e espaco).
    function lcdWidth(text, h) {
        var n = String(text).length;
        return n > 0 ? n * lcdDigitWidth(h) + (n - 1) * lcdGap(h) : 0;
    }

    // Numero em LCD. alignRight: x e a borda direita. digits: completa com
    // posicoes apagadas a esquerda. Retorna a largura.
    function drawLcd(bitmap, text, x, y, h, on, off, alignRight, digits) {
        var str = String(text);
        if (digits) while (str.length < digits) str = ' ' + str;
        var total = lcdWidth(str, h);
        var sx = Math.round(alignRight ? x - total : x);
        var ctx = bitmap._context;
        ctx.save();
        for (var i = 0; i < str.length; i++) {
            drawLcdDigit(ctx, str[i], sx + i * (lcdDigitWidth(h) + lcdGap(h)), Math.round(y), h, on, off);
        }
        ctx.restore();
        bitmap._setDirty();
        return total;
    }

    function isLcdText(text) {
        return /^[0-9 -]+$/.test(String(text));
    }

    // Visor de LCD: fundo escuro, textura de tela e borda.
    function drawScreen(bitmap, x, y, w, h, cut, stroke) {
        var ctx = bitmap._context;
        ctx.save();
        chamferPath(ctx, x, y, w, h, cut);
        ctx.fillStyle = 'rgba(5, 8, 11, 0.96)';
        ctx.fill();
        ctx.restore();
        drawScreenTexture(ctx, x, y, w, h, 0, 1);
        ctx.save();
        chamferPath(ctx, x, y, w, h, cut);
        ctx.strokeStyle = stroke || 'rgba(0, 0, 0, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Parafuso da carcaca.
    function drawScrew(bitmap, cx, cy, r) {
        var ctx = bitmap._context;
        ctx.save();
        var g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, 0, cx, cy, r);
        g.addColorStop(0, '#56606e');
        g.addColorStop(1, '#1d232c');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = '#0b0e12';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.6, cy + r * 0.25);
        ctx.lineTo(cx + r * 0.6, cy - r * 0.25);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // LED de situacao. rgb: '110, 255, 150'.
    function drawLed(bitmap, cx, cy, r, rgb, lit) {
        var ctx = bitmap._context;
        ctx.save();
        if (lit) {
            var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 3);
            glow.addColorStop(0, 'rgba(' + rgb + ', 0.55)');
            glow.addColorStop(1, 'rgba(' + rgb + ', 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = lit ? 'rgb(' + rgb + ')' : 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (lit) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.fillRect(cx - r * 0.45, cy - r * 0.55, r * 0.5, r * 0.4);
        }
        ctx.restore();
        bitmap._setDirty();
    }

    // Carcaca do aparelho: casca escura em degrade, friso na cor do tema e
    // diagonais cheias nos cantos cortados de cima-esquerda e baixo-direita.
    function drawDeviceShell(bitmap, x, y, w, h, cut, color, soft) {
        var ctx = bitmap._context;
        ctx.save();
        var g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, 'rgba(28, 36, 48, 0.97)');
        g.addColorStop(1, 'rgba(13, 18, 25, 0.97)');
        chamferPath(ctx, x, y, w, h, cut);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = '#020407';
        ctx.lineWidth = 2;
        ctx.stroke();
        chamferPath(ctx, x + 3, y + 3, w - 6, h - 6, cut - 1.5);
        ctx.strokeStyle = soft;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(x + 3, y + cut + 1);
        ctx.lineTo(x + cut + 1, y + 3);
        ctx.moveTo(x + w - 3, y + h - cut - 1);
        ctx.lineTo(x + w - cut - 1, y + h - 3);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.fillRect(x + cut, y + 1, w - cut * 2, 1);
        ctx.restore();
        bitmap._setDirty();
    }

    // Pegada da carcaca (frisos horizontais) entre os parafusos.
    function drawGrip(bitmap, x, y, w, rows) {
        for (var i = 0; i < rows; i++) {
            bitmap.fillRect(x, y + i * 6, w, 2, 'rgba(0, 0, 0, 0.55)');
            bitmap.fillRect(x, y + i * 6 + 2, w, 1, 'rgba(255, 255, 255, 0.06)');
        }
    }

    // Simbolo de "ligar/desligar" desenhado (nao ha icone equivalente).
    function drawPowerSymbol(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(3, r / 4);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2 + 0.7, Math.PI * 1.5 - 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - r - 4);
        ctx.lineTo(cx, cy - 2);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    function formatNumber(n) {
        return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    // Prazo de entrega: "5 min" (selo) ou "5 minutos" (texto).
    function durationLabel(minutes, long) {
        if (minutes < 1) {
            var seconds = Math.max(1, Math.round(minutes * 60));
            return long ? seconds + (seconds === 1 ? ' segundo' : ' segundos') : seconds + ' s';
        }
        var m = Math.round(minutes);
        return long ? m + (m === 1 ? ' minuto' : ' minutos') : m + ' min';
    }

    function playSe(name) {
        if (!name) return;
        AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
    }

    // E-mails, chegada e lidos/nao lidos ficam no DT_Email.js.
    function email() {
        return window.DTEmail || null;
    }

    function unreadMailCount() {
        return email() ? email().unreadCount() : 0;
    }

    function unreadMailText(count) {
        return count === 1 ? '1 e-mail não lido' : count + ' e-mails não lidos';
    }

    // Itens, encomenda e entrega da Desapega ficam no DT_Desapega.js.
    function desapega() {
        return window.DTDesapega || null;
    }

    function orderStatusText() {
        var shop = desapega();
        return shop ? shop.statusText() : '';
    }

    function appVisible(app) {
        if (!app.show) return true;
        try {
            return !!(new Function('return (' + app.show + ');'))();
        } catch (e) {
            console.error('DT_DTerminal: erro na condicao do app ' + app.name, e);
            return true;
        }
    }

    //=========================================================================
    // Skin "Digivice" para janelas existentes (mensagem, escolhas, glossario):
    // painel arredondado como filho da janela, moldura do windowskin oculta
    // e cursor desenhado a mao. Acompanha tamanho e abertura da janela.
    //=========================================================================

    function skinRefreshCursor() {
        var pad = this._padding;
        var x = this._cursorRect.x + pad - this.origin.x;
        var y = this._cursorRect.y + pad - this.origin.y;
        var w = this._cursorRect.width;
        var h = this._cursorRect.height;
        var x2 = Math.max(x, pad);
        var y2 = Math.max(y, pad);
        var ox = x - x2;
        var oy = y - y2;
        var w2 = Math.min(w, this._width - pad - x2);
        var h2 = Math.min(h, this._height - pad - y2);
        var bitmap = new Bitmap(w2, h2);
        this._windowCursorSprite.bitmap = bitmap;
        this._windowCursorSprite.setFrame(0, 0, w2, h2);
        this._windowCursorSprite.move(x2, y2);
        if (w > 0 && h > 0) {
            var theme = windowTheme(this);
            fillRoundRect(bitmap, ox + 1, oy + 1, w - 2, h - 2, 8, 'rgba(' + theme.rgb + ', 0.16)', theme.color, 2);
        }
    }

    function skinPanelVisible(win) {
        if (win instanceof Window_Message) return win._background === 0;
        return true;
    }

    function updateSkin(win) {
        var panel = win._dtPanel;
        var show = skinPanelVisible(win);
        panel.visible = show && win.openness > 0;
        if (!show) return;
        win.opacity = 0;
        // Sem borda propria, a borda segue o tema da janela/tela.
        var stroke = win._dtSkinStroke || windowTheme(win).soft;
        if (panel._w !== win.width || panel._h !== win.height || panel._stroke !== stroke) {
            panel._w = win.width;
            panel._h = win.height;
            panel._stroke = stroke;
            var bitmap = new Bitmap(Math.max(1, win.width), Math.max(1, win.height));
            fillRoundRect(bitmap, 3, 3, win.width - 6, win.height - 6, 12, win._dtSkinFill, stroke, 2);
            panel.bitmap = bitmap;
        }
        var rate = win.openness / 255;
        panel.scale.y = rate;
        panel.y = win.height / 2 * (1 - rate);
    }

    function skinWindow(win, fill, stroke) {
        if (!win || win._dtPanel) return;
        win._dtSkinFill = fill || PANEL_BG;
        win._dtSkinStroke = stroke || null;
        win._dtPanel = new Sprite();
        win.addChildAt(win._dtPanel, 1);
        win._refreshCursor = skinRefreshCursor;
        var baseUpdate = win.update;
        win.update = function () {
            baseUpdate.call(this);
            updateSkin(this);
        };
        updateSkin(win);
        win._refreshCursor();
    }

    //=========================================================================
    // Window_DTPanel — base transparente com fundo desenhado a mao
    //=========================================================================

    function Window_DTPanel() {
        this.initialize.apply(this, arguments);
    }

    Window_DTPanel.prototype = Object.create(Window_Base.prototype);
    Window_DTPanel.prototype.constructor = Window_DTPanel;

    Window_DTPanel.prototype.initialize = function (x, y, width, height) {
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.opacity = 0;
    };

    Window_DTPanel.prototype.standardPadding = function () {
        return 8;
    };

    // O RS_MessageAlign faz todo drawTextEx comecar em textPadding * 2,
    // ignorando o x pedido. Os paineis posicionam o proprio texto; o
    // alinhamento (\TA) continua valendo nas janelas de mensagem.
    Window_DTPanel.prototype.processAlign = function () {
    };

    Window_DTPanel.prototype.drawPanel = function (fill, stroke) {
        var c = this.contents;
        fillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, fill || PANEL_BG, stroke || windowTheme(this).soft, 2);
    };

    // Cabecalho padrao das telas: icone, selo, titulo, subtitulo e area a
    // direita (carteira / status), redesenhado a cada refresh().
    function Window_DTHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTHeader.prototype = Object.create(Window_DTPanel.prototype);
    Window_DTHeader.prototype.constructor = Window_DTHeader;

    Window_DTHeader.prototype.initialize = function (x, y, width, height, info) {
        Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._info = info;
        this._progress = -1;
        this.refresh();
    };

    Window_DTHeader.prototype.setProgress = function (rate) {
        rate = Math.min(1, rate);
        if (rate === this._progress) return;
        this._progress = rate;
        this.refresh();
    };

    Window_DTHeader.prototype.refresh = function () {
        var c = this.contents;
        var info = this._info;
        var theme = currentTheme();
        c.clear();
        this.drawPanel();
        var size = c.height - 28;
        fillRoundRect(c, 12, 12, size + 4, size + 4, 12, theme.tint, theme.soft, 2);
        if (info.power) {
            drawPowerSymbol(c, 14 + size / 2, 14 + size / 2 + 2, size / 3, POWER);
        } else {
            drawIconScaled(c, info.icon, 14, 14, size);
        }
        var x = size + 34;
        var right = info.right ? info.right.call(this) : [];
        var rightW = 0;
        right.forEach(function (line, i) {
            c.fontSize = i === 0 ? 18 : 14;
            rightW = Math.max(rightW, c.measureTextWidth(line.text) + (line.icon ? 30 : 0));
        });
        // reserveRight: espaco que uma subclasse desenha a direita (ex.: turno).
        var w = c.width - x - Math.max(rightW, info.reserveRight || 0) - 28;
        // Cabecalho baixo (telas de app) usa um layout mais compacto.
        var compact = c.height < 90;
        c.fontSize = 14;
        c.textColor = theme.color;
        c.drawText(info.tag, x, compact ? 4 : 8, w, 20);
        c.fontSize = compact ? 26 : 30;
        c.textColor = '#ffffff';
        c.drawText(info.title, x, compact ? 20 : 26, w, compact ? 32 : 38);
        c.fontSize = 15;
        c.textColor = MUTED;
        var sub = typeof info.subtitle === 'function' ? info.subtitle.call(this) : info.subtitle;
        c.drawText(sub, x, compact ? 46 : 62, w, 20);

        var ry = compact ? 6 : 16;
        right.forEach(function (line, i) {
            var fs = i === 0 ? 18 : 14;
            c.fontSize = fs;
            c.textColor = line.color || (i === 0 ? '#ffffff' : MUTED);
            var tw = c.measureTextWidth(line.text);
            var rx = c.width - 18 - tw;
            c.drawText(line.text, rx, ry, tw, 28, 'right');
            if (line.icon) drawIconScaled(c, line.icon, rx - 30, ry + 1, 26);
            ry += i === 0 ? 32 : 24;
        });

        if (this._progress >= 0 && this._progress < 1) {
            drawBar(c, x, c.height - (compact ? 6 : 14), c.width - x - 18, compact ? 4 : 6, this._progress);
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTList — lista com linhas em "chip" e brilho no lugar do cursor
    //=========================================================================

    function Window_DTList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTList.prototype.constructor = Window_DTList;

    Window_DTList.prototype.initialize = function (x, y, width, height) {
        this._data = [];
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        skinWindow(this);
        this.createGlowSprite();
    };

    Window_DTList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTList.prototype.itemHeight = function () {
        return 56;
    };

    Window_DTList.prototype.maxItems = function () {
        return this._data.length;
    };

    Window_DTList.prototype.item = function (index) {
        return this._data[index === undefined ? this.index() : index] || null;
    };

    Window_DTList.prototype.setData = function (data) {
        this._data = data;
        this.refresh();
        if (this.index() >= data.length) this.select(Math.max(0, data.length - 1));
    };

    Window_DTList.prototype.createGlowSprite = function () {
        var w = this.contentsWidth();
        var h = this.itemHeight();
        var bitmap = new Bitmap(w, h);
        fillRoundRect(bitmap, 2, 3, w - 4, h - 6, 10, null, ACCENT, 3);
        this._glowSprite = new Sprite(bitmap);
        this._glowSprite.opacity = 0;
        this.addChild(this._glowSprite);
    };

    Window_DTList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        this.updateGlow();
    };

    Window_DTList.prototype.updateGlow = function () {
        var glow = this._glowSprite;
        var index = this.index();
        if (!glow) return;
        if (!this.active || index < 0 || !this.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = this.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > this.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        glow.x = this.padding + rect.x;
        glow.y = this.padding + rect.y;
        glow.opacity = 120 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 135;
    };

    Window_DTList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last === index) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTList.prototype.drawItem = function (index) {
        var item = this.item(index);
        if (!item) return;
        var rect = this.itemRect(index);
        var selected = index === this.index();
        var enabled = this.isItemEnabled(item);
        var fill = selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)';
        var stroke = selected ? ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)';
        if (!enabled && !selected) fill = 'rgba(255, 255, 255, 0.03)';
        fillRoundRect(this.contents, rect.x + 2, rect.y + 3, rect.width - 4, rect.height - 6, 10, fill, stroke, 1.5);
        this.drawRow(item, rect.x + 2, rect.y + 3, rect.width - 4, rect.height - 6, enabled);
        this.resetFontSettings();
    };

    Window_DTList.prototype.isItemEnabled = function () {
        return true;
    };

    Window_DTList.prototype.isCurrentItemEnabled = function () {
        var item = this.item();
        return !!item && this.isItemEnabled(item);
    };

    Window_DTList.prototype.drawRow = function () {
    };

    //=========================================================================
    // Window_DTTile — um app da tela inicial (formato dos cartoes do Update)
    //=========================================================================

    function Window_DTTile() {
        this.initialize.apply(this, arguments);
    }

    Window_DTTile.prototype = Object.create(Window_DTPanel.prototype);
    Window_DTTile.prototype.constructor = Window_DTTile;

    Window_DTTile.prototype.initialize = function (cx, cy, width, height, app) {
        Window_DTPanel.prototype.initialize.call(this, 0, 0, width, height);
        this._app = app;
        this.pivot.x = width / 2;
        this.pivot.y = height / 2;
        this.x = cx;
        this.y = cy;
        this._baseY = cy;
        this._glow = new Sprite(new Bitmap(width, height));
        fillRoundRect(this._glow.bitmap, 6, 6, width - 12, height - 12, 16, null, this.isPower() ? POWER : ACCENT, 4);
        this._glow.opacity = 0;
        this.addChild(this._glow);
        this.refresh();
    };

    Window_DTTile.prototype.isPower = function () {
        return this._app.type === 'close';
    };

    Window_DTTile.prototype.badgeText = function () {
        var app = this._app;
        if (app.type === 'mail') {
            var unread = unreadMailCount();
            if (unread > 0) return String(unread);
        }
        if (app.type === 'shop' && desapega()) return desapega().badgeText();
        return '';
    };

    Window_DTTile.prototype.statusText = function () {
        var app = this._app;
        if (app.type === 'mail') {
            var unread = unreadMailCount();
            if (unread > 0) return unreadMailText(unread);
        }
        var shop = app.type === 'shop' ? desapega() : null;
        if (shop) {
            var status = shop.statusText();
            if (status) return status;
            var count = shop.newProductCount();
            if (count > 0) return count === 1 ? '1 item novo à venda' : count + ' itens novos à venda';
        }
        return app.subtitle;
    };

    Window_DTTile.prototype.refresh = function () {
        var c = this.contents;
        var app = this._app;
        c.clear();
        this.drawPanel(CARD_BG, this.isPower() ? 'rgba(255, 122, 122, 0.30)' : 'rgba(255, 255, 255, 0.10)');

        var size = 64;
        var ix = (c.width - size) / 2;
        var boxStroke = this.isPower() ? 'rgba(255, 122, 122, 0.45)' : ACCENT_SOFT;
        var boxFill = this.isPower() ? 'rgba(255, 122, 122, 0.10)' : 'rgba(79, 216, 255, 0.10)';
        fillRoundRect(c, ix - 10, 16, size + 20, size + 20, 18, boxFill, boxStroke, 2);
        if (this.isPower()) {
            drawPowerSymbol(c, c.width / 2, 16 + 10 + size / 2 + 2, 20, POWER);
        } else {
            drawIconScaled(c, app.icon, ix, 26, size);
        }

        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(app.name, 8, 106, c.width - 16, 30, 'center');
        c.fontSize = 14;
        var badge = this.badgeText();
        var status = this.statusText();
        c.textColor = status !== app.subtitle ? ACCENT : MUTED;
        c.drawText(status, 8, 134, c.width - 16, 22, 'center');
        if (badge) {
            drawPill(c, badge, c.width - 10, 10, 22, ACCENT, null, DARK_TEXT, 13, true);
        }
        this.resetFontSettings();
    };

    Window_DTTile.prototype.hitTest = function (tx, ty) {
        var w = this.width * this.scale.x;
        var h = this.height * this.scale.y;
        return tx >= this.x - w / 2 && tx < this.x + w / 2 &&
               ty >= this.y - h / 2 && ty < this.y + h / 2;
    };

    //=========================================================================
    // Window_DTConfirm / Window_DTBanner
    //=========================================================================

    function Window_DTConfirm() {
        this.initialize.apply(this, arguments);
    }

    Window_DTConfirm.prototype = Object.create(Window_Command.prototype);
    Window_DTConfirm.prototype.constructor = Window_DTConfirm;

    Window_DTConfirm.prototype.initialize = function () {
        this._okText = 'Confirmar';
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.x = (Graphics.boxWidth - this.width) / 2;
        this.y = (Graphics.boxHeight - this.height) / 2 + 40;
        this.openness = 0;
        this.deactivate();
        skinWindow(this, PANEL_BG, ACCENT);
    };

    Window_DTConfirm.prototype.setOkText = function (text) {
        if (this._okText === text) return;
        this._okText = text;
        this.refresh();
    };

    Window_DTConfirm.prototype.windowWidth = function () {
        return 280;
    };

    Window_DTConfirm.prototype.makeCommandList = function () {
        this.addCommand(this._okText, 'ok');
        this.addCommand('Voltar', 'cancel');
    };

    Window_DTConfirm.prototype.itemTextAlign = function () {
        return 'center';
    };

    function Window_DTBanner() {
        this.initialize.apply(this, arguments);
    }

    Window_DTBanner.prototype = Object.create(Window_DTPanel.prototype);
    Window_DTBanner.prototype.constructor = Window_DTBanner;

    Window_DTBanner.WIDTH = 480;
    Window_DTBanner.HEIGHT = 156;

    Window_DTBanner.prototype.initialize = function () {
        Window_DTPanel.prototype.initialize.call(this,
            (Graphics.boxWidth - Window_DTBanner.WIDTH) / 2, (Graphics.boxHeight - Window_DTBanner.HEIGHT) / 2,
            Window_DTBanner.WIDTH, Window_DTBanner.HEIGHT);
        this.visible = false;
    };

    Window_DTBanner.prototype.setup = function (title, subtitle, iconIndex, text) {
        var c = this.contents;
        var cw = c.width;
        c.clear();
        this.drawPanel(PANEL_BG, ACCENT);
        c.fontSize = 28;
        c.textColor = ACCENT;
        c.drawText(title, 0, 12, cw, 38, 'center');
        c.fontSize = 17;
        c.textColor = MUTED;
        c.drawText(subtitle, 0, 50, cw, 26, 'center');
        c.fontSize = 22;
        c.textColor = '#ffffff';
        var textW = Math.min(c.measureTextWidth(text), cw - 80);
        var nx = (cw - textW - 44) / 2;
        drawIconScaled(c, iconIndex, nx, 90, 36);
        c.drawText(text, nx + 44, 90, textW, 36);
        this.resetFontSettings();
    };

    //=========================================================================
    // Sprite_DTToast — aviso no canto inferior direito (e-mail novo,
    // encomenda que chegou...). Sobe como os avisos do MSN, fica um pouco e
    // desce sozinho. Avisos que chegam juntos ficam empilhados.
    //=========================================================================

    var TOAST_W = 300;
    var TOAST_H = 106;
    var TOAST_MARGIN = 12;
    var TOAST_GAP = 8;
    var TOAST_SLIDE = 20;
    var TOAST_HEADER = 26;
    var TOAST_MAX = 3;      // na tela ao mesmo tempo; os outros esperam
    var TOAST_STAGGER = 12; // frames entre dois avisos que chegam juntos

    function Sprite_DTToast() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTToast.prototype = Object.create(Sprite.prototype);
    Sprite_DTToast.prototype.constructor = Sprite_DTToast;

    // info: { appIcon, appName, icon, title, name, text, se, duration }
    Sprite_DTToast.prototype.initialize = function (info, slotY) {
        Sprite.prototype.initialize.call(this, new Bitmap(TOAST_W, TOAST_H));
        this._info = info;
        this._duration = Math.max(30, Number(info.duration) || 240);
        this._tick = 0;
        this._slotY = slotY;
        this._baseY = slotY;
        this.x = Graphics.boxWidth - TOAST_W - TOAST_MARGIN;
        this.y = Graphics.boxHeight;
        this.opacity = 0;
        this.createTimeBar();
        this.drawWhenReady();
        // Aviso que voltou depois de uma troca de cena nao toca de novo.
        if (!info.replay) playSe(info.se);
    };

    Sprite_DTToast.prototype.createTimeBar = function () {
        var bitmap = new Bitmap(TOAST_W - 28, 3);
        bitmap.fillAll(ACCENT);
        this._timeBar = new Sprite(bitmap);
        this._timeBar.x = 14;
        this._timeBar.y = TOAST_H - 9;
        this._timeBar.opacity = 170;
        this.addChild(this._timeBar);
    };

    // O IconSet fica reservado desde o boot, mas o cache pode descarta-lo.
    Sprite_DTToast.prototype.drawWhenReady = function () {
        var iconSet = ImageManager.loadSystem('IconSet');
        if (iconSet.isReady()) {
            this.refresh();
        } else {
            iconSet.addLoadListener(this.refresh.bind(this));
        }
    };

    Sprite_DTToast.prototype.refresh = function () {
        var info = this._info;
        var c = this.bitmap;
        var w = c.width;
        var h = c.height;
        c.clear();
        fillRoundRect(c, 1, 1, w - 2, h - 2, 12, 'rgba(8, 16, 34, 0.96)', ACCENT, 2);

        // Barra de titulo em degrade, recortada pelos cantos arredondados.
        var ctx = c._context;
        ctx.save();
        roundRectPath(ctx, 2, 2, w - 4, h - 4, 11);
        ctx.clip();
        var gradient = ctx.createLinearGradient(0, 0, w, 0);
        gradient.addColorStop(0, 'rgba(79, 216, 255, 0.45)');
        gradient.addColorStop(1, 'rgba(42, 127, 255, 0.12)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, TOAST_HEADER);
        ctx.restore();
        // "X" de fechar desenhado (a fonte do jogo pode nao ter o caractere).
        var cx = w - 18;
        var cy = TOAST_HEADER / 2 + 1;
        ctx.save();
        ctx.strokeStyle = MUTED;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 4);
        ctx.lineTo(cx + 4, cy + 4);
        ctx.moveTo(cx + 4, cy - 4);
        ctx.lineTo(cx - 4, cy + 4);
        ctx.stroke();
        ctx.restore();
        c._setDirty();
        c.fillRect(2, TOAST_HEADER, w - 4, 1, ACCENT_SOFT);
        drawIconScaled(c, info.appIcon, 8, 3, 20);
        c.fontSize = 14;
        c.textColor = '#ffffff';
        c.drawText(info.appName || '', 34, 0, w - 70, TOAST_HEADER);

        var box = 50;
        var by = TOAST_HEADER + 12;
        fillRoundRect(c, 12, by, box, box, 12, 'rgba(79, 216, 255, 0.10)', ACCENT_SOFT, 2);
        drawIconScaled(c, info.icon, 19, by + 7, 36);
        var tx = 12 + box + 12;
        var tw = w - tx - 12;
        c.fontSize = 17;
        c.textColor = '#ffffff';
        c.drawText(info.title || '', tx, TOAST_HEADER + 6, tw, 24);
        c.fontSize = 15;
        c.textColor = ACCENT;
        c.drawText(info.name || '', tx, TOAST_HEADER + 29, tw, 22);
        c.fontSize = 13;
        c.textColor = MUTED;
        c.drawText(info.text || '', tx, TOAST_HEADER + 50, tw, 20);
    };

    Sprite_DTToast.prototype.setSlotY = function (y) {
        this._slotY = y;
    };

    Sprite_DTToast.prototype.update = function () {
        Sprite.prototype.update.call(this);
        this._tick++;
        var t = this._tick;
        var d = this._duration;
        var show;
        if (t <= TOAST_SLIDE) {
            show = 1 - Math.pow(1 - t / TOAST_SLIDE, 3);
        } else if (t <= TOAST_SLIDE + d) {
            show = 1;
        } else {
            show = 1 - Math.pow(Math.min(1, (t - TOAST_SLIDE - d) / TOAST_SLIDE), 3);
        }
        // Desliza ate o lugar na pilha (que muda quando outro aviso sai).
        this._baseY += (this._slotY - this._baseY) * 0.2;
        this.y = this._baseY + (1 - show) * (TOAST_H + TOAST_MARGIN);
        this.opacity = 255 * show;
        this._timeBar.scale.x = 1 - Math.max(0, Math.min(1, (t - TOAST_SLIDE) / d));
    };

    // Ainda na primeira metade do tempo na tela: volta se a cena mudar.
    Sprite_DTToast.prototype.isWorthReplaying = function () {
        return this._tick < TOAST_SLIDE + this._duration / 2;
    };

    Sprite_DTToast.prototype.isDone = function () {
        return this._tick >= TOAST_SLIDE * 2 + this._duration;
    };

    function pushToast(info) {
        if (!info) return;
        if (!$gameTemp._dtToasts) $gameTemp._dtToasts = [];
        $gameTemp._dtToasts.push(info);
    }

    // Base da pilha; fica acima da janela de mensagem quando ela esta aberta
    // embaixo.
    function toastBaseY(scene) {
        var y = Graphics.boxHeight - TOAST_H - TOAST_MARGIN;
        var win = scene._messageWindow;
        if (win && win.isOpen() && win.visible && win.y < y + TOAST_H && win.y + win.height > y) {
            y = Math.min(y, win.y - TOAST_H - 8);
        }
        return y;
    }

    // O mais antigo fica embaixo; os novos entram por cima.
    function updateToasts(scene) {
        var list = scene._dtToasts;
        if (!list) list = scene._dtToasts = [];
        for (var i = list.length - 1; i >= 0; i--) {
            if (!list[i].isDone()) continue;
            scene.removeChild(list[i]);
            list.splice(i, 1);
        }
        var base = toastBaseY(scene);
        list.forEach(function (toast, index) {
            toast.setSlotY(base - index * (TOAST_H + TOAST_GAP));
        });
        if (scene._dtToastWait > 0) scene._dtToastWait--;
        var queue = $gameTemp._dtToasts;
        if (!queue || queue.length === 0 || list.length >= TOAST_MAX || scene._dtToastWait > 0) return;
        if (SceneManager.isSceneChanging()) return;
        var toast = new Sprite_DTToast(queue.shift(), base - list.length * (TOAST_H + TOAST_GAP));
        list.push(toast);
        scene.addChild(toast);
        scene._dtToastWait = TOAST_STAGGER;
    }

    // Saiu do mapa (menu, transferencia, batalha) com aviso na tela: ele
    // volta para a fila e reaparece na proxima cena, sem tocar o som.
    function requeueToasts(scene) {
        var list = scene._dtToasts;
        if (!list || list.length === 0 || !$gameTemp) return;
        if (!$gameTemp._dtToasts) $gameTemp._dtToasts = [];
        for (var i = list.length - 1; i >= 0; i--) {
            if (!list[i].isWorthReplaying()) continue;
            list[i]._info.replay = true;
            $gameTemp._dtToasts.unshift(list[i]._info);
        }
        scene._dtToasts = [];
    }

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        updateToasts(this);
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        requeueToasts(this);
        _Scene_Map_terminate.call(this);
    };

    var _Scene_Battle_update = Scene_Battle.prototype.update;
    Scene_Battle.prototype.update = function () {
        _Scene_Battle_update.call(this);
        updateToasts(this);
    };

    var _Scene_Battle_terminate = Scene_Battle.prototype.terminate;
    Scene_Battle.prototype.terminate = function () {
        requeueToasts(this);
        _Scene_Battle_terminate.call(this);
    };

    //=========================================================================
    // Scene_DTBase — fundo, dica de controles, flash e um interpretador
    // proprio com janela de mensagem (para rodar Eventos Comuns dentro da
    // tela, sem voltar ao mapa).
    //=========================================================================

    function Scene_DTBase() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTBase.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTBase.prototype.constructor = Scene_DTBase;

    Scene_DTBase.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._frame = 0;
        this._inputWait = 0;
        this._ceRunning = false;
        this._ceDone = null;
        this.createDimmer();
        this.createContents();
        this.createHint();
        this.createBanner();
        this.createFlash();
        this.createMessageSystem();
    };

    // menuActor() quebra nas subfases do SRPG e estas telas nao usam ator.
    Scene_DTBase.prototype.updateActor = function () {
    };

    Scene_DTBase.prototype.createContents = function () {
    };

    Scene_DTBase.prototype.createDimmer = function () {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.62)');
        bmp.gradientFillRect(0, 0, w, 200, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
        // Linhas finas horizontais, como tela de aparelho.
        for (var y = 0; y < h; y += 4) bmp.fillRect(0, y, w, 1, 'rgba(79, 216, 255, 0.025)');
        this._dimmer = new Sprite(bmp);
        this.addChild(this._dimmer);
    };

    Scene_DTBase.prototype.createHint = function () {
        this._hint = new Sprite(new Bitmap(Graphics.boxWidth, 28));
        this._hint.y = Graphics.boxHeight - 34;
        this.addChild(this._hint);
        this.setHint(this.hintText());
    };

    Scene_DTBase.prototype.hintText = function () {
        return '';
    };

    Scene_DTBase.prototype.setHint = function (text) {
        var bmp = this._hint.bitmap;
        bmp.clear();
        bmp.fontSize = 15;
        bmp.textColor = MUTED;
        bmp.drawText(text, 0, 0, bmp.width, 28, 'center');
    };

    Scene_DTBase.prototype.createBanner = function () {
        this._banner = new Window_DTBanner();
        this.addChild(this._banner);
        var bmp = new Bitmap(Graphics.boxWidth, 28);
        bmp.fontSize = 16;
        bmp.textColor = ACCENT;
        bmp.drawText('Confirmar para continuar', 0, 0, bmp.width, 28, 'center');
        this._continueHint = new Sprite(bmp);
        this._continueHint.opacity = 0;
        this.addChild(this._continueHint);
    };

    Scene_DTBase.prototype.createFlash = function () {
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        bmp.fillAll('#ffffff');
        this._flash = new Sprite(bmp);
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    // A window layer do Scene_MenuBase fica abaixo dos paineis; traz para
    // cima e cria a mensagem do mesmo jeito que o Scene_Map (inclui as
    // janelas extras que outros plugins acrescentam).
    Scene_DTBase.prototype.createMessageSystem = function () {
        this.removeChild(this._windowLayer);
        this.addChild(this._windowLayer);
        Scene_Map.prototype.createMessageWindow.call(this);
        skinWindow(this._messageWindow);
        this._messageWindow.subWindows().forEach(function (win) {
            skinWindow(win);
        });
        this._interpreter = new Game_Interpreter();
    };

    // Roda uma lista de comandos de evento dentro da tela (null = so chama
    // onDone).
    Scene_DTBase.prototype.runList = function (list, onDone) {
        if (!list) {
            if (onDone) onDone.call(this);
            return;
        }
        this._interpreter.setup(list, 0);
        this._ceRunning = true;
        this._ceDone = onDone || null;
    };

    Scene_DTBase.prototype.runCommonEvent = function (id, onDone) {
        var ce = $dataCommonEvents[id];
        this.runList(ce ? ce.list : null, onDone);
    };

    Scene_DTBase.prototype.isEventRunning = function () {
        return this._ceRunning;
    };

    Scene_DTBase.prototype.updateEvent = function () {
        if (!this._ceRunning) return;
        this._interpreter.update();
        if (!this._interpreter.isRunning() && !$gameMessage.isBusy()) {
            this._ceRunning = false;
            this._inputWait = 6;
            var done = this._ceDone;
            this._ceDone = null;
            if (done) done.call(this);
        }
    };

    Scene_DTBase.prototype.showBanner = function (title, subtitle, iconIndex, text) {
        this._banner.setup(title, subtitle, iconIndex, text);
        this._banner.visible = true;
        this._flash.opacity = 200;
        this._inputWait = 20;
        this._bannerOpen = true;
    };

    Scene_DTBase.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        this._frame++;
        if (this._inputWait > 0) this._inputWait--;
        if (this._flash.opacity > 0) this._flash.opacity -= 10;
        this.updateEvent();
        if (this._bannerOpen) {
            this.updateBannerInput();
        } else if (!this._ceRunning && this._inputWait <= 0) {
            this.updateInput();
        }
        this.updateContinueHint();
    };

    Scene_DTBase.prototype.updateInput = function () {
    };

    Scene_DTBase.prototype.updateBannerInput = function () {
        if (this._inputWait > 0) return;
        if (Input.isTriggered('ok') || Input.isTriggered('cancel') || TouchInput.isTriggered()) {
            SoundManager.playOk();
            this._banner.visible = false;
            this._bannerOpen = false;
            this._inputWait = 4;
            this.onBannerClosed();
        }
    };

    Scene_DTBase.prototype.onBannerClosed = function () {
    };

    Scene_DTBase.prototype.updateContinueHint = function () {
        var hint = this._continueHint;
        if (!this._bannerOpen || this._inputWait > 0) {
            hint.opacity = 0;
            return;
        }
        hint.y = this._banner.y + this._banner.height + 8;
        hint.opacity = 140 + (Math.sin(this._frame / 12) + 1) / 2 * 115;
    };

    //=========================================================================
    // Scene_DTerminal — tela inicial com os apps
    //=========================================================================

    var TILE_W = 236;
    var TILE_H = 170;
    var TILE_GAP = 20;
    var TILE_COLS = 3;
    var TILE_TOP = 142;
    var BOOT_FRAMES = 40;

    function Scene_DTerminal() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTerminal.prototype = Object.create(Scene_DTBase.prototype);
    Scene_DTerminal.prototype.constructor = Scene_DTerminal;

    Scene_DTerminal.prototype.createContents = function () {
        this._header = new Window_DTHeader(16, 14, Graphics.boxWidth - 32, 112, {
            icon: _logoIcon,
            tag: 'REDE DE AGENTES · ONLINE',
            title: 'D-TERMINAL',
            subtitle: 'O que deseja abrir?',
            right: function () {
                var lines = [{ text: formatNumber($gameParty.gold()), icon: _currencyIcon }];
                var status = orderStatusText();
                if (status) lines.push({ text: status, color: ACCENT });
                return lines;
            }
        });
        this.addChild(this._header);
        this._apps = _apps.filter(appVisible);
        this._tiles = [];
        var rows = Math.ceil(this._apps.length / TILE_COLS);
        for (var i = 0; i < this._apps.length; i++) {
            var row = Math.floor(i / TILE_COLS);
            var inRow = row < rows - 1 ? TILE_COLS : this._apps.length - row * TILE_COLS;
            var col = i % TILE_COLS;
            var rowW = inRow * TILE_W + (inRow - 1) * TILE_GAP;
            var cx = (Graphics.boxWidth - rowW) / 2 + TILE_W / 2 + col * (TILE_W + TILE_GAP);
            var cy = TILE_TOP + TILE_H / 2 + row * (TILE_H + TILE_GAP);
            var tile = new Window_DTTile(cx, cy, TILE_W, TILE_H, this._apps[i]);
            this.addChild(tile);
            this._tiles.push(tile);
        }
        this._selected = Math.min($gameTemp._dtHubIndex || 0, this._apps.length - 1);
        this.createScanline();
    };

    // Linha de "varredura" descendo pela tela ao ligar.
    Scene_DTerminal.prototype.createScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._scanline = new Sprite(bmp);
        this._scanline.opacity = 0;
        this.addChild(this._scanline);
    };

    Scene_DTerminal.prototype.hintText = function () {
        return 'Setas: navegar      Confirmar: abrir      Cancelar: desligar';
    };

    Scene_DTerminal.prototype.start = function () {
        Scene_DTBase.prototype.start.call(this);
        this._header.refresh();
        this._tiles.forEach(function (tile) {
            tile.refresh();
        });
        if (!$gameTemp._dtBooted) {
            $gameTemp._dtBooted = true;
            this._booting = true;
            this._frame = 0;
            playSe(_bootSe);
        } else {
            this._frame = BOOT_FRAMES;
        }
    };

    Scene_DTerminal.prototype.update = function () {
        Scene_DTBase.prototype.update.call(this);
        this.updateTiles();
        this.updateScanline();
        // Relogio da encomenda e e-mails novos: redesenha uma vez por segundo.
        if (this._frame % 60 === 0) {
            this._header.refresh();
            this._tiles.forEach(function (tile) {
                if (tile._app.type === 'shop' || tile._app.type === 'mail') tile.refresh();
            });
        }
    };

    Scene_DTerminal.prototype.updateInput = function () {
        if (this._frame < BOOT_FRAMES / 2) return;
        var n = this._tiles.length;
        if (n === 0) return;
        var sel = this._selected;
        if (Input.isRepeated('left')) {
            sel = (sel + n - 1) % n;
        } else if (Input.isRepeated('right')) {
            sel = (sel + 1) % n;
        } else if (Input.isRepeated('down')) {
            if (sel + TILE_COLS < n) sel += TILE_COLS;
            else if (Math.floor(sel / TILE_COLS) < Math.floor((n - 1) / TILE_COLS)) sel = n - 1;
        } else if (Input.isRepeated('up')) {
            if (sel - TILE_COLS >= 0) sel -= TILE_COLS;
        } else if (Input.isTriggered('ok')) {
            this.launch(this._selected);
            return;
        } else if (Input.isTriggered('cancel') || TouchInput.isCancelled()) {
            this.shutdown();
            return;
        } else if (TouchInput.isTriggered()) {
            for (var i = 0; i < n; i++) {
                if (!this._tiles[i].hitTest(TouchInput.x, TouchInput.y)) continue;
                if (i === this._selected) {
                    this.launch(i);
                    return;
                }
                sel = i;
                break;
            }
        }
        if (sel !== this._selected) {
            this._selected = sel;
            SoundManager.playCursor();
        }
    };

    Scene_DTerminal.prototype.launch = function (index) {
        var app = this._apps[index];
        if (!app) return;
        $gameTemp._dtHubIndex = index;
        if (app.type === 'close') {
            this.shutdown();
            return;
        }
        SoundManager.playOk();
        switch (app.type) {
        case 'mail':
            SceneManager.push(Scene_DTMail);
            break;
        case 'shop':
            // Mensagens do primeiro acesso (DT_Desapega) antes da vitrine.
            this.runList(desapega() ? desapega().firstAccessCommands() : null, function () {
                if (desapega()) desapega().markFirstAccess();
                SceneManager.push(Scene_DTShop);
            });
            break;
        case 'glossary':
            new Game_Interpreter().pluginCommand('GLOSSARY_CALL', app.glossary.split(/\s+/));
            break;
        case 'commonEvent':
            this.runCommonEvent(app.commonEvent, function () {
                this._header.refresh();
                this._tiles.forEach(function (tile) {
                    tile.refresh();
                });
            });
            break;
        }
    };

    Scene_DTerminal.prototype.shutdown = function () {
        SoundManager.playCancel();
        $gameTemp._dtTerminalOpen = false;
        $gameTemp._dtBooted = false;
        $gameTemp._dtHubIndex = 0;
        // Aberto pelo menu principal: volta para ele (o evento comum que
        // abriu o D-Terminal termina quando o menu for fechado).
        if ($gameTemp._dtReturnToMenu) {
            $gameTemp._dtReturnToMenu = false;
            SceneManager.goto(Scene_Menu);
            return;
        }
        this.popScene();
    };

    Scene_DTerminal.prototype.updateTiles = function () {
        var pulse = (Math.sin(this._frame / 9) + 1) / 2;
        var interactive = !this._ceRunning;
        for (var i = 0; i < this._tiles.length; i++) {
            var tile = this._tiles[i];
            var t = Math.max(0, Math.min(1, (this._frame - i * 4) / (BOOT_FRAMES - 10)));
            var ease = 1 - Math.pow(1 - t, 3);
            var selected = interactive && i === this._selected;
            var target = selected ? 1.05 : 0.97;
            tile.scale.x += (target - tile.scale.x) * 0.25;
            tile.scale.y = tile.scale.x;
            tile.y = tile._baseY + (1 - ease) * 40;
            tile.alpha = ease * (selected ? 1 : 0.7);
            tile._glow.opacity = selected ? 120 + pulse * 135 : 0;
        }
        this._header.alpha = Math.min(1, this._frame / 12);
    };

    Scene_DTerminal.prototype.updateScanline = function () {
        var line = this._scanline;
        if (!this._booting) {
            line.opacity = 0;
            return;
        }
        var t = this._frame / BOOT_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = 255 * (1 - t);
        if (t >= 1) this._booting = false;
    };

    //=========================================================================
    // Scene_DTMail — caixa de entrada
    //=========================================================================

    var LIST_W = 316;
    var BODY_TOP = 112;
    var LOADING_FRAMES = 28;

    function Window_DTMailList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTMailList.prototype = Object.create(Window_DTList.prototype);
    Window_DTMailList.prototype.constructor = Window_DTMailList;

    Window_DTMailList.prototype.drawRow = function (mail, x, y, w, h) {
        var c = this.contents;
        var read = mail.read;
        c.paintOpacity = read ? 170 : 255;
        drawIconScaled(c, mail.icon, x + 10, y + (h - 32) / 2, 32);
        c.paintOpacity = 255;
        var tx = x + 52;
        var tw = w - 52 - 12;
        var pillW = 0;
        if (!read) pillW = drawPill(c, 'NOVO', x + w - 10, y + 6, 20, ACCENT, null, DARK_TEXT, 12, true) + 6;
        c.fontSize = 18;
        c.textColor = read ? '#d8e4f0' : '#ffffff';
        c.drawText(mail.subject, tx, y + 3, tw - pillW, 26);
        c.fontSize = 14;
        c.textColor = MUTED;
        c.drawText(mail.sender ? 'De: ' + mail.sender : 'Remetente desconhecido', tx, y + 25, tw, 20);
    };

    function Window_DTReader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTReader.prototype = Object.create(Window_DTPanel.prototype);
    Window_DTReader.prototype.constructor = Window_DTReader;

    Window_DTReader.prototype.standardFontSize = function () {
        return 18;
    };

    Window_DTReader.prototype.lineHeight = function () {
        return 26;
    };

    Window_DTReader.prototype.wordwrapWidth = function () {
        return this.contents.width - 22;
    };

    Window_DTReader.prototype.drawEmpty = function (text) {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        c.fontSize = 18;
        c.textColor = MUTED;
        c.drawText(text, 0, c.height / 2 - 14, c.width, 28, 'center');
        this.resetFontSettings();
    };

    Window_DTReader.prototype.setMail = function (mail) {
        var c = this.contents;
        if (!mail) {
            this.drawEmpty('Nenhum e-mail na caixa de entrada.');
            return;
        }
        c.clear();
        this.drawPanel();
        drawIconScaled(c, mail.icon, 20, 18, 40);
        c.fontSize = 26;
        c.textColor = '#ffffff';
        c.drawText(mail.subject, 72, 14, c.width - 92, 34);
        c.fontSize = 15;
        c.textColor = MUTED;
        c.drawText(mail.sender ? 'De: ' + mail.sender : 'Remetente desconhecido', 72, 46, c.width - 92, 22);
        c.fillRect(20, 78, c.width - 40, 1, 'rgba(255, 255, 255, 0.18)');
        this.resetFontSettings();
        this.drawTextEx('<WordWrap>' + mail.body, 20, 92);
    };

    function Scene_DTMail() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTMail.prototype = Object.create(Scene_DTBase.prototype);
    Scene_DTMail.prototype.constructor = Scene_DTMail;

    // Mais recente primeiro (ordem de chegada, DT_Email).
    Scene_DTMail.prototype.createContents = function () {
        this._mails = email() ? email().inbox() : [];
        var self = this;
        this._header = new Window_DTHeader(16, 14, Graphics.boxWidth - 32, 90, {
            icon: _apps.filter(function (a) { return a.type === 'mail'; }).map(function (a) { return a.icon; })[0] || 2491,
            tag: 'D-TERMINAL · E-MAIL',
            title: 'Caixa de entrada',
            subtitle: function () {
                if (this._progress >= 0 && this._progress < 1) return 'Carregando seus e-mails...';
                return self.summaryText();
            }
        });
        this.addChild(this._header);
        var h = Graphics.boxHeight - BODY_TOP - 44;
        this._list = new Window_DTMailList(16, BODY_TOP, LIST_W, h);
        this._list.setHandler('cancel', this.popScene.bind(this));
        this._list.setData(this._mails);
        this._list.deactivate();
        this.addChild(this._list);
        this._reader = new Window_DTReader(16 + LIST_W + 8, BODY_TOP, Graphics.boxWidth - 32 - LIST_W - 8, h);
        this.addChild(this._reader);
        this._lastIndex = -1;
    };

    Scene_DTMail.prototype.summaryText = function () {
        var total = this._mails.length;
        var unread = this._mails.filter(function (m) { return !m.read; }).length;
        if (total === 0) return 'Nenhuma mensagem';
        var text = total === 1 ? '1 mensagem' : total + ' mensagens';
        if (unread > 0) text += '  ·  ' + (unread === 1 ? '1 não lida' : unread + ' não lidas');
        return text;
    };

    Scene_DTMail.prototype.hintText = function () {
        return 'Cima / Baixo: escolher e-mail      Cancelar: voltar';
    };

    Scene_DTMail.prototype.start = function () {
        Scene_DTBase.prototype.start.call(this);
        this._frame = 0;
        this._list.alpha = 0;
        this._reader.alpha = 0;
        this._reader.drawEmpty('');
    };

    Scene_DTMail.prototype.update = function () {
        Scene_DTBase.prototype.update.call(this);
        if (this._frame <= LOADING_FRAMES) {
            this._header.setProgress(this._frame / LOADING_FRAMES);
            var t = this._frame / LOADING_FRAMES;
            this._list.alpha = t;
            this._reader.alpha = t;
            if (this._frame === LOADING_FRAMES) {
                this._list.select(0);
                this._list.activate();
                this.showCurrentMail();
            }
            return;
        }
        if (this._list.index() !== this._lastIndex) this.showCurrentMail();
    };

    Scene_DTMail.prototype.showCurrentMail = function () {
        var index = this._list.index();
        this._lastIndex = index;
        var mail = this._list.item();
        this._reader.setMail(mail);
        if (mail && !mail.read) {
            mail.read = true;
            if (email()) email().markRead(mail.id);
            this._list.redrawItem(index);
            this._header.refresh();
        }
    };

    //=========================================================================
    // Scene_DTShop — Site Desapega
    //=========================================================================

    function Window_DTShopList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopList.prototype = Object.create(Window_DTList.prototype);
    Window_DTShopList.prototype.constructor = Window_DTShopList;

    Window_DTShopList.prototype.isItemEnabled = function (entry) {
        return !entry.bought;
    };

    Window_DTShopList.prototype.drawRow = function (entry, x, y, w, h, enabled) {
        var c = this.contents;
        c.paintOpacity = enabled ? 255 : 130;
        drawIconScaled(c, entry.icon, x + 10, y + (h - 32) / 2, 32);
        c.paintOpacity = 255;
        var tx = x + 52;
        var tw = w - 52 - 12;
        var pillW = 0;
        if (entry.isNew) pillW = drawPill(c, 'NOVO', x + w - 10, y + 6, 20, ACCENT, null, DARK_TEXT, 12, true) + 6;
        c.fontSize = 18;
        c.textColor = enabled ? '#ffffff' : MUTED;
        c.drawText(entry.name, tx, y + 3, tw - pillW, 26);
        c.fontSize = 14;
        if (entry.orderStatus) {
            c.textColor = ACCENT;
            c.drawText(entry.orderStatus === 'arrived' ? 'Nos Correios' : 'A caminho', tx, y + 25, tw, 20);
        } else if (!enabled) {
            c.textColor = GOLD_TEXT;
            c.drawText('Adquirido', tx, y + 25, tw, 20);
        } else {
            c.textColor = ACCENT;
            c.drawText(entry.price > 0 ? formatNumber(entry.price) + ' bytes' : 'Grátis', tx, y + 25, tw, 20);
        }
    };

    function Window_DTShopDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTShopDetail.prototype = Object.create(Window_DTReader.prototype);
    Window_DTShopDetail.prototype.constructor = Window_DTShopDetail;

    Window_DTShopDetail.prototype.setEntry = function (entry) {
        var c = this.contents;
        if (!entry) {
            this.drawEmpty('Nenhum item à venda no momento.');
            return;
        }
        c.clear();
        this.drawPanel();
        var size = 56;
        fillRoundRect(c, 18, 16, size + 16, size + 16, 16, 'rgba(79, 216, 255, 0.10)', ACCENT_SOFT, 2);
        drawIconScaled(c, entry.icon, 26, 24, size);
        c.fontSize = 24;
        c.textColor = '#ffffff';
        c.drawText(entry.name, 104, 14, c.width - 124, 34);

        var px = 104;
        var py = 52;
        px += drawPill(c, entry.price > 0 ? formatNumber(entry.price) + ' bytes' : 'Grátis', px, py, 24, ACCENT, null, DARK_TEXT, 14, false) + 8;
        if (entry.freeShipping) {
            px += drawPill(c, 'Frete grátis', px, py, 24, 'rgba(79, 216, 255, 0.14)', ACCENT, ACCENT, 13, false) + 8;
        }
        if (entry.minutes > 0) {
            drawPill(c, durationLabel(entry.minutes, false), px, py, 24, 'rgba(79, 216, 255, 0.14)', ACCENT, ACCENT, 13, false);
        }
        c.fillRect(20, 102, c.width - 40, 1, 'rgba(255, 255, 255, 0.18)');

        var footer = this.footerText(entry);
        c.fillRect(20, c.height - 46, c.width - 40, 1, 'rgba(255, 255, 255, 0.12)');
        c.fontSize = 15;
        c.textColor = footer.color;
        c.drawText(footer.text, 20, c.height - 38, c.width - 40, 26, 'center');
        this.resetFontSettings();
        // Quebra de linha da descricao (parametro) = nova linha na tela.
        var body = entry.description.replace(/\r/g, '').split('\n').join('<br>');
        this.drawTextEx('<WordWrap>' + body, 20, 114);
    };

    Window_DTShopDetail.prototype.footerText = function (entry) {
        var shop = desapega();
        if (entry.orderStatus === 'arrived') return { text: 'Sua encomenda chegou! Retire nos Correios.', color: ACCENT };
        if (entry.orderStatus === 'transit') return { text: 'Encomenda a caminho.', color: ACCENT };
        if (entry.bought) return { text: 'Você já adquiriu este item.', color: GOLD_TEXT };
        if (shop && shop.isArrived()) return { text: 'Retire a encomenda atual nos Correios para pedir outra.', color: MUTED };
        if (shop && shop.hasOrder()) return { text: 'Aguarde a encomenda atual chegar para pedir outra.', color: MUTED };
        if ($gameParty.gold() < entry.price) return { text: 'Bytes insuficientes para este item.', color: GOLD_TEXT };
        return { text: 'Confirmar: encomendar', color: ACCENT };
    };

    function Scene_DTShop() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTShop.prototype = Object.create(Scene_DTBase.prototype);
    Scene_DTShop.prototype.constructor = Scene_DTShop;

    // Estado da encomenda para saber quando redesenhar ('' / transit / arrived).
    function orderState() {
        var shop = desapega();
        if (!shop || !shop.hasOrder()) return '';
        return shop.isArrived() ? 'arrived' : 'transit';
    }

    Scene_DTShop.prototype.createContents = function () {
        // Abrir o site conta como "verificado": o icone para de piscar no
        // menu. Os itens novos guardados aqui mantem o selo NOVO nesta visita.
        this._newKeys = {};
        var shop = desapega();
        if (shop) {
            shop.shopEntries().forEach(function (entry) {
                if (entry.isNew) this._newKeys[entry.key] = true;
            }, this);
            shop.markSeen();
        }
        this._header = new Window_DTHeader(16, 14, Graphics.boxWidth - 32, 90, {
            icon: _apps.filter(function (a) { return a.type === 'shop'; }).map(function (a) { return a.icon; })[0] || 208,
            tag: 'D-TERMINAL · SITE DESAPEGA',
            title: 'Site Desapega',
            subtitle: 'O maior site de vendas do Digimundo.',
            right: function () {
                var lines = [{ text: formatNumber($gameParty.gold()), icon: _currencyIcon }];
                var status = orderStatusText();
                if (status) lines.push({ text: status, color: ACCENT });
                return lines;
            }
        });
        this.addChild(this._header);
        var h = Graphics.boxHeight - BODY_TOP - 44;
        this._list = new Window_DTShopList(16, BODY_TOP, LIST_W, h);
        this._list.setHandler('ok', this.onItemOk.bind(this));
        this._list.setHandler('cancel', this.popScene.bind(this));
        this.addChild(this._list);
        this._detail = new Window_DTShopDetail(16 + LIST_W + 8, BODY_TOP, Graphics.boxWidth - 32 - LIST_W - 8, h);
        this.addChild(this._detail);
        this._lastIndex = -1;
        this.refreshEntries();
        this._list.select(0);
        this._list.activate();
    };

    Scene_DTShop.prototype.createMessageSystem = function () {
        Scene_DTBase.prototype.createMessageSystem.call(this);
        this._confirm = new Window_DTConfirm();
        this._confirm.setOkText('Encomendar');
        this._confirm.setHandler('ok', this.onConfirmOk.bind(this));
        this._confirm.setHandler('cancel', this.onConfirmCancel.bind(this));
        this.addWindow(this._confirm);
    };

    Scene_DTShop.prototype.hintText = function () {
        return 'Cima / Baixo: escolher      Confirmar: encomendar      Cancelar: voltar';
    };

    Scene_DTShop.prototype.refreshEntries = function () {
        var shop = desapega();
        var newKeys = this._newKeys;
        this._entries = shop ? shop.shopEntries().map(function (entry) {
            entry.isNew = !!newKeys[entry.key];
            return entry;
        }) : [];
        this._list.setData(this._entries);
        this._lastIndex = -1;
        this._lastOrderState = orderState();
        this._header.refresh();
    };

    Scene_DTShop.prototype.refreshKeepingIndex = function () {
        var index = this._list.index();
        this.refreshEntries();
        this._list.select(Math.max(0, Math.min(index, this._entries.length - 1)));
        this._detail.setEntry(this._list.item());
        this._lastIndex = this._list.index();
    };

    Scene_DTShop.prototype.start = function () {
        Scene_DTBase.prototype.start.call(this);
        this.refreshEntries();
    };

    Scene_DTShop.prototype.update = function () {
        Scene_DTBase.prototype.update.call(this);
        if (this._list.index() !== this._lastIndex) {
            this._lastIndex = this._list.index();
            this._detail.setEntry(this._list.item());
        }
        // Relogio da encomenda; se ela chegar com a loja aberta, o jogador
        // ja esta vendo o site.
        if (this._frame % 60 === 0) {
            if (orderState() !== this._lastOrderState) {
                if (desapega()) desapega().markSeen();
                this.refreshKeepingIndex();
            } else if (this._lastOrderState) {
                this._header.refresh();
            }
        }
    };

    Scene_DTShop.prototype.onItemOk = function () {
        var entry = this._list.item();
        var shop = desapega();
        if (!entry || !shop) {
            this._list.activate();
            return;
        }
        var block = shop.orderBlock(entry.key);
        if (block === 'order' || block === 'money') {
            this.runList(shop.blockMessageCommands(block), function () {
                this._list.activate();
            });
            return;
        }
        if (block) {
            SoundManager.playBuzzer();
            this._list.activate();
            return;
        }
        this._confirm.select(0);
        this._confirm.open();
        this._confirm.activate();
    };

    Scene_DTShop.prototype.onConfirmCancel = function () {
        this._confirm.close();
        this._confirm.deactivate();
        this._list.activate();
    };

    Scene_DTShop.prototype.onConfirmOk = function () {
        var entry = this._list.item();
        var shop = desapega();
        this._confirm.close();
        this._confirm.deactivate();
        if (!entry || !shop || !shop.placeOrder(entry.key)) {
            SoundManager.playBuzzer();
            this._list.activate();
            return;
        }
        this.refreshKeepingIndex();
        var eta = entry.minutes > 0 ? 'Entrega em ' + durationLabel(entry.minutes, true) + ' · retire nos Correios' : 'Retire nos Correios';
        this.showBanner('ENCOMENDA REALIZADA!', eta, entry.icon, entry.name);
        AudioManager.playSe({ name: 'Shop1', volume: 90, pitch: 100, pan: 0 });
    };

    Scene_DTShop.prototype.onBannerClosed = function () {
        this._list.activate();
    };

    Scene_DTShop.prototype.updateInput = function () {
        if (!this._list.active && !this._confirm.active && !this._ceRunning && !this._bannerOpen &&
                !this._confirm.isOpening() && this._confirm.isClosed()) {
            this._list.activate();
        }
    };

    //=========================================================================
    // Integracao com eventos
    //=========================================================================

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toUpperCase() !== 'DTERMINAL') return;
        if (String(args[0] || '').toUpperCase() === 'OPEN') {
            $gameTemp._dtTerminalOpen = true;
            $gameTemp._dtBooted = false;
            // O DT_MainMenu marca _dtMenuRequest quando o comando do menu
            // chama o evento comum do D-Terminal.
            $gameTemp._dtReturnToMenu = !!$gameTemp._dtMenuRequest;
            $gameTemp._dtMenuRequest = false;
            SceneManager.push(Scene_DTerminal);
            this.setWaitMode('dterminal');
        }
    };

    // O evento que abriu o D-Terminal espera ele ser desligado.
    var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function () {
        if (this._waitMode === 'dterminal') {
            if ($gameTemp._dtTerminalOpen) return true;
            this._waitMode = '';
            return false;
        }
        return _Game_Interpreter_updateWaitMode.call(this);
    };

    // Dentro do D-Terminal (apps do tipo commonEvent), "OpenCommonEventMenu"
    // so devolve o controle a tela, em vez de abrir o menu do YEP.
    if (Game_Interpreter.prototype.openCommonEventMenu) {
        var _Game_Interpreter_openCommonEventMenu = Game_Interpreter.prototype.openCommonEventMenu;
        Game_Interpreter.prototype.openCommonEventMenu = function () {
            if (SceneManager._scene instanceof Scene_DTBase) return;
            _Game_Interpreter_openCommonEventMenu.call(this);
        };
    }

    //=========================================================================
    // Scene_Glossary (Cartas, Digipedia, Dicas) — visual novo em todo lugar
    //=========================================================================

    if (typeof Scene_Glossary !== 'undefined') {
        var _Scene_Glossary_create = Scene_Glossary.prototype.create;
        Scene_Glossary.prototype.create = function () {
            _Scene_Glossary_create.call(this);
            var w = Graphics.boxWidth;
            var h = Graphics.boxHeight;
            var bmp = new Bitmap(w, h);
            bmp.fillAll('rgba(2, 6, 16, 0.62)');
            bmp.gradientFillRect(0, 0, w, 200, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
            this._dtDimmer = new Sprite(bmp);
            this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
            [this._helpWindow, this._glossaryWindow, this._glossaryListWindow, this._glossaryCategoryWindow,
                this._glossaryCompleteWindow, this._confirmWindow].forEach(function (win) {
                skinWindow(win);
            });
        };

        if (typeof Window_GlossaryComplete !== 'undefined') {
            Window_GlossaryComplete.prototype.refresh = function () {
                this.clear();
                var percent = $gameParty.getHasGlossaryPercent(this._listWindow.getCategory());
                var textW = this.drawTextEx($gameParty.getGlossaryCompleteMessage().format(percent.padZero(3)), 0, 0);
                var bx = textW + 14;
                var bw = this.contentsWidth() - bx - 4;
                if (bw > 30) drawBar(this.contents, bx, (this.lineHeight() - 8) / 2, bw, 8, Number(percent) / 100);
            };
        }
    }

    //=========================================================================
    // Ordem das listas de itens e habilidades — Espaco move item/habilidade.
    // O Espaco continua sendo "ok" no resto do jogo; as listas com
    // installListSort param de aceitar "ok" enquanto ele esta apertado.
    // O estado fica fora do Input._currentState: la ele viraria o "ultimo
    // botao" do quadro e o Input.isTriggered('ok') do Espaco deixaria de
    // funcionar no jogo todo.
    //=========================================================================

    var SORT_KEY_CODE = 32;
    var _sortKey = { down: false, was: false, triggered: false };

    var _Input_onKeyDown = Input._onKeyDown;
    Input._onKeyDown = function (event) {
        _Input_onKeyDown.call(this, event);
        if (event.keyCode === SORT_KEY_CODE) _sortKey.down = true;
    };

    var _Input_onKeyUp = Input._onKeyUp;
    Input._onKeyUp = function (event) {
        _Input_onKeyUp.call(this, event);
        if (event.keyCode === SORT_KEY_CODE) _sortKey.down = false;
    };

    var _Input_update = Input.update;
    Input.update = function () {
        _Input_update.call(this);
        _sortKey.triggered = _sortKey.down && !_sortKey.was;
        _sortKey.was = _sortKey.down;
    };

    var _Input_clear = Input.clear;
    Input.clear = function () {
        _Input_clear.call(this);
        _sortKey.down = false;
        _sortKey.triggered = false;
    };

    function isSortTriggered() {
        return _sortKey.triggered;
    }

    function isSortPressed() {
        return _sortKey.down;
    }

    // Espaco pega o item/habilidade da vez; Espaco (ou Confirmar) em outro
    // poe o pego logo acima dele; Cancelar desiste. A ordem fica no save
    // ($gameSystem._dtListOrder), uma por lista (keyOf do installListSort).
    // Sem ordem guardada vale a ordem inicial: Consumiveis em A-Z
    // (SORT_DEFAULTS), o resto na ordem do jogo. Item novo entra no lugar
    // dele na ordem inicial; os ja arrumados mantem a ordem entre si.
    var SORT_DEFAULTS = {
        'item:Consumable': 'name'
    };
    var PICK_FILL = 'rgba(255, 196, 64, 0.16)';

    var _sortCollator = null;
    try {
        _sortCollator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
    } catch (e) {
        _sortCollator = null;
    }

    function sortName(entry) {
        var name = entry && entry.name ? String(entry.name) : '';
        return name.replace(/\x1b/g, '\\').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\./g, '').trim();
    }

    function compareNames(a, b) {
        var na = sortName(a);
        var nb = sortName(b);
        if (_sortCollator) return _sortCollator.compare(na, nb);
        na = na.toLowerCase();
        nb = nb.toLowerCase();
        return na < nb ? -1 : (na > nb ? 1 : 0);
    }

    function orderStore() {
        if (!$gameSystem) return {};
        if (!$gameSystem._dtListOrder) $gameSystem._dtListOrder = {};
        return $gameSystem._dtListOrder;
    }

    function entryId(entry) {
        if (!entry) return null;
        if (DataManager.isSkill(entry)) return 's' + entry.id;
        if (DataManager.isItem(entry)) return 'i' + entry.id;
        if (DataManager.isWeapon(entry)) return 'w' + entry.id;
        if (DataManager.isArmor(entry)) return 'a' + entry.id;
        return null;
    }

    // O sort do NW.js antigo nao e estavel: empate desfeito pelo indice.
    function stableSort(list, compare) {
        return list.map(function (entry, index) {
            return { entry: entry, index: index };
        }).sort(function (a, b) {
            var diff = compare(a.entry, b.entry);
            return diff !== 0 ? diff : a.index - b.index;
        }).map(function (d) {
            return d.entry;
        });
    }

    // Ordem inicial; nas casas dos itens que ja tem lugar guardado, esses
    // itens na ordem guardada. Entradas vazias vao para o fim.
    function orderList(list, listKey) {
        if (!list) return list;
        var entries = list.filter(Boolean);
        var empty = list.filter(function (entry) {
            return !entry;
        });
        if (SORT_DEFAULTS[listKey] === 'name') entries = stableSort(entries, compareNames);
        var saved = orderStore()[listKey];
        if (saved && saved.length > 0) {
            var rank = {};
            saved.forEach(function (id, i) {
                if (rank[id] === undefined) rank[id] = i;
            });
            var isRanked = function (entry) {
                return rank[entryId(entry)] !== undefined;
            };
            var ranked = stableSort(entries.filter(isRanked), function (a, b) {
                return rank[entryId(a)] - rank[entryId(b)];
            });
            var next = 0;
            entries = entries.map(function (entry) {
                return isRanked(entry) ? ranked[next++] : entry;
            });
        }
        return entries.concat(empty);
    }

    // Guarda a lista (ja na ordem nova): ids novos entram no fim da ordem
    // guardada e as casas dos ids da lista recebem a ordem nova. Assim uma
    // lista parcial (itens da batalha) nao baguna os outros da ordem.
    function saveOrder(listKey, list) {
        var ids = [];
        list.forEach(function (entry) {
            var id = entryId(entry);
            if (id && ids.indexOf(id) < 0) ids.push(id);
        });
        var saved = (orderStore()[listKey] || []).filter(function (id, i, all) {
            return all.indexOf(id) === i;
        });
        ids.forEach(function (id) {
            if (saved.indexOf(id) < 0) saved.push(id);
        });
        var next = 0;
        orderStore()[listKey] = saved.map(function (id) {
            return ids.indexOf(id) >= 0 ? ids[next++] : id;
        });
    }

    // Onde o item pego vai entrar: barra dourada sobre a borda de cima do
    // item da vez, com setas nas pontas.
    function drawInsertMark(bitmap, x, y, w) {
        fillRoundRect(bitmap, x + 10, y + 1, w - 20, 5, 2.5, GOLD, null);
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 12, y + 3.5);
        ctx.lineTo(x, y + 7);
        ctx.closePath();
        ctx.moveTo(x + w, y);
        ctx.lineTo(x + w - 12, y + 3.5);
        ctx.lineTo(x + w, y + 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Liga a ordem manual numa classe de lista (Window_ItemList/SkillList).
    // keyOf(win) diz qual ordem guardada vale para a janela.
    function installListSort(proto, keyOf) {
        var prevMakeItemList = proto.makeItemList;
        var prevProcessHandling = proto.processHandling;
        var prevIsOkTriggered = proto.isOkTriggered;
        var prevDrawItem = proto.drawItem;
        var prevDeactivate = proto.deactivate;

        proto.makeItemList = function () {
            prevMakeItemList.call(this);
            this._data = orderList(this._data, this.dtOrderKey());
            if (this._dtPicked && this._data.indexOf(this._dtPicked) < 0) this._dtPicked = null;
        };

        proto.dtOrderKey = function () {
            return keyOf(this);
        };

        proto.dtPickedItem = function () {
            return this._dtPicked || null;
        };

        proto.dtOrderHint = function () {
            return this._dtPicked ? 'Movendo  ·  Espaço: pôr acima' : 'Espaço: mover';
        };

        proto.processHandling = function () {
            if (this.isOpenAndActive()) {
                if (isSortTriggered() || (this._dtPicked && Input.isTriggered('ok'))) {
                    this.dtPressMove();
                    return;
                }
                if (this._dtPicked && this.isCancelTriggered()) {
                    SoundManager.playCancel();
                    this.dtCancelPick();
                    return;
                }
            }
            prevProcessHandling.call(this);
        };

        // O Espaco tambem e "ok": a lista nao confirma com ele.
        proto.isOkTriggered = function () {
            if (isSortPressed() || this._dtPicked) return false;
            return prevIsOkTriggered.call(this);
        };

        // 1o toque pega o item da vez; o 2o poe o pego acima do item da vez.
        proto.dtPressMove = function () {
            var index = this.index();
            var target = index >= 0 ? this._data[index] : null;
            var picked = this._dtPicked;
            if (!picked) {
                if (!target || this.maxItems() < 2) {
                    SoundManager.playBuzzer();
                    return;
                }
                this._dtPicked = target;
                SoundManager.playOk();
                this.dtRedrawAll();
                return;
            }
            this._dtPicked = null;
            if (!target || target === picked) {
                SoundManager.playCancel();
                this.dtRedrawAll();
                return;
            }
            var data = this._data.slice();
            data.splice(data.indexOf(picked), 1);
            data.splice(data.indexOf(target), 0, picked);
            saveOrder(this.dtOrderKey(), data);
            SoundManager.playOk();
            this.refresh();
            var at = this._data.indexOf(picked);
            if (at >= 0) this.select(at);
            this.callUpdateHelp();
        };

        proto.dtCancelPick = function () {
            this._dtPicked = null;
            this.dtRedrawAll();
        };

        proto.dtRedrawAll = function () {
            if (!this.contents) return;
            this.contents.clear();
            this.drawAllItems();
        };

        // Pego: contorno dourado. Destino: traco dourado acima do item.
        proto.drawItem = function (index) {
            prevDrawItem.call(this, index);
            var picked = this._dtPicked;
            if (!picked || !this.contents) return;
            var entry = this._data[index];
            var rect = this.itemRect(index);
            var c = this.contents;
            if (entry === picked) {
                fillRoundRect(c, rect.x + 2, rect.y + 3, rect.width - 4, rect.height - 6, 10, PICK_FILL, GOLD, 2.5);
            } else if (index === this.index() && entry) {
                drawInsertMark(c, rect.x + 2, rect.y, rect.width - 4);
            }
        };

        proto.deactivate = function () {
            prevDeactivate.call(this);
            if (this._dtPicked) this.dtCancelPick();
        };
    }

    var ListSort = {
        HINT: 'Espaço: mover',
        PICK_HINT: 'Cima / Baixo: destino    Espaço: pôr acima deste    Cancelar: desistir',
        isTriggered: isSortTriggered,
        isPressed: isSortPressed,
        order: orderList,
        install: installListSort
    };

    window.Scene_DTerminal = Scene_DTerminal;
    window.Scene_DTMail = Scene_DTMail;
    window.Scene_DTShop = Scene_DTShop;

    // Paleta e helpers reaproveitados por outros plugins do projeto
    // (ex.: DT_MainMenu.js), para todas as telas terem a mesma linguagem.
    window.DTUI = {
        PANEL_BG: PANEL_BG,
        CARD_BG: CARD_BG,
        MUTED: MUTED,
        DARK_TEXT: DARK_TEXT,
        GOLD: GOLD,
        GOLD_TEXT: GOLD_TEXT,
        POWER: POWER,
        fillRoundRect: fillRoundRect,
        drawIconScaled: drawIconScaled,
        drawPill: drawPill,
        drawBar: drawBar,
        drawPowerSymbol: drawPowerSymbol,
        // Estilo Digivice (ver "Estilo do visual").
        isDigivice: isDigivice,
        withStyle: withStyle,
        refreshStyle: refreshStyle,
        shapePath: shapePath,
        chamferPath: chamferPath,
        drawSegBar: drawSegBar,
        drawLcd: drawLcd,
        lcdWidth: lcdWidth,
        isLcdText: isLcdText,
        drawScreen: drawScreen,
        drawScrew: drawScrew,
        drawLed: drawLed,
        drawDeviceShell: drawDeviceShell,
        drawGrip: drawGrip,
        formatNumber: formatNumber,
        skinWindow: skinWindow,
        Window_DTPanel: Window_DTPanel,
        Window_DTHeader: Window_DTHeader,
        Window_DTBanner: Window_DTBanner,
        Sprite_DTToast: Sprite_DTToast,
        // Aviso no canto inferior direito (mapa e batalha), ver Sprite_DTToast.
        pushToast: pushToast,
        // Ordem manual das listas de itens/habilidades (Espaco), ver installListSort.
        listSort: ListSort,
        // Linhas de status ao vivo do D-Terminal (e-mails nao lidos,
        // encomenda e novidades da Desapega), mesmas regras da tela inicial.
        dTerminalStatus: function () {
            var lines = [];
            var unread = unreadMailCount();
            if (unread > 0) lines.push(unreadMailText(unread));
            var order = orderStatusText();
            if (order) {
                lines.push(order);
            } else if (desapega() && desapega().newProductCount() > 0) {
                lines.push('Novidades no Site Desapega');
            }
            return lines;
        },
        // Tema de cor (ver makeTheme). themeFor e sceneThemeResolver sao
        // trocados pelo DT_CharacterColors.
        baseTheme: BASE_THEME,
        makeTheme: makeTheme,
        theme: currentTheme,
        withTheme: withTheme,
        accent: accent,
        windowTheme: windowTheme,
        themeFor: function () {
            return BASE_THEME;
        },
        sceneThemeResolver: null
    };

    Object.defineProperty(window.DTUI, 'ACCENT', {
        enumerable: true,
        get: function () {
            return currentTheme().color;
        }
    });
    Object.defineProperty(window.DTUI, 'ACCENT_SOFT', {
        enumerable: true,
        get: function () {
            return currentTheme().soft;
        }
    });

    //=========================================================================
    // Opcao "Estilo do visual" (Padrao / Digivice) na tela de Opcoes. Fica no
    // config (vale para todos os saves) e redesenha a tela na hora.
    //=========================================================================

    var _ConfigManager_makeData = ConfigManager.makeData;
    ConfigManager.makeData = function () {
        var config = _ConfigManager_makeData.call(this);
        config[STYLE_SYMBOL] = styleLevel(this[STYLE_SYMBOL]);
        return config;
    };

    var _ConfigManager_applyData = ConfigManager.applyData;
    ConfigManager.applyData = function (config) {
        _ConfigManager_applyData.call(this, config);
        this[STYLE_SYMBOL] = styleLevel(config[STYLE_SYMBOL]);
    };

    ConfigManager[STYLE_SYMBOL] = _styleDefault;

    // Previa: o mesmo painel desenhado no estilo do nivel.
    function drawStylePreview(bitmap, x, y, w, h, level) {
        withStyle(level === 2, function () {
            var pw = Math.min(w - 20, 280);
            var ph = Math.min(h - 12, 74);
            var px = x + Math.floor((w - pw) / 2);
            var py = y + Math.floor((h - ph) / 2);
            fillRoundRect(bitmap, px, py, pw, ph, 14, 'rgba(8, 16, 34, 0.94)', ACCENT_SOFT, 2);
            if (window.DTUI.drawCorners) window.DTUI.drawCorners(bitmap, px + 4, py + 4, pw - 8, ph - 8, 12, ACCENT);
            drawPill(bitmap, 'Nv. 25', px + 14, py + 12, 20, 'rgba(79, 216, 255, 0.22)', ACCENT, '#ffffff', 12, false);
            var gauge = { label: 'HP', value: '284/371', rate: 284 / 371, c1: BASE_THEME.deep, c2: BASE_THEME.color, tint: BASE_THEME.light };
            if (window.DTUI.drawValueGauge) {
                window.DTUI.drawValueGauge(bitmap, px + 14, py + ph - 32, pw - 28, 20, gauge);
            } else {
                drawBar(bitmap, px + 14, py + ph - 24, pw - 28, 8, gauge.rate);
            }
        });
    }

    if (_styleOptionName) {
        var _Window_Options_addGeneralOptions = Window_Options.prototype.addGeneralOptions;
        Window_Options.prototype.addGeneralOptions = function () {
            _Window_Options_addGeneralOptions.call(this);
            this.addCommand(_styleOptionName, STYLE_SYMBOL);
        };

        var _Window_Options_statusText = Window_Options.prototype.statusText;
        Window_Options.prototype.statusText = function (index) {
            if (this.commandSymbol(index) === STYLE_SYMBOL) {
                return STYLE_LABELS[styleLevel(this.getConfigValue(STYLE_SYMBOL)) - 1];
            }
            return _Window_Options_statusText.call(this, index);
        };

        // Dir./Esq. escolhem; Confirmar alterna.
        var STYLE_STEP = { processOk: 0, cursorRight: 1, cursorLeft: -1 };
        Object.keys(STYLE_STEP).forEach(function (method) {
            var base = Window_Options.prototype[method];
            Window_Options.prototype[method] = function () {
                if (this.commandSymbol(this.index()) !== STYLE_SYMBOL) {
                    base.apply(this, arguments);
                    return;
                }
                var value = styleLevel(this.getConfigValue(STYLE_SYMBOL));
                var step = STYLE_STEP[method];
                var next = step === 0 ? value % 2 + 1 : Math.max(1, Math.min(2, value + step));
                if (next === value) return;
                this.changeValue(STYLE_SYMBOL, next);
                reopenOptions(this);
            };
        });

        // Molduras e fundos da tela sao montados uma vez so: reabre a tela
        // de Opcoes no mesmo item para tudo sair no estilo novo.
        var _reopen = null;

        function reopenOptions(win) {
            var scene = SceneManager._scene;
            if (!(scene instanceof Scene_Options) || scene._optionsWindow !== win) {
                refreshStyle();
                return;
            }
            _reopen = { index: win.index(), scroll: win._scrollY || 0 };
            SceneManager.goto(Scene_Options);
        }

        var _Scene_Options_start = Scene_Options.prototype.start;
        Scene_Options.prototype.start = function () {
            _Scene_Options_start.call(this);
            var reopen = _reopen;
            _reopen = null;
            var win = this._optionsWindow;
            if (!reopen || !win) return;
            if (win.setDTScroll) win.setDTScroll(reopen.scroll);
            win.select(reopen.index);
            if (win.ensureCursorVisible) win.ensureCursorVisible();
        };

        window.DTUI.optionLevels = window.DTUI.optionLevels || {};
        window.DTUI.optionLevels[STYLE_SYMBOL] = {
            max: 2,
            labels: STYLE_LABELS,
            preview: drawStylePreview
        };
    }
})();
