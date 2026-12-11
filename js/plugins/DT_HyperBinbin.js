//=============================================================================
// DT_HyperBinbin.js
//=============================================================================
/*:
 * @plugindesc v1.1 Hyper BinBin! Barra de motivacao (efeito de campo) de um
 * combate SRPG especifico, no Visual DigiTati.
 * @author Digimon Tactics
 *
 * @param Maps
 * @text Mapas
 * @type number[]
 * @desc IDs dos mapas onde o Hyper BinBin funciona. Tambem vale a nota
 * <Hyper BinBin> no mapa.
 * @default []
 *
 * @param Max
 * @text Maximo
 * @type number
 * @min 1
 * @desc Pontos maximos para cada lado.
 * @default 5
 *
 * @param Rules
 * @text Regras dos estados
 * @type struct<DTHyperRule>[]
 * @desc Quem recebe qual estado em cada lado da barra. Uma unidade
 * pode receber mais de um estado (uma regra para cada).
 * @default []
 *
 * @param Damage Only
 * @text Contar so dano
 * @type boolean
 * @on So golpes de dano
 * @off Qualquer acerto
 * @desc Conta so skills de dano/dreno (HP ou MP). Desligado, conta
 * qualquer acerto em um oponente (ex.: debuff).
 * @default true
 *
 * @param Count Counters
 * @text Contar contra-ataques
 * @type boolean
 * @default true
 *
 * @param Variable
 * @text Variavel da barra
 * @type variable
 * @desc Recebe o valor da barra (-Max a +Max; positivo = aliados).
 * 0 = nao usa.
 * @default 0
 *
 * @param Title
 * @text Titulo
 * @default HYPER BINBIN!
 *
 * @param HUD Y
 * @type number
 * @desc Posicao Y da barra (ela fica centralizada na tela).
 * @default 8
 *
 * @param HUD Width
 * @type number
 * @min 240
 * @default 360
 *
 * @param Show
 * @text --- Show (troca de lado) ---
 *
 * @param Ally Tagline
 * @text Frase dos aliados
 * @parent Show
 * @default A PLATEIA ESTÁ COM OS ALIADOS!
 *
 * @param Enemy Tagline
 * @text Frase dos oponentes
 * @parent Show
 * @default A PLATEIA VIROU PARA OS OPONENTES!
 *
 * @param Crowd SE
 * @text Som da plateia
 * @parent Show
 * @type file
 * @dir audio/se
 * @require 1
 * @default Applause1
 *
 * @param Title SE
 * @text Som do titulo
 * @parent Show
 * @type file
 * @dir audio/se
 * @require 1
 * @default Powerup
 *
 * @param Unit Animation
 * @text Animacao nas unidades
 * @parent Show
 * @type animation
 * @desc Toca em quem recebeu o buff, depois do show. 0 = nenhuma.
 * @default 157
 *
 * @param Debuff Animation
 * @text Animacao do debuff
 * @parent Show
 * @type animation
 * @desc Toca em quem recebeu um estado contra o proprio lado (ex.: um
 * aliado com a barra nos oponentes). 0 = usa a de cima.
 * @default 268
 *
 * @param Clear Scope
 * @text Limpeza no fim da batalha
 * @type select
 * @option So os estados das regras
 * @value off
 * @option Tudo de batalha, so na batalha do Hyper BinBin
 * @value binbin
 * @option Tudo de batalha, em todas as batalhas SRPG
 * @value all
 * @desc Os estados das regras sempre saem. "Tudo de batalha" tira
 * tambem buffs/debuffs de atributo e estados com duracao.
 * @default off
 *
 * @help
 * ============================================================================
 * Funcionamento
 * ============================================================================
 * So nos mapas da lista "Mapas" (ou com a nota <Hyper BinBin> no mapa),
 * durante a batalha SRPG.
 *
 * - A barra comeca no centro (0). Direita = aliados, esquerda = oponentes.
 * - Durante o turno (fase aliada + fase inimiga) cada alvo atingido conta
 *   um acerto para o lado de quem atacou. Area = um acerto por alvo;
 *   golpes repetidos = um acerto por golpe. Errar/esquivar nao conta.
 * - No fim do turno (depois dos dois lados agirem), quem acertou mais leva
 *   1 ponto para o seu lado. Empate = a barra nao se mexe. Os acertos
 *   voltam a 0.
 * - Cada "Regra" vale para um lado da barra: Aliados (direita) ou
 *   Oponentes (esquerda). Quem recebe: so os atores/inimigos indicados,
 *   todos os aliados (menos as excecoes) ou todos os oponentes (menos as
 *   excecoes). Uma regra do lado dos oponentes pode dar um debuff a um
 *   aliado (e vice-versa). No centro, ninguem recebe nada.
 * - Estados: um por nivel (1o = nivel 1...); faltando niveis, vale o
 *   ultimo. Ao mudar de nivel o estado anterior sai e entra o novo.
 * - Os estados sao conferidos tambem no inicio de cada fase (unidades que
 *   entram depois ou revivem recebem o buff). Use estados sem remocao
 *   automatica. Ao fim da batalha os estados saem de todos.
 *
 * Show: quando a barra passa para um lado (o buff muda de dono), depois
 * dos avisos de turno o jogo para e toca o show: holofotes, letreiro com
 * lampadas, confete, a frase da plateia e o cartao com cada efeito (icone,
 * nome, <stateDescription:...> e quem recebeu). Subir de nivel no mesmo
 * lado nao toca o show. Confirmar/Cancelar pula. No fim, a "Animacao nas
 * unidades" toca em quem recebeu o buff (a do debuff em quem recebeu um
 * estado contra o proprio lado).
 *
 * Limpeza no fim da batalha (endSRPG): os estados das regras sempre saem
 * de todos (unidades no mapa, grupo e reserva). Com "Tudo de batalha"
 * saem tambem buffs/debuffs de atributo e estados com duracao em turnos ou
 * com "Remover no fim da batalha" (o SRPG nao roda isso do banco). Estados
 * permanentes (tipo, passivas, Digicores, brincos) e a Morte nunca saem.
 *
 * ============================================================================
 * Comandos de plugin
 * ============================================================================
 * HyperBinbin set 3        barra em +3 (aliados); -2 = oponentes
 * HyperBinbin add -1       move a barra (1 para os oponentes)
 * HyperBinbin reset        barra e acertos voltam a 0
 * HyperBinbin hits ally 2  soma acertos no turno (ally / enemy)
 * HyperBinbin hide         esconde a barra (continua funcionando)
 * HyperBinbin show         mostra a barra de novo
 * HyperBinbin on           liga neste mapa mesmo fora da lista
 * HyperBinbin off          desliga (volta a seguir a lista com "auto")
 * HyperBinbin auto         segue a lista "Mapas" / nota do mapa
 * HyperBinbin hype         toca o show do lado atual (teste)
 *
 * Script: DTHyperBinbin.value(), DTHyperBinbin.allyHits(),
 *         DTHyperBinbin.enemyHits(), DTHyperBinbin.isActive()
 */
