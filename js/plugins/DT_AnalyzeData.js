//=============================================================================
// DT_AnalyzeData.js
//=============================================================================

/*:
 * @plugindesc v1.0 Habilidade "Analisar Dados" (Licht): chance de ganhar a
 * carta do inimigo alvo. Comando proprio na janela de acoes do mapa.
 * @author Walter
 *
 * @param Base Chance
 * @text Chance normal (%)
 * @type number
 * @min 0
 * @max 100
 * @default 25
 *
 * @param Low HP Chance
 * @text Chance com HP baixo (%)
 * @type number
 * @min 0
 * @max 100
 * @default 50
 *
 * @param Low HP Rate
 * @text HP baixo = ate (%)
 * @desc O alvo com HP nesta porcentagem ou menos usa a chance com HP baixo.
 * @type number
 * @min 1
 * @max 100
 * @default 50
 *
 * @param Success SE
 * @text Som ao ganhar a carta
 * @type file
 * @dir audio/se
 * @default Digivice Beep full
 *
 * @param Fail SE
 * @text Som quando falha
 * @type file
 * @dir audio/se
 * @default Buzzer1
 *
 * @param Once Per Battle
 * @text Uma vez por batalha
 * @type select
 * @option Depois de usar (ganhando ou nao)
 * @value use
 * @option Depois de ganhar uma carta
 * @value card
 * @option Sem limite
 * @value off
 * @desc Quando a habilidade fica desativada ate a proxima batalha.
 * @default use
 *
 * @param Toast
 * @text Aviso no canto
 * @type boolean
 * @desc Aviso do D-Terminal (canto inferior direito) quando ganha a carta.
 * @default true
 *
 * @help
 * ============================================================================
 * Analisar Dados
 * ============================================================================
 *
 * Habilidade com a tag abaixo, usada num inimigo do mapa de batalha:
 *
 *   <DT Analisar Dados>
 *
 * Se acertar, sorteia a chance normal (25%) ou, com o alvo em 50% de HP ou
 * menos, a chance com HP baixo (50%). Ganhou: a carta do inimigo vai para o
 * inventario (aviso sobre o alvo e no canto). Falhou: aviso "FALHOU".
 *
 * Carta do inimigo: a carta (item com <cardCost>) com o mesmo nome do
 * inimigo, ignorando maiusculas, acentos, espacos e letras repetidas (a
 * mesma regra do Criador do Banco de Dados). Para escolher outra carta, ou
 * quando o nome nao bate, na nota do inimigo:
 *
 *   <DT Analisar Carta: 1503>
 *
 * Em quem funciona (nota do inimigo; o Criador do Banco de Dados tem a
 * opcao na aba Digipedia do inimigo):
 *
 *   <DT Analisar Dados: sim>   funciona (mesmo sendo chefe)
 *   <DT Analisar Dados: nao>   nao funciona
 *   sem a tag                  funciona, menos em chefes (<boss>)
 *
 * Inimigo bloqueado mostra "SEM DADOS"; sem carta, "SEM CARTA". Nos dois
 * casos a habilidade e gasta normalmente.
 *
 * Uma vez por batalha: depois de usada (parametro "Uma vez por batalha"),
 * a habilidade fica cinza na janela de acoes daquela unidade ate a proxima
 * batalha SRPG. Vale tambem para a IA e sobrevive a salvar/carregar.
 *
 * ============================================================================
 * Comando na janela de acoes
 * ============================================================================
 *
 * O BOB_BattleCommandList ja aceita "Skill:ID" no <Battle Commands> da
 * classe (o comando so aparece quando a unidade aprendeu a habilidade), mas
 * a janela de acoes do mapa SRPG nao tinha o que fazer com ele. Este plugin
 * liga o comando: escolher abre a selecao de alvo, como o Ataque.
 *
 * Fica abaixo do Digimon_Popups, DT_UnitOverlay, DT_DTerminal, DT_BattleLog e
 * BOB_BattleCommandList.
 */

