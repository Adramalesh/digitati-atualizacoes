//=============================================================================
// DT_SmartAI.js
//=============================================================================
/*:
 * @plugindesc v1.0 Inteligencia de posicionamento da IA SRPG: niveis por
 * inimigo e modelos de movimento por habilidade. Abaixo do DT_AISelfTarget.
 * @author Walter
 *
 * @param Nivel padrao
 * @type select
 * @option 0 - Original
 * @value 0
 * @option 1 - Basico
 * @value 1
 * @option 2 - Tatico
 * @value 2
 * @option 3 - Estrategico
 * @value 3
 * @desc Nivel de quem nao tem <DT IA Nivel> (inimigos e agentes no
 * automatico).
 * @default 2
 *
 * @param Modelo padrao
 * @type select
 * @option auto
 * @option corpo
 * @option distancia
 * @option suporte
 * @option agressivo
 * @option cauteloso
 * @option original
 * @desc Modelo de movimento de quem nao tem <DT IA Movimento>.
 * "auto" decide pela habilidade.
 * @default auto
 *
 * @param Peso do perigo
 * @type number
 * @min 0
 * @desc Quanto o perigo pesa na escolha da casa (100 = normal,
 * 50 = metade, 200 = dobro). Niveis 2 e 3.
 * @default 100
 *
 * @param Tolerancia de alvo
 * @type number
 * @min 0
 * @max 100
 * @desc Nivel 3: alvos com nota <aiTarget> ate este % abaixo do melhor
 * podem ser escolhidos se a posicao for melhor ou se der para derrotar.
 * @default 20
 *
 * @param Mostrar no console
 * @type boolean
 * @desc Escreve no console (F8) cada decisao da IA, com as notas das
 * melhores casas. So para testes.
 * @default false
 *
 * @help
 * ============================================================================
 * O que muda
 * ============================================================================
 *
 * O SRPG_AIControl escolhe o alvo pelo <aiTarget> e, entre as casas de onde
 * da para acertar, sorteia uma. Este plugin mantem o alvo do <aiTarget> e
 * escolhe a CASA pelo nivel de inteligencia de quem age e pelo modelo de
 * movimento da habilidade escolhida.
 *
 * Quando nao ha alvo ao alcance no turno (modo nearestOpponent, o padrao),
 * a casa de parada tambem passa pelo nivel: avanca sem colar nos oponentes
 * sem motivo.
 *
 * Nunca deixa de atacar: so escolhe entre as casas de ataque que ja
 * existiam.
 *
 * ============================================================================
 * Niveis de inteligencia
 * ============================================================================
 *
 *   0 Original     Sem mudanca (sorteio do SRPG_AIControl).
 *   1 Basico       Nao cola nos oponentes sem motivo; quem ataca de longe
 *                  usa o alcance maximo; evita chao que causa dano e zonas
 *                  ruins (SRPG_FieldZones); prefere andar menos.
 *   2 Tatico       + quantos oponentes alcancam a casa no proximo turno
 *                  (andar + habilidades, linha de visao e obstaculos
 *                  incluidos), pesado pelo nivel deles; contra-ataque do
 *                  alvo; oponente que nao pode agir nao conta.
 *   3 Estrategico  + dano esperado de cada oponente (acerto, esquiva,
 *                  critico, elemento, defesa), estados negativos que eles
 *                  podem aplicar, risco de morrer na casa, chance de
 *                  derrotar o alvo (quem morre nao ataca de volta), ficar
 *                  perto dos aliados e trocar para outro alvo quase tao bom
 *                  (Tolerancia de alvo) quando compensa.
 *
 * Fica mais cauteloso com pouco HP (niveis 2 e 3).
 *
 * Nota do inimigo, ator, classe ou evento do mapa:
 *   <DT IA Nivel: 3>
 * Tambem vale na habilidade, para aquela habilidade (manda sobre a unidade).
 * Aceita o numero ou o nome (original, basico, tatico, estrategico).
 * Prioridade: habilidade > evento > classe > ator/inimigo > Nivel padrao.
 *
 * ============================================================================
 * Modelos de movimento
 * ============================================================================
 *
 * Nota da habilidade (ou da unidade, para todas as habilidades dela):
 *   <DT IA Movimento: distancia>
 *
 *   corpo      Encosta no alvo; evita ficar cercado por outros.
 *   distancia  Ataca do alcance maximo, longe de quem pode revidar.
 *   suporte    Longe dos oponentes, perto dos aliados.
 *   agressivo  Liga pouco para o perigo; gosta de derrotar o alvo.
 *   cauteloso  Pesa o dobro o perigo.
 *   original   Esta habilidade fica como era (sorteio).
 *   auto       Habilidade em aliado = suporte; alcance 2+ = distancia;
 *              senao corpo. Sem habilidade (so andando): distancia se a
 *              maioria dos ataques da unidade tem alcance 2+.
 *
 * ============================================================================
 * O que nao mexe
 * ============================================================================
 *
 * - Escolha do alvo e da habilidade (<aiTarget>, <AIpriority>): iguais.
 *   No nivel 3, so troca entre alvos dentro da Tolerancia.
 * - Alvo prioritario (aiAiming), unidade confusa/hackeada, <aiMove> que
 *   nao e nearestOpponent (random, mostFriends, escape, region...),
 *   habilidades <notUseAfterMove>: como antes.
 * - Formulas de dano com efeito colateral (ex.: a.addState) nao sao
 *   rodadas na estimativa do nivel 3; vale o ataque normal da unidade.
 *
 * Campos no Criador do Banco de Dados: aba IA da habilidade, aba Acoes e IA
 * do inimigo, aba SRPG do ator e da classe (secao Posicionamento).
 *
 * Console: DTSmartAI.plan(battler, skillId) mostra nivel e modelo.
 */

