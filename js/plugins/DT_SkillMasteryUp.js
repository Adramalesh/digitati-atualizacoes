//=============================================================================
// DT_SkillMasteryUp.js
//=============================================================================
/*:
 * @plugindesc v1.0 Animacao no Visual DigiTati quando uma habilidade sobe de
 * nivel de maestria (YEP_SkillMasteryLevels) na batalha SRPG.
 * @author Walter
 *
 * @param Show Enemies
 * @text Oponentes tambem
 * @type boolean
 * @on Mostrar
 * @off So aliados
 * @desc Tambem mostra o cartao (vermelho) quando a habilidade de um oponente
 * sobe de nivel.
 * @default true
 *
 * @param Level Up SE
 * @text Som da subida
 * @type file
 * @dir audio/se/
 * @require 1
 * @desc Som no instante em que o nivel sobe. Vazio = sem som.
 * @default Powerup
 *
 * @param Duration
 * @text Duracao (quadros)
 * @type number
 * @min 90
 * @desc Tempo de cada cartao na tela (60 = 1 segundo). Confirmar ou clicar
 * adianta.
 * @default 150
 *
 * @help
 * ============================================================================
 * Subida de maestria
 * ============================================================================
 *
 * Quando o uso de uma habilidade na batalha SRPG faz a maestria dela subir
 * (YEP_SkillMasteryLevels), aparece um cartao do D-Terminal em cima da
 * unidade:
 *
 *   1. O cartao entra com a barra de maestria onde ela estava e dados sobem
 *      da unidade num feixe de luz.
 *   2. A barra enche, o cartao pisca, o selo "Nv X" troca para o novo nivel
 *      e o som toca. Ao lado do nome da unidade aparece o que melhorou (ex.:
 *      Dano 120% > 140%), calculado pelas formulas do YEP para a habilidade.
 *   3. A barra volta a contar para o proximo nivel e o cartao sai.
 *
 * No nivel maximo o cartao fica dourado e o selo vira "Nv MAX". Oponentes
 * usam o cartao vermelho (pode desligar no parametro).
 *
 * A janela de EXP da acao espera o cartao terminar. Mais de uma subida na
 * mesma acao (ex.: ataque e contra-ataque) = um cartao depois do outro.
 * Confirmar, Cancelar ou clicar adianta.
 *
 * So muda o visual: as regras continuam no YEP_SkillMasteryLevels (o
 * parametro "Level Up Animation" dele pode ficar em 0).
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, YEP_SkillMasteryLevels e
 * dos plugins SRPG que mexem no resultado da acao (SRPG_core,
 * SRPG_AoEAnimation, SRPG_LevelUP, SRPG_UX_Windows, SRPG_UnitCore). O mais
 * simples e deixar no fim da lista.
 *
 * Teste pelo console (F8), sem mudar a maestria:
 *   DTMasteryUp.preview(actorId, skillId)
 *   DTMasteryUp.preview(actorId, skillId, nivel)
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners || !UI.drawValueGauge) {
        console.error('DT_SkillMasteryUp: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }
    if (!Game_BattlerBase.prototype.skillMasteryLevel) {
        console.error('DT_SkillMasteryUp: YEP_SkillMasteryLevels precisa estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_SkillMasteryUp');
    var _showEnemies = String(params['Show Enemies'] || 'true') === 'true';
    var _levelUpSe = String(params['Level Up SE'] === undefined ? 'Powerup' : params['Level Up SE']);
    var _duration = Math.max(90, Number(params['Duration']) || 150);

    var PANEL_BG = 'rgba(8, 16, 34, 0.95)';
    var GOOD = '#9dffb0';

    // Cartao
    var CARD_W = 392;
    var CARD_H = 128;
    var ICON_X = 22;
    var ICON_Y = 16;
    var ICON_BOX = 60;
    var TEXT_X = ICON_X + ICON_BOX + 16;
    var TEXT_R = CARD_W - 18;
    var PILL_ROOM = 92;
    var BAR_X = 18;
    var BAR_Y = CARD_H - 34;
    var BAR_W = CARD_W - 36;
    var BAR_H = 18;
    var GLOW = 24;
    var UNIT_H = 60;        // altura aproximada do personagem acima dos pes

    // Tempo (quadros)
    var ENTER = 16;
    var FILL_FROM = 12;
    var FILL_TO = 42;
    var LEVEL_AT = 46;
    var RESET_AT = LEVEL_AT + 16;
    var EXIT = 18;
    var SKIP_AFTER = 18;
    var RING_TIMES = [2, LEVEL_AT, LEVEL_AT + 10];

    var THEMES = {
        ally: {
            color: UI.ACCENT,
            soft: UI.ACCENT_SOFT,
            tint: 'rgba(79, 216, 255, 0.14)',
            c1: '#2a7fff',
            c2: UI.ACCENT,
            text: '#c8f3ff',
            good: GOOD,
            tag: 'D-TERMINAL · MAESTRIA'
        },
        max: {
            color: UI.GOLD,
            soft: 'rgba(255, 196, 64, 0.45)',
            tint: 'rgba(255, 196, 64, 0.16)',
            c1: '#ff9d2a',
            c2: UI.GOLD,
            text: UI.GOLD_TEXT,
            good: GOOD,
            tag: 'D-TERMINAL · MAESTRIA MÁXIMA'
        },
        enemy: {
            color: UI.POWER,
            soft: 'rgba(255, 122, 122, 0.40)',
            tint: 'rgba(255, 122, 122, 0.14)',
            c1: '#c43a4a',
            c2: UI.POWER,
            text: '#ffd0d0',
            good: UI.POWER,
            tag: 'D-TERMINAL · MAESTRIA DO OPONENTE'
        }
    };

    function clamp01(t) {
        return Math.max(0, Math.min(1, t));
    }

    function ease(t) {
        t = clamp01(t);
        return 1 - Math.pow(1 - t, 3);
    }

    function easeInOut(t) {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function easeOutBack(t) {
        t = clamp01(t);
        var c = 1.70158;
        return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    }

    function rgba(hex, alpha) {
        if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
        var n = parseInt(hex.slice(1), 16);
        return 'rgba(' + (n >> 16 & 255) + ', ' + (n >> 8 & 255) + ', ' + (n & 255) + ', ' + alpha + ')';
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (bitmap.fontSize > min && bitmap.measureTextWidth(text) > maxWidth) bitmap.fontSize--;
    }

    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    function isBattle() {
        return !!($gameSystem && $gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    }

    // A acao no mapa acabou e o SRPG_core vai abrir a janela de EXP.
    function isMapBattleAction() {
        return isBattle() && $gameSystem.useMapBattle && $gameSystem.useMapBattle() &&
            $gameSystem.isSubBattlePhase() === 'invoke_action';
    }

    function levelText(state) {
        return state.maxed ? 'Nv MÁX' : 'Nv ' + state.level;
    }

    //=========================================================================
    // Bitmaps compartilhados (nunca destruidos; poucos e pequenos)
    //=========================================================================

    var _cache = {};

    function cached(key, build) {
        if (!_cache[key]) _cache[key] = build();
        return _cache[key];
    }

    // Halo em volta do cartao (fica atras do painel).
    function glowBitmap(color) {
        return cached('glow' + color, function () {
            var b = new Bitmap(CARD_W + GLOW * 2, CARD_H + GLOW * 2);
            var ctx = b._context;
            ctx.shadowColor = color;
            ctx.shadowBlur = 22;
            UI.fillRoundRect(b, GLOW, GLOW, CARD_W, CARD_H, 14, null, color, 4);
            UI.fillRoundRect(b, GLOW, GLOW, CARD_W, CARD_H, 14, null, color, 4);
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'rgba(0, 0, 0, 0)';
            return b;
        });
    }

    function whiteBitmap(w, h, r, alpha) {
        return cached('white' + w + 'x' + h, function () {
            var b = new Bitmap(w, h);
            UI.fillRoundRect(b, 0, 0, w, h, r, 'rgba(255, 255, 255, ' + alpha + ')', null);
            return b;
        });
    }

    function iconRingBitmap(color) {
        return cached('iconRing' + color, function () {
            var b = new Bitmap(100, 100);
            var ctx = b._context;
            ctx.save();
            ctx.shadowColor = color;
            ctx.shadowBlur = 8;
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(50, 50, 38, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            b._setDirty();
            return b;
        });
    }

    // Anel no chao, embaixo da unidade.
    function groundRingBitmap(color) {
        return cached('groundRing' + color, function () {
            var b = new Bitmap(112, 44);
            var ctx = b._context;
            ctx.save();
            ctx.shadowColor = color;
            ctx.shadowBlur = 6;
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(56, 22, 50, 17, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = rgba(color, 0.5);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(56, 22, 38, 12, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            b._setDirty();
            return b;
        });
    }

    // Feixe vertical: forte embaixo, some em cima e nas laterais.
    function beamBitmap(color) {
        return cached('beam' + color, function () {
            var w = 48;
            var h = 124;
            var b = new Bitmap(w, h);
            var ctx = b._context;
            ctx.save();
            var v = ctx.createLinearGradient(0, 0, 0, h);
            v.addColorStop(0, rgba(color, 0));
            v.addColorStop(0.6, rgba(color, 0.35));
            v.addColorStop(1, rgba(color, 0.7));
            ctx.fillStyle = v;
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'destination-in';
            var side = ctx.createLinearGradient(0, 0, w, 0);
            side.addColorStop(0, 'rgba(0, 0, 0, 0)');
            side.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
            side.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = side;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
            b._setDirty();
            return b;
        });
    }

    // Dados subindo: "0", "1" e quadradinhos.
    var GLYPHS = ['0', '1', 'sq', '1', '0', 'sq', '1'];

    function glyphBitmap(color, kind) {
        return cached('glyph' + color + kind, function () {
            var b;
            if (kind === 'sq') {
                b = new Bitmap(6, 6);
                b.fillRect(1, 1, 4, 4, color);
            } else {
                b = new Bitmap(12, 16);
                b.fontSize = 13;
                b.outlineWidth = 0;
                b.textColor = color;
                b.drawText(kind, 0, 0, 12, 16, 'center');
            }
            return b;
        });
    }

    function drawArrow(bitmap, x, cy, w, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, cy - 5);
        ctx.lineTo(x + w, cy);
        ctx.lineTo(x, cy + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    //=========================================================================
    // O que melhorou com o nivel (formulas do YEP_SkillMasteryLevels)
    //=========================================================================

    function formulaValue(fn, value, level, skill) {
        if (typeof fn !== 'function') return null;
        try {
            var result = Number(fn.call(null, value, level, skill));
            return isFinite(result) ? result : null;
        } catch (e) {
            return null;
        }
    }

    function pushCost(list, label, base, fn, min, from, to, skill) {
        if (!(base > 0)) return;
        var a = formulaValue(fn, base, from, skill);
        var b = formulaValue(fn, base, to, skill);
        if (a === null || b === null) return;
        a = Math.max(Math.floor(a), min || 0);
        b = Math.max(Math.floor(b), min || 0);
        if (a !== b) list.push({ label: 'Custo ' + label, from: String(a), to: String(b) });
    }

    function masteryEffects(skill, from, to) {
        var list = [];
        var type = skill.damage ? skill.damage.type : 0;
        if (type > 0) {
            var a = formulaValue(skill.masteryDamage, 100, from, skill);
            var b = formulaValue(skill.masteryDamage, 100, to, skill);
            if (a !== null && b !== null && Math.round(a) !== Math.round(b)) {
                list.push({
                    label: type === 3 || type === 4 ? 'Cura' : 'Dano',
                    from: Math.round(a) + '%',
                    to: Math.round(b) + '%'
                });
            }
        }
        var P = Yanfly.Param || {};
        pushCost(list, TextManager.mpA, skill.mpCost, skill.masteryMpCost, P.SMLminMpCost, from, to, skill);
        pushCost(list, TextManager.tpA, skill.tpCost, skill.masteryTpCost, P.SMLminTpCost, from, to, skill);
        return list;
    }

    //=========================================================================
    // Fila de subidas (preenchida no fim da acao)
    //=========================================================================

    function queue() {
        if (!$gameTemp._dtMasteryQueue) $gameTemp._dtMasteryQueue = [];
        return $gameTemp._dtMasteryQueue;
    }

    function nextEntry() {
        var list = queue();
        while (list.length > 0) {
            var entry = list.shift();
            if (entry && entry.battler && $dataSkills[entry.skillId]) return entry;
        }
        return null;
    }

    function eventIdOf(battler) {
        if (!$gameMap || !$gameSystem.EventToUnit) return 0;
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) {
            var event = events[i];
            if (event.isErased()) continue;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (unit && unit[1] === battler) return event.eventId();
        }
        return 0;
    }

    function usageMaxFor(battler, skill, level) {
        try {
            return Number(skill.masteryFormula.call(battler, level + 1, skill)) || 0;
        } catch (e) {
            return 0;
        }
    }

    function makeEntry(battler, skillId, from, to) {
        return {
            battler: battler,
            skillId: skillId,
            enemy: battler.isEnemy(),
            eventId: eventIdOf(battler),
            from: from,
            to: to
        };
    }

    // Antes do YEP contar o uso: nivel e progresso de cada habilidade usada.
    function masterySnapshot(battler) {
        var used = battler._actionMastery;
        if (!used || used.length === 0 || !isBattle()) return null;
        var snap = {};
        used.forEach(function (skillId) {
            if (snap[skillId] || !$dataSkills[skillId] || battler.isMaxedSkillMasteryLevel(skillId)) return;
            snap[skillId] = {
                level: battler.skillMasteryLevel(skillId),
                uses: battler.skillMasteryUses(skillId),
                max: battler.skillMasteryUsageMax(skillId)
            };
        });
        return snap;
    }

    function collectLevelUps(battler, snap) {
        if (battler.isEnemy() && !_showEnemies) return;
        Object.keys(snap).forEach(function (key) {
            var skillId = Number(key);
            var level = battler.skillMasteryLevel(skillId);
            if (level <= snap[key].level) return;
            var maxed = battler.isMaxedSkillMasteryLevel(skillId);
            queue().push(makeEntry(battler, skillId, snap[key], {
                level: level,
                uses: maxed ? 0 : battler.skillMasteryUses(skillId),
                max: maxed ? 0 : battler.skillMasteryUsageMax(skillId),
                maxed: maxed
            }));
        });
    }

    // O YEP_SkillMasteryLevels conta os usos aqui (so no SRPG).
    var _Game_Battler_onAllActionsEnd = Game_Battler.prototype.onAllActionsEnd;
    Game_Battler.prototype.onAllActionsEnd = function () {
        var snap = null;
        try {
            snap = masterySnapshot(this);
        } catch (e) {
            snap = null;
        }
        _Game_Battler_onAllActionsEnd.call(this);
        if (!snap) return;
        try {
            collectLevelUps(this, snap);
        } catch (e) {
            console.error('DT_SkillMasteryUp:', e);
        }
    };

    if (Game_System.prototype.endSRPG) {
        var _Game_System_endSRPG = Game_System.prototype.endSRPG;
        Game_System.prototype.endSRPG = function () {
            if ($gameTemp) $gameTemp._dtMasteryQueue = [];
            _Game_System_endSRPG.apply(this, arguments);
        };
    }

    //=========================================================================
    // Sprite_DTMasteryUp — cartao + efeito na unidade
    //=========================================================================

    function Sprite_DTMasteryUp() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTMasteryUp.prototype = Object.create(Sprite.prototype);
    Sprite_DTMasteryUp.prototype.constructor = Sprite_DTMasteryUp;

    // Aliado na cor do personagem (DT_CharacterColors); sem grupo, ciano.
    function allyTheme(battler) {
        var t = UI.themeFor ? UI.themeFor(battler) : null;
        if (!t || t === UI.baseTheme) return THEMES.ally;
        return {
            color: t.color,
            soft: t.soft,
            tint: 'rgba(' + t.rgb + ', 0.14)',
            c1: t.deep,
            c2: t.color,
            text: t.light,
            good: GOOD,
            tag: THEMES.ally.tag
        };
    }

    Sprite_DTMasteryUp.prototype.initialize = function (entry) {
        Sprite.prototype.initialize.call(this);
        this._entry = entry;
        this._skill = $dataSkills[entry.skillId];
        this._theme = entry.enemy ? THEMES.enemy : allyTheme(entry.battler);
        // DT_SkillInfo (se ligado) conhece tambem os bonus do <DT Mastery>.
        this._effects = window.DTSkillInfo ?
            window.DTSkillInfo.levelChanges(entry.battler, this._skill, entry.from.level, entry.to.level) :
            masteryEffects(this._skill, entry.from.level, entry.to.level);
        this._frame = 0;
        this._leveled = false;
        this._finished = false;
        this._disposed = false;
        this._exitAt = _duration - EXIT;
        this._bitmaps = [];
        this._barKey = '';
        var event = entry.eventId ? $gameMap.event(entry.eventId) : null;
        this._event = event && !event.isErased() ? event : null;
        this.createCard();
        this.createUnitFx();
        this.placeCard();
        this.alpha = 0;
    };

    Sprite_DTMasteryUp.prototype.ownBitmap = function (w, h) {
        var bitmap = new Bitmap(w, h);
        this._bitmaps.push(bitmap);
        return bitmap;
    };

    // Filhos posicionados em coordenadas do cartao; o corpo tem a origem no
    // centro para o "pulo" na subida.
    Sprite_DTMasteryUp.prototype.addPart = function (sprite, x, y) {
        sprite.x = x - CARD_W / 2;
        sprite.y = y - CARD_H / 2;
        this._body.addChild(sprite);
        return sprite;
    };

    Sprite_DTMasteryUp.prototype.createCard = function () {
        var body = new Sprite();
        body.x = CARD_W / 2;
        body.y = CARD_H / 2;
        this._body = body;
        this.addChild(body);

        this._glow = this.addPart(new Sprite(glowBitmap(this._theme.color)), -GLOW, -GLOW);
        this._glow.blendMode = Graphics.BLEND_ADD;
        this._glow.opacity = 0;

        this._panel = this.addPart(new Sprite(this.ownBitmap(CARD_W, CARD_H)), 0, 0);

        this._effectsSprite = this.addPart(new Sprite(this.ownBitmap(TEXT_R - TEXT_X, 22)), TEXT_X, 59);
        this._effectsSprite.opacity = 0;

        this._bar = this.addPart(new Sprite(this.ownBitmap(BAR_W, BAR_H)), BAR_X, BAR_Y);
        this._barFlash = this.addPart(new Sprite(whiteBitmap(BAR_W, BAR_H, 4, 0.85)), BAR_X, BAR_Y);
        this._barFlash.blendMode = Graphics.BLEND_ADD;
        this._barFlash.opacity = 0;

        this._pill = this.addPart(new Sprite(this.ownBitmap(110, 30)), 0, 44);
        this._pill.anchor.x = 0.5;
        this._pill.anchor.y = 0.5;

        this._iconRing = this.addPart(new Sprite(iconRingBitmap(this._theme.color)),
            ICON_X + ICON_BOX / 2, ICON_Y + ICON_BOX / 2);
        this._iconRing.anchor.x = 0.5;
        this._iconRing.anchor.y = 0.5;
        this._iconRing.blendMode = Graphics.BLEND_ADD;
        this._iconRing.opacity = 0;

        this._flash = this.addPart(new Sprite(whiteBitmap(CARD_W, CARD_H, 14, 0.55)), 0, 0);
        this._flash.blendMode = Graphics.BLEND_ADD;
        this._flash.opacity = 0;

        this.drawEffects();
        this.drawPanel();
        this.drawPill(this._entry.from);
    };

    Sprite_DTMasteryUp.prototype.drawPanel = function () {
        if (this._disposed) return;
        var b = this._panel.bitmap;
        var t = this._theme;
        var skill = this._skill;
        b.clear();
        UI.fillRoundRect(b, 2, 2, CARD_W - 4, CARD_H - 4, 14, PANEL_BG, t.soft, 2);
        UI.drawCorners(b, 7, 7, CARD_W - 14, CARD_H - 14, 12, t.color);

        // Icone da habilidade numa moldura tingida.
        UI.fillRoundRect(b, ICON_X, ICON_Y, ICON_BOX, ICON_BOX, 12, t.tint, t.soft, 1.5);
        var iconSet = ImageManager.loadSystem('IconSet');
        if (iconSet.isReady()) {
            UI.drawIconScaled(b, skill.iconIndex, ICON_X + 10, ICON_Y + 10, ICON_BOX - 20);
        } else if (!this._waitingIcons) {
            this._waitingIcons = true;
            iconSet.addLoadListener(this.drawPanel.bind(this));
        }

        var tw = TEXT_R - TEXT_X;
        fitFont(b, t.tag, tw, 12, 10);
        b.textColor = t.color;
        b.drawText(t.tag, TEXT_X, 12, tw, 18);

        // Alguns nomes do banco terminam com TAB ("Holy Shoot\t").
        var skillName = String(skill.name).trim();
        var nameW = tw - PILL_ROOM;
        fitFont(b, skillName, nameW, 22, 14);
        b.textColor = '#ffffff';
        b.drawText(skillName, TEXT_X, 29, nameW, 30);

        var unitW = tw - (this._effectsW > 0 ? this._effectsW + 12 : 0);
        var unitName = String(this._entry.battler.name()).trim();
        fitFont(b, unitName, unitW, 14, 11);
        b.textColor = UI.MUTED;
        b.drawText(unitName, TEXT_X, 60, unitW, 20);

        b.fillRect(BAR_X, BAR_Y - 10, BAR_W, 1, 'rgba(255, 255, 255, 0.08)');
    };

    // Selo do nivel, alinhado a direita na linha do nome.
    Sprite_DTMasteryUp.prototype.drawPill = function (state) {
        var b = this._pill.bitmap;
        var t = this._theme;
        var text = levelText(state);
        b.clear();
        b.fontSize = 14;
        var w = Math.min(b.width - 2, Math.ceil(b.measureTextWidth(text)) + 24);
        var x = Math.floor((b.width - w) / 2);
        UI.fillRoundRect(b, x, 2, w, 26, 13, rgba(t.color, 0.22), t.color, 1.5);
        b.textColor = '#ffffff';
        b.drawText(text, x, 2, w, 26, 'center');
        this._pill.x = TEXT_R - w / 2 - CARD_W / 2;
    };

    // "Dano 120% > 140%" (ate dois efeitos), alinhado a direita da linha da
    // unidade. Aparece na subida.
    Sprite_DTMasteryUp.prototype.drawEffects = function () {
        var b = this._effectsSprite.bitmap;
        var t = this._theme;
        b.clear();
        this._effectsW = 0;
        var parts = null;
        for (var count = Math.min(2, this._effects.length); count > 0; count--) {
            parts = effectParts(b, this._effects.slice(0, count), t);
            if (parts.width <= b.width - 60) break;
        }
        if (!parts || parts.list.length === 0) return;
        var x = b.width - parts.width;
        parts.list.forEach(function (p) {
            if (p.arrow) {
                drawArrow(b, x, 11, p.w, t.good);
            } else {
                b.fontSize = p.size;
                b.textColor = p.color;
                b.drawText(p.text, x, 0, p.w + 4, 22);
            }
            x += p.w + p.gap;
        });
        this._effectsW = parts.width;
    };

    function effectParts(bitmap, effects, theme) {
        var list = [];
        effects.forEach(function (eff, i) {
            if (i > 0) list.push({ text: '·', size: 13, color: UI.MUTED, gap: 6 });
            list.push({ text: eff.label, size: 13, color: UI.MUTED, gap: 5 });
            list.push({ text: eff.from, size: 13, color: '#ffffff', gap: 4 });
            list.push({ arrow: true, w: 8, gap: 4 });
            list.push({ text: eff.to, size: 15, color: theme.good, gap: 0 });
        });
        var width = 0;
        list.forEach(function (p) {
            if (!p.arrow) {
                bitmap.fontSize = p.size;
                p.w = Math.ceil(bitmap.measureTextWidth(p.text));
            }
            width += p.w + p.gap;
        });
        return { list: list, width: width };
    }

    Sprite_DTMasteryUp.prototype.drawBar = function (rate, value) {
        var t = this._theme;
        var key = rate.toFixed(3) + '|' + value + '|' + t.color;
        if (key === this._barKey) return;
        this._barKey = key;
        var b = this._bar.bitmap;
        b.clear();
        UI.drawValueGauge(b, 0, 0, BAR_W, BAR_H, {
            label: 'MAESTRIA',
            value: value,
            rate: rate,
            c1: t.c1,
            c2: t.c2,
            tint: t.text
        });
    };

    // Agente/Digimon chegando ao nivel maximo: o cartao vira dourado.
    Sprite_DTMasteryUp.prototype.setTheme = function (theme) {
        this._theme = theme;
        this._glow.bitmap = glowBitmap(theme.color);
        this._iconRing.bitmap = iconRingBitmap(theme.color);
        this.drawEffects();
        this.drawPanel();
        this.setFxColor(theme.color);
    };

    //-------------------------------------------------------------------------
    // Efeito na unidade: anel no chao (abaixo do personagem) e feixe com dados
    // subindo (acima), dentro do tilemap para acompanhar o mapa.
    //-------------------------------------------------------------------------

    Sprite_DTMasteryUp.prototype.createUnitFx = function () {
        var scene = SceneManager._scene;
        var tilemap = scene && scene._spriteset ? scene._spriteset._tilemap : null;
        if (!this._event || !tilemap) return;
        var color = this._theme.color;

        var ground = new Sprite();
        ground.z = 1;
        this._rings = RING_TIMES.map(function () {
            var ring = new Sprite(groundRingBitmap(color));
            ring.anchor.x = 0.5;
            ring.anchor.y = 0.5;
            ring.blendMode = Graphics.BLEND_ADD;
            ring.opacity = 0;
            ground.addChild(ring);
            return ring;
        });

        var air = new Sprite();
        air.z = 8;
        this._beam = new Sprite(beamBitmap(color));
        this._beam.anchor.x = 0.5;
        this._beam.anchor.y = 1;
        this._beam.blendMode = Graphics.BLEND_ADD;
        this._beam.opacity = 0;
        air.addChild(this._beam);

        this._particles = [];
        for (var i = 0; i < 26; i++) {
            var burst = i >= 14;
            var kind = GLYPHS[i % GLYPHS.length];
            var p = new Sprite(glyphBitmap(color, kind));
            p.anchor.x = 0.5;
            p.anchor.y = 0.5;
            p.blendMode = Graphics.BLEND_ADD;
            p.opacity = 0;
            p._dtKind = kind;
            p._dtData = {
                delay: burst ? LEVEL_AT + Math.randomInt(8) : Math.randomInt(LEVEL_AT),
                life: burst ? 28 + Math.randomInt(16) : 40 + Math.randomInt(28),
                x: (Math.random() * 2 - 1) * (burst ? 30 : 18),
                y: -4 - Math.randomInt(10),
                vy: burst ? 1.8 + Math.random() * 1.4 : 0.7 + Math.random() * 0.8,
                phase: Math.random() * 10
            };
            air.addChild(p);
            this._particles.push(p);
        }

        tilemap.addChild(ground);
        tilemap.addChild(air);
        this._fxGround = ground;
        this._fxAir = air;
    };

    Sprite_DTMasteryUp.prototype.setFxColor = function (color) {
        if (!this._fxAir) return;
        this._rings.forEach(function (ring) {
            ring.bitmap = groundRingBitmap(color);
        });
        this._beam.bitmap = beamBitmap(color);
        this._particles.forEach(function (p) {
            p.bitmap = glyphBitmap(color, p._dtKind);
        });
    };

    Sprite_DTMasteryUp.prototype.updateUnitFx = function (f, fade) {
        if (!this._fxAir) return;
        var event = this._event;
        var x = event.screenX();
        var y = event.screenY();
        this._fxGround.x = this._fxAir.x = x;
        this._fxGround.y = y - 6;
        this._fxAir.y = y - 2;
        this._fxGround.alpha = this._fxAir.alpha = 1 - fade;

        this._rings.forEach(function (ring, i) {
            var k = (f - RING_TIMES[i]) / 36;
            if (k < 0 || k > 1) {
                ring.opacity = 0;
                return;
            }
            ring.scale.x = ring.scale.y = 0.35 + 1.15 * ease(k);
            ring.opacity = 230 * (1 - k);
        });

        var beam = this._beam;
        if (f < LEVEL_AT) {
            var e = ease(f / ENTER);
            beam.opacity = (150 + 30 * Math.sin(f / 4)) * e;
            beam.scale.x = 0.5 + 0.5 * e;
            beam.scale.y = 1;
        } else {
            var k = (f - LEVEL_AT) / 40;
            beam.opacity = k < 1 ? 255 * (1 - k) : 0;
            beam.scale.x = 1.5 - 0.9 * ease(k);
            beam.scale.y = 1 + 0.25 * (1 - clamp01(k));
        }

        this._particles.forEach(function (p) {
            var d = p._dtData;
            var t = f - d.delay;
            if (t < 0 || t > d.life) {
                p.opacity = 0;
                return;
            }
            p.x = d.x + Math.sin((t + d.phase) / 7) * 2;
            p.y = d.y - t * d.vy;
            p.opacity = 255 * Math.min(1, t / 6) * Math.min(1, (d.life - t) / 14);
        });
    };

    //-------------------------------------------------------------------------
    // Posicao: em cima da unidade (ou embaixo, se nao couber)
    //-------------------------------------------------------------------------

    Sprite_DTMasteryUp.prototype.unitScreenPoint = function () {
        var event = this._event;
        if (!event) return null;
        var s = $gameScreen.zoomScale();
        return {
            x: event.screenX() * s - $gameScreen.zoomX() * (s - 1),
            y: event.screenY() * s - $gameScreen.zoomY() * (s - 1)
        };
    };

    Sprite_DTMasteryUp.prototype.placeCard = function () {
        var gw = Graphics.boxWidth;
        var gh = Graphics.boxHeight;
        var p = this.unitScreenPoint();
        var x = (gw - CARD_W) / 2;
        var y = (gh - CARD_H) / 2;
        if (p) {
            if (this._below === undefined) this._below = p.y - UNIT_H - CARD_H < 12;
            x = p.x - CARD_W / 2;
            y = this._below ? p.y + 14 : p.y - UNIT_H - CARD_H;
        }
        this._baseX = Math.round(Math.max(12, Math.min(gw - CARD_W - 12, x)));
        this._baseY = Math.round(Math.max(12, Math.min(gh - CARD_H - 12, y)));
    };

    //-------------------------------------------------------------------------
    // Linha do tempo
    //-------------------------------------------------------------------------

    Sprite_DTMasteryUp.prototype.update = function () {
        Sprite.prototype.update.call(this);
        if (this._finished || this._disposed) return;
        this._frame++;
        if (this._frame > SKIP_AFTER && this.isSkipTriggered()) this.skip();
        var f = this._frame;
        if (!this._leveled && f >= LEVEL_AT) this.levelUp();
        var fade = f > this._exitAt ? ease((f - this._exitAt) / EXIT) : 0;
        this.placeCard();
        this.updateCard(f, fade);
        this.updateBar(f);
        this.updateUnitFx(f, fade);
        if (f >= this._exitAt + EXIT) this._finished = true;
    };

    Sprite_DTMasteryUp.prototype.isSkipTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') ||
            TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    // Adianta: se ainda nao subiu, sobe agora; depois sai logo.
    Sprite_DTMasteryUp.prototype.skip = function () {
        if (this._frame < LEVEL_AT) this._frame = LEVEL_AT;
        this._exitAt = Math.min(this._exitAt, this._frame + 20);
    };

    Sprite_DTMasteryUp.prototype.levelUp = function () {
        this._leveled = true;
        if (this._entry.to.maxed && !this._entry.enemy) this.setTheme(THEMES.max);
        this.drawPill(this._entry.to);
        if (_levelUpSe) AudioManager.playSe({ name: _levelUpSe, volume: 90, pitch: 100, pan: 0 });
    };

    Sprite_DTMasteryUp.prototype.updateCard = function (f, fade) {
        var enter = ease(f / ENTER);
        this.alpha = enter * (1 - fade);
        this.x = this._baseX;
        this.y = this._baseY + Math.round(14 * (1 - enter) - 10 * fade);

        var since = f - LEVEL_AT;
        var pop = this._leveled && since < 14 ? Math.sin(since / 14 * Math.PI) * 0.045 : 0;
        this._body.scale.x = this._body.scale.y = 0.96 + 0.04 * enter + pop;

        if (!this._leveled) {
            this._glow.opacity = (30 + 20 * Math.sin(f / 6)) * enter;
            return;
        }
        // Subida: halo forte que assenta pulsando, flash, anel no icone,
        // selo crescendo e os efeitos deslizando para o lugar.
        var g = since / 30;
        this._glow.opacity = g < 1 ? 255 * (1 - g) + 70 * g : 70 + 40 * Math.sin(f / 9);
        this._flash.opacity = Math.max(0, 210 * (1 - since / 18));
        var r = since / 28;
        this._iconRing.opacity = r < 1 ? 255 * (1 - r) : 0;
        this._iconRing.scale.x = this._iconRing.scale.y = 0.7 + 1.5 * ease(r);
        var pk = since / 16;
        this._pill.scale.x = this._pill.scale.y = pk < 1 ? 1.7 - 0.7 * easeOutBack(pk) : 1;
        var ek = ease((since - 6) / 14);
        this._effectsSprite.opacity = 255 * ek;
        this._effectsSprite.x = TEXT_X - CARD_W / 2 + Math.round(10 * (1 - ek));
    };

    // Barra: enche ate o fim, pisca na subida e recomeca no novo nivel.
    Sprite_DTMasteryUp.prototype.updateBar = function (f) {
        var e = this._entry;
        if (f < RESET_AT) {
            var k = this._leveled ? 1 : easeInOut((f - FILL_FROM) / (FILL_TO - FILL_FROM));
            var max = Math.max(1, e.from.max);
            var uses = e.from.uses + (max - e.from.uses) * k;
            this.drawBar(uses / max, Math.round(uses) + '/' + max + ' usos');
            this._bar.opacity = 255;
        } else {
            if (e.to.maxed) {
                this.drawBar(1, 'MÁX');
            } else {
                var toMax = Math.max(1, e.to.max);
                this.drawBar(e.to.uses / toMax, e.to.uses + '/' + toMax + ' usos');
            }
            this._bar.opacity = 255 * ease((f - RESET_AT) / 10);
        }
        this._barFlash.opacity = this._leveled ? Math.max(0, 230 * (1 - (f - LEVEL_AT) / 16)) : 0;
    };

    Sprite_DTMasteryUp.prototype.isFinished = function () {
        return this._finished;
    };

    // Chamado com o cartao ja fora da cena: tira o efeito do tilemap e so
    // depois destroi os bitmaps proprios.
    Sprite_DTMasteryUp.prototype.dispose = function () {
        if (this._disposed) return;
        this._disposed = true;
        [this._fxGround, this._fxAir].forEach(function (fx) {
            if (fx && fx.parent) fx.parent.removeChild(fx);
        });
        this._bitmaps.forEach(destroyBitmap);
        this._bitmaps = [];
    };

    //=========================================================================
    // Scene_Map — toca a fila e segura a janela de EXP
    //=========================================================================

    Scene_Map.prototype.dtMasteryBusy = function () {
        return !!this._dtMasteryCard || queue().length > 0;
    };

    // O SRPG_core chama isto no mesmo quadro em que a maestria sobe. Com
    // cartao na fila, devolve "mostrando resultado" e a acao fica parada
    // (waitingForSkill) ate a animacao acabar.
    var _Scene_Map_processSrpgVictory = Scene_Map.prototype.processSrpgVictory;
    if (_Scene_Map_processSrpgVictory) {
        Scene_Map.prototype.processSrpgVictory = function () {
            if (!this._dtMasteryHold && this.dtMasteryBusy() && isMapBattleAction()) {
                this._dtMasteryHold = true;
                return true;
            }
            return _Scene_Map_processSrpgVictory.call(this);
        };
    }

    var _Scene_Map_waitingForSkill = Scene_Map.prototype.waitingForSkill;
    if (_Scene_Map_waitingForSkill) {
        Scene_Map.prototype.waitingForSkill = function () {
            if (this._dtMasteryHold) return true;
            return _Scene_Map_waitingForSkill.call(this);
        };
    }

    // Mesmo final do SRPG_core (Scene_Map.update da batalha no mapa).
    Scene_Map.prototype.dtResumeSrpgVictory = function () {
        if (!_Scene_Map_processSrpgVictory || !isMapBattleAction()) return;
        var shown = false;
        try {
            shown = _Scene_Map_processSrpgVictory.call(this);
        } finally {
            if (!shown) $gameSystem.setSubBattlePhase('after_battle');
        }
    };

    Scene_Map.prototype.dtUpdateMasteryUp = function () {
        if (this._dtMasteryCard && this._dtMasteryCard.isFinished()) this.dtDisposeMasteryCard();
        if (this._dtMasteryCard) return;
        var entry = nextEntry();
        if (entry) {
            this._dtMasteryCard = new Sprite_DTMasteryUp(entry);
            this.addChild(this._dtMasteryCard);
        } else if (this._dtMasteryHold) {
            this._dtMasteryHold = false;
            this.dtResumeSrpgVictory();
        }
    };

    Scene_Map.prototype.dtDisposeMasteryCard = function () {
        var card = this._dtMasteryCard;
        if (!card) return;
        this._dtMasteryCard = null;
        if (card.parent) card.parent.removeChild(card);
        card.dispose();
    };

    // Erro na animacao nunca pode travar a batalha: descarta e segue.
    Scene_Map.prototype.dtAbortMasteryUp = function () {
        if ($gameTemp) $gameTemp._dtMasteryQueue = [];
        try {
            this.dtDisposeMasteryCard();
        } catch (e) {
            this._dtMasteryCard = null;
        }
        if (this._dtMasteryHold) {
            this._dtMasteryHold = false;
            try {
                this.dtResumeSrpgVictory();
            } catch (e) {
                console.error('DT_SkillMasteryUp:', e);
            }
        }
    };

    // Os cartoes terminados saem aqui, fora do updateChildren da cena (tirar
    // um filho durante aquele forEach pularia o update do proximo).
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        try {
            this.dtUpdateMasteryUp();
        } catch (e) {
            console.error('DT_SkillMasteryUp: animacao interrompida.', e);
            this.dtAbortMasteryUp();
        }
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        this.dtDisposeMasteryCard();
        _Scene_Map_terminate.call(this);
    };

    //=========================================================================
    // Teste pelo console
    //=========================================================================

    window.DTMasteryUp = {
        // Mostra o cartao sem mudar a maestria.
        preview: function (battler, skillId, toLevel) {
            if (typeof battler === 'number') battler = $gameActors.actor(battler);
            var skill = $dataSkills[skillId];
            if (!battler || !skill || !(skill.masteryMaxLevel > 0)) return false;
            var from = Math.min(battler.skillMasteryLevel(skillId), skill.masteryMaxLevel - 1);
            var to = Math.max(from + 1, Math.min(skill.masteryMaxLevel, toLevel === undefined ? from + 1 : toLevel));
            var maxed = to >= skill.masteryMaxLevel;
            var fromMax = usageMaxFor(battler, skill, from);
            queue().push(makeEntry(battler, skillId, {
                level: from,
                uses: Math.max(0, Math.round(fromMax * 0.6)),
                max: fromMax
            }, {
                level: to,
                uses: 0,
                max: maxed ? 0 : usageMaxFor(battler, skill, to),
                maxed: maxed
            }));
            return true;
        },
        isBusy: function () {
            var scene = SceneManager._scene;
            return !!(scene && scene._dtMasteryCard) || queue().length > 0;
        }
    };
})();
