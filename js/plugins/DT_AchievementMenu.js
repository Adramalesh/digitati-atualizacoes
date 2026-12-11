//=============================================================================
// DT_AchievementMenu.js
//=============================================================================
/*:
 * @plugindesc v1.1 Conquistas ($MUSH_AchievementSystem_P1) no Visual
 * DigiTati: tela e aviso. Requer DT_DTerminal e DT_MainMenu acima.
 * @author Walter
 *
 * @param Header Icon
 * @text Icone do cabecalho
 * @type number
 * @desc Vazio = o icone do comando "mushAchievements" no DT_MainMenu
 * (Command Icons). Tambem e o icone do app no aviso.
 * @default
 *
 * @param Popup Title
 * @text Titulo do aviso
 * @default Conquista desbloqueada!
 *
 * @param Popup SE
 * @text Som do aviso
 * @type file
 * @dir audio/se/
 * @default Popup
 *
 * @param Popup Duration
 * @text Duracao do aviso
 * @type number
 * @min 30
 * @desc Frames que o aviso fica na tela (60 = 1 segundo).
 * @default 240
 *
 * @help
 * ============================================================================
 * Conquistas
 * ============================================================================
 *
 * So muda o visual da tela de conquistas do $MUSH_AchievementSystem_P1:
 * a lista de conquistas, condicoes, recompensas, switches que revelam nome e
 * descricao e o aviso no mapa continuam vindo do plugin da MushroomCake28.
 *
 *   Filtros    Todas, Desbloqueadas e Bloqueadas, com a quantidade de cada,
 *              e o progresso geral ao lado.
 *   Lista      Conquistas na ordem da lista do MUSH. As desbloqueadas levam
 *              um check; as bloqueadas mostram o icone de bloqueio e, quando
 *              a condicao e uma variavel, passos ou tempo de jogo, quanto
 *              falta.
 *   Detalhes   Icone ampliado, nome, situacao, descricao, progresso e a
 *              recompensa (so com "showReward" ligado no MUSH).
 *
 * Conquista bloqueada continua com nome e descricao escondidos ate a switch
 * dela ser ligada (colunas switchName/switchDesc da lista do MUSH).
 *
 * Esquerda/Direita ou Q/W trocam o filtro; o ultimo filtro e lembrado ate o
 * jogo ser fechado. Confirmar nao alterna mais entre as duas visoes do MUSH:
 * lista e detalhes ficam lado a lado.
 *
 * ============================================================================
 * Aviso
 * ============================================================================
 *
 * Conquista desbloqueada mostra o mesmo aviso do e-mail, da Desapega e das
 * missoes, no canto inferior direito, no lugar da janela "Completado:" do
 * MUSH no topo da tela. Uma por aviso; varias juntas ficam empilhadas.
 * Embaixo do nome: a recompensa recebida ou, sem recompensa, quantas
 * conquistas ja foram desbloqueadas. Com "allowPopWindow" desligado no MUSH,
 * nao ha aviso.
 *
 * Deve ficar abaixo do $MUSH_AchievementSystem_P1, DT_DTerminal e
 * DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTMenuHeader) {
        console.error('DT_AchievementMenu: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (typeof Scene_mushMenuAchievementP1 === 'undefined' || typeof MUSH_Achievements === 'undefined') {
        console.error('DT_AchievementMenu: requer o $MUSH_AchievementSystem_P1.');
        return;
    }

    var params = PluginManager.parameters('DT_AchievementMenu');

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

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    // Icone do cabecalho = icone do comando que abriu a tela no menu
    // principal.
    var _menuIcons = parsePairs(PluginManager.parameters('DT_MainMenu')['Command Icons'] || '');
    var _headerIcon = paramNumber('Header Icon', Number(_menuIcons.mushAchievements || 4795));
    var _popupTitle = paramText('Popup Title', 'Conquista desbloqueada!');
    var _popupSe = paramText('Popup SE', 'Popup');
    var _popupDuration = Math.max(30, paramNumber('Popup Duration', 240));

    var HEADER_H = 84;      // mesmo cabecalho do menu principal
    var FOOTER_H = 30;
    var EDGE = 25;          // bordas dos paineis, alinhadas ao cabecalho
    var GAP = 8;
    var TAB_ROW_H = 40;
    var TABS_H = TAB_ROW_H + 16 - 6;
    var ROW_H = 46;         // altura aproximada; ajustada para a lista fechar sem sobra
    var LIST_ICON = 32;
    var LOGO = 96;          // icone ampliado nos detalhes
    var MARGIN = 6;         // texto dos detalhes, a partir do contents
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var LOCKED_STRIPE = 'rgba(159, 179, 200, 0.45)';

    var FILTERS = [
        { key: 'all', label: 'Todas' },
        { key: 'unlocked', label: 'Desbloqueadas' },
        { key: 'locked', label: 'Bloqueadas' }
    ];

    var EMPTY_TEXT = {
        all: 'Nenhuma conquista cadastrada.',
        unlocked: 'Nenhuma conquista desbloqueada.',
        locked: 'Todas as conquistas foram desbloqueadas!'
    };

    var STATUS = {
        unlocked: { label: 'DESBLOQUEADA', color: GOOD, fill: 'rgba(157, 255, 176, 0.14)' },
        locked: { label: 'BLOQUEADA', color: UI.MUTED, fill: 'rgba(159, 179, 200, 0.12)' }
    };

    //=========================================================================
    // Layout — retangulos visiveis dos paineis (o mesmo das Missoes). Janelas
    // com skinWindow desenham o painel 3 px para dentro.
    //=========================================================================

    function makeLayout() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var tabsY = 12 + HEADER_H - 9 + GAP;
        var bodyY = tabsY + TABS_H + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var listW = Math.floor((innerW - GAP) * 0.42);
        var detailX = EDGE + listW + GAP;
        return {
            tabs: { x: EDGE, y: tabsY, w: innerW, h: TABS_H },
            list: { x: EDGE, y: bodyY, w: listW, h: bodyH },
            detail: { x: detailX, y: bodyY, w: w - EDGE - detailX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    //=========================================================================
    // Helpers de desenho
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function pad2(n) {
        return (n < 10 ? '0' : '') + n;
    }

    function countText(n) {
        if (n === 0) return 'Nenhuma conquista';
        return n === 1 ? '1 conquista' : n + ' conquistas';
    }

    function stripCodes(text) {
        return String(text || '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '').replace(/\\[{}]/g, '').replace(/\s+/g, ' ').trim();
    }

    // Icone ampliado sem suavizar (pixel art nitida).
    function drawIconCrisp(bitmap, iconIndex, x, y, size) {
        if (!iconIndex) return;
        var ctx = bitmap._context;
        var smooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        UI.drawIconScaled(bitmap, iconIndex, x, y, size);
        ctx.imageSmoothingEnabled = smooth;
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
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

    // Contador pequeno; right = borda direita.
    function drawBadge(bitmap, text, right, y, strong) {
        bitmap.fontSize = 11;
        var w = Math.max(18, bitmap.measureTextWidth(text) + 10);
        // Texto escuro em 11 px some na fonte pixelada: sempre branco.
        UI.fillRoundRect(bitmap, right - w, y, w, 16, 8,
            strong ? 'rgba(79, 216, 255, 0.50)' : 'rgba(79, 216, 255, 0.22)', strong ? UI.ACCENT : null, 1);
        bitmap.textColor = '#ffffff';
        bitmap.drawText(text, right - w, y, w, 16, 'center');
    }

    // Circulo verde com check (conquista desbloqueada).
    function drawCheck(bitmap, cx, cy) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = GOOD;
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = UI.DARK_TEXT;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy);
        ctx.lineTo(cx - 1, cy + 3);
        ctx.lineTo(cx + 4, cy - 3);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Cantoneiras como sprite filho de uma janela (acompanham a janela).
    function attachCorners(win) {
        var sprite = new Sprite(new Bitmap(Math.max(1, win.width), Math.max(1, win.height)));
        UI.drawCorners(sprite.bitmap, 4, 4, win.width - 8, win.height - 8, 12, UI.ACCENT);
        win.addChild(sprite);
    }

    // Brilho pulsando em volta do item selecionado (no lugar do cursor).
    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, ix, iy) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (rect.y < 0 || rect.y + rect.height > win.contentsHeight()) {
            glow.opacity = 0;
            return;
        }
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, ix, iy, rect.width - ix * 2, rect.height - iy * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    //=========================================================================
    // Dados das conquistas (tudo lido do $MUSH_AchievementSystem_P1)
    //=========================================================================

    // Condicoes do MUSH ("tipo/valor1/valor2") que tem contagem: variavel
    // (1 e 2), tempo de jogo em frames (3) e passos (4). Switch (0) nao tem.
    function conditionProgress(condition) {
        var parts = String(condition || '').split('/').map(Number);
        var type = parts[0];
        var byVariable = type === 1 || type === 2;
        var target = byVariable ? parts[2] : parts[1];
        if (!(target > 0)) return null;
        var current;
        if (byVariable) current = Number($gameVariables.value(parts[1])) || 0;
        else if (type === 3) current = Graphics.frameCount;
        else if (type === 4) current = $gameParty.steps();
        else return null;
        return { current: Math.max(0, Math.min(current, target)), max: target, time: type === 3 };
    }

    function playtimeText(frames) {
        var minutes = Math.floor(frames / 3600);
        return Math.floor(minutes / 60) + 'h' + pad2(minutes % 60);
    }

    function progressText(p) {
        if (p.time) return playtimeText(p.current) + ' / ' + playtimeText(p.max);
        return p.current + ' / ' + p.max;
    }

    function progressShort(p) {
        if (p.time) return Math.floor(p.current / p.max * 100) + '%';
        return p.current + '/' + p.max;
    }

    // Conquistas na ordem do MUSH, com a situacao atual e o que pode ser
    // mostrado (switches de nome / descricao / recompensa de cada uma).
    function buildEntries(ach) {
        return ach.getAchList().map(function (data, i) {
            var state = $gameParty.getAchievementVar(data.name);
            var unlocked = !!(state && state.unlocked);
            var hide = $gameParty.getAchievementHideSettings(data);
            return {
                number: i + 1,
                data: data,
                unlocked: unlocked,
                nameHidden: !unlocked && hide.hideName,
                descHidden: !unlocked && hide.hideDesc,
                rewardHidden: !unlocked && hide.hideReward,
                progress: unlocked ? null : conditionProgress(data.condition)
            };
        });
    }

    function filterEntries(entries, key) {
        if (key === 'all') return entries.slice();
        return entries.filter(function (e) {
            return key === 'unlocked' ? e.unlocked : !e.unlocked;
        });
    }

    function showsProgress(e) {
        return !!e.progress && !e.descHidden;
    }

    function entryName(e) {
        return e.nameHidden ? '?????' : stripCodes(e.data.name);
    }

    // Texto simples: variaveis, nomes e itens (\ii \iw \ia do
    // YEP_MessageCore) viram texto; os outros codigos saem e as quebras da
    // lista do MUSH viram espaco (o painel quebra sozinho).
    function plainText(text) {
        var lists = { I: $dataItems, W: $dataWeapons, A: $dataArmors, S: $dataSkills, T: $dataStates };
        text = String(text || '');
        for (var i = 0; i < 2; i++) {
            text = text.replace(/\\V\[(\d+)\]/gi, function (m, n) {
                return String($gameVariables.value(Number(n)));
            });
        }
        text = text.replace(/\\N\[(\d+)\]/gi, function (m, n) {
            var actor = $gameActors.actor(Number(n));
            return actor ? actor.name() : '';
        });
        text = text.replace(/\\P\[(\d+)\]/gi, function (m, n) {
            var actor = $gameParty.members()[Number(n) - 1];
            return actor ? actor.name() : '';
        });
        text = text.replace(/\\I([IWAST])\[(\d+)\]/gi, function (m, kind, n) {
            var list = lists[kind.toUpperCase()];
            var obj = list ? list[Number(n)] : null;
            return obj ? obj.name : '';
        });
        text = text.replace(/\\G/gi, TextManager.currencyUnit);
        return stripCodes(text.replace(/<br>/gi, ' '));
    }

    // Recompensa "tipo/id/quantidade": 0 item, 1 armadura, 2 arma, 3 ouro.
    function rewardInfo(data) {
        var parts = String(data.reward || '').split('/').map(Number);
        var amount = parts[2] || 0;
        var table = [$dataItems, $dataArmors, $dataWeapons][parts[0]];
        if (table) {
            var item = table[parts[1]];
            return item ? { icon: item.iconIndex, name: item.name, amount: 'x' + amount } : null;
        }
        if (parts[0] === 3) return { icon: 0, name: UI.formatNumber(amount) + ' ' + TextManager.currencyUnit, amount: '' };
        return null;
    }

    // Icone (ou imagem de img/pictures) da conquista; bloqueada usa o icone
    // ou a imagem de bloqueio do MUSH. onLoad redesenha quando a imagem
    // terminar de carregar.
    function drawLogo(bitmap, e, sd, x, y, size, onLoad) {
        var data = e.data;
        var file = data.imageFile ? (e.unlocked ? data.imageFile : sd.spriteNotUnlocked) : '';
        if (file) {
            var picture = ImageManager.loadPicture(file);
            if (picture.isReady()) {
                bitmap.blt(picture, 0, 0, picture.width, picture.height, x, y, size, size);
            } else if (onLoad) {
                picture.addLoadListener(onLoad);
            }
            return;
        }
        drawIconCrisp(bitmap, e.unlocked ? data.iconIndex : sd.iconNotUnlocked, x, y, size);
    }

    //=========================================================================
    // Window_DTAchTabs — filtros (Todas / Desbloqueadas / Bloqueadas) e o
    // progresso geral. Quem troca o filtro e a lista (Esq./Dir.) ou o toque.
    //=========================================================================

    function Window_DTAchTabs() {
        this.initialize.apply(this, arguments);
    }

    Window_DTAchTabs.prototype = Object.create(Window_Base.prototype);
    Window_DTAchTabs.prototype.constructor = Window_DTAchTabs;

    Window_DTAchTabs.prototype.initialize = function (rect) {
        this._dtKey = null;
        this._filter = 0;
        this._counts = [0, 0, 0];
        Window_Base.prototype.initialize.call(this, rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
    };

    Window_DTAchTabs.prototype.standardPadding = function () {
        return 8;
    };

    Window_DTAchTabs.prototype.setState = function (filter, counts) {
        var key = filter + '|' + counts.join(',');
        if (key === this._dtKey) return;
        this._dtKey = key;
        this._filter = filter;
        this._counts = counts;
        this.refresh();
    };

    // Abas em 73% da faixa ("Desbloqueadas" cabe sem reduzir a fonte); o
    // resto mostra o progresso geral.
    Window_DTAchTabs.prototype.tabsWidth = function () {
        return Math.floor(this.contentsWidth() * 0.73);
    };

    Window_DTAchTabs.prototype.tabRect = function (index) {
        var space = 6;
        var w = Math.floor((this.tabsWidth() - space * (FILTERS.length - 1)) / FILTERS.length);
        return { x: index * (w + space), y: 0, w: w, h: TAB_ROW_H };
    };

    // Aba sob o ponto (coordenadas da tela) ou -1.
    Window_DTAchTabs.prototype.hitTab = function (x, y) {
        var lx = x - this.x - this.padding;
        var ly = y - this.y - this.padding;
        for (var i = 0; i < FILTERS.length; i++) {
            var r = this.tabRect(i);
            if (lx >= r.x && lx < r.x + r.w && ly >= r.y && ly < r.y + r.h) return i;
        }
        return -1;
    };

    Window_DTAchTabs.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        for (var i = 0; i < FILTERS.length; i++) this.drawTab(i);
        this.drawProgress();
        this.resetFontSettings();
    };

    Window_DTAchTabs.prototype.drawTab = function (index) {
        var c = this.contents;
        var r = this.tabRect(index);
        var current = index === this._filter;
        var count = this._counts[index];
        var x = r.x + 1;
        var y = r.y + 2;
        var w = r.w - 2;
        var h = r.h - 4;
        UI.fillRoundRect(c, x, y, w, h, 10, current ? 'rgba(79, 216, 255, 0.18)' : 'rgba(255, 255, 255, 0.05)',
            current ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        if (current) UI.fillRoundRect(c, x + w / 2 - 16, y + h - 4, 32, 3, 1.5, UI.ACCENT, null);
        var label = FILTERS[index].label;
        var badgeW = count > 0 ? 30 : 0;
        var labelMax = w - badgeW - 16;
        fitFont(c, label, labelMax, 15, 11);
        var lw = Math.min(labelMax, c.measureTextWidth(label));
        var sx = x + Math.max(8, Math.floor((w - badgeW - lw) / 2));
        c.textColor = current ? '#ffffff' : (count === 0 ? UI.MUTED : '#c9d6e3');
        c.drawText(label, sx, y, lw + 2, h);
        if (count > 0) drawBadge(c, String(count), x + w - 8, y + (h - 16) / 2, current);
    };

    Window_DTAchTabs.prototype.drawProgress = function () {
        var c = this.contents;
        var x = this.tabsWidth() + 18;
        var w = c.width - x - 6;
        var total = this._counts[0];
        var rate = total > 0 ? this._counts[1] / total : 0;
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText('PROGRESSO', x, 2, w, 18);
        c.fontSize = 16;
        c.textColor = '#ffffff';
        c.drawText(Math.floor(rate * 100) + '%', x, 0, w, 22, 'right');
        UI.drawBar(c, x, 25, w, 8, rate);
    };

    //=========================================================================
    // Window_DTAchList — conquistas em "chips"
    //=========================================================================

    function Window_DTAchList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTAchList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTAchList.prototype.constructor = Window_DTAchList;

    Window_DTAchList.prototype.initialize = function (rect, sd) {
        this._sd = sd;
        this._entries = [];
        this._dtSwitchFilter = null;
        this._dtOnSelect = null;
        Window_Selectable.prototype.initialize.call(this, rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
        attachGlow(this);
    };

    Window_DTAchList.prototype.standardPadding = function () {
        return 10;
    };

    // Linhas inteiras: sem meia linha vazia no pe da lista.
    Window_DTAchList.prototype.itemHeight = function () {
        var h = this.contentsHeight();
        return Math.floor(h / Math.max(1, Math.round(h / ROW_H)));
    };

    Window_DTAchList.prototype.maxItems = function () {
        return this._entries.length;
    };

    Window_DTAchList.prototype.item = function () {
        return this._entries[this.index()] || null;
    };

    Window_DTAchList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTAchList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2, 3);
    };

    // Troca a lista mantendo a conquista atual, se ela continuar na lista.
    Window_DTAchList.prototype.setEntries = function (entries, keep) {
        this._entries = entries;
        var index = keep ? entries.indexOf(keep) : -1;
        this.setTopRow(0);
        this.refresh();
        this.select(entries.length > 0 ? Math.max(0, index) : -1);
    };

    Window_DTAchList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last !== index && this.contents) {
            if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
            if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
        }
        if (this._dtOnSelect) this._dtOnSelect(this.item());
    };

    // A lista tem uma coluna so: Esquerda/Direita trocam o filtro.
    Window_DTAchList.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtSwitchFilter) {
            var dir = 0;
            if (Input.isRepeated('right')) dir = 1;
            else if (Input.isRepeated('left')) dir = -1;
            if (dir !== 0) {
                this._dtSwitchFilter(dir, true);
                return;
            }
        }
        Window_Selectable.prototype.processCursorMove.call(this);
    };

    Window_DTAchList.prototype.refresh = function () {
        Window_Selectable.prototype.refresh.call(this);
        if (this.maxItems() === 0) this.drawEmpty();
    };

    Window_DTAchList.prototype.drawEmpty = function () {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = UI.MUTED;
        c.drawText('Nenhuma conquista', 0, Math.floor(c.height / 2) - 26, c.width, 26, 'center');
        c.drawText('nesta lista.', 0, Math.floor(c.height / 2), c.width, 26, 'center');
        this.resetFontSettings();
    };

    Window_DTAchList.prototype.drawItem = function (index) {
        var e = this._entries[index];
        if (!e) return;
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        // Faixa: verde (desbloqueada) ou cinza (bloqueada).
        UI.fillRoundRect(c, x + 5, y + 8, 3, h - 16, 1.5, e.unlocked ? GOOD : LOCKED_STRIPE, null);

        c.paintOpacity = e.unlocked ? 255 : 150;
        drawLogo(c, e, this._sd, x + 14, y + Math.floor((h - LIST_ICON) / 2), LIST_ICON, this.redrawItem.bind(this, index));
        c.paintOpacity = 255;

        var right = x + w - 10;
        if (e.unlocked) {
            drawCheck(c, right - 8, y + h / 2);
            right -= 26;
        } else if (showsProgress(e)) {
            right -= UI.drawPill(c, progressShort(e.progress), right, y + (h - 20) / 2, 20,
                'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.18)', UI.MUTED, 12, true) + 8;
        }
        var tx = x + 14 + LIST_ICON + 10;
        var avail = Math.max(40, right - tx);
        var name = entryName(e);
        if (e.unlocked) c.textColor = selected ? '#ffffff' : '#d8e4f0';
        else c.textColor = selected ? '#c9d6e3' : UI.MUTED;
        // Nome longo: duas linhas menores em vez de texto achatado.
        fitFont(c, name, avail, 17, 14);
        if (c.measureTextWidth(name) <= avail) {
            c.drawText(name, tx, y, avail, h);
        } else {
            c.fontSize = 13;
            var lines = wrapLines(c, name, avail);
            if (lines.length === 2) {
                c.drawText(lines[0], tx, y + h / 2 - 17, avail, 17);
                c.drawText(lines[1], tx, y + h / 2, avail, 17);
            } else {
                c.drawText(name, tx, y, avail, h);
            }
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTAchDetail — conquista selecionada (ou aviso de lista vazia)
    //=========================================================================

    function Window_DTAchDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTAchDetail.prototype = Object.create(Window_Base.prototype);
    Window_DTAchDetail.prototype.constructor = Window_DTAchDetail;

    Window_DTAchDetail.prototype.initialize = function (rect, sd, total) {
        this._sd = sd;
        this._total = total;
        this._entry = undefined;
        this._filter = 0;
        Window_Base.prototype.initialize.call(this, rect.x, rect.y, rect.w, rect.h);
        UI.skinWindow(this);
        attachCorners(this);
    };

    Window_DTAchDetail.prototype.standardPadding = function () {
        return 12;
    };

    Window_DTAchDetail.prototype.setEntry = function (entry, filter) {
        if (entry === this._entry && filter === this._filter) return;
        this._entry = entry;
        this._filter = filter;
        this.refresh();
    };

    Window_DTAchDetail.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        if (this._entry) this.drawEntry(this._entry);
        else this.drawEmpty();
        this.resetFontSettings();
    };

    Window_DTAchDetail.prototype.drawSectionTitle = function (text, y, right) {
        var c = this.contents;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, MARGIN, y, c.width - MARGIN * 2, 18);
        if (right) {
            c.textColor = UI.MUTED;
            c.drawText(right, MARGIN, y, c.width - MARGIN * 2, 18, 'right');
        }
        return y + 22;
    };

    Window_DTAchDetail.prototype.drawDivider = function (y) {
        this.contents.fillRect(MARGIN, y, this.contents.width - MARGIN * 2, 1, 'rgba(255, 255, 255, 0.14)');
        return y + 11;
    };

    Window_DTAchDetail.prototype.drawParagraph = function (text, y, color) {
        var c = this.contents;
        var w = c.width - MARGIN * 2;
        c.fontSize = 16;
        c.textColor = color;
        wrapLines(c, text, w).forEach(function (line) {
            c.drawText(line, MARGIN, y, w, 22);
            y += 22;
        });
        return y + 4;
    };

    Window_DTAchDetail.prototype.drawEntry = function (e) {
        var c = this.contents;
        var L = MARGIN;
        var w = c.width - L * 2;
        var status = e.unlocked ? STATUS.unlocked : STATUS.locked;
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText('CONQUISTA ' + pad2(e.number) + ' / ' + pad2(this._total), L, 4, w, 20);
        UI.drawPill(c, status.label, c.width - L, 4, 20, status.fill, status.color, status.color, 11, true);

        var box = LOGO + 16;
        var bx = Math.floor((c.width - box) / 2);
        var by = 34;
        UI.fillRoundRect(c, bx, by, box, box, 22,
            e.unlocked ? 'rgba(79, 216, 255, 0.10)' : 'rgba(255, 255, 255, 0.04)',
            e.unlocked ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.14)', 2);
        c.paintOpacity = e.unlocked ? 255 : 170;
        drawLogo(c, e, this._sd, bx + 8, by + 8, LOGO, this.refresh.bind(this));
        c.paintOpacity = 255;

        var y = by + box + 10;
        var name = entryName(e);
        fitFont(c, name, w, 24, 16);
        c.textColor = e.unlocked ? '#ffffff' : UI.MUTED;
        c.drawText(name, L, y, w, 32, 'center');
        y = this.drawDivider(y + 42);

        y = this.drawSectionTitle('DESCRIÇÃO', y);
        if (e.descHidden) {
            y = this.drawParagraph('Descrição oculta.', y, UI.MUTED);
        } else {
            y = this.drawParagraph(plainText(e.data.description), y, '#e6eef6');
        }

        if (showsProgress(e)) {
            y = this.drawSectionTitle('PROGRESSO', y + 6, progressText(e.progress));
            UI.drawBar(c, L, y + 2, w, 10, e.progress.current / e.progress.max);
            y += 22;
        }
        if (this._sd.showReward) this.drawReward(e, y + 6);
    };

    Window_DTAchDetail.prototype.drawReward = function (e, y) {
        var c = this.contents;
        var L = MARGIN;
        var w = c.width - L * 2;
        var title = stripCodes(this._sd.textReward).replace(/[:\s]+$/, '').toUpperCase();
        y = this.drawSectionTitle(title || 'RECOMPENSA', y);
        UI.fillRoundRect(c, L, y, w, 32, 8, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.14)', 1.5);
        var reward = e.rewardHidden ? null : rewardInfo(e.data);
        if (!reward) {
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText(e.rewardHidden ? '?????' : stripCodes(this._sd.textNoReward), L + 12, y, w - 24, 32);
            return;
        }
        var tx = L + 12;
        if (reward.icon) {
            UI.drawIconScaled(c, reward.icon, L + 6, y + 4, 24);
            tx = L + 38;
        }
        var amountW = 0;
        if (reward.amount) {
            c.fontSize = 15;
            amountW = c.measureTextWidth(reward.amount) + 8;
            c.textColor = UI.GOLD_TEXT;
            c.drawText(reward.amount, L, y, w - 12, 32, 'right');
        }
        fitFont(c, reward.name, w - (tx - L) - amountW - 12, 15, 12);
        c.textColor = '#ffffff';
        c.drawText(reward.name, tx, y, w - (tx - L) - amountW - 12, 32);
    };

    Window_DTAchDetail.prototype.drawEmpty = function () {
        var c = this.contents;
        var filter = FILTERS[this._filter] || FILTERS[0];
        var box = LOGO + 16;
        var bx = Math.floor((c.width - box) / 2);
        var by = Math.floor((c.height - box) / 2) - 40;
        UI.fillRoundRect(c, bx, by, box, box, 22, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 2);
        c.paintOpacity = 140;
        drawIconCrisp(c, _headerIcon, bx + 8, by + 8, LOGO);
        c.paintOpacity = 255;
        fitFont(c, EMPTY_TEXT[filter.key], c.width - MARGIN * 2, 18, 13);
        c.textColor = '#ffffff';
        c.drawText(EMPTY_TEXT[filter.key], MARGIN, by + box + 16, c.width - MARGIN * 2, 28, 'center');
    };

    //=========================================================================
    // Scene_mushMenuAchievementP1 — fundo, cabecalho, filtros, lista,
    // detalhes, rodape e animacoes. Os dados continuam os do MUSH.
    //=========================================================================

    var Scene_Ach = Scene_mushMenuAchievementP1;

    Scene_Ach.prototype.createWindowGeneral = function () {
        var sd = this._ach.getSceneDetails();
        this._dtLayout = makeLayout();
        this._dtEntries = buildEntries(this._ach);
        var unlocked = this._dtEntries.filter(function (e) {
            return e.unlocked;
        }).length;
        this._dtCounts = [this._dtEntries.length, unlocked, this._dtEntries.length - unlocked];
        var filter = Number($gameTemp._dtAchFilter) || 0;
        this._dtFilter = filter >= 0 && filter < FILTERS.length ? filter : 0;
        this._dtFrame = 0;
        this._dtFade = 1;
        this._dtOutro = null;
        this._dtHintText = null;

        this.createDTBackground();
        this.createDTHeader();
        this.createDTFooter();

        this._dtTabs = new Window_DTAchTabs(skinRect(this._dtLayout.tabs));
        this.addWindow(this._dtTabs);
        var list = new Window_DTAchList(skinRect(this._dtLayout.list), sd);
        this._dtDetail = new Window_DTAchDetail(skinRect(this._dtLayout.detail), sd, this._dtEntries.length);
        list.setHandler('cancel', this.popScene.bind(this));
        list.setHandler('pageup', this.dtSwitchFilter.bind(this, -1, false));
        list.setHandler('pagedown', this.dtSwitchFilter.bind(this, 1, false));
        list._dtSwitchFilter = this.dtSwitchFilter.bind(this);
        list._dtOnSelect = function (entry) {
            this._dtDetail.setEntry(entry, this._dtFilter);
        }.bind(this);
        this._dtList = list;
        this.addWindow(list);
        this.addWindow(this._dtDetail);

        this.createDTScanline();
        this.dtApplyFilter(this._dtFilter);
        list.activate();
        this._dtBase = {
            tabsY: this._dtTabs.y,
            listX: list.x,
            detailX: this._dtDetail.x
        };
    };

    Scene_Ach.prototype.dtApplyFilter = function (index) {
        var list = this._dtList;
        var keep = list.item();
        this._dtFilter = index;
        $gameTemp._dtAchFilter = index;
        list.setEntries(filterEntries(this._dtEntries, FILTERS[index].key), keep);
        this._dtTabs.setState(index, this._dtCounts);
        this._dtHeader.refresh();
    };

    // Esquerda/Direita, Q/W ou toque nas abas.
    Scene_Ach.prototype.dtSwitchFilter = function (dir, playSound) {
        var n = FILTERS.length;
        if (playSound) SoundManager.playCursor();
        this.dtApplyFilter((this._dtFilter + dir + n) % n);
        this._dtList.activate();
    };

    Scene_Ach.prototype.updateDTTabTouch = function () {
        if (!TouchInput.isTriggered() || !this._dtList.active) return;
        var hit = this._dtTabs.hitTab(TouchInput.x, TouchInput.y);
        if (hit < 0 || hit === this._dtFilter) return;
        SoundManager.playCursor();
        this.dtApplyFilter(hit);
    };

    Scene_Ach.prototype.createDTBackground = function () {
        this._dtDimmer = UI.createMenuBackdrop();
        this.addChildAt(this._dtDimmer, this.getChildIndex(this._windowLayer));
    };

    Scene_Ach.prototype.createDTHeader = function () {
        var scene = this;
        var sd = this._ach.getSceneDetails();
        this._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: _headerIcon,
            tag: 'D-TERMINAL · REGISTRO DE CONQUISTAS',
            title: stripCodes(sd.sceneTitle) || 'Conquistas',
            subtitle: function () {
                return scene.dtHeaderSubtitle();
            },
            right: function () {
                return scene.dtHeaderRight();
            }
        });
        this.addChildAt(this._dtHeader, this.getChildIndex(this._windowLayer));
    };

    Scene_Ach.prototype.dtHeaderSubtitle = function () {
        var description = stripCodes(this._ach.getSceneDetails().sceneDescription);
        if (description) return description;
        if (!this._dtCounts) return '';
        return FILTERS[this._dtFilter].label + '  ·  ' + countText(this._dtCounts[this._dtFilter]);
    };

    Scene_Ach.prototype.dtHeaderRight = function () {
        if (!this._dtCounts || this._dtCounts[0] === 0) return [];
        return [{ text: this._dtCounts[1] + ' de ' + this._dtCounts[0] + ' desbloqueadas' }];
    };

    // Barra fina no rodape com um ponto piscando e a dica de controles.
    Scene_Ach.prototype.createDTFooter = function () {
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

    Scene_Ach.prototype.setDTHint = function (text) {
        if (this._dtHintText === text) return;
        this._dtHintText = text;
        var bmp = this._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    };

    Scene_Ach.prototype.dtHintText = function () {
        if (this._dtList.maxItems() === 0) return 'Esq. / Dir.: filtro      Cancelar: sair';
        return 'Cima / Baixo: conquista      Esq. / Dir.: filtro      Cancelar: sair';
    };

    // Linha de varredura descendo pela tela ao abrir (como no D-Terminal).
    Scene_Ach.prototype.createDTScanline = function () {
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        this._dtScanline = new Sprite(bmp);
        this._dtScanline.opacity = 0;
        this.addChild(this._dtScanline);
    };

    var _Scene_Ach_update = Scene_Ach.prototype.update;
    Scene_Ach.prototype.update = function () {
        _Scene_Ach_update.call(this);
        if (!this._dtHeader) return;
        this._dtFrame++;
        if (this._dtOutro !== null) {
            this.updateDTOutro();
        } else {
            this.updateDTIntro();
            this.updateDTTabTouch();
        }
        this.setDTHint(this.dtHintText());
        this._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * this._dtFade;
    };

    // Entrada: cabecalho em fade, filtros descendo, lista pela esquerda e
    // detalhes pela direita, com a varredura descendo pela tela.
    Scene_Ach.prototype.updateDTIntro = function () {
        var f = this._dtFrame;
        var base = this._dtBase;
        if (!base || f > INTRO_FRAMES + 12) return;
        var e0 = ease(f / 14);
        var e1 = ease((f - 3) / 16);
        var e2 = ease((f - 6) / 18);
        var e3 = ease((f - 9) / 18);
        this._dtHeader.alpha = e0;
        this._dtFooter.opacity = 255 * e0;
        this._dtFade = e0;
        this._dtTabs.y = base.tabsY - Math.round((1 - e1) * 20);
        this._dtTabs.alpha = e1;
        this._dtList.x = base.listX - Math.round((1 - e2) * 40);
        this._dtList.alpha = e2;
        this._dtDetail.x = base.detailX + Math.round((1 - e3) * 40);
        this._dtDetail.alpha = e3;
        var line = this._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    // Saida: o inverso da entrada. O SceneManager so troca de cena quando
    // isBusy() volta a false, entao a animacao roda antes de fechar.
    var _Scene_Ach_stop = Scene_Ach.prototype.stop;
    Scene_Ach.prototype.stop = function () {
        _Scene_Ach_stop.call(this);
        this.startDTOutro();
    };

    var _Scene_Ach_isBusy = Scene_Ach.prototype.isBusy;
    Scene_Ach.prototype.isBusy = function () {
        var outro = this._dtOutro !== null && this._dtOutro !== undefined && this._dtOutro < OUTRO_FRAMES;
        return outro || _Scene_Ach_isBusy.call(this);
    };

    Scene_Ach.prototype.startDTOutro = function () {
        if (!this._dtHeader || this._dtOutro !== null) return;
        this._dtOutro = 0;
        var from = { header: this._dtHeader.alpha, windows: [] };
        this._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, y: win.y, alpha: win.alpha });
        });
        this._dtOutroFrom = from;
    };

    // Detalhes saem primeiro, depois lista e filtros e por fim cabecalho,
    // rodape e fundo, com a varredura subindo pela tela.
    Scene_Ach.prototype.updateDTOutro = function () {
        var f = Math.min(++this._dtOutro, OUTRO_FRAMES);
        var from = this._dtOutroFrom;
        var kSide = 1 - ease(f / 10);
        var kList = 1 - ease((f - 3) / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        var scene = this;
        from.windows.forEach(function (e) {
            var win = e.win;
            if (win === scene._dtList) {
                win.x = e.x - Math.round((1 - kList) * 40);
                win.alpha = e.alpha * kList;
            } else if (win === scene._dtDetail) {
                win.x = e.x + Math.round((1 - kSide) * 40);
                win.alpha = e.alpha * kSide;
            } else if (win === scene._dtTabs) {
                win.y = e.y - Math.round((1 - kList) * 20);
                win.alpha = e.alpha * kList;
            } else {
                win.alpha = e.alpha * kSide;
            }
        });
        this._dtHeader.alpha = from.header * kAll;
        this._dtFade = kAll;
        this._dtFooter.opacity = 255 * kAll;
        this._dtDimmer.opacity = 255 * kAll;
        var line = this._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    };

    //=========================================================================
    // Aviso de conquista — o mesmo popup do e-mail, da Desapega e das
    // missoes (DTUI.pushToast), no lugar da janela do MUSH no topo da tela.
    //=========================================================================

    var TOAST_TEXT_W = 214; // area de texto do Sprite_DTToast (DT_DTerminal)

    // Corta com "..." o que nao cabe na linha do aviso (em vez de achatar).
    var _measure = null;

    function fitLine(text, fontSize) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = fontSize;
        if (_measure.measureTextWidth(text) <= TOAST_TEXT_W) return text;
        var cut = text;
        while (cut.length > 1 && _measure.measureTextWidth(cut + '...') > TOAST_TEXT_W) cut = cut.slice(0, -1);
        return cut.trim() + '...';
    }

    function achievementToastInfo(party, data, sd) {
        var reward = rewardInfo(data);
        var text;
        if (reward) {
            text = 'Recompensa: ' + reward.name + (reward.amount ? ' ' + reward.amount : '');
        } else {
            var unlocked = party.getAchievementVar().filter(function (a) {
                return a.unlocked;
            }).length;
            text = unlocked + ' de ' + party.getAchievementVar().length + ' desbloqueadas';
        }
        return {
            appIcon: _headerIcon,
            appName: stripCodes(sd.sceneTitle) || 'Conquistas',
            icon: data.iconIndex || _headerIcon,
            title: _popupTitle,
            name: fitLine(stripCodes(data.name), 15),
            text: fitLine(text, 13),
            se: _popupSe,
            duration: _popupDuration
        };
    }

    // Toda conquista que passa de bloqueada para desbloqueada gera um aviso
    // (varias no mesmo frame ficam na fila do pushToast).
    var _Game_Party_unlockAchievement = Game_Party.prototype.unlockAchievement;
    Game_Party.prototype.unlockAchievement = function (index) {
        var state = this._achVr ? this._achVr[index] : null;
        var wasLocked = !!state && !state.unlocked;
        _Game_Party_unlockAchievement.call(this, index);
        if (!wasLocked || this !== $gameParty || !UI.pushToast) return;
        var ach = new MUSH_Achievements();
        var sd = ach.getSceneDetails();
        if (!sd.allowPopWindow) return;
        var data = ach.getAchList().filter(function (a) {
            return a.name === state.name;
        })[0];
        if (data) UI.pushToast(achievementToastInfo(this, data, sd));
    };

    // A janela "Completado:" do MUSH nao aparece mais: o Scene_Map so a
    // adiciona depois que _achTimer conta ate 1.
    var _Scene_Map_verifyAchievementCompletion = Scene_Map.prototype.verifyAchievementCompletion;
    Scene_Map.prototype.verifyAchievementCompletion = function () {
        _Scene_Map_verifyAchievementCompletion.call(this);
        this._achTimer = 0;
        this._wAchPop = null;
    };
})();