/*~struct~DTHyperRule:
 * @param Side
 * @text Lado da barra
 * @type select
 * @option Aliados (direita)
 * @value ally
 * @option Oponentes (esquerda)
 * @value enemy
 * @default ally
 *
 * @param Who
 * @text Quem recebe
 * @type select
 * @option So os indicados abaixo
 * @value list
 * @option Todos os aliados (menos as excecoes)
 * @value actors
 * @option Todos os oponentes (menos as excecoes)
 * @value enemies
 * @default list
 *
 * @param Actors
 * @text Atores indicados
 * @type actor[]
 * @default []
 *
 * @param Enemies
 * @text Inimigos indicados
 * @type enemy[]
 * @default []
 *
 * @param Except Actors
 * @text Excecoes (atores)
 * @type actor[]
 * @desc Usado com "Todos os aliados".
 * @default []
 *
 * @param Except Enemies
 * @text Excecoes (inimigos)
 * @type enemy[]
 * @desc Usado com "Todos os oponentes".
 * @default []
 *
 * @param States
 * @text Estados por nivel
 * @type state[]
 * @desc 1o = nivel 1, 2o = nivel 2... Faltando niveis, vale o ultimo.
 * Um so = o mesmo em todos os niveis.
 * @default []
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners) {
        console.error('DT_HyperBinbin: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_HyperBinbin');

    function numberParam(name, fallback) {
        var raw = params[name];
        if (raw === undefined || String(raw).trim() === '') return fallback;
        var n = Number(raw);
        return isNaN(n) ? fallback : n;
    }

    function idList(raw) {
        try {
            return JSON.parse(raw || '[]').map(Number).filter(function (id) {
                return id > 0;
            });
        } catch (e) {
            return [];
        }
    }

    function parseRules(raw) {
        var list;
        try {
            list = JSON.parse(raw || '[]');
        } catch (e) {
            list = [];
        }
        return list.map(function (text) {
            var rule;
            try {
                rule = typeof text === 'string' ? JSON.parse(text) : text;
            } catch (e) {
                return null;
            }
            if (!rule) return null;
            return {
                side: rule['Side'] === 'enemy' ? 'enemy' : 'ally',
                who: rule['Who'] === 'actors' || rule['Who'] === 'enemies' ? rule['Who'] : 'list',
                actors: idList(rule['Actors']),
                enemies: idList(rule['Enemies']),
                exceptActors: idList(rule['Except Actors']),
                exceptEnemies: idList(rule['Except Enemies']),
                states: idList(rule['States'])
            };
        }).filter(function (rule) {
            return rule && rule.states.length > 0;
        });
    }

    var MAPS = idList(params['Maps']);
    var MAX = Math.max(1, numberParam('Max', 5));
    var RULES = parseRules(params['Rules']);
    var DAMAGE_ONLY = params['Damage Only'] !== 'false';
    var COUNT_COUNTERS = params['Count Counters'] !== 'false';
    var VARIABLE_ID = numberParam('Variable', 0);
    var TITLE = params['Title'] || 'HYPER BINBIN!';
    var HUD_Y = numberParam('HUD Y', 8);
    var HUD_W = Math.max(240, numberParam('HUD Width', 360));
    var HUD_H = 78;
    var ALLY_TAGLINE = params['Ally Tagline'] || 'A PLATEIA ESTÁ COM OS ALIADOS!';
    var ENEMY_TAGLINE = params['Enemy Tagline'] || 'A PLATEIA VIROU PARA OS OPONENTES!';
    var CROWD_SE = params['Crowd SE'] === undefined ? 'Applause1' : params['Crowd SE'];
    var TITLE_SE = params['Title SE'] === undefined ? 'Powerup' : params['Title SE'];
    var UNIT_ANIMATION = numberParam('Unit Animation', 157);
    var DEBUFF_ANIMATION = numberParam('Debuff Animation', 268) || UNIT_ANIMATION;
    var CLEAR_SCOPE = params['Clear Scope'] || 'off';

    // Na ordem das regras (o cartao do show segue essa ordem).
    var ALL_STATES = RULES.reduce(function (list, rule) {
        rule.states.forEach(function (id) {
            if (list.indexOf(id) < 0) list.push(id);
        });
        return list;
    }, []);

    var ALLY = { main: UI.ACCENT, soft: UI.ACCENT_SOFT, dim: 'rgba(79, 216, 255, 0.14)', pill: 'rgba(79, 216, 255, 0.22)' };
    var ENEMY = { main: UI.POWER, soft: 'rgba(255, 122, 122, 0.40)', dim: 'rgba(255, 122, 122, 0.14)', pill: 'rgba(255, 122, 122, 0.22)' };
    var PANEL_BG = 'rgba(8, 16, 34, 0.94)';
    var FLASH_FRAMES = 180;

    //=========================================================================
    // Estado (fica no $gameSystem, sobrevive a save/load)
    //=========================================================================

    var DTHyperBinbin = {};
    window.DTHyperBinbin = DTHyperBinbin;

    DTHyperBinbin.data = function () {
        if (!$gameSystem._dtHyperBinbin) {
            $gameSystem._dtHyperBinbin = { value: 0, ally: 0, enemy: 0, force: null, hidden: false, last: null, stamp: 0 };
        }
        return $gameSystem._dtHyperBinbin;
    };

    DTHyperBinbin.isMapListed = function () {
        if (MAPS.indexOf($gameMap.mapId()) >= 0) return true;
        return !!($dataMap && $dataMap.meta && $dataMap.meta['Hyper BinBin']);
    };

    DTHyperBinbin.isActive = function () {
        if (!$gameSystem || !$gameSystem.isSRPGMode() || !$gameMap) return false;
        var force = this.data().force;
        if (force === true || force === false) return force;
        return this.isMapListed();
    };

    DTHyperBinbin.value = function () {
        return this.data().value;
    };

    DTHyperBinbin.allyHits = function () {
        return this.data().ally;
    };

    DTHyperBinbin.enemyHits = function () {
        return this.data().enemy;
    };

    DTHyperBinbin.setValue = function (value) {
        var data = this.data();
        var before = Math.sign(data.value);
        data.value = Math.max(-MAX, Math.min(MAX, Math.round(Number(value) || 0)));
        if (VARIABLE_ID > 0) $gameVariables.setValue(VARIABLE_ID, data.value);
        this.syncStates();
        var after = Math.sign(data.value);
        if (after !== 0 && after !== before && this.isActive()) this.queueShow();
    };

    DTHyperBinbin.reset = function () {
        var data = this.data();
        data.ally = 0;
        data.enemy = 0;
        data.last = null;
        data.stamp++;
        this.setValue(0);
    };

    DTHyperBinbin.addHit = function (side, count) {
        var data = this.data();
        if (side === 'ally') data.ally += count;
        else data.enemy += count;
    };

    // Fim do turno: quem acertou mais leva 1 ponto. Empate nao mexe.
    DTHyperBinbin.resolveTurn = function () {
        var data = this.data();
        var delta = data.ally > data.enemy ? 1 : data.enemy > data.ally ? -1 : 0;
        var before = data.value;
        data.last = { ally: data.ally, enemy: data.enemy, delta: delta, before: before };
        data.stamp++;
        data.ally = 0;
        data.enemy = 0;
        this.setValue(before + delta);
    };

    //=========================================================================
    // Estados do buff
    //=========================================================================

    function stateForLevel(list, level) {
        if (list.length === 0 || level <= 0) return 0;
        return list[Math.min(level, list.length) - 1];
    }

    function ruleMatches(rule, battler) {
        if (battler.isActor()) {
            var actorId = battler.actorId();
            if (rule.who === 'actors') return rule.exceptActors.indexOf(actorId) < 0;
            return rule.who === 'list' && rule.actors.indexOf(actorId) >= 0;
        }
        if (battler.isEnemy()) {
            var enemyId = battler.enemyId();
            if (rule.who === 'enemies') return rule.exceptEnemies.indexOf(enemyId) < 0;
            return rule.who === 'list' && rule.enemies.indexOf(enemyId) >= 0;
        }
        return false;
    }

    // Estados que a unidade deve ter com a barra no valor atual.
    DTHyperBinbin.wantedStates = function (battler) {
        var value = this.data().value;
        if (value === 0) return [];
        var side = value > 0 ? 'ally' : 'enemy';
        var list = [];
        RULES.forEach(function (rule) {
            if (rule.side !== side || !ruleMatches(rule, battler)) return;
            var id = stateForLevel(rule.states, Math.abs(value));
            if (id > 0 && list.indexOf(id) < 0) list.push(id);
        });
        return list;
    };

    DTHyperBinbin.mapUnits = function () {
        var list = [];
        $gameMap.events().forEach(function (event) {
            if (!event || event.isErased()) return;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (unit && (unit[0] === 'actor' || unit[0] === 'enemy') && unit[1]) list.push(unit[1]);
        });
        return list;
    };

    DTHyperBinbin.applyStates = function (battler, wanted) {
        ALL_STATES.forEach(function (id) {
            if (wanted.indexOf(id) < 0 && battler.isStateAffected(id)) battler.removeState(id);
        });
        wanted.forEach(function (id) {
            if (battler.isAlive() && !battler.isStateAffected(id)) battler.addState(id);
        });
    };

    DTHyperBinbin.syncStates = function () {
        if (ALL_STATES.length === 0 || !this.isActive()) return;
        this.mapUnits().forEach(function (battler) {
            try {
                this.applyStates(battler, this.wantedStates(battler));
            } catch (e) {
                console.error('DT_HyperBinbin:', e);
            }
        }, this);
    };

    // Fim da batalha: o buff sai de todos (inclusive da reserva).
    DTHyperBinbin.clearStates = function () {
        if (ALL_STATES.length === 0) return;
        var list = this.mapUnits().concat($gameParty.allMembers());
        list.forEach(function (battler) {
            ALL_STATES.forEach(function (id) {
                if (battler.isStateAffected(id)) battler.removeState(id);
            });
        });
    };

    // Estado de batalha: dura turnos ou tem "Remover no fim da batalha".
    function isBattleState(state) {
        return !!state && (state.autoRemovalTiming > 0 || state.removeAtBattleEnd);
    }

    // Fim da batalha: buffs/debuffs de atributo e estados de batalha saem
    // de todos. Estados permanentes (tipo, passivas, Digicores) e a Morte
    // ficam.
    DTHyperBinbin.clearBattleEffects = function () {
        var list = this.mapUnits().concat($gameParty.allMembers()).filter(function (battler, i, all) {
            return all.indexOf(battler) === i;
        });
        list.forEach(function (battler) {
            var deathId = battler.deathStateId();
            battler.states().forEach(function (state) {
                if (state.id === deathId) return;
                if (isBattleState(state) || ALL_STATES.indexOf(state.id) >= 0) battler.removeState(state.id);
            });
            battler.removeAllBuffs();
        });
    };

    //=========================================================================
    // Show (a barra passou para um lado)
    //=========================================================================

    // Um item por estado aplicado: quem recebeu e se foi contra o proprio
    // lado (debuff). Na ordem das regras.
    DTHyperBinbin.showEntries = function (side) {
        var entries = [];
        var byState = {};
        $gameMap.events().forEach(function (event) {
            if (!event || event.isErased()) return;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (!unit || (unit[0] !== 'actor' && unit[0] !== 'enemy') || !unit[1]) return;
            var battler = unit[1];
            var debuff = battler.isActor() !== (side === 'ally');
            this.wantedStates(battler).forEach(function (id) {
                if (!battler.isStateAffected(id)) return;
                var entry = byState[id];
                if (!entry) {
                    entry = byState[id] = { stateId: id, names: [], counts: {}, eventIds: [], debuff: debuff };
                    entries.push(entry);
                }
                var name = battler.name();
                if (!entry.counts[name]) entry.names.push(name);
                entry.counts[name] = (entry.counts[name] || 0) + 1;
                entry.eventIds.push(event.eventId());
            });
        }, this);
        entries.sort(function (a, b) {
            return ALL_STATES.indexOf(a.stateId) - ALL_STATES.indexOf(b.stateId);
        });
        return entries.map(function (entry) {
            return {
                stateId: entry.stateId,
                debuff: entry.debuff,
                eventIds: entry.eventIds,
                names: entry.names.map(function (name) {
                    return entry.counts[name] > 1 ? name + ' ×' + entry.counts[name] : name;
                })
            };
        });
    };

    DTHyperBinbin.queueShow = function () {
        var value = this.data().value;
        if (value === 0) return;
        var side = value > 0 ? 'ally' : 'enemy';
        $gameTemp._dtHyperShow = {
            side: side,
            level: Math.abs(value),
            entries: this.showEntries(side)
        };
    };

    DTHyperBinbin.isShowPlaying = function () {
        var scene = SceneManager._scene;
        return !!(scene && scene._dtHyperShow);
    };

    //=========================================================================
    // Contagem de acertos
    //=========================================================================

    function isAttack(item) {
        if (!item || !item.damage) return false;
        if (!DAMAGE_ONLY) return true;
        var type = item.damage.type;
        return type === 1 || type === 2 || type === 5 || type === 6;
    }

    // Contra-ataque do map battle (marca do core ou do SRPG_AoEAnimation,
    // gravada pelo DT_BattleLog).
    function isCounter(action) {
        var log = window.DTBattleLog;
        var data = log && log._currentMapSkill;
        return !!(data && (data.counter || data.dtCounter) && data.action === action);
    }

    DTHyperBinbin.countAction = function (action, target) {
        var subject = action.subject();
        if (!subject || !target || subject.isActor() === target.isActor()) return;
        if (!isAttack(action.item())) return;
        if (!target.result().isHit()) return;
        if (!COUNT_COUNTERS && isCounter(action)) return;
        this.addHit(subject.isActor() ? 'ally' : 'enemy', 1);
    };

    //=========================================================================
    // Hooks
    //=========================================================================

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function (target) {
        _Game_Action_apply.apply(this, arguments);
        if (!DTHyperBinbin.isActive()) return;
        try {
            DTHyperBinbin.countAction(this, target);
        } catch (e) {
            console.error('DT_HyperBinbin:', e);
        }
    };

    // srpgTurnPlus roda uma vez so por turno, dentro do srpgTurnEnd original,
    // depois do onTurnEnd das unidades. (O srpgTurnEnd em si pode ser chamado
    // varias vezes enquanto o SRPG_FieldZones segura a virada.)
    var _Game_System_srpgTurnPlus = Game_System.prototype.srpgTurnPlus;
    Game_System.prototype.srpgTurnPlus = function () {
        if (DTHyperBinbin.isActive()) {
            try {
                DTHyperBinbin.resolveTurn();
            } catch (e) {
                console.error('DT_HyperBinbin:', e);
            }
        }
        _Game_System_srpgTurnPlus.apply(this, arguments);
    };

    var _Game_System_startSRPG = Game_System.prototype.startSRPG;
    Game_System.prototype.startSRPG = function () {
        $gameTemp._dtHyperShow = null;
        _Game_System_startSRPG.apply(this, arguments);
        DTHyperBinbin.reset();
    };

    var _Game_System_endSRPG = Game_System.prototype.endSRPG;
    Game_System.prototype.endSRPG = function () {
        $gameTemp._dtHyperShow = null;
        try {
            var wasActive = DTHyperBinbin.isActive();
            DTHyperBinbin.clearStates();
            if (CLEAR_SCOPE === 'all' || (CLEAR_SCOPE === 'binbin' && wasActive)) {
                DTHyperBinbin.clearBattleEffects();
            }
        } catch (e) {
            console.error('DT_HyperBinbin:', e);
        }
        _Game_System_endSRPG.apply(this, arguments);
        var data = DTHyperBinbin.data();
        data.value = 0;
        data.ally = 0;
        data.enemy = 0;
        data.last = null;
        data.force = null;
        data.hidden = false;
    };

    function syncAfter(original) {
        return function () {
            original.apply(this, arguments);
            try {
                DTHyperBinbin.syncStates();
            } catch (e) {
                console.error('DT_HyperBinbin:', e);
            }
        };
    }

    Game_System.prototype.srpgStartActorTurn = syncAfter(Game_System.prototype.srpgStartActorTurn);
    Game_System.prototype.srpgStartEnemyTurn = syncAfter(Game_System.prototype.srpgStartEnemyTurn);

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.apply(this, arguments);
        if (String(command).toLowerCase() !== 'hyperbinbin') return;
        var sub = String(args[0] || '').toLowerCase();
        var data = DTHyperBinbin.data();
        switch (sub) {
            case 'set':
                DTHyperBinbin.setValue(Number(args[1]));
                break;
            case 'add':
                DTHyperBinbin.setValue(data.value + (Number(args[1]) || 0));
                break;
            case 'reset':
                DTHyperBinbin.reset();
                break;
            case 'hits':
                DTHyperBinbin.addHit(String(args[1]).toLowerCase() === 'enemy' ? 'enemy' : 'ally', Number(args[2]) || 0);
                break;
            case 'hide':
                data.hidden = true;
                break;
            case 'show':
                data.hidden = false;
                break;
            case 'on':
                data.force = true;
                DTHyperBinbin.syncStates();
                break;
            case 'off':
                DTHyperBinbin.clearStates();
                data.force = false;
                break;
            case 'auto':
                data.force = null;
                DTHyperBinbin.syncStates();
                break;
            case 'hype':
                DTHyperBinbin.queueShow();
                break;
        }
    };

    //=========================================================================
    // Window_DTHyperBinbin
    //=========================================================================

    function Window_DTHyperBinbin() {
        this.initialize.apply(this, arguments);
    }

    Window_DTHyperBinbin.prototype = Object.create(Window_Base.prototype);
    Window_DTHyperBinbin.prototype.constructor = Window_DTHyperBinbin;

    Window_DTHyperBinbin.prototype.initialize = function () {
        var x = Math.round((Graphics.boxWidth - HUD_W) / 2);
        Window_Base.prototype.initialize.call(this, x, HUD_Y, HUD_W, HUD_H);
        this.opacity = 0;
        this.visible = false;
        this._signature = '';
        this._shown = null;
        this._marker = null;
        this._stamp = null;
        this._flash = 0;
        this._enter = 0;
    };

    Window_DTHyperBinbin.prototype.standardPadding = function () {
        return 0;
    };

    Window_DTHyperBinbin.prototype.isWanted = function () {
        if (!DTHyperBinbin.isActive() || DTHyperBinbin.data().hidden) return false;
        return $gameSystem.isBattlePhase() !== 'battle_prepare';
    };

    Window_DTHyperBinbin.prototype.update = function () {
        Window_Base.prototype.update.call(this);
        var wanted = this.isWanted();
        if (!wanted) {
            this.visible = false;
            this._enter = 0;
            return;
        }
        if (!this.visible) {
            this.visible = true;
            this.contentsOpacity = 0;
            this._signature = '';
        }
        if (this._enter < 12) this._enter++;
        // Popup no topo (nome da skill etc.): some. Cursor embaixo do painel:
        // fica quase transparente para ver a unidade.
        var target = this.isCoveredByCaption() ? 0 : this.isCursorUnder() ? 0.3 : 1;
        var alpha = this._alpha === undefined ? 1 : this._alpha;
        this._alpha = alpha + Math.max(-0.1, Math.min(0.1, target - alpha));
        this.contentsOpacity = 255 * this._enter / 12 * this._alpha;
        var data = DTHyperBinbin.data();
        if (this._stamp !== data.stamp) {
            // Ao abrir o mapa (ou carregar o save) nao repete a animacao.
            this._flash = this._stamp === null || !data.last ? 0 : FLASH_FRAMES;
            this._stamp = data.stamp;
        }
        if (this._marker === null) this._marker = data.value;
        var animating = this._flash > 0 || Math.abs(this._marker - data.value) > 0.01;
        if (Math.abs(this._marker - data.value) > 0.01) {
            this._marker += (data.value - this._marker) * 0.12;
        } else {
            this._marker = data.value;
        }
        // O resultado do turno fica na tela durante os avisos de turno (eventos).
        if (this._flash > 0 && !$gameMap.isEventRunning()) this._flash--;
        var signature = [data.value, data.ally, data.enemy, this._flash > 0].join(',');
        if (animating || signature !== this._signature) {
            this._signature = signature;
            this.refresh();
        }
    };

    Window_DTHyperBinbin.prototype.isCursorUnder = function () {
        var tw = $gameMap.tileWidth();
        var th = $gameMap.tileHeight();
        var sx = $gamePlayer.screenX();
        var sy = $gamePlayer.screenY();
        return sx + tw / 2 > this.x && sx - tw / 2 < this.x + this.width &&
            sy > this.y && sy - th < this.y + this.height;
    };

    // Popups do GALV_TimedMessagePopups (SRPG_SkillNamePopup e fim de turno).
    Window_DTHyperBinbin.prototype.isCoveredByCaption = function () {
        var list = SceneManager._scene && SceneManager._scene._captionWindows;
        if (!list) return false;
        return list.some(function (win) {
            return win && win.visible && win.active && win.openness > 0 &&
                win.x < this.x + this.width && win.x + win.width > this.x &&
                win.y < this.y + this.height && win.y + win.height > this.y;
        }, this);
    };

    Window_DTHyperBinbin.prototype.refresh = function () {
        var c = this.contents;
        var w = c.width;
        var data = DTHyperBinbin.data();
        var value = data.value;
        var flashing = this._flash > 0 && data.last;
        var theme = value > 0 ? ALLY : value < 0 ? ENEMY : null;
        c.clear();
        UI.fillRoundRect(c, 1, 1, w - 2, HUD_H - 2, 12, PANEL_BG, theme ? theme.soft : 'rgba(255, 196, 64, 0.40)', 2);
        UI.drawCorners(c, 5, 5, w - 10, HUD_H - 10, 10, theme ? theme.main : UI.GOLD);

        // Linha 1: lados e titulo
        c.fontSize = 11;
        c.textColor = ENEMY.main;
        c.drawText('OPONENTES', 14, 4, 100, 20, 'left');
        c.textColor = ALLY.main;
        c.drawText('ALIADOS', w - 114, 4, 100, 20, 'right');
        c.fontSize = 16;
        c.textColor = UI.GOLD;
        c.drawText(TITLE, 0, 3, w, 22, 'center');

        this.drawBar(14, 27, w - 28, 14);

        // Linha 3: acertos do turno e situacao
        var ally = flashing ? data.last.ally : data.ally;
        var enemy = flashing ? data.last.enemy : data.enemy;
        this.drawHits(14, 48, enemy, ENEMY, enemy > ally, false);
        this.drawHits(w - 14, 48, ally, ALLY, ally > enemy, true);
        var text;
        var color;
        if (flashing) {
            var delta = data.last.delta;
            text = delta > 0 ? 'TURNO: ALIADOS +1' : delta < 0 ? 'TURNO: OPONENTES +1' : 'TURNO: EMPATE';
            color = delta > 0 ? ALLY.main : delta < 0 ? ENEMY.main : UI.GOLD;
            if (delta !== 0 && data.last.before === data.value) text += ' (MAX)';
        } else if (value === 0) {
            text = 'EQUILIBRADO';
            color = UI.MUTED;
        } else {
            text = (value > 0 ? 'ALIADOS' : 'OPONENTES') + ' NV. ' + Math.abs(value);
            color = theme.main;
        }
        c.fontSize = 13;
        c.textColor = color;
        c.drawText(text, 90, flashing ? 49 : 45, w - 180, 18, 'center');
        if (!flashing) {
            c.fontSize = 10;
            c.textColor = UI.MUTED;
            c.drawText('ACERTOS NO TURNO', 90, 61, w - 180, 12, 'center');
        }
        this.resetFontSettings();
    };

    // Barra com MAX casas para cada lado; o centro e o ponto de partida.
    Window_DTHyperBinbin.prototype.drawBar = function (x, y, width, height) {
        var c = this.contents;
        var value = DTHyperBinbin.data().value;
        var last = DTHyperBinbin.data().last;
        var gap = 3;
        var mid = x + width / 2;
        var half = width / 2 - 4;
        var cell = (half - gap * (MAX - 1)) / MAX;
        var glow = this._flash > 0 ? this._flash / FLASH_FRAMES : 0;
        for (var i = 1; i <= MAX; i++) {
            var offset = 4 + (i - 1) * (cell + gap);
            var allyOn = value >= i;
            var enemyOn = -value >= i;
            this.drawCell(mid + offset, y, cell, height, allyOn ? ALLY.main : ALLY.dim);
            this.drawCell(mid - offset - cell, y, cell, height, enemyOn ? ENEMY.main : ENEMY.dim);
            // Casa que mudou neste fim de turno pisca em branco.
            if (glow > 0 && last && last.delta !== 0) {
                var changed = last.delta > 0 ? (value === i && last.before < i) : (-value === i && last.before > -i);
                if (changed) {
                    var cx = last.delta > 0 ? mid + offset : mid - offset - cell;
                    this.drawCell(cx, y, cell, height, 'rgba(255, 255, 255, ' + (glow * 0.8).toFixed(2) + ')');
                }
            }
        }
        // Centro
        c.fillRect(Math.round(mid) - 1, y - 3, 2, height + 6, '#ffffff');
        // Marcador (desliza ate o valor atual)
        var mx = mid + (this._marker / MAX) * half;
        this.drawMarker(mx, y + height + 1, this._marker > 0.01 ? ALLY.main : this._marker < -0.01 ? ENEMY.main : UI.GOLD);
    };

    Window_DTHyperBinbin.prototype.drawCell = function (x, y, w, h, color) {
        UI.fillRoundRect(this.contents, x, y, w, h, 3, color, null, 0);
    };

    Window_DTHyperBinbin.prototype.drawMarker = function (x, y, color) {
        var c = this.contents;
        var ctx = c._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x + 6, y + 5);
        ctx.lineTo(x - 6, y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        c._setDirty();
    };

    Window_DTHyperBinbin.prototype.drawHits = function (x, y, count, theme, leading, alignRight) {
        var c = this.contents;
        var w = 70;
        var left = alignRight ? x - w : x;
        UI.fillRoundRect(c, left, y, w, 24, 8, leading ? theme.pill : 'rgba(255, 255, 255, 0.05)', theme.soft, 1.5);
        c.fontSize = 10;
        c.textColor = UI.MUTED;
        c.drawText('ACERTOS', left + 6, y + 1, 44, 22, 'left');
        c.fontSize = 16;
        c.textColor = leading ? '#ffffff' : theme.main;
        c.drawText(String(count), left, y + 1, w - 7, 22, 'right');
    };

    window.Window_DTHyperBinbin = Window_DTHyperBinbin;

    var _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _Scene_Map_createAllWindows.call(this);
        this._dtHyperBinbin = new Window_DTHyperBinbin();
        this.addWindow(this._dtHyperBinbin);
    };

    //=========================================================================
    // Sprite_DTHyperShow — holofotes, letreiro, confete e o cartao do efeito
    //=========================================================================

    var SHOW_SKIP_FROM = 30;
    var SHOW_HOLD = 270;
    var SHOW_EXIT = 22;
    var CONFETTI_COLORS = ['#ffc440', '#ffffff', '#ff6fd8', '#9dffb0'];

    function easeOutBack(t) {
        var c = 1.70158;
        t = Math.max(0, Math.min(1, t)) - 1;
        return t * t * ((c + 1) * t + c) + 1;
    }

    function easeOut(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - (1 - t) * (1 - t);
    }

    function playSe(name, volume, pitch) {
        if (name) AudioManager.playSe({ name: name, volume: volume, pitch: pitch || 100, pan: 0 });
    }

    function destroyBitmap(bitmap) {
        if (bitmap && bitmap.__canvas && typeof bitmap.destroy === 'function') bitmap.destroy();
    }

    var _measure = null;

    function wrapLines(text, size, maxWidth) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = size;
        var lines = [];
        String(text || '').split(/\n/).forEach(function (paragraph) {
            var current = '';
            paragraph.split(/\s+/).forEach(function (word) {
                if (!word) return;
                var candidate = current ? current + ' ' + word : word;
                if (current && _measure.measureTextWidth(candidate) > maxWidth) {
                    lines.push(current);
                    current = word;
                } else {
                    current = candidate;
                }
            });
            if (current) lines.push(current);
        });
        return lines;
    }

    function stateDescription(state) {
        var text = state && state.meta && state.meta.stateDescription;
        return typeof text === 'string' ? text.trim() : '';
    }

    function Sprite_DTHyperShow() {
        this.initialize.apply(this, arguments);
    }

    Sprite_DTHyperShow.prototype = Object.create(Sprite.prototype);
    Sprite_DTHyperShow.prototype.constructor = Sprite_DTHyperShow;

    Sprite_DTHyperShow.prototype.initialize = function (info) {
        Sprite.prototype.initialize.call(this);
        this._info = info;
        this._theme = info.side === 'ally' ? ALLY : ENEMY;
        this._bitmaps = [];
        this._frame = 0;
        this._exit = -1;
        this._sw = Graphics.boxWidth;
        this._sh = Graphics.boxHeight;
        this.createDim();
        this.createLights();
        this.createGlow();
        this.createConfetti();
        this.createMarquee();
        this.createBanner();
        this.createCard();
        this.layout();
        this.createFlash();
        this.createHint();
        playSe(CROWD_SE, 90);
        this.update();
    };

    Sprite_DTHyperShow.prototype.makeBitmap = function (w, h) {
        var bitmap = new Bitmap(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
        this._bitmaps.push(bitmap);
        return bitmap;
    };

    Sprite_DTHyperShow.prototype.createDim = function () {
        this._dim = new Sprite(this.makeBitmap(this._sw, this._sh));
        this._dim.bitmap.fillAll('rgba(2, 6, 16, 0.8)');
        this.addChild(this._dim);
    };

    // Dois holofotes nos cantos de cima, varrendo o palco.
    Sprite_DTHyperShow.prototype.createLights = function () {
        var w = 320;
        var h = this._sh * 1.25;
        var bitmap = this.makeBitmap(w, h);
        var ctx = bitmap._context;
        var grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, this._theme.main);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 10, 0);
        ctx.lineTo(w / 2 + 10, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
        this._lights = [-1, 1].map(function (dir) {
            var light = new Sprite(bitmap);
            light.anchor.x = 0.5;
            light.anchor.y = 0;
            light.x = this._sw / 2 + dir * this._sw * 0.38;
            light.y = -30;
            light.blendMode = Graphics.BLEND_ADD;
            light._dir = dir;
            this.addChild(light);
            return light;
        }, this);
    };

    Sprite_DTHyperShow.prototype.createGlow = function () {
        var size = 520;
        var bitmap = this.makeBitmap(size, size / 2);
        var ctx = bitmap._context;
        var grad = ctx.createRadialGradient(size / 2, size / 4, 0, size / 2, size / 4, size / 2);
        grad.addColorStop(0, this._theme.main);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size / 2);
        ctx.restore();
        bitmap._setDirty();
        this._glow = new Sprite(bitmap);
        this._glow.anchor.x = 0.5;
        this._glow.anchor.y = 0.5;
        this._glow.x = this._sw / 2;
        this._glow.y = 150;
        this._glow.blendMode = Graphics.BLEND_ADD;
        this.addChild(this._glow);
    };

    // Letreiro com lampadas piscando em volta.
    Sprite_DTHyperShow.prototype.createMarquee = function () {
        var w = 470;
        var h = 112;
        var bitmap = this.makeBitmap(w, h);
        UI.fillRoundRect(bitmap, 8, 8, w - 16, h - 16, 18, 'rgba(10, 14, 30, 0.96)', UI.GOLD, 3);
        UI.fillRoundRect(bitmap, 16, 16, w - 32, h - 32, 12, null, 'rgba(255, 196, 64, 0.35)', 1.5);
        bitmap.fontSize = 46;
        bitmap.textColor = UI.GOLD;
        bitmap.outlineColor = 'rgba(80, 40, 0, 0.9)';
        bitmap.outlineWidth = 7;
        bitmap.drawText(TITLE, 0, 18, w, 56, 'center');
        bitmap.fontSize = 14;
        bitmap.outlineWidth = 0;
        bitmap.textColor = this._theme.main;
        bitmap.drawText('★  O HYPE MUDOU DE LADO  ★', 0, 72, w, 20, 'center');
        this._marquee = new Sprite(bitmap);
        this._marquee.anchor.x = 0.5;
        this._marquee.anchor.y = 0.5;
        this._marquee.x = this._sw / 2;
        this._marquee.y = 150;
        this._bulbs = new Sprite(this.makeBitmap(w, h));
        this._bulbs.anchor.x = 0.5;
        this._bulbs.anchor.y = 0.5;
        this._bulbPoints = this.bulbPoints(w, h);
        this._bulbPhase = -1;
        this._marquee.addChild(this._bulbs);
        this.addChild(this._marquee);
    };

    Sprite_DTHyperShow.prototype.bulbPoints = function (w, h) {
        var points = [];
        var step = 26;
        var x;
        var y;
        for (x = 22; x <= w - 22; x += step) {
            points.push([x, 6]);
            points.push([x, h - 6]);
        }
        for (y = 6 + step; y < h - 6; y += step) {
            points.push([6, y]);
            points.push([w - 6, y]);
        }
        return points;
    };

    Sprite_DTHyperShow.prototype.drawBulbs = function (phase) {
        var bitmap = this._bulbs.bitmap;
        var ctx = bitmap._context;
        bitmap.clear();
        ctx.save();
        this._bulbPoints.forEach(function (p, i) {
            var on = (i + phase) % 2 === 0;
            ctx.fillStyle = on ? '#fff3c4' : 'rgba(255, 196, 64, 0.35)';
            ctx.shadowColor = on ? UI.GOLD : 'rgba(0, 0, 0, 0)';
            ctx.shadowBlur = on ? 8 : 0;
            ctx.beginPath();
            ctx.arc(p[0], p[1], on ? 4 : 3, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
        bitmap._setDirty();
    };

    // Faixa com a frase da plateia; entra pelo lado de quem ganhou o hype.
    Sprite_DTHyperShow.prototype.createBanner = function () {
        var w = this._sw;
        var h = 44;
        var bitmap = this.makeBitmap(w, h);
        var ctx = bitmap._context;
        var grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(0.2, this._theme.dim);
        grad.addColorStop(0.5, this._theme.pill);
        grad.addColorStop(0.8, this._theme.dim);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.fillStyle = grad;
        ctx.fillRect(0, 4, w, h - 8);
        ctx.fillStyle = this._theme.main;
        ctx.fillRect(w * 0.15, 4, w * 0.7, 2);
        ctx.fillRect(w * 0.15, h - 6, w * 0.7, 2);
        ctx.restore();
        bitmap._setDirty();
        bitmap.fontSize = 22;
        bitmap.textColor = '#ffffff';
        bitmap.outlineColor = 'rgba(0, 0, 0, 0.7)';
        bitmap.outlineWidth = 4;
        bitmap.drawText(this._info.side === 'ally' ? ALLY_TAGLINE : ENEMY_TAGLINE, 0, 0, w, h, 'center');
        this._banner = new Sprite(bitmap);
        this._banner.y = 226;
        this.addChild(this._banner);
    };

    // Cartao dos efeitos no Visual DigiTati: um bloco por estado aplicado.
    // Com mais de um, o bloco fica compacto.
    Sprite_DTHyperShow.prototype.createCard = function () {
        var info = this._info;
        var theme = this._theme;
        var entries = info.entries && info.entries.length > 0 ? info.entries : [null];
        var compact = entries.length > 1;
        var w = compact ? 600 : 520;
        var pad = 18;
        var inner = w - pad * 2;
        var descSize = compact ? 14 : 15;
        var lineH = compact ? 18 : 20;
        var titleH = compact ? 32 : 40;
        var iconSize = compact ? 28 : 36;
        var blocks = entries.map(function (entry) {
            var state = entry && $dataStates[entry.stateId];
            var who = entry && entry.names.length > 0 ? entry.names.join(' · ') : 'Ninguém em campo';
            var block = {
                entry: entry,
                state: state,
                desc: wrapLines(stateDescription(state), descSize, inner).slice(0, compact ? 3 : 4),
                who: wrapLines(who, 15, inner - 70).slice(0, 2)
            };
            block.h = titleH + block.desc.length * lineH + (block.desc.length ? 6 : 0) + block.who.length * 20;
            return block;
        });
        var h = pad + 22 + pad;
        blocks.forEach(function (block, i) {
            h += block.h + (i > 0 ? 14 : 0);
        });
        var bitmap = this.makeBitmap(w, h);
        UI.fillRoundRect(bitmap, 1, 1, w - 2, h - 2, 14, 'rgba(8, 16, 34, 0.97)', theme.soft, 2);
        UI.drawCorners(bitmap, 6, 6, w - 12, h - 12, 12, theme.main);
        var sideText = info.side === 'ally' ? 'ALIADOS' : 'OPONENTES';
        bitmap.fontSize = 12;
        bitmap.textColor = theme.main;
        bitmap.drawText('EFEITO DE CAMPO · ' + sideText, pad, pad - 4, inner, 20, 'left');
        UI.drawPill(bitmap, 'NV. ' + info.level, w - pad, pad - 4, 22, theme.pill, theme.main, '#ffffff', 13, true);
        var y = pad + 22;
        blocks.forEach(function (block, i) {
            if (i > 0) {
                bitmap.fillRect(pad, y + 6, inner, 1, theme.dim);
                y += 14;
            }
            var state = block.state;
            var debuff = !!(block.entry && block.entry.debuff);
            if (state) {
                var textX = pad + (state.iconIndex ? iconSize + 10 : 0);
                if (state.iconIndex) UI.drawIconScaled(bitmap, state.iconIndex, pad, y + (titleH - iconSize) / 2, iconSize);
                bitmap.fontSize = compact ? 20 : 24;
                bitmap.textColor = '#ffffff';
                bitmap.drawText(state.name, textX, y, inner - (textX - pad), titleH, 'left');
                if (debuff) {
                    var nameW = Math.min(bitmap.measureTextWidth(state.name), inner - (textX - pad) - 90);
                    UI.drawPill(bitmap, 'DEBUFF', textX + nameW + 10, y + (titleH - 20) / 2, 20,
                        ENEMY.pill, ENEMY.main, '#ffffff', 11, false);
                }
            } else {
                bitmap.fontSize = 18;
                bitmap.textColor = UI.MUTED;
                bitmap.drawText('Sem efeito configurado', pad, y, inner, titleH, 'left');
            }
            y += titleH;
            bitmap.fontSize = descSize;
            bitmap.textColor = '#e6eef7';
            block.desc.forEach(function (line) {
                bitmap.drawText(line, pad, y, inner, lineH, 'left');
                y += lineH;
            });
            if (block.desc.length) y += 6;
            bitmap.fontSize = 11;
            bitmap.textColor = UI.MUTED;
            bitmap.drawText(debuff ? 'SOFRE' : 'RECEBEM', pad, y, 70, 20, 'left');
            bitmap.fontSize = 15;
            bitmap.textColor = debuff ? ENEMY.main : theme.main;
            block.who.forEach(function (line) {
                bitmap.drawText(line, pad + 70, y, inner - 70, 20, 'left');
                y += 20;
            });
        });
        this._card = new Sprite(bitmap);
        this._card.anchor.x = 0.5;
        this._card.x = this._sw / 2;
        this.addChild(this._card);
    };

    // Letreiro, faixa e cartao empilhados; sobem quando o cartao e alto.
    Sprite_DTHyperShow.prototype.layout = function () {
        var cardH = this._card.bitmap.height;
        var gap = cardH > 260 ? 12 : 20;
        var total = 112 + gap + 44 + gap + cardH;
        var top = Math.max(6, Math.min(94, this._sh - 40 - total));
        this._marquee.y = top + 56;
        this._glow.y = top + 56;
        this._banner.y = top + 112 + gap;
        this._cardY = this._banner.y + 44 + gap;
    };

    Sprite_DTHyperShow.prototype.createConfetti = function () {
        var colors = CONFETTI_COLORS.concat([this._theme.main, this._theme.main]);
        var pieces = colors.map(function (color) {
            var bitmap = this.makeBitmap(10, 5);
            bitmap.fillAll(color);
            return bitmap;
        }, this);
        this._confetti = [];
        for (var i = 0; i < 90; i++) {
            var piece = new Sprite(pieces[i % pieces.length]);
            piece.anchor.x = 0.5;
            piece.anchor.y = 0.5;
            piece.visible = false;
            piece._delay = 12 + Math.floor(Math.random() * 70);
            piece.x = Math.random() * this._sw;
            piece.y = -20 - Math.random() * 60;
            piece._vx = (Math.random() - 0.5) * 2;
            piece._vy = 1.6 + Math.random() * 2.2;
            piece._spin = (Math.random() - 0.5) * 0.3;
            piece._flip = Math.random() * Math.PI * 2;
            this._confetti.push(piece);
            this.addChild(piece);
        }
    };

    Sprite_DTHyperShow.prototype.createFlash = function () {
        this._flash = new Sprite(this.makeBitmap(this._sw, this._sh));
        this._flash.bitmap.fillAll('#ffffff');
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    Sprite_DTHyperShow.prototype.createHint = function () {
        var bitmap = this.makeBitmap(200, 22);
        bitmap.fontSize = 13;
        bitmap.textColor = UI.MUTED;
        bitmap.drawText('Confirmar: continuar', 0, 0, 200, 22, 'right');
        this._hint = new Sprite(bitmap);
        this._hint.x = this._sw - 216;
        this._hint.y = this._sh - 34;
        this.addChild(this._hint);
    };

    Sprite_DTHyperShow.prototype.isFinished = function () {
        return this._exit >= SHOW_EXIT;
    };

    Sprite_DTHyperShow.prototype.update = function () {
        Sprite.prototype.update.call(this);
        var f = this._frame++;
        if (this._exit < 0 && (f >= SHOW_HOLD || (f >= SHOW_SKIP_FROM && this.isSkipTriggered()))) {
            this._exit = 0;
        }
        if (this._exit >= 0) this._exit++;
        this.opacity = this._exit >= 0 ? 255 * (1 - this._exit / SHOW_EXIT) : 255;
        if (f === 10) playSe(TITLE_SE, 90);
        this._dim.opacity = 255 * easeOut(f / 14);
        this.updateLights(f);
        this.updateTitle(f);
        this.updateBanner(f);
        this.updateCard(f);
        this.updateConfetti(f);
        this._flash.opacity = f >= 10 && f < 26 ? 170 * (1 - (f - 10) / 16) : 0;
        this._hint.opacity = f >= 60 ? Math.min(255, (f - 60) * 12) : 0;
    };

    Sprite_DTHyperShow.prototype.isSkipTriggered = function () {
        return Input.isTriggered('ok') || Input.isTriggered('cancel') ||
            TouchInput.isTriggered() || TouchInput.isCancelled();
    };

    Sprite_DTHyperShow.prototype.updateLights = function (f) {
        var on = easeOut(f / 18);
        this._lights.forEach(function (light) {
            var sweep = Math.sin(f / 22 + (light._dir > 0 ? Math.PI : 0)) * 0.28;
            light.rotation = light._dir * 0.42 + sweep;
            light.opacity = 255 * on;
        });
        this._glow.opacity = f < 10 ? 0 : 200 + Math.sin(f / 8) * 55;
        var pulse = 1 + Math.sin(f / 10) * 0.05;
        this._glow.scale.x = pulse;
        this._glow.scale.y = pulse;
    };

    Sprite_DTHyperShow.prototype.updateTitle = function (f) {
        var s = f < 10 ? 0 : easeOutBack((f - 10) / 16);
        var beat = f >= 26 ? 1 + Math.max(0, Math.sin(f / 7)) * 0.025 : 1;
        this._marquee.scale.x = s * beat;
        this._marquee.scale.y = s * beat;
        this._marquee.opacity = f < 10 ? 0 : 255;
        var phase = Math.floor(f / 8) % 2;
        if (phase !== this._bulbPhase) {
            this._bulbPhase = phase;
            this.drawBulbs(phase);
        }
    };

    Sprite_DTHyperShow.prototype.updateBanner = function (f) {
        var t = easeOut((f - 24) / 16);
        var from = this._info.side === 'ally' ? this._sw : -this._sw;
        this._banner.x = from * (1 - t);
        this._banner.opacity = f < 24 ? 0 : 255 * t;
    };

    Sprite_DTHyperShow.prototype.updateCard = function (f) {
        var t = easeOut((f - 40) / 16);
        this._card.y = this._cardY + 24 * (1 - t);
        this._card.opacity = f < 40 ? 0 : 255 * t;
    };

    Sprite_DTHyperShow.prototype.updateConfetti = function (f) {
        this._confetti.forEach(function (piece) {
            if (f < piece._delay) return;
            piece.visible = true;
            piece._flip += 0.18;
            piece.x += piece._vx + Math.sin(piece._flip * 0.5) * 0.8;
            piece.y += piece._vy;
            piece.rotation += piece._spin;
            piece.scale.y = Math.cos(piece._flip);
            if (piece.y > this._sh + 20) {
                piece.y = -20;
                piece.x = Math.random() * this._sw;
            }
        }, this);
    };

    Sprite_DTHyperShow.prototype.dispose = function () {
        if (this._disposed) return;
        this._disposed = true;
        this._bitmaps.forEach(destroyBitmap);
        this._bitmaps = [];
    };

    window.Sprite_DTHyperShow = Sprite_DTHyperShow;

    //=========================================================================
    // Scene_Map — toca o show quando o jogador recebe o controle
    //=========================================================================

    // Enquanto o show (ou a animacao nas unidades) roda, o mapa age como se
    // um evento estivesse rodando: o SRPG e o cursor ficam parados.
    var _Game_Map_isEventRunning = Game_Map.prototype.isEventRunning;
    Game_Map.prototype.isEventRunning = function () {
        return _Game_Map_isEventRunning.call(this) || DTHyperBinbin.isShowPlaying();
    };

    function canStartShow() {
        if (!$gameTemp._dtHyperShow || !DTHyperBinbin.isActive()) return false;
        if (_Game_Map_isEventRunning.call($gameMap) || $gameMessage.isBusy()) return false;
        var phase = $gameSystem.isBattlePhase();
        if (phase === 'auto_actor_phase') return true;
        return phase === 'actor_phase' && $gameSystem.isSubBattlePhase() === 'normal';
    }

    Scene_Map.prototype.dtUpdateHyperShow = function () {
        var show = this._dtHyperShow;
        if (show && show.isFinished && show.isFinished()) {
            var entries = show._info.entries || [];
            this.dtDisposeHyperShow();
            this._dtHyperShow = { wait: 150, eventIds: this.dtPlayUnitAnimations(entries) };
            return;
        }
        if (show && show.wait !== undefined) {
            // Espera a animacao nas unidades (com limite).
            var playing = show.eventIds.some(function (id) {
                var event = $gameMap.event(id);
                return event && event.isAnimationPlaying();
            });
            if (!playing || --show.wait <= 0) this._dtHyperShow = null;
            return;
        }
        if (!show && canStartShow()) {
            var info = $gameTemp._dtHyperShow;
            $gameTemp._dtHyperShow = null;
            this._dtHyperShow = new Sprite_DTHyperShow(info);
            this.addChild(this._dtHyperShow);
        }
    };

    // Uma animacao por unidade (debuff tem a sua). Devolve quem a recebeu.
    Scene_Map.prototype.dtPlayUnitAnimations = function (entries) {
        var played = [];
        entries.forEach(function (entry) {
            var animationId = entry.debuff ? DEBUFF_ANIMATION : UNIT_ANIMATION;
            if (!(animationId > 0) || !$dataAnimations[animationId]) return;
            entry.eventIds.forEach(function (id) {
                var event = $gameMap.event(id);
                if (played.indexOf(id) >= 0 || !event || event.isErased()) return;
                event.requestAnimation(animationId);
                played.push(id);
            });
        });
        return played;
    };

    Scene_Map.prototype.dtDisposeHyperShow = function () {
        var show = this._dtHyperShow;
        this._dtHyperShow = null;
        if (!show || !(show instanceof Sprite_DTHyperShow)) return;
        if (show.parent) show.parent.removeChild(show);
        show.dispose();
    };

    // O show sai aqui, fora do updateChildren da cena. Erro nunca trava a
    // batalha: descarta e segue.
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        try {
            this.dtUpdateHyperShow();
        } catch (e) {
            console.error('DT_HyperBinbin: show interrompido.', e);
            try {
                this.dtDisposeHyperShow();
            } catch (e2) {
                this._dtHyperShow = null;
            }
            this._dtHyperShow = null;
        }
    };

    var _Scene_Map_terminate = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function () {
        this.dtDisposeHyperShow();
        _Scene_Map_terminate.call(this);
    };
})();
