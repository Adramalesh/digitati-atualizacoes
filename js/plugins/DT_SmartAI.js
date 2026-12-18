//=============================================================================
// DT_SmartAI.js
//=============================================================================
/*:
 * @plugindesc v2.0 IA SRPG: niveis, modelos de movimento, perfis de
 * comportamento por unidade, habitos do jogador e MCTS. Abaixo do DT_AISelfTarget.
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
 * automatico). O data/DT_SmartAI.json (Criador) manda sobre este.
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
 * da para acertar, sorteia uma. Este plugin escolhe a CASA pelo nivel de
 * inteligencia e pelo modelo de movimento e, com PERFIL, tambem decide o
 * ALVO e a HABILIDADE pelo jeito da unidade (Bruto, Cacador, Matilha...).
 *
 * Configuracao geral: data/DT_SmartAI.json, editado no Criador do Banco de
 * Dados (secao "IA geral"). Sem o arquivo, valem os parametros acima.
 *
 * ============================================================================
 * Niveis de inteligencia
 * ============================================================================
 *
 *   0 Original     Sem mudanca (sorteio do SRPG_AIControl).
 *   1 Basico       Nao cola nos oponentes sem motivo; quem ataca de longe
 *                  usa o alcance maximo; evita chao que causa dano e zonas
 *                  ruins (SRPG_FieldZones); prefere andar menos.
 *   2 Tatico       + quantos oponentes alcancam a casa no proximo turno,
 *                  pesado pelo nivel deles; contra-ataque do alvo.
 *   3 Estrategico  + dano esperado de cada oponente, estados negativos,
 *                  risco de morrer, chance de derrotar o alvo, aliados perto
 *                  e troca de alvo dentro da Tolerancia de alvo.
 *
 * Nota do inimigo, ator, classe ou evento do mapa:  <DT IA Nivel: 3>
 * Tambem vale na habilidade (manda sobre a unidade).
 *
 * ============================================================================
 * Modelos de movimento
 * ============================================================================
 *
 *   <DT IA Movimento: corpo|distancia|suporte|agressivo|cauteloso|original|auto>
 *
 * ============================================================================
 * Perfis de comportamento (v2.0)
 * ============================================================================
 *
 * Nota do inimigo, ator, classe ou evento do mapa (evento > classe >
 * ator/inimigo > Perfil padrao):
 *   <DT IA Perfil: bruto>
 *
 *   bruto         Sempre avanca, ignora o perigo, bate no mais proximo e
 *                 prefere a habilidade de mais dano.
 *   oportunista   So sai do lugar se alcanca alguem neste turno; prefere
 *                 quem tem menos HP (antes da defesa).
 *   covarde       Avanca evitando quem da mais dano. Com HP baixo recua
 *                 ate um aliado que cura (ou para longe) e so ataca de casa
 *                 sem perigo.
 *   vigilante     Guarda a casa onde comeca. So ataca quem entra na zona
 *                 (<DT IA Zona: N>, sem a tag = andar + alcance) e volta
 *                 ao posto. Se levar dano de fora, revida quem bateu.
 *   cacador       Vai atras de Tamers e Healers; evita Tanques; sem alvo
 *                 valioso, o que fica com menos HP depois do golpe.
 *   sniper        Alvos valiosos, do alcance maximo; evita so o perigo de
 *                 curta distancia (alcance 1-2).
 *   suporte       Longe dos oponentes, perto dos aliados; prefere cura,
 *                 buff e debuff.
 *   guardacostas  Anda com o parceiro (<DT IA Parceiro: id do inimigo>, sem
 *                 a tag = aliado mais proximo), bate no mesmo alvo pelo outro
 *                 lado e prefere ajudar o parceiro com suporte.
 *   matilha       Espera ate N membros da matilha (<DT IA Matilha: N>,
 *                 padrao do Criador) alcancarem o mesmo oponente no turno e
 *                 entao atacam juntos, cercando.
 *   sabio         MCTS de 2 rodadas (resposta do jogador + proximo turno da
 *                 IA), com os habitos do jogador: isca, recuo tatico e
 *                 guardar habilidade cara.
 *   fdp           MCTS de 1 rodada + controle de espaco: tira casas e alvos
 *                 do jogador (bloqueia corredor, corta caminho).
 *   nenhum        Sem perfil, mesmo com Perfil padrao.
 *
 * Com perfil, o nivel e o modelo de movimento vem do perfil, e o <aiMove>
 * do inimigo/ator/classe e ignorado (o perfil manda no movimento). Continuam
 * valendo: <aiMove> escrito no proprio evento do mapa e os modos de roteiro
 * do evento (<mode:stand>, aimingEvent/aimingActor, region, position).
 *
 * A formula da habilidade vira FILTRO: em habilidade ofensiva, se o
 * <aiTarget> da habilidade der 0 ou menos para um alvo, ele continua fora
 * (ex.: "nao envenenar quem ja esta envenenado"). Se der mais que 0, quem
 * decide entre os alvos e o perfil. Cura, buff e habilidade em si mesmo
 * continuam so com a formula da habilidade. Para a formula mandar sozinha
 * numa habilidade:  <DT IA Perfil: ignorar>  na nota da habilidade.
 *
 * Papeis (Cacador, Sniper, Suporte, Covarde, MCTS):
 *   <DT Papel: tamer|healer|tanque|comum>  no ator, classe ou inimigo.
 *   Sem a tag: healer = tem cura de HP em aliado; tanque = DEF + HP bem
 *   acima da media do lado dele; tamer so pela tag.
 *
 * ============================================================================
 * Habitos do jogador e MCTS
 * ============================================================================
 *
 * A cada acao de um agente controlado pelo jogador, o plugin aprende em quem
 * ele bate (papel e HP), se finaliza, se concentra golpes, a distancia e
 * quanto anda. Fica no save. Sabio e FDP simulam as respostas do jogador com
 * esses habitos (busca em arvore Monte Carlo, UCT/PUCT) dentro do tempo do
 * Criador (padrao 60 ms por unidade). No nivel 3, o perigo tambem pesa pela
 * chance de o jogador realmente atacar aquela unidade.
 *
 * Console: DTSmartAI.plan(battler, skillId), DTSmartAI.habits(),
 * DTSmartAI.resetHabits(), DTSmartAI.settings(), DTSmartAI.role(battler).
 *
 * ============================================================================
 * O que nao mexe
 * ============================================================================
 *
 * - Sem perfil: alvo e habilidade como antes.
 * - Alvo prioritario (aiAiming), unidade confusa/hackeada, habilidades
 *   <notUseAfterMove>: como antes. Sem perfil, <aiMove> que nao e
 *   nearestOpponent tambem fica como antes.
 */

