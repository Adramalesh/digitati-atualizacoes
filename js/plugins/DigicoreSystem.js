/*:
 * @plugindesc Sincroniza states de digicore/defray/brinco a partir do equipamento (substitui CE 06 e CE 10).
 * @author DigimonTactics
 *
 * @param Digimon Actors
 * @type actor[]
 * @desc IDs de atores que podem RECEBER state de digicore (humanos como
 * Senji/Licht/etc. nunca devem entrar nessa lista). Adicione o ID aqui
 * sempre que um novo Digimon for implementado.
 * @default ["2","4","5","6","7","9","16","17","18","19","24","26","29","30","32","33","35","38","39"]
 *
 * @param Agent Actors
 * @text Agentes
 * @type actor[]
 * @desc Humanos que podem RECEBER state de brinco (<Brinco Self> e
 * <Brinco Aura>). Adicione aqui quando entrar um agente novo.
 * @default ["1","3","8","10"]
 *
 * @param Equip Common Events
 * @text Eventos comuns de equipamento
 * @type common_event[]
 * @desc Eventos comuns que aplicam states pelo equipamento, para regras
 * que não cabem nas notetags. Rodam na hora, a cada troca.
 * @default ["10"]
 *
 * @help
 * Cada armor digicore declara seu efeito via notetag (pode ter as duas):
 *
 *   <Digicore Self: STATE_ID>
 *     Se um Digimon (listado em "Digimon Actors") equipar essa armor nele
 *     mesmo, SÓ ELE recebe STATE_ID.
 *
 *   <Digicore Aura: SOURCE_ACTOR_ID, STATE_ID>
 *     Se o ator SOURCE_ACTOR_ID (ex: 1 = Senji, 8 = Licht) equipar essa
 *     armor, TODOS os Digimons (listados em "Digimon Actors") recebem
 *     STATE_ID.
 *
 * Quando uma armor tem as duas notetags para o mesmo STATE_ID (ex: CHIP
 * HP), um Digimon recebe o state se ELE MESMO equipar (self) OU se a fonte
 * de aura equipar (aura) — o que vier primeiro não importa, é um OR.
 *
 * Brincos e equipamentos de agente usam o mesmo formato, mas quem recebe são
 * os humanos da lista "Agentes":
 *
 *   <Brinco Aura: SOURCE_ACTOR_ID, STATE_ID>
 *     Se o ator SOURCE_ACTOR_ID (ex: 3 = Shimazu) equipar, ele e TODOS os
 *     agentes que estão no grupo recebem STATE_ID.
 *
 *   <Brinco Self: STATE_ID>
 *     Só o agente que equipou recebe STATE_ID (ex.: Coturno do Protetor).
 *
 * Até 19/dez/2026 cada brinco era um bloco escrito à mão no CE 10; hoje
 * basta a notetag (Criador do Banco de Dados, aba Especial). No mapa, o
 * state volta sozinho se o agente o perder (cura total, queda em combate)
 * e quem entra no grupo recebe na hora, como o CE 10 fazia.
 *
 * IMPORTANTE: os Digimons não costumam estar em $gameParty no momento em
 * que um digicore é equipado no Senji (igual no CE 06 original, que sempre
 * operou direto sobre os atores via $gameActors/event command 313, nunca
 * via "in party"). Por isso este plugin NUNCA usa $gameParty — ele aplica e
 * remove states direto em $gameActors.actor(id) para cada ID configurado
 * nos parâmetros acima, independente de quem está oficialmente no grupo.
 *
 * A sincronização roda em Game_Actor.changeEquip (qualquer ator, dentro ou
 * fora do grupo) e uma vez ao iniciar Scene_Map (para corrigir saves
 * antigos). Não há polling contínuo nem switches de debounce: o estado
 * desejado é recalculado e comparado contra isStateAffected() a cada
 * chamada.
 *
 * Os "Eventos comuns de equipamento" são paralelos e só rodam no mapa; a
 * cada troca de equipamento eles também rodam na hora, para o state já valer
 * dentro do menu (Agentes / DigiArchive).
 *
 * Um state que acabou de ser removido fica marcado no resultado da ação do
 * ator até ele andar no mapa, e o RPG Maker recusa adicioná-lo de novo
 * nesse meio-tempo (tirar e recolocar o mesmo item no menu). A
 * sincronização ignora essa marca.
 *
 * Os chips de HP/MP e o Brinco da Resistência dão o bônus pela notetag
 * <maxhp Flat: +X> / <maxmp Flat: +X> no state (vale só enquanto o state
 * existe). Antes era addParam no <Custom Apply Effect>, que acumulava a
 * cada morte ou cura total; saves antigos são corrigidos ao carregar.
 *
 * Para a tela de Equipamentos (DT_ActorMenus), window.DigicoreSystem
 * calcula os states que o equipamento dá a cada ator (notetags acima e as
 * regras dos eventos comuns) e aplica a troca numa cópia do ator, para a
 * comparação de atributos já contar com eles.
 */