(function () {
    'use strict';

    var LEVEL_KEYS = ['DT IA Nivel', 'DT IA Nível'];
    var MODEL_KEYS = ['DT IA Movimento'];
    var LEVEL_NAMES = { original: 0, basico: 1, tatico: 2, estrategico: 3 };

    var params = PluginManager.parameters('DT_SmartAI');
    var DEFAULT_LEVEL = levelValue(params['Nivel padrao'], 2);
    var DEFAULT_MODEL = params['Modelo padrao'] || 'auto';
    var DANGER_SCALE = percentParam(params['Peso do perigo'], 100);
    var TARGET_TOLERANCE = percentParam(params['Tolerancia de alvo'], 20);
    var LOG = String(params['Mostrar no console']) === 'true';

    var ZONE_PARAMS = PluginManager.parameters('SRPG_FieldZones');
    // Padroes do SRPG_FieldZones quando o parametro esta vazio.
    var ZONE_STAY_DMG_DEFAULT = { overdrive: 5 };
    var ZONE_ENTER_HEAL_DEFAULT = { datastream: 10 };

    // Pesos em "HP inteiro": 1.0 = tanto quanto perder todo o HP atual.
    //   adj     por oponente encostado na casa
    //   keep    bonus por atacar do alcance maximo
    //   danger  multiplica o perigo da casa (niveis 2 e 3)
    //   counter multiplica o contra-ataque do alvo
    //   ally    bonus por aliados perto (nivel 3)
    //   prog    peso de cada casa de avanco quando nao ataca
    //   kill    multiplica o bonus de derrotar o alvo (nivel 3)
    var MODELS = {
        corpo:     { adj: 0.15, keep: 0,    danger: 1.0, counter: 1.0, ally: 0.10, prog: 1.0, kill: 1.0 },
        distancia: { adj: 1.0,  keep: 0.25, danger: 1.2, counter: 1.2, ally: 0.20, prog: 0.8, kill: 1.0 },
        suporte:   { adj: 1.2,  keep: 0.15, danger: 1.5, counter: 1.0, ally: 0.40, prog: 0.5, kill: 0.5 },
        agressivo: { adj: 0,    keep: 0,    danger: 0.4, counter: 0.5, ally: 0,    prog: 1.2, kill: 1.5 },
        cauteloso: { adj: 1.2,  keep: 0.2,  danger: 2.0, counter: 1.5, ally: 0.30, prog: 0.6, kill: 1.0 }
    };
    var MODEL_ALIASES = {
        corpo: 'corpo', melee: 'corpo',
        distancia: 'distancia', ranged: 'distancia', atirador: 'distancia',
        suporte: 'suporte', support: 'suporte',
        agressivo: 'agressivo', aggressive: 'agressivo',
        cauteloso: 'cauteloso', cautious: 'cauteloso',
        original: 'original', auto: 'auto'
    };

    var POS_TOLERANCE = 0.2;    // casas com <aiTarget> ate 20% abaixo da melhor do mesmo alvo
    var APPROACH_SCALE = 4;     // andando: 1 HP inteiro de perigo = 4 casas de avanco
    var APPROACH_ADJ_MIN = 1.0; // andando, colar sem atacar nunca tem motivo
    var STEP_COST = 0.01;       // desempate: andar menos
    var FLOOR_COST = 0.25;      // chao que causa dano
    var ZONE_STATE_COST = 0.15; // estado ruim aplicado por zona
    var L2_THREAT = 0.3;        // nivel 2: cada oponente que alcanca a casa
    var L2_COUNTER = 0.35;      // nivel 2: contra-ataque (x chance)
    var STATE_COST = 0.12;      // nivel 3: estado do oponente (x chance)
    var STATE_RESTRICT_COST = 0.3;
    var LETHAL_COST = 0.8;      // nivel 3: dano esperado somado >= HP atual
    var KILL_BONUS = 0.6;       // nivel 3: x chance de derrotar
    var ALLY_RADIUS = 3;
    var FIELD_LIMIT = 80;       // distancia maxima calculada no mapa de caminhos
    var CACHE_LIMIT = 200;

    // Formulas que mudam o jogo ao rodar (estado, HP, variavel...).
    var UNSAFE_FORMULA = /\b(add|remove|erase|gain|set|clear|change|force|start|request|push|pull|teleport|swap|forward|backward)\w*\s*\(|(^|[^=!<>])=($|[^=>])|\+\+|--/;
    var FRIEND_SCOPES = [7, 8, 9, 10, 11];
    var HP_DAMAGE_TYPES = [1, 5];
    var ALL_AREA_SHAPES = ['allactor', 'allenemy', 'allfriend', 'allopponent'];
    var BLOCKING_TYPES = ['actor', 'enemy', 'playerEvent'];

    var _cache = {};
    var _cacheSize = 0;
    var _decision = null;

    //=========================================================================
    // Utilidades
    //=========================================================================

    function percentParam(raw, fallback) {
        var value = Number(raw);
        return (isNaN(value) || String(raw).trim() === '' ? fallback : value) / 100;
    }

    function clamp01(value) {
        return Math.max(0, Math.min(1, Number(value) || 0));
    }

    function plainText(raw) {
        var text = String(raw || '').trim().toLowerCase();
        if (text.normalize) text = text.normalize('NFD').replace(/[̀-ͯ]/g, '');
        return text;
    }

    function levelValue(raw, fallback) {
        if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
        var text = plainText(raw);
        if (LEVEL_NAMES[text] !== undefined) return LEVEL_NAMES[text];
        var value = parseInt(text, 10);
        if (isNaN(value)) return fallback;
        return Math.max(0, Math.min(3, value));
    }

    function modelName(raw) {
        if (!raw) return null;
        return MODEL_ALIASES[plainText(raw).split(/[\s-]+/)[0]] || null;
    }

    function tagOf(obj, keys) {
        if (!obj || !obj.meta) return null;
        for (var i = 0; i < keys.length; i++) {
            var value = obj.meta[keys[i]];
            if (typeof value === 'string' && value.trim()) return value.trim();
        }
        return null;
    }

    function cacheGet(key) {
        return Object.prototype.hasOwnProperty.call(_cache, key) ? _cache[key] : undefined;
    }

    function cacheSet(key, value) {
        if (_cacheSize >= CACHE_LIMIT) {
            _cache = {};
            _cacheSize = 0;
        }
        if (!Object.prototype.hasOwnProperty.call(_cache, key)) _cacheSize++;
        _cache[key] = value;
        return value;
    }

    function tileKey(x, y) {
        return x + ',' + y;
    }

    function safeRange(battler, skill) {
        try {
            return Number(battler.srpgSkillRange(skill)) || 0;
        } catch (e) {
            return Number(skill.meta.srpgRange) || 1;
        }
    }

    function safeMinRange(battler, skill) {
        try {
            return Number(battler.srpgSkillMinRange(skill)) || 0;
        } catch (e) {
            return Number(skill.meta.srpgMinRange) || 0;
        }
    }

    function levelOf(battler) {
        if (battler.isActor()) return battler.level || 0;
        if (typeof battler._level === 'number' && battler._level > 0) return battler._level;
        return Number(battler.enemy().meta.srpgLevel) || 0;
    }

    function battlerSig(battler) {
        return [battler.hp, battler.mp, battler.tp, battler._states.join('.'), battler._buffs.join('.'),
            battler.atk, battler.def, battler.mat, battler.mdf, battler.agi, battler.luk].join('/');
    }

    function isConfused(battler) {
        return typeof battler.confusionLevel === 'function' && battler.confusionLevel() > 0;
    }

    function isFriendSkill(skill) {
        return FRIEND_SCOPES.indexOf(skill.scope) >= 0;
    }

    //=========================================================================
    // Nivel e modelo
    //=========================================================================

    function unitSources(battler, event) {
        var list = [];
        var data = event && event.event ? event.event() : null;
        if (data) list.push(data);
        if (battler.isActor()) {
            list.push(battler.currentClass(), battler.actor());
        } else if (battler.isEnemy()) {
            list.push(battler.enemy());
        }
        return list;
    }

    function unitTag(battler, event, keys) {
        var sources = unitSources(battler, event);
        for (var i = 0; i < sources.length; i++) {
            var value = tagOf(sources[i], keys);
            if (value) return value;
        }
        return null;
    }

    // Habilidades que a unidade pode usar agora: ataque + habilidades (ator)
    // ou acoes da lista do inimigo.
    function usableSkills(battler) {
        var list = [];
        function add(skill) {
            if (skill && list.indexOf(skill) < 0) list.push(skill);
        }
        add($dataSkills[battler.attackSkillId()]);
        if (battler.isActor()) {
            battler.skills().forEach(add);
        } else if (battler.isEnemy()) {
            battler.enemy().actions.forEach(function (action) {
                add($dataSkills[action.skillId]);
            });
        }
        return list.filter(function (skill) {
            if (!battler.canPaySkillCost(skill)) return false;
            if (battler.isSkillSealed(skill.id) || battler.isSkillTypeSealed(skill.stypeId)) return false;
            if (battler.isActor() && !battler.isSkillWtypeOk(skill)) return false;
            return true;
        });
    }

    function offensiveSkills(battler) {
        return usableSkills(battler).filter(function (skill) {
            return skill.scope >= 1 && skill.scope <= 6;
        });
    }

    function autoModelForSkill(battler, skill) {
        if (isFriendSkill(skill)) return 'suporte';
        return safeRange(battler, skill) >= 2 ? 'distancia' : 'corpo';
    }

    function autoModelForUnit(battler) {
        var skills = offensiveSkills(battler);
        var ranged = skills.filter(function (skill) {
            return safeRange(battler, skill) >= 2;
        }).length;
        return ranged * 2 > skills.length ? 'distancia' : 'corpo';
    }

    // Nivel e modelo para uma habilidade (ou para so andar, skill = null).
    function planFor(battler, event, skill) {
        var level = levelValue(tagOf(skill, LEVEL_KEYS) || unitTag(battler, event, LEVEL_KEYS), DEFAULT_LEVEL);
        var model = modelName(tagOf(skill, MODEL_KEYS)) ||
            modelName(unitTag(battler, event, MODEL_KEYS)) ||
            modelName(DEFAULT_MODEL) || 'auto';
        if (model === 'auto') model = skill ? autoModelForSkill(battler, skill) : autoModelForUnit(battler);
        return { level: level, model: model, w: MODELS[model] || null };
    }

    function isActive(plan) {
        return plan.level > 0 && !!plan.w;
    }

    //=========================================================================
    // Contexto da decisao (uma por srpgAICommand)
    //=========================================================================

    function mapUnits() {
        var list = [];
        $gameMap.events().forEach(function (event) {
            if (!event || event.isErased()) return;
            var unit = $gameSystem.EventToUnit(event.eventId());
            if (!unit || !unit[1] || (unit[0] !== 'actor' && unit[0] !== 'enemy')) return;
            if (unit[1].isDead()) return;
            list.push({ event: event, battler: unit[1], type: unit[0] });
        });
        return list;
    }

    function boardSig(units) {
        return $gameMap.mapId() + '#' + units.map(function (unit) {
            return unit.event.eventId() + '@' + unit.event.posX() + ',' + unit.event.posY();
        }).join(';');
    }

    function contextFor(user, event) {
        var units = mapUnits();
        var board = boardSig(units);
        if (_decision && _decision.event === event && _decision.user === user && _decision.board === board &&
            _decision.hp === Math.max(1, user.hp)) {
            return _decision;
        }
        var side = event.isType();
        var ctx = {
            user: user,
            event: event,
            side: side,
            hp: Math.max(1, user.hp),
            myLevel: levelOf(user),
            board: board,
            opponents: [],
            allies: [],
            threats: null,
            caution: 1 + 0.5 * (1 - user.hpRate())
        };
        units.forEach(function (unit) {
            if (unit.event === event) return;
            if (unit.type === side) {
                ctx.allies.push(unit);
            } else {
                ctx.opponents.push(unit);
            }
        });
        _decision = ctx;
        return ctx;
    }

    function unitOfEvent(ctx, event) {
        for (var i = 0; i < ctx.opponents.length; i++) {
            if (ctx.opponents[i].event === event) return ctx.opponents[i];
        }
        for (var j = 0; j < ctx.allies.length; j++) {
            if (ctx.allies[j].event === event) return ctx.allies[j];
        }
        return null;
    }

    //=========================================================================
    // Alcance dos oponentes no proximo turno (mesma conta do DT_OpponentInfo)
    //=========================================================================

    // As tabelas do SRPG sao globais e a IA esta no meio do turno dela:
    // calcula em tabelas novas e devolve as originais no fim.
    function withScratchTables(fn) {
        var temp = $gameTemp;
        var saved = {
            moveTable: temp._MoveTable,
            moveList: temp._MoveList,
            rangeTable: temp._RangeTable,
            rangeList: temp._RangeList,
            rangeMoveTable: temp._RangeMoveTable,
            resetMoveList: temp._ResetMoveList,
            searchRoute: temp._SearchRouteMode,
            zoc: $gameMap._zocTable,
            los: $gameMap._losTable
        };
        try {
            temp._SearchRouteMode = false;
            return fn();
        } finally {
            temp._MoveTable = saved.moveTable;
            temp._MoveList = saved.moveList;
            temp._RangeTable = saved.rangeTable;
            temp._RangeList = saved.rangeList;
            temp._RangeMoveTable = saved.rangeMoveTable;
            temp._ResetMoveList = saved.resetMoveList;
            temp._SearchRouteMode = saved.searchRoute;
            $gameMap._zocTable = saved.zoc;
            $gameMap._losTable = saved.los;
        }
    }

    function emptyGrid(make) {
        var grid = [];
        for (var i = 0; i < $dataMap.width; i++) {
            var col = [];
            for (var j = 0; j < $dataMap.height; j++) col[j] = make();
            grid[i] = col;
        }
        return grid;
    }

    function resetRangeTables() {
        $gameTemp._RangeTable = emptyGrid(function () { return [-1, []]; });
        $gameTemp._RangeList = [];
        $gameTemp._RangeMoveTable = emptyGrid(function () { return []; });
    }

    function standPositions(event, cells) {
        var seen = {};
        var list = [];
        cells.forEach(function (cell) {
            var key = tileKey(cell[0], cell[1]);
            if (seen[key]) return;
            seen[key] = true;
            var occupied = $gameMap.events().some(function (other) {
                return other !== event && !other.isErased() && other.pos(cell[0], cell[1]) &&
                    BLOCKING_TYPES.indexOf(other.isType()) >= 0;
            });
            if (!occupied) list.push([cell[0], cell[1]]);
        });
        return list;
    }

    // Mesma conta do SRPG_AoE (Game_Character.dirTo).
    function directionBetween(fromX, fromY, toX, toY) {
        var dx = fromX - toX;
        var dy = fromY - toY;
        if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 4 : 6;
        if (dy !== 0) return dy > 0 ? 8 : 2;
        return 5;
    }

    // Casas que a habilidade atinge saindo de qualquer das posicoes.
    function skillTiles(event, battler, skill, positions) {
        resetRangeTables();
        var range = safeRange(battler, skill);
        positions.forEach(function (pos) {
            event.makeRangeTable(pos[0], pos[1], range, null, pos[0], pos[1], skill);
        });
        var tiles = {};
        var size = Number(skill.meta.srpgAreaRange) || 0;
        var minSize = Number(skill.meta.srpgAreaMinRange) || 0;
        var shape = String(skill.meta.srpgAreaType || '').toLowerCase();
        var isArea = size > 0 && ALL_AREA_SHAPES.indexOf(shape) < 0;
        var table = $gameTemp._RangeMoveTable;
        for (var x = 0; x < table.length; x++) {
            for (var y = 0; y < table[x].length; y++) {
                var origins = table[x][y];
                if (origins.length === 0 && $gameTemp._RangeTable[x][y][0] < 0) continue;
                tiles[tileKey(x, y)] = true;
                if (isArea) markArea(tiles, x, y, origins, size, minSize, shape);
            }
        }
        return tiles;
    }

    function markArea(tiles, tx, ty, origins, size, minSize, shape) {
        var dirs = {};
        if (origins.length === 0) dirs[5] = true;
        origins.forEach(function (origin) {
            dirs[directionBetween(origin.x, origin.y, tx, ty)] = true;
        });
        Object.keys(dirs).forEach(function (dir) {
            for (var dx = -size; dx <= size; dx++) {
                for (var dy = -size; dy <= size; dy++) {
                    if ($gameMap.inArea(dx, dy, size, minSize, shape, Number(dir)) && $gameMap.isValid(tx + dx, ty + dy)) {
                        tiles[tileKey(tx + dx, ty + dy)] = true;
                    }
                }
            }
        });
    }

    // Habilidades com o mesmo alcance cobrem as mesmas casas: calcula uma vez.
    function rangeSignature(battler, skill) {
        var meta = skill.meta || {};
        var parts = [safeRange(battler, skill), safeMinRange(battler, skill), meta.notUseAfterMove ? 1 : 0];
        Object.keys(meta).sort().forEach(function (key) {
            if (/range|los|through|area|special|cell|target/i.test(key)) parts.push(key + '=' + meta[key]);
        });
        return parts.join('|');
    }

    // Quem esta impedido de agir no proximo turno nao ameaca.
    function canThreaten(battler) {
        return battler.canMove() && !battler.isDead();
    }

    function coverageGroups(unit) {
        var event = unit.event;
        var battler = unit.battler;
        $gameTemp.clearMoveTable();
        event.makeMoveTable(event.posX(), event.posY(), battler.srpgMove(), [0], battler.srpgThroughTag());
        var stands = standPositions(event, $gameTemp.moveList().slice());
        var here = [[event.posX(), event.posY()]];
        var bySig = {};
        var order = [];
        offensiveSkills(battler).forEach(function (skill) {
            var sig = rangeSignature(battler, skill);
            var group = bySig[sig];
            if (!group) {
                group = bySig[sig] = {
                    skills: [],
                    tiles: skillTiles(event, battler, skill, skill.meta.notUseAfterMove ? here : stands)
                };
                order.push(group);
            }
            group.skills.push(skill);
        });
        return order;
    }

    function opponentCoverage(ctx, unit) {
        var key = 'C' + unit.event.eventId() + '|' + battlerSig(unit.battler) + '|' + ctx.board;
        var cached = cacheGet(key);
        if (cached) return cached;
        var groups = canThreaten(unit.battler) ? withScratchTables(function () {
            return coverageGroups(unit);
        }) : [];
        return cacheSet(key, groups);
    }

    function threatsOf(ctx) {
        if (ctx.threats) return ctx.threats;
        ctx.threats = ctx.opponents.map(function (unit) {
            var lf = 1;
            var theirs = levelOf(unit.battler);
            if (theirs > 0 && ctx.myLevel > 0) lf = Math.max(0.6, Math.min(1.6, theirs / ctx.myLevel));
            if (isConfused(unit.battler)) lf *= 0.5;
            return { unit: unit, lf: lf, groups: opponentCoverage(ctx, unit), values: null };
        });
        return ctx.threats;
    }

    //=========================================================================
    // Dano esperado (nivel 3)
    //=========================================================================

    function critMultiplier(action) {
        var value = Number(action.applyCritical(100)) / 100;
        return value > 1 ? value : 3;
    }

    function formulaDamage(action, target, skill) {
        if (HP_DAMAGE_TYPES.indexOf(skill.damage.type) < 0) return 0;
        if (UNSAFE_FORMULA.test(String(skill.damage.formula || ''))) return null;
        try {
            return Math.max(0, Number(action.srpgPredictionDamage(target)) || 0);
        } catch (e) {
            return null;
        }
    }

    // Estados que a habilidade pode colocar no alvo, em "HP inteiro".
    function stateValue(action, target, skill) {
        var total = 0;
        skill.effects.forEach(function (effect) {
            if (effect.code !== Game_Action.EFFECT_ADD_STATE || !(effect.dataId > 0)) return;
            var state = $dataStates[effect.dataId];
            if (!state || target.isStateResist(state.id) || target.isStateAffected(state.id)) return;
            var chance = effect.value1;
            if (!action.isCertainHit()) chance *= target.stateRate(state.id) * action.lukEffectRate(target);
            total += clamp01(chance) * (state.restriction >= 1 ? STATE_RESTRICT_COST : STATE_COST);
        });
        return Math.min(total, 0.6);
    }

    // { damage: dano medio (acerto x critico x golpes), raw: dano de um golpe
    //   que acerta, hit: chance de acertar, states: estados em HP inteiro }
    function expectedHit(attacker, skill, target) {
        var key = 'D' + skill.id + '|' + attacker.isActor() + battlerSig(attacker) + '>' + battlerSig(target) +
            (attacker.isActor() ? attacker.actorId() : attacker.enemyId());
        var cached = cacheGet(key);
        if (cached) return cached;
        var result = { damage: 0, raw: 0, hit: 0, states: 0 };
        try {
            var action = new Game_Action(attacker);
            action.setSkill(skill.id);
            result.hit = clamp01(action.itemHit(target) * (1 - action.itemEva(target)));
            var raw = formulaDamage(action, target, skill);
            if (raw === null) {
                var attack = $dataSkills[attacker.attackSkillId()];
                raw = attack && attack !== skill ? expectedHit(attacker, attack, target).raw : 0;
            }
            var cri = skill.damage.critical ? clamp01(action.itemCri(target)) : 0;
            var repeats = Math.max(1, Number(skill.repeats) || 1);
            result.raw = raw * repeats;
            result.damage = raw * (1 + cri * (critMultiplier(action) - 1)) * repeats * result.hit;
            result.states = stateValue(action, target, skill) * result.hit;
        } catch (e) {
            if (LOG) console.warn('[DT_SmartAI] estimativa', skill.id, e);
        }
        return cacheSet(key, result);
    }

    // Pior habilidade de cada grupo contra mim, em "HP inteiro".
    function threatValues(ctx, threat) {
        if (threat.values) return threat.values;
        threat.values = threat.groups.map(function (group) {
            var best = 0;
            group.skills.forEach(function (skill) {
                var hit = expectedHit(threat.unit.battler, skill, ctx.user);
                best = Math.max(best, hit.damage / ctx.hp + hit.states);
            });
            return best;
        });
        return threat.values;
    }

    // Perigo da casa: soma dos oponentes que alcancam. "without" tira (pela
    // chance de derrotar) o alvo que vai ser derrotado.
    function dangerAt(ctx, level, x, y, without, killChance) {
        var key = tileKey(x, y);
        var total = 0;
        threatsOf(ctx).forEach(function (threat) {
            var value = 0;
            if (level >= 3) {
                var values = threatValues(ctx, threat);
                threat.groups.forEach(function (group, i) {
                    if (group.tiles[key]) value = Math.max(value, values[i]);
                });
            } else if (threat.groups.some(function (group) { return group.tiles[key]; })) {
                value = L2_THREAT * threat.lf;
            }
            if (without && threat.unit === without) value *= 1 - killChance;
            total += value;
        });
        return total;
    }

    //=========================================================================
    // Casa: chao, zonas, vizinhos
    //=========================================================================

    function zoneNumber(type, field, fallback) {
        var raw = ZONE_PARAMS[type + '_' + field];
        if (raw === undefined || String(raw).trim() === '') return fallback || 0;
        return Number(raw) || 0;
    }

    function zoneStates(type, field) {
        return String(ZONE_PARAMS[type + '_' + field] || '').split(',').filter(function (part) {
            return Number(part) > 0;
        }).length;
    }

    // Chao e zonas do SRPG_FieldZones ("Ally" = lado dos agentes).
    function tileValue(ctx, x, y) {
        var value = 0;
        if ($gameMap.isDamageFloor(x, y)) value -= FLOOR_COST;
        var api = window.SRPG_FieldZones;
        var zones = api && api.getZonesAt ? api.getZonesAt(x, y) : [];
        var side = ctx.side === 'actor' ? 'Ally' : 'Enemy';
        zones.forEach(function (zone) {
            var type = zone.type;
            var damage = zoneNumber(type, 'enterDmg' + side) + zoneNumber(type, 'stayDmg' + side, ZONE_STAY_DMG_DEFAULT[type]);
            var heal = zoneNumber(type, 'stayHeal' + side);
            if (side === 'Ally') heal += zoneNumber(type, 'enterHealAlly', ZONE_ENTER_HEAL_DEFAULT[type]);
            value -= damage / 100;
            value -= zoneStates(type, 'enterState' + side) * ZONE_STATE_COST;
            if (ctx.user.hpRate() < 1) value += Math.min(heal / 100, 1 - ctx.user.hpRate()) * 0.5;
        });
        return value;
    }

    function adjacentOpponents(ctx, x, y, except) {
        var count = 0;
        ctx.opponents.forEach(function (unit) {
            if (unit === except) return;
            if ($gameMap.distance(x, y, unit.event.posX(), unit.event.posY()) === 1) count++;
        });
        return count;
    }

    function alliesNear(ctx, x, y) {
        var count = 0;
        ctx.allies.forEach(function (unit) {
            if ($gameMap.distance(x, y, unit.event.posX(), unit.event.posY()) <= ALLY_RADIUS) count++;
        });
        return Math.min(count, 3) / 3;
    }

    function stepsTo(x, y) {
        var cell = $gameTemp.MoveTable(x, y);
        return cell && cell[1] ? Math.max(0, cell[1].length - 1) : 0;
    }

    //=========================================================================
    // Contra-ataque (mesma regra do srpgMapCounter / srpgCntInRange)
    //=========================================================================

    function counterOf(target, item, x, y) {
        var battler = target.battler;
        if (!canThreaten(battler) || item.meta.srpgUncounterable) return null;
        var rate = clamp01(battler.dirCnt ? battler.dirCnt() : battler.cnt);
        if (rate <= 0) return null;
        var counterId = battler.counterSkillId ? battler.counterSkillId() : 0;
        var reach = Number($gameSystem.srpgUnitSkillRange([target.type, battler], counterId > 0 ? counterId : 1)) || 1;
        if ($gameMap.distance(x, y, target.event.posX(), target.event.posY()) > reach) return null;
        var skill = $dataSkills[counterId > 0 ? counterId : battler.attackSkillId()];
        if (!skill || !battler.canPaySkillCost(skill) || battler.isSkillSealed(skill.id)) return null;
        return { rate: rate, skill: skill };
    }

    //=========================================================================
    // Nota de uma casa
    //=========================================================================

    // cand: { x, y, target (unidade ou null), focusX/focusY, range, item,
    //         kill (chance de derrotar o alvo), approach (so andando) }
    function scoreTile(ctx, plan, cand) {
        var w = plan.w;
        var scale = cand.approach ? APPROACH_SCALE : 1;
        var parts = { passos: -STEP_COST * stepsTo(cand.x, cand.y) };
        var melee = plan.model === 'corpo' || plan.model === 'agressivo';
        var except = !cand.approach && melee && cand.target && cand.target.type !== ctx.side ? cand.target : null;
        var adjWeight = cand.approach ? Math.max(w.adj, APPROACH_ADJ_MIN) : w.adj;
        parts.colado = -adjWeight * adjacentOpponents(ctx, cand.x, cand.y, except) * scale;
        if (!cand.approach && w.keep > 0 && cand.range > 1 && cand.focusX !== undefined) {
            var dist = $gameMap.distance(cand.x, cand.y, cand.focusX, cand.focusY);
            parts.alcance = w.keep * Math.min(dist, cand.range) / cand.range;
        }
        parts.casa = tileValue(ctx, cand.x, cand.y) * scale;
        if (plan.level >= 2) {
            var kill = cand.kill || 0;
            var danger = dangerAt(ctx, plan.level, cand.x, cand.y, cand.target, kill);
            parts.perigo = -danger * w.danger * ctx.caution * DANGER_SCALE * scale;
            if (!cand.approach && cand.target && cand.target.type !== ctx.side) {
                var counter = counterOf(cand.target, cand.item, cand.x, cand.y);
                if (counter) {
                    var hurt = L2_COUNTER;
                    if (plan.level >= 3) {
                        var hit = expectedHit(cand.target.battler, counter.skill, ctx.user);
                        hurt = hit.damage / ctx.hp + hit.states;
                    }
                    parts.revide = -w.counter * counter.rate * hurt * (1 - kill);
                }
            }
            if (plan.level >= 3) {
                if (danger >= 0.9) parts.morte = -LETHAL_COST * w.danger * scale;
                parts.aliados = w.ally * alliesNear(ctx, cand.x, cand.y) * scale;
            }
        }
        var total = 0;
        Object.keys(parts).forEach(function (key) {
            total += parts[key];
        });
        return { total: total, parts: parts };
    }

    function pickBest(list) {
        var best = [];
        var bestScore = -Infinity;
        list.forEach(function (entry) {
            if (entry.score > bestScore + 1e-9) {
                bestScore = entry.score;
                best = [entry];
            } else if (Math.abs(entry.score - bestScore) <= 1e-9) {
                best.push(entry);
            }
        });
        return best.length ? best[Math.floor(Math.random() * best.length)] : null;
    }

    function logDecision(kind, ctx, plan, list, chosen) {
        if (!LOG || !chosen) return;
        var top = list.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 4);
        console.log('[DT_SmartAI] ' + kind + ' ev' + ctx.event.eventId() + ' ' + ctx.user.name() +
            ' nivel ' + plan.level + ' ' + plan.model + ' -> (' + chosen.x + ',' + chosen.y + ')' +
            (chosen.target ? ' alvo ev' + chosen.target.event.eventId() : ''));
        top.forEach(function (entry) {
            var parts = Object.keys(entry.parts).map(function (key) {
                return key + ' ' + entry.parts[key].toFixed(2);
            }).join(', ');
            console.log('   (' + entry.x + ',' + entry.y + ') ' + entry.score.toFixed(2) + ' = ' + parts);
        });
    }

    //=========================================================================
    // Atacando: alvo de unidade
    //=========================================================================

    function positionsFor(event) {
        var seen = {};
        return $gameTemp.RangeMoveTable(event.posX(), event.posY()).filter(function (pos) {
            var key = tileKey(pos.x, pos.y);
            if (seen[key]) return false;
            seen[key] = true;
            return true;
        });
    }

    // Notas do <aiTarget> de cada casa; so ficam as perto da melhor (o
    // <aiTarget> pode usar distancia/casa de proposito).
    function scoredPositions(user, action, unit) {
        var list = positionsFor(unit.event).map(function (pos) {
            return { x: pos.x, y: pos.y, ai: Number(unit.event.targetScore(user, action, pos)) || 0 };
        }).filter(function (entry) {
            return entry.ai > 0;
        });
        var best = list.reduce(function (max, entry) { return Math.max(max, entry.ai); }, 0);
        return {
            best: best,
            list: list.filter(function (entry) { return entry.ai >= best * (1 - POS_TOLERANCE); })
        };
    }

    function killChance(ctx, plan, action, unit) {
        if (plan.level < 3 || unit.type === ctx.side) return 0;
        var hit = expectedHit(ctx.user, action.item(), unit.battler);
        return hit.raw >= unit.battler.hp ? hit.hit : 0;
    }

    function refineUnitTarget(ctx, plan, action, target) {
        var original = unitOfEvent(ctx, target);
        if (!original) return target;
        var item = action.item();
        var candidates = [original];
        var priority = $gameTemp.isSrpgPriorityTarget();
        if (plan.level >= 3 && priority !== target && TARGET_TOLERANCE > 0) {
            candidates = ctx.opponents.concat(ctx.allies).filter(function (unit) {
                return $gameTemp.RangeMoveTable(unit.event.posX(), unit.event.posY()).length > 0;
            });
            if (candidates.indexOf(original) < 0) candidates.push(original);
        }
        var scored = candidates.map(function (unit) {
            return { unit: unit, pos: scoredPositions(ctx.user, action, unit) };
        }).filter(function (entry) {
            return entry.pos.best > 0;
        });
        var bestAi = scored.reduce(function (max, entry) { return Math.max(max, entry.pos.best); }, 0);
        if (bestAi <= 0) return target;
        var range = safeRange(ctx.user, item);
        var list = [];
        scored.forEach(function (entry) {
            var unit = entry.unit;
            if (unit !== original && entry.pos.best < bestAi * (1 - TARGET_TOLERANCE)) return;
            var kill = killChance(ctx, plan, action, unit);
            var bonus = 0;
            if (plan.level >= 3) bonus = entry.pos.best / bestAi + KILL_BONUS * kill * plan.w.kill;
            entry.pos.list.forEach(function (pos) {
                var result = scoreTile(ctx, plan, {
                    x: pos.x, y: pos.y, target: unit, focusX: unit.event.posX(), focusY: unit.event.posY(),
                    range: range, item: item, kill: kill
                });
                if (bonus) result.parts.alvo = bonus;
                list.push({ x: pos.x, y: pos.y, target: unit, score: result.total + bonus, parts: result.parts });
            });
        });
        var chosen = pickBest(list);
        if (!chosen) return target;
        logDecision('ataque', ctx, plan, list, chosen);
        $gameTemp.setTargetEvent(chosen.target.event);
        $gameTemp.setAIPos({ x: chosen.x, y: chosen.y });
        return chosen.target.event;
    }

    //=========================================================================
    // Atacando: area (mesmo centro e direcao que o SRPG_AIControl escolheu)
    //=========================================================================

    function refineAreaTarget(ctx, plan, action, target) {
        var center = $gameTemp.AITargetPos();
        var origin = $gameTemp.AIPos();
        if (!center || !origin) return target;
        var r = action.area();
        var mr = action.minArea();
        var shape = $gameTemp.correctShape(ctx.user, action.areaType());
        var selfIn = function (pos, dir) {
            return $gameMap.inArea(pos.x - center.x, pos.y - center.y, r, mr, shape, dir);
        };
        var originDir = $gameMap.dirBetween(origin.x, origin.y, center.x, center.y);
        var originSelf = selfIn(origin, originDir);
        var range = safeRange(ctx.user, action.item());
        var list = [];
        positionsFor({ posX: function () { return center.x; }, posY: function () { return center.y; } })
            .forEach(function (pos) {
                var dir = $gameMap.dirBetween(pos.x, pos.y, center.x, center.y);
                if (dir !== originDir || selfIn(pos, dir) !== originSelf) return;
                var result = scoreTile(ctx, plan, {
                    x: pos.x, y: pos.y, target: null, focusX: center.x, focusY: center.y,
                    range: range, item: action.item()
                });
                list.push({ x: pos.x, y: pos.y, score: result.total, parts: result.parts });
            });
        var chosen = pickBest(list);
        if (!chosen) return target;
        logDecision('area', ctx, plan, list, chosen);
        $gameTemp.setAIPos({ x: chosen.x, y: chosen.y });
        return target;
    }

    var _Scene_Map_srpgAITarget = Scene_Map.prototype.srpgAITarget;
    Scene_Map.prototype.srpgAITarget = function (user, event, action) {
        var target = _Scene_Map_srpgAITarget.call(this, user, event, action);
        if (!target || !user || !event || !action || !action.item()) return target;
        var item = action.item();
        if (item.meta.notUseAfterMove || isConfused(user)) return target;
        var plan = planFor(user, event, item);
        if (!isActive(plan)) return target;
        var isArea = !!(action.area && action.area() > 0);
        // Habilidade em si mesmo sem casa definida: o srpgAIPosition decide.
        if (!isArea && target === event && !$gameTemp.AIPos()) return target;
        try {
            var ctx = contextFor(user, event);
            return isArea ? refineAreaTarget(ctx, plan, action, target) : refineUnitTarget(ctx, plan, action, target);
        } catch (e) {
            console.error('[DT_SmartAI] srpgAITarget', e);
            return target;
        }
    };

    //=========================================================================
    // Sem alvo no turno: avancar sem colar
    //=========================================================================

    // Caminho (custo de terreno) ate o oponente mais proximo, de todas as
    // casas, com as regras de passagem de quem anda.
    function distanceField(ctx) {
        var width = $gameMap.width();
        var height = $gameMap.height();
        var dist = [];
        for (var i = 0; i < width * height; i++) dist.push(Infinity);
        var event = ctx.event;
        var user = ctx.user;
        var tag = user.srpgThroughTag();
        var special = user.getSpecialMoveCosts ? user.getSpecialMoveCosts() : undefined;
        var heap = [];
        function push(cost, x, y) {
            heap.push([cost, x, y]);
            var i = heap.length - 1;
            while (i > 0) {
                var parent = (i - 1) >> 1;
                if (heap[parent][0] <= heap[i][0]) break;
                var tmp = heap[parent];
                heap[parent] = heap[i];
                heap[i] = tmp;
                i = parent;
            }
        }
        function pop() {
            var top = heap[0];
            var last = heap.pop();
            if (heap.length > 0) {
                heap[0] = last;
                var i = 0;
                for (;;) {
                    var l = i * 2 + 1;
                    var r = l + 1;
                    var m = i;
                    if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
                    if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
                    if (m === i) break;
                    var tmp = heap[m];
                    heap[m] = heap[i];
                    heap[i] = tmp;
                    i = m;
                }
            }
            return top;
        }
        ctx.opponents.forEach(function (unit) {
            if (!unit.event.isTargetValid || unit.event.isTargetValid()) {
                dist[unit.event.posY() * width + unit.event.posX()] = 0;
                push(0, unit.event.posX(), unit.event.posY());
            }
        });
        while (heap.length > 0) {
            var cell = pop();
            var cost = cell[0];
            if (cost > dist[cell[2] * width + cell[1]] || cost > FIELD_LIMIT) continue;
            for (var d = 2; d < 10; d += 2) {
                if (!event.srpgMoveCanPass(cell[1], cell[2], d, tag, special)) continue;
                var nx = $gameMap.roundXWithDirection(cell[1], d);
                var ny = $gameMap.roundYWithDirection(cell[2], d);
                var step = Number($gameMap.srpgMoveCost(nx, ny, tag, special)) || 1;
                var next = cost + step;
                if (next < dist[ny * width + nx]) {
                    dist[ny * width + nx] = next;
                    push(next, nx, ny);
                }
            }
        }
        return function (x, y) {
            return dist[y * width + x];
        };
    }

    function maxOffensiveRange(battler) {
        return offensiveSkills(battler).reduce(function (max, skill) {
            return Math.max(max, safeRange(battler, skill));
        }, 1);
    }

    function idealDistance(plan, battler) {
        switch (plan.model) {
        case 'distancia': return maxOffensiveRange(battler);
        case 'cauteloso': return maxOffensiveRange(battler) + 1;
        case 'suporte': return 3;
        default: return 1;
        }
    }

    function refineApproach(user, event, action) {
        var item = action && action.item ? action.item() : null;
        var selfSupport = item && isFriendSkill(item) && $gameTemp.targetEvent() === event;
        var plan = planFor(user, event, selfSupport ? item : null);
        if (!isActive(plan)) return;
        var ctx = contextFor(user, event);
        if (ctx.opponents.length === 0) return;
        var tiles = $gameTemp.validMoveList(event.isAvoidDamageFloor());
        if (tiles.length <= 1) return;
        var field = distanceField(ctx);
        var reachable = tiles.filter(function (pos) { return field(pos[0], pos[1]) < Infinity; });
        if (reachable.length === 0) return;
        var ideal = idealDistance(plan, user);
        var list = reachable.map(function (pos) {
            var result = scoreTile(ctx, plan, { x: pos[0], y: pos[1], target: null, approach: true });
            result.parts.avanco = -plan.w.prog * Math.max(0, field(pos[0], pos[1]) - ideal);
            return { x: pos[0], y: pos[1], score: result.total + result.parts.avanco, parts: result.parts };
        });
        var chosen = pickBest(list);
        if (!chosen) return;
        logDecision('andar', ctx, plan, list, chosen);
        $gameTemp.setAIPos({ x: chosen.x, y: chosen.y });
    }

    var _Scene_Map_srpgAIPosition = Scene_Map.prototype.srpgAIPosition;
    Scene_Map.prototype.srpgAIPosition = function (user, event, action) {
        _Scene_Map_srpgAIPosition.call(this, user, event, action);
        if (!user || !event || isConfused(user)) return;
        if (String(user.battleMode()) !== 'nearestOpponent') return;
        if ($gameTemp.isSrpgPriorityTarget()) return;
        try {
            refineApproach(user, event, action);
        } catch (e) {
            console.error('[DT_SmartAI] srpgAIPosition', e);
        }
    };

    // Uma decisao por unidade: o contexto vale so dentro do srpgAICommand.
    var _Scene_Map_srpgAICommand = Scene_Map.prototype.srpgAICommand;
    Scene_Map.prototype.srpgAICommand = function () {
        _decision = null;
        try {
            return _Scene_Map_srpgAICommand.apply(this, arguments);
        } finally {
            _decision = null;
        }
    };

    window.DTSmartAI = {
        plan: function (battler, skillId) {
            var event = battler && battler.event ? battler.event() : null;
            return planFor(battler, event, skillId ? $dataSkills[skillId] : null);
        },
        models: MODELS,
        clearCache: function () {
            _cache = {};
            _cacheSize = 0;
        }
    };
})();