(function () {
    'use strict';

    var LEVEL_KEYS = ['DT IA Nivel', 'DT IA Nível'];
    var MODEL_KEYS = ['DT IA Movimento'];
    var PROFILE_KEYS = ['DT IA Perfil'];
    var ROLE_KEYS = ['DT Papel'];
    var ZONE_KEYS = ['DT IA Zona'];
    var PARTNER_KEYS = ['DT IA Parceiro'];
    var PACK_KEYS = ['DT IA Matilha'];
    var LEVEL_NAMES = { original: 0, basico: 1, tatico: 2, estrategico: 3 };

    var SETTINGS_FILE = 'DT_SmartAI.json';
    var HABITS_STORAGE = 'DT_SmartAI_habitos';

    var PARAMS = PluginManager.parameters('DT_SmartAI');
    var CORE_PARAMS = PluginManager.parameters('SRPG_core');
    var TURN_VAR = Number(CORE_PARAMS['turnVarID'] || 3);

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
        cauteloso: { adj: 1.2,  keep: 0.2,  danger: 2.0, counter: 1.5, ally: 0.30, prog: 0.6, kill: 1.0 },
        // So pelos perfis:
        bruto:     { adj: 0,    keep: 0,    danger: 0,   counter: 0,   ally: 0,    prog: 1.5, kill: 1.5, noAdjMin: true },
        sniper:    { adj: 1.2,  keep: 0.4,  danger: 1.2, counter: 1.2, ally: 0.15, prog: 0.8, kill: 1.0, shortOnly: true }
    };
    var MODEL_ALIASES = {
        corpo: 'corpo', melee: 'corpo',
        distancia: 'distancia', ranged: 'distancia', atirador: 'distancia',
        suporte: 'suporte', support: 'suporte',
        agressivo: 'agressivo', aggressive: 'agressivo',
        cauteloso: 'cauteloso', cautious: 'cauteloso',
        original: 'original', auto: 'auto'
    };

    // level: nivel fixo; levelMin: piso; model: modelo fixo; mcts: rodadas.
    var PROFILES = {
        bruto:        { level: 1, model: 'bruto' },
        oportunista:  { levelMin: 1 },
        covarde:      { level: 3, model: 'cauteloso' },
        vigilante:    { levelMin: 1 },
        cacador:      { levelMin: 2 },
        sniper:       { levelMin: 2, model: 'sniper' },
        suporte:      { levelMin: 2, model: 'suporte' },
        guardacostas: { levelMin: 2 },
        matilha:      { levelMin: 2 },
        sabio:        { level: 3, mcts: 2 },
        fdp:          { level: 3, mcts: 1 }
    };
    var PROFILE_ALIASES = {
        bruto: 'bruto', brute: 'bruto',
        oportunista: 'oportunista', opportunist: 'oportunista',
        covarde: 'covarde', coward: 'covarde',
        vigilante: 'vigilante', guarda: 'vigilante', sentinela: 'vigilante',
        cacador: 'cacador', hunter: 'cacador',
        sniper: 'sniper', atirador: 'sniper',
        suporte: 'suporte', support: 'suporte',
        guardacostas: 'guardacostas', bodyguard: 'guardacostas',
        matilha: 'matilha', pack: 'matilha',
        sabio: 'sabio', sage: 'sabio',
        fdp: 'fdp', filhodaputa: 'fdp',
        nenhum: 'nenhum', none: 'nenhum', semperfil: 'nenhum',
        ignorar: 'ignorar', ignore: 'ignorar'
    };
    var ROLE_ALIASES = {
        tamer: 'tamer', humano: 'tamer',
        healer: 'healer', curandeiro: 'healer', cura: 'healer',
        tanque: 'tanque', tank: 'tanque',
        comum: 'comum', normal: 'comum', automatico: null, auto: null
    };
    var ROLE_VALUE = { tamer: 2.0, healer: 1.6, tanque: 0.8, comum: 1.0 };
    var ROLES = ['tamer', 'healer', 'tanque', 'comum'];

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
    var CACHE_LIMIT = 2000;
    var TANK_RATIO = 1.3;       // tanque automatico: (DEF + HP) >= 1.3x a media do lado

    // MCTS
    var MCTS_UCB_C = 1.4;
    var MCTS_PUCT_C = 1.2;
    var MCTS_MAX_ITER = 6000;
    var MCTS_MAX_SKILLS = 6;
    var MCTS_MAX_AI = 4;
    var MCTS_MAX_OPP = 6;
    var MCTS_FOCUS_FOLLOW = 0.85;
    var MCTS_MIN_PER_ROOT = 30;

    // Formulas que mudam o jogo ao rodar (estado, HP, variavel...).
    var UNSAFE_FORMULA = /\b(add|remove|erase|gain|set|clear|change|force|start|request|push|pull|teleport|swap|forward|backward)\w*\s*\(|(^|[^=!<>])=($|[^=>])|\+\+|--/;
    var FRIEND_SCOPES = [7, 8, 9, 10, 11];
    var HP_DAMAGE_TYPES = [1, 5];
    var ALL_AREA_SHAPES = ['allactor', 'allenemy', 'allfriend', 'allopponent'];
    var BLOCKING_TYPES = ['actor', 'enemy', 'playerEvent'];

    var _cache = {};
    var _cacheSize = 0;
    var _decision = null;
    var _inDecision = false;
    var _forced = null;
    var _turn = { key: null, targets: {}, packFocus: {}, playerTargets: {} };
    var _attackedThisAction = false;

    //=========================================================================
    // Utilidades
    //=========================================================================

    function now() {
        return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }

    function percentValue(raw, fallback) {
        var value = Number(raw);
        return (raw === undefined || raw === null || isNaN(value) || String(raw).trim() === '' ? fallback : value) / 100;
    }

    function numberValue(raw, fallback, min, max) {
        var value = Number(raw);
        if (raw === undefined || raw === null || String(raw).trim() === '' || isNaN(value)) value = fallback;
        return Math.max(min, Math.min(max, value));
    }

    function clamp01(value) {
        return Math.max(0, Math.min(1, Number(value) || 0));
    }

    function plainText(raw) {
        var text = String(raw || '').trim().toLowerCase();
        if (text.normalize) text = text.normalize('NFD').replace(/[̀-ͯ]/g, '');
        return text;
    }

    function compactText(raw) {
        return plainText(raw).replace(/[\s_-]+/g, '');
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

    function profileName(raw) {
        if (!raw) return null;
        return PROFILE_ALIASES[compactText(raw)] || null;
    }

    function roleName(raw) {
        if (!raw) return null;
        var key = compactText(raw);
        return Object.prototype.hasOwnProperty.call(ROLE_ALIASES, key) ? ROLE_ALIASES[key] : null;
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

    function isOffensiveSkill(skill) {
        return skill.scope >= 1 && skill.scope <= 6;
    }

    function isDamageSkill(skill) {
        return isOffensiveSkill(skill) && HP_DAMAGE_TYPES.indexOf(skill.damage.type) >= 0;
    }

    function isHealSkill(skill) {
        if (!skill || !isFriendSkill(skill) || skill.scope === 11) return false;
        if (skill.damage && skill.damage.type === 3) return true;
        return (skill.effects || []).some(function (effect) {
            return effect.code === Game_Action.EFFECT_RECOVER_HP && (effect.value1 > 0 || effect.value2 > 0);
        });
    }

    function isAreaSkill(skill) {
        return (Number(skill.meta.srpgAreaRange) || 0) > 0;
    }

    function dist(x1, y1, x2, y2) {
        return $gameMap.distance(x1, y1, x2, y2);
    }

    function unitDist(a, b) {
        return dist(a.event.posX(), a.event.posY(), b.event.posX(), b.event.posY());
    }

    function shuffle(list) {
        for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = list[i];
            list[i] = list[j];
            list[j] = tmp;
        }
        return list;
    }

    //=========================================================================
    // Configuracao (plugins.js + data/DT_SmartAI.json do Criador)
    //=========================================================================

    var S = {};

    function has(obj, key) {
        return obj && Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== null && obj[key] !== '';
    }

    function applySettings(json) {
        json = json && typeof json === 'object' ? json : {};
        S.level = levelValue(has(json, 'nivelPadrao') ? json.nivelPadrao : PARAMS['Nivel padrao'], 2);
        S.model = modelName(has(json, 'modeloPadrao') ? json.modeloPadrao : PARAMS['Modelo padrao']) || 'auto';
        S.danger = percentValue(has(json, 'pesoPerigo') ? json.pesoPerigo : PARAMS['Peso do perigo'], 100);
        S.tolerance = percentValue(has(json, 'toleranciaAlvo') ? json.toleranciaAlvo : PARAMS['Tolerancia de alvo'], 20);
        S.log = has(json, 'console') ? json.console === true || json.console === 'true' : String(PARAMS['Mostrar no console']) === 'true';
        var profile = profileName(json.perfilPadrao);
        S.profile = profile && PROFILES[profile] ? profile : null;
        S.cowardHp = numberValue(json.covardeHp, 40, 5, 95) / 100;
        S.packMin = Math.round(numberValue(json.matilhaMin, 2, 2, 6));
        S.mctsMs = numberValue(json.tempoMs, 60, 10, 500);
        S.mctsRoot = Math.round(numberValue(json.raizMcts, 12, 4, 30));
        S.habitDecay = numberValue(json.esquecimento, 10, 1, 50) / 100;
        S.learn = json.aprenderHabitos !== false;
        S.resetOnNew = json.zerarHabitosNovoJogo !== false;
    }

    applySettings(null);

    function loadSettingsFile(done) {
        try {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', 'data/' + SETTINGS_FILE);
            xhr.overrideMimeType('application/json');
            xhr.onload = function () {
                if (xhr.status < 400 && xhr.responseText) {
                    try {
                        applySettings(JSON.parse(xhr.responseText));
                    } catch (e) {
                        console.warn('[DT_SmartAI] ' + SETTINGS_FILE + ' ilegivel (' + e.message + '); usando o plugins.js.');
                    }
                }
                if (done) done(S);
            };
            xhr.onerror = function () {
                if (done) done(S);
            };
            xhr.send();
        } catch (e) {
            if (done) done(S);
        }
    }

    loadSettingsFile();

    //=========================================================================
    // Nivel, modelo e perfil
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

    function eventOf(battler) {
        if (!battler) return null;
        try {
            if (battler.event) {
                var ev = battler.event();
                if (ev) return ev;
            }
        } catch (e) {
            // sem evento
        }
        var active = $gameTemp.activeEvent ? $gameTemp.activeEvent() : null;
        if (active) {
            var unit = $gameSystem.EventToUnit(active.eventId());
            if (unit && unit[1] === battler) return active;
        }
        return null;
    }

    // Perfil da unidade (null = sem perfil).
    function profileOf(battler, event) {
        if (!battler) return null;
        var name = profileName(unitTag(battler, event, PROFILE_KEYS));
        if (name === 'nenhum' || name === 'ignorar') return null;
        if (name && PROFILES[name]) return name;
        return S.profile;
    }

    function skillIgnoresProfile(skill) {
        return profileName(tagOf(skill, PROFILE_KEYS)) === 'ignorar';
    }

    // Habilidades que a unidade conhece (sem olhar custo).
    function knownSkills(battler) {
        var list = [];
        function add(skill) {
            if (skill && list.indexOf(skill) < 0) list.push(skill);
        }
        add($dataSkills[battler.attackSkillId()]);
        if (battler.isActor()) {
            battler.skills().forEach(add);
        } else if (battler.isEnemy()) {
            battler.enemy().actions.forEach(function (action) {
                add($dataSkills[action.skillId === 1 ? battler.attackSkillId() : action.skillId]);
            });
        }
        return list;
    }

    // Habilidades que a unidade pode usar agora.
    function usableSkills(battler) {
        return knownSkills(battler).filter(function (skill) {
            if (!battler.canPaySkillCost(skill)) return false;
            if (battler.isSkillSealed(skill.id) || battler.isSkillTypeSealed(skill.stypeId)) return false;
            if (battler.isActor() && !battler.isSkillWtypeOk(skill)) return false;
            return true;
        });
    }

    function offensiveSkills(battler) {
        return usableSkills(battler).filter(isOffensiveSkill);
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

    // Nivel, modelo e perfil para uma habilidade (ou para so andar, skill = null).
    function planFor(battler, event, skill) {
        var level = levelValue(tagOf(skill, LEVEL_KEYS) || unitTag(battler, event, LEVEL_KEYS), S.level);
        var model = modelName(tagOf(skill, MODEL_KEYS)) ||
            modelName(unitTag(battler, event, MODEL_KEYS)) ||
            S.model || 'auto';
        var profile = isConfused(battler) ? null : profileOf(battler, event);
        if (profile) {
            var def = PROFILES[profile];
            if (def.level !== undefined) {
                level = def.level;
            } else {
                level = Math.max(level, def.levelMin || 1);
            }
            model = def.model || 'auto';
        }
        if (model === 'auto') model = skill ? autoModelForSkill(battler, skill) : autoModelForUnit(battler);
        return { level: level, model: model, w: MODELS[model] || null, profile: profile };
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
        if (_inDecision && _decision && _decision.event === event && _decision.user === user) return _decision;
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
            self: { event: event, battler: user, type: side },
            hp: Math.max(1, user.hp),
            myLevel: levelOf(user),
            board: board,
            opponents: [],
            allies: [],
            threats: null,
            roles: {},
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
        if (event === ctx.event) return ctx.self;
        for (var i = 0; i < ctx.opponents.length; i++) {
            if (ctx.opponents[i].event === event) return ctx.opponents[i];
        }
        for (var j = 0; j < ctx.allies.length; j++) {
            if (ctx.allies[j].event === event) return ctx.allies[j];
        }
        return null;
    }

    function unitByEventId(ctx, eventId) {
        var event = $gameMap.event(eventId);
        return event ? unitOfEvent(ctx, event) : null;
    }

    //=========================================================================
    // Papeis: tamer, healer, tanque, comum
    //=========================================================================

    function roleTag(battler) {
        var sources = battler.isActor() ? [battler.actor(), battler.currentClass()] : [battler.enemy()];
        for (var i = 0; i < sources.length; i++) {
            var value = tagOf(sources[i], ROLE_KEYS);
            if (value) {
                var role = roleName(value);
                if (role) return role;
                if (compactText(value) === 'automatico' || compactText(value) === 'auto') return null;
            }
        }
        return null;
    }

    function hasHealSkill(battler) {
        return knownSkills(battler).some(isHealSkill);
    }

    function tankScore(battler, sideUnits) {
        if (sideUnits.length < 2) return 0;
        var sumDef = 0;
        var sumHp = 0;
        sideUnits.forEach(function (unit) {
            sumDef += Math.max(1, unit.battler.def);
            sumHp += Math.max(1, unit.battler.mhp);
        });
        var avgDef = sumDef / sideUnits.length;
        var avgHp = sumHp / sideUnits.length;
        return Math.max(1, battler.def) / avgDef + Math.max(1, battler.mhp) / avgHp;
    }

    function autoRole(battler, sideUnits) {
        if (hasHealSkill(battler)) return 'healer';
        if (tankScore(battler, sideUnits) >= TANK_RATIO * 2) return 'tanque';
        return 'comum';
    }

    function sideUnitsOf(ctx, unit) {
        if (unit.type === ctx.side) return [ctx.self].concat(ctx.allies);
        return ctx.opponents;
    }

    function roleOf(ctx, unit) {
        var id = unit.event.eventId();
        if (ctx.roles[id]) return ctx.roles[id];
        var role = roleTag(unit.battler) || autoRole(unit.battler, sideUnitsOf(ctx, unit));
        ctx.roles[id] = role;
        return role;
    }

    // Papel fora de uma decisao (habitos, console).
    function roleOfBattler(battler) {
        var tag = roleTag(battler);
        if (tag) return tag;
        var type = battler.isActor() ? 'actor' : 'enemy';
        var side = mapUnits().filter(function (unit) {
            return unit.type === type;
        });
        return autoRole(battler, side);
    }

    //=========================================================================
    // Memoria do turno (alvos das unidades da IA, foco da matilha)
    //=========================================================================

    function turnKey() {
        return $gameMap.mapId() + ':' + $gameVariables.value(TURN_VAR) + ':' + $gameSystem.isBattlePhase();
    }

    function turnMemo() {
        var key = turnKey();
        if (_turn.key !== key) {
            _turn = { key: key, targets: {}, packFocus: {}, playerTargets: {} };
        }
        return _turn;
    }

    //=========================================================================
    // Habitos do jogador
    //=========================================================================

    function newHabits() {
        return {
            v: 1,
            n: 0,
            chosen: { tamer: 0.25, healer: 0.25, tanque: 0.25, comum: 0.25 },
            avail: { tamer: 0.25, healer: 0.25, tanque: 0.25, comum: 0.25 },
            finish: 0.5,
            focus: 0.3,
            aggr: { low: 0.7, high: 0.9 },
            dist: {},
            moveUse: {},
            skills: {}
        };
    }

    function storedHabits() {
        try {
            var raw = window.localStorage ? window.localStorage.getItem(HABITS_STORAGE) : null;
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function storeHabits(h) {
        try {
            if (window.localStorage) window.localStorage.setItem(HABITS_STORAGE, JSON.stringify(h));
        } catch (e) {
            // sem localStorage
        }
    }

    function habits() {
        if (!$gameSystem) return newHabits();
        var h = $gameSystem._dtAIHabits;
        if (!h || h.v !== 1) {
            h = (!S.resetOnNew && storedHabits()) || newHabits();
            $gameSystem._dtAIHabits = h;
        }
        return h;
    }

    function ema(old, value, alpha) {
        return (1 - alpha) * (Number(old) || 0) + alpha * value;
    }

    function hpBand(battler) {
        return battler.hpRate() < 0.4 ? 'low' : 'high';
    }

    // Preferencia do jogador por bater nesse papel (1 = sem preferencia).
    function rolePref(role) {
        var h = habits();
        if (h.n < 5) return 1;
        var share = Math.max(0.05, h.avail[role] || 0.05);
        return Math.max(0.3, Math.min(3, (h.chosen[role] || 0) / share));
    }

    function recordPlayerAttack(actorEvent, actor, targetEvent, target, skill) {
        if (!S.learn || !actor || !target || !skill) return;
        var h = habits();
        var a = S.habitDecay;
        var role = roleOfBattler(target);
        var enemies = mapUnits().filter(function (unit) { return unit.type === 'enemy'; });
        var counts = { tamer: 0, healer: 0, tanque: 0, comum: 0 };
        enemies.forEach(function (unit) {
            counts[roleOfBattler(unit.battler)]++;
        });
        ROLES.forEach(function (r) {
            h.chosen[r] = ema(h.chosen[r], r === role ? 1 : 0, a);
            h.avail[r] = ema(h.avail[r], enemies.length ? counts[r] / enemies.length : 0.25, a);
        });
        h.finish = ema(h.finish, target.hpRate() <= 0.4 ? 1 : 0, a);
        var memo = turnMemo();
        var tid = targetEvent ? targetEvent.eventId() : 0;
        h.focus = ema(h.focus, memo.playerTargets[tid] ? 1 : 0, a);
        memo.playerTargets[tid] = true;
        var id = String(actor.actorId ? actor.actorId() : 0);
        if (actorEvent && targetEvent) {
            h.dist[id] = ema(h.dist[id] === undefined ? 1 : h.dist[id],
                dist(actorEvent.posX(), actorEvent.posY(), targetEvent.posX(), targetEvent.posY()), a);
        }
        recordMove(h, actorEvent, actor, a);
        h.aggr[hpBand(actor)] = ema(h.aggr[hpBand(actor)], 1, a);
        var skills = h.skills[id] || (h.skills[id] = {});
        Object.keys(skills).forEach(function (sid) {
            skills[sid] = ema(skills[sid], 0, a);
        });
        skills[skill.id] = ema(skills[skill.id] || 0, 1, a);
        h.n++;
        storeHabits(h);
    }

    function recordMove(h, actorEvent, actor, a) {
        if (!actorEvent || !$gameTemp.originalPos) return;
        var origin = $gameTemp.originalPos();
        if (!origin || origin[0] === undefined) return;
        var id = String(actor.actorId ? actor.actorId() : 0);
        var steps = dist(origin[0], origin[1], actorEvent.posX(), actorEvent.posY());
        var move = Math.max(1, Number(actor.srpgMove()) || 1);
        h.moveUse[id] = ema(h.moveUse[id] === undefined ? 0.7 : h.moveUse[id], Math.min(1, steps / move), a);
    }

    function recordPlayerWait(actorEvent, actor) {
        if (!S.learn || !actor) return;
        var h = habits();
        var a = S.habitDecay;
        recordMove(h, actorEvent, actor, a);
        h.aggr[hpBand(actor)] = ema(h.aggr[hpBand(actor)], 0, a);
        storeHabits(h);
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
                    range: safeRange(battler, skill),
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

    function coversTile(groups, x, y) {
        var key = tileKey(x, y);
        for (var i = 0; i < groups.length; i++) {
            if (groups[i].tiles[key]) return i;
        }
        return -1;
    }

    //=========================================================================
    // Dano esperado (nivel 3, perfis, MCTS)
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

    // { damage: dano medio (acerto x critico x golpes), raw: dano de todos os
    //   golpes que acertam, one: dano de um golpe, repeats, hit: chance de
    //   acertar, cri: chance de critico, mult: multiplicador do critico,
    //   states: estados em HP inteiro }
    function expectedHit(attacker, skill, target) {
        var key = 'D' + skill.id + '|' + attacker.isActor() + battlerSig(attacker) + '>' + battlerSig(target) +
            (attacker.isActor() ? attacker.actorId() : attacker.enemyId()) + '>' +
            (target.isActor() ? 'a' + target.actorId() : 'e' + target.enemyId());
        var cached = cacheGet(key);
        if (cached) return cached;
        var result = { damage: 0, raw: 0, one: 0, repeats: 1, hit: 0, cri: 0, mult: 1, states: 0 };
        try {
            var action = new Game_Action(attacker);
            action.setSkill(skill.id);
            result.hit = clamp01(action.itemHit(target) * (1 - action.itemEva(target)));
            var raw = formulaDamage(action, target, skill);
            if (raw === null) {
                var attack = $dataSkills[attacker.attackSkillId()];
                raw = attack && attack !== skill ? expectedHit(attacker, attack, target).one : 0;
            }
            var cri = skill.damage.critical ? clamp01(action.itemCri(target)) : 0;
            var mult = critMultiplier(action);
            var repeats = Math.max(1, Number(skill.repeats) || 1);
            result.one = raw;
            result.repeats = repeats;
            result.cri = cri;
            result.mult = mult;
            result.raw = raw * repeats;
            result.damage = raw * (1 + cri * (mult - 1)) * repeats * result.hit;
            result.states = stateValue(action, target, skill) * result.hit;
        } catch (e) {
            if (S.log) console.warn('[DT_SmartAI] estimativa', skill.id, e);
        }
        return cacheSet(key, result);
    }

    // Cura esperada de uma habilidade de aliado (HP).
    function expectedHeal(user, skill, target) {
        if (!isHealSkill(skill)) return 0;
        try {
            var action = new Game_Action(user);
            action.setSkill(skill.id);
            var value = 0;
            if (skill.damage.type === 3 && !UNSAFE_FORMULA.test(String(skill.damage.formula || ''))) {
                value = Math.abs(Number(action.srpgPredictionDamage(target)) || 0);
            }
            skill.effects.forEach(function (effect) {
                if (effect.code === Game_Action.EFFECT_RECOVER_HP) {
                    value += target.mhp * (effect.value1 || 0) + (effect.value2 || 0);
                }
            });
            return Math.min(value, target.mhp - target.hp);
        } catch (e) {
            return 0;
        }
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

    // No nivel 3, pesa o perigo pela chance de o jogador atacar esta unidade.
    function habitThreatWeight(ctx) {
        if (ctx.habitWeight !== undefined) return ctx.habitWeight;
        var weight = 1;
        if (ctx.side === 'enemy' && habits().n >= 10) {
            weight = Math.max(0.6, Math.min(1.6, rolePref(roleOf(ctx, ctx.self))));
        }
        ctx.habitWeight = weight;
        return weight;
    }

    // Perigo da casa: soma dos oponentes que alcancam. "without" tira (pela
    // chance de derrotar) o alvo que vai ser derrotado. shortOnly: so
    // oponentes de alcance 1-2 (Sniper).
    function dangerAt(ctx, level, x, y, without, killChance, shortOnly) {
        var key = tileKey(x, y);
        var total = 0;
        threatsOf(ctx).forEach(function (threat) {
            var value = 0;
            if (level >= 3) {
                var values = threatValues(ctx, threat);
                threat.groups.forEach(function (group, i) {
                    if (shortOnly && group.range > 2) return;
                    if (group.tiles[key]) value = Math.max(value, values[i]);
                });
            } else if (threat.groups.some(function (group) {
                return group.tiles[key] && !(shortOnly && group.range > 2);
            })) {
                value = L2_THREAT * threat.lf;
            }
            if (without && threat.unit === without) value *= 1 - killChance;
            total += value;
        });
        if (level >= 3) total *= habitThreatWeight(ctx);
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
            if (dist(x, y, unit.event.posX(), unit.event.posY()) === 1) count++;
        });
        return count;
    }

    function alliesNear(ctx, x, y) {
        var count = 0;
        ctx.allies.forEach(function (unit) {
            if (dist(x, y, unit.event.posX(), unit.event.posY()) <= ALLY_RADIUS) count++;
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
        if (dist(x, y, target.event.posX(), target.event.posY()) > reach) return null;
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
        var melee = plan.model === 'corpo' || plan.model === 'agressivo' || plan.model === 'bruto';
        var except = !cand.approach && melee && cand.target && cand.target.type !== ctx.side ? cand.target : null;
        var adjWeight = cand.approach && !w.noAdjMin ? Math.max(w.adj, APPROACH_ADJ_MIN) : w.adj;
        parts.colado = -adjWeight * adjacentOpponents(ctx, cand.x, cand.y, except) * scale;
        if (!cand.approach && w.keep > 0 && cand.range > 1 && cand.focusX !== undefined) {
            var d = dist(cand.x, cand.y, cand.focusX, cand.focusY);
            parts.alcance = w.keep * Math.min(d, cand.range) / cand.range;
        }
        parts.casa = tileValue(ctx, cand.x, cand.y) * scale;
        if (plan.level >= 2 && w.danger > 0) {
            var kill = cand.kill || 0;
            var danger = dangerAt(ctx, plan.level, cand.x, cand.y, cand.target, kill, w.shortOnly);
            parts.perigo = -danger * w.danger * ctx.caution * S.danger * scale;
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
        if (!S.log || !chosen) return;
        var top = list.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 4);
        console.log('[DT_SmartAI] ' + kind + ' ev' + ctx.event.eventId() + ' ' + ctx.user.name() +
            ' nivel ' + plan.level + ' ' + plan.model + (plan.profile ? ' perfil ' + plan.profile : '') +
            ' -> (' + chosen.x + ',' + chosen.y + ')' +
            (chosen.target ? ' alvo ev' + chosen.target.event.eventId() : ''));
        top.forEach(function (entry) {
            var parts = Object.keys(entry.parts).map(function (key) {
                return key + ' ' + entry.parts[key].toFixed(2);
            }).join(', ');
            console.log('   (' + entry.x + ',' + entry.y + ') ' + entry.score.toFixed(2) + ' = ' + parts);
        });
    }

    //=========================================================================
    // Perfis: posto do Vigilante, parceiro do Guarda-costas, foco da Matilha
    //=========================================================================

    function maxOffensiveRange(battler) {
        return offensiveSkills(battler).reduce(function (max, skill) {
            return Math.max(max, safeRange(battler, skill));
        }, 1);
    }

    function postOf(event) {
        var mapId = $gameMap.mapId();
        if (!event._dtPost || event._dtPost.map !== mapId) {
            event._dtPost = { map: mapId, x: event.posX(), y: event.posY() };
        }
        return event._dtPost;
    }

    function zoneOf(ctx) {
        var raw = unitTag(ctx.user, ctx.event, ZONE_KEYS);
        var value = parseInt(raw, 10);
        if (!isNaN(value) && value > 0) return value;
        return (Number(ctx.user.srpgMove()) || 0) + maxOffensiveRange(ctx.user);
    }

    function inZone(ctx, unit) {
        if (ctx.event._dtRevenge && unit.event.eventId() === ctx.event._dtRevenge) return true;
        var post = postOf(ctx.event);
        return dist(post.x, post.y, unit.event.posX(), unit.event.posY()) <= zoneOf(ctx);
    }

    function retreating(ctx, profile) {
        return profile === 'covarde' && ctx.user.hpRate() <= S.cowardHp;
    }

    function partnerOf(ctx) {
        if (ctx.partner !== undefined) return ctx.partner;
        var partner = null;
        var raw = unitTag(ctx.user, ctx.event, PARTNER_KEYS);
        var wanted = parseInt(raw, 10);
        var byDistance = ctx.allies.slice().sort(function (a, b) {
            return unitDist(ctx.self, a) - unitDist(ctx.self, b);
        });
        if (!isNaN(wanted) && wanted > 0) {
            partner = byDistance.filter(function (unit) {
                var b = unit.battler;
                return b.isEnemy() ? b.enemyId() === wanted : b.actorId() === wanted;
            })[0] || null;
        }
        if (!partner) {
            partner = byDistance.filter(function (unit) {
                return profileOf(unit.battler, unit.event) !== 'guardacostas';
            })[0] || byDistance[0] || null;
        }
        ctx.partner = partner;
        return partner;
    }

    function packMembers(ctx) {
        return [ctx.self].concat(ctx.allies.filter(function (unit) {
            return !isConfused(unit.battler) && profileOf(unit.battler, unit.event) === 'matilha';
        }));
    }

    function packNeed(ctx) {
        var raw = parseInt(unitTag(ctx.user, ctx.event, PACK_KEYS), 10);
        return !isNaN(raw) && raw >= 2 ? raw : S.packMin;
    }

    // Foco da matilha no turno: id do evento do oponente, 0 = esperar,
    // -1 = matilha pequena demais (age normal).
    function packFocus(ctx) {
        if (ctx.packFocus !== undefined) return ctx.packFocus;
        var memo = turnMemo();
        var members = packMembers(ctx);
        var need = Math.min(packNeed(ctx), members.length);
        if (members.length < 2 || need < 2) {
            ctx.packFocus = -1;
            return -1;
        }
        var saved = memo.packFocus[ctx.side];
        if (saved > 0) {
            var unit = unitByEventId(ctx, saved);
            if (unit && unit.type !== ctx.side && unit.battler.isAlive()) {
                ctx.packFocus = saved;
                return saved;
            }
        }
        var best = 0;
        var bestScore = -1;
        ctx.opponents.forEach(function (opp) {
            var x = opp.event.posX();
            var y = opp.event.posY();
            var count = members.filter(function (member) {
                return coversTile(opponentCoverage(ctx, member), x, y) >= 0;
            }).length;
            if (count < need) return;
            var score = count + (1 - opp.battler.hpRate());
            if (score > bestScore) {
                bestScore = score;
                best = opp.event.eventId();
            }
        });
        memo.packFocus[ctx.side] = best;
        ctx.packFocus = best;
        return best;
    }

    //=========================================================================
    // Perfis: nota de alvo
    //=========================================================================

    function maxOpponentHp(ctx) {
        if (ctx.maxOppHp !== undefined) return ctx.maxOppHp;
        ctx.maxOppHp = ctx.opponents.reduce(function (max, unit) {
            return Math.max(max, unit.battler.hp);
        }, 1);
        return ctx.maxOppHp;
    }

    function isHighValue(role) {
        return role === 'tamer' || role === 'healer';
    }

    // Lado oposto: o parceiro de um lado do alvo, eu do outro.
    function flankFactor(pos, target, ally) {
        if (!ally) return 1;
        var tx = target.event.posX();
        var ty = target.event.posY();
        var ax = ally.event.posX() - tx;
        var ay = ally.event.posY() - ty;
        if (Math.abs(ax) + Math.abs(ay) > 2) return 1;
        var px = pos.x - tx;
        var py = pos.y - ty;
        return ax * px + ay * py < 0 ? 1.5 : 1;
    }

    function backFactor(pos, target) {
        var dir = target.event.direction();
        var from = directionBetween(target.event.posX(), target.event.posY(), pos.x, pos.y);
        return dir === 10 - from ? 1.3 : 1;
    }

    function profileTargetValue(profile, ctx, user, action, unit, pos) {
        var item = action.item();
        var b = unit.battler;
        var hit = expectedHit(user, item, b);
        var hp = Math.max(1, b.hp);
        var dmgFrac = Math.min(1.5, hit.damage / hp);
        var kill = hit.raw >= b.hp ? hit.hit : 0;
        var role = roleOf(ctx, unit);
        var base = 1 + dmgFrac + 2 * kill + hit.states;
        var range = dist(pos.x, pos.y, unit.event.posX(), unit.event.posY());
        var maxRange = Math.max(1, safeRange(user, item));
        switch (profile) {
        case 'bruto':
            var near = dist(ctx.event.posX(), ctx.event.posY(), unit.event.posX(), unit.event.posY());
            return 10 / (1 + near) + 0.5 * dmgFrac + kill;
        case 'oportunista':
            return 1 + 4 * (1 - b.hp / maxOpponentHp(ctx)) + 2 * kill;
        case 'covarde':
            var value = base;
            var counter = counterOf(unit, item, pos.x, pos.y);
            if (counter) value *= 1 - 0.6 * counter.rate * (1 - kill);
            if (retreating(ctx, profile) && dangerAt(ctx, 3, pos.x, pos.y, unit, kill) > 0.001) return 0;
            return value;
        case 'vigilante':
            return inZone(ctx, unit) ? base : 0;
        case 'cacador':
            var hunt = isHighValue(role) ? 3 : role === 'tanque' ? 0.1 : 1;
            var after = Math.max(0, b.hp - hit.raw * hit.hit) / Math.max(1, b.mhp);
            return hunt * (1 + 2 * (1 - after) + 2 * kill);
        case 'sniper':
            var aim = isHighValue(role) ? 2.5 : role === 'tanque' ? 0.5 : 1;
            return aim * base * (1 + 0.5 * Math.min(range, maxRange) / maxRange);
        case 'suporte':
            return base * (1 + 0.3 * Math.min(range, maxRange) / maxRange);
        case 'guardacostas':
            var partner = partnerOf(ctx);
            if (!partner) return base;
            var partnerProfile = profileOf(partner.battler, partner.event);
            var copy = base;
            if (partnerProfile && ['bruto', 'oportunista', 'cacador', 'sniper', 'covarde'].indexOf(partnerProfile) >= 0) {
                copy = profileTargetValue(partnerProfile, ctx, user, action, unit, pos);
            }
            var focus = turnMemo().targets[partner.event.eventId()];
            if (focus && focus === unit.event.eventId()) copy *= 4;
            return copy * flankFactor(pos, unit, partner);
        case 'matilha':
            var target = packFocus(ctx);
            if (target === -1) return base;
            if (target !== unit.event.eventId()) return 0;
            var crowded = packMembers(ctx).some(function (member) {
                return member !== ctx.self && dist(pos.x, pos.y, member.event.posX(), member.event.posY()) <= 1;
            });
            return 5 * base * backFactor(pos, unit) * (crowded ? 0.8 : 1);
        default: // sabio, fdp
            return base * (isHighValue(role) ? 1.2 : 1);
        }
    }

    // A formula da habilidade vira filtro (ver o help).
    function profileScore(targetEvent, user, action, pos, score) {
        var item = action && action.item ? action.item() : null;
        if (!item || !pos) return score;
        var event = $gameTemp.activeEvent ? $gameTemp.activeEvent() : null;
        if (!event) return score;
        var unitArray = $gameSystem.EventToUnit(event.eventId());
        if (!unitArray || unitArray[1] !== user || isConfused(user)) return score;
        var profile = profileOf(user, event);
        if (!profile || skillIgnoresProfile(item)) return score;
        var ctx = contextFor(user, event);
        var unit = unitOfEvent(ctx, targetEvent);
        if (!unit) return score;
        var isOpponent = unit.type !== ctx.side;
        if (!action.isForOpponent()) {
            if (profile === 'guardacostas' && score > 0 && unit !== ctx.self && partnerOf(ctx) === unit) return score * 2;
            return score;
        }
        if (!isOpponent) {
            // Aliado ou eu na area de um ataque: escala do perfil (1 por unidade).
            if (score < 0) return -Math.abs(Number(action.aiFriendRate()) || 1);
            return score > 0 ? Math.min(score, 1) : score;
        }
        if (score === 0 || isNaN(score)) return score;
        if (score < 0) return -1;
        var value = profileTargetValue(profile, ctx, user, action, unit, pos);
        var rate = Number(action.aiOpponentRate());
        if (isNaN(rate)) rate = 1;
        return Math.max(0, unit.battler.tgr * value * rate);
    }

    var _Game_CharacterBase_targetScore = Game_CharacterBase.prototype.targetScore;
    Game_CharacterBase.prototype.targetScore = function (user, action, pos) {
        var score = _Game_CharacterBase_targetScore.call(this, user, action, pos);
        try {
            return profileScore(this, user, action, pos, score);
        } catch (e) {
            console.error('[DT_SmartAI] targetScore', e);
            return score;
        }
    };

    //=========================================================================
    // Perfis: escolha da habilidade (peso no sorteio)
    //=========================================================================

    function nearestOpponent(ctx) {
        var best = null;
        var bestDist = Infinity;
        ctx.opponents.forEach(function (unit) {
            var d = unitDist(ctx.self, unit);
            if (d < bestDist) {
                bestDist = d;
                best = unit;
            }
        });
        return best;
    }

    function powerRank(ctx, battler, skill) {
        if (!ctx.power) {
            var target = nearestOpponent(ctx);
            var values = {};
            var max = 0;
            if (target) {
                knownSkills(battler).forEach(function (s) {
                    if (!isDamageSkill(s)) return;
                    values[s.id] = expectedHit(battler, s, target.battler).damage;
                    max = Math.max(max, values[s.id]);
                });
            }
            ctx.power = { values: values, max: max };
        }
        if (!ctx.power.max) return 0.5;
        return (ctx.power.values[skill.id] || 0) / ctx.power.max;
    }

    function skillWeight(profile, ctx, battler, skill) {
        if (!skill) return 1;
        var damage = isDamageSkill(skill);
        var support = isFriendSkill(skill) && !damage;
        var debuff = isOffensiveSkill(skill) && !damage;
        var range = safeRange(battler, skill);
        var costly = battler.mmp > 0 && battler.skillMpCost(skill) >= battler.mmp * 0.25;
        switch (profile) {
        case 'bruto':
            return damage ? 0.5 + 1.5 * powerRank(ctx, battler, skill) : support ? 0.3 : 0.6;
        case 'cacador':
            return damage ? 1.5 : support ? 0.6 : 1;
        case 'sniper':
            return range >= 2 ? 3 : 0.4;
        case 'suporte':
            return support ? 3 : debuff ? 1.5 : damage ? 0.6 : 1;
        case 'guardacostas':
            return support ? 2 : 1;
        case 'matilha':
            return damage ? 1.5 : 1;
        case 'covarde':
            return retreating(ctx, profile) ? (support ? 3 : 0.5) : 1;
        case 'sabio':
            return costly ? 0.5 : 1;
        default:
            return 1;
        }
    }

    function weightedPick(list, weightOf) {
        var weights = list.map(weightOf);
        var sum = weights.reduce(function (a, b) { return a + Math.max(0, b); }, 0);
        if (!(sum > 0)) return undefined;
        var value = Math.random() * sum;
        for (var i = 0; i < list.length; i++) {
            value -= Math.max(0, weights[i]);
            if (value < 0) return list[i];
        }
        return list[list.length - 1];
    }

    function selectionContext(battler) {
        if (!$gameSystem.isSRPGMode || !$gameSystem.isSRPGMode()) return null;
        var event = eventOf(battler);
        if (!event || isConfused(battler)) return null;
        var profile = profileOf(battler, event);
        if (!profile) return null;
        return { profile: profile, ctx: contextFor(battler, event) };
    }

    var _Game_Enemy_selectAction = Game_Enemy.prototype.selectAction;
    Game_Enemy.prototype.selectAction = function (actionList, ratingZero) {
        try {
            var sel = selectionContext(this);
            if (sel) {
                var self = this;
                var picked = weightedPick(actionList, function (action) {
                    var skill = $dataSkills[action.skillId === 1 ? self.attackSkillId() : action.skillId];
                    return (action.rating - ratingZero) * skillWeight(sel.profile, sel.ctx, self, skill);
                });
                if (picked !== undefined) return picked;
            }
        } catch (e) {
            console.error('[DT_SmartAI] selectAction', e);
        }
        return _Game_Enemy_selectAction.call(this, actionList, ratingZero);
    };

    // O SRPG_ActorAISkillControl fica abaixo deste plugin e troca o
    // Game_Actor.selectAction: envolve depois que todos os plugins carregam.
    function hookActorSelection() {
        if (Game_Actor.prototype._dtSmartAIHooked || !Game_Actor.prototype.selectAction) return;
        var original = Game_Actor.prototype.selectAction;
        Game_Actor.prototype.selectAction = function (actionList, ratingZero) {
            try {
                var sel = selectionContext(this);
                if (sel && actionList && actionList.length && actionList[0] && actionList[0].AIpriority) {
                    var self = this;
                    var picked = weightedPick(actionList, function (action) {
                        return (action.AIpriority() - ratingZero) * skillWeight(sel.profile, sel.ctx, self, action.item());
                    });
                    if (picked !== undefined) return picked;
                }
            } catch (e) {
                console.error('[DT_SmartAI] selectAction (ator)', e);
            }
            return original.apply(this, arguments);
        };
        Game_Actor.prototype._dtSmartAIHooked = true;
    }

    var _Scene_Boot_start = Scene_Boot.prototype.start;
    Scene_Boot.prototype.start = function () {
        hookActorSelection();
        _Scene_Boot_start.apply(this, arguments);
    };

    // MCTS: a habilidade escolhida pela busca entra depois do sorteio.
    function forceSkill(battler) {
        if (_forced && _forced.battler === battler && _forced.skillId && battler.action(0)) {
            battler.action(0).setSkill(_forced.skillId);
        }
    }

    if (Game_Enemy.prototype.makeSrpgActions) {
        var _Game_Enemy_makeSrpgActions = Game_Enemy.prototype.makeSrpgActions;
        Game_Enemy.prototype.makeSrpgActions = function () {
            _Game_Enemy_makeSrpgActions.apply(this, arguments);
            forceSkill(this);
        };
    }

    if (Game_Actor.prototype.makeSrpgActions) {
        var _Game_Actor_makeSrpgActions = Game_Actor.prototype.makeSrpgActions;
        Game_Actor.prototype.makeSrpgActions = function () {
            _Game_Actor_makeSrpgActions.apply(this, arguments);
            forceSkill(this);
        };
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
        if (plan.level >= 3 && priority !== target && S.tolerance > 0) {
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
            if (unit !== original && entry.pos.best < bestAi * (1 - S.tolerance)) return;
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
        var item = action && action.item ? action.item() : null;
        // MCTS: alvo e casa ja decididos.
        if (_forced && _forced.battler === user && !_forced.move && !_forced.delegate && item &&
            item.id === _forced.skillId) {
            var forcedTarget = $gameMap.event(_forced.targetEventId);
            if (forcedTarget && !forcedTarget.isErased()) {
                $gameTemp.setTargetEvent(forcedTarget);
                $gameTemp.setAIPos({ x: _forced.x, y: _forced.y });
                return forcedTarget;
            }
        }
        var target = _Scene_Map_srpgAITarget.call(this, user, event, action);
        if (!target || !user || !event || !action || !item) return target;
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
    // Sem alvo no turno: andar
    //=========================================================================

    function heapField(width, height, sources, event, user) {
        var dist2 = [];
        for (var i = 0; i < width * height; i++) dist2.push(Infinity);
        var tag = user.srpgThroughTag();
        var special = user.getSpecialMoveCosts ? user.getSpecialMoveCosts() : undefined;
        var heap = [];
        function push(cost, x, y) {
            heap.push([cost, x, y]);
            var k = heap.length - 1;
            while (k > 0) {
                var parent = (k - 1) >> 1;
                if (heap[parent][0] <= heap[k][0]) break;
                var tmp = heap[parent];
                heap[parent] = heap[k];
                heap[k] = tmp;
                k = parent;
            }
        }
        function pop() {
            var top = heap[0];
            var last = heap.pop();
            if (heap.length > 0) {
                heap[0] = last;
                var k = 0;
                for (;;) {
                    var l = k * 2 + 1;
                    var r = l + 1;
                    var m = k;
                    if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
                    if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
                    if (m === k) break;
                    var tmp = heap[m];
                    heap[m] = heap[k];
                    heap[k] = tmp;
                    k = m;
                }
            }
            return top;
        }
        sources.forEach(function (pt) {
            if (!$gameMap.isValid(pt[0], pt[1])) return;
            dist2[pt[1] * width + pt[0]] = 0;
            push(0, pt[0], pt[1]);
        });
        while (heap.length > 0) {
            var cell = pop();
            var cost = cell[0];
            if (cost > dist2[cell[2] * width + cell[1]] || cost > FIELD_LIMIT) continue;
            for (var d = 2; d < 10; d += 2) {
                if (!event.srpgMoveCanPass(cell[1], cell[2], d, tag, special)) continue;
                var nx = $gameMap.roundXWithDirection(cell[1], d);
                var ny = $gameMap.roundYWithDirection(cell[2], d);
                var step = Number($gameMap.srpgMoveCost(nx, ny, tag, special)) || 1;
                var next = cost + step;
                if (next < dist2[ny * width + nx]) {
                    dist2[ny * width + nx] = next;
                    push(next, nx, ny);
                }
            }
        }
        return function (x, y) {
            return dist2[y * width + x];
        };
    }

    // Caminho (custo de terreno) ate o ponto mais proximo de "points" (padrao:
    // oponentes validos), com as regras de passagem de quem anda.
    function distanceField(ctx, points) {
        if (!points) {
            points = [];
            ctx.opponents.forEach(function (unit) {
                if (!unit.event.isTargetValid || unit.event.isTargetValid()) {
                    points.push([unit.event.posX(), unit.event.posY()]);
                }
            });
        }
        return heapField($gameMap.width(), $gameMap.height(), points, ctx.event, ctx.user);
    }

    function unitPoints(units) {
        return units.map(function (unit) { return [unit.event.posX(), unit.event.posY()]; });
    }

    function idealDistance(plan, battler) {
        switch (plan.model) {
        case 'distancia':
        case 'sniper':
            return maxOffensiveRange(battler);
        case 'cauteloso': return maxOffensiveRange(battler) + 1;
        case 'suporte': return 3;
        default: return 1;
        }
    }

    // Avanca pelo mapa de caminhos; opts.points = destino, opts.extra(pos) =
    // nota a mais por casa.
    function approachMove(ctx, plan, opts, kind) {
        opts = opts || {};
        var tiles = $gameTemp.validMoveList(ctx.event.isAvoidDamageFloor());
        if (tiles.length <= 1 && !opts.allowStay) return null;
        var field = distanceField(ctx, opts.points);
        var reachable = tiles.filter(function (pos) { return field(pos[0], pos[1]) < Infinity; });
        if (reachable.length === 0) return null;
        var ideal = opts.ideal !== undefined ? opts.ideal : idealDistance(plan, ctx.user);
        var list = reachable.map(function (pos) {
            var result = scoreTile(ctx, plan, { x: pos[0], y: pos[1], target: null, approach: true });
            result.parts.avanco = -plan.w.prog * Math.max(0, field(pos[0], pos[1]) - ideal) * (opts.progScale || 1);
            if (opts.extra) {
                var extra = opts.extra(pos, field);
                Object.keys(extra).forEach(function (key) { result.parts[key] = extra[key]; });
            }
            var total = 0;
            Object.keys(result.parts).forEach(function (key) { total += result.parts[key]; });
            return { x: pos[0], y: pos[1], score: total, parts: result.parts };
        });
        var chosen = pickBest(list);
        if (!chosen) return null;
        logDecision(kind || 'andar', ctx, plan, list, chosen);
        return chosen;
    }

    function refineApproach(user, event, action) {
        var item = action && action.item ? action.item() : null;
        var selfSupport = item && isFriendSkill(item) && $gameTemp.targetEvent() === event;
        var plan = planFor(user, event, selfSupport ? item : null);
        if (!isActive(plan)) return;
        var ctx = contextFor(user, event);
        if (ctx.opponents.length === 0) return;
        var chosen = plan.profile ? profileMove(ctx, plan) : approachMove(ctx, plan);
        if (chosen) $gameTemp.setAIPos({ x: chosen.x, y: chosen.y });
    }

    function minDistTo(x, y, units) {
        return units.reduce(function (min, unit) {
            return Math.min(min, dist(x, y, unit.event.posX(), unit.event.posY()));
        }, Infinity);
    }

    function stayHere(ctx) {
        return { x: ctx.event.posX(), y: ctx.event.posY() };
    }

    function highValueTargets(ctx) {
        var high = ctx.opponents.filter(function (unit) { return isHighValue(roleOf(ctx, unit)); });
        if (high.length) return high;
        var notTank = ctx.opponents.filter(function (unit) { return roleOf(ctx, unit) !== 'tanque'; });
        return notTank.length ? notTank : ctx.opponents;
    }

    function retreatMove(ctx, plan) {
        var healers = ctx.allies.filter(function (unit) { return roleOf(ctx, unit) === 'healer'; });
        return approachMove(ctx, plan, {
            allowStay: true,
            points: healers.length ? unitPoints(healers) : null,
            ideal: healers.length ? 1 : 99,
            progScale: healers.length ? 0.4 : 0,
            extra: function (pos) {
                var parts = { recuo: -3 * dangerAt(ctx, 3, pos[0], pos[1]) };
                if (!healers.length) parts.longe = 0.3 * Math.min(10, minDistTo(pos[0], pos[1], ctx.opponents));
                return parts;
            }
        }, 'recuar');
    }

    function vigilanteMove(ctx, plan) {
        var post = postOf(ctx.event);
        if (ctx.event.posX() === post.x && ctx.event.posY() === post.y) return stayHere(ctx);
        return approachMove(ctx, plan, { allowStay: true, points: [[post.x, post.y]], ideal: 0, progScale: 2 }, 'posto');
    }

    function supportMove(ctx, plan) {
        if (ctx.allies.length === 0) return approachMove(ctx, plan);
        var reach = usableSkills(ctx.user).filter(isFriendSkill).reduce(function (max, skill) {
            return Math.max(max, safeRange(ctx.user, skill));
        }, 1);
        return approachMove(ctx, plan, {
            allowStay: true,
            progScale: 0.3,
            extra: function (pos) {
                return {
                    fora: -2 * dangerAt(ctx, Math.max(2, plan.level), pos[0], pos[1]),
                    aliado: -0.5 * Math.max(0, minDistTo(pos[0], pos[1], ctx.allies) - reach)
                };
            }
        }, 'suporte');
    }

    function guardMove(ctx, plan) {
        var partner = partnerOf(ctx);
        if (!partner) return approachMove(ctx, plan);
        var focusId = turnMemo().targets[partner.event.eventId()];
        var focus = focusId ? unitByEventId(ctx, focusId) : null;
        if (!focus || focus.type === ctx.side) {
            var near = null;
            var best = Infinity;
            ctx.opponents.forEach(function (unit) {
                var d = unitDist(partner, unit);
                if (d < best) {
                    best = d;
                    near = unit;
                }
            });
            focus = near;
        }
        return approachMove(ctx, plan, {
            allowStay: true,
            progScale: 0.3,
            extra: function (pos) {
                var parts = { parceiro: -Math.max(0, dist(pos[0], pos[1], partner.event.posX(), partner.event.posY()) - 2) };
                if (focus) parts.flanco = flankFactor({ x: pos[0], y: pos[1] }, focus, partner) > 1 &&
                    dist(pos[0], pos[1], focus.event.posX(), focus.event.posY()) <= 3 ? 0.5 : 0;
                return parts;
            }
        }, 'escolta');
    }

    function packWaitMove(ctx, plan) {
        var members = packMembers(ctx).filter(function (unit) { return unit !== ctx.self; });
        var cx = 0;
        var cy = 0;
        members.forEach(function (unit) {
            cx += unit.event.posX();
            cy += unit.event.posY();
        });
        cx /= Math.max(1, members.length);
        cy /= Math.max(1, members.length);
        return approachMove(ctx, plan, {
            allowStay: true,
            progScale: 0.25,
            ideal: 1,
            extra: function (pos) {
                return {
                    espera: -4 * dangerAt(ctx, 2, pos[0], pos[1]),
                    bando: -0.3 * (Math.abs(pos[0] - cx) + Math.abs(pos[1] - cy))
                };
            }
        }, 'matilha');
    }

    function profileMoveRaw(ctx, plan) {
        switch (plan.profile) {
        case 'oportunista':
            return stayHere(ctx);
        case 'vigilante':
            return vigilanteMove(ctx, plan);
        case 'covarde':
            return retreating(ctx, plan.profile) ? retreatMove(ctx, plan) : approachMove(ctx, plan);
        case 'cacador':
        case 'sniper':
            return approachMove(ctx, plan, { points: unitPoints(highValueTargets(ctx)) });
        case 'suporte':
            return supportMove(ctx, plan);
        case 'guardacostas':
            return guardMove(ctx, plan);
        case 'matilha':
            var focus = packFocus(ctx);
            if (focus === 0) return packWaitMove(ctx, plan);
            var focusUnit = focus > 0 ? unitByEventId(ctx, focus) : null;
            return approachMove(ctx, plan, focusUnit ? { points: unitPoints([focusUnit]) } : null);
        default:
            return approachMove(ctx, plan);
        }
    }

    // Perfis que nunca devem cair no "andar ate o oponente mais perto" do
    // motor quando nao acham casa: ficam parados.
    var STAY_FALLBACK = { oportunista: true, vigilante: true, covarde: true, suporte: true, matilha: true };

    function profileMove(ctx, plan) {
        var chosen = profileMoveRaw(ctx, plan);
        if (!chosen && STAY_FALLBACK[plan.profile]) {
            if (plan.profile === 'covarde' && !retreating(ctx, plan.profile)) return null;
            if (plan.profile === 'matilha' && packFocus(ctx) !== 0) return null;
            return stayHere(ctx);
        }
        return chosen;
    }

    var _Scene_Map_srpgAIPosition = Scene_Map.prototype.srpgAIPosition;
    Scene_Map.prototype.srpgAIPosition = function (user, event, action) {
        _Scene_Map_srpgAIPosition.call(this, user, event, action);
        if (_forced && _forced.battler === user && _forced.move) {
            $gameTemp.setAIPos({ x: _forced.x, y: _forced.y });
            return;
        }
        if (!user || !event || isConfused(user)) return;
        if (String(user.battleMode()) !== 'nearestOpponent') return;
        if ($gameTemp.isSrpgPriorityTarget()) return;
        try {
            refineApproach(user, event, action);
        } catch (e) {
            console.error('[DT_SmartAI] srpgAIPosition', e);
        }
    };

    // MCTS escolheu so andar: pula a procura de alvo (como o modo escape).
    if (Game_Battler.prototype.isSkipAttackMode) {
        var _Game_Battler_isSkipAttackMode = Game_Battler.prototype.isSkipAttackMode;
        Game_Battler.prototype.isSkipAttackMode = function () {
            if (_forced && _forced.battler === this && _forced.move) return true;
            return _Game_Battler_isSkipAttackMode.apply(this, arguments);
        };
    }

    //=========================================================================
    // MCTS (Sabio e FDP)
    //=========================================================================

    function candidateSkills(user) {
        var list = [];
        if (user.isEnemy()) {
            var actions = user.enemy().actions.filter(function (a) {
                return user.isActionValid(a);
            }).sort(function (a, b) { return b.rating - a.rating; });
            actions.forEach(function (a) {
                var skill = $dataSkills[a.skillId === 1 ? user.attackSkillId() : a.skillId];
                if (skill && list.indexOf(skill) < 0) list.push(skill);
            });
        } else {
            usableSkills(user).filter(function (skill) {
                return user.canUse(skill);
            }).sort(function (a, b) {
                return (Number(b.meta.AIpriority) || 5) - (Number(a.meta.AIpriority) || 5);
            }).forEach(function (skill) {
                if (list.indexOf(skill) < 0) list.push(skill);
            });
        }
        return list.slice(0, MCTS_MAX_SKILLS);
    }

    function areaUnits(ctx, action, center, from) {
        var r = action.area();
        var mr = action.minArea();
        var shape = $gameTemp.correctShape(ctx.user, action.areaType());
        var dir = $gameMap.dirBetween(from.x, from.y, center.x, center.y);
        var all = [ctx.self].concat(ctx.allies, ctx.opponents);
        return all.filter(function (unit) {
            var x = unit === ctx.self ? from.x : unit.event.posX();
            var y = unit === ctx.self ? from.y : unit.event.posY();
            return $gameMap.inArea(x - center.x, y - center.y, r, mr, shape, dir);
        });
    }

    // Jogadas da raiz: casa + habilidade + alvo, e "so andar".
    function rootCandidates(scene, ctx, plan) {
        var user = ctx.user;
        var event = ctx.event;
        var list = [];
        user.makeSrpgActions();
        var action = user.action(0);
        if (!action) return list;
        candidateSkills(user).forEach(function (skill) {
            action.setSkill(skill.id);
            if (!user.canUse(skill)) return;
            $gameTemp.clearAIPos();
            $gameTemp.clearAITargetPos();
            $gameSystem.srpgMakeMoveTable(event);
            var isArea = !!(action.area && action.area() > 0);
            if (isArea || safeRange(user, skill) <= 0 || skill.meta.notUseAfterMove) {
                var t = _Scene_Map_srpgAITarget.call(scene, user, event, action);
                if (!t) return;
                var pos = $gameTemp.AIPos() || { x: event.posX(), y: event.posY() };
                var center = $gameTemp.AITargetPos();
                var units = center && isArea ? areaUnits(ctx, action, center, pos) : [unitOfEvent(ctx, t)].filter(Boolean);
                list.push({ kind: 'attack', delegate: true, skill: skill, x: pos.x, y: pos.y, units: units,
                    h: 1 + (center ? units.length * 0.3 : 0) });
                return;
            }
            [].concat(ctx.opponents, ctx.allies, [ctx.self]).forEach(function (unit) {
                var targetIsOpp = unit.type !== ctx.side;
                if (targetIsOpp !== action.isForOpponent()) return;
                var positions = positionsFor(unit.event);
                if (!positions.length) return;
                var scored = positions.map(function (p) {
                    var ai = Number(unit.event.targetScore(user, action, p)) || 0;
                    if (ai <= 0) return null;
                    var kill = targetIsOpp ? killChance(ctx, plan, action, unit) : 0;
                    var tile = scoreTile(ctx, plan, { x: p.x, y: p.y, target: unit, focusX: unit.event.posX(),
                        focusY: unit.event.posY(), range: safeRange(user, skill), item: skill, kill: kill });
                    return { x: p.x, y: p.y, ai: ai, tile: tile.total };
                }).filter(Boolean);
                if (!scored.length) return;
                var bestAi = scored.reduce(function (m, e) { return Math.max(m, e.ai); }, 0);
                scored.filter(function (e) { return e.ai >= bestAi * (1 - POS_TOLERANCE); })
                    .sort(function (a, b) { return b.tile - a.tile; })
                    .slice(0, 2)
                    .forEach(function (e) {
                        list.push({ kind: 'attack', skill: skill, target: unit, x: e.x, y: e.y,
                            units: [unit], h: Math.log(1 + e.ai) + e.tile });
                    });
            });
        });
        // So andar (inclusive ficar parado).
        $gameTemp.clearAIPos();
        $gameTemp.clearAITargetPos();
        $gameSystem.srpgMakeMoveTable(event);
        var tiles = $gameTemp.validMoveList(event.isAvoidDamageFloor());
        var field = distanceField(ctx);
        var moves = tiles.map(function (pos) {
            var tile = scoreTile(ctx, plan, { x: pos[0], y: pos[1], target: null, approach: true });
            var prog = field(pos[0], pos[1]);
            return { kind: 'move', x: pos[0], y: pos[1], units: [],
                h: tile.total / APPROACH_SCALE - 0.2 * (prog < Infinity ? prog : 30) };
        }).sort(function (a, b) { return b.h - a.h; });
        var attacks = list.sort(function (a, b) { return b.h - a.h; });
        var keepMoves = Math.max(2, Math.min(4, S.mctsRoot - attacks.length));
        var picked = attacks.slice(0, Math.max(0, S.mctsRoot - keepMoves)).concat(moves.slice(0, keepMoves));
        var here = { kind: 'move', x: event.posX(), y: event.posY(), units: [], h: -1 };
        if (!picked.some(function (c) { return c.kind === 'move' && c.x === here.x && c.y === here.y; })) picked.push(here);
        return picked;
    }

    function unitValue(ctx, unit) {
        return ROLE_VALUE[roleOf(ctx, unit)] || 1;
    }

    function bestDamage(attacker, skills, target) {
        var best = null;
        skills.forEach(function (skill) {
            var hit = expectedHit(attacker, skill, target);
            if (!best || hit.damage > best.damage) best = hit;
        });
        return best || { damage: 0, raw: 0, one: 0, repeats: 1, hit: 0, cri: 0, mult: 1 };
    }

    function counterHit(defender, attacker) {
        var b = defender.battler;
        if (!canThreaten(b)) return null;
        var rate = clamp01(b.dirCnt ? b.dirCnt() : b.cnt);
        if (rate <= 0) return null;
        var id = b.counterSkillId ? b.counterSkillId() : 0;
        var skill = $dataSkills[id > 0 ? id : b.attackSkillId()];
        if (!skill) return null;
        return { rate: rate, hit: expectedHit(b, skill, attacker.battler) };
    }

    function habitPolicy(ctx) {
        if (ctx.side !== 'enemy') return { pref: function () { return 1; }, finish: 0.5, focus: 0.3, aggr: { low: 0.8, high: 0.9 } };
        var h = habits();
        return {
            pref: rolePref,
            finish: h.n >= 5 ? h.finish : 0.5,
            focus: h.n >= 5 ? h.focus : 0.3,
            aggr: h.n >= 5 ? h.aggr : { low: 0.7, high: 0.9 }
        };
    }

    // Estado simulado leve: unidades perto, cobertura exata dos oponentes
    // (posicao atual), dano esperado entre eles.
    function buildSim(ctx, roots) {
        var user = ctx.self;
        var needOpp = [];
        roots.forEach(function (root) {
            root.units.forEach(function (unit) {
                if (unit.type !== ctx.side && needOpp.indexOf(unit) < 0) needOpp.push(unit);
            });
        });
        var allies = ctx.allies.slice().sort(function (a, b) {
            return unitDist(user, a) - unitDist(user, b);
        }).slice(0, MCTS_MAX_AI - 1);
        var opps = ctx.opponents.slice().sort(function (a, b) {
            return unitDist(user, a) - unitDist(user, b);
        }).slice(0, MCTS_MAX_OPP);
        needOpp.forEach(function (unit) {
            if (opps.indexOf(unit) < 0) opps.push(unit);
        });
        var aiUnits = [user].concat(allies);
        var policy = habitPolicy(ctx);
        var sim = { ai: [], opp: [], policy: policy };
        aiUnits.forEach(function (unit, i) {
            var b = unit.battler;
            sim.ai.push({
                unit: unit, x: unit.event.posX(), y: unit.event.posY(), hp: b.hp, mhp: Math.max(1, b.mhp),
                value: unitValue(ctx, unit) * (i === 0 ? 1.1 : 1), role: roleOf(ctx, unit),
                reach: (Number(b.srpgMove()) || 0) + maxOffensiveRange(b),
                acted: i > 0 && b.srpgTurnEnd && b.srpgTurnEnd(),
                skills: offensiveSkills(b).slice(0, 3), dmg: [], counter: []
            });
        });
        opps.forEach(function (unit) {
            var b = unit.battler;
            var groups = opponentCoverage(ctx, unit);
            groups.forEach(function (group) {
                var best = null;
                var bestValue = -1;
                group.skills.forEach(function (skill) {
                    var hit = expectedHit(b, skill, ctx.user);
                    if (hit.damage > bestValue) {
                        bestValue = hit.damage;
                        best = skill;
                    }
                });
                group.best = best;
            });
            sim.opp.push({
                unit: unit, x: unit.event.posX(), y: unit.event.posY(), hp: b.hp, mhp: Math.max(1, b.mhp),
                value: unitValue(ctx, unit), groups: groups, move: Number(b.srpgMove()) || 0,
                band: b.hpRate() < 0.4 ? 'low' : 'high', dmg: [], counter: []
            });
        });
        sim.opp.forEach(function (o, oi) {
            sim.ai.forEach(function (a, ai) {
                o.dmg[ai] = o.groups.map(function (group) {
                    return group.best ? expectedHit(o.unit.battler, group.best, a.unit.battler) : null;
                });
                o.counter[ai] = counterHit(o.unit, a.unit);
                a.dmg[oi] = bestDamage(a.unit.battler, a.skills, o.unit.battler);
                a.counter[oi] = counterHit(a.unit, o.unit);
            });
        });
        roots.forEach(function (root) {
            root.hits = [];
            root.units.forEach(function (unit) {
                if (unit.type !== ctx.side) {
                    var oi = sim.opp.map(function (o) { return o.unit; }).indexOf(unit);
                    if (oi < 0) return;
                    root.hits.push({ side: 'opp', idx: oi, hit: expectedHit(ctx.user, root.skill, unit.battler) });
                } else {
                    var ai = sim.ai.map(function (a) { return a.unit; }).indexOf(unit);
                    if (ai < 0) return;
                    if (isOffensiveSkill(root.skill)) {
                        root.hits.push({ side: 'ai', idx: ai, hit: expectedHit(ctx.user, root.skill, unit.battler) });
                    } else {
                        root.hits.push({ side: 'ai', idx: ai, heal: expectedHeal(ctx.user, root.skill, unit.battler) });
                        if (!isHealSkill(root.skill)) root.bonus = (root.bonus || 0) + 0.1;
                    }
                }
            });
            if (root.kind === 'attack' && root.target && root.target.type !== ctx.side && !root.delegate) {
                var counter = counterOf(root.target, root.skill, root.x, root.y);
                var cidx = sim.opp.map(function (o) { return o.unit; }).indexOf(root.target);
                if (counter && cidx >= 0) {
                    root.counter = { idx: cidx, rate: counter.rate, hit: expectedHit(root.target.battler, counter.skill, ctx.user) };
                }
            }
        });
        return sim;
    }

    function sampleHit(h) {
        if (!h || !(h.hit > 0) || Math.random() >= h.hit) return 0;
        var d = h.one * h.repeats;
        if (h.cri > 0 && Math.random() < h.cri) d *= h.mult;
        return d;
    }

    function manhattan(x1, y1, x2, y2) {
        return Math.abs(x1 - x2) + Math.abs(y1 - y2);
    }

    // AI ataca o melhor oponente ao alcance aproximado.
    function simAiAct(sim, a, aiHp, oppHp, aiPos, oppPos) {
        var unit = sim.ai[a];
        var best = -1;
        var bestValue = 0;
        for (var o = 0; o < sim.opp.length; o++) {
            if (oppHp[o] <= 0) continue;
            if (manhattan(aiPos[a][0], aiPos[a][1], oppPos[o][0], oppPos[o][1]) > unit.reach) continue;
            var h = unit.dmg[o];
            var v = sim.opp[o].value * (h.damage / Math.max(1, oppHp[o]) + (h.raw >= oppHp[o] ? h.hit : 0));
            if (v > bestValue) {
                bestValue = v;
                best = o;
            }
        }
        if (best < 0) return;
        oppHp[best] -= sampleHit(unit.dmg[best]);
        var counter = sim.opp[best].counter[a];
        if (oppHp[best] > 0 && counter && Math.random() < counter.rate) aiHp[a] -= sampleHit(counter.hit);
    }

    function rollout(sim, root, focus, depth, selfWeight) {
        var aiHp = sim.ai.map(function (a) { return a.hp; });
        var oppHp = sim.opp.map(function (o) { return o.hp; });
        var aiPos = sim.ai.map(function (a) { return [a.x, a.y]; });
        var oppPos = sim.opp.map(function (o) { return [o.x, o.y]; });
        var i;
        aiPos[0] = [root.x, root.y];
        // 1. jogada da raiz
        (root.hits || []).forEach(function (h) {
            if (h.side === 'opp') {
                oppHp[h.idx] -= sampleHit(h.hit);
            } else if (h.heal) {
                aiHp[h.idx] = Math.min(sim.ai[h.idx].mhp, aiHp[h.idx] + h.heal);
            } else if (h.hit) {
                aiHp[h.idx] -= sampleHit(h.hit);
            }
        });
        if (root.counter && oppHp[root.counter.idx] > 0 && Math.random() < root.counter.rate) {
            aiHp[0] -= sampleHit(root.counter.hit);
        }
        // 2. aliados da IA que ainda agem neste turno
        for (i = 1; i < sim.ai.length; i++) {
            if (!sim.ai[i].acted && aiHp[i] > 0) simAiAct(sim, i, aiHp, oppHp, aiPos, oppPos);
        }
        // 3. turno do jogador (cobertura exata da posicao atual + habitos)
        var policy = sim.policy;
        var hitCount = sim.ai.map(function () { return 0; });
        var order = shuffle(sim.opp.map(function (o, idx) { return idx; }));
        order.forEach(function (o) {
            if (oppHp[o] <= 0) return;
            var opp = sim.opp[o];
            var options = [];
            for (var a = 0; a < sim.ai.length; a++) {
                if (aiHp[a] <= 0) continue;
                var g = coversTile(opp.groups, aiPos[a][0], aiPos[a][1]);
                if (g >= 0 && opp.dmg[a][g]) options.push({ a: a, g: g });
            }
            if (!options.length || Math.random() > (policy.aggr[opp.band] || 0.85)) {
                // anda na direcao da unidade da IA mais perto
                var near = -1;
                var nd = Infinity;
                for (var k = 0; k < sim.ai.length; k++) {
                    if (aiHp[k] <= 0) continue;
                    var d = manhattan(oppPos[o][0], oppPos[o][1], aiPos[k][0], aiPos[k][1]);
                    if (d < nd) {
                        nd = d;
                        near = k;
                    }
                }
                if (near >= 0 && nd > 1) {
                    var step = Math.min(opp.move, nd - 1) / nd;
                    oppPos[o] = [Math.round(oppPos[o][0] + (aiPos[near][0] - oppPos[o][0]) * step),
                        Math.round(oppPos[o][1] + (aiPos[near][1] - oppPos[o][1]) * step)];
                }
                return;
            }
            var choice = null;
            if (focus >= 0 && Math.random() < MCTS_FOCUS_FOLLOW) {
                choice = options.filter(function (op) { return op.a === focus; })[0] || null;
            }
            if (!choice) {
                choice = weightedPick(options, function (op) {
                    var h = opp.dmg[op.a][op.g];
                    var killable = h.raw >= aiHp[op.a] ? 1 : 0;
                    return policy.pref(sim.ai[op.a].role) * (1 + 2 * policy.finish * killable) *
                        (1 + policy.focus * (hitCount[op.a] > 0 ? 1 : 0)) *
                        (0.3 + Math.min(1.5, h.damage / Math.max(1, aiHp[op.a])));
                }) || options[0];
            }
            aiHp[choice.a] -= sampleHit(opp.dmg[choice.a][choice.g]);
            hitCount[choice.a]++;
            var counter = sim.ai[choice.a].counter[o];
            if (aiHp[choice.a] > 0 && counter && Math.random() < counter.rate) oppHp[o] -= sampleHit(counter.hit);
            oppPos[o] = [aiPos[choice.a][0], aiPos[choice.a][1]];
        });
        // 4. proximo turno da IA (Sabio)
        var bait = 0;
        if (depth >= 2) {
            for (i = 0; i < sim.opp.length; i++) {
                if (oppHp[i] <= 0) continue;
                for (var j = 1; j < sim.ai.length; j++) {
                    if (aiHp[j] > 0 && manhattan(aiPos[j][0], aiPos[j][1], oppPos[i][0], oppPos[i][1]) <= sim.ai[j].reach) {
                        bait++;
                        break;
                    }
                }
            }
            for (i = 0; i < sim.ai.length; i++) {
                if (aiHp[i] > 0) simAiAct(sim, i, aiHp, oppHp, aiPos, oppPos);
            }
        }
        // 5. nota
        var score = 0;
        sim.opp.forEach(function (o, idx) {
            var left = Math.max(0, oppHp[idx]);
            score += o.value * ((o.hp - left) / o.mhp + (left <= 0 ? 1 : 0));
        });
        sim.ai.forEach(function (a, idx) {
            var left = Math.max(0, aiHp[idx]);
            var w = a.value * (idx === 0 ? selfWeight : 1);
            score -= w * ((a.hp - left) / a.mhp + (left <= 0 ? 1.2 : 0));
        });
        score += (root.bonus || 0) + 0.15 * bait;
        return 1 / (1 + Math.exp(-1.5 * score));
    }

    // FDP: quanto cada casa tira de movimento e de alvos dos oponentes.
    function controlScores(ctx, sim, roots, deadline) {
        var opps = sim.opp.filter(function (o) { return canThreaten(o.unit.battler); }).slice(0, 3);
        if (!opps.length) return;
        var event = ctx.event;
        function reachCount(o, tiles, userX, userY) {
            var range = o.groups.reduce(function (m, g) { return Math.max(m, g.range); }, 1);
            var count = 0;
            sim.ai.forEach(function (a, idx) {
                var ax = idx === 0 ? userX : a.x;
                var ay = idx === 0 ? userY : a.y;
                if (tiles.some(function (t) { return manhattan(t[0], t[1], ax, ay) <= range; })) count++;
            });
            return count;
        }
        function measure(o, userX, userY) {
            var unit = o.unit;
            $gameTemp.clearMoveTable();
            unit.event.makeMoveTable(unit.event.posX(), unit.event.posY(), unit.battler.srpgMove(), [0], unit.battler.srpgThroughTag());
            var tiles = standPositions(unit.event, $gameTemp.moveList().slice());
            return { moves: tiles.length, targets: reachCount(o, tiles, userX, userY) };
        }
        withScratchTables(function () {
            var saved = { x: event._x, y: event._y, rx: event._realX, ry: event._realY };
            var base = opps.map(function (o) { return measure(o, saved.x, saved.y); });
            var done = {};
            try {
                roots.forEach(function (root) {
                    var key = tileKey(root.x, root.y);
                    if (done[key] === undefined) {
                        if (now() > deadline) return;
                        event._x = root.x;
                        event._y = root.y;
                        event._realX = root.x;
                        event._realY = root.y;
                        var control = 0;
                        opps.forEach(function (o, i) {
                            var after = measure(o, root.x, root.y);
                            control += (base[i].moves - after.moves) / Math.max(1, base[i].moves);
                            control += 0.5 * Math.max(0, base[i].targets - after.targets);
                        });
                        done[key] = control;
                    }
                    root.control = done[key];
                    root.bonus = (root.bonus || 0) + done[key];
                });
            } finally {
                event._x = saved.x;
                event._y = saved.y;
                event._realX = saved.rx;
                event._realY = saved.ry;
            }
        });
    }

    function responsePriors(sim, root) {
        var policy = sim.policy;
        var weights = sim.ai.map(function (a, idx) {
            var x = idx === 0 ? root.x : a.x;
            var y = idx === 0 ? root.y : a.y;
            var w = 0;
            sim.opp.forEach(function (o) {
                var g = coversTile(o.groups, x, y);
                if (g < 0 || !o.dmg[idx][g]) return;
                w += 1 + 2 * policy.finish * (o.dmg[idx][g].raw >= a.hp ? 1 : 0);
            });
            return w * policy.pref(a.role);
        });
        var list = [{ f: -1, P: 0.4, n: 0, w: 0 }];
        var ranked = weights.map(function (w, idx) { return { idx: idx, w: w }; })
            .filter(function (e) { return e.w > 0; })
            .sort(function (a, b) { return b.w - a.w; })
            .slice(0, 3);
        var sum = ranked.reduce(function (s, e) { return s + e.w; }, 0);
        ranked.forEach(function (e) {
            list.push({ f: e.idx, P: 0.6 * e.w / sum, n: 0, w: 0 });
        });
        if (list.length === 1) list[0].P = 1;
        return list;
    }

    function runMcts(scene, user, event, plan) {
        var t0 = now();
        var ctx = contextFor(user, event);
        if (ctx.opponents.length === 0) return null;
        var roots = rootCandidates(scene, ctx, plan);
        if (roots.length === 0) return null;
        var sim = buildSim(ctx, roots);
        var depth = PROFILES[plan.profile].mcts || 1;
        if (plan.profile === 'fdp') controlScores(ctx, sim, roots, now() + S.mctsMs * 0.5);
        // O tempo do Criador vale para a busca; a preparacao (dano, alcance)
        // fica fora, e cada jogada da raiz tem um minimo de simulacoes.
        var tSearch = now();
        var deadline = tSearch + S.mctsMs;
        var minIter = roots.length * MCTS_MIN_PER_ROOT;
        var selfWeight = 1 + 0.5 * plan.w.danger;
        roots.forEach(function (root) {
            root.n = 0;
            root.w = 0;
            root.resp = responsePriors(sim, root);
        });
        var total = 0;
        var iter = 0;
        while (iter < MCTS_MAX_ITER && (iter < minIter || now() < deadline)) {
            var root = null;
            if (iter < roots.length) {
                root = roots[iter];
            } else {
                var bestUcb = -Infinity;
                var logN = Math.log(total + 1);
                roots.forEach(function (r) {
                    var ucb = r.w / r.n + MCTS_UCB_C * Math.sqrt(logN / r.n);
                    if (ucb > bestUcb) {
                        bestUcb = ucb;
                        root = r;
                    }
                });
            }
            // Resposta do jogador: PUCT com o prior dos habitos (minimiza a IA).
            var resp = null;
            var bestResp = -Infinity;
            var sqrtN = Math.sqrt(root.n + 1);
            var parentQ = root.n ? root.w / root.n : 0.5;
            root.resp.forEach(function (r) {
                var q = r.n ? r.w / r.n : parentQ;
                var value = (1 - q) + MCTS_PUCT_C * r.P * sqrtN / (1 + r.n);
                if (value > bestResp) {
                    bestResp = value;
                    resp = r;
                }
            });
            var reward = rollout(sim, root, resp.f, depth, selfWeight);
            resp.n++;
            resp.w += reward;
            root.n++;
            root.w += reward;
            total++;
            iter++;
        }
        var chosen = null;
        roots.forEach(function (r) {
            if (!chosen || r.n > chosen.n || (r.n === chosen.n && r.w / r.n > chosen.w / chosen.n)) chosen = r;
        });
        if (S.log) {
            console.log('[DT_SmartAI] MCTS ' + plan.profile + ' ev' + event.eventId() + ' ' + user.name() + ': ' +
                iter + ' simulacoes em ' + Math.round(now() - tSearch) + ' ms (preparo ' +
                Math.round(tSearch - t0) + ' ms), ' + roots.length + ' jogadas, ' +
                sim.opp.length + ' oponentes, habitos n=' + habits().n);
            roots.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 5).forEach(function (r) {
                console.log('   ' + (r.kind === 'move' ? 'andar' : r.skill.name + (r.target ? ' > ev' + r.target.event.eventId() : ' (area/si)')) +
                    ' (' + r.x + ',' + r.y + ') visitas ' + r.n + ' nota ' + (r.w / r.n).toFixed(3) +
                    (r.control !== undefined ? ' controle ' + r.control.toFixed(2) : ''));
            });
        }
        return chosen;
    }

    function mctsAllowed(user, event, plan) {
        if (!plan.profile || !PROFILES[plan.profile].mcts || !isActive(plan)) return false;
        var mode = String(user.battleMode() || '');
        if (mode === 'stand' || /aiming/i.test(mode)) return false;
        var aiMove = event.aiMove ? event.aiMove() : false;
        if (aiMove && aiMove !== 'nearestOpponent' && aiMove !== 'normal') return false;
        if (mode !== 'normal' && mode !== 'nearestOpponent' && mode !== '') return false;
        return true;
    }

    function tryMcts(scene) {
        var event = $gameTemp.activeEvent();
        if (!event) return;
        var unit = $gameSystem.EventToUnit(event.eventId());
        var user = unit && unit[1];
        if (!user || isConfused(user)) return;
        var plan = planFor(user, event, null);
        if (!mctsAllowed(user, event, plan)) return;
        try {
            var chosen = runMcts(scene, user, event, plan);
            if (!chosen) return;
            if (chosen.kind === 'move') {
                _forced = { battler: user, move: true, x: chosen.x, y: chosen.y };
            } else if (chosen.delegate || !chosen.target) {
                _forced = { battler: user, skillId: chosen.skill.id, delegate: true };
            } else {
                _forced = { battler: user, skillId: chosen.skill.id, targetEventId: chosen.target.event.eventId(),
                    x: chosen.x, y: chosen.y };
            }
        } catch (e) {
            console.error('[DT_SmartAI] MCTS', e);
            _forced = null;
        } finally {
            $gameTemp.clearAIPos();
            $gameTemp.clearAITargetPos();
            if ($gameTemp.setTargetEvent) $gameTemp.setTargetEvent(null);
            $gameTemp.clearMoveTable();
        }
    }

    //=========================================================================
    // Perfil manda no movimento: <aiMove> do inimigo/ator/classe fica de fora
    //=========================================================================

    // Modos de roteiro do mapa que o perfil respeita.
    var SCENARIO_MODE = /^(stand|standy)$|aiming|region|position|flag/i;

    function profileOfEvent(event) {
        var unit = event && $gameSystem.EventToUnit ? $gameSystem.EventToUnit(event.eventId()) : null;
        if (!unit || !unit[1] || (unit[0] !== 'actor' && unit[0] !== 'enemy') || isConfused(unit[1])) return null;
        return profileOf(unit[1], event);
    }

    if (Game_Event.prototype.aiMove) {
        var _Game_Event_aiMove = Game_Event.prototype.aiMove;
        Game_Event.prototype.aiMove = function () {
            try {
                var own = this.event() && this.event().meta && this.event().meta.aiMove;
                if (!own && profileOfEvent(this)) return false;
            } catch (e) {
                console.error('[DT_SmartAI] aiMove', e);
            }
            return _Game_Event_aiMove.apply(this, arguments);
        };
    }

    function prepareProfileMode(event) {
        if (!profileOfEvent(event)) return;
        if (event.event() && event.event().meta && event.event().meta.aiMove) return;
        var user = $gameSystem.EventToUnit(event.eventId())[1];
        var mode = String(user.battleMode() || '');
        if (!SCENARIO_MODE.test(mode) && mode !== 'normal') user.setBattleMode('normal');
    }

    // Uma decisao por unidade: o contexto vale so dentro do srpgAICommand.
    var _Scene_Map_srpgAICommand = Scene_Map.prototype.srpgAICommand;
    Scene_Map.prototype.srpgAICommand = function () {
        _decision = null;
        _forced = null;
        _inDecision = true;
        try {
            try {
                prepareProfileMode($gameTemp.activeEvent());
            } catch (e) {
                console.error('[DT_SmartAI] modo do perfil', e);
            }
            tryMcts(this);
            var result = _Scene_Map_srpgAICommand.apply(this, arguments);
            if (_forced && _forced.skillId && !_forced.move) {
                var target = $gameTemp.targetEvent ? $gameTemp.targetEvent() : null;
                if (!target && S.log) console.log('[DT_SmartAI] MCTS: a habilidade escolhida ficou sem alvo; seguiu o motor.');
            }
            return result;
        } finally {
            _decision = null;
            _forced = null;
            _inDecision = false;
        }
    };

    //=========================================================================
    // Registro: alvo da IA no turno, habitos, revide do Vigilante
    //=========================================================================

    var _Scene_Map_srpgBattleStart = Scene_Map.prototype.srpgBattleStart;
    Scene_Map.prototype.srpgBattleStart = function (actionArray, targetArray) {
        try {
            var userEvent = $gameTemp.activeEvent();
            var targetEvent = $gameTemp.targetEvent();
            var phase = $gameSystem.isBattlePhase();
            if (userEvent && targetEvent && actionArray && targetArray && actionArray[1] && targetArray[1]) {
                var memo = turnMemo();
                if (phase === 'enemy_phase' || phase === 'auto_actor_phase') {
                    memo.targets[userEvent.eventId()] = targetEvent.eventId();
                }
                var opposite = actionArray[0] !== targetArray[0];
                if (opposite && profileOf(targetArray[1], targetEvent) === 'vigilante') {
                    targetEvent._dtRevenge = userEvent.eventId();
                }
                if (phase === 'actor_phase' && actionArray[0] === 'actor' && targetArray[0] === 'enemy') {
                    var action = actionArray[1].currentAction ? actionArray[1].currentAction() : null;
                    var skill = action && action.item();
                    if (skill && isOffensiveSkill(skill)) {
                        recordPlayerAttack(userEvent, actionArray[1], targetEvent, targetArray[1], skill);
                        _attackedThisAction = true;
                    }
                }
            }
        } catch (e) {
            console.error('[DT_SmartAI] registro', e);
        }
        return _Scene_Map_srpgBattleStart.apply(this, arguments);
    };

    var _Scene_Map_srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
    Scene_Map.prototype.srpgAfterAction = function () {
        try {
            var event = $gameTemp.activeEvent();
            var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
            if (unit && unit[0] === 'actor' && $gameSystem.isBattlePhase() === 'actor_phase') {
                if (!_attackedThisAction) recordPlayerWait(event, unit[1]);
            }
            // O Vigilante revida uma vez: limpa depois que ele age.
            if (event && event._dtRevenge && unit && unit[0] !== 'actor' && $gameSystem.isBattlePhase() === 'enemy_phase') {
                event._dtRevenge = 0;
            }
        } catch (e) {
            console.error('[DT_SmartAI] fim da acao', e);
        }
        _attackedThisAction = false;
        return _Scene_Map_srpgAfterAction.apply(this, arguments);
    };

    var _DataManager_setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function () {
        _DataManager_setupNewGame.apply(this, arguments);
        if ($gameSystem) {
            $gameSystem._dtAIHabits = (!S.resetOnNew && storedHabits()) || newHabits();
        }
    };

    //=========================================================================
    // Console
    //=========================================================================

    window.DTSmartAI = {
        version: '2.0',
        plan: function (battler, skillId) {
            var event = eventOf(battler);
            return planFor(battler, event, skillId ? $dataSkills[skillId] : null);
        },
        profile: function (battler) {
            return profileOf(battler, eventOf(battler));
        },
        role: function (battler) {
            return roleOfBattler(battler);
        },
        models: MODELS,
        profiles: Object.keys(PROFILES),
        settings: function () {
            return JSON.parse(JSON.stringify(S));
        },
        reloadSettings: function (done) {
            loadSettingsFile(done);
        },
        habits: function () {
            var h = habits();
            var pref = {};
            ROLES.forEach(function (r) { pref[r] = Number(rolePref(r).toFixed(2)); });
            return { amostras: h.n, preferencia: pref, finaliza: Number(h.finish.toFixed(2)),
                concentra: Number(h.focus.toFixed(2)), agressividade: h.aggr, distancia: h.dist,
                usoDoMovimento: h.moveUse, bruto: h };
        },
        resetHabits: function () {
            if ($gameSystem) $gameSystem._dtAIHabits = newHabits();
            storeHabits(newHabits());
            return true;
        },
        clearCache: function () {
            _cache = {};
            _cacheSize = 0;
        },
        _internal: {
            profileOf: profileOf, roleOf: roleOf, contextFor: contextFor, runMcts: runMcts,
            packFocus: packFocus, partnerOf: partnerOf, postOf: postOf, zoneOf: zoneOf,
            setForced: function (value) { _forced = value; }, forced: function () { return _forced; },
            beginDecision: function () { _decision = null; _inDecision = true; },
            endDecision: function () { _decision = null; _inDecision = false; _forced = null; },
            recordPlayerAttack: recordPlayerAttack, applySettings: applySettings
        }
    };
})();
