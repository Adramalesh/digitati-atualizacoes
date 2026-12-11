//=============================================================================
// DT_OptionsMenu.js
//=============================================================================
/*:
 * @plugindesc v1.0 Tela de Opcoes no Visual DigiTati. Requer DT_DTerminal e
 * DT_MainMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Vazio = o icone do comando "options" de quem abriu a tela
 * (DT_MainMenu ou DT_TitleScreen, Command Icons).
 * @default
 *
 * @param Subtitle
 * @text Subtitulo do cabecalho
 * @default As mudanças valem para todos os arquivos salvos.
 *
 * @param Groups
 * @text Secoes
 * @desc Nome=simbolos (separados por virgula), secoes separadas por ";".
 * Opcoes que nao estiverem em nenhuma secao vao para "Outros".
 * @default Jogo=alwaysDash,commandRemember; Som=bgmVolume,bgsVolume,meVolume,seVolume; Vídeo=animateTiles,TKMFilterEnabledAll,synchFps; Batalha=showHPGauge,showHPNumber
 *
 * @param Group Icons
 * @text Icones das secoes
 * @desc Nome=icone separados por ";". Numero = icone do IconSet; ou um
 * simbolo desenhado: controle, som, tela, batalha.
 * @default Jogo=controle; Som=som; Vídeo=tela; Batalha=batalha; Outros=controle
 *
 * @param Option Names
 * @text Nomes das opcoes
 * @desc simbolo=nome separados por ";". Troca so o texto mostrado (opcoes
 * de plugins com nome em ingles).
 * @default synchFps=Sincronizar FPS; showHPGauge=Barra de HP no mapa; showHPNumber=Número de HP no mapa; TKMFilterEnabledAll=Efeitos de filtro
 *
 * @param Option Descriptions
 * @text Descricoes das opcoes
 * @desc simbolo=texto separados por ";" (painel da direita).
 * @default alwaysDash=Anda sempre correndo. Com a opção ligada, segurar Shift faz o personagem andar.; commandRemember=O menu de ações de cada unidade abre no último comando usado.; animateTiles=Animação de água, lava e cachoeiras do mapa. Desligar deixa o jogo mais leve.; synchFps=Sincroniza o jogo com monitores acima de 60 Hz.; bgmVolume=Volume das músicas.; bgsVolume=Volume dos sons de ambiente, como chuva e vento.; meVolume=Volume das vinhetas curtas, como vitória e subida de nível.; seVolume=Volume dos efeitos sonoros: menus, golpes e passos.; showHPGauge=Barra de HP sobre cada unidade no mapa de batalha.; showHPNumber=HP em números sobre cada unidade no mapa de batalha.; TKMFilterEnabledAll=Efeitos de tela como raios de sol, ondas de choque e filme antigo. Desligar deixa o jogo mais leve.
 *
 * @param Option Icons
 * @text Icones das opcoes
 * @desc simbolo=icone separados por ";". Sem icone = simbolo da secao.
 * @default
 *
 * @param Hidden Options
 * @text Opcoes escondidas
 * @desc Simbolos separados por ";". synchFps nao faz efeito neste projeto:
 * o TDDP_FluidTimestep substitui o codigo do YEP_FpsSynchOption.
 * @default synchFps
 *
 * @param On Text
 * @text Texto ligado
 * @default LIGADO
 *
 * @param Off Text
 * @text Texto desligado
 * @default DESLIGADO
 *
 * @help
 * ============================================================================
 * Opcoes
 * ============================================================================
 *
 * So muda o visual do Scene_Options: as opcoes, os valores e o que cada uma
 * faz continuam vindo do RPG Maker e dos plugins que as adicionam
 * (YEP_AnimateTilesOption, SRPG_UnitMapInfo, FilterController...). As
 * configuracoes sao gravadas ao sair da tela, como antes.
 *
 *   Lista     A esquerda, separada por secoes. Liga/desliga em chave;
 *             volumes em barra de 5 niveis (20% cada).
 *   Detalhes  A direita: secao, nome, descricao e o ajuste em destaque.
 *
 * Controles: Cima/Baixo escolhem, Esq./Dir. ajustam, Confirmar alterna
 * (volumes dao a volta), Q/W pulam para a secao anterior/seguinte.
 *
 * Uma opcao nova de outro plugin aparece sozinha em "Outros" (ou na secao
 * em que o simbolo dela for colocado no parametro Secoes).
 *
 * Opcoes em niveis (ex.: "Intensidade dos quadrados" do DT_MoveTiles): o
 * plugin registra DTUI.optionLevels[simbolo] = { max, labels, preview } e a
 * opcao aparece com barra de niveis e o nome do nivel; preview(bitmap, x,
 * y, w, h, nivel) desenha uma previa no painel da direita.
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu e dos plugins que
 * adicionam opcoes.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_OptionsMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_OptionsMenu');

    function parsePairs(text) {
        var map = {};
        String(text).split(';').forEach(function (pair) {
            var cut = pair.indexOf('=');
            if (cut < 0) return;
            var key = pair.slice(0, cut).trim();
            if (key) map[key] = pair.slice(cut + 1).trim();
        });
        return map;
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    var DEFAULT_GROUPS = 'Jogo=alwaysDash,commandRemember; Som=bgmVolume,bgsVolume,meVolume,seVolume; Vídeo=animateTiles,TKMFilterEnabledAll,synchFps; Batalha=showHPGauge,showHPNumber';
    var DEFAULT_GROUP_ICONS = 'Jogo=controle; Som=som; Vídeo=tela; Batalha=batalha; Outros=controle';
    var DEFAULT_NAMES = 'synchFps=Sincronizar FPS; showHPGauge=Barra de HP no mapa; showHPNumber=Número de HP no mapa; TKMFilterEnabledAll=Efeitos de filtro';
    var DEFAULT_DESCRIPTIONS = 'alwaysDash=Anda sempre correndo. Com a opção ligada, segurar Shift faz o personagem andar.; commandRemember=O menu de ações de cada unidade abre no último comando usado.; animateTiles=Animação de água, lava e cachoeiras do mapa. Desligar deixa o jogo mais leve.; synchFps=Sincroniza o jogo com monitores acima de 60 Hz.; bgmVolume=Volume das músicas.; bgsVolume=Volume dos sons de ambiente, como chuva e vento.; meVolume=Volume das vinhetas curtas, como vitória e subida de nível.; seVolume=Volume dos efeitos sonoros: menus, golpes e passos.; showHPGauge=Barra de HP sobre cada unidade no mapa de batalha.; showHPNumber=HP em números sobre cada unidade no mapa de batalha.; TKMFilterEnabledAll=Efeitos de tela como raios de sol, ondas de choque e filme antigo. Desligar deixa o jogo mais leve.';
    var OTHER_GROUP = 'Outros';

    var _headerIconParam = paramText('Header Icon', '');
    var _subtitle = paramText('Subtitle', 'As mudanças valem para todos os arquivos salvos.');
    var _groups = [];
    var _groupOf = {};
    var _groupPairs = parsePairs(paramText('Groups', DEFAULT_GROUPS));
    Object.keys(_groupPairs).forEach(function (name) {
        _groups.push(name);
        _groupPairs[name].split(',').forEach(function (symbol) {
            symbol = symbol.trim();
            if (symbol && _groupOf[symbol] === undefined) _groupOf[symbol] = _groups.length - 1;
        });
    });
    var _groupIcons = parsePairs(paramText('Group Icons', DEFAULT_GROUP_ICONS));
    var _optionNames = parsePairs(paramText('Option Names', DEFAULT_NAMES));
    var _optionDescriptions = parsePairs(paramText('Option Descriptions', DEFAULT_DESCRIPTIONS));
    var _optionIcons = parsePairs(paramText('Option Icons', ''));
    var _hidden = paramText('Hidden Options', 'synchFps').split(';')
        .map(function (symbol) { return symbol.trim(); })
        .filter(function (symbol) { return symbol; });
    var _onText = paramText('On Text', 'LIGADO');
    var _offText = paramText('Off Text', 'DESLIGADO');

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var LIST_W = 430;
    var ROW_H = 36;
    var SECTION_H = 26;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GLYPHS = ['controle', 'som', 'tela', 'batalha'];

    //=========================================================================
    // Layout — retangulos visiveis dos paineis. Janelas com skinWindow
    // desenham o painel 3 px para dentro; as Window_DTPanel, 9 px.
    // (So em runtime: no carregamento do plugin o Graphics nao tem tamanho.)
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        return {
            list: { x: EDGE, y: bodyY, w: LIST_W, h: bodyH },
            detail: { x: EDGE + LIST_W + GAP, y: bodyY, w: innerW - LIST_W - GAP, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    //=========================================================================
    // Helpers
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}<>|.!^]/g, '').trim();
    }

    // Reduz a fonte e, se ainda nao couber, corta com reticencias.
    function fitText(bitmap, text, maxWidth, size, min) {
        text = String(text || '');
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
        if (bitmap.measureTextWidth(text) <= maxWidth) return text;
        while (text.length > 1 && bitmap.measureTextWidth(text + '...') > maxWidth) text = text.slice(0, -1);
        return text.replace(/[\s\-·]+$/, '') + '...';
    }

    // Quebra o texto em linhas que cabem em maxWidth (fonte atual do bitmap).
    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        var current = '';
        String(text).split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && bitmap.measureTextWidth(candidate) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    // Setinha (dir = 1 aponta para a direita, -1 para a esquerda).
    function drawArrow(bitmap, x, cy, dir, color, size) {
        var s = size || 5;
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - s * 0.6 * dir, cy - s);
        ctx.lineTo(x + s * 0.6 * dir, cy);
        ctx.lineTo(x - s * 0.6 * dir, cy + s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    function drawCircle(bitmap, cx, cy, r, fill, stroke, lineWidth) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth || 2;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    // Simbolos desenhados das secoes (centro cx, cy; s = lado do quadrado).
    function drawGlyph(bitmap, kind, cx, cy, s, color) {
        var ctx = bitmap._context;
        var lw = Math.max(1.5, s / 11);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        if (kind === 'som') {
            // Alto-falante com duas ondas.
            var bx = cx - s * 0.42;
            ctx.moveTo(bx, cy - s * 0.13);
            ctx.lineTo(bx + s * 0.16, cy - s * 0.13);
            ctx.lineTo(bx + s * 0.38, cy - s * 0.32);
            ctx.lineTo(bx + s * 0.38, cy + s * 0.32);
            ctx.lineTo(bx + s * 0.16, cy + s * 0.13);
            ctx.lineTo(bx, cy + s * 0.13);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx + s * 0.02, cy, s * 0.17, -Math.PI / 3.2, Math.PI / 3.2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + s * 0.02, cy, s * 0.36, -Math.PI / 3.2, Math.PI / 3.2);
            ctx.stroke();
        } else if (kind === 'tela') {
            // Monitor com pe.
            var w = s * 0.86;
            var h = s * 0.56;
            var x = cx - w / 2;
            var y = cy - s * 0.38;
            var r = s * 0.07;
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, y + h);
            ctx.lineTo(cx, cy + s * 0.32);
            ctx.moveTo(cx - s * 0.2, cy + s * 0.34);
            ctx.lineTo(cx + s * 0.2, cy + s * 0.34);
            ctx.stroke();
        } else if (kind === 'batalha') {
            // Mira: circulo e quatro tracos.
            ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx, cy - s * 0.46);
            ctx.lineTo(cx, cy - s * 0.14);
            ctx.moveTo(cx, cy + s * 0.14);
            ctx.lineTo(cx, cy + s * 0.46);
            ctx.moveTo(cx - s * 0.46, cy);
            ctx.lineTo(cx - s * 0.14, cy);
            ctx.moveTo(cx + s * 0.14, cy);
            ctx.lineTo(cx + s * 0.46, cy);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(1.5, s * 0.05), 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Controle: corpo arredondado, direcional e dois botoes.
            var gw = s * 0.9;
            var gh = s * 0.5;
            var gx = cx - gw / 2;
            var gy = cy - gh / 2;
            var gr = gh / 2;
            ctx.moveTo(gx + gr, gy);
            ctx.lineTo(gx + gw - gr, gy);
            ctx.arc(gx + gw - gr, gy + gr, gr, -Math.PI / 2, Math.PI / 2);
            ctx.lineTo(gx + gr, gy + gh);
            ctx.arc(gx + gr, gy + gr, gr, Math.PI / 2, Math.PI * 1.5);
            ctx.closePath();
            ctx.stroke();
            var dx = gx + gr;
            var arm = s * 0.11;
            ctx.beginPath();
            ctx.moveTo(dx - arm, cy);
            ctx.lineTo(dx + arm, cy);
            ctx.moveTo(dx, cy - arm);
            ctx.lineTo(dx, cy + arm);
            ctx.stroke();
            var br = Math.max(1.2, s * 0.05);
            ctx.beginPath();
            ctx.arc(gx + gw - gr - s * 0.06, cy - s * 0.06, br, 0, Math.PI * 2);
            ctx.arc(gx + gw - gr + s * 0.06, cy + s * 0.06, br, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    // Icone da secao/opcao: numero do IconSet ou simbolo desenhado.
    function drawMark(bitmap, mark, cx, cy, size, color) {
        if (typeof mark === 'number' && mark > 0) {
            UI.drawIconScaled(bitmap, mark, Math.round(cx - size / 2), Math.round(cy - size / 2), size);
        } else {
            drawGlyph(bitmap, GLYPHS.indexOf(mark) >= 0 ? mark : 'controle', cx, cy, size * 0.9, color);
        }
    }

    function parseMark(value) {
        if (value === undefined || value === '') return null;
        var n = Number(value);
        return isNaN(n) ? String(value).trim().toLowerCase() : n;
    }

    // Opcao em niveis registrada por outro plugin (ver ajuda) ou null.
    function levelOption(symbol) {
        var levels = UI.optionLevels;
        return levels && levels[symbol] ? levels[symbol] : null;
    }

    function levelLabel(option, value) {
        return (option.labels && option.labels[value - 1]) || String(value);
    }

    function groupName(groupIndex) {
        return groupIndex < _groups.length ? _groups[groupIndex] : OTHER_GROUP;
    }

    function groupMark(groupIndex) {
        var mark = parseMark(_groupIcons[groupName(groupIndex)]);
        return mark === null ? 'controle' : mark;
    }

    function optionMark(symbol, groupIndex) {
        var mark = parseMark(_optionIcons[symbol]);
        return mark === null ? groupMark(groupIndex) : mark;
    }

    // Icone do cabecalho = icone do comando "Opcoes" de quem abriu a tela.
    function headerIcon() {
        if (_headerIconParam !== '') return Number(_headerIconParam);
        var plugin = SceneManager.isPreviousScene(Scene_Title) ? 'DT_TitleScreen' : 'DT_MainMenu';
        var icons = parsePairs(PluginManager.parameters(plugin)['Command Icons'] || '');
        return Number(icons.options) || 1604;
    }

    //=========================================================================
    // Controles desenhados (chave liga/desliga e barra de volume)
    //=========================================================================

    // Chave: t = 0 (desligada) .. 1 (ligada), para a animacao do detalhe.
    function drawSwitch(bitmap, x, y, w, h, t) {
        var on = t >= 0.5;
        var ctx = bitmap._context;
        var fill = ctx.createLinearGradient(x, 0, x + w, 0);
        fill.addColorStop(0, 'rgba(42, 127, 255, ' + (0.08 + 0.42 * t) + ')');
        fill.addColorStop(1, 'rgba(79, 216, 255, ' + (0.06 + 0.40 * t) + ')');
        UI.fillRoundRect(bitmap, x, y, w, h, h / 2, fill, on ? UI.ACCENT : 'rgba(255, 255, 255, 0.24)', h > 30 ? 2.5 : 1.5);
        var r = h / 2 - Math.max(3, h * 0.12);
        var cx = x + h / 2 + (w - h) * t;
        drawCircle(bitmap, cx, y + h / 2, r, on ? '#ffffff' : '#7f93a8', null);
        if (h > 30) drawCircle(bitmap, cx, y + h / 2, r * 0.42, on ? UI.ACCENT : 'rgba(8, 16, 34, 0.55)', null);
    }

    // Barra de volume em degraus (cada degrau = volumeOffset, 20%).
    function drawVolumeSteps(bitmap, x, y, w, h, value, steps, rising) {
        var gap = Math.max(3, Math.round(w / 40));
        var segW = (w - gap * (steps - 1)) / steps;
        var level = Math.round(value / (100 / steps));
        for (var i = 0; i < steps; i++) {
            var sh = rising ? Math.round(h * (0.35 + 0.65 * (i + 1) / steps)) : h;
            var sx = Math.round(x + i * (segW + gap));
            var sy = y + h - sh;
            var active = i < level;
            if (active) {
                var ctx = bitmap._context;
                var grad = ctx.createLinearGradient(0, sy + sh, 0, sy);
                grad.addColorStop(0, '#2a7fff');
                grad.addColorStop(1, UI.ACCENT);
                UI.fillRoundRect(bitmap, sx, sy, Math.floor(segW), sh, Math.min(4, segW / 3), grad, null);
            } else {
                UI.fillRoundRect(bitmap, sx, sy, Math.floor(segW), sh, Math.min(4, segW / 3), 'rgba(255, 255, 255, 0.07)', 'rgba(255, 255, 255, 0.14)', 1);
            }
        }
    }

    //=========================================================================
    // Window_DTOptions — lista com secoes, chaves e barras de volume
    //=========================================================================

    function Window_DTOptions() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOptions.prototype = Object.create(Window_Options.prototype);
    Window_DTOptions.prototype.constructor = Window_DTOptions;

    Window_DTOptions.prototype.initialize = function () {
        this._dtRowY = [];
        this._dtSections = [];
        this._dtTotalH = 0;
        Window_Options.prototype.initialize.call(this);
        UI.skinWindow(this);
        this._dtGlow = new Sprite();
        this._dtGlow.opacity = 0;
        this.addChild(this._dtGlow);
        this._dtScrollUp = this.createScrollHint(-1);
        this._dtScrollDown = this.createScrollHint(1);
        this.addChild(this._dtScrollUp);
        this.addChild(this._dtScrollDown);
        var corners = new Sprite(new Bitmap(Math.max(1, this.width), Math.max(1, this.height)));
        UI.drawCorners(corners.bitmap, 4, 4, this.width - 8, this.height - 8, 12, UI.ACCENT);
        this.addChild(corners);
    };

    Window_DTOptions.prototype.windowWidth = function () {
        return skinRect(makeLayout().list).w;
    };

    Window_DTOptions.prototype.windowHeight = function () {
        return skinRect(makeLayout().list).h;
    };

    Window_DTOptions.prototype.updatePlacement = function () {
        var r = skinRect(makeLayout().list);
        this.x = r.x;
        this.y = r.y;
    };

    Window_DTOptions.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTOptions.prototype.lineHeight = function () {
        return ROW_H;
    };

    Window_DTOptions.prototype.standardFontSize = function () {
        return 17;
    };

    Window_DTOptions.prototype.processAlign = function () {
    };

    // Mesmas opcoes de sempre, com nomes trocados, escondidas tiradas e
    // reagrupadas por secao (a ordem dentro de cada secao se mantem).
    Window_DTOptions.prototype.makeCommandList = function () {
        Window_Options.prototype.makeCommandList.call(this);
        var list = this._list.filter(function (command) {
            return _hidden.indexOf(command.symbol) < 0;
        });
        list.forEach(function (command, i) {
            var group = _groupOf[command.symbol];
            command.dtGroup = group === undefined ? _groups.length : group;
            command.dtOrder = i;
            if (_optionNames[command.symbol]) command.name = _optionNames[command.symbol];
        });
        list.sort(function (a, b) {
            return a.dtGroup - b.dtGroup || a.dtOrder - b.dtOrder;
        });
        this._list = list;
        this.computeDTLayout();
    };

    // Posicao (y no conteudo) de cada opcao e de cada titulo de secao.
    Window_DTOptions.prototype.computeDTLayout = function () {
        var y = 0;
        var last = -1;
        this._dtRowY = [];
        this._dtSections = [];
        this._dtFirst = [];
        for (var i = 0; i < this._list.length; i++) {
            var group = this._list[i].dtGroup;
            this._dtFirst[i] = group !== last;
            if (group !== last) {
                this._dtSections.push({ y: y, group: group, index: i });
                y += SECTION_H;
                last = group;
            }
            this._dtRowY[i] = y;
            y += ROW_H;
        }
        this._dtTotalH = y;
    };

    Window_DTOptions.prototype.optionKind = function (index) {
        var symbol = this.commandSymbol(index);
        if (this.isVolumeSymbol(symbol)) return 'volume';
        if (levelOption(symbol)) return 'level';
        return typeof this.getConfigValue(symbol) === 'boolean' ? 'bool' : 'text';
    };

    Window_DTOptions.prototype.itemRect = function (index) {
        var rect = new Rectangle();
        rect.x = 0;
        rect.width = this.contentsWidth();
        rect.height = ROW_H;
        rect.y = (this._dtRowY[index] || 0) - this._scrollY;
        return rect;
    };

    Window_DTOptions.prototype.maxScrollY = function () {
        return Math.max(0, this._dtTotalH - this.contentsHeight());
    };

    Window_DTOptions.prototype.setDTScroll = function (y) {
        y = Math.max(0, Math.min(this.maxScrollY(), Math.round(y)));
        if (y === this._scrollY) return;
        this._scrollY = y;
        if (this.contents) {
            this.contents.clear();
            this.drawAllItems();
        }
    };

    // Rola o minimo para a opcao (e o titulo da secao dela) aparecer.
    Window_DTOptions.prototype.ensureCursorVisible = function () {
        var index = this.index();
        if (index < 0 || index >= this._dtRowY.length) return;
        var top = this._dtRowY[index] - (this._dtFirst[index] ? SECTION_H : 0);
        var bottom = this._dtRowY[index] + ROW_H;
        var view = this.contentsHeight();
        var scroll = this._scrollY;
        if (top < scroll) {
            scroll = top;
        } else if (bottom > scroll + view) {
            scroll = bottom - view;
        }
        this.setDTScroll(scroll);
    };

    Window_DTOptions.prototype.scrollDown = function () {
        this.setDTScroll(this._scrollY + ROW_H);
    };

    Window_DTOptions.prototype.scrollUp = function () {
        this.setDTScroll(this._scrollY - ROW_H);
    };

    // Q / W: primeira opcao da secao seguinte / anterior.
    Window_DTOptions.prototype.cursorPagedown = function () {
        var index = this.index();
        var next = this._dtSections.filter(function (s) { return s.index > index; })[0];
        if (next) this.select(next.index);
    };

    Window_DTOptions.prototype.cursorPageup = function () {
        var index = this.index();
        var current = null;
        var previous = null;
        this._dtSections.forEach(function (s) {
            if (s.index <= index) {
                previous = current;
                current = s;
            }
        });
        // Fora do inicio da secao: volta ao inicio dela; no inicio: anterior.
        var target = current && current.index < index ? current : previous;
        if (target) this.select(target.index);
    };

    Window_DTOptions.prototype.hitTest = function (x, y) {
        if (!this.isContentsArea(x, y)) return -1;
        var cx = x - this.padding;
        var cy = y - this.padding;
        for (var i = 0; i < this.maxItems(); i++) {
            var rect = this.itemRect(i);
            if (cx >= rect.x && cy >= rect.y && cx < rect.x + rect.width && cy < rect.y + rect.height) return i;
        }
        return -1;
    };

    Window_DTOptions.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTOptions.prototype.select = function (index) {
        var last = this.index();
        Window_Options.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTOptions.prototype.drawAllItems = function () {
        var view = this.contentsHeight();
        var scroll = this._scrollY;
        this._dtSections.forEach(function (section) {
            var y = section.y - scroll;
            if (y + SECTION_H > 0 && y < view) this.drawSection(section, y);
        }, this);
        for (var i = 0; i < this.maxItems(); i++) {
            var rect = this.itemRect(i);
            if (rect.y + rect.height > 0 && rect.y < view) this.drawItem(i);
        }
    };

    // Titulo da secao: simbolo, nome e um traco ate a borda.
    Window_DTOptions.prototype.drawSection = function (section, y) {
        var c = this.contents;
        var cy = y + SECTION_H / 2 + 2;
        drawMark(c, groupMark(section.group), 14, cy, 18, UI.ACCENT);
        var name = groupName(section.group).toUpperCase();
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(name, 30, y + 2, 200, SECTION_H);
        var lx = 30 + c.measureTextWidth(name) + 10;
        c.fillRect(lx, Math.round(cy), Math.max(0, c.width - 4 - lx), 1, 'rgba(79, 216, 255, 0.22)');
        this.resetFontSettings();
    };

    Window_DTOptions.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var enabled = this.isCommandEnabled(index);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        var cy = y + h / 2;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        c.paintOpacity = enabled ? 255 : 110;
        var controlW = this.drawControl(index, x + w - 12, cy, selected);
        var nameW = w - 14 - controlW - 18;
        var name = fitText(c, stripCodes(this.commandName(index)), nameW, 17, 13);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(name, x + 14, y, nameW, h);
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    // Controle alinhado a direita (right = borda direita). Retorna a largura.
    // Selecionado: setinhas dos dois lados (Esq./Dir. ajustam).
    Window_DTOptions.prototype.drawControl = function (index, right, cy, selected) {
        var c = this.contents;
        var kind = this.optionKind(index);
        var value = this.getConfigValue(this.commandSymbol(index));
        var arrows = selected ? 14 : 0;
        var inner = right - arrows;
        var w;
        if (kind === 'bool') {
            w = 42;
            drawSwitch(c, inner - w, Math.round(cy - 10), w, 20, value ? 1 : 0);
        } else if (kind === 'volume') {
            var textW = 46;
            var barW = 92;
            w = barW + 8 + textW;
            drawVolumeSteps(c, inner - w, Math.round(cy - 6), barW, 12, value, 5, false);
            c.fontSize = 15;
            c.textColor = value > 0 ? '#ffffff' : UI.MUTED;
            c.drawText(this.volumeStatusText(value), inner - textW, cy - 12, textW, 24, 'right');
        } else if (kind === 'level') {
            var option = levelOption(this.commandSymbol(index));
            var labelW = 78;
            var stepsW = 64;
            w = stepsW + 8 + labelW;
            drawVolumeSteps(c, inner - w, Math.round(cy - 6), stepsW, 12, value * 100 / option.max, option.max, false);
            c.fontSize = 15;
            c.textColor = '#ffffff';
            c.drawText(levelLabel(option, value), inner - labelW, cy - 12, labelW, 24, 'right');
        } else {
            var text = stripCodes(this.statusText(index));
            c.fontSize = 15;
            w = Math.min(160, c.measureTextWidth(text) + 4);
            c.textColor = '#ffffff';
            c.drawText(text, inner - w, cy - 12, w, 24, 'right');
        }
        if (selected) {
            drawArrow(c, inner - w - 9, cy, -1, UI.ACCENT, 5);
            drawArrow(c, right - 5, cy, 1, UI.ACCENT, 5);
        }
        return w + arrows * 2;
    };

    Window_DTOptions.prototype.update = function () {
        Window_Options.prototype.update.call(this);
        this.updateDTGlow();
        this.updateDTScrollHints();
    };

    Window_DTOptions.prototype.updateDTGlow = function () {
        var glow = this._dtGlow;
        if (!glow) return;
        var index = this.index();
        if (!this.active || index < 0 || index >= this.maxItems() || !this.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = this.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > this.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, 2, 3, rect.width - 4, rect.height - 6, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = this.padding + rect.x;
        glow.y = this.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    };

    // Selo de rolagem (mesmo do DT_ActorMenus): setinha + quantas opcoes
    // faltam ver, centrado na borda do painel.
    Window_DTOptions.prototype.createScrollHint = function (dir) {
        var sprite = new Sprite();
        sprite._dtDir = dir;
        sprite._dtCount = -1;
        sprite.visible = false;
        return sprite;
    };

    Window_DTOptions.prototype.updateDTScrollHints = function () {
        if (!this._dtScrollDown) return;
        var view = this.contentsHeight();
        var above = 0;
        var below = 0;
        if (this.visible && this.isOpen()) {
            // Conta pelo chip (3 px para dentro da linha), o que aparece.
            for (var i = 0; i < this.maxItems(); i++) {
                var rect = this.itemRect(i);
                if (rect.y + 3 < 0) above++;
                else if (rect.y + rect.height - 3 > view) below++;
            }
        }
        this.placeScrollHint(this._dtScrollUp, above);
        this.placeScrollHint(this._dtScrollDown, below);
        this.upArrowVisible = false;
        this.downArrowVisible = false;
    };

    Window_DTOptions.prototype.placeScrollHint = function (sprite, count) {
        sprite.visible = count > 0;
        if (!sprite.visible) return;
        if (sprite._dtCount !== count) {
            var text = '+' + count + (sprite._dtDir > 0 ? ' abaixo' : ' acima');
            var measure = new Bitmap(1, 1);
            measure.fontSize = 12;
            var w = 34 + Math.ceil(measure.measureTextWidth(text));
            var bitmap = new Bitmap(w, 20);
            UI.fillRoundRect(bitmap, 1, 1, w - 2, 18, 9, 'rgba(8, 16, 34, 0.96)', UI.ACCENT, 1.5);
            drawArrow(bitmap, 13, 10, sprite._dtDir, UI.ACCENT, 4);
            bitmap.fontSize = 12;
            bitmap.textColor = '#ffffff';
            bitmap.drawText(text, 23, 0, w - 29, 20);
            sprite.bitmap = bitmap;
            sprite._dtCount = count;
        }
        var h = sprite.bitmap.height;
        var bob = Math.round(Math.sin(Graphics.frameCount / 10) + 1) * sprite._dtDir;
        sprite.x = Math.floor((this.width - sprite.bitmap.width) / 2);
        sprite.y = sprite._dtDir > 0 ? this.height - Math.round(h / 2) - 7 + bob : 7 - Math.round(h / 2) + bob;
    };

    // Resumo da opcao selecionada para o painel da direita.
    Window_DTOptions.prototype.currentDTInfo = function () {
        var index = this.index();
        var command = this._list[index];
        if (!command) return null;
        var kind = this.optionKind(index);
        var value = this.getConfigValue(command.symbol);
        var section = 0;
        this._dtSections.forEach(function (s) {
            if (s.index <= index) section = s.group;
        });
        var option = kind === 'level' ? levelOption(command.symbol) : null;
        return {
            symbol: command.symbol,
            name: stripCodes(command.name),
            group: section,
            index: index,
            total: this.maxItems(),
            enabled: command.enabled,
            kind: kind,
            value: kind === 'text' ? stripCodes(this.statusText(index)) : value,
            level: option,
            label: option ? levelLabel(option, value) : ''
        };
    };

    //=========================================================================
    // Window_DTOptionDetail — opcao selecionada em destaque
    //=========================================================================

    function Window_DTOptionDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOptionDetail.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTOptionDetail.prototype.constructor = Window_DTOptionDetail;

    Window_DTOptionDetail.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._info = null;
        this._anim = 0;
        this.refresh();
    };

    // Mesma opcao com valor novo: a chave/barra anima ate o valor.
    Window_DTOptionDetail.prototype.setInfo = function (info) {
        var same = this._info && info && this._info.symbol === info.symbol;
        this._info = info;
        if (!same) this._anim = this.animTarget();
        this.refresh();
    };

    Window_DTOptionDetail.prototype.animTarget = function () {
        var info = this._info;
        if (!info) return 0;
        if (info.kind === 'bool') return info.value ? 1 : 0;
        if (info.kind === 'volume') return Number(info.value) || 0;
        if (info.kind === 'level') return (Number(info.value) || 0) * 100 / info.level.max;
        return 0;
    };

    Window_DTOptionDetail.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        var target = this.animTarget();
        if (this._anim === target) return;
        var step = (target - this._anim) * 0.35;
        var stepped = this._info && (this._info.kind === 'volume' || this._info.kind === 'level');
        var snap = stepped ? 0.5 : 0.02;
        this._anim = Math.abs(target - this._anim) < snap ? target : this._anim + step;
        this.refresh();
    };

    Window_DTOptionDetail.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        var info = this._info;
        if (info) {
            this.drawTitle(info);
            this.drawDescription(info);
            this.drawAdjust(info);
        }
        this.resetFontSettings();
    };

    Window_DTOptionDetail.prototype.drawTitle = function (info) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(groupName(info.group).toUpperCase(), 20, 12, c.width - 120, 20);
        c.textColor = UI.MUTED;
        c.drawText(pad2(info.index + 1) + ' / ' + pad2(info.total), 20, 12, c.width - 40, 20, 'right');

        UI.fillRoundRect(c, 20, 38, 84, 84, 18, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        c.paintOpacity = info.enabled ? 255 : 120;
        var mark = optionMark(info.symbol, info.group);
        drawMark(c, mark, 62, 80, typeof mark === 'number' ? 64 : 56, UI.ACCENT);
        c.paintOpacity = 255;

        var tw = c.width - 122 - 20;
        var name = fitText(c, info.name, tw, 24, 15);
        c.textColor = info.enabled ? '#ffffff' : UI.MUTED;
        c.drawText(name, 122, 42, tw, 32);
        var status = this.statusLabel(info);
        UI.drawPill(c, status.text, 122, 84, 22, status.fill, status.stroke, status.color, 12, false);
    };

    Window_DTOptionDetail.prototype.statusLabel = function (info) {
        var on = { fill: 'rgba(79, 216, 255, 0.14)', stroke: UI.ACCENT, color: UI.ACCENT };
        var off = { fill: 'rgba(255, 255, 255, 0.06)', stroke: 'rgba(255, 255, 255, 0.22)', color: UI.MUTED };
        var style;
        var text;
        if (info.kind === 'bool') {
            style = info.value ? on : off;
            text = info.value ? _onText : _offText;
        } else if (info.kind === 'volume') {
            style = info.value > 0 ? on : off;
            text = info.value > 0 ? info.value + '%' : 'MUDO';
        } else if (info.kind === 'level') {
            style = on;
            text = info.label;
        } else {
            style = on;
            text = String(info.value);
        }
        return { text: text, fill: style.fill, stroke: style.stroke, color: style.color };
    };

    Window_DTOptionDetail.prototype.drawDescription = function (info) {
        var c = this.contents;
        var text = _optionDescriptions[info.symbol] || '';
        if (!text) return;
        c.fontSize = 16;
        c.textColor = '#c9d6e3';
        wrapLines(c, text, c.width - 40).slice(0, 5).forEach(function (line, i) {
            c.drawText(line, 20, 138 + i * 22, c.width - 40, 22);
        });
    };

    // "AJUSTE": chave grande ou barra de volume em degraus, centralizadas
    // no espaco que sobra embaixo.
    Window_DTOptionDetail.prototype.drawAdjust = function (info) {
        var c = this.contents;
        var top = 262;
        c.fillRect(20, top, c.width - 40, 1, 'rgba(255, 255, 255, 0.14)');
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('AJUSTE', 20, top + 12, 200, 20);
        var areaY = top + 40;
        var areaH = c.height - 20 - areaY;
        var cx = c.width / 2;
        if (info.kind === 'bool') {
            var sw = 132;
            var sh = 56;
            var blockH = sh + 40;
            var sy = Math.round(areaY + (areaH - blockH) / 2);
            drawSwitch(c, cx - sw / 2, sy, sw, sh, this._anim);
            var on = !!info.value;
            c.fontSize = 14;
            c.textColor = on ? UI.MUTED : '#ffffff';
            c.drawText(_offText, cx - sw / 2 - 60, sy + sh + 12, sh + 60, 22, 'center');
            c.textColor = on ? UI.ACCENT : UI.MUTED;
            c.drawText(_onText, cx + sw / 2 - sh, sy + sh + 12, sh + 60, 22, 'center');
        } else if (info.kind === 'volume') {
            var bw = Math.min(240, c.width - 80);
            var bh = 84;
            var vy = Math.round(areaY + (areaH - bh - 52) / 2);
            drawVolumeSteps(c, cx - bw / 2, vy, bw, bh, this._anim, 5, true);
            var shown = Math.round(this._anim / 20) * 20;
            c.fontSize = 32;
            c.textColor = shown > 0 ? '#ffffff' : UI.MUTED;
            c.drawText(shown > 0 ? shown + '%' : 'MUDO', 0, vy + bh + 10, c.width, 40, 'center');
        } else if (info.kind === 'level') {
            this.drawLevelAdjust(info, areaY, areaH);
        } else {
            c.fontSize = 28;
            c.textColor = '#ffffff';
            c.drawText(String(info.value), 20, areaY + areaH / 2 - 20, c.width - 40, 40, 'center');
        }
    };

    // Opcao em niveis: previa do plugin (se houver) e, embaixo, a barra de
    // niveis com o nome do nivel.
    Window_DTOptionDetail.prototype.drawLevelAdjust = function (info, areaY, areaH) {
        var c = this.contents;
        var option = info.level;
        var rowH = 34;
        var previewH = option.preview ? areaH - rowH - 12 : 0;
        if (previewH >= 40) {
            var px = 20;
            var pw = c.width - 40;
            option.preview(c, px, areaY, pw, previewH, info.value);
            UI.fillRoundRect(c, px, areaY, pw, previewH, 6, null, UI.ACCENT_SOFT, 1.5);
        } else {
            previewH = 0;
        }
        var rowY = previewH > 0 ? areaY + previewH + 12 : Math.round(areaY + (areaH - rowH) / 2);
        var barW = Math.min(150, Math.round((c.width - 40) * 0.5));
        drawVolumeSteps(c, 20, rowY + 4, barW, rowH - 8, this._anim, option.max, true);
        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(info.label, 20 + barW + 12, rowY, c.width - 40 - barW - 12, rowH, 'right');
    };

    //=========================================================================
    // Scene_Options — fundo, cabecalho, lista, detalhe, rodape e animacoes
    //=========================================================================

    var _Scene_Options_create = Scene_Options.prototype.create;
    Scene_Options.prototype.create = function () {
        this._dtLayout = makeLayout();
        _Scene_Options_create.call(this);
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHintText = null;
        this._dtInfoKey = null;
        this.createDTDetailWindow();
        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();
        this.createDTScanline();
        this._dtBase = {
            listX: this._optionsWindow.x,
            detailX: this._dtDetail.x
        };
        this.updateDTDetail();
    };

    Scene_Options.prototype.createOptionsWindow = function () {
        this._optionsWindow = new Window_DTOptions();
        this._optionsWindow.setHandler('cancel', this.popScene.bind(this));
        this.addWindow(this._optionsWindow);
    };

    Scene_Options.prototype.createDTDetailWindow = function () {
        var r = panelRect(this._dtLayout.detail);
        this._dtDetail = new Window_DTOptionDetail(r.x, r.y, r.w, r.h);
        this.addWindow(this._dtDetail);
    };

    Scene_Options.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Options.prototype.createDTHeader = function () {
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: headerIcon(),
            tag: 'D-TERMINAL · CONFIGURAÇÕES',
            title: TextManager.options,
            subtitle: _subtitle,
            right: null
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Options.prototype.createDTFooter = function () {
        var f = this._dtLayout.footer;
        this._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        this._dtFooter.x = f.x;
        this._dtFooter.y = f.y;
        this.addChildAt(this._dtFooter, this.getChildIndex(this._windowLayer));
        this._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        this._dtFooterDot.x = f.x + 18;
        this._dtFooterDot.y = f.y + f.h / 2;
        this.addChildAt(this._dtFooterDot, this.getChildIndex(this._windowLayer));
    };

    Scene_Options.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        var line = fitText(bmp, text, bmp.width - 170, 14, 11);
        bmp.textColor = UI.MUTED;
        bmp.drawText(line, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_Options.prototype.dtHintText = function () {
        var sections = this._optionsWindow._dtSections.length;
        return 'Cima / Baixo: escolher      Esq. / Dir.: ajustar' +
            (sections > 1 ? '      Q / W: seção' : '') + '      Cancelar: voltar';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Options.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    // Detalhe acompanha a opcao selecionada e o valor dela.
    Scene_Options.prototype.updateDTDetail = function () {
        var info = this._optionsWindow.currentDTInfo();
        var key = info ? info.symbol + ':' + info.value + ':' + info.index : '';
        if (key === this._dtInfoKey) return;
        this._dtInfoKey = key;
        this._dtDetail.setInfo(info);
    };

    var _Scene_Options_update = Scene_Options.prototype.update;
    Scene_Options.prototype.update = function () {
        _Scene_Options_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
        }
        this.updateDTDetail();
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Entrada: cabecalho em fade, lista pela esquerda e detalhe pela
    // direita, com a varredura descendo pela tela.
    Scene_Options.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base || f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._optionsWindow.x = base.listX - Math.round((1 - e1) * 40);
        this._optionsWindow.alpha = e1;
        this._dtDetail.x = base.detailX + Math.round((1 - e2) * 40);
        this._dtDetail.alpha = e2;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_Options_stop = Scene_Options.prototype.stop;
    Scene_Options.prototype.stop = function () {
        _Scene_Options_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Options_isBusy = Scene_Options.prototype.isBusy;
    Scene_Options.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Options_isBusy.call(this);
    };

    Scene_Options.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        this._optionsWindow.deactivate();
        this._dtOutroFrom = {
            header: this._dtHeader.alpha,
            listX: this._optionsWindow.x,
            listAlpha: this._optionsWindow.alpha,
            detailX: this._dtDetail.x,
            detailAlpha: this._dtDetail.alpha
        };
    };

    // Detalhe sai primeiro, depois a lista e por fim cabecalho, rodape e
    // fundo, com a varredura subindo pela tela.
    Scene_Options.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        this._dtDetail.x = from.detailX + Math.round((1 - kSide) * 40);
        this._dtDetail.alpha = from.detailAlpha * kSide;
        this._optionsWindow.x = from.listX - Math.round((1 - kList) * 40);
        this._optionsWindow.alpha = from.listAlpha * kList;
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    window.Window_DTOptions = Window_DTOptions;
})();
