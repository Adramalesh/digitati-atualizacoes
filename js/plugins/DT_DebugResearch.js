//=============================================================================
// DT_DebugResearch.js
//=============================================================================
/*:
 * @plugindesc v1.1 Atualizacoes do Debug: espacos de atualizacao por versao
 * do Debug, pesquisa por batalha vencida e arvore de melhorias por capitulo.
 * @author Walter
 *
 * @param Debug Items
 * @desc Debugs e quantos espacos de atualizacao cada um tem. Tambem da
 * para usar <DT Debug Slots: N> na nota da armadura.
 * @type struct<DebugItem>[]
 * @default ["{\"armorId\":\"17\",\"slots\":\"1\"}","{\"armorId\":\"19\",\"slots\":\"2\"}","{\"armorId\":\"88\",\"slots\":\"3\"}"]
 *
 * @param Researches
 * @desc Atualizacoes que podem ser pesquisadas. Cada uma tem a versao
 * padrao e as melhorias (uma por linha em Versoes).
 * @type struct<Research>[]
 * @default ["{\"key\":\"data\",\"name\":\"Pesquisa de Dano Data\",\"icon\":\"448\",\"description\":\"\\\"Aumenta o dano do Debug contra Digimons tipo Data.\\\"\",\"targetStates\":\"84\",\"targetLabel\":\"Data\",\"showSwitch\":\"0\",\"levels\":\"[\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"Padrão\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"10\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"25\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"1.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2001\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 2\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"2.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"30\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"75\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2002\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 3\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"3.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"100\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2003\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 4\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"4.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"125\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2004\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 5\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\"]\"}","{\"key\":\"vacina\",\"name\":\"Pesquisa de Dano Vacina\",\"icon\":\"416\",\"description\":\"\\\"Aumenta o dano do Debug contra Digimons tipo Vacina.\\\"\",\"targetStates\":\"83\",\"targetLabel\":\"Vacina\",\"showSwitch\":\"0\",\"levels\":\"[\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"Padrão\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"10\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"25\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"1.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2001\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 2\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"2.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"30\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"75\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2002\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 3\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"3.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"100\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2003\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 4\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"4.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"125\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2004\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 5\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\"]\"}","{\"key\":\"virus\",\"name\":\"Pesquisa de Dano Vírus\",\"icon\":\"432\",\"description\":\"\\\"Aumenta o dano do Debug contra Digimons tipo Vírus.\\\"\",\"targetStates\":\"85\",\"targetLabel\":\"Vírus\",\"showSwitch\":\"0\",\"levels\":\"[\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"Padrão\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"10\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"25\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"1.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2001\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 2\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"2.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"30\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"75\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2002\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 3\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"3.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"100\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2003\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 4\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"4.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"125\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2004\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 5\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\"]\"}","{\"key\":\"critico\",\"name\":\"Pesquisa de Crítico\",\"icon\":\"70\",\"description\":\"\\\"Aumenta a taxa de crítico do Debug. As habilidades Debug passam a poder dar crítico.\\\"\",\"targetStates\":\"\",\"targetLabel\":\"\",\"showSwitch\":\"0\",\"levels\":\"[\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"Padrão\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"10\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"10\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"1.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2001\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 2\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"2.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"30\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"30\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2002\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 3\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"3.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2003\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 4\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"4.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"50\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2004\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 5\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\"]\"}","{\"key\":\"alcance\",\"name\":\"Pesquisa de Alcance\",\"icon\":\"102\",\"description\":\"\\\"Aumenta o alcance das habilidades Debug. Leva o dobro de vitórias para pesquisar.\\\"\",\"targetStates\":\"\",\"targetLabel\":\"\",\"showSwitch\":\"0\",\"levels\":\"[\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"Padrão\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"20\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"1\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"1.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"40\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"2\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2001\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 2\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"2.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"60\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"3\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2002\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 3\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"3.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"80\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"4\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2003\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 4\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\",\\\"{\\\\\\\"name\\\\\\\":\\\\\\\"4.0\\\\\\\",\\\\\\\"battles\\\\\\\":\\\\\\\"100\\\\\\\",\\\\\\\"damage\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"crit\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"range\\\\\\\":\\\\\\\"5\\\\\\\",\\\\\\\"switchId\\\\\\\":\\\\\\\"2004\\\\\\\",\\\\\\\"lockText\\\\\\\":\\\\\\\"Capítulo 5\\\\\\\",\\\\\\\"userState\\\\\\\":\\\\\\\"0\\\\\\\",\\\\\\\"effectText\\\\\\\":\\\\\\\"\\\\\\\"}\\\"]\"}"]
 *
 * @param Skill Types
 * @desc Tipos de habilidade que recebem o bonus de dano (separar por
 * virgula). Vazio = todo dano causado pelo agente.
 * @default 5
 *
 * @param Scope Text
 * @desc Frase na tela das atualizacoes dizendo onde o bonus vale.
 * @default Os bônus valem para as habilidades Debug do agente.
 *
 * @param Battles Per Win
 * @desc Batalhas somadas na pesquisa a cada vitoria.
 * @type number
 * @min 1
 * @default 1
 *
 * @param Deployed Only
 * @desc true = so pesquisa a atualizacao de quem foi para a batalha.
 * false = de todos os agentes com Debug.
 * @type boolean
 * @default true
 *
 * @param Exclusive
 * @desc true = cada atualizacao fica em um agente por vez.
 * false = varios agentes podem usar a mesma ao mesmo tempo.
 * @type boolean
 * @default false
 *
 * @param Change In Battle
 * @desc Permite trocar as atualizacoes pela tela de Equipamentos aberta
 * durante uma batalha SRPG.
 * @type boolean
 * @default true
 *
 * @param Tab Name
 * @desc Nome da aba na tela de Equipamentos.
 * @default Atualizações
 *
 * @param Tab Icon
 * @desc Icone da aba. 0 = icone do Debug equipado.
 * @type number
 * @default 0
 *
 * @param Victory Window
 * @desc Mostra o progresso das pesquisas na tela de resultado da batalha.
 * @type boolean
 * @default true
 *
 * @help
 * ============================================================================
 * DT_DebugResearch — Atualizacoes do Debug
 * ============================================================================
 * Carregar DEPOIS de DT_ActorMenus.js e SRPG_VictoryBattle.js (fim da lista).
 *
 * Debugs
 *   Cada Debug tem espacos de atualizacao (parametro "Debug Items" ou a nota
 *   <DT Debug Slots: N> na armadura). Padrao: Debug 1.0 = 1, 2.0 = 2,
 *   3.0 = 3. Para criar um Debug novo: crie a armadura no banco de dados e
 *   coloque <DT Debug Slots: 4> na nota (ou acrescente no parametro).
 *
 * Tela de Equipamentos
 *   Com um Debug equipado aparece a aba "Atualizacoes": escolha o espaco e a
 *   atualizacao. Os espacos ficam guardados por agente; trocar para um Debug
 *   com menos espacos so desliga os que sobram (voltam ao equipar o maior).
 *
 * Pesquisa
 *   A atualizacao equipada e pesquisada: cada batalha vencida soma 1. Ao
 *   chegar em 100% a versao fica pronta e passa a valer. Continuando
 *   equipada, ela ja comeca a pesquisa da proxima versao (a anterior segue
 *   valendo). As pesquisas sao do grupo: valem em qualquer Debug.
 *   Versao travada por capitulo: as batalhas acumulam ate 100% e a versao
 *   fica pronta quando a switch do capitulo ligar (igual ao Vinculo).
 *
 * Criar pesquisas (parametro "Researches")
 *   Chave       identificador unico (nao mudar depois de usar no jogo).
 *   Estados-alvo o bonus de dano vale contra quem tem um destes estados
 *               (83 Vacina, 84 Data, 85 Virus). Vazio = contra todos.
 *   Versoes     a primeira e a padrao; cada linha seguinte e uma melhoria.
 *               Batalhas  = batalhas vencidas para pesquisar ESSA versao.
 *               Dano %    = bonus total da versao (nao soma com a anterior).
 *               Critico % = taxa de critico a mais nas habilidades Debug
 *                           (total da versao). Com valor, as habilidades
 *                           Debug passam a poder dar critico.
 *               Alcance   = alcance a mais nas habilidades Debug (total).
 *               Switch    = capitulo que libera (0 = sempre).
 *               Estado    = estado passivo no agente enquanto a versao vale
 *                           (para efeitos que nao sao dano).
 *
 * Chamadas de script
 *   DTDebugResearch.setLevel('data', 2)     versoes prontas (0 = nenhuma)
 *   DTDebugResearch.addBattles('data', 5)   soma batalhas na pesquisa atual
 *   DTDebugResearch.doneLevels('data')      quantas versoes estao prontas
 *   DTDebugResearch.damageBonus(a, b)       bonus % do agente a contra b
 *   DTDebugResearch.critBonus(a)            critico % a mais do agente a
 *   DTDebugResearch.rangeBonus(a)           alcance a mais do agente a
 */
