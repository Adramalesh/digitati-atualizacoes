//=============================================================================
// DT_SaveImport.js
//=============================================================================
/*:
 * @plugindesc v1.1 Importar Save no titulo: traz um save de uma versao antiga
 * do jogo e o atualiza para a versao atual. Requer os DT_ de menu acima.
 * @author Walter
 *
 * @param Save Version
 * @text Versao dos saves
 * @desc Numero da versao atual. Aumente em 1 a cada versao publicada que
 * tenha regras novas. Saves feitos antes deste plugin = versao 0.
 * @type number
 * @min 1
 * @default 1
 *
 * @param Rules
 * @text Regras de migracao
 * @desc Mudancas aplicadas nos saves de versoes anteriores. Duplo clique numa
 * linha vazia para criar uma nova.
 * @type struct<Rule>[]
 * @default []
 *
 * @param Teach Class Skills
 * @text Ensinar habilidades da classe
 * @desc Ensina as habilidades da classe (ate o nivel atual) que o ator ainda
 * nao tem. As que o jogo esquece de proposito ficam de fora.
 * @type boolean
 * @on Ensinar
 * @off Nao ensinar
 * @default true
 *
 * @param Never Teach
 * @text Nunca ensinar sozinho
 * @desc IDs de habilidades que a conversao nunca ensina, separados por
 * virgula. As esquecidas por Eventos Comuns ja ficam de fora.
 * @default
 *
 * @param Skip Fields
 * @text Campos com migracao propria
 * @desc Campos do save que a conversao nao completa (o plugin dono migra o
 * save antigo sozinho). Separados por virgula.
 * @default _dtEmail, _dtDesapega
 *
 * @param Command Name
 * @text Nome do comando
 * @default Importar Save
 *
 * @param Command Icon
 * @text Icone do comando
 * @desc Icone na tela de titulo e no aviso. Tambem pode ser trocado no
 * "Icones dos comandos" do DT_TitleScreen (dtImport=N).
 * @type number
 * @min 0
 * @default 2562
 *
 * @param Command Description
 * @text Descricao do comando
 * @default Traga um save de uma versão anterior do jogo e atualize-o.
 *
 * @param Show Toast
 * @text Aviso ao carregar
 * @desc Mostra o aviso "Save atualizado" no mapa quando a conversao muda
 * alguma coisa ao carregar pelo Continuar.
 * @type boolean
 * @on Mostrar
 * @off Esconder
 * @default true
 *
 * @help
 * ============================================================================
 * Importar Save
 * ============================================================================
 *
 * Coloque no FIM da lista, abaixo de DT_TitleScreen, DT_SaveMenu e
 * YEP_ItemCore.
 *
 * Tela de titulo > "Importar Save" (so no jogo para PC):
 *   1. Abre o seletor de arquivos do Windows, comecando na pasta acima da do
 *      jogo. O jogador escolhe o fileN.rpgsave da pasta "save" da versao
 *      antiga. O arquivo original nunca e alterado.
 *   2. A tela de salvar abre em "Importar": o jogador escolhe o espaco
 *      (sobrescrever pede confirmacao).
 *   3. Um cartao mostra o que muda no save. "Jogar agora" carrega o save;
 *      "Voltar ao titulo" deixa ele no espaco escolhido.
 *
 * ---------------------------------------------------------------------------
 * O que a conversao faz (em TODO save carregado, inclusive pelo Continuar)
 * ---------------------------------------------------------------------------
 * Nao precisa de regra:
 *   - Completa os dados que plugins novos criam no "Novo Jogo" e que o save
 *     antigo nao tem (evita erros de "undefined").
 *   - Atualiza os equipamentos independentes (Digicores 3.0 etc.) do
 *     YEP_ItemCore com o Banco de Dados novo. O save guarda uma copia
 *     inteira de cada um, por isso eles nao mudavam sozinhos. Prefixo,
 *     sufixo e melhorias (boost) da copia ficam.
 *   - Remove do save habilidades, itens, equipamentos e estados que nao
 *     existem mais (entrada apagada ou vazia no Banco de Dados).
 *   - Ensina as habilidades da classe ate o nivel atual que faltam. Nao
 *     ensina as que o jogo esquece de proposito: as esquecidas por Eventos
 *     Comuns (ex.: CE 45, Pulo do Macaco), pelas regras do DT_UpdateSystem
 *     e as do parametro "Nunca ensinar sozinho". Saves feitos com este
 *     plugin guardam a lista de habilidades das classes; nelas so entram as
 *     habilidades que a versao nova acrescentou.
 *   - Atores criados quando a entrada deles no Banco de Dados ainda estava
 *     vazia (o save guarda o ator desde a primeira vez que ele e pedido)
 *     viram o ator novo do Banco.
 *   - Nome, apelido, perfil, visual (sprite, face, battler) e classe vem do
 *     Banco de Dados novo quando o jogo nao mudou essa parte do ator. Saves
 *     feitos com este plugin guardam uma foto do Banco: o que o save ainda
 *     tem igual a foto e atualizado. Save antigo: fica o do save se algum
 *     evento muda essa parte do ator (Mudar Nome/Classe/Imagens/Perfil,
 *     setName() etc.) ou se a classe e uma das que o jogo da (eventos,
 *     DT_UpdateSystem). Uma imagem que nao existe mais volta para a do Banco.
 *   - Habilidade do ator com o mesmo nome de uma da classe, mas outro ID
 *     (habilidade refeita numa entrada nova): se a descricao, maestria,
 *     custo ou formula de dano forem diferentes, troca pela da classe e leva
 *     o nivel de maestria. So troca se a classe tinha a antiga no save (foto)
 *     ou, em save antigo, se nada mais no jogo ensina a antiga (eventos,
 *     itens, outras classes, plugins). Uma habilidade com o mesmo ID ja usa
 *     o Banco novo sozinha: o save guarda so o ID.
 *   - Nivel de maestria acima do maximo novo da habilidade desce para o
 *     maximo.
 *   - O mapa atual e recarregado quando o Banco de Dados mudou (YEP).
 *
 * Com regra (parametro "Regras de migracao"):
 *   Cada regra tem uma Versao. Ela vale para saves de versoes ANTERIORES.
 *   Ex.: publicou a versao 2 trocando "Fire Ball" por "Fire Ball+" no
 *   Koemon -> "Versao dos saves" = 2 e uma regra Versao 2, Acao "Trocar
 *   habilidade", Ator Koemon, Habilidade Fire Ball, Nova Fire Ball+.
 *   Acoes: ensinar, esquecer, trocar habilidade; dar/tirar item; mudar
 *   switch/variavel; rodar Evento Comum (no mapa, depois de carregar);
 *   script. Condicao opcional em JavaScript (actor = o ator da regra).
 *
 * A conversao acontece na memoria a cada load ate o jogador salvar; salvar
 * grava a versao atual no save e as regras nao repetem.
 *
 * Console (F8): DTSaveImport.lastReport() mostra o ultimo relatorio.
 */
/*~struct~Rule:
 * @param Version
 * @text Versao
 * @desc A regra vale para saves de versoes ANTERIORES a esta.
 * @type number
 * @min 1
 * @default 1
 *
 * @param Action
 * @text Acao
 * @type select
 * @option Ensinar habilidade
 * @value learn
 * @option Esquecer habilidade
 * @value forget
 * @option Trocar habilidade
 * @value replace
 * @option Dar item / arma / armadura
 * @value gain
 * @option Tirar item / arma / armadura
 * @value lose
 * @option Mudar switch
 * @value switch
 * @option Mudar variavel
 * @value variable
 * @option Rodar Evento Comum (no mapa)
 * @value commonEvent
 * @option Script
 * @value script
 * @default learn
 *
 * @param Actor
 * @text Ator
 * @desc Para as acoes de habilidade. 0 = todos os atores que ja apareceram
 * no save.
 * @type actor
 * @default 0
 *
 * @param Skill
 * @text Habilidade
 * @desc Ensinar / esquecer: a habilidade. Trocar: a antiga.
 * @type skill
 * @default 0
 *
 * @param New Skill
 * @text Nova habilidade
 * @desc Trocar: a que entra no lugar.
 * @type skill
 * @default 0
 *
 * @param Item
 * @text Item
 * @type item
 * @default 0
 *
 * @param Weapon
 * @text Arma
 * @type weapon
 * @default 0
 *
 * @param Armor
 * @text Armadura
 * @type armor
 * @default 0
 *
 * @param Amount
 * @text Quantidade
 * @type number
 * @min 1
 * @default 1
 *
 * @param Switch
 * @text Switch
 * @type switch
 * @default 0
 *
 * @param Switch Value
 * @text Valor da switch
 * @type boolean
 * @on ON
 * @off OFF
 * @default true
 *
 * @param Variable
 * @text Variavel
 * @type variable
 * @default 0
 *
 * @param Variable Value
 * @text Valor da variavel
 * @type number
 * @min -99999999
 * @default 0
 *
 * @param Common Event
 * @text Evento Comum
 * @type common_event
 * @default 0
 *
 * @param Script
 * @text Script
 * @desc Codigo rodado na conversao. actor = o ator da regra (ou null).
 * @type note
 * @default ""
 *
 * @param Condition
 * @text Condicao (opcional)
 * @desc JavaScript; vazio = sempre. Ex.: $gameSwitches.value(83)
 * actor = o ator testado.
 * @default
 *
 * @param Message
 * @text Mensagem no resumo
 * @desc O que o jogador le no cartao/aviso. Vazio = texto automatico.
 * @default
 */