(function() {
  'use strict';

  var _effectsByState = null; // stateId -> {selfArmorIds:[...], auraEffects:[{armorId,sourceActorId}, ...]}

  var _params = PluginManager.parameters('DigicoreSystem');
  var DIGIMON_ACTOR_IDS = JSON.parse(_params['Digimon Actors'] || '[]').map(Number);
  var AGENT_ACTOR_IDS = JSON.parse(_params['Agent Actors'] || '["1","3","8","10"]').map(Number);
  var EQUIP_EVENT_IDS = JSON.parse(_params['Equip Common Events'] || '["10"]').map(Number).filter(Boolean);

  // HP CHIP 1.0 (state 23) e MP CHIP (state 261): o bônus de MaxHP/MaxMP é
  // <maxhp Flat>/<maxmp Flat> no próprio state; o <Custom Apply Effect> só
  // cura o valor ganho (o do MP CHIP, só com a switch abaixo ON). O
  // <Custom Remove Effect> do MP CHIP desliga a própria switch. O Brinco da
  // Resistência (state 69) segue a mesma regra com a switch 151.
  var ENABLE_SWITCH_BY_STATE = {23: 130, 261: 214, 69: 151};

  function buildEffectTable() {
    var table = {};
    function entry(stateId) {
      return table[stateId] || (table[stateId] = {selfArmorIds: [], auraEffects: []});
    }
    $dataArmors.forEach(function(armor) {
      if (!armor || !armor.note) return;
      var note = armor.note;
      var selfMatch = note.match(/<Digicore Self:\s*(\d+)\s*>/i);
      if (selfMatch) {
        entry(Number(selfMatch[1])).selfArmorIds.push(armor.id);
      }
      var auraMatch = note.match(/<Digicore Aura:\s*(\d+)\s*,\s*(\d+)\s*>/i);
      if (auraMatch) {
        var sourceActorId = Number(auraMatch[1]);
        var auraState = Number(auraMatch[2]);
        entry(auraState).auraEffects.push({armorId: armor.id, sourceActorId: sourceActorId});
      }
    });
    return table;
  }

  function effectsByState() {
    if (!_effectsByState) _effectsByState = buildEffectTable();
    return _effectsByState;
  }

  // Itens sem <Not Independent Item> são "independentes" (YEP_ItemCore):
  // ao equipar, ganham um id de instância único e o id original fica em
  // baseItemId. getBaseItem() resolve os dois casos.
  function equipsHave(equips, kind, itemId) {
    return equips.some(function(item) {
      if (!item) return false;
      if (kind === 'weapon' ? !DataManager.isWeapon(item) : !DataManager.isArmor(item)) return false;
      return DataManager.getBaseItem(item).id === itemId;
    });
  }

  function actorHasArmor(actor, armorId) {
    return equipsHave(actor.equips(), 'armor', armorId);
  }

  function auraWants(auraEffects) {
    return auraEffects.some(function(effect) {
      var source = $gameActors.actor(effect.sourceActorId);
      return source && actorHasArmor(source, effect.armorId);
    });
  }

  //---------------------------------------------------------------------------
  // Brincos e equipamentos de agente (<Brinco Self>, <Brinco Aura>)
  //---------------------------------------------------------------------------

  var _agentEffects = null; // [{armorId, sourceActorId (0 = quem equipar), stateId}]

  function agentEffects() {
    if (_agentEffects) return _agentEffects;
    _agentEffects = [];
    $dataArmors.forEach(function(armor) {
      if (!armor || !armor.note) return;
      var self = armor.note.match(/<Brinco Self:\s*(\d+)\s*>/i);
      if (self) _agentEffects.push({armorId: armor.id, sourceActorId: 0, stateId: Number(self[1])});
      var aura = armor.note.match(/<Brinco Aura:\s*(\d+)\s*,\s*(\d+)\s*>/i);
      if (aura) _agentEffects.push({armorId: armor.id, sourceActorId: Number(aura[1]), stateId: Number(aura[2])});
    });
    return _agentEffects;
  }

  // {actorId: {stateId: needsParty}}: o que o equipamento atual dá a cada
  // agente. needsParty = o state vem de outra pessoa, então só vale para
  // quem está no grupo. equipsOf(actor) permite trocar o equipamento de
  // alguém (prévia).
  function agentStatesWanted(equipsOf) {
    var wanted = {};
    var cache = {};
    // IDs (do banco) das armaduras de cada um, lidos uma vez por conta.
    function has(actorId, armorId) {
      if (!cache[actorId]) {
        var actor = $gameActors.actor(actorId);
        cache[actorId] = (actor ? equipsOf(actor) : []).filter(function(item) {
          return item && DataManager.isArmor(item);
        }).map(function(item) {
          return DataManager.getBaseItem(item).id;
        });
      }
      return cache[actorId].indexOf(armorId) >= 0;
    }
    AGENT_ACTOR_IDS.forEach(function(actorId) { wanted[actorId] = {}; });
    agentEffects().forEach(function(effect) {
      var shared = effect.sourceActorId > 0 && has(effect.sourceActorId, effect.armorId);
      AGENT_ACTOR_IDS.forEach(function(actorId) {
        var own = effect.sourceActorId > 0 ? shared && actorId === effect.sourceActorId : has(actorId, effect.armorId);
        if (own) wanted[actorId][effect.stateId] = false;
        else if (shared && wanted[actorId][effect.stateId] === undefined) wanted[actorId][effect.stateId] = true;
      });
    });
    return wanted;
  }

  function actorEquips(actor) {
    return actor.equips();
  }

  function isInParty(actorId) {
    return !!$gameParty && $gameParty._actors.indexOf(actorId) >= 0;
  }

  // O RPG Maker recusa adicionar um state que o ator perdeu desde o último
  // clearResult (que fora da batalha só acontece ao andar no mapa).
  var _ignoreRemovedMark = false;

  var _Game_ActionResult_isStateRemoved = Game_ActionResult.prototype.isStateRemoved;
  Game_ActionResult.prototype.isStateRemoved = function(stateId) {
    if (_ignoreRemovedMark) return false;
    return _Game_ActionResult_isStateRemoved.call(this, stateId);
  };

  //---------------------------------------------------------------------------
  // Eventos comuns de equipamento (parâmetro "Equip Common Events")
  //---------------------------------------------------------------------------

  // Roda a lista inteira de uma vez (o CE é paralelo: só tem condições,
  // switches, scripts e states; a espera do fim é ignorada).
  function runEquipEventsNow() {
    if (!$dataCommonEvents || !$gameSwitches || !$gameActors) return;
    EQUIP_EVENT_IDS.forEach(function(id) {
      var event = $dataCommonEvents[id];
      if (!event || !event.list || event.list.length <= 1) return;
      var interpreter = new Game_Interpreter();
      interpreter.setup(event.list, 0);
      for (var guard = 0; interpreter._list && guard < 20000; guard++) {
        interpreter.executeCommand();
        interpreter._waitCount = 0;
        interpreter._waitMode = '';
      }
    });
  }

  // Regras para a prévia: "se o ator A tem o item X, o ator B ganha o
  // state S" (condição de ator com arma/armadura e, dentro dela, Mudar
  // State com "adicionar" para um ator fixo; 0 = grupo todo).
  var _eventRules = null;

  function equipEventRules() {
    if (_eventRules) return _eventRules;
    _eventRules = [];
    EQUIP_EVENT_IDS.forEach(function(id) {
      var list = $dataCommonEvents && $dataCommonEvents[id] ? $dataCommonEvents[id].list : [];
      list.forEach(function(cmd, i) {
        var p = cmd.parameters;
        if (cmd.code !== 111 || p[0] !== 4 || (p[2] !== 4 && p[2] !== 5)) return;
        for (var j = i + 1; j < list.length && list[j].indent > cmd.indent; j++) {
          var q = list[j].parameters;
          if (list[j].code === 313 && q[0] === 0 && q[2] === 0) {
            _eventRules.push({
              kind: p[2] === 4 ? 'weapon' : 'armor',
              itemId: p[3],
              sourceActorId: p[1],
              targetActorId: q[1],
              stateId: q[3]
            });
          }
        }
      });
    });
    return _eventRules;
  }

  //---------------------------------------------------------------------------
  // Prévia para a tela de Equipamentos
  //---------------------------------------------------------------------------

  // States que o equipamento de todos dá a este ator. override troca o
  // equipamento DESTE ator (a troca que está sendo comparada).
  function equipStatesFor(actor, override) {
    var actorId = actor.actorId();
    function equipsOf(other) {
      if (!other) return [];
      return override && other.actorId() === actorId ? override : other.equips();
    }
    var isDigimon = DIGIMON_ACTOR_IDS.indexOf(actorId) >= 0;
    var wanted = [];
    function want(stateId) {
      if (wanted.indexOf(stateId) < 0) wanted.push(stateId);
    }
    if (isDigimon) {
      var table = effectsByState();
      Object.keys(table).forEach(function(stateIdKey) {
        var effect = table[stateIdKey];
        var self = effect.selfArmorIds.some(function(armorId) {
          return equipsHave(equipsOf(actor), 'armor', armorId);
        });
        var aura = effect.auraEffects.some(function(e) {
          return equipsHave(equipsOf($gameActors.actor(e.sourceActorId)), 'armor', e.armorId);
        });
        if (self || aura) want(Number(stateIdKey));
      });
    }
    var agent = agentStatesWanted(equipsOf)[actorId] || {};
    Object.keys(agent).forEach(function(stateIdKey) {
      if (!agent[stateIdKey] || isInParty(actorId)) want(Number(stateIdKey));
    });
    equipEventRules().forEach(function(rule) {
      if (rule.targetActorId !== 0 && rule.targetActorId !== actorId) return;
      if (equipsHave(equipsOf($gameActors.actor(rule.sourceActorId)), rule.kind, rule.itemId)) want(rule.stateId);
    });
    return wanted;
  }

  // Aplica em tempActor (cópia do ator com o equipamento novo) os states
  // que a troca daria ou tiraria, sem rodar efeitos de script. Os bônus de
  // HP/MP dos chips são <maxhp Flat>/<maxmp Flat> no state, então entram
  // sozinhos no param().
  function previewEquipChange(actor, tempActor) {
    if (!actor || !tempActor) return;
    var before = equipStatesFor(actor, null);
    var after = equipStatesFor(actor, tempActor.equips());
    var changed = false;
    after.forEach(function(stateId) {
      if (before.indexOf(stateId) >= 0 || tempActor.isStateAffected(stateId)) return;
      tempActor._states.push(stateId);
      tempActor._stateTurns[stateId] = 0;
      changed = true;
    });
    before.forEach(function(stateId) {
      if (after.indexOf(stateId) >= 0 || !tempActor.isStateAffected(stateId)) return;
      tempActor._states.splice(tempActor._states.indexOf(stateId), 1);
      delete tempActor._stateTurns[stateId];
      changed = true;
    });
    if (changed) {
      tempActor.sortStates();
      // Sem o refresh do Game_Battler (com HP 0 ele aplicaria a morte na
      // cópia); o cache de parâmetros do YEP_BaseParamControl é limpo aqui.
      Game_BattlerBase.prototype.refresh.call(tempActor);
      tempActor._baseParamCache = undefined;
    }
  }

  window.DigicoreSystem = {
    equipStatesFor: equipStatesFor,
    previewEquipChange: previewEquipChange
  };

  // $gameActors.actor(id) cria o ator na hora (lazy) se ele ainda não
  // existir. Isso dispara Game_Actor.initEquips -> changeEquip para os
  // equips iniciais, que por sua vez chamaria synchronizeDigicores de novo
  // ANTES do ator atual terminar de ser construído — reentrância infinita
  // (estoura a pilha). A guarda abaixo impede chamadas aninhadas: a
  // primeira chamada (mais externa) sempre processa tudo até o fim.
  var _isSyncing = false;

  function giveState(actor, stateId) {
    var enableSwitch = ENABLE_SWITCH_BY_STATE[stateId];
    if (enableSwitch) $gameSwitches.setValue(enableSwitch, true);
    actor.addState(stateId);
  }

  // Tira do resultado da ação a marca do state que veio do equipamento: a
  // sincronização dos agentes roda no meio do combate e não pode aparecer
  // como "ganhou/perdeu estado" do golpe em andamento.
  function forgetResultMark(actor, stateId) {
    var result = actor.result();
    ['addedStates', 'removedStates'].forEach(function(key) {
      var index = result[key].indexOf(stateId);
      if (index >= 0) result[key].splice(index, 1);
    });
  }

  // Brincos. addOnly (a cada 2 quadros no mapa): só devolve o que falta; um
  // state igual vindo de outra fonte só sai numa sincronização completa.
  var _agentSignature = '';

  function synchronizeAgents(addOnly) {
    if (_isSyncing || !$dataArmors || !$gameActors || !$gameParty) return;
    var effects = agentEffects();
    if (!effects.length) return;
    _isSyncing = true;
    _ignoreRemovedMark = true;
    try {
      var wanted = agentStatesWanted(actorEquips);
      // Equipamento mudou por um caminho que não passa pelo changeEquip.
      var signature = JSON.stringify(wanted);
      if (signature !== _agentSignature) addOnly = false;
      _agentSignature = signature;
      AGENT_ACTOR_IDS.forEach(function(actorId) {
        var actor = $gameActors.actor(actorId);
        if (!actor) return;
        Object.keys(wanted[actorId]).map(Number).forEach(function(stateId) {
          if (actor._states.indexOf(stateId) >= 0 || !actor.isAlive()) return;
          if (wanted[actorId][stateId] && !isInParty(actorId)) return;
          giveState(actor, stateId);
          forgetResultMark(actor, stateId);
        });
        if (addOnly) return;
        effects.forEach(function(effect) {
          var stateId = effect.stateId;
          if (wanted[actorId][stateId] !== undefined || actor._states.indexOf(stateId) < 0) return;
          actor.removeState(stateId);
          forgetResultMark(actor, stateId);
        });
      });
    } finally {
      _isSyncing = false;
      _ignoreRemovedMark = false;
    }
  }

  function synchronizeDigicores() {
    if (_isSyncing || !$dataArmors || !$gameActors) return;
    _isSyncing = true;
    _ignoreRemovedMark = true;
    try {
      var table = effectsByState();
      Object.keys(table).forEach(function(stateIdKey) {
        var stateId = Number(stateIdKey);
        var effect = table[stateIdKey];
        var sharedAuraWants = auraWants(effect.auraEffects);
        DIGIMON_ACTOR_IDS.forEach(function(actorId) {
          var actor = $gameActors.actor(actorId);
          if (!actor) return;
          var selfWants = effect.selfArmorIds.some(function(armorId) {
            return actorHasArmor(actor, armorId);
          });
          var wants = selfWants || sharedAuraWants;
          var has = actor.isStateAffected(stateId);
          if (wants && !has) giveState(actor, stateId);
          if (!wants && has) actor.removeState(stateId);
        });
      });
    } finally {
      _isSyncing = false;
      _ignoreRemovedMark = false;
    }
  }

  // States dos eventos comuns de equipamento já no menu.
  function synchronizeEquipEvents() {
    if (_isSyncing) return;
    _isSyncing = true;
    _ignoreRemovedMark = true;
    try {
      runEquipEventsNow();
    } finally {
      _isSyncing = false;
      _ignoreRemovedMark = false;
    }
  }

  var _Game_Actor_changeEquip = Game_Actor.prototype.changeEquip;
  Game_Actor.prototype.changeEquip = function(slotId, item) {
    _Game_Actor_changeEquip.call(this, slotId, item);
    synchronizeDigicores();
    synchronizeAgents(false);
    synchronizeEquipEvents();
  };

  // No mapa (inclusive em combate SRPG), no ritmo que o CE 10 tinha.
  var _agentTick = 0;

  var _Game_Map_update = Game_Map.prototype.update;
  Game_Map.prototype.update = function(sceneActive) {
    _Game_Map_update.call(this, sceneActive);
    if (++_agentTick % 2 === 0) synchronizeAgents(true);
  };

  var _Scene_Map_start = Scene_Map.prototype.start;
  Scene_Map.prototype.start = function() {
    _Scene_Map_start.call(this);
    synchronizeDigicores();
    synchronizeAgents(false);
  };

  // endSRPG (fim da batalha/fase SRPG no mapa) chama recoverAll() em cada
  // unidade quando srpgBattleEndAllHeal está ligado, e recoverAll() chama
  // clearStates() — que apaga TODOS os states do ator, incluindo os de
  // digicore (mesmo equipado). É também o momento em que efeitos de uso
  // único (ex: OneDrive, consumido via <Custom Respond Effect> ao reviver)
  // devem "recarregar". Resincronizar aqui cobre os dois casos de uma vez.
  var _Game_System_endSRPG = Game_System.prototype.endSRPG;
  Game_System.prototype.endSRPG = function() {
    _Game_System_endSRPG.call(this);
    synchronizeDigicores();
    synchronizeAgents(false);
  };

  // Saves antigos: os chips de HP/MP e o Brinco da Resistência somavam o
  // bônus no HP/MP máximo permanente (addParam) e só tiravam no "remover";
  // morte e cura total (fim de toda batalha SRPG) limpam o state sem rodar
  // o "remover", e a ressincronização somava de novo. Hoje o bônus é
  // <maxhp Flat>/<maxmp Flat> no state. Nada mais no jogo mexe no HP/MP
  // máximo permanente, então o acumulado é zerado uma vez por save.
  var _DataManager_extractSaveContents = DataManager.extractSaveContents;
  DataManager.extractSaveContents = function(contents) {
    _DataManager_extractSaveContents.call(this, contents);
    if (!$gameSystem || $gameSystem._dtChipParamFix || !$gameActors) return;
    $gameSystem._dtChipParamFix = true;
    $gameActors._data.forEach(function(actor) {
      if (!actor || !actor._paramPlus) return;
      if (!actor._paramPlus[0] && !actor._paramPlus[1]) return;
      actor._paramPlus[0] = 0;
      actor._paramPlus[1] = 0;
      actor.refresh();
    });
  };

})();