/*~struct~DebugItem:
 * @param armorId
 * @text Armadura
 * @type armor
 * @default 0
 *
 * @param slots
 * @text Espacos
 * @type number
 * @min 0
 * @default 1
 */
/*~struct~Research:
 * @param key
 * @text Chave
 * @desc Identificador unico (ex.: data). Nao mudar depois de usar no jogo.
 * @default nova
 *
 * @param name
 * @text Nome
 * @default Nova pesquisa
 *
 * @param icon
 * @text Icone
 * @type number
 * @default 0
 *
 * @param description
 * @text Descricao
 * @type note
 * @default ""
 *
 * @param targetStates
 * @text Estados-alvo
 * @desc O bonus de dano vale contra quem tem um destes estados (separar
 * por virgula). Vazio = contra todos.
 * @default
 *
 * @param targetLabel
 * @text Nome do alvo
 * @desc Usado no texto automatico do efeito (ex.: Data).
 * @default
 *
 * @param showSwitch
 * @text Switch para aparecer
 * @desc A pesquisa so aparece com esta switch ligada (0 = sempre).
 * @type switch
 * @default 0
 *
 * @param levels
 * @text Versoes
 * @desc A primeira e a padrao; as seguintes sao as melhorias.
 * @type struct<ResearchLevel>[]
 * @default []
 */
/*~struct~ResearchLevel:
 * @param name
 * @text Nome da versao
 * @default Padrão
 *
 * @param battles
 * @text Batalhas
 * @desc Batalhas vencidas para pesquisar esta versao.
 * @type number
 * @min 1
 * @default 10
 *
 * @param damage
 * @text Dano %
 * @desc Bonus de dano total desta versao (nao soma com a anterior).
 * @type number
 * @min -100
 * @default 25
 *
 * @param crit
 * @text Critico %
 * @desc Taxa de critico a mais nas habilidades Debug (total da versao).
 * @type number
 * @min 0
 * @default 0
 *
 * @param range
 * @text Alcance
 * @desc Alcance a mais nas habilidades Debug (total da versao).
 * @type number
 * @min 0
 * @default 0
 *
 * @param switchId
 * @text Switch do capitulo
 * @desc Esta versao so fica pronta com a switch ligada (0 = sempre).
 * @type switch
 * @default 0
 *
 * @param lockText
 * @text Texto da trava
 * @desc Ex.: Capítulo 3 (aparece como "Libera no Capítulo 3").
 * @default
 *
 * @param userState
 * @text Estado no agente
 * @desc Estado passivo no agente enquanto esta versao vale (0 = nenhum).
 * @type state
 * @default 0
 *
 * @param effectText
 * @text Texto do efeito
 * @desc Vazio = texto automatico (ex.: +25% de dano em Digimons tipo Data).
 * @default
 */