var DTAnalyzeData = DTAnalyzeData || {};

(function ($) {
    'use strict';

    var params = PluginManager.parameters('DT_AnalyzeData');
    $.baseChance = Number(params['Base Chance'] || 25);
    $.lowChance = Number(params['Low HP Chance'] || 50);
    $.lowRate = Number(params['Low HP Rate'] || 50) / 100;
    var _successSe = String(params['Success SE'] || '');
    var _failSe = String(params['Fail SE'] || '');
    var _toast = String(params['Toast'] || 'true') === 'true';
    var _oncePerBattle = String(params['Once Per Battle'] || 'use');

    var COLOR_OK = '#4fd8ff';
    var COLOR_FAIL = '#9aa7b8';
    var PANEL_BG = 'rgba(8, 16, 34, 0.92)';

    //=========================================================================
    // Regras
    //=========================================================================

    $.isAnalyzeSkill = function (item) {
        return !!(item && DataManager.isSkill(item) && item.meta && item.meta['DT Analisar Dados']);
    };

    // Mesma normalizacao do Criador (U.normName): sem acento, so letras e
    // numeros, letras repetidas viram uma.
    $.normName = function (text) {
        var s = String(text || '').toLowerCase();
        if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
        return s.replace(/[^a-z0-9]/g, '').replace(/(.)\1+/g, '$1');
    };

    function isCard(item) {
        return !!(item && item.meta && item.meta.cardCost !== undefined);
    }

    // true/false pela tag; sem tag, funciona menos em chefe.
    $.worksOn = function (enemy) {
        if (!enemy) return false;
        var raw = enemy.meta['DT Analisar Dados'];
        if (typeof raw === 'string') {
            var v = $.normName(raw);
            if (/^(nao|no|false|0|off)$/.test(v)) return false;
            if (/^(sim|yes|true|1|on)$/.test(v)) return true;
        }
        return !enemy.meta.boss;
    };

    $.cardIdFor = function (enemy) {
        if (!enemy) return 0;
        var raw = enemy.meta['DT Analisar Carta'];
        if (raw !== undefined && raw !== true) {
            var id = parseInt(raw, 10);
            return isCard($dataItems[id]) ? id : 0;
        }
        var key = $.normName(enemy.name);
        if (!key) return 0;
        for (var i = 1; i < $dataItems.length; i++) {
            var item = $dataItems[i];
            if (isCard(item) && $.normName(item.name) === key) return i;
        }
        return 0;
    };

    // Chance em 0..1 (0 = nao pode ser analisado). Usada tambem no <aiTarget>.
    $.chanceFor = function (target) {
        if (!target || !target.isEnemy || !target.isEnemy()) return 0;
        var enemy = target.enemy();
        if (!$.worksOn(enemy) || !$.cardIdFor(enemy)) return 0;
        return (target.hpRate() <= $.lowRate ? $.lowChance : $.baseChance) / 100;
    };

    Game_BattlerBase.prototype.dtAnalyzeChance = function () {
        return $.chanceFor(this);
    };

    // Resumo para as janelas: { kind: 'card' | 'nodata' | 'nocard', card,
    // chance (0..1), lowHp }.
    $.infoFor = function (target) {
        if (!target || !target.isEnemy || !target.isEnemy()) return null;
        var enemy = target.enemy();
        if (!$.worksOn(enemy)) return { kind: 'nodata', card: null, chance: 0, lowHp: false };
        var cardId = $.cardIdFor(enemy);
        if (!cardId) return { kind: 'nocard', card: null, chance: 0, lowHp: false };
        return { kind: 'card', card: $dataItems[cardId], chance: $.chanceFor(target), lowHp: target.hpRate() <= $.lowRate };
    };

    // Alguem do grupo ja aprendeu a habilidade (sem isso a HUD nao mostra
    // nada: nao adianta a informacao antes do Licht ter a habilidade).
    $.partyKnows = function () {
        return $gameParty.allMembers().some(function (actor) {
            return actor.skills().some($.isAnalyzeSkill);
        });
    };

    //=========================================================================
    // Efeito: sorteio depois do acerto. O aviso fica guardado no alvo e entra
    // na fila de popups junto com o resto do resultado (startDamagePopup).
    //=========================================================================

    function playSe(name) {
        if (name) AudioManager.playSe({ name: name, volume: 90, pitch: 100, pan: 0 });
    }

    function logText(text) {
        if (window.DTBattleLog && DTBattleLog.isActive && DTBattleLog.isActive()) DTBattleLog.add(text);
    }

    $.run = function (subject, target, skill) {
        var enemy = target.enemy();
        var cardId = $.cardIdFor(enemy);
        var name = subject && subject.name ? subject.name() : '';
        if (!$.worksOn(enemy) || !cardId) {
            var why = $.worksOn(enemy) ? 'SEM CARTA' : 'SEM DADOS';
            target._dtAnalyzePopup = { text: why, color: COLOR_FAIL, icon: 0 };
            playSe(_failSe);
            logText(name + ' analisou ' + target.name() + ': ' + (cardId ? 'dados protegidos.' : 'nenhuma carta.'));
            return false;
        }
        var chance = $.chanceFor(target);
        if (Math.random() >= chance) {
            target._dtAnalyzePopup = { text: 'FALHOU', color: COLOR_FAIL, icon: 0 };
            playSe(_failSe);
            logText(name + ' analisou ' + target.name() + ': falhou (' + Math.round(chance * 100) + '%).');
            return false;
        }
        var card = $dataItems[cardId];
        $gameParty.gainItem(card, 1);
        target._dtAnalyzePopup = { text: card.name, color: COLOR_OK, icon: card.iconIndex, big: true };
        playSe(_successSe);
        logText(name + ' analisou ' + target.name() + ': carta ' + card.name + '!');
        if (_toast && window.DTUI && DTUI.pushToast) {
            DTUI.pushToast({
                appIcon: skill ? skill.iconIndex : card.iconIndex,
                appName: skill ? skill.name : 'Analisar Dados',
                icon: card.iconIndex,
                title: 'Carta obtida',
                name: card.name,
                text: 'Dados de ' + target.name() + ' copiados.'
            });
        }
        return true;
    };

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply.call(this, target);
        var item = this.item();
        if (!$.isAnalyzeSkill(item) || !$gameSystem.isSRPGMode()) return;
        if (!target || !target.isEnemy || !target.isEnemy()) return;
        var subject = this.subject();
        var got = target.result().isHit() && $.run(subject, target, item);
        if (_oncePerBattle === 'use' || (_oncePerBattle === 'card' && got)) $.lock(subject);
    };

    //=========================================================================
    // Uma vez por batalha: trava por unidade (ator), zerada a cada batalha.
    //=========================================================================

    function usedMap() {
        if (!$gameSystem._dtAnalyzeUsed) $gameSystem._dtAnalyzeUsed = {};
        return $gameSystem._dtAnalyzeUsed;
    }

    $.lock = function (battler) {
        if (battler && battler.isActor && battler.isActor()) usedMap()[battler.actorId()] = true;
    };

    $.isLocked = function (battler) {
        return !!(battler && battler.isActor && battler.isActor() && $gameSystem && usedMap()[battler.actorId()]);
    };

    $.resetLocks = function () {
        if ($gameSystem) $gameSystem._dtAnalyzeUsed = {};
    };

    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        $.resetLocks();
        _Game_System_startSRPG.apply(this, arguments);
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        _Game_System_endSRPG.apply(this, arguments);
        $.resetLocks();
    };

    // _ignoreLock: a janela de acoes monta o comando como se estivesse livre
    // (com "!" o BOB esconderia o comando) e depois o deixa cinza.
    $._ignoreLock = false;

    var _Game_BattlerBase_meetsSkillConditions = Game_BattlerBase.prototype.meetsSkillConditions;
    Game_BattlerBase.prototype.meetsSkillConditions = function (skill) {
        if (!$._ignoreLock && $.isAnalyzeSkill(skill) && $.isLocked(this)) return false;
        return _Game_BattlerBase_meetsSkillConditions.apply(this, arguments);
    };

    var _addCustomSkillCommand = Window_ActorCommand.prototype.addCustomSkillCommand;
    if (_addCustomSkillCommand) {
        Window_ActorCommand.prototype.addCustomSkillCommand = function () {
            var start = this._list.length;
            var result;
            $._ignoreLock = true;
            try {
                result = _addCustomSkillCommand.apply(this, arguments);
            } finally {
                $._ignoreLock = false;
            }
            if ($.isLocked(this._actor)) {
                for (var i = start; i < this._list.length; i++) {
                    if ($.isAnalyzeSkill(this._list[i].ext)) this._list[i].enabled = false;
                }
            }
            return result;
        };
    }

    var _Game_Battler_startDamagePopup = Game_Battler.prototype.startDamagePopup;
    Game_Battler.prototype.startDamagePopup = function () {
        _Game_Battler_startDamagePopup.apply(this, arguments);
        var info = this._dtAnalyzePopup;
        if (!info || !this._popupQueue) return;
        this._dtAnalyzePopup = null;
        this._popupQueue.push({ type: 'dt_analyze', info: info, offsetX: 0, offsetY: -8 });
    };

    //=========================================================================
    // Selo do aviso (mesmo desenho dos selos do DT_UnitOverlay)
    //=========================================================================

    function badgeBitmap(info) {
        var UI = window.DTUI;
        var fontSize = info.big ? 16 : 14;
        var label = info.big ? 'CARTA: ' + info.text : info.text;
        var measure = new Bitmap(1, 1);
        measure.fontSize = fontSize;
        var textW = Math.ceil(measure.measureTextWidth(label));
        var iconW = info.icon ? 24 : 0;
        var h = info.big ? 28 : 24;
        var w = textW + 20 + iconW;
        var b = new Bitmap(w, h);
        if (UI && UI.fillRoundRect) {
            UI.fillRoundRect(b, 1, 1, w - 2, h - 2, (h - 2) / 2, PANEL_BG, info.color, 2);
        } else {
            b.fillRect(0, 0, w, h, PANEL_BG);
        }
        var x = 10;
        if (info.icon && UI && UI.drawIconScaled) {
            UI.drawIconScaled(b, info.icon, x - 2, Math.floor((h - 20) / 2), 20);
            x += iconW;
        }
        b.fontSize = fontSize;
        b.textColor = info.color;
        b.outlineWidth = 0;
        b.drawText(label, x, 0, textW + 2, h);
        return b;
    }

    var Popups = window.DigimonPopups;
    if (Popups && Popups.Sprite_Popup) {
        var SP = Popups.Sprite_Popup.prototype;
        var _applySetup = SP._applySetup;
        SP._applySetup = function (desc) {
            if (desc.type !== 'dt_analyze') {
                _applySetup.call(this, desc);
                return;
            }
            this._dtType = desc.type;
            var sp = this._createChild(badgeBitmap(desc.info));
            sp.noFlash = true;
            if (desc.info.big) this._duration = Math.max(this._duration, 150);
        };
    }

    //=========================================================================
    // Previsao de combate (DT_BattlePrediction): no lugar do "Acerto" (sempre
    // 100%), a carta e a chance; sem carta ou sem dados, aviso em vermelho e o
    // selo pulsante da divisoria.
    //=========================================================================

    var BAD = '#ff9a9a';

    function predictionChip(info) {
        if (info.kind === 'nodata') return { icon: 0, label: 'Dados protegidos', value: 'SEM DADOS', color: BAD };
        if (info.kind === 'nocard') return { icon: 0, label: 'Não tem carta para copiar', value: 'SEM CARTA', color: BAD };
        return {
            icon: info.card.iconIndex,
            label: info.card.name + (info.lowHp ? ' · HP baixo' : ''),
            value: Math.round(info.chance * 100) + '%',
            color: COLOR_OK
        };
    }

    if (window.Window_SrpgPrediction) {
        var _Window_SrpgPrediction_refresh = Window_SrpgPrediction.prototype.refresh;
        Window_SrpgPrediction.prototype.refresh = function () {
            _Window_SrpgPrediction_refresh.apply(this, arguments);
            var model = this._dtModel;
            if (!model || !model.action || !model.user || !model.target) return;
            var action = model.user.currentAction();
            if (!action || !$.isAnalyzeSkill(action.item())) return;
            var info = $.infoFor(model.target);
            if (!info) return;
            model.action.stats = [predictionChip(info)];
            model.action.advantage = info.kind === 'card' ? null
                : { text: info.kind === 'nodata' ? 'SEM DADOS' : 'SEM CARTA', color: BAD };
        };
    }

    //=========================================================================
    // HUD do oponente (DT_OpponentInfo): pilula embaixo da classe, no espaco
    // que sobra no painel mais alto dela.
    //=========================================================================

    function hudPill(c, info, x, y, maxW) {
        var UI = window.DTUI;
        var h = 18;
        var label;
        var color;
        if (info.kind === 'card') {
            label = 'Carta: ' + info.card.name;
            color = COLOR_OK;
        } else {
            label = info.kind === 'nodata' ? 'Sem dados' : 'Sem carta';
            color = COLOR_FAIL;
        }
        var iconW = info.kind === 'card' && info.card.iconIndex ? 18 : 0;
        c.fontSize = 12;
        var textW = Math.min(Math.ceil(c.measureTextWidth(label)), maxW - 16 - iconW);
        var w = textW + 16 + iconW;
        UI.fillRoundRect(c, x, y, w, h, h / 2, 'rgba(8, 16, 34, 0.6)', color, 1.5);
        var tx = x + 8;
        if (iconW) {
            UI.drawIconScaled(c, info.card.iconIndex, x + 5, y + 2, 14);
            tx += iconW - 2;
        }
        c.textColor = color;
        c.outlineWidth = 0;
        c.drawText(label, tx, y, textW, h);
    }

    var BaseHud = window.Window_SrpgActorCommandStatus;
    if (BaseHud && BaseHud.DT_HUD && BaseHud.prototype.dtDrawIdentity && window.DTUI) {
        var _dtDrawIdentity = BaseHud.prototype.dtDrawIdentity;
        BaseHud.prototype.dtDrawIdentity = function (battler, theme, x, py, w) {
            _dtDrawIdentity.apply(this, arguments);
            // So no painel com folga embaixo (o do oponente, 104 px).
            var room = (this.dtPanelHeight() - BaseHud.DT_HUD.PANEL_H) / 2;
            if (room < 12 || !battler || !battler.isEnemy() || !$.partyKnows()) return;
            var info = $.infoFor(battler);
            if (info) hudPill(this.contents, info, x, py + 64, w);
        };
    }

    //=========================================================================
    // Comando "Skill:ID" do BOB_BattleCommandList na janela de acoes do mapa
    //=========================================================================

    var _Scene_Map_createSrpgActorCommandWindow = Scene_Map.prototype.createSrpgActorCommandWindow;
    Scene_Map.prototype.createSrpgActorCommandWindow = function () {
        _Scene_Map_createSrpgActorCommandWindow.call(this);
        var win = this._mapSrpgActorCommandWindow;
        if (win && !win.isHandled('customSkill')) {
            win.setHandler('customSkill', this.commandDTCustomSkill.bind(this));
        }
    };

    Scene_Map.prototype.commandDTCustomSkill = function () {
        var skill = this._mapSrpgActorCommandWindow.currentExt();
        var unit = $gameSystem.EventToUnit($gameTemp.activeEvent().eventId());
        if (!skill || !unit || !unit[1]) {
            this._mapSrpgActorCommandWindow.activate();
            return;
        }
        unit[1].action(0).setSkill(skill.id);
        this.startActorTargetting();
    };

})(DTAnalyzeData);
