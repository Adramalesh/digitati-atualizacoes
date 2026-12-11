//=============================================================================
// DT_BattleResults.js
//=============================================================================
/*:
 * @plugindesc v1.0 Telas de resultado do combate SRPG no Visual DigiTati:
 * EXP depois da acao e no fim do turno, subida de nivel, vitoria e Drive
 * Compartilhado. Requer DT_DTerminal e DT_MainMenu.
 * @author Walter
 *
 * @param Result Icon
 * @text Icone da vitoria / subida de nivel
 * @type number
 * @desc Icone do cabecalho da tela de vitoria e da subida de nivel.
 * @default 87
 *
 * @param Drive Icon
 * @text Icone do Drive Compartilhado
 * @type number
 * @desc Icone do cabecalho da tela do Drive Compartilhado.
 * @default 87
 *
 * @help
 * ============================================================================
 * Telas de resultado do combate
 * ============================================================================
 *
 * So muda o visual. Quem calcula e entrega EXP, ouro e itens continuam
 * sendo os plugins de sempre:
 *
 *   EXP depois da acao   Window_SrpgBattleResult (SRPG_core, SRPG_UnitCore,
 *                        SRPG_AoEAnimation, SRPG_LevelUP). Cartao com
 *                        rosto, nivel, barra de EXP animada e as
 *                        recompensas em selos.
 *   EXP no fim do turno  SRPG_EndTurnResult (SRPG_TurnEndEffects). Mesmo
 *                        cartao, com o aviso "Confirmar" embaixo.
 *   Subida de nivel      Scene_LevelUP (SRPG_LevelUP). Ficha com o nivel
 *                        antes/depois, atributos e habilidades novas.
 *   Vitoria              Scene_VictoryBattle (SRPG_VictoryBattle):
 *                        cartoes de EXP dos agentes, recompensas, subida de
 *                        nivel e o passo de Vinculo (SRPG_BondSystem, que
 *                        ja usa a mesma paleta).
 *   Drive Compartilhado  Scene_DriveShared (SRPG_DriveCompartilhado).
 *
 * O titulo das telas (ex.: "%1 subiu para o Nivel %2!") vem dos parametros
 * do SRPG_VictoryBattle / SRPG_LevelUP e vai para o cabecalho.
 *
 * Deve ficar abaixo de todos esses plugins, do DT_ExpLevelScale, do
 * DT_DTerminal e do DT_MainMenu.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawValueGauge || !UI.drawActorPortrait || !UI.Window_DTMenuHeader) {
        console.error('DT_BattleResults: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_BattleResults');
    var _resultIcon = Number(params['Result Icon'] || 87);
    var _driveIcon = Number(params['Drive Icon'] || 87);
    var _currencyIcon = Number(PluginManager.parameters('DT_DTerminal')['Currency Icon'] || 464);
    var _expSe = String(PluginManager.parameters('SRPG_core').expSound || 'Up4');

    var PANEL_BG = 'rgba(8, 16, 34, 0.96)';
    var GOOD = '#9dffb0';
    var HEADER_H = 84;
    var FOOTER_H = 30;
    var TOP = 12 + HEADER_H + 8;
    var ENTER_FRAMES = 16;
    var CHIP_H = 30;
    var CHIP_GAP = 6;
    var CARD_W = 540;       // cartao de EXP do mapa (acao / fim de turno)
    var CARD_TOP_H = 92;    // identidade + barra de EXP

    //=========================================================================
    // Helpers
    //=========================================================================

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    // Area entre o cabecalho e o rodape. Calculada na hora: quando o plugin
    // carrega, o Graphics ainda nao tem o tamanho da tela (dava 0 x 0 e a
    // janela de EXP pedia rostos de tamanho negativo, travando o jogo).
    function body() {
        return {
            x: 16,
            y: TOP,
            w: Graphics.boxWidth - 32,
            h: Graphics.boxHeight - FOOTER_H - 8 - 8 - TOP
        };
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function playSe(name) {
        if (!name) return;
        AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
    }

    var _measure = null;

    function measureText(text, size) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = size;
        return _measure.measureTextWidth(text);
    }

    // Seta "->" desenhada (a fonte do jogo pode nao ter o caractere).
    function drawArrow(bitmap, x, cy, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x, cy);
        ctx.lineTo(x + 12, cy);
        ctx.moveTo(x + 7, cy - 5);
        ctx.lineTo(x + 12, cy);
        ctx.lineTo(x + 7, cy + 5);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Cantoneiras como sprite filho da janela; refeitas se ela mudar de
    // tamanho.
    function attachCorners(win) {
        if (!win._dtCorners) {
            win._dtCorners = new Sprite();
            win.addChild(win._dtCorners);
        }
        var sprite = win._dtCorners;
        var color = UI.windowTheme(win).color;
        if (sprite._w === win.width && sprite._h === win.height && sprite._color === color) return;
        sprite._w = win.width;
        sprite._h = win.height;
        sprite._color = color;
        var bitmap = new Bitmap(Math.max(1, win.width), Math.max(1, win.height));
        UI.drawCorners(bitmap, 4, 4, win.width - 8, win.height - 8, 12, color);
        sprite.bitmap = bitmap;
    }

    // Rosto ainda carregando: chama fn quando chegar (uma vez por imagem).
    function watchFace(win, actor, fn) {
        if (!actor || !actor.faceName()) return;
        var bitmap = ImageManager.loadFace(actor.faceName());
        if (bitmap.isReady()) return;
        win._dtWaiting = win._dtWaiting || [];
        if (win._dtWaiting.indexOf(bitmap) >= 0) return;
        win._dtWaiting.push(bitmap);
        bitmap.addLoadListener(function () {
            win._dtWaiting.splice(win._dtWaiting.indexOf(bitmap), 1);
            fn();
        });
    }

    function drawPortrait(win, actor, x, y, size, accent) {
        var c = win.contents;
        UI.fillRoundRect(c, x - 2, y - 2, size + 4, size + 4, 10, UI.accent(0.10), accent || UI.ACCENT_SOFT, 1.5);
        UI.drawActorPortrait(win, actor, x, y, size);
    }

    function className(actor) {
        var cls = actor.currentClass ? actor.currentClass() : null;
        return cls && cls.name ? cls.name : '';
    }

    // Fora do dourado, a barra segue a cor do personagem (tema atual).
    function expGauge(rate, gold, value) {
        var theme = UI.theme();
        return {
            label: TextManager.expA || 'EXP',
            value: value,
            rate: rate,
            c1: gold ? '#ff9d2a' : theme.deep,
            c2: gold ? UI.GOLD : theme.color,
            tint: gold ? UI.GOLD_TEXT : theme.light
        };
    }

    // Abre na hora; a entrada fica por conta do fade + deslize (o MV so
    // mostra o conteudo com a janela totalmente aberta).
    function instantOpen() {
        if (this._opening) {
            this.openness = 255;
            this._opening = false;
            this._dtEnter = 0;
        }
    }

    // Conteudo entra com fade e deslize (cartoes do mapa).
    function updateContentsEnter(win, slide) {
        if (win._dtEnter === undefined || win._dtEnter > ENTER_FRAMES) return;
        var e = ease(win._dtEnter / ENTER_FRAMES);
        win._dtEnter++;
        win.contentsOpacity = 255 * e;
        if (win._windowContentsSprite) {
            win._windowContentsSprite.y = win.padding + Math.round(slide * (1 - e));
        }
    }

    // Janela inteira (painel + conteudo) entra com fade e deslize (telas).
    function startWindowEnter(win, dx, dy) {
        win._dtEnterBase = { x: win.x, y: win.y, dx: dx, dy: dy };
        win._dtEnterT = 0;
        win.alpha = 0;
    }

    function updateWindowEnter(win) {
        var base = win._dtEnterBase;
        if (!base || win._dtEnterT > ENTER_FRAMES) return;
        var e = ease(win._dtEnterT / ENTER_FRAMES);
        win._dtEnterT++;
        win.alpha = e;
        win.x = base.x + Math.round(base.dx * (1 - e));
        win.y = base.y + Math.round(base.dy * (1 - e));
    }

    //=========================================================================
    // Recompensas em selos (ouro e itens)
    //=========================================================================

    function groupItems(items) {
        var list = [];
        (items || []).forEach(function (item) {
            if (!item) return;
            var entry = list.filter(function (e) {
                return e.item === item;
            })[0];
            if (entry) {
                entry.count++;
            } else {
                list.push({ item: item, count: 1 });
            }
        });
        return list;
    }

    function rewardChips(gold, items) {
        var chips = [];
        if (gold > 0) chips.push({ icon: _currencyIcon, text: UI.formatNumber(gold), note: TextManager.currencyUnit });
        groupItems(items).forEach(function (entry) {
            chips.push({ icon: entry.item.iconIndex, text: entry.item.name, note: entry.count > 1 ? '×' + entry.count : '' });
        });
        return chips;
    }

    function chipWidth(chip) {
        var w = 36 + measureText(chip.text, 15) + 12;
        if (chip.note) w += measureText(chip.note, 13) + 6;
        return Math.ceil(w);
    }

    // Selos em linhas, quebrando quando nao cabem.
    function layoutChips(chips, maxW) {
        var x = 0;
        var row = 0;
        return chips.map(function (chip) {
            var w = Math.min(maxW, chipWidth(chip));
            if (x > 0 && x + w > maxW) {
                row++;
                x = 0;
            }
            var place = { chip: chip, x: x, row: row, w: w };
            x += w + CHIP_GAP;
            return place;
        });
    }

    function chipRows(places) {
        return places.length > 0 ? places[places.length - 1].row + 1 : 0;
    }

    function drawChip(c, chip, x, y, w) {
        UI.fillRoundRect(c, x, y, w, CHIP_H, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.12)', 1);
        UI.drawIconScaled(c, chip.icon, x + 6, y + 4, 22);
        var tx = x + 36;
        var right = x + w - 10;
        if (chip.note) {
            c.fontSize = 13;
            var noteW = c.measureTextWidth(chip.note);
            c.textColor = UI.MUTED;
            c.drawText(chip.note, right - noteW, y, noteW, CHIP_H, 'right');
            right -= noteW + 6;
        }
        fitFont(c, chip.text, right - tx, 15, 11);
        c.textColor = '#ffffff';
        c.drawText(chip.text, tx, y, right - tx, CHIP_H);
    }

    //=========================================================================
    // Cartao de EXP (rosto, nome, nivel, EXP ganha e barra)
    //
    // s = { actor, applied, gained, bonus, level, rate, remaining, maxed,
    //       leveled }
    //=========================================================================

    // Progresso atual no nivel (antes de a EXP entrar no cartao).
    function currentProgress(actor) {
        var maxed = actor.isMaxLevel();
        var base = actor.expForLevel(actor.level);
        var span = actor.expForLevel(actor.level + 1) - base;
        return {
            actor: actor,
            applied: false,
            level: actor.level,
            rate: maxed || !(span > 0) ? 1 : Math.max(0, Math.min(1, (actor.currentExp() - base) / span)),
            remaining: maxed ? 0 : actor.expForLevel(actor.level + 1) - actor.currentExp(),
            maxed: maxed,
            leveled: false
        };
    }

    function expValueText(s) {
        if (s.maxed) return 'NÍVEL MÁX.';
        if (s.rate >= 1) return 'SUBIU!';
        return 'faltam ' + UI.formatNumber(Math.max(0, Math.ceil(s.remaining)));
    }

    // Cada cartao na cor do personagem (DT_CharacterColors).
    function drawExpCard(win, x, y, w, h, s) {
        UI.withTheme(UI.themeFor(s.actor), function () {
            drawExpCardBody(win, x, y, w, h, s);
        });
    }

    function drawExpCardBody(win, x, y, w, h, s) {
        var c = win.contents;
        var actor = s.actor;
        var gold = s.leveled;
        var fs = Math.min(80, h - 16);
        var fx = x + 10;
        var fy = y + Math.floor((h - fs) / 2);
        drawPortrait(win, actor, fx, fy, fs, gold ? 'rgba(255, 196, 64, 0.55)' : UI.ACCENT_SOFT);
        watchFace(win, actor, function () {
            if (win.dtRedrawCards) win.dtRedrawCards();
        });

        var tx = fx + fs + 14;
        var right = x + w - 12;

        // Direita: EXP ganha (e bonus).
        var gainedW = 0;
        if (s.applied && s.gained > 0) {
            var gained = '+' + UI.formatNumber(s.gained) + ' ' + (TextManager.expA || 'EXP');
            c.fontSize = 20;
            gainedW = c.measureTextWidth(gained);
            c.textColor = UI.ACCENT;
            c.drawText(gained, right - gainedW, y + 6, gainedW, 28, 'right');
            if (s.bonus > 0) {
                var bonus = 'bônus +' + s.bonus + '%';
                c.fontSize = 12;
                c.textColor = GOOD;
                c.drawText(bonus, right - 140, y + 32, 140, 16, 'right');
            }
        }

        // Nome + selos de nivel.
        var pills = [];
        pills.push({
            text: 'Nv. ' + s.level,
            fill: gold ? 'rgba(255, 196, 64, 0.22)' : UI.accent(0.22),
            stroke: gold ? UI.GOLD : UI.ACCENT,
            color: '#ffffff'
        });
        if (s.leveled) {
            pills.push({ text: 'SUBIU DE NÍVEL!', fill: 'rgba(255, 196, 64, 0.16)', stroke: UI.GOLD, color: UI.GOLD_TEXT });
        } else if (s.maxed) {
            pills.push({ text: 'NÍVEL MÁX.', fill: 'rgba(255, 196, 64, 0.16)', stroke: UI.GOLD, color: UI.GOLD_TEXT });
        }
        var pillsW = 0;
        pills.forEach(function (pill) {
            pillsW += measureText(pill.text, 12) + 20 + 6;
        });
        var nameMax = right - (gainedW ? gainedW + 14 : 0) - tx - pillsW;
        var name = actor.name();
        fitFont(c, name, Math.max(40, nameMax), 20, 13);
        var nameW = Math.min(c.measureTextWidth(name), Math.max(40, nameMax));
        c.textColor = '#ffffff';
        c.drawText(name, tx, y + 6, Math.max(40, nameMax), 28);
        var px = tx + nameW + 10;
        pills.forEach(function (pill) {
            px += UI.drawPill(c, pill.text, px, y + 10, 20, pill.fill, pill.stroke, pill.color, 12, false) + 6;
        });

        var gaugeY = y + h - 10 - 20;
        if (gaugeY - (y + 34) >= 18) {
            var cls = className(actor);
            fitFont(c, cls, right - tx - 150, 13, 10);
            c.textColor = UI.MUTED;
            c.drawText(cls, tx, y + 34, right - tx - 150, 20);
        }
        UI.drawValueGauge(c, tx, gaugeY, right - tx, 20,
            expGauge(s.rate, gold || (s.applied && s.rate >= 1), expValueText(s)));
        win.resetFontSettings();
    }

    //=========================================================================
    // Cartao de EXP do mapa (depois da acao e no fim do turno)
    //=========================================================================

    // Mesmo passo da barra animada do SRPG_UnitCore / SRPG_EndTurnResult
    // (30 quadros, um nivel por quadro, som ao subir).
    function advanceExp(win, exp) {
        var b = win._battler;
        if (exp <= 0) win._changeExp = 1;
        var nowExp = Math.floor(win._reserveExp + exp / 30 * (31 - win._changeExp));
        if (win._level < b.maxLevel() && nowExp >= b.expForLevel(win._level + 1)) {
            win._level += 1;
            playSe(win._dtExpSe || _expSe);
        }
        var maxed = win._level >= b.maxLevel();
        var base = b.expForLevel(win._level);
        var span = b.expForLevel(win._level + 1) - base;
        win._changeExp -= 1;
        return {
            actor: b,
            applied: true,
            gained: exp,
            level: win._level,
            rate: maxed ? 1 : Math.max(0, Math.min(1, (nowExp - base) / span)),
            remaining: maxed ? 0 : b.expForLevel(win._level + 1) - nowExp,
            maxed: maxed,
            leveled: win._level > win._dtStartLevel
        };
    }

    function resultCardHeight(places) {
        var rows = chipRows(places);
        if (rows === 0) return CARD_TOP_H + 4;
        return CARD_TOP_H + 8 + rows * CHIP_H + (rows - 1) * CHIP_GAP + 14;
    }

    function drawResultCard(win, s) {
        if (!s) {
            win.contents.clear();
            return;
        }
        UI.withTheme(UI.themeFor(s.actor), function () {
            drawResultCardBody(win, s);
        });
    }

    function drawResultCardBody(win, s) {
        var c = win.contents;
        c.clear();
        win._dtCard = s;
        var w = c.width;
        var h = c.height;
        var stroke = s.leveled ? 'rgba(255, 196, 64, 0.55)' : UI.ACCENT_SOFT;
        UI.fillRoundRect(c, 2, 2, w - 4, h - 4, 14, PANEL_BG, stroke, 2);
        UI.drawCorners(c, 6, 6, w - 12, h - 12, 12, s.leveled ? UI.GOLD : UI.ACCENT);
        drawExpCard(win, 6, 2, w - 12, CARD_TOP_H, s);
        var places = win._dtChipPlaces || [];
        if (places.length === 0) return;
        c.fillRect(18, CARD_TOP_H + 2, w - 36, 1, UI.ACCENT_SOFT);
        var top = CARD_TOP_H + 8;
        places.forEach(function (place) {
            drawChip(c, place.chip, 18 + place.x, top + place.row * (CHIP_H + CHIP_GAP), place.w);
        });
        win.resetFontSettings();
    }

    // Comum as duas janelas: tamanho pelo numero de selos, posicao do
    // original (centro da tela, um pouco acima).
    function layoutResultWindow(win, gold, items) {
        win._dtChipPlaces = layoutChips(rewardChips(gold, items), CARD_W - 36);
        var h = resultCardHeight(win._dtChipPlaces);
        win.move(Math.floor((Graphics.boxWidth - CARD_W) / 2), Math.floor(Graphics.boxHeight / 2 - h), CARD_W, h);
        win.createContents();
        win._dtStartLevel = win._level;
        win._dtCard = null;
    }

    function redrawLastCard() {
        if (this._dtCard) drawResultCard(this, this._dtCard);
    }

    function installResultCard(proto) {
        proto.standardPadding = function () {
            return 0;
        };
        proto.windowWidth = function () {
            return CARD_W;
        };
        proto.windowHeight = function () {
            return CARD_TOP_H + 4;
        };
        proto.updateOpen = instantOpen;
        proto.dtRedrawCards = redrawLastCard;
        var _update = proto.update;
        proto.update = function () {
            _update.call(this);
            this.opacity = 0;
            updateContentsEnter(this, 12);
        };
    }

    // Depois da acao.
    if (typeof Window_SrpgBattleResult !== 'undefined') {
        var BR = Window_SrpgBattleResult.prototype;
        installResultCard(BR);

        var _BR_setRewards = BR.setRewards;
        BR.setRewards = function (rewards) {
            _BR_setRewards.call(this, rewards);
            // Itens "Hidden A" (tipo 3) nunca apareciam: o original filtrava
            // os que ja estavam na bolsa, e na hora de desenhar ja estavam.
            var items = (this._rewards.items || []).filter(function (item) {
                return item && item.itypeId !== 3;
            });
            layoutResultWindow(this, this._rewards.gold, items);
        };

        BR.drawContents = function () {
            if (!this._battler || !this._rewards) return;
            var rate = this._battler.finalExpRate();
            var s = advanceExp(this, Math.round(this._rewards.exp * rate));
            s.bonus = Math.round((rate - 1) * 100);
            drawResultCard(this, s);
        };
    }

    // Fim do turno (espera o Confirmar).
    if (typeof SRPG_EndTurnResult !== 'undefined') {
        var ETR = SRPG_EndTurnResult.prototype;
        installResultCard(ETR);

        var _ETR_initialize = ETR.initialize;
        ETR.initialize = function (battler) {
            _ETR_initialize.call(this, battler);
            this._dtExpSe = typeof window._expSe === 'string' ? window._expSe : _expSe;
            this.createDTHint();
        };

        var _ETR_setRewards = ETR.setRewards;
        ETR.setRewards = function (rewards) {
            _ETR_setRewards.call(this, rewards);
            layoutResultWindow(this, Math.floor(rewards.gold || 0), rewards.items || []);
        };

        ETR.drawContents = function () {
            if (!this._battler || !this._rewards) return;
            drawResultCard(this, advanceExp(this, Math.round(this._rewards.exp || 0)));
        };

        // "Confirmar: continuar" embaixo do cartao enquanto espera o jogador.
        ETR.createDTHint = function () {
            var text = 'Confirmar: continuar';
            var w = Math.ceil(measureText(text, 13) * 1.1) + 44;
            var bitmap = new Bitmap(w, 24);
            UI.fillRoundRect(bitmap, 1, 1, w - 2, 22, 11, PANEL_BG, UI.ACCENT, 1.5);
            var ctx = bitmap._context;
            ctx.save();
            ctx.fillStyle = UI.ACCENT;
            ctx.beginPath();
            ctx.arc(14, 12, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            bitmap._setDirty();
            bitmap.fontSize = 13;
            bitmap.textColor = '#ffffff';
            bitmap.drawText(text, 24, 0, w - 30, 24);
            this._dtHint = new Sprite(bitmap);
            this._dtHint.visible = false;
            this.addChild(this._dtHint);
        };

        var _ETR_update = ETR.update;
        ETR.update = function () {
            _ETR_update.call(this);
            var hint = this._dtHint;
            if (!hint) return;
            hint.visible = !!this._waitingForInput && this.isOpen();
            hint.x = Math.floor((this.width - hint.bitmap.width) / 2);
            hint.y = this.height + 6 + Math.round(Math.sin(Graphics.frameCount / 10));
            hint.opacity = 150 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 105;
        };
    }

    //=========================================================================
    // Cabecalho, fundo e rodape das telas de resultado
    //=========================================================================

    function createChrome(scene, info) {
        scene._dtFrame = 0;
        scene._dtHintText = null;
        scene._dtHeaderKey = null;
        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, scene.getChildIndex(scene._windowLayer));
        scene._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, {
            icon: info.icon,
            tag: info.tag,
            title: info.title,
            subtitle: function () {
                return scene.dtSubtitle ? scene.dtSubtitle() : '';
            },
            right: function () {
                return [{ text: UI.formatNumber($gameParty.gold()), icon: _currencyIcon }];
            }
        });
        scene._dtHeader.alpha = 0;
        scene.addChildAt(scene._dtHeader, scene.getChildIndex(scene._windowLayer));
        var fy = Graphics.boxHeight - FOOTER_H - 8;
        scene._dtFooter = new Sprite(new Bitmap(Graphics.boxWidth - 32, FOOTER_H));
        scene._dtFooter.x = 16;
        scene._dtFooter.y = fy;
        scene._dtFooter.opacity = 0;
        scene.addChildAt(scene._dtFooter, scene.getChildIndex(scene._windowLayer));
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = 16 + 18;
        scene._dtFooterDot.y = fy + FOOTER_H / 2;
        scene.addChildAt(scene._dtFooterDot, scene.getChildIndex(scene._windowLayer));
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    function updateChrome(scene) {
        if (!scene._dtHeader) return;
        scene._dtFrame++;
        var e = ease(scene._dtFrame / 14);
        scene._dtHeader.alpha = e;
        scene._dtFooter.opacity = 255 * e;
        scene._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * e;
        var title = scene.dtTitle ? scene.dtTitle() : '';
        if (title) scene._dtHeader._info.title = title;
        var key = scene._dtHeader._info.title + '|' + (scene.dtSubtitle ? scene.dtSubtitle() : '') + '|' + $gameParty.gold();
        if (key !== scene._dtHeaderKey) {
            scene._dtHeaderKey = key;
            scene._dtHeader.refresh();
        }
        if (scene.dtHint) setHint(scene, scene.dtHint());
    }

    // As janelas de titulo antigas somem; o texto delas (dtTitle da cena) vai
    // para o cabecalho.
    function routeTitleWindow(WindowClass) {
        if (!WindowClass) return;
        var proto = WindowClass.prototype;
        var _initialize = proto.initialize;
        proto.initialize = function () {
            _initialize.apply(this, arguments);
            this.visible = false;
        };
        proto.refresh = function (text) {
            this._dtTitle = text;
        };
    }

    function installChrome(Scene, info, subtitle, hint, title) {
        if (!Scene) return;
        var proto = Scene.prototype;
        var _create = proto.create;
        proto.create = function () {
            _create.call(this);
            createChrome(this, info);
        };
        var _update = proto.update;
        proto.update = function () {
            _update.call(this);
            updateChrome(this);
        };
        proto.dtSubtitle = subtitle;
        proto.dtHint = hint;
        if (title) proto.dtTitle = title;
    }

    //=========================================================================
    // Vitoria — cartoes de EXP dos agentes
    //=========================================================================

    if (typeof Window_VictoryExp !== 'undefined') {
        var VE = Window_VictoryExp.prototype;
        var _VE_initialize = VE.initialize;
        var _VE_drawLevel = VE.drawLevel; // aplica a EXP (e o DT_ExpLevelScale)

        VE.initialize = function () {
            _VE_initialize.apply(this, arguments);
            var area = body();
            this.move(area.x, area.y, area.w, area.h);
            this.createContents();
            this.refresh();
            UI.skinWindow(this, PANEL_BG);
            attachCorners(this);
            startWindowEnter(this, 0, 16);
        };

        VE.standardPadding = function () {
            return 10;
        };

        VE.updateOpen = instantOpen;

        VE.updateCursor = function () {
            this.setCursorRect(0, 0, 0, 0);
        };

        // Poucos agentes: cartoes maiores (com a classe).
        VE.itemHeight = function () {
            var n = this.getSortedMembers().length;
            return Math.floor(this.contentsHeight() / Math.max(4, Math.min(this.maxItems(), n)));
        };

        var _VE_update = VE.update;
        VE.update = function () {
            _VE_update.call(this);
            updateWindowEnter(this);
        };

        VE.dtCardState = function (actor) {
            if (actor._expGained === undefined || actor._preVictoryLv === undefined) return currentProgress(actor);
            var lv = actor._preVictoryLv;
            var maxed = lv === actor.maxLevel();
            var rate = Number(this.actorExpRate(actor));
            if (!(rate >= 0)) rate = 0;
            var span = actor.expForLevel(lv + 1) - actor.expForLevel(lv);
            var nowExp = actor._preVictoryExp - actor.expForLevel(lv) + actor._expGained * (this._tick || 0) / Math.max(1, vaGaugeTicks);
            var bonus = Math.round((actor.sparam(9) + (Number(actor.exc) || 0) - 1) * 100);
            return {
                actor: actor,
                applied: true,
                gained: actor._expGained,
                bonus: bonus > 0 ? bonus : 0,
                level: rate >= 1 ? actor._postVictoryLv : lv,
                rate: rate,
                remaining: span - nowExp,
                maxed: maxed,
                leveled: rate >= 1 && actor._postVictoryLv > lv
            };
        };

        VE.dtDrawCard = function (index) {
            var actor = this.getSortedMembers()[index];
            if (!actor) return;
            var rect = this.itemRect(index);
            var c = this.contents;
            var s = this.dtCardState(actor);
            c.clearRect(rect.x, rect.y, rect.width, rect.height);
            var x = rect.x + 2;
            var y = rect.y + 3;
            var w = rect.width - 4;
            var h = rect.height - 6;
            UI.fillRoundRect(c, x, y, w, h, 10,
                s.leveled ? 'rgba(255, 196, 64, 0.10)' : 'rgba(255, 255, 255, 0.05)',
                s.leveled ? 'rgba(255, 196, 64, 0.45)' : 'rgba(255, 255, 255, 0.10)', 1.5);
            drawExpCard(this, x, y, w, h, s);
        };

        VE.drawItem = function (index) {
            this.dtDrawCard(index);
        };

        VE.drawItemGauge = function (actor, index) {
            if (!actor) return;
            _VE_drawLevel.call(this, actor, this.gaugeRect(index));
            this.dtDrawCard(index);
        };

        VE.dtRedrawCards = function () {
            for (var i = 0; i < this.maxPageItems(); i++) this.dtDrawCard(this.topIndex() + i);
        };
    }

    //=========================================================================
    // Vitoria — recompensas
    //=========================================================================

    var DROP_W = 520;
    var DROP_ROW_H = 44;

    if (typeof Window_VictoryDrop !== 'undefined') {
        var VD = Window_VictoryDrop.prototype;
        var _VD_initialize = VD.initialize;

        VD.initialize = function (titleWindow) {
            _VD_initialize.call(this, titleWindow);
            var rows = Math.max(1, this.dtEntries().length);
            var h = 10 * 2 + 40 + rows * DROP_ROW_H + 10;
            var x = Math.floor((Graphics.boxWidth - DROP_W) / 2);
            var area = body();
            var y = area.y + Math.max(0, Math.floor((area.h - h) / 2));
            this.move(x, y, DROP_W, h);
            this.createContents();
            this.drawAllItems();
            UI.skinWindow(this, PANEL_BG);
            attachCorners(this);
            startWindowEnter(this, 0, 16);
        };

        VD.standardPadding = function () {
            return 10;
        };

        VD.updateOpen = instantOpen;

        VD.updateCursor = function () {
            this.setCursorRect(0, 0, 0, 0);
        };

        var _VD_update = VD.update;
        VD.update = function () {
            _VD_update.call(this);
            updateWindowEnter(this);
        };

        // O ouro entra na carteira ao desenhar (srpgmakeRewards): so uma vez.
        VD.dtGold = function () {
            if (this._dtGold === undefined) {
                $gameSystem.srpgmakeRewards();
                this._dtGold = $gameSystem._rewards ? $gameSystem._rewards.gold : 0;
            }
            return this._dtGold;
        };

        VD.dtEntries = function () {
            var entries = [];
            (this._data || []).forEach(function (item) {
                if (item === 'gold') {
                    entries.push({ icon: _currencyIcon, name: UI.formatNumber(this.dtGold()), note: TextManager.currencyUnit });
                } else if (item && (DataManager.isItem(item) || DataManager.isWeapon(item) || DataManager.isArmor(item))) {
                    var n = this.numItems(item);
                    entries.push({ icon: item.iconIndex, name: item.name, note: n > 1 ? '×' + n : '' });
                }
            }, this);
            return entries;
        };

        // Desenha a lista inteira (o refresh do original entrega os itens:
        // nao chamar de novo).
        VD.drawAllItems = function () {
            var c = this.contents;
            c.clear();
            var w = c.width;
            c.fontSize = 13;
            c.textColor = UI.ACCENT;
            c.drawText('RECEBIDO PELA EQUIPE', 8, 4, w - 16, 24);
            c.fillRect(8, 34, w - 16, 1, UI.ACCENT_SOFT);
            var entries = this.dtEntries();
            if (entries.length === 0) {
                c.fontSize = 16;
                c.textColor = UI.MUTED;
                c.drawText('Nenhuma recompensa.', 8, 40, w - 16, DROP_ROW_H, 'center');
            }
            entries.forEach(function (entry, i) {
                var y = 40 + i * DROP_ROW_H;
                var h = DROP_ROW_H - 6;
                UI.fillRoundRect(c, 4, y, w - 8, h, 10, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1.5);
                UI.fillRoundRect(c, 10, y + 4, h - 8, h - 8, 8, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
                UI.drawIconScaled(c, entry.icon, 13, y + 7, h - 14);
                var right = w - 18;
                if (entry.note) {
                    c.fontSize = 15;
                    var nw = c.measureTextWidth(entry.note);
                    c.textColor = UI.MUTED;
                    c.drawText(entry.note, right - nw, y, nw, h, 'right');
                    right -= nw + 10;
                }
                var tx = 10 + h - 8 + 12;
                fitFont(c, entry.name, right - tx, 18, 12);
                c.textColor = '#ffffff';
                c.drawText(entry.name, tx, y, right - tx, h);
            });
            this.resetFontSettings();
        };
    }

    //=========================================================================
    // Subida de nivel (vitoria e no meio do combate) — ficha unica com
    // atributos e habilidades novas
    //=========================================================================

    // Indices de _preVictoryParams / _postVictoryParams (mhp, mmp, atk,
    // def, agi, luk) e o parametro de cada um (sem Defesa M.).
    var LEVEL_STATS = [
        { index: 0, param: 0 },
        { index: 1, param: 1 },
        { index: 2, param: 2 },
        { index: 3, param: 3 },
        { index: 4, param: 6 },
        { index: 5, param: 7 }
    ];
    var LEVEL_COL_W = 240;
    var LEVEL_ROW_H = 34;

    function drawLevelSection(c, text, x, y, w) {
        c.fontSize = 13;
        c.textColor = UI.ACCENT;
        c.drawText(text, x, y, w, 22);
        c.fillRect(x, y + 24, w, 1, UI.ACCENT_SOFT);
    }

    function drawLevelRow(c, row, x, y, w) {
        var h = LEVEL_ROW_H - 4;
        var up = row.post > row.pre;
        UI.fillRoundRect(c, x, y, w, h, 8,
            up ? 'rgba(157, 255, 176, 0.06)' : 'rgba(255, 255, 255, 0.05)',
            up ? 'rgba(157, 255, 176, 0.30)' : 'rgba(255, 255, 255, 0.10)', 1);
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        c.drawText(row.label, x + 12, y, 150, h);
        var right = x + w - 12;
        var diff = row.post - row.pre;
        if (diff !== 0) {
            c.fontSize = 14;
            c.textColor = diff > 0 ? GOOD : '#ff9a9a';
            c.drawText((diff > 0 ? '+' : '') + UI.formatNumber(diff), right - 60, y, 60, h, 'right');
        }
        var postRight = right - 72;
        c.fontSize = 17;
        c.textColor = up ? GOOD : '#ffffff';
        c.drawText(UI.formatNumber(row.post), postRight - 64, y, 64, h, 'right');
        drawArrow(c, postRight - 64 - 24, y + h / 2, UI.ACCENT_SOFT);
        c.textColor = '#d8e4f0';
        c.drawText(UI.formatNumber(row.pre), postRight - 64 - 32 - 64, y, 64, h, 'right');
    }

    function levelRows(actor) {
        var rows = [{ label: TextManager.level, pre: Number(actor._preVictoryLv) || actor.level, post: actor.level }];
        var pre = actor._preVictoryParams || [];
        var post = actor._postVictoryParams || [];
        LEVEL_STATS.forEach(function (stat) {
            if (pre[stat.index] === undefined || post[stat.index] === undefined) return;
            rows.push({ label: TextManager.param(stat.param), pre: pre[stat.index], post: post[stat.index] });
        });
        return rows;
    }

    function drawLevelUp(win) {
        var actor = win._actor;
        var c = win.contents;
        c.clear();
        if (!actor) return;
        watchFace(win, actor, function () {
            if (win._actor === actor) drawLevelUp(win);
        });
        var w = c.width;
        var h = c.height;

        // Coluna da esquerda: rosto, nome, classe, nivel antes/depois e EXP.
        var colW = LEVEL_COL_W;
        UI.fillRoundRect(c, 0, 0, colW, h, 12, 'rgba(255, 255, 255, 0.04)', 'rgba(255, 196, 64, 0.35)', 1.5);
        var fs = 120;
        var fx = Math.floor((colW - fs) / 2);
        var top = Math.max(22, Math.floor((h - 290) / 2)); // bloco de ~290 px centrado
        drawPortrait(win, actor, fx, top, fs, 'rgba(255, 196, 64, 0.55)');
        var y = top + fs + 14;
        fitFont(c, actor.name(), colW - 24, 22, 14);
        c.textColor = '#ffffff';
        c.drawText(actor.name(), 12, y, colW - 24, 30, 'center');
        y += 30;
        var cls = className(actor);
        fitFont(c, cls, colW - 24, 14, 10);
        c.textColor = UI.MUTED;
        c.drawText(cls, 12, y, colW - 24, 22, 'center');
        y += 34;
        var pre = 'Nv. ' + (Number(actor._preVictoryLv) || actor.level);
        var post = 'Nv. ' + actor.level;
        var preW = measureText(pre, 15) + 20;
        var postW = measureText(post, 15) + 20;
        var lx = Math.floor((colW - preW - postW - 32) / 2);
        UI.drawPill(c, pre, lx, y, 26, 'rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.25)', '#d8e4f0', 15, false);
        drawArrow(c, lx + preW + 10, y + 13, UI.GOLD);
        UI.drawPill(c, post, lx + preW + 32, y, 26, 'rgba(255, 196, 64, 0.22)', UI.GOLD, '#ffffff', 15, false);
        y += 40;
        if (actor._expGained !== undefined) {
            c.fontSize = 18;
            c.textColor = UI.GOLD_TEXT;
            c.drawText('+' + UI.formatNumber(actor._expGained) + ' ' + (TextManager.expA || 'EXP'), 12, y, colW - 24, 28, 'center');
        }

        // Direita: atributos antes/depois e habilidades novas.
        var rx = colW + 18;
        var rw = w - rx;
        drawLevelSection(c, 'ATRIBUTOS', rx, 0, rw);
        var rows = levelRows(actor);
        rows.forEach(function (row, i) {
            drawLevelRow(c, row, rx, 32 + i * LEVEL_ROW_H, rw);
        });
        var sy = 32 + rows.length * LEVEL_ROW_H + 14;
        drawLevelSection(c, 'HABILIDADES NOVAS', rx, sy, rw);
        var skills = (actor._victorySkills || []).map(function (id) {
            return $dataSkills[id];
        }).filter(Boolean);
        if (skills.length === 0) {
            c.fontSize = 14;
            c.textColor = UI.MUTED;
            c.drawText('Nenhuma habilidade nova.', rx + 4, sy + 30, rw - 8, 28);
        }
        var colSkillW = Math.floor((rw - 8) / 2);
        skills.forEach(function (skill, i) {
            var x = rx + (i % 2) * (colSkillW + 8);
            var top = sy + 32 + Math.floor(i / 2) * LEVEL_ROW_H;
            if (top + LEVEL_ROW_H - 4 > h) return;
            drawChip(c, { icon: skill.iconIndex, text: skill.name, note: '' }, x, top, colSkillW);
        });
        win.resetFontSettings();
    }

    function styleLevelUpWindows(LevelClass, SkillClass) {
        if (LevelClass) {
            var proto = LevelClass.prototype;
            var _initialize = proto.initialize;
            proto.initialize = function (actor) {
                this._dtReady = false;
                _initialize.call(this, actor);
                var area = body();
                this.move(area.x, area.y, area.w, area.h);
                this.createContents();
                this._dtReady = true;
                this.refresh();
                UI.skinWindow(this, PANEL_BG);
                attachCorners(this);
                startWindowEnter(this, 0, 16);
            };
            proto.standardPadding = function () {
                return 16;
            };
            proto.updateOpen = instantOpen;
            // O original espera o rosto com setTimeout; aqui watchFace redesenha.
            proto.refresh = function () {
                if (this._dtReady) drawLevelUp(this);
            };
            // Proximo agente: a ficha entra de novo.
            var _setActor = proto.setActor;
            proto.setActor = function (actor) {
                _setActor.call(this, actor);
                if (this._dtEnterBase) {
                    this.x = this._dtEnterBase.x;
                    this.y = this._dtEnterBase.y;
                    startWindowEnter(this, 24, 0);
                }
            };
            var _update = proto.update;
            proto.update = function () {
                _update.call(this);
                updateWindowEnter(this);
            };
        }
        // As habilidades novas estao na ficha; a lista antiga fica oculta.
        if (SkillClass) {
            var skillProto = SkillClass.prototype;
            var _skillInitialize = skillProto.initialize;
            skillProto.initialize = function (actor) {
                _skillInitialize.call(this, actor);
                this.visible = false;
            };
        }
    }

    //=========================================================================
    // Scene_VictoryBattle / Scene_LevelUP
    //=========================================================================

    var VICTORY_SUBTITLES = {
        EXP: 'Experiência dos agentes',
        DROPS: 'Recompensas da batalha',
        LEVEL: 'Subida de nível',
        BOND: 'Vínculos'
    };

    var _victoryTitle = typeof text_victorybattle_menu === 'string' && text_victorybattle_menu
        ? text_victorybattle_menu : 'Resultado da Batalha';

    if (typeof Scene_VictoryBattle !== 'undefined') {
        routeTitleWindow(typeof Window_VictoryBattle !== 'undefined' ? Window_VictoryBattle : null);
        styleLevelUpWindows(typeof Window_VictoryLevelUp !== 'undefined' ? Window_VictoryLevelUp : null,
            typeof Window_VictorySkills !== 'undefined' ? Window_VictorySkills : null);
        installChrome(Scene_VictoryBattle, {
            icon: _resultIcon,
            tag: 'D-TERMINAL · FIM DA BATALHA',
            title: _victoryTitle
        }, function () {
            return VICTORY_SUBTITLES[this._victoryStep] || '';
        }, function () {
            if (this._victoryStep === 'EXP' && this._victoryexp && !this._victoryexp.isReady()) {
                return 'Segurar Confirmar: acelerar';
            }
            if (this._victoryStep === 'LEVEL' && $gameSystem.aftermathLeveledActors &&
                    ($gameSystem.aftermathLeveledActors() || []).length > 0) {
                return 'Confirmar: próximo agente';
            }
            return 'Confirmar: continuar';
        }, function () {
            // Subida de nivel: "%1 subiu para o Nivel %2!" (parametro).
            var win = this._victorybattle;
            return this._victoryStep === 'LEVEL' && win && win._dtTitle ? win._dtTitle : _victoryTitle;
        });
    }

    if (typeof Scene_LevelUP !== 'undefined') {
        routeTitleWindow(typeof Window_LevelUPBattle !== 'undefined' ? Window_LevelUPBattle : null);
        styleLevelUpWindows(typeof Window_LevelUp !== 'undefined' ? Window_LevelUp : null,
            typeof Window_LevelUPSkills !== 'undefined' ? Window_LevelUPSkills : null);
        installChrome(Scene_LevelUP, {
            icon: _resultIcon,
            tag: 'D-TERMINAL · BATALHA',
            title: 'Subida de nível'
        }, function () {
            return 'Subida de nível';
        }, function () {
            var rest = $gameSystem.levelUPaftermathLeveledActors ? $gameSystem.levelUPaftermathLeveledActors() : null;
            return rest && rest.length > 0 ? 'Confirmar: próximo agente' : 'Confirmar: continuar';
        }, function () {
            var win = this._victorybattle;
            return this._levelUpActor && win && win._dtTitle ? win._dtTitle : 'Subida de nível';
        });
    }

    //=========================================================================
    // Drive Compartilhado — as classes ficam na IIFE do plugin; a cena e
    // estilizada na primeira vez que e aberta.
    //=========================================================================

    var DRIVE_W = 620;
    var DRIVE_CARD_H = 112;

    function drawDriveCard() {
        var actor = this._targetActor;
        var c = this.contents;
        c.clear();
        if (!actor) return;
        if (this._tick === undefined) this._tick = 0;
        if (actor._expGained === undefined || actor._preDriveLv === undefined) {
            drawExpCard(this, 0, 0, c.width, c.height, currentProgress(actor));
            return;
        }
        var lv = actor._preDriveLv;
        var maxed = lv === actor.maxLevel();
        var rate = Math.min(1, Math.max(0, Number(this.actorExpRate(actor)) || 0));
        var span = actor.expForLevel(lv + 1) - actor.expForLevel(lv);
        var bonus = Math.round((actor.sparam(9) + (Number(actor.exc) || 0) - 1) * 100);
        var leveled = rate >= 1 && actor._postDriveLv > lv;
        drawExpCard(this, 0, 0, c.width, c.height, {
            actor: actor,
            applied: true,
            gained: actor._expGained,
            bonus: bonus > 0 ? bonus : 0,
            level: rate >= 1 && actor._postDriveLv !== undefined ? actor._postDriveLv : lv,
            rate: rate,
            remaining: span * (1 - rate),
            maxed: maxed,
            leveled: leveled
        });
    }

    function styleDriveWindowClass(proto) {
        if (proto._dtStyled) return;
        proto._dtStyled = true;
        proto.standardPadding = function () {
            return 12;
        };
        proto.updateOpen = instantOpen;
        proto.updateCursor = function () {
            this.setCursorRect(0, 0, 0, 0);
        };
        proto.drawItem = function (index) {
            if (index === 0) this.dtRedrawCards();
        };
        proto.drawItemGauge = function () {
            this.dtRedrawCards();
        };
        proto.dtRedrawCards = drawDriveCard;
        var _update = proto.update;
        proto.update = function () {
            _update.call(this);
            updateWindowEnter(this);
        };
    }

    function styleDriveScene(Scene) {
        if (!Scene || Scene.prototype._dtStyled) return;
        Scene.prototype._dtStyled = true;
        installChrome(Scene, {
            icon: _driveIcon,
            tag: 'D-TERMINAL · FIM DA BATALHA',
            title: 'Drive Compartilhado'
        }, function () {
            var win = this._driveWindow;
            var actor = win ? win._targetActor : null;
            return actor ? 'EXP compartilhada com ' + actor.name() : '';
        }, function () {
            return 'Confirmar: continuar';
        });
        var _createSharedWindow = Scene.prototype.createSharedWindow;
        Scene.prototype.createSharedWindow = function () {
            _createSharedWindow.call(this);
            if (this._titleWindow) this._titleWindow.visible = false;
            var win = this._driveWindow;
            if (!win) return;
            styleDriveWindowClass(win.constructor.prototype);
            var h = DRIVE_CARD_H + win.standardPadding() * 2;
            win.updatePadding();
            var area = body();
            win.move(Math.floor((Graphics.boxWidth - DRIVE_W) / 2), area.y + Math.floor((area.h - h) / 2), DRIVE_W, h);
            win.createContents();
            win.refresh();
            UI.skinWindow(win, PANEL_BG);
            attachCorners(win);
            startWindowEnter(win, 0, 16);
        };
    }

    var _startDriveSharedScene = Game_System.prototype.startDriveSharedScene;
    if (_startDriveSharedScene) {
        Game_System.prototype.startDriveSharedScene = function () {
            var push = SceneManager.push;
            SceneManager.push = function (sceneClass) {
                styleDriveScene(sceneClass);
                return push.apply(this, arguments);
            };
            try {
                return _startDriveSharedScene.apply(this, arguments);
            } finally {
                SceneManager.push = push;
            }
        };
    }
})();