(function () {
    'use strict';

    var PLUGIN_NAME = 'DT_DebugResearch';
    var params = PluginManager.parameters(PLUGIN_NAME);

    function parseJson(text, fallback) {
        if (text === undefined || text === null || text === '') return fallback;
        if (typeof text !== 'string') return text;
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    function toNumber(value, fallback) {
        var n = Number(value);
        return value === '' || value === undefined || isNaN(n) ? fallback : n;
    }

    function numberList(text) {
        return String(text || '').split(',').map(function (s) {
            return Number(s.trim());
        }).filter(function (n) {
            return n > 0;
        });
    }

    function boolParam(name, fallback) {
        var value = params[name];
        if (value === undefined || value === '') return fallback;
        return String(value) === 'true';
    }

    //=========================================================================
    // Parametros
    //=========================================================================

    var DEBUG_ITEMS = {};
    parseJson(params['Debug Items'], []).forEach(function (json) {
        var data = parseJson(json, null);
        var armorId = data ? toNumber(data.armorId, 0) : 0;
        if (armorId > 0) DEBUG_ITEMS[armorId] = Math.max(0, toNumber(data.slots, 1));
    });

    function parseLevel(json) {
        var data = parseJson(json, null);
        if (!data) return null;
        return {
            name: String(data.name || ''),
            battles: Math.max(1, toNumber(data.battles, 10)),
            damage: toNumber(data.damage, 0),
            crit: toNumber(data.crit, 0),
            range: toNumber(data.range, 0),
            switchId: toNumber(data.switchId, 0),
            lockText: String(data.lockText || ''),
            userState: toNumber(data.userState, 0),
            effectText: String(data.effectText || '')
        };
    }

    function parseResearch(json) {
        var data = parseJson(json, null);
        if (!data || !data.key) return null;
        var levels = parseJson(data.levels, []).map(parseLevel).filter(Boolean);
        if (levels.length === 0) return null;
        return {
            key: String(data.key).trim(),
            name: String(data.name || data.key),
            icon: toNumber(data.icon, 0),
            description: String(parseJson(data.description, data.description) || ''),
            targetStates: numberList(data.targetStates),
            targetLabel: String(data.targetLabel || ''),
            showSwitch: toNumber(data.showSwitch, 0),
            levels: levels
        };
    }

    // Mesmas pesquisas do @default, para plugins.js sem o parametro.
    function defaultResearches() {
        var locks = [[0, ''], [2001, 'Capítulo 2'], [2002, 'Capítulo 3'], [2003, 'Capítulo 4'], [2004, 'Capítulo 5']];
        var names = ['Padrão', '1.0', '2.0', '3.0', '4.0'];
        function levels(battles, field, step) {
            return names.map(function (name, i) {
                var level = {
                    name: name, battles: battles * (i + 1), damage: 0, crit: 0, range: 0,
                    switchId: locks[i][0], lockText: locks[i][1], userState: 0, effectText: ''
                };
                level[field] = step * (i + 1);
                return level;
            });
        }
        var damage = [
            { key: 'data', name: 'Pesquisa de Dano Data', icon: 448, targetStates: [84], targetLabel: 'Data' },
            { key: 'vacina', name: 'Pesquisa de Dano Vacina', icon: 416, targetStates: [83], targetLabel: 'Vacina' },
            { key: 'virus', name: 'Pesquisa de Dano Vírus', icon: 432, targetStates: [85], targetLabel: 'Vírus' }
        ].map(function (r) {
            r.description = 'Aumenta o dano do Debug contra Digimons tipo ' + r.targetLabel + '.';
            r.showSwitch = 0;
            r.levels = levels(10, 'damage', 25);
            return r;
        });
        return damage.concat([
            {
                key: 'critico', name: 'Pesquisa de Crítico', icon: 70, targetStates: [], targetLabel: '',
                description: 'Aumenta a taxa de crítico do Debug. As habilidades Debug passam a poder dar crítico.',
                showSwitch: 0, levels: levels(10, 'crit', 10)
            },
            {
                key: 'alcance', name: 'Pesquisa de Alcance', icon: 102, targetStates: [], targetLabel: '',
                description: 'Aumenta o alcance das habilidades Debug. Leva o dobro de vitórias para pesquisar.',
                showSwitch: 0, levels: levels(20, 'range', 1)
            }
        ]);
    }

    var RESEARCHES = parseJson(params['Researches'], null);
    RESEARCHES = Array.isArray(RESEARCHES) ? RESEARCHES.map(parseResearch).filter(Boolean) : defaultResearches();

    var SKILL_TYPES = numberList(params['Skill Types'] === undefined ? '5' : params['Skill Types']);
    var SCOPE_TEXT = String(params['Scope Text'] === undefined ? 'Os bônus valem para as habilidades Debug do agente.' : params['Scope Text']);
    var BATTLES_PER_WIN = Math.max(1, toNumber(params['Battles Per Win'], 1));
    var DEPLOYED_ONLY = boolParam('Deployed Only', true);
    var EXCLUSIVE = boolParam('Exclusive', false);
    var CHANGE_IN_BATTLE = boolParam('Change In Battle', true);
    var TAB_NAME = String(params['Tab Name'] || 'Atualizações');
    var TAB_ICON = toNumber(params['Tab Icon'], 0);
    var VICTORY_WINDOW = boolParam('Victory Window', true);
    var TAB_SYMBOL = 'dtDebug';
    var REMOVE_ICON = 16;

    var LOCK_SWITCHES = [];
    RESEARCHES.forEach(function (r) {
        r.levels.forEach(function (level) {
            if (level.switchId && LOCK_SWITCHES.indexOf(level.switchId) < 0) LOCK_SWITCHES.push(level.switchId);
        });
    });

    //=========================================================================
    // Regras (window.DTDebugResearch)
    //=========================================================================

    var DR = {};
    DR._version = 0;

    DR.store = function () {
        var sys = $gameSystem;
        if (!sys._dtDebugResearch) sys._dtDebugResearch = {};
        var data = sys._dtDebugResearch;
        if (!data.done) data.done = {};
        if (!data.progress) data.progress = {};
        if (!data.loadout) data.loadout = {};
        return data;
    };

    DR.all = function () {
        return RESEARCHES;
    };

    DR.research = function (key) {
        for (var i = 0; i < RESEARCHES.length; i++) {
            if (RESEARCHES[i].key === key) return RESEARCHES[i];
        }
        return null;
    };

    DR.isVisible = function (research) {
        return !!research && (!research.showSwitch || $gameSwitches.value(research.showSwitch));
    };

    DR.list = function () {
        return RESEARCHES.filter(DR.isVisible);
    };

    DR.doneLevels = function (key) {
        var research = DR.research(key);
        if (!research || !$gameSystem) return 0;
        return Math.max(0, Math.min(research.levels.length, Number(DR.store().done[key] || 0)));
    };

    DR.currentLevel = function (key) {
        var research = DR.research(key);
        var done = DR.doneLevels(key);
        return research && done > 0 ? research.levels[done - 1] : null;
    };

    DR.nextLevel = function (key) {
        var research = DR.research(key);
        var done = DR.doneLevels(key);
        return research && done < research.levels.length ? research.levels[done] : null;
    };

    DR.progress = function (key) {
        var next = DR.nextLevel(key);
        if (!next) return 0;
        return Math.max(0, Math.min(next.battles, Number(DR.store().progress[key] || 0)));
    };

    DR.isUnlocked = function (level) {
        return !!level && (!level.switchId || $gameSwitches.value(level.switchId));
    };

    DR.levelTitle = function (level) {
        if (!level) return '';
        return /^\d/.test(level.name) ? 'Versão ' + level.name : level.name;
    };

    DR.lockLabel = function (level) {
        return 'Libera no ' + (level.lockText || 'próximo capítulo');
    };

    DR.effectText = function (research, level) {
        if (!research || !level) return '';
        if (level.effectText) return level.effectText;
        var parts = [];
        if (level.damage) {
            var sign = level.damage > 0 ? '+' : '';
            parts.push(sign + level.damage + '% de dano' + (research.targetLabel ? ' em Digimons tipo ' + research.targetLabel : ''));
        }
        if (level.crit) parts.push('+' + level.crit + '% de taxa de crítico');
        if (level.range) parts.push('+' + level.range + ' de alcance');
        var state = level.userState ? $dataStates[level.userState] : null;
        if (state) parts.push(state.name);
        return parts.join(' · ');
    };

    // Valor curto da versao (trilha de versoes): +25%, +10% crít., +1 alc.
    DR.shortEffect = function (level) {
        if (!level) return '';
        if (level.damage) return (level.damage > 0 ? '+' : '') + level.damage + '%';
        if (level.crit) return '+' + level.crit + '% crít.';
        if (level.range) return '+' + level.range + ' alc.';
        return '';
    };

    // Item independente do YEP_ItemCore (ex.: #3052) -> armadura do banco (17).
    function baseArmor(armor) {
        if (armor && armor.baseItemId && $dataArmors[armor.baseItemId]) return $dataArmors[armor.baseItemId];
        return armor;
    }

    // Debug do agente: armadura equipada com mais espacos de atualizacao.
    DR.armorSlots = function (armor) {
        if (!armor || !DataManager.isArmor(armor)) return 0;
        var base = baseArmor(armor);
        var meta = armor.meta && armor.meta['DT Debug Slots'] !== undefined ? armor.meta
            : base && base.meta && base.meta['DT Debug Slots'] !== undefined ? base.meta : null;
        if (meta) return Math.max(0, Number(meta['DT Debug Slots']) || 0);
        return DEBUG_ITEMS[armor.id] || (base ? DEBUG_ITEMS[base.id] : 0) || 0;
    };

    DR.debugArmor = function (actor) {
        if (!actor || !actor.armors) return null;
        var best = null;
        var bestSlots = 0;
        actor.armors().forEach(function (armor) {
            var slots = DR.armorSlots(armor);
            if (slots > bestSlots) {
                best = armor;
                bestSlots = slots;
            }
        });
        return best;
    };

    DR.slots = function (actor) {
        return DR.armorSlots(DR.debugArmor(actor));
    };

    DR.slotKey = function (actor, index) {
        if (!actor || !$gameSystem) return null;
        var list = DR.store().loadout[actor.actorId()] || [];
        var key = list[index];
        return key && DR.isVisible(DR.research(key)) ? key : null;
    };

    DR.activeKeys = function (actor) {
        var keys = [];
        var slots = DR.slots(actor);
        for (var i = 0; i < slots; i++) {
            var key = DR.slotKey(actor, i);
            if (key && keys.indexOf(key) < 0) keys.push(key);
        }
        return keys;
    };

    DR.slotIndexOf = function (actor, key) {
        var slots = DR.slots(actor);
        for (var i = 0; i < slots; i++) {
            if (DR.slotKey(actor, i) === key) return i;
        }
        return -1;
    };

    DR.loadoutActors = function () {
        var store = DR.store();
        return Object.keys(store.loadout).map(function (id) {
            return $gameActors.actor(Number(id));
        }).filter(Boolean);
    };

    // Agentes que estao usando a atualizacao agora (com Debug equipado).
    DR.ownersOf = function (key) {
        return DR.loadoutActors().filter(function (actor) {
            return DR.activeKeys(actor).indexOf(key) >= 0;
        });
    };

    DR.usedByOther = function (actor, key) {
        if (!EXCLUSIVE) return null;
        var owners = DR.ownersOf(key).filter(function (other) {
            return other !== actor;
        });
        return owners.length > 0 ? owners[0] : null;
    };

    DR.canChangeNow = function () {
        if (CHANGE_IN_BATTLE) return true;
        return !($gameSystem.isSRPGMode && $gameSystem.isSRPGMode());
    };

    // Poe (ou tira, key = null) a atualizacao no espaco. A mesma atualizacao
    // nao fica em dois espacos do mesmo agente: ela muda de espaco.
    DR.setSlot = function (actor, index, key) {
        var store = DR.store();
        var id = actor.actorId();
        var list = (store.loadout[id] || []).slice();
        if (key) {
            for (var i = 0; i < list.length; i++) {
                if (list[i] === key) list[i] = null;
            }
        }
        while (list.length <= index) list.push(null);
        list[index] = key || null;
        while (list.length > 0 && !list[list.length - 1]) list.pop();
        store.loadout[id] = list;
        DR._version++;
        actor.refresh();
    };

    DR.refreshOwners = function () {
        DR._version++;
        DR.loadoutActors().forEach(function (actor) {
            actor.refresh();
        });
    };

    DR.damageBonus = function (subject, target) {
        if (!subject || !target || !subject.isActor || !subject.isActor() || !$gameSystem) return 0;
        var total = 0;
        DR.activeKeys(subject).forEach(function (key) {
            var research = DR.research(key);
            var level = DR.currentLevel(key);
            if (!level || !level.damage) return;
            var hits = research.targetStates.length === 0 || research.targetStates.some(function (stateId) {
                return target.isStateAffected(stateId);
            });
            if (hits) total += level.damage;
        });
        return total;
    };

    function sumField(subject, field) {
        if (!subject || !subject.isActor || !subject.isActor() || !$gameSystem) return 0;
        var total = 0;
        DR.activeKeys(subject).forEach(function (key) {
            var level = DR.currentLevel(key);
            if (level && level[field]) total += level[field];
        });
        return total;
    }

    DR.critBonus = function (subject) {
        return sumField(subject, 'crit');
    };

    DR.rangeBonus = function (subject) {
        return sumField(subject, 'range');
    };

    DR.userStates = function (actor) {
        var ids = [];
        DR.activeKeys(actor).forEach(function (key) {
            var level = DR.currentLevel(key);
            if (level && level.userState && $dataStates[level.userState] && ids.indexOf(level.userState) < 0) {
                ids.push(level.userState);
            }
        });
        return ids;
    };

    // Completa a versao se a pesquisa estiver cheia e o capitulo liberado.
    function completeIfReady(key) {
        var next = DR.nextLevel(key);
        if (!next || DR.progress(key) < next.battles || !DR.isUnlocked(next)) return null;
        var store = DR.store();
        store.done[key] = DR.doneLevels(key) + 1;
        store.progress[key] = 0;
        return next;
    }

    // Pesquisas cheias esperando o capitulo: ficam prontas quando a switch liga.
    DR.finalize = function () {
        if (!$gameSystem) return [];
        var done = [];
        RESEARCHES.forEach(function (research) {
            var level = completeIfReady(research.key);
            if (level) done.push({ research: research, level: level });
        });
        if (done.length > 0) DR.refreshOwners();
        return done;
    };

    DR.participantIds = function () {
        var sys = $gameSystem;
        if (DEPLOYED_ONLY && sys.isSRPGMode && sys.isSRPGMode() && sys.srpgAllActors) {
            var ids = [];
            (sys.srpgAllActors() || []).forEach(function (eventId) {
                var unit = sys.EventToUnit(eventId);
                if (unit && unit[0] === 'actor' && unit[1] && ids.indexOf(unit[1].actorId()) < 0) {
                    ids.push(unit[1].actorId());
                }
            });
            return ids;
        }
        return Object.keys(DR.store().loadout).map(Number);
    };

    // Batalha vencida: +N em cada pesquisa equipada (uma vez por pesquisa,
    // mesmo que mais de um agente a use).
    DR.processBattleWin = function () {
        var keys = [];
        DR.participantIds().forEach(function (actorId) {
            var actor = $gameActors.actor(actorId);
            if (!actor) return;
            DR.activeKeys(actor).forEach(function (key) {
                if (keys.indexOf(key) < 0) keys.push(key);
            });
        });
        var store = DR.store();
        var gains = [];
        keys.forEach(function (key) {
            var next = DR.nextLevel(key);
            if (!next) return;
            var research = DR.research(key);
            var before = DR.progress(key);
            var after = Math.min(next.battles, before + BATTLES_PER_WIN);
            store.progress[key] = after;
            var completed = !!completeIfReady(key);
            gains.push({
                key: key,
                name: research.name,
                icon: research.icon,
                level: next,
                before: before,
                after: after,
                needed: next.battles,
                completed: completed,
                locked: !completed && after >= next.battles && !DR.isUnlocked(next),
                effect: completed ? DR.effectText(research, next) : ''
            });
        });
        if (gains.length > 0) DR.refreshOwners();
        return gains;
    };

    // Chamadas de script (testes e eventos).
    DR.setLevel = function (key, levels) {
        var research = DR.research(key);
        if (!research) return;
        var store = DR.store();
        store.done[key] = Math.max(0, Math.min(research.levels.length, Number(levels) || 0));
        store.progress[key] = 0;
        DR.refreshOwners();
    };

    DR.addBattles = function (key, amount) {
        var next = DR.nextLevel(key);
        if (!next) return;
        var store = DR.store();
        store.progress[key] = Math.min(next.battles, DR.progress(key) + (Number(amount) || 0));
        completeIfReady(key);
        DR.refreshOwners();
    };

    DR.UNLOCK_SWITCHES = LOCK_SWITCHES;
    window.DTDebugResearch = DR;

    //=========================================================================
    // Efeitos: dano e estado passivo
    //=========================================================================

    function bonusApplies(action) {
        var item = action.item();
        if (!item || !(action.isDamage() || action.isDrain())) return false;
        if (SKILL_TYPES.length === 0) return true;
        return action.isSkill() && SKILL_TYPES.indexOf(item.stypeId) >= 0;
    }

    var _Game_Action_makeDamageValue = Game_Action.prototype.makeDamageValue;
    Game_Action.prototype.makeDamageValue = function (target, critical) {
        var value = _Game_Action_makeDamageValue.call(this, target, critical);
        if (value > 0 && bonusApplies(this)) {
            var rate = DR.damageBonus(this.subject(), target);
            if (rate) value = Math.max(0, Math.round(value * (1 + rate / 100)));
        }
        return value;
    };

    function isDebugSkill(item) {
        if (!item || !DataManager.isSkill(item)) return false;
        return SKILL_TYPES.length === 0 || SKILL_TYPES.indexOf(item.stypeId) >= 0;
    }

    // Critico: as habilidades Debug tem "Critico" desligado no banco. Com a
    // pesquisa valendo, a chance e calculada como se estivesse ligado e o
    // agente recebe a taxa a mais so durante este calculo (xparam 2). A
    // rolagem forcada do DT_ActionCutinFix continua por dentro.
    var _critContext = null;

    var _Game_Action_itemCri = Game_Action.prototype.itemCri;
    Game_Action.prototype.itemCri = function (target) {
        var item = this.item();
        var subject = this.subject();
        var bonus = isDebugSkill(item) && (this.isDamage() || this.isDrain()) ? DR.critBonus(subject) : 0;
        if (!bonus) return _Game_Action_itemCri.call(this, target);
        var damage = item.damage;
        var wasCritical = damage.critical;
        var prev = _critContext;
        damage.critical = true;
        _critContext = { subject: subject, bonus: bonus / 100 };
        try {
            return _Game_Action_itemCri.call(this, target);
        } finally {
            damage.critical = wasCritical;
            _critContext = prev;
        }
    };

    var _Game_Actor_xparam = Game_Actor.prototype.xparam;
    Game_Actor.prototype.xparam = function (xparamId) {
        var value = _Game_Actor_xparam.call(this, xparamId);
        if (xparamId === 2 && _critContext && _critContext.subject === this) value += _critContext.bonus;
        return value;
    };

    // Alcance: soma nas habilidades Debug com alcance (nao nas so em si).
    var _Game_Actor_srpgSkillRange = Game_Actor.prototype.srpgSkillRange;
    if (_Game_Actor_srpgSkillRange) {
        Game_Actor.prototype.srpgSkillRange = function (skill) {
            var range = _Game_Actor_srpgSkillRange.call(this, skill);
            if (range > 0 && isDebugSkill(skill)) range += DR.rangeBonus(this);
            return range;
        };
    }

    var _Game_Actor_passiveStatesRaw = Game_Actor.prototype.passiveStatesRaw;
    if (_Game_Actor_passiveStatesRaw) {
        Game_Actor.prototype.passiveStatesRaw = function () {
            var cached = this._passiveStatesRaw !== undefined;
            var array = _Game_Actor_passiveStatesRaw.call(this);
            if (cached || !$gameSystem) return array;
            var extra = DR.userStates(this).filter(function (id) {
                return array.indexOf(id) < 0;
            });
            if (extra.length > 0) {
                array = array.concat(extra);
                this._passiveStatesRaw = array;
            }
            return array;
        };
    }

    //=========================================================================
    // Vitoria: soma a pesquisa (antes da Victory Phase montar os passos)
    //=========================================================================

    function completionToasts(list) {
        if (!window.DTUI || !window.DTUI.pushToast) return;
        list.forEach(function (entry) {
            window.DTUI.pushToast({
                appIcon: TAB_ICON || entry.research.icon,
                appName: 'Debug',
                icon: entry.research.icon,
                title: 'Pesquisa concluída',
                name: entry.research.name + ' · ' + DR.levelTitle(entry.level),
                text: DR.effectText(entry.research, entry.level)
            });
        });
    }

    var _Game_System_srpgStartVictoryPhase = Game_System.prototype.srpgStartVictoryPhase;
    if (_Game_System_srpgStartVictoryPhase) {
        Game_System.prototype.srpgStartVictoryPhase = function () {
            var gains = [];
            try {
                gains = DR.processBattleWin();
            } catch (e) {
                console.error(PLUGIN_NAME, e);
            }
            $gameTemp._dtDebugGains = VICTORY_WINDOW && gains.length > 0 ? gains : null;
            if (!VICTORY_WINDOW) {
                completionToasts(gains.filter(function (g) {
                    return g.completed;
                }).map(function (g) {
                    return { research: DR.research(g.key), level: g.level };
                }));
            }
            _Game_System_srpgStartVictoryPhase.call(this);
        };
    }

    // Switch de capitulo ligada: completa o que estava esperando.
    var _Game_Switches_setValue = Game_Switches.prototype.setValue;
    Game_Switches.prototype.setValue = function (switchId, value) {
        _Game_Switches_setValue.call(this, switchId, value);
        if (value && $gameTemp && LOCK_SWITCHES.indexOf(Number(switchId)) >= 0) $gameTemp._dtDebugFinalize = true;
    };

    var _Scene_Map_start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function () {
        _Scene_Map_start.call(this);
        completionToasts(DR.finalize());
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        if ($gameTemp._dtDebugFinalize) {
            $gameTemp._dtDebugFinalize = false;
            completionToasts(DR.finalize());
        }
    };

    //=========================================================================
    // Desenho (Visual DigiTati)
    //=========================================================================

    var UI = window.DTUI;
    if (!UI || !UI.Window_DTPanel) {
        console.warn(PLUGIN_NAME + ': DT_DTerminal/DT_MainMenu nao encontrados; telas desligadas.');
        return;
    }

    var LOCK_ICON = 2530;
    var GOOD = '#9dffb0';

    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        String(text || '').replace(/<br>/gi, '\n').split('\n').forEach(function (paragraph) {
            var current = '';
            paragraph.split(/\s+/).forEach(function (word) {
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
        });
        return lines;
    }

    function drawChip(bitmap, x, y, w, h, selected) {
        UI.fillRoundRect(bitmap, x, y, w, h, 10,
            selected ? UI.accent(0.20) : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
    }

    function drawSection(bitmap, text, x, y, w, right) {
        bitmap.fontSize = 13;
        bitmap.textColor = UI.ACCENT;
        bitmap.drawText(text, x, y, w, 18);
        if (right) {
            bitmap.textColor = UI.MUTED;
            bitmap.drawText(right, x, y, w, 18, 'right');
        }
    }

    var PILL_STYLES = {
        accent: function () {
            return [UI.accent(0.16), UI.ACCENT, UI.ACCENT];
        },
        gold: function () {
            return ['rgba(255, 196, 64, 0.16)', UI.GOLD, UI.GOLD_TEXT || UI.GOLD];
        },
        muted: function () {
            return ['rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.22)', UI.MUTED];
        },
        good: function () {
            return ['rgba(157, 255, 176, 0.14)', GOOD, GOOD];
        }
    };

    function pill(bitmap, text, x, y, style, alignRight, h, size) {
        var s = PILL_STYLES[style]();
        return UI.drawPill(bitmap, text, x, y, h || 20, s[0], s[1], s[2], size || 11, alignRight);
    }

    // Selo da versao pronta (ou "NOVA" se nenhuma versao foi pesquisada).
    function levelPill(bitmap, key, right, y, h) {
        var level = DR.currentLevel(key);
        if (level) return pill(bitmap, level.name.toUpperCase(), right, y, 'accent', true, h);
        return pill(bitmap, 'NOVA', right, y, 'gold', true, h);
    }

    // Linha de progresso: barra + texto a direita. Devolve o texto usado.
    function researchStatus(key) {
        var next = DR.nextLevel(key);
        if (!next) return { rate: 1, text: 'MÁX', style: 'good', full: true };
        var cur = DR.progress(key);
        if (cur >= next.battles && !DR.isUnlocked(next)) {
            return { rate: 1, text: DR.lockLabel(next), style: 'muted', locked: true, level: next };
        }
        return { rate: cur / next.battles, text: cur + ' / ' + next.battles, style: 'text', level: next };
    }

    function drawProgress(bitmap, key, x, y, w) {
        var status = researchStatus(key);
        bitmap.fontSize = 12;
        var textW = Math.min(Math.ceil(bitmap.measureTextWidth(status.text)) + 4, Math.floor(w * 0.55));
        var barW = Math.max(30, w - textW - 10);
        UI.drawBar(bitmap, x, y + 5, barW, 6, status.rate);
        bitmap.textColor = status.full ? GOOD : status.locked ? UI.MUTED : '#d8e4f0';
        fitFont(bitmap, status.text, textW, 12, 9);
        bitmap.drawText(status.text, x + barW + 8, y - 2, textW, 20, 'right');
    }

    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win) {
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
        var color = UI.windowTheme ? UI.windowTheme(win).color : UI.ACCENT;
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height || glow._color !== color) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, 2, 3, rect.width - 4, rect.height - 6, 10, null, color, 2.5);
            glow.bitmap = bitmap;
            glow._color = color;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    function styleList(win) {
        UI.skinWindow(win);
        if (UI.attachCorners) UI.attachCorners(win);
        attachGlow(win);
    }

    //=========================================================================
    // Window_DTDebugSlots — Debug equipado e os espacos de atualizacao
    //=========================================================================

    var SLOT_TOP_H = 58;

    function Window_DTDebugSlots() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDebugSlots.prototype = Object.create(Window_Selectable.prototype);
    Window_DTDebugSlots.prototype.constructor = Window_DTDebugSlots;

    Window_DTDebugSlots.prototype.initialize = function (x, y, width, height) {
        this._actor = null;
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        styleList(this);
        this.refresh();
    };

    Window_DTDebugSlots.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTDebugSlots.prototype.processAlign = function () {
    };

    Window_DTDebugSlots.prototype.setActor = function (actor) {
        if (this._actor === actor) return;
        this._actor = actor;
        this.refresh();
    };

    Window_DTDebugSlots.prototype.maxItems = function () {
        return DR.slots(this._actor);
    };

    Window_DTDebugSlots.prototype.itemHeight = function () {
        var n = Math.max(1, this.maxItems());
        var inner = this.height - this.padding * 2 - SLOT_TOP_H;
        return Math.max(44, Math.min(62, Math.floor(inner / n)));
    };

    Window_DTDebugSlots.prototype.itemRect = function (index) {
        var rect = Window_Selectable.prototype.itemRect.call(this, index);
        rect.y += SLOT_TOP_H;
        return rect;
    };

    Window_DTDebugSlots.prototype.isCurrentItemEnabled = function () {
        return DR.canChangeNow();
    };

    Window_DTDebugSlots.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTDebugSlots.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this);
    };

    Window_DTDebugSlots.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last !== index && this.contents) this.refresh();
    };

    Window_DTDebugSlots.prototype.activate = function () {
        Window_Selectable.prototype.activate.call(this);
        this.refresh();
    };

    Window_DTDebugSlots.prototype.deactivate = function () {
        Window_Selectable.prototype.deactivate.call(this);
        this.refresh();
    };

    Window_DTDebugSlots.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        this.drawDebugCard();
        this.drawAllItems();
    };

    Window_DTDebugSlots.prototype.drawDebugCard = function () {
        var c = this.contents;
        var armor = DR.debugArmor(this._actor);
        var w = c.width - 4;
        UI.fillRoundRect(c, 2, 2, w, SLOT_TOP_H - 10, 10, UI.accent(0.08), UI.ACCENT_SOFT, 1.5);
        if (!armor) return;
        UI.drawIconScaled(c, armor.iconIndex, 12, 9, 32);
        var slots = DR.slots(this._actor);
        var used = DR.activeKeys(this._actor).length;
        var right = 2 + w - 10;
        right -= pill(c, used + ' / ' + slots, right, 15, 'accent', true) + 8;
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText('DEBUG EQUIPADO', 54, 6, right - 54, 16);
        fitFont(c, armor.name, right - 54, 19, 13);
        c.textColor = '#ffffff';
        c.drawText(armor.name, 54, 21, right - 54, 24);
        this.resetFontSettings();
    };

    Window_DTDebugSlots.prototype.drawItem = function (index) {
        var c = this.contents;
        var rect = this.itemRect(index);
        var selected = this.active && index === this.index();
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        var labelW = 64;
        c.fontSize = 12;
        c.textColor = selected ? UI.ACCENT : UI.MUTED;
        c.drawText('ESPAÇO ' + (index + 1), x + 10, y, labelW, h);
        c.fillRect(x + 12 + labelW, y + 8, 1, h - 16, 'rgba(255, 255, 255, 0.10)');
        var ix = x + 22 + labelW;
        var right = x + w - 10;
        var key = DR.slotKey(this._actor, index);
        var research = DR.research(key);
        if (!research) {
            UI.fillRoundRect(c, ix + 4, y + Math.floor((h - 24) / 2), 24, 24, 6, null, 'rgba(255, 255, 255, 0.18)', 1.5);
            c.fontSize = 15;
            c.textColor = UI.MUTED;
            c.drawText('Vazio', ix + 38, y, right - ix - 40, h);
            this.resetFontSettings();
            return;
        }
        var iy = y + Math.floor((h - 32) / 2);
        UI.drawIconScaled(c, research.icon, ix, iy, 32);
        var tx = ix + 40;
        var pillW = levelPill(c, key, right, y + 6, 18);
        fitFont(c, research.name, right - tx - pillW - 8, 16, 11);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(research.name, tx, y + 4, right - tx - pillW - 8, 22);
        drawProgress(c, key, tx, y + h - 20, right - tx);
        this.resetFontSettings();
    };

    //=========================================================================
    // Window_DTDebugList — atualizacoes para o espaco escolhido
    //=========================================================================

    function Window_DTDebugList() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDebugList.prototype = Object.create(Window_Selectable.prototype);
    Window_DTDebugList.prototype.constructor = Window_DTDebugList;

    Window_DTDebugList.prototype.initialize = function (x, y, width, height) {
        this._actor = null;
        this._slotIndex = 0;
        this._data = [];
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        styleList(this);
        this.refresh();
    };

    Window_DTDebugList.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTDebugList.prototype.processAlign = function () {
    };

    Window_DTDebugList.prototype.setActor = function (actor) {
        this._actor = actor;
    };

    Window_DTDebugList.prototype.setSlotIndex = function (index) {
        this._slotIndex = index;
        this.refresh();
        var current = DR.slotKey(this._actor, index);
        var pos = 0;
        for (var i = 0; i < this._data.length; i++) {
            if (this._data[i].key === current) pos = i;
        }
        this.select(pos);
    };

    Window_DTDebugList.prototype.makeItemList = function () {
        var list = [];
        if (DR.slotKey(this._actor, this._slotIndex)) list.push({ key: null });
        DR.list().forEach(function (research) {
            list.push({ key: research.key });
        });
        this._data = list;
    };

    Window_DTDebugList.prototype.item = function () {
        return this._data[this.index()] || null;
    };

    Window_DTDebugList.prototype.maxItems = function () {
        return this._data.length;
    };

    Window_DTDebugList.prototype.itemHeight = function () {
        return 54;
    };

    Window_DTDebugList.prototype.isEnabled = function (entry) {
        if (!entry || !entry.key) return true;
        return !DR.usedByOther(this._actor, entry.key);
    };

    Window_DTDebugList.prototype.isCurrentItemEnabled = function () {
        return this.isEnabled(this.item());
    };

    // O som de equipar toca no handler.
    Window_DTDebugList.prototype.playOkSound = function () {
    };

    Window_DTDebugList.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTDebugList.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this);
    };

    Window_DTDebugList.prototype.select = function (index) {
        var last = this.index();
        Window_Selectable.prototype.select.call(this, index);
        if (last !== index && this.contents) {
            if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
            if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
        }
    };

    Window_DTDebugList.prototype.refresh = function () {
        this.makeItemList();
        this.createContents();
        this.drawAllItems();
    };

    Window_DTDebugList.prototype.drawItem = function (index) {
        var entry = this._data[index];
        if (!entry) return;
        var c = this.contents;
        var rect = this.itemRect(index);
        var selected = index === this.index();
        var enabled = this.isEnabled(entry);
        var x = rect.x + 2;
        var y = rect.y + 3;
        var w = rect.width - 4;
        var h = rect.height - 6;
        drawChip(c, x, y, w, h, selected);
        var right = x + w - 10;
        if (!entry.key) {
            this.drawIcon(REMOVE_ICON, x + 10, y + Math.floor((h - Window_Base._iconHeight) / 2));
            c.fontSize = 16;
            c.textColor = selected ? '#ffffff' : '#d8e4f0';
            c.drawText('Tirar do espaço', x + 50, y, right - x - 50, h);
            this.resetFontSettings();
            return;
        }
        var research = DR.research(entry.key);
        c.paintOpacity = enabled ? 255 : 120;
        UI.drawIconScaled(c, research.icon, x + 8, y + Math.floor((h - 32) / 2), 32);
        var tx = x + 48;
        var tag = this.entryTag(entry.key);
        var pillW = levelPill(c, entry.key, right, y + 5, 18);
        var tagW = 0;
        if (tag) tagW = pill(c, tag.text, right - pillW - 6, y + 5, tag.style, true, 18, 10) + 6;
        fitFont(c, research.name, right - tx - pillW - tagW - 8, 16, 11);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(research.name, tx, y + 3, right - tx - pillW - tagW - 8, 22);
        drawProgress(c, entry.key, tx, y + h - 19, right - tx);
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    Window_DTDebugList.prototype.entryTag = function (key) {
        var other = DR.usedByOther(this._actor, key);
        if (other) return { text: 'COM ' + other.name().toUpperCase(), style: 'muted' };
        var at = DR.slotIndexOf(this._actor, key);
        if (at === this._slotIndex) return { text: 'NESTE ESPAÇO', style: 'good' };
        if (at >= 0) return { text: 'ESPAÇO ' + (at + 1), style: 'muted' };
        return null;
    };

    //=========================================================================
    // Window_DTDebugDetail — detalhes da pesquisa / resumo do Debug
    //=========================================================================

    function Window_DTDebugDetail() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDebugDetail.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTDebugDetail.prototype.constructor = Window_DTDebugDetail;

    Window_DTDebugDetail.prototype.initialize = function (x, y, width, height) {
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this._actor = null;
        this._ctx = { mode: 'summary', key: null };
        this._ctxKey = '';
    };

    Window_DTDebugDetail.prototype.setActor = function (actor) {
        this._actor = actor;
        this._ctxKey = '';
    };

    // ctx = { mode: 'summary' | 'research' | 'empty', key, slot }
    Window_DTDebugDetail.prototype.setContext = function (ctx) {
        var stamp = [ctx.mode, ctx.key, ctx.slot, DR._version, this._actor ? this._actor.actorId() : 0, UI.ACCENT].join('|');
        if (stamp === this._ctxKey) return;
        this._ctxKey = stamp;
        this._ctx = ctx;
        this.refresh();
    };

    Window_DTDebugDetail.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel();
        if (UI.drawCorners) UI.drawCorners(c, 3, 3, c.width - 6, c.height - 6, 12, UI.ACCENT);
        if (!this._actor) return;
        var ctx = this._ctx;
        if (ctx.mode === 'research' && DR.research(ctx.key)) {
            this.drawResearch(DR.research(ctx.key));
        } else if (ctx.mode === 'empty') {
            this.drawEmpty(ctx.slot);
        } else {
            this.drawSummary(16);
        }
        this.resetFontSettings();
    };

    Window_DTDebugDetail.prototype.drawScope = function (y) {
        if (!SCOPE_TEXT) return y;
        var c = this.contents;
        c.fontSize = 13;
        var lines = wrapLines(c, SCOPE_TEXT, c.width - 32);
        var top = Math.max(y, c.height - 14 - lines.length * 17);
        c.textColor = UI.MUTED;
        lines.forEach(function (line, i) {
            c.drawText(line, 16, top + i * 17, c.width - 32, 17);
        });
        return top + lines.length * 17;
    };

    Window_DTDebugDetail.prototype.drawSummary = function (y) {
        var c = this.contents;
        var x = 16;
        var w = c.width - 32;
        drawSection(c, 'PESQUISAS', x, y, w, 'Batalhas vencidas');
        y += 24;
        var list = DR.list();
        var rowH = Math.min(52, Math.floor((c.height - y - 60) / Math.max(1, list.length)));
        var actor = this._actor;
        list.forEach(function (research) {
            var h = rowH - 6;
            var active = DR.activeKeys(actor).indexOf(research.key) >= 0;
            drawChip(c, x, y, w, h, false);
            UI.drawIconScaled(c, research.icon, x + 8, y + Math.floor((h - 28) / 2), 28);
            var tx = x + 44;
            var right = x + w - 10;
            var pillW = levelPill(c, research.key, right, y + 4, 18);
            var tagW = active ? pill(c, 'EQUIPADA', right - pillW - 6, y + 4, 'good', true, 18, 10) + 6 : 0;
            fitFont(c, research.name, right - tx - pillW - tagW - 8, 15, 11);
            c.textColor = '#d8e4f0';
            c.drawText(research.name, tx, y + 2, right - tx - pillW - tagW - 8, 22);
            if (h >= 38) drawProgress(c, research.key, tx, y + h - 18, right - tx);
            y += rowH;
        });
        return this.drawScope(y + 4);
    };

    Window_DTDebugDetail.prototype.drawEmpty = function (slot) {
        var c = this.contents;
        var x = 16;
        var w = c.width - 32;
        drawSection(c, 'ESPAÇO ' + (slot + 1), x, 16, w);
        c.fontSize = 20;
        c.textColor = '#ffffff';
        c.drawText('Vazio', x, 36, w, 28);
        c.fontSize = 14;
        c.textColor = UI.MUTED;
        var lines = wrapLines(c, 'A atualização equipada aqui é pesquisada a cada batalha vencida e passa a valer ao chegar em 100%.', w);
        lines.forEach(function (line, i) {
            c.drawText(line, x, 68 + i * 19, w, 19);
        });
        this.drawSummary(76 + lines.length * 19 + 8);
    };

    Window_DTDebugDetail.prototype.drawResearch = function (research) {
        var c = this.contents;
        var x = 16;
        var w = c.width - 32;
        var key = research.key;
        var current = DR.currentLevel(key);
        var next = DR.nextLevel(key);

        // Cabecalho: icone, nome e versao pronta.
        UI.fillRoundRect(c, x, 14, 44, 44, 10, UI.accent(0.10), UI.ACCENT_SOFT, 1.5);
        UI.drawIconScaled(c, research.icon, x + 6, 20, 32);
        var tx = x + 56;
        var pillW = current ? pill(c, current.name.toUpperCase(), x + w, 16, 'accent', true)
            : pill(c, 'NÃO PESQUISADA', x + w, 16, 'gold', true);
        c.fontSize = 12;
        c.textColor = UI.ACCENT;
        c.drawText('ATUALIZAÇÃO', tx, 14, x + w - tx - pillW - 6, 18);
        fitFont(c, research.name, x + w - tx, 19, 12);
        c.textColor = '#ffffff';
        c.drawText(research.name, tx, 33, x + w - tx, 26);
        var y = 66;

        if (research.description) {
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            wrapLines(c, research.description, w).slice(0, 3).forEach(function (line) {
                c.drawText(line, x, y, w, 17);
                y += 17;
            });
            y += 6;
        }

        drawSection(c, 'EFEITO ATUAL', x, y, w);
        y += 20;
        c.fontSize = 14;
        c.textColor = current ? '#ffffff' : UI.MUTED;
        var effect = current ? DR.effectText(research, current) : 'Nenhum. Vale quando a pesquisa chegar a 100%.';
        wrapLines(c, effect, w).slice(0, 2).forEach(function (line) {
            c.drawText(line, x, y, w, 19);
            y += 19;
        });
        y += 6;

        if (next) {
            var status = researchStatus(key);
            var researching = DR.ownersOf(key).length > 0;
            drawSection(c, (researching ? 'PESQUISANDO · ' : 'PRÓXIMA · ') + DR.levelTitle(next).toUpperCase(), x, y, w,
                Math.floor(status.rate * 100) + '%');
            y += 20;
            c.fontSize = 14;
            c.textColor = '#d8e4f0';
            fitFont(c, DR.effectText(research, next), w, 14, 11);
            c.drawText(DR.effectText(research, next), x, y, w, 19);
            y += 22;
            UI.drawBar(c, x, y, w, 8, status.rate);
            y += 12;
            c.fontSize = 12;
            c.textColor = UI.MUTED;
            var info = DR.progress(key) + ' / ' + next.battles + ' batalhas vencidas';
            if (!DR.isUnlocked(next)) info += '  ·  ' + DR.lockLabel(next);
            c.drawText(info, x, y, w, 18);
            y += 24;
        } else {
            drawSection(c, 'PESQUISA', x, y, w);
            y += 20;
            c.fontSize = 14;
            c.textColor = GOOD;
            c.drawText('Todas as versões pesquisadas.', x, y, w, 19);
            y += 26;
        }

        y = this.drawLevelTrack(research, x, y, w);

        var owners = DR.ownersOf(key).map(function (actor) {
            return actor.name();
        });
        if (owners.length > 0) {
            c.fontSize = 12;
            c.textColor = UI.MUTED;
            fitFont(c, 'Equipada: ' + owners.join(', '), w, 12, 10);
            c.drawText('Equipada: ' + owners.join(', '), x, y, w, 18);
            y += 20;
        }
        this.drawScope(y + 2);
    };

    // Versoes em fila: pronta (cor do tema), em pesquisa (dourado), travada
    // pelo capitulo (cadeado) e futuras (apagadas).
    Window_DTDebugDetail.prototype.drawLevelTrack = function (research, x, y, w) {
        var c = this.contents;
        var levels = research.levels;
        var done = DR.doneLevels(research.key);
        drawSection(c, 'VERSÕES', x, y, w, done + ' de ' + levels.length);
        y += 20;
        var gap = 4;
        var cw = Math.floor((w - gap * (levels.length - 1)) / levels.length);
        var ch = 40;
        levels.forEach(function (level, i) {
            var cx = x + i * (cw + gap);
            var isDone = i < done;
            var isNext = i === done;
            var locked = !DR.isUnlocked(level) && !isDone;
            var fill = isDone ? UI.accent(0.22) : isNext ? 'rgba(255, 196, 64, 0.14)' : 'rgba(255, 255, 255, 0.04)';
            var stroke = isDone ? UI.ACCENT : isNext ? UI.GOLD : 'rgba(255, 255, 255, 0.12)';
            UI.fillRoundRect(c, cx, y, cw, ch, 8, fill, stroke, 1.5);
            fitFont(c, level.name, cw - 6, 13, 9);
            c.textColor = isDone ? '#ffffff' : isNext ? UI.GOLD : UI.MUTED;
            c.drawText(level.name, cx + 3, y + 2, cw - 6, 18, 'center');
            var sub = DR.shortEffect(level);
            if (locked) {
                UI.drawIconScaled(c, LOCK_ICON, cx + Math.floor((cw - 16) / 2), y + 21, 16);
            } else {
                c.fontSize = 11;
                c.textColor = isDone ? UI.ACCENT : UI.MUTED;
                c.drawText(sub, cx + 3, y + 19, cw - 6, 18, 'center');
            }
        });
        return y + ch + 8;
    };

    //=========================================================================
    // Scene_Equip — aba "Atualizacoes"
    //=========================================================================

    var _Window_EquipCommand_addCustomCommand = Window_EquipCommand.prototype.addCustomCommand;
    Window_EquipCommand.prototype.addCustomCommand = function () {
        if (_Window_EquipCommand_addCustomCommand) _Window_EquipCommand_addCustomCommand.call(this);
        var actor = this._dtDebugActor;
        if (actor && DR.slots(actor) > 0 && DR.list().length > 0) this.addCommand(TAB_NAME, TAB_SYMBOL, true);
    };

    var _Scene_Equip_create = Scene_Equip.prototype.create;
    Scene_Equip.prototype.create = function () {
        DR.finalize();
        _Scene_Equip_create.call(this);
        this.createDtDebugWindows();
        this.dtDebugRefreshCommand();
    };

    Scene_Equip.prototype.createDtDebugWindows = function () {
        var base = this._slotWindow;
        var side = this._compareWindow;
        this._dtDebugSlots = new Window_DTDebugSlots(base.x, base.y, base.width, base.height);
        this._dtDebugSlots.setHandler('ok', this.onDtDebugSlotOk.bind(this));
        this._dtDebugSlots.setHandler('cancel', this.onDtDebugSlotCancel.bind(this));
        this._dtDebugList = new Window_DTDebugList(base.x, base.y, base.width, base.height);
        this._dtDebugList.setHandler('ok', this.onDtDebugListOk.bind(this));
        this._dtDebugList.setHandler('cancel', this.onDtDebugListCancel.bind(this));
        this._dtDebugDetail = new Window_DTDebugDetail(side.x, side.y, side.width, side.height);
        [this._dtDebugSlots, this._dtDebugList, this._dtDebugDetail].forEach(function (win) {
            win.hide();
            win.deactivate();
            this.addWindow(win);
        }, this);
        // Mesmas animacoes de entrada/saida do DT_ActorMenus.
        if (this._dtBase) {
            this._dtBase.push({ win: this._dtDebugSlots, group: 'left', x: base.x, y: base.y });
            this._dtBase.push({ win: this._dtDebugList, group: 'left', x: base.x, y: base.y });
            this._dtBase.push({ win: this._dtDebugDetail, group: 'right', x: side.x, y: side.y });
        }
        this._dtDebugSlots._dtGroup = 'left';
        this._dtDebugList._dtGroup = 'left';
        this._dtDebugDetail._dtGroup = 'right';

        var command = this._commandWindow;
        command.setHandler(TAB_SYMBOL, this.commandDtDebug.bind(this));
        if (command.tabIcon) {
            var baseTabIcon = command.tabIcon;
            command.tabIcon = function (index) {
                if (this.commandSymbol(index) !== TAB_SYMBOL) return baseTabIcon.call(this, index);
                var armor = DR.debugArmor(this._dtDebugActor);
                return TAB_ICON || (armor ? armor.iconIndex : 0);
            };
        }
    };

    Scene_Equip.prototype.dtDebugRefreshCommand = function () {
        var win = this._commandWindow;
        if (!win || !this._dtDebugSlots) return;
        var actor = this.actor();
        var symbol = win.currentSymbol();
        win._dtDebugActor = actor;
        win.refresh();
        var index = win.findSymbol(symbol);
        win.select(index >= 0 ? index : Math.max(0, Math.min(win.index(), win.maxItems() - 1)));
        this._dtDebugSlots.setActor(actor);
        this._dtDebugSlots.refresh();
        this._dtDebugList.setActor(actor);
        this._dtDebugDetail.setActor(actor);
        if (DR.slots(actor) <= 0 && (this._dtDebugSlots.active || this._dtDebugList.active)) {
            this._dtDebugSlots.deactivate();
            this._dtDebugList.deactivate();
            win.activate();
        }
    };

    var _Scene_Equip_refreshActor = Scene_Equip.prototype.refreshActor;
    Scene_Equip.prototype.refreshActor = function () {
        _Scene_Equip_refreshActor.call(this);
        this.dtDebugRefreshCommand();
    };

    ['onItemOk', 'commandOptimize', 'commandClear'].forEach(function (name) {
        var base = Scene_Equip.prototype[name];
        if (!base) return;
        Scene_Equip.prototype[name] = function () {
            base.apply(this, arguments);
            this.dtDebugRefreshCommand();
        };
    });

    Scene_Equip.prototype.commandDtDebug = function () {
        var slots = this._dtDebugSlots;
        slots.setActor(this.actor());
        slots.select(Math.max(0, Math.min(slots.index(), slots.maxItems() - 1)));
        slots.activate();
    };

    Scene_Equip.prototype.onDtDebugSlotOk = function () {
        var list = this._dtDebugList;
        list.setActor(this.actor());
        list.setSlotIndex(this._dtDebugSlots.index());
        this._dtDebugSlots.deactivate();
        list.show();
        list.activate();
    };

    Scene_Equip.prototype.onDtDebugSlotCancel = function () {
        this._dtDebugSlots.deactivate();
        this._commandWindow.activate();
    };

    Scene_Equip.prototype.onDtDebugListOk = function () {
        var entry = this._dtDebugList.item();
        var actor = this.actor();
        var slot = this._dtDebugSlots.index();
        if (entry && actor) {
            if (entry.key !== DR.slotKey(actor, slot)) {
                DR.setSlot(actor, slot, entry.key);
                SoundManager.playEquip();
            } else {
                SoundManager.playOk();
            }
        }
        this.closeDtDebugList();
        if (this._statusWindow) this._statusWindow.refresh();
    };

    Scene_Equip.prototype.onDtDebugListCancel = function () {
        this.closeDtDebugList();
    };

    Scene_Equip.prototype.closeDtDebugList = function () {
        this._dtDebugList.deactivate();
        this._dtDebugList.hide();
        this._dtDebugSlots.activate();
    };

    Scene_Equip.prototype.isDtDebugMode = function () {
        if (!this._dtDebugSlots) return false;
        if (this._dtDebugSlots.active || this._dtDebugList.active) return true;
        var command = this._commandWindow;
        return command.active && command.currentSymbol() === TAB_SYMBOL;
    };

    Scene_Equip.prototype.dtDebugContext = function () {
        var actor = this.actor();
        var slots = this._dtDebugSlots;
        if (this._dtDebugList.active) {
            var entry = this._dtDebugList.item();
            var key = entry && entry.key ? entry.key : DR.slotKey(actor, slots.index());
            return key ? { mode: 'research', key: key } : { mode: 'empty', slot: slots.index() };
        }
        if (slots.active) {
            var slotKey = DR.slotKey(actor, slots.index());
            return slotKey ? { mode: 'research', key: slotKey } : { mode: 'empty', slot: slots.index() };
        }
        return { mode: 'summary' };
    };

    // Roda depois do update do YEP (que mostra a comparacao com Esq./Dir.).
    var _Scene_Equip_updateDTScene = Scene_Equip.prototype.updateDTScene;
    Scene_Equip.prototype.updateDTScene = function () {
        if (_Scene_Equip_updateDTScene) _Scene_Equip_updateDTScene.call(this);
        if (!this._dtDebugSlots) return;
        var mode = this.isDtDebugMode();
        var listOpen = mode && this._dtDebugList.active;
        this._dtDebugSlots.visible = mode && !listOpen;
        this._dtDebugList.visible = listOpen;
        this._dtDebugDetail.visible = mode;
        if (mode) {
            this._slotWindow.visible = false;
            this._itemWindow.visible = false;
            this._compareWindow.visible = false;
            this._dtDebugHid = true;
            this._dtDebugDetail.setContext(this.dtDebugContext());
        } else if (this._dtDebugHid) {
            this._dtDebugHid = false;
            this._compareWindow.visible = this._lowerRightVisibility !== false;
        }
    };

    // Sem o updateDTScene do DT_ActorMenus a aba continua funcionando.
    if (!_Scene_Equip_updateDTScene) {
        var _Scene_Equip_update = Scene_Equip.prototype.update;
        Scene_Equip.prototype.update = function () {
            _Scene_Equip_update.call(this);
            this.updateDTScene();
        };
    }

    var _Scene_Equip_dtHeaderSubtitle = Scene_Equip.prototype.dtHeaderSubtitle;
    Scene_Equip.prototype.dtHeaderSubtitle = function () {
        var actor = this.actor();
        if (actor && this.isDtDebugMode()) {
            if (this._dtDebugList.active) return 'Escolha a atualização: Espaço ' + (this._dtDebugSlots.index() + 1);
            if (this._dtDebugSlots.active) return 'Escolha o espaço de atualização';
            var armor = DR.debugArmor(actor);
            var slots = DR.slots(actor);
            var used = DR.activeKeys(actor).length;
            return actor.name() + '  ·  ' + (armor ? armor.name + '  ·  ' : '') + used + ' de ' + slots +
                (slots === 1 ? ' espaço de atualização' : ' espaços de atualização');
        }
        return _Scene_Equip_dtHeaderSubtitle ? _Scene_Equip_dtHeaderSubtitle.call(this) : '';
    };

    var _Scene_Equip_dtHintText = Scene_Equip.prototype.dtHintText;
    Scene_Equip.prototype.dtHintText = function () {
        if (this._dtDebugList && this._dtDebugList.active) {
            return 'Cima / Baixo: atualização    Confirmar: equipar    Cancelar: voltar';
        }
        if (this._dtDebugSlots && this._dtDebugSlots.active) {
            return DR.canChangeNow() ? 'Cima / Baixo: espaço    Confirmar: trocar    Cancelar: voltar'
                : 'Cima / Baixo: espaço    Troca bloqueada na batalha    Cancelar: voltar';
        }
        return _Scene_Equip_dtHintText ? _Scene_Equip_dtHintText.call(this) : '';
    };

    //=========================================================================
    // Tela de resultado (SRPG_VictoryBattle): passo DTDEBUG
    //=========================================================================

    var VICTORY_ROW_H = 62;
    var VICTORY_ANIM = 36;

    function Window_DTDebugVictory() {
        this.initialize.apply(this, arguments);
    }

    Window_DTDebugVictory.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTDebugVictory.prototype.constructor = Window_DTDebugVictory;

    Window_DTDebugVictory.prototype.initialize = function (gains) {
        var w = Math.min(600, Graphics.boxWidth - 80);
        var h = 16 + 30 + gains.length * VICTORY_ROW_H + 12 + 16;
        var x = Math.floor((Graphics.boxWidth - w) / 2);
        var y = Math.max(110, Math.floor((Graphics.boxHeight - h) / 2));
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, w, h);
        this._gains = gains;
        this._tick = 0;
        this.openness = 0;
        this.refresh();
    };

    Window_DTDebugVictory.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (this.isOpen() && this._tick < VICTORY_ANIM) {
            this._tick++;
            if (this._tick === VICTORY_ANIM && this._gains.some(function (g) {
                return g.completed;
            })) {
                SoundManager.playUseSkill();
            }
            this.refresh();
        }
    };

    Window_DTDebugVictory.prototype.isReady = function () {
        return this.isOpen() && this._tick >= VICTORY_ANIM;
    };

    Window_DTDebugVictory.prototype.finishAnimation = function () {
        this._tick = VICTORY_ANIM - 1;
    };

    Window_DTDebugVictory.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        this.drawPanel('rgba(8, 16, 34, 0.94)');
        if (UI.drawCorners) UI.drawCorners(c, 3, 3, c.width - 6, c.height - 6, 12, UI.ACCENT);
        var x = 18;
        var w = c.width - 36;
        drawSection(c, 'PESQUISA DO DEBUG', x, 14, w, '+' + BATTLES_PER_WIN + (BATTLES_PER_WIN === 1 ? ' batalha vencida' : ' batalhas vencidas'));
        var t = Math.min(1, this._tick / VICTORY_ANIM);
        var e = 1 - Math.pow(1 - t, 3);
        var y = 42;
        this._gains.forEach(function (gain) {
            this.drawGain(gain, x, y, w, e, t >= 1);
            y += VICTORY_ROW_H;
        }, this);
        this.resetFontSettings();
    };

    Window_DTDebugVictory.prototype.drawGain = function (gain, x, y, w, e, done) {
        var c = this.contents;
        var h = VICTORY_ROW_H - 6;
        drawChip(c, x, y, w, h, gain.completed && done);
        UI.drawIconScaled(c, gain.icon, x + 10, y + Math.floor((h - 32) / 2), 32);
        var tx = x + 52;
        var right = x + w - 12;
        var tagW;
        if (gain.completed && done) {
            tagW = pill(c, 'CONCLUÍDA', right, y + 6, 'gold', true, 20, 12);
        } else if (gain.locked) {
            tagW = pill(c, DR.lockLabel(gain.level).toUpperCase(), right, y + 6, 'muted', true, 20, 10);
        } else {
            tagW = pill(c, gain.level.name.toUpperCase(), right, y + 6, 'accent', true, 20, 11);
        }
        fitFont(c, gain.name, right - tx - tagW - 8, 16, 11);
        c.textColor = '#ffffff';
        c.drawText(gain.name, tx, y + 4, right - tx - tagW - 8, 24);
        var value = gain.before + (gain.after - gain.before) * e;
        var by = y + h - 22;
        c.fontSize = 13;
        var text = gain.completed && done ? gain.effect : Math.round(value) + ' / ' + gain.needed;
        var textW = Math.min(Math.ceil(c.measureTextWidth(text)) + 6, Math.floor((right - tx) * 0.6));
        UI.drawBar(c, tx, by + 6, right - tx - textW - 10, 8, value / gain.needed);
        c.textColor = gain.completed && done ? UI.ACCENT : '#d8e4f0';
        fitFont(c, text, textW, 13, 9);
        c.drawText(text, right - textW, by - 2, textW, 22, 'right');
    };

    if (typeof Scene_VictoryBattle !== 'undefined') {
        var _Scene_VictoryBattle_createVictorySteps = Scene_VictoryBattle.prototype.createVictorySteps;
        Scene_VictoryBattle.prototype.createVictorySteps = function () {
            var steps = _Scene_VictoryBattle_createVictorySteps.call(this);
            if ($gameTemp._dtDebugGains && $gameTemp._dtDebugGains.length > 0) steps.push('DTDEBUG');
            return steps;
        };

        var _Scene_VictoryBattle_updateVictorySteps = Scene_VictoryBattle.prototype.updateVictorySteps;
        Scene_VictoryBattle.prototype.updateVictorySteps = function () {
            _Scene_VictoryBattle_updateVictorySteps.call(this);
            if (this.isVictoryStep('DTDEBUG')) this.updateVictoryDtDebug();
        };

        Scene_VictoryBattle.prototype.updateVictoryDtDebug = function () {
            var win = this._dtDebugVictoryWindow;
            if (!win) {
                var gains = $gameTemp._dtDebugGains;
                if (!gains || gains.length === 0) {
                    this.processNextVictoryStep();
                    return;
                }
                if (this._victorybattle) this._victorybattle.close();
                win = new Window_DTDebugVictory(gains);
                this._dtDebugVictoryWindow = win;
                this._dtDebugVictoryWait = 0;
                this.addWindow(win);
                win.open();
                return;
            }
            if (win.isClosing() || !win.isOpen()) return;
            this._dtDebugVictoryWait++;
            if (this._dtDebugVictoryWait < 12 || !this.victoryTriggerContinue()) return;
            if (!win.isReady()) {
                win.finishAnimation();
                return;
            }
            SoundManager.playOk();
            win.close();
            $gameTemp._dtDebugGains = null;
            this.processNextVictoryStep();
        };
    }
})();