(function () {
    'use strict';

    if (!window.DTUI || !window.DTUI.drawCorners) {
        console.error('DT_SaveImport: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var UI = window.DTUI;
    var params = PluginManager.parameters('DT_SaveImport');

    var SAVE_VERSION = Math.max(1, Number(params['Save Version']) || 1);
    var _teachClassSkills = params['Teach Class Skills'] !== 'false';
    var _neverTeach = parseIds(params['Never Teach']);
    var _skipFields = String(params['Skip Fields'] || '').split(',').map(function (s) {
        return s.trim();
    }).filter(Boolean);
    var _commandName = String(params['Command Name'] || 'Importar Save');
    var _commandIcon = Number(params['Command Icon'] || 0);
    var _commandDescription = String(params['Command Description'] || '');
    var _showToast = params['Show Toast'] !== 'false';
    var _rules = parseRules(params['Rules']);

    var POPUP_BG = 'rgba(8, 16, 34, 0.97)';
    var BAD = '#ff9a9a';
    var ROW_H = 40;
    var MAX_LINES = 9;

    function parseIds(text) {
        return String(text || '').split(',').map(function (s) {
            return Number(s.trim());
        }).filter(function (n) {
            return n > 0;
        });
    }

    function parseJson(text, fallback) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    function parseRules(text) {
        return parseJson(text || '[]', []).map(function (raw) {
            var r = parseJson(raw, {});
            var script = parseJson(r['Script'] || '""', '');
            return {
                version: Number(r['Version']) || 1,
                action: String(r['Action'] || 'learn'),
                actorId: Number(r['Actor']) || 0,
                skillId: Number(r['Skill']) || 0,
                newSkillId: Number(r['New Skill']) || 0,
                itemId: Number(r['Item']) || 0,
                weaponId: Number(r['Weapon']) || 0,
                armorId: Number(r['Armor']) || 0,
                amount: Math.max(1, Number(r['Amount']) || 1),
                switchId: Number(r['Switch']) || 0,
                switchValue: r['Switch Value'] !== 'false',
                variableId: Number(r['Variable']) || 0,
                variableValue: Number(r['Variable Value']) || 0,
                commonEventId: Number(r['Common Event']) || 0,
                script: String(script || ''),
                condition: String(r['Condition'] || '').trim(),
                message: String(r['Message'] || '')
            };
        });
    }

    //=========================================================================
    // Arquivos (NW.js)
    //=========================================================================

    var _fs = null;
    var _path = null;
    var _root = '';
    if (Utils.isNwjs()) {
        try {
            _fs = require('fs');
            _path = require('path');
            _root = _path.dirname(process.mainModule.filename);
        } catch (e) {
            _fs = null;
        }
    }

    var _imageCache = {};

    // Nome vazio = sem imagem de proposito. Fora do NW.js nao da para saber.
    function imageExists(folder, name) {
        if (!name || !_fs) return true;
        var key = folder + '/' + name;
        if (_imageCache[key] === undefined) {
            var base = _path.join(_root, 'img', folder, name);
            _imageCache[key] = _fs.existsSync(base + '.png') || _fs.existsSync(base + '.rpgmvp');
        }
        return _imageCache[key];
    }

    var LAST_DIR_KEY = 'DT_SaveImport.lastDir';

    function startDirectory() {
        try {
            var last = window.localStorage.getItem(LAST_DIR_KEY);
            if (last && _fs.existsSync(last)) return last;
        } catch (e) {
            // sem localStorage: comeca na pasta acima da do jogo
        }
        return _path ? _path.dirname(_root) : '';
    }

    function rememberDirectory(file) {
        try {
            window.localStorage.setItem(LAST_DIR_KEY, _path.dirname(file));
        } catch (e) {
            // so conveniencia
        }
    }

    // Seletor do Windows. O Chromium do NW.js nao avisa quando o jogador
    // cancela: a janela voltando ao foco sem arquivo = cancelado.
    function pickSaveFile(callback) {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = '.rpgsave';
        var dir = startDirectory();
        if (dir) input.setAttribute('nwworkingdir', dir);
        input.style.display = 'none';
        document.body.appendChild(input);
        var finished = false;
        function chosen() {
            return input.files && input.files[0] ? input.files[0].path : null;
        }
        function finish(file) {
            if (finished) return;
            finished = true;
            window.removeEventListener('focus', onFocus);
            if (input.parentNode) input.parentNode.removeChild(input);
            callback(file);
        }
        function onFocus() {
            setTimeout(function () {
                finish(chosen());
            }, 300);
        }
        input.addEventListener('change', function () {
            finish(chosen());
        });
        setTimeout(function () {
            window.addEventListener('focus', onFocus);
        }, 100);
        input.click();
    }

    //=========================================================================
    // Relatorio
    //=========================================================================

    var COUNT_TEXTS = {
        equips: ['%1 equipamento atualizado com o Banco de Dados novo', '%1 equipamentos atualizados com o Banco de Dados novo'],
        removedSkills: ['%1 habilidade que não existe mais foi removida', '%1 habilidades que não existem mais foram removidas'],
        removedItems: ['%1 item que não existe mais saiu do inventário', '%1 itens que não existem mais saíram do inventário'],
        removedEquips: ['%1 equipamento que não existe mais foi tirado', '%1 equipamentos que não existem mais foram tirados'],
        removedStates: ['%1 estado que não existe mais foi removido', '%1 estados que não existem mais foram removidos'],
        fields: ['%1 dado novo dos sistemas do jogo completado', '%1 dados novos dos sistemas do jogo completados'],
        newActors: ['%1 personagem novo desta versão entrou no save', '%1 personagens novos desta versão entraram no save'],
        otherActors: ['%1 personagem fora da equipe atualizado com o Banco de Dados', '%1 personagens fora da equipe atualizados com o Banco de Dados'],
        mastery: ['%1 nível de maestria ajustado ao máximo novo', '%1 níveis de maestria ajustados ao máximo novo']
    };

    function Report() {
        this.lines = [];
        this.counts = {};
        this.fieldNames = {};
        this.mapReload = false;
        this.fromVersion = 0;
    }

    Report.prototype.line = function (text, icon) {
        this.lines.push({ text: text, icon: icon || 0 });
    };

    Report.prototype.bump = function (key, n) {
        if (n === 0) return;
        this.counts[key] = (this.counts[key] || 0) + (n === undefined ? 1 : n);
    };

    Report.prototype.changeCount = function () {
        var counts = this.counts;
        return this.lines.length + Object.keys(counts).reduce(function (sum, key) {
            return sum + counts[key];
        }, 0);
    };

    Report.prototype.list = function () {
        var out = this.lines.slice();
        var counts = this.counts;
        Object.keys(COUNT_TEXTS).forEach(function (key) {
            var n = counts[key] || 0;
            if (n > 0) out.push({ text: COUNT_TEXTS[key][n === 1 ? 0 : 1].format(n), icon: 0 });
        });
        if (this.mapReload) out.push({ text: 'O mapa atual será recarregado com os eventos novos', icon: 0 });
        return out;
    };

    var _lastReport = null;     // ultimo relatorio (console)
    var _pendingReport = null;  // load em andamento: completa no onAfterLoad
    var _importMode = false;    // leitura do arquivo importado (so relatorio)
    var _suppressToast = false; // o cartao do Importar ja mostrou o resumo

    //=========================================================================
    // Conversao
    //=========================================================================

    function hasOwn(obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    }

    // Completados sem entrar no resumo: o motor deixa undefined (o JSON nao
    // grava) e eles faltam em todo save (reserveTransfer sem fadeType).
    var SILENT_FIELDS = ['Game_Player._fadeType'];

    // Campos que o "Novo Jogo" cria e o save nao tem. O resumo conta cada
    // campo uma vez (o mesmo campo novo em 80 atores = 1).
    function fillMissing(report, label, target, fresh, dry) {
        if (!target || !fresh) return;
        Object.keys(fresh).forEach(function (key) {
            if (hasOwn(target, key) || _skipFields.indexOf(key) >= 0) return;
            if (!dry) target[key] = fresh[key];
            var name = label + '.' + key;
            if (report.fieldNames[name] || SILENT_FIELDS.indexOf(name) >= 0) return;
            report.fieldNames[name] = true;
            report.bump('fields');
        });
    }

    function tryFresh(make) {
        try {
            return make();
        } catch (e) {
            console.warn('DT_SaveImport: nao foi possivel criar um objeto novo para comparar.', e);
            return null;
        }
    }

    var FILL_GLOBALS = [
        ['$gameScreen', 'Game_Screen'],
        ['$gameTimer', 'Game_Timer'],
        ['$gameSwitches', 'Game_Switches'],
        ['$gameVariables', 'Game_Variables'],
        ['$gameSelfSwitches', 'Game_SelfSwitches'],
        ['$gameParty', 'Game_Party'],
        ['$gameMap', 'Game_Map'],
        ['$gamePlayer', 'Game_Player']
    ];

    function fillObjects(report) {
        FILL_GLOBALS.forEach(function (pair) {
            var Klass = window[pair[1]];
            fillMissing(report, pair[1], window[pair[0]], tryFresh(function () {
                return new Klass();
            }));
        });
        // initMembers e o que os plugins usam para campos de ator; o setup
        // completo daria itens iniciais ao grupo.
        allActors().forEach(function (actor) {
            fillMissing(report, 'Game_Actor', actor, tryFresh(function () {
                var fresh = Object.create(Game_Actor.prototype);
                Game_Actor.prototype.initMembers.call(fresh);
                return fresh;
            }));
        });
    }

    // O Game_System fica para depois do onAfterLoad: o DT_Email e o
    // DT_Desapega migram o save antigo quando o campo deles ainda nao existe.
    function fillSystem(report, dry) {
        fillMissing(report, 'Game_System', $gameSystem, tryFresh(function () {
            return new Game_System();
        }), dry);
    }

    function allActors() {
        return $gameActors && $gameActors._data ? $gameActors._data.filter(Boolean) : [];
    }

    // Entrada "apagada" no editor: sem nome e sem nada configurado.
    function isLiveSkill(id) {
        var s = $dataSkills[id];
        if (!s) return false;
        return !(s.name === '' && !s.note && (!s.effects || s.effects.length === 0) && (!s.damage || s.damage.type === 0));
    }

    function isLiveItem(obj) {
        return !!obj && !(obj.name === '' && !obj.note);
    }

    function isLiveClass(id) {
        var c = $dataClasses[id];
        return !!c && c.name !== '';
    }

    //-------------------------------------------------------------------------
    // Itens (YEP_ItemCore: equipamentos independentes ficam copiados no save)
    //-------------------------------------------------------------------------

    function independentGroups() {
        if (!DataManager._independentArmors) return [];
        return [
            { list: DataManager._independentItems || [], db: $dataItems },
            { list: DataManager._independentWeapons || [], db: $dataWeapons },
            { list: DataManager._independentArmors || [], db: $dataArmors }
        ];
    }

    // JSON com as chaves em ordem: a copia antiga e a nova saem iguais quando
    // nada mudou de verdade.
    function stableJson(value) {
        if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']';
        if (value && typeof value === 'object') {
            return '{' + Object.keys(value).sort().map(function (key) {
                return JSON.stringify(key) + ':' + stableJson(value[key]);
            }).join(',') + '}';
        }
        return JSON.stringify(value === undefined ? null : value);
    }

    // Copia nova do item base, como o YEP faz ao criar, mantendo o que e da
    // copia (prefixo, sufixo, boost e campos que o base nao tem).
    function refreshInstance(inst, base) {
        var fresh = JsonEx.makeDeepCopy(base);
        fresh.id = inst.id;
        ItemManager.setNewIndependentItem(base, fresh);
        fresh.namePrefix = inst.namePrefix || '';
        fresh.nameSuffix = inst.nameSuffix || '';
        fresh.boostCount = inst.boostCount || 0;
        Object.keys(inst).forEach(function (key) {
            if (!hasOwn(fresh, key)) fresh[key] = inst[key];
        });
        ItemManager.updateItemName(fresh);
        if (stableJson(fresh) === stableJson(inst)) return false;
        Object.keys(inst).forEach(function (key) {
            delete inst[key];
        });
        Object.keys(fresh).forEach(function (key) {
            inst[key] = fresh[key];
        });
        return true;
    }

    function forEachEquip(callback) {
        allActors().forEach(function (actor) {
            (actor._equips || []).forEach(function (slot) {
                if (slot && slot._itemId) callback(actor, slot);
            });
        });
    }

    function sameItem(slot, item) {
        if (DataManager.isWeapon(item)) return slot._dataClass === 'weapon' && slot._itemId === item.id;
        if (DataManager.isArmor(item)) return slot._dataClass === 'armor' && slot._itemId === item.id;
        return slot._dataClass === 'item' && slot._itemId === item.id;
    }

    function dropInstance(group, index, inst, replacement) {
        var container = $gameParty.itemContainer(inst);
        var owned = container ? container[inst.id] || 0 : 0;
        if (container) delete container[inst.id];
        if (replacement && owned > 0) {
            var baseContainer = $gameParty.itemContainer(replacement);
            baseContainer[replacement.id] = (baseContainer[replacement.id] || 0) + owned;
        }
        forEachEquip(function (actor, slot) {
            if (sameItem(slot, inst)) slot.setObject(replacement || null);
        });
        group.list[index] = null;
        if (group.db[inst.id] === inst) group.db[inst.id] = null;
    }

    function convertItems(report) {
        independentGroups().forEach(function (group) {
            group.list.forEach(function (inst, index) {
                if (!inst) return;
                var base = group.db[inst.baseItemId];
                if (!isLiveItem(base) || base.baseItemId) {
                    dropInstance(group, index, inst, null);
                    report.bump('removedItems');
                } else if (!DataManager.isIndependent(base)) {
                    // Deixou de ser independente: vira o item base.
                    dropInstance(group, index, inst, base);
                    report.bump('equips');
                } else if (refreshInstance(inst, base)) {
                    report.bump('equips');
                }
            });
        });
        var start = window.Yanfly && Yanfly.Param.ItemStartingId ? Number(Yanfly.Param.ItemStartingId) : Infinity;
        [['_items', $dataItems], ['_weapons', $dataWeapons], ['_armors', $dataArmors]].forEach(function (pair) {
            var container = $gameParty[pair[0]];
            if (!container) return;
            Object.keys(container).forEach(function (id) {
                var obj = pair[1][id];
                if (Number(id) >= start && obj) return;
                if (isLiveItem(obj)) return;
                delete container[id];
                report.bump('removedItems');
            });
        });
        forEachEquip(function (actor, slot) {
            if (isLiveItem(slot.object())) return;
            slot.setObject(null);
            report.bump('removedEquips');
        });
    }

    //-------------------------------------------------------------------------
    // Atores
    //-------------------------------------------------------------------------

    var _protectedSkills = null;

    // Habilidades que o jogo esquece de proposito: "Mudar Habilidade >
    // Esquecer" e forgetSkill() nos Eventos Comuns, regras do DT_UpdateSystem
    // e o parametro "Nunca ensinar sozinho".
    function protectedSkills() {
        if (_protectedSkills) return _protectedSkills;
        var set = {};
        _neverTeach.forEach(function (id) {
            set[id] = true;
        });
        var re = /forgetSkill\(\s*(\d+)\s*\)/g;
        function scan(text) {
            var m;
            re.lastIndex = 0;
            while ((m = re.exec(String(text)))) set[Number(m[1])] = true;
        }
        ($dataCommonEvents || []).forEach(function (ce) {
            if (!ce || !ce.list) return;
            ce.list.forEach(function (cmd) {
                if (cmd.code === 318 && cmd.parameters[2] === 1) set[cmd.parameters[3]] = true;
                if (cmd.code === 355 || cmd.code === 655 || cmd.code === 356) scan(cmd.parameters[0]);
            });
        });
        var update = $plugins.filter(function (p) {
            return p.name === 'DT_UpdateSystem' && p.status;
        })[0];
        if (update) {
            var text = JSON.stringify(update.parameters).split('\\').join('');
            var reForget = /Forget Skill\W+(\d+)/g;
            var m;
            while ((m = reForget.exec(text))) {
                if (Number(m[1]) > 0) set[Number(m[1])] = true;
            }
        }
        _protectedSkills = set;
        return set;
    }

    var _learnSnapshot = null;

    // Habilidades de cada classe nesta versao (vai no save; na proxima versao
    // so as novas sao ensinadas).
    function learnSnapshot() {
        if (_learnSnapshot) return _learnSnapshot;
        var snap = {};
        $dataClasses.forEach(function (cls) {
            if (!cls || !cls.learnings || cls.learnings.length === 0) return;
            snap[cls.id] = cls.learnings.map(function (l) {
                return l.skillId;
            });
        });
        _learnSnapshot = snap;
        return snap;
    }

    //-------------------------------------------------------------------------
    // O que os eventos e plugins mudam (saves sem a foto do Banco de Dados)
    //-------------------------------------------------------------------------

    var EDIT_CODES = { 320: 'name', 321: 'class', 322: 'images', 324: 'nickname', 325: 'profile' };
    var SCRIPT_EDITS = {
        setName: 'name',
        setNickname: 'nickname',
        setProfile: 'profile',
        setFaceImage: 'images',
        setCharacterImage: 'images',
        setBattlerImage: 'images',
        changeClass: 'class'
    };

    function scanEventText(scan, text) {
        var m;
        var reCmd = /"code"\s*:\s*(32[0-5]|318)\s*,\s*"indent"\s*:\s*\d+\s*,\s*"parameters"\s*:\s*\[([^\]]*)\]/g;
        while ((m = reCmd.exec(text))) {
            var p = m[2].split(',');
            var code = Number(m[1]);
            if (code === 318) {
                if (Number(p[2]) === 0) scan.skills[Number(p[3])] = true;
            } else if (EDIT_CODES[code]) {
                scan.edits[EDIT_CODES[code]][Number(p[0])] = true;
                if (code === 321) scan.classes[Number(p[1])] = true;
            }
        }
        var reScript = /actor\(\s*(\d+)\s*\)\s*\.\s*(setName|setNickname|setProfile|setFaceImage|setCharacterImage|setBattlerImage|changeClass)\b/g;
        while ((m = reScript.exec(text))) scan.edits[SCRIPT_EDITS[m[2]]][Number(m[1])] = true;
        var reLearn = /learnSkill\(\s*(\d+)/g;
        while ((m = reLearn.exec(text))) scan.skills[Number(m[1])] = true;
        var reClass = /changeClass\(\s*(\d+)/g;
        while ((m = reClass.exec(text))) scan.classes[Number(m[1])] = true;
    }

    // Itens que ensinam, classes e parametros de plugins ("Learn Skill",
    // "skillId", "Change Class" do DT_UpdateSystem, SRPG_BondSystem...).
    function scanDatabase(scan) {
        [$dataItems, $dataWeapons, $dataArmors].forEach(function (list) {
            list.forEach(function (obj) {
                (obj && obj.effects || []).forEach(function (effect) {
                    if (effect.code === Game_Action.EFFECT_LEARN_SKILL) scan.skills[effect.dataId] = true;
                });
            });
        });
        $dataClasses.forEach(function (cls) {
            (cls && cls.learnings || []).forEach(function (learning) {
                scan.skills[learning.skillId] = true;
            });
        });
        $plugins.forEach(function (plugin) {
            if (!plugin.status || plugin.name === 'DT_SaveImport') return;
            var text = JSON.stringify(plugin.parameters).split('\\').join('');
            var re = /"([^"]*)":"(\d+)"/g;
            var m;
            while ((m = re.exec(text))) {
                if (/skill/i.test(m[1]) && !/forget/i.test(m[1])) scan.skills[Number(m[2])] = true;
                if (/change ?class/i.test(m[1])) scan.classes[Number(m[2])] = true;
            }
        });
    }

    var _gameScan;

    // Le os mapas, Eventos Comuns e Tropas uma vez. null = nao da para saber
    // (fora do NW.js): nada e trocado pelo palpite.
    function gameScan() {
        if (_gameScan !== undefined) return _gameScan;
        _gameScan = null;
        if (!_fs) return null;
        var scan = {
            edits: { name: {}, nickname: {}, profile: {}, images: {}, 'class': {} },
            classes: {},
            skills: {}
        };
        try {
            var dir = _path.join(_root, 'data');
            _fs.readdirSync(dir).forEach(function (file) {
                if (/^(Map\d+|CommonEvents|Troops)\.json$/i.test(file)) {
                    scanEventText(scan, _fs.readFileSync(_path.join(dir, file), 'utf8'));
                }
            });
            scanDatabase(scan);
        } catch (e) {
            console.warn('DT_SaveImport: nao foi possivel ler os eventos do jogo.', e);
            return null;
        }
        _gameScan = scan;
        return scan;
    }

    //-------------------------------------------------------------------------
    // Ficha do ator (nome, perfil, visual, classe)
    //-------------------------------------------------------------------------

    var ACTOR_PARTS = [
        { key: 'name', label: 'nome', fields: [['_name', 'name']] },
        { key: 'nickname', label: 'apelido', fields: [['_nickname', 'nickname']] },
        { key: 'profile', label: 'perfil', fields: [['_profile', 'profile']] },
        {
            key: 'images',
            label: 'visual',
            fields: [['_characterName', 'characterName'], ['_characterIndex', 'characterIndex'],
                ['_faceName', 'faceName'], ['_faceIndex', 'faceIndex'], ['_battlerName', 'battlerName']]
        },
        { key: 'class', label: 'classe', fields: [['_classId', 'classId']] }
    ];

    // Foto do Banco de Dados no momento do save (vai no save): o que o save
    // ainda tem igual a ela o jogo nao mudou, e pode vir do Banco novo.
    function actorSnapshot() {
        var snap = {};
        allActors().forEach(function (actor) {
            var data = $dataActors[actor._actorId];
            if (!data) return;
            var entry = {};
            ACTOR_PARTS.forEach(function (part) {
                part.fields.forEach(function (field) {
                    entry[field[1]] = data[field[1]];
                });
            });
            snap[actor._actorId] = entry;
        });
        return snap;
    }

    function partValue(obj, part, side) {
        return JSON.stringify(part.fields.map(function (field) {
            var value = obj[field[side]];
            return value === undefined ? null : value;
        }));
    }

    // Save antigo (sem foto): fica o do save se algum evento muda essa parte
    // deste ator, ou se a classe do save e uma das que o jogo da.
    function gameChangesPart(actor, part) {
        var scan = gameScan();
        if (!scan) return true;
        if (scan.edits[part.key][actor._actorId]) return true;
        return part.key === 'class' && !!scan.classes[actor._classId];
    }

    function isPartyMember(actor) {
        return !!($gameParty && $gameParty._actors && $gameParty._actors.indexOf(actor._actorId) >= 0);
    }

    function joinLabels(list) {
        if (list.length < 2) return list.join('');
        return list.slice(0, -1).join(', ') + ' e ' + list[list.length - 1];
    }

    function updateActorRecord(actor, report) {
        var data = $dataActors[actor._actorId];
        var snaps = $gameSystem._dtActorSnap;
        var snap = snaps ? snaps[actor._actorId] : null;
        var changed = [];
        ACTOR_PARTS.forEach(function (part) {
            var saved = partValue(actor, part, 0);
            var db = partValue(data, part, 1);
            if (saved === db) return;
            if (part.key === 'class' && !isLiveClass(data.classId)) return;
            if (snap ? saved !== partValue(snap, part, 1) : gameChangesPart(actor, part)) return;
            if (part.key === 'class') {
                actor.changeClass(data.classId, true);
            } else {
                part.fields.forEach(function (field) {
                    actor[field[0]] = data[field[1]];
                });
            }
            changed.push(part.label);
        });
        if (changed.length === 0) return;
        // Nome so de quem esta na equipe (o resto pode ser spoiler).
        if (isPartyMember(actor)) {
            report.line(actor.name() + ': dados atualizados com o Banco de Dados (' + joinLabels(changed) + ')');
        } else {
            report.bump('otherActors');
        }
    }

    function isBlankRecord(actor) {
        return actor._name === '' && !actor._faceName && !actor._characterName && !actor._battlerName;
    }

    // Ator criado quando a entrada dele no Banco de Dados ainda estava vazia
    // (o motor cria o ator na primeira vez que alguem pede por ele): vira o
    // ator novo do Banco.
    function recreateNewActors(report) {
        var snaps = $gameSystem._dtActorSnap;
        $gameActors._data.forEach(function (actor, id) {
            if (!actor || !isBlankRecord(actor)) return;
            var data = $dataActors[id];
            if (!data || data.name === '') return;
            if (snaps && snaps[id] && snaps[id].name !== '') return;
            var fresh = new Game_Actor(id);
            if (isPartyMember(actor) && actor._level > fresh._level) fresh.changeLevel(actor._level, false);
            $gameActors._data[id] = fresh;
            report.bump('newActors');
        });
    }

    //-------------------------------------------------------------------------
    // Habilidades: versao antiga (outro ID) de uma habilidade da classe
    //-------------------------------------------------------------------------

    function skillKey(skill) {
        return skill ? String(skill.name || '').trim().toLowerCase() : '';
    }

    function squash(text) {
        return String(text || '').replace(/\s+/g, ' ').trim();
    }

    // Tags da nota com a palavra no nome: <Max Mastery Level: 3>,
    // <DT Mastery>...</DT Mastery>, <Custom MP Cost>...</Custom MP Cost>.
    function noteSection(note, word) {
        var text = String(note || '');
        var lower = text.toLowerCase();
        var out = [];
        var re = /<([^<>/:]+)(:[^<>]*)?>/g;
        var m;
        while ((m = re.exec(text))) {
            var name = m[1].trim().toLowerCase();
            if (name.indexOf(word) < 0) continue;
            var close = lower.indexOf('</' + name + '>', re.lastIndex);
            if (close >= 0) {
                out.push(m[0] + text.slice(re.lastIndex, close));
                re.lastIndex = close;
            } else {
                out.push(m[0]);
            }
        }
        return squash(out.join('\n'));
    }

    var SKILL_ASPECTS = [
        ['descrição', function (s) {
            return squash(s.description);
        }],
        ['maestria', function (s) {
            return [s.masteryMaxLevel, noteSection(s.note, 'mastery')].join('|');
        }],
        ['custo', function (s) {
            return [s.mpCost, s.tpCost, s.hpCost, noteSection(s.note, 'cost')].join('|');
        }],
        ['fórmula de dano', function (s) {
            return s.damage ? s.damage.type + '|' + squash(s.damage.formula) : '';
        }]
    ];

    function skillDifferences(a, b) {
        return SKILL_ASPECTS.filter(function (aspect) {
            return aspect[1](a) !== aspect[1](b);
        }).map(function (aspect) {
            return aspect[0];
        });
    }

    function classSkillsByName(cls) {
        var byName = {};
        cls.learnings.forEach(function (learning) {
            var id = learning.skillId;
            var key = isLiveSkill(id) ? skillKey($dataSkills[id]) : '';
            if (key && !byName[key]) byName[key] = id;
        });
        return byName;
    }

    // A habilidade do save e uma versao antiga se a classe a tinha no save
    // (foto) ou, em save antigo, se nada mais no jogo a ensina.
    function isOutdatedCopy(id, cls) {
        var snapshot = $gameSystem._dtLearnSnap;
        if (snapshot) return (snapshot[cls.id] || []).indexOf(id) >= 0;
        var scan = gameScan();
        return !!scan && !scan.skills[id];
    }

    function moveMastery(actor, fromId, toId) {
        ['_skillMasteryLevels', '_skillMasteryUses'].forEach(function (key) {
            var table = actor[key];
            if (!table || table[fromId] === undefined) return;
            if (!table[toId]) table[toId] = table[fromId];
            delete table[fromId];
        });
        if (actor._skillMasteryUsageMax) delete actor._skillMasteryUsageMax[fromId];
    }

    function replaceOutdatedSkills(actor, report) {
        var cls = $dataClasses[actor._classId];
        if (!cls || !cls.learnings) return;
        var current = cls.learnings.map(function (learning) {
            return learning.skillId;
        });
        var byName = classSkillsByName(cls);
        actor._skills.slice().forEach(function (id) {
            if (current.indexOf(id) >= 0) return;
            var newId = byName[skillKey($dataSkills[id])];
            if (!newId || newId === id || !isOutdatedCopy(id, cls)) return;
            var diffs = skillDifferences($dataSkills[id], $dataSkills[newId]);
            if (diffs.length === 0) return;
            var index = actor._skills.indexOf(id);
            if (actor._skills.indexOf(newId) >= 0) {
                actor._skills.splice(index, 1);
            } else {
                actor._skills[index] = newId;
            }
            actor._skills.sort(function (a, b) {
                return a - b;
            });
            moveMastery(actor, id, newId);
            report.line(actor.name() + ': ' + skillName(newId) + ' atualizada (' + joinLabels(diffs) + ')', $dataSkills[newId].iconIndex);
        });
    }

    // Igual na descricao, maestria, custo e formula = a mesma habilidade.
    function hasEquivalentSkill(actor, id) {
        var key = skillKey($dataSkills[id]);
        return actor._skills.some(function (other) {
            var skill = $dataSkills[other];
            return other !== id && skill && skillKey(skill) === key && skillDifferences(skill, $dataSkills[id]).length === 0;
        });
    }

    // Nivel de maestria acima do maximo novo da habilidade.
    function fixMastery(actor, report) {
        var levels = actor._skillMasteryLevels;
        if (!levels) return;
        Object.keys(levels).forEach(function (key) {
            var skill = $dataSkills[Number(key)];
            if (!skill || typeof skill.masteryMaxLevel !== 'number') return;
            if (!(levels[key] > skill.masteryMaxLevel)) return;
            levels[key] = skill.masteryMaxLevel;
            if (actor.updateSkillMasteryUsageMax) actor.updateSkillMasteryUsageMax(skill.id);
            report.bump('mastery');
        });
    }

    function convertActor(actor, report) {
        var data = $dataActors[actor._actorId];
        if (!data) return;
        updateActorRecord(actor, report);
        if (!isLiveClass(actor._classId) && isLiveClass(data.classId)) {
            actor._classId = data.classId;
            if (actor._exp[data.classId] === undefined) actor._exp[data.classId] = actor.expForLevel(actor._level);
            report.line(actor.name() + ': classe antiga não existe mais, voltou para ' + $dataClasses[data.classId].name);
        }

        var before = actor._skills.length;
        actor._skills = actor._skills.filter(isLiveSkill);
        report.bump('removedSkills', before - actor._skills.length);
        replaceOutdatedSkills(actor, report);
        fixMastery(actor, report);

        var states = actor._states.filter(function (id) {
            if ($dataStates[id]) return true;
            delete actor._stateTurns[id];
            return false;
        });
        report.bump('removedStates', actor._states.length - states.length);
        actor._states = states;

        if (_teachClassSkills) teachClassSkills(actor, report);

        restoreImage(actor, data, report);
    }

    function teachClassSkills(actor, report) {
        var cls = $dataClasses[actor._classId];
        if (!cls || !cls.learnings) return;
        var snapshot = $gameSystem._dtLearnSnap;
        var known = snapshot ? snapshot[cls.id] || [] : null;
        var guard = protectedSkills();
        cls.learnings.forEach(function (learning) {
            var id = learning.skillId;
            if (learning.level > actor._level || actor.isLearnedSkill(id)) return;
            if (!isLiveSkill(id) || guard[id]) return;
            if (known && known.indexOf(id) >= 0) return;
            if (hasEquivalentSkill(actor, id)) return;
            actor.learnSkill(id);
            report.line(actor.name() + ' aprendeu ' + skillName(id), $dataSkills[id].iconIndex);
        });
    }

    function restoreImage(actor, data, report) {
        var restored = false;
        if (!imageExists('characters', actor._characterName)) {
            actor._characterName = data.characterName;
            actor._characterIndex = data.characterIndex;
            restored = true;
        }
        if (!imageExists('faces', actor._faceName)) {
            actor._faceName = data.faceName;
            actor._faceIndex = data.faceIndex;
            restored = true;
        }
        if (!imageExists('sv_actors', actor._battlerName)) {
            actor._battlerName = data.battlerName;
            restored = true;
        }
        if (restored) report.line('Visual de ' + actor.name() + ' restaurado (a imagem antiga não existe mais)');
    }

    //-------------------------------------------------------------------------
    // Regras de migracao
    //-------------------------------------------------------------------------

    function ruleTargets(rule) {
        if (rule.actorId > 0) {
            var actor = $gameActors._data[rule.actorId];
            return actor ? [actor] : [];
        }
        return allActors();
    }

    function ruleItem(rule) {
        if (rule.itemId > 0) return $dataItems[rule.itemId];
        if (rule.weaponId > 0) return $dataWeapons[rule.weaponId];
        if (rule.armorId > 0) return $dataArmors[rule.armorId];
        return null;
    }

    function ruleCondition(rule, actor) {
        if (!rule.condition) return true;
        return !!(new Function('actor', 'return (' + rule.condition + ');'))(actor || null);
    }

    function skillName(id) {
        return $dataSkills[id] ? $dataSkills[id].name.trim() : '#' + id;
    }

    function runRule(rule, report, queue) {
        var action = rule.action;
        var said = false;
        function say(text, icon) {
            if (rule.message) {
                if (!said) report.line(rule.message, icon);
            } else {
                report.line(text, icon);
            }
            said = true;
        }
        if (action === 'learn' || action === 'forget' || action === 'replace') {
            ruleTargets(rule).forEach(function (actor) {
                if (!ruleCondition(rule, actor)) return;
                var icon = $dataSkills[rule.newSkillId || rule.skillId] ? $dataSkills[rule.newSkillId || rule.skillId].iconIndex : 0;
                if (action === 'learn') {
                    if (!isLiveSkill(rule.skillId) || actor.isLearnedSkill(rule.skillId)) return;
                    actor.learnSkill(rule.skillId);
                    say(actor.name() + ' aprendeu ' + skillName(rule.skillId), icon);
                } else if (action === 'forget') {
                    if (!actor.isLearnedSkill(rule.skillId)) return;
                    actor.forgetSkill(rule.skillId);
                    say(actor.name() + ' esqueceu ' + skillName(rule.skillId), icon);
                } else {
                    if (!actor.isLearnedSkill(rule.skillId) || !isLiveSkill(rule.newSkillId)) return;
                    actor.forgetSkill(rule.skillId);
                    if (!actor.isLearnedSkill(rule.newSkillId)) actor.learnSkill(rule.newSkillId);
                    say(actor.name() + ': ' + skillName(rule.skillId) + ' virou ' + skillName(rule.newSkillId), icon);
                }
            });
            return;
        }
        if (!ruleCondition(rule, null)) return;
        if (action === 'gain' || action === 'lose') {
            var item = ruleItem(rule);
            if (!isLiveItem(item)) return;
            if (action === 'gain') {
                $gameParty.gainItem(item, rule.amount);
                say('Recebeu ' + item.name.trim() + (rule.amount > 1 ? ' x' + rule.amount : ''), item.iconIndex);
            } else if ($gameParty.numItems(item) > 0) {
                $gameParty.loseItem(item, rule.amount, false);
                say(item.name.trim() + ' saiu do inventário', item.iconIndex);
            }
        } else if (action === 'switch' && rule.switchId > 0) {
            $gameSwitches.setValue(rule.switchId, rule.switchValue);
            if (rule.message) say(rule.message);
        } else if (action === 'variable' && rule.variableId > 0) {
            $gameVariables.setValue(rule.variableId, rule.variableValue);
            if (rule.message) say(rule.message);
        } else if (action === 'commonEvent' && rule.commonEventId > 0) {
            if (queue) queue.push(rule.commonEventId);
            if (rule.message) say(rule.message);
        } else if (action === 'script' && rule.script) {
            var actor = rule.actorId > 0 ? $gameActors._data[rule.actorId] || null : null;
            (new Function('actor', rule.script))(actor);
            if (rule.message) say(rule.message);
        }
    }

    function applyRules(fromVersion, report) {
        var queue = _importMode ? null : [];
        _rules.forEach(function (rule, index) {
            if (rule.version <= fromVersion || rule.version > SAVE_VERSION) return;
            try {
                runRule(rule, report, queue);
            } catch (e) {
                console.error('DT_SaveImport: erro na regra ' + (index + 1) + ' (versao ' + rule.version + ').', e);
            }
        });
        if (queue && queue.length > 0) $gameTemp._dtSaveImportCEs = queue;
    }

    //-------------------------------------------------------------------------
    // Tudo junto
    //-------------------------------------------------------------------------

    function step(name, fn) {
        try {
            fn();
        } catch (e) {
            console.error('DT_SaveImport: erro ao converter (' + name + ').', e);
        }
    }

    function convertLoadedSave() {
        var report = new Report();
        var fromVersion = Number($gameSystem._dtSaveVersion) || 0;
        report.fromVersion = fromVersion;
        report.mapReload = $gameSystem.versionId() !== $dataSystem.versionId;
        step('atores novos', function () {
            recreateNewActors(report);
        });
        step('dados novos', function () {
            fillObjects(report);
        });
        step('itens', function () {
            convertItems(report);
        });
        allActors().forEach(function (actor) {
            step('ator ' + actor._actorId, function () {
                convertActor(actor, report);
            });
        });
        if (fromVersion < SAVE_VERSION) {
            step('regras', function () {
                applyRules(fromVersion, report);
            });
        }
        allActors().forEach(function (actor) {
            step('refresh do ator ' + actor._actorId, function () {
                actor.refresh();
            });
        });
        if ($gameParty && $gameParty._actors && $gameParty._actors.length) {
            step('menu', function () {
                $gameMap.requestRefresh();
            });
        }
        $gameSystem._dtSaveVersion = Math.max(fromVersion, SAVE_VERSION);
        _lastReport = report;
        return report;
    }

    // Por fora de todos os outros (fim da lista): o YEP_ItemCore ja colocou
    // os equipamentos independentes do save no Banco de Dados.
    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function (contents) {
        _DataManager_extractSaveContents.call(this, contents);
        var report = convertLoadedSave();
        _pendingReport = _importMode ? null : report;
    };

    var _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function () {
        _Game_System_onAfterLoad.call(this);
        var report = _pendingReport;
        _pendingReport = null;
        if (!report) return;
        step('sistema', function () {
            fillSystem(report, false);
        });
        var skip = _suppressToast;
        _suppressToast = false;
        if (skip || !_showToast || report.changeCount() === 0) return;
        var lines = report.list();
        var n = report.changeCount();
        UI.pushToast({
            appIcon: _commandIcon,
            appName: 'D-Terminal',
            icon: _commandIcon,
            title: 'Save atualizado',
            name: n + (n === 1 ? ' ajuste para esta versão' : ' ajustes para esta versão'),
            text: lines.length ? lines[0].text : '',
            duration: 360
        });
    };

    var _Game_System_onBeforeSave = Game_System.prototype.onBeforeSave;
    Game_System.prototype.onBeforeSave = function () {
        _Game_System_onBeforeSave.call(this);
        this._dtSaveVersion = SAVE_VERSION;
        this._dtLearnSnap = learnSnapshot();
        this._dtActorSnap = actorSnapshot();
    };

    // Eventos Comuns das regras, um por vez, quando o mapa estiver livre.
    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        var queue = $gameTemp._dtSaveImportCEs;
        if (!queue || queue.length === 0) return;
        if ($gameMap.isEventRunning() || $gameTemp.isCommonEventReserved() || SceneManager.isSceneChanging()) return;
        $gameTemp.reserveCommonEvent(queue.shift());
    };

    //=========================================================================
    // Leitura do arquivo escolhido
    //=========================================================================

    function readSaveFile(file) {
        var name = _path ? _path.basename(file) : file;
        var json = null;
        var contents = null;
        try {
            json = LZString.decompressFromBase64(_fs.readFileSync(file, 'utf8'));
            if (json) contents = JsonEx.parse(json);
        } catch (e) {
            contents = null;
        }
        if (!contents) {
            return { error: 'Este arquivo não é um save do jogo.', name: name };
        }
        if (!contents.system || !contents.party || !contents.actors || !contents.map || !contents.player) {
            return { error: 'Escolha um arquivo "file" + número (ex.: file3.rpgsave).', name: name };
        }
        var report = null;
        _importMode = true;
        try {
            DataManager.createGameObjects();
            DataManager.extractSaveContents(contents);
            report = _lastReport;
            fillSystem(report, true);
        } catch (e) {
            console.error('DT_SaveImport: erro ao ler o save importado.', e);
            return { error: 'Não foi possível ler este save (' + e.message + ').', name: name };
        } finally {
            _importMode = false;
        }
        rememberDirectory(file);
        return { file: file, name: name, json: json, report: report, info: null };
    }

    // Resumo do arquivo (global.rpgsave) a partir do save importado ja
    // carregado: tempo de jogo do save, local e equipe do DT_SaveMenu.
    function makeImportInfo() {
        var frames = Graphics.frameCount;
        Graphics.frameCount = $gameSystem._framesOnSave || 0;
        try {
            return DataManager.makeSavefileInfo();
        } finally {
            Graphics.frameCount = frames;
        }
    }

    function writeImported(id, source) {
        try {
            StorageManager.backup(id);
            StorageManager.save(id, source.json);
            var globalInfo = DataManager.loadGlobalInfo() || [];
            var info = source.info || {
                globalId: DataManager._globalId,
                title: $dataSystem.gameTitle,
                characters: [],
                faces: [],
                playtime: ''
            };
            info.timestamp = Date.now();
            globalInfo[id] = info;
            DataManager.saveGlobalInfo(globalInfo);
            DataManager._lastAccessedId = id;
            StorageManager.cleanBackup(id);
            return true;
        } catch (e) {
            console.error('DT_SaveImport: erro ao gravar o save importado.', e);
            try {
                StorageManager.remove(id);
                StorageManager.restoreBackup(id);
            } catch (e2) {
                // nada mais a fazer
            }
            return false;
        }
    }

    //=========================================================================
    // Window_DTImportResult — cartao com o resumo e os botoes
    //=========================================================================

    function Window_DTImportResult() {
        this.initialize.apply(this, arguments);
    }

    Window_DTImportResult.prototype = Object.create(Window_Command.prototype);
    Window_DTImportResult.prototype.constructor = Window_DTImportResult;

    Window_DTImportResult.prototype.initialize = function () {
        this._dtData = { tag: '', title: '', subtitle: '', lines: [], commands: [], danger: false };
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.openness = 0;
        this.deactivate();
        UI.skinWindow(this, POPUP_BG, UI.ACCENT);
    };

    Window_DTImportResult.prototype.standardPadding = function () {
        return 14;
    };

    Window_DTImportResult.prototype.windowWidth = function () {
        return Math.min(Graphics.boxWidth - 48, 620);
    };

    Window_DTImportResult.prototype.textHeight = function () {
        var data = this._dtData || { lines: [] };
        var lines = Math.min(data.lines.length, MAX_LINES + 1);
        return 18 + 34 + (data.subtitle ? 24 : 0) + (lines > 0 ? 12 + lines * 26 : 0) + 14;
    };

    Window_DTImportResult.prototype.windowHeight = function () {
        return this.textHeight() + ROW_H + this.standardPadding() * 2;
    };

    Window_DTImportResult.prototype.lineHeight = function () {
        return ROW_H;
    };

    Window_DTImportResult.prototype.maxCols = function () {
        return Math.max(1, this._dtData ? this._dtData.commands.length : 1);
    };

    Window_DTImportResult.prototype.numVisibleRows = function () {
        return 1;
    };

    Window_DTImportResult.prototype.itemRect = function (index) {
        var rect = Window_Selectable.prototype.itemRect.call(this, index);
        rect.y += this.textHeight();
        return rect;
    };

    Window_DTImportResult.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTImportResult.prototype.makeCommandList = function () {
        var data = this._dtData;
        if (!data) return;
        data.commands.forEach(function (command) {
            this.addCommand(command.name, command.symbol);
        }, this);
    };

    // data: { tag, title, subtitle, lines: [{text, icon}], commands, danger }
    Window_DTImportResult.prototype.setData = function (data) {
        this._dtData = data;
        this.width = this.windowWidth();
        this.height = this.windowHeight();
        this.refresh();
        this.x = Math.floor((Graphics.boxWidth - this.width) / 2);
        this.y = Math.floor((Graphics.boxHeight - this.height) / 2);
        this.select(0);
    };

    Window_DTImportResult.prototype.refresh = function () {
        Window_Command.prototype.refresh.call(this);
        var c = this.contents;
        var data = this._dtData;
        if (!c || !data) return;
        var w = c.width;
        c.fontSize = 12;
        c.textColor = data.danger ? BAD : UI.ACCENT;
        c.drawText(data.tag || '', 0, 0, w, 18, 'center');
        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(data.title || '', 8, 18, w - 16, 34, 'center');
        var y = 52;
        if (data.subtitle) {
            c.fontSize = 14;
            c.textColor = UI.MUTED;
            c.drawText(data.subtitle, 8, y, w - 16, 24, 'center');
            y += 24;
        }
        var lines = data.lines;
        if (lines.length > 0) {
            y += 12;
            var shown = lines.length > MAX_LINES + 1 ? lines.slice(0, MAX_LINES) : lines;
            UI.fillRoundRect(c, 4, y - 6, w - 8, Math.min(lines.length, MAX_LINES + 1) * 26 + 10, 10, 'rgba(255, 255, 255, 0.04)', 'rgba(255, 255, 255, 0.08)', 1);
            c.fontSize = 15;
            shown.forEach(function (line) {
                if (line.icon) {
                    UI.drawIconScaled(c, line.icon, 14, y + 1, 22);
                } else {
                    UI.fillRoundRect(c, 22, y + 9, 6, 6, 3, UI.ACCENT, null, 0);
                }
                c.textColor = '#d8e4f0';
                c.drawText(line.text, 44, y, w - 60, 26);
                y += 26;
            });
            if (shown.length < lines.length) {
                c.textColor = UI.MUTED;
                c.drawText('+ ' + (lines.length - shown.length) + ' outras mudanças', 44, y, w - 60, 26);
            }
        }
        this.resetFontSettings();
    };

    Window_DTImportResult.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTImportResult.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index();
        var x = rect.x + 4;
        var y = rect.y + 3;
        var w = rect.width - 8;
        var h = rect.height - 6;
        UI.fillRoundRect(c, x, y, w, h, 10,
            selected ? 'rgba(79, 216, 255, 0.20)' : 'rgba(255, 255, 255, 0.05)',
            selected ? UI.ACCENT_SOFT : 'rgba(255, 255, 255, 0.08)', 1.5);
        c.fontSize = 18;
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(this.commandName(index), x, y, w, h, 'center');
        this.resetFontSettings();
    };

    function reportLines(report) {
        var lines = report ? report.list() : [];
        if (lines.length === 0) lines = [{ text: 'Nada precisou mudar: o save já está pronto para esta versão.', icon: 0 }];
        return lines;
    }

    //=========================================================================
    // Scene_DTSaveImport — a tela de salvar do DT_SaveMenu escolhendo o espaco
    //=========================================================================

    function Scene_DTSaveImport() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTSaveImport.prototype = Object.create(Scene_Save.prototype);
    Scene_DTSaveImport.prototype.constructor = Scene_DTSaveImport;

    Scene_DTSaveImport.prototype.prepare = function (source) {
        this._dtSource = source;
    };

    Scene_DTSaveImport.prototype.create = function () {
        Scene_Save.prototype.create.call(this);
        var header = this._dtHeader;
        if (header && header._info) {
            header._info.tag = 'D-TERMINAL · IMPORTAR';
            header._info.title = _commandName;
            if (_commandIcon) header._info.icon = _commandIcon;
            header.refresh();
        }
        this.limitDTImportActions();
        this._dtResult = new Window_DTImportResult();
        this._dtResult.setHandler('play', this.onDTImportPlay.bind(this));
        this._dtResult.setHandler('title', this.popScene.bind(this));
        this._dtResult.setHandler('cancel', this.popScene.bind(this));
        this.addWindow(this._dtResult);
    };

    // So "Gravar aqui" no popup do arquivo.
    Scene_DTSaveImport.prototype.limitDTImportActions = function () {
        var win = this._actionWindow;
        var baseMake = win.makeCommandList;
        win.makeCommandList = function () {
            baseMake.call(this);
            this._list = this._list.filter(function (command) {
                return command.symbol === 'save';
            });
            this._list.forEach(function (command) {
                command.name = 'Gravar aqui';
                command.enabled = true;
            });
        };
        win.refresh();
        win.height = win.windowHeight();
        win.refresh();
    };

    // O YEP abre o popup no item 1 no modo salvar; aqui so existe o 0.
    Scene_DTSaveImport.prototype.onSavefileOk = function () {
        Scene_Save.prototype.onSavefileOk.call(this);
        this._actionWindow.select(0);
    };

    Scene_DTSaveImport.prototype.start = function () {
        Scene_Save.prototype.start.call(this);
        try {
            this._dtSource.info = makeImportInfo();
        } catch (e) {
            console.error('DT_SaveImport: erro ao montar o resumo do arquivo.', e);
            this._dtSource.info = null;
        }
    };

    // Comeca no primeiro espaco vazio.
    Scene_DTSaveImport.prototype.firstSavefileIndex = function () {
        var infos = DataManager.loadGlobalInfo() || [];
        for (var id = 1; id <= DataManager.maxSavefiles(); id++) {
            if (!infos[id]) return id - 1;
        }
        return Scene_Save.prototype.firstSavefileIndex.call(this);
    };

    Scene_DTSaveImport.prototype.dtHeaderSubtitle = function () {
        if (this._dtResult && this._dtResult.active) return 'Save importado para o arquivo ' + this.savefileId();
        return 'Escolha onde gravar ' + this._dtSource.name;
    };

    Scene_DTSaveImport.prototype.dtHintText = function () {
        if (this._dtResult && this._dtResult.active) return 'Esq. / Dir.: escolher      Confirmar: OK';
        return Scene_Save.prototype.dtHintText.call(this);
    };

    Scene_DTSaveImport.prototype.performActionSave = function () {
        if (writeImported(this.savefileId(), this._dtSource)) {
            this.onSaveSuccess();
        } else {
            this.onSaveFailure();
        }
    };

    Scene_DTSaveImport.prototype.onSaveSuccess = function () {
        SoundManager.playSave();
        var id = this.savefileId();
        this._listWindow.refresh();
        this._actionWindow._currentFile = id - 1;
        this._infoWindow._currentFile = id - 1;
        this._actionWindow.deselect();
        this._actionWindow.deactivate();
        this._actionWindow.close();
        this._listWindow.deactivate();
        var count = this._dtSource.report ? this._dtSource.report.changeCount() : 0;
        this._dtResult.setData({
            tag: 'ARQUIVO ' + (id < 10 ? '0' + id : id) + '  ·  IMPORTADO',
            title: count > 0 ? 'Save importado e atualizado' : 'Save importado',
            subtitle: this._dtSource.name,
            lines: reportLines(this._dtSource.report),
            commands: [{ name: 'Jogar agora', symbol: 'play' }, { name: 'Voltar ao título', symbol: 'title' }]
        });
        this._dtResult.open();
        this._dtResult.activate();
    };

    Scene_DTSaveImport.prototype.onDTImportPlay = function () {
        this._dtResult.deactivate();
        this._dtResult.hide();
        _suppressToast = true;
        this.performActionLoad();
    };

    Scene_DTSaveImport.prototype.onLoadFailure = function () {
        _suppressToast = false;
        SoundManager.playBuzzer();
        this._dtResult.show();
        this._dtResult.activate();
    };

    //=========================================================================
    // Tela de titulo
    //=========================================================================

    if (window.DT_TitleScreen) {
        var title = window.DT_TitleScreen;
        if (title.commandIcons && title.commandIcons.dtImport === undefined) title.commandIcons.dtImport = String(_commandIcon);
        if (title.commandDescriptions && title.commandDescriptions.dtImport === undefined) {
            title.commandDescriptions.dtImport = Utils.isNwjs() ? _commandDescription : 'Disponível só na versão para PC.';
        }
        if (title.quickReturnScenes) title.quickReturnScenes.push(Scene_DTSaveImport);
    }

    var _Window_TitleCommand_makeCommandList = Window_TitleCommand.prototype.makeCommandList;
    Window_TitleCommand.prototype.makeCommandList = function () {
        _Window_TitleCommand_makeCommandList.call(this);
        var index = this.findSymbol('continue');
        var command = { name: _commandName, symbol: 'dtImport', enabled: !!_fs, ext: null };
        this._list.splice(index >= 0 ? index + 1 : this._list.length, 0, command);
    };

    var _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function () {
        _Scene_Title_createCommandWindow.call(this);
        this._commandWindow.setHandler('dtImport', this.commandDTImport.bind(this));
        this._dtImportPopup = new Window_DTImportResult();
        this._dtImportPopup.setHandler('ok', this.closeDTImportPopup.bind(this));
        this._dtImportPopup.setHandler('cancel', this.closeDTImportPopup.bind(this));
        this.addWindow(this._dtImportPopup);
    };

    Scene_Title.prototype.commandDTImport = function () {
        var scene = this;
        var win = this._commandWindow;
        win.deactivate();
        pickSaveFile(function (file) {
            if (SceneManager._scene !== scene) return;
            if (file) {
                scene.startDTImport(file);
            } else {
                win.activate();
            }
        });
    };

    // A tela de salvar (resumo, "EQUIPE ATUAL", YEP_SaveCore) le o nome do
    // mapa no $dataMap: ele carrega antes de a tela abrir.
    Scene_Title.prototype.startDTImport = function (file) {
        var source = readSaveFile(file);
        if (!source.error && !$dataMapInfos[$gameMap.mapId()]) {
            source.error = 'O mapa onde este save parou não existe mais nesta versão.';
        }
        if (source.error) {
            SoundManager.playBuzzer();
            this._commandWindow.deactivate();
            this.showDTImportError(source);
            return false;
        }
        // Tempo de jogo do save (o load faz o mesmo no onAfterLoad; o Novo
        // Jogo volta para 0).
        Graphics.frameCount = $gameSystem._framesOnSave || 0;
        DataManager.loadMapData($gameMap.mapId());
        this._commandWindow.deactivate();
        this._dtImportWaiting = source;
        return true;
    };

    var _Scene_Title_update = Scene_Title.prototype.update;
    Scene_Title.prototype.update = function () {
        _Scene_Title_update.call(this);
        var source = this._dtImportWaiting;
        if (!source || !DataManager.isMapLoaded()) return;
        this._dtImportWaiting = null;
        SceneManager.push(Scene_DTSaveImport);
        SceneManager.prepareNextScene(source);
    };

    Scene_Title.prototype.showDTImportError = function (source) {
        var popup = this._dtImportPopup;
        popup.setData({
            tag: 'IMPORTAR SAVE',
            title: 'Não deu para importar',
            subtitle: source.name,
            lines: [{ text: source.error, icon: 0 }],
            commands: [{ name: 'OK', symbol: 'ok' }],
            danger: true
        });
        popup.open();
        popup.activate();
    };

    Scene_Title.prototype.closeDTImportPopup = function () {
        this._dtImportPopup.deactivate();
        this._dtImportPopup.close();
        this._commandWindow.activate();
    };

    // Para conferir pelo console (F8).
    window.DTSaveImport = {
        version: SAVE_VERSION,
        lastReport: function () {
            return _lastReport ? _lastReport.list().map(function (line) {
                return line.text;
            }) : [];
        },
        // Na tela de titulo: abre a tela de importar sem o seletor.
        importFile: function (file) {
            var scene = SceneManager._scene;
            if (!(scene instanceof Scene_Title)) return 'Use na tela de título.';
            return scene.startDTImport(file);
        },
        protectedSkills: protectedSkills,
        Scene: Scene_DTSaveImport,
        Window_Result: Window_DTImportResult
    };
})();
