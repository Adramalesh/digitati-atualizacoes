//=============================================================================
// DT_UpdateSystem.js
//=============================================================================

/*:
 * @plugindesc v1.4 Updates, transferencias e melhorias de habilidade dos
 * Digimons, cadastrados no Gerenciador de Plugins + cena com cartoes.
 * @author Digimon Tactics
 *
 * @param Updates
 * @text Updates
 * @desc Lista de updates. Duplo clique numa linha vazia para criar um novo.
 * @type struct<Update>[]
 * @default []
 *
 * @param Transfers
 * @text Transferencias
 * @desc Heranca de habilidades na evolucao. Duplo clique numa linha vazia
 * para criar uma nova.
 * @type struct<Transfer>[]
 * @default []
 *
 * @param Upgrades
 * @text Melhorias
 * @desc Melhorias Lv1 -> Lv2 feitas em cenas da historia (DTUpgrade Run).
 * @type struct<Upgrade>[]
 * @default []
 *
 * @param Battle ID Variable
 * @text Variavel do ID da batalha
 * @desc Variavel lida pelo DTTransfer Check para achar a transferencia.
 * @type variable
 * @default 11
 *
 * @param Open SE
 * @text SE ao abrir
 * @desc Som tocado quando um update aparece.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Sound1
 *
 * @param Install SE
 * @text SE ao instalar
 * @desc Som tocado quando o update e instalado.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Sound1
 *
 * @param Upgrade SE
 * @text SE da melhoria
 * @desc Som tocado quando o banner de melhoria (DTUpgrade Run) aparece.
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Item3
 *
 * @help
 * Coloque ABAIXO de YEP_MessageCore (as descricoes usam quebra automatica).
 *
 * ---------------------------------------------------------------------------
 * Como criar um update novo
 * ---------------------------------------------------------------------------
 * 1. Crie as duas skills no Banco de Dados (nome e icone podem vir delas).
 * 2. Ferramentas > Gerenciador de Plugins > DT_UpdateSystem > Updates.
 * 3. Duplo clique na primeira linha vazia e preencha:
 *      Label ......... nome para voce achar na lista (ex.: Koemon v1.0)
 *      Ator / Nivel .. o update aparece quando o ator atinge o nivel
 *      Versao ........ texto do selo (ex.: 2.0)
 *      Done Switch ... deixe 0: o plugin lembra sozinho que o update foi feito
 *      Opcao A / B ... skill, descricao e (opcional) switch da escolha
 * 4. Salve o projeto. Pronto: o update aparece apos a proxima vitoria.
 *
 * Na Descricao, escreva normalmente: Enter quebra a linha, linhas longas
 * quebram sozinhas, e \C[n], \I[n] etc. funcionam.
 *
 * Use "Switch" da opcao somente se algum evento/skill precisar saber qual
 * opcao foi escolhida (ex.: CEs de skill que checam a switch 83).
 *
 * ---------------------------------------------------------------------------
 * Como criar uma transferencia de habilidade (evolucao)
 * ---------------------------------------------------------------------------
 * Gerenciador de Plugins > DT_UpdateSystem > Transferencias > nova linha:
 *   Label ........................ ex.: Koemon > Hanumon
 *   Forma anterior / Nova forma .. quem passa as skills / quem aprende
 *   Quantidade de skills a escolher  quantos cartoes o jogador escolhe (1-3)
 *   ID da batalha ................ se preenchido, o "DTTransfer Check" (CE 38)
 *                                  abre esta transferencia nessa batalha
 *   Opcoes ....................... um cartao por skill (2 ou 3). Cada cartao
 *                                  mostra o nivel de maestria atual da skill.
 *       Visivel se a forma anterior conhece a skill X / se a switch Y estiver ON
 *       Copiar maestria: a nova forma recebe o nivel e os usos da skill
 *       (deixe a variavel do nivel em 0 para ler o nivel real da forma anterior)
 *   Regras ....................... aplicadas UMA vez, depois das escolhas:
 *       passivas herdadas ("se switch 83 ON -> aprende 20"),
 *       aprendizado automatico ("se a forma anterior conhece 57 -> aprende 57"),
 *       melhorias Lv1 -> Lv2 ("se switch 1111 ON -> esquece 85, aprende 335,
 *       desliga 1111, liga 1127, copia maestria 85 -> 335").
 *   Herdar tudo da forma anterior  (recomendado em evolucoes novas) a nova
 *       forma aprende sozinha tudo o que a forma anterior recebeu nas
 *       transferencias anteriores da linha e que ainda conhece. Dispensa uma
 *       regra "se a forma anterior conhece X" por skill.
 *
 * ---------------------------------------------------------------------------
 * Como criar uma melhoria (cena da historia)
 * ---------------------------------------------------------------------------
 * Gerenciador de Plugins > DT_UpdateSystem > Melhorias > nova linha:
 *   Label ............ ex.: Cheiro de Medo Lv2 (usado no comando)
 *   Ator ............. quem melhora
 *   Se a switch ON ... switch da versao Lv1 (ex.: 1101)
 *   Se a switch OFF .. opcional, impede repetir (ex.: 1202 no Pulo do Macaco)
 *   Esquece / Aprende  skill Lv1 / skill Lv2
 *   Desliga / Liga ... switch Lv1 / switch Lv2
 *   Mensagem ......... o que mudou (aparece no banner)
 * Na cena, no ponto da melhoria, use:  DTUpgrade Run Cheiro de Medo Lv2
 * Se as condicoes nao forem verdadeiras, o comando nao faz nada.
 * Lembre de criar na transferencia seguinte uma regra que herde a Lv2.
 *
 * ---------------------------------------------------------------------------
 * Comandos de plugin
 * ---------------------------------------------------------------------------
 *   DTUpdate Check              Mostra os updates pendentes (nivel atingido e
 *                               ainda nao feitos), um apos o outro.
 *   DTUpdate Show Koemon v1.0   Mostra um update pelo Label (teste), ignorando
 *                               nivel e se ja foi feito.
 *   DTTransfer Check            Abre a transferencia cujo ID da batalha e o
 *                               valor atual da variavel do ID da batalha.
 *   DTTransfer Run Koemon > Hanumon    Abre a transferencia pelo Label (use em
 *                               cutscenes de evolucao). Nao repete.
 *   DTTransfer Show Koemon > Hanumon   Igual ao Run, mas repete (teste).
 *   DTUpgrade Run Cheiro de Medo Lv2   Aplica a melhoria (se as condicoes
 *                               forem verdadeiras) e mostra o banner.
 *
 * Script: DT_UpdateSystem.check()  /  DT_UpdateSystem.pending()
 */
/*~struct~Update:
 * @param Label
 * @text Label
 * @desc Nome para identificar o update na lista (ex.: Koemon v1.0).
 * @default Novo update
 *
 * @param Actor
 * @text Ator
 * @desc Digimon que recebe o update.
 * @type actor
 * @default 0
 *
 * @param Level
 * @text Nivel
 * @desc Nivel minimo do ator para o update aparecer.
 * @type number
 * @min 1
 * @default 10
 *
 * @param Version
 * @text Versao
 * @desc Texto do selo de versao (ex.: 1.0, 2.0).
 * @default 1.0
 *
 * @param Done Switch
 * @text Switch "feito"
 * @desc Ligada quando o update e instalado. 0 = automatico (o plugin guarda
 * no save). Os updates antigos usam switches proprias.
 * @type switch
 * @default 0
 *
 * @param Migrate If Learned
 * @text Pular se ja aprendeu
 * @desc Se o ator ja tiver uma das skills (save antigo), marca como feito.
 * @type boolean
 * @on Sim
 * @off Nao
 * @default false
 *
 * @param Option A
 * @text Opcao A
 * @desc Cartao da esquerda.
 * @type struct<Option>
 * @default {"Skill":"0","Name":"","Icon":"0","Switch":"0","Description":"\"\"","Change Class":"0","Keep EXP":"true","Extra Switches":"[]","Common Event":"0"}
 *
 * @param Option B
 * @text Opcao B
 * @desc Cartao da direita.
 * @type struct<Option>
 * @default {"Skill":"0","Name":"","Icon":"0","Switch":"0","Description":"\"\"","Change Class":"0","Keep EXP":"true","Extra Switches":"[]","Common Event":"0"}
 */
/*~struct~Option:
 * @param Skill
 * @text Skill
 * @desc Skill aprendida ao escolher esta opcao.
 * @type skill
 * @default 0
 *
 * @param Name
 * @text Nome no cartao
 * @desc Vazio = usa o nome da skill.
 * @default
 *
 * @param Icon
 * @text Icone
 * @desc Indice do icone. 0 = usa o icone da skill.
 * @type number
 * @default 0
 *
 * @param Switch
 * @text Switch da escolha
 * @desc Ligada se esta opcao for escolhida. 0 = nenhuma.
 * @type switch
 * @default 0
 *
 * @param Description
 * @text Descricao
 * @desc Texto do cartao. Enter quebra linha; \C[n] muda a cor.
 * @type note
 * @default ""
 *
 * @param Change Class
 * @text Trocar classe
 * @desc Classe nova do ator ao escolher. 0 = nao troca.
 * @type class
 * @default 0
 *
 * @param Keep EXP
 * @text Manter EXP na troca
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param Extra Switches
 * @text Switches extras
 * @desc Outras switches ligadas ao escolher esta opcao.
 * @type switch[]
 * @default []
 *
 * @param Common Event
 * @text Evento comum extra
 * @desc Executado ao voltar para o mapa. 0 = nenhum.
 * @type common_event
 * @default 0
 */
/*~struct~Transfer:
 * @param Label
 * @text Label
 * @desc Nome da transferencia (ex.: Koemon > Hanumon). Usado no DTTransfer Run.
 * @default Nova transferencia
 *
 * @param From Actor
 * @text Forma anterior
 * @desc Digimon que passa as skills (retrato da esquerda).
 * @type actor
 * @default 0
 *
 * @param To Actor
 * @text Nova forma
 * @desc Digimon que aprende as skills (retrato da direita).
 * @type actor
 * @default 0
 *
 * @param Picks
 * @text Quantidade de skills a escolher
 * @desc Quantas skills o jogador escolhe e transfere.
 * @type number
 * @min 1
 * @max 3
 * @default 1
 *
 * @param Battle ID
 * @text ID da batalha
 * @desc Valor da variavel do ID da batalha que abre esta transferencia no
 * DTTransfer Check. 0 = so pelo DTTransfer Run.
 * @type number
 * @default 0
 *
 * @param Counter Variable
 * @text Variavel contadora
 * @desc Recebe a quantidade de skills escolhidas ao terminar. 0 = nenhuma.
 * @type variable
 * @default 0
 *
 * @param Reward Item
 * @text Item de recompensa
 * @desc Item entregue ao terminar. 0 = nenhum.
 * @type item
 * @default 0
 *
 * @param Options
 * @text Opcoes (cartoes)
 * @desc Skills que podem ser escolhidas (2 ou 3).
 * @type struct<TransferOption>[]
 * @default []
 *
 * @param Rules
 * @text Regras (herancas e melhorias)
 * @desc Aplicadas uma vez, em ordem, depois das escolhas.
 * @type struct<TransferRule>[]
 * @default []
 *
 * @param Inherit All
 * @text Herdar tudo da forma anterior
 * @desc A nova forma aprende tudo o que a forma anterior recebeu nas
 * transferencias anteriores da linha (opcoes e regras), sem regra por skill.
 * @type boolean
 * @on Sim
 * @off Nao
 * @default false
 *
 * @param Inherit Mastery
 * @text Herdar tudo: copiar maestria
 * @desc Com "Herdar tudo", copia tambem o nivel e os usos de maestria reais
 * da forma anterior para cada skill herdada.
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 */
/*~struct~TransferOption:
 * @param Skill
 * @text Skill
 * @desc Skill que a nova forma aprende ao escolher este cartao.
 * @type skill
 * @default 0
 *
 * @param Name
 * @text Nome no cartao
 * @desc Vazio = usa o nome da skill.
 * @default
 *
 * @param Icon
 * @text Icone
 * @desc Indice do icone. 0 = usa o icone da skill.
 * @type number
 * @default 0
 *
 * @param Description
 * @text Descricao
 * @desc Texto do cartao. Enter quebra linha; \C[n] muda a cor; \V[n] mostra
 * variavel.
 * @type note
 * @default ""
 *
 * @param Visible If Learned
 * @text Visivel se a forma anterior conhece
 * @desc O cartao so aparece se a forma anterior tiver esta skill.
 * 0 = sem condicao.
 * @type skill
 * @default 0
 *
 * @param Visible Switch
 * @text Visivel se a switch estiver ON
 * @desc Alternativa por switch (basta uma das duas condicoes). 0 = nenhuma.
 * @type switch
 * @default 0
 *
 * @param Chosen Switch
 * @text Switch da escolha
 * @desc Ligada se este cartao for escolhido. 0 = nenhuma.
 * @type switch
 * @default 0
 *
 * @param Copy Mastery
 * @text Copiar maestria
 * @desc A nova forma recebe o nivel e os usos de maestria desta skill.
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param Mastery Variable
 * @text Variavel do nivel de maestria
 * @desc Variavel com o nivel da skill (mostrado no cartao e copiado).
 * 0 = nivel real da forma anterior.
 * @type variable
 * @default 0
 */
/*~struct~TransferRule:
 * @param Note
 * @text Descricao da regra
 * @desc So para identificar (ex.: Intercept Bomb -> Intercept Bomb+).
 * @default
 *
 * @param If Switch
 * @text Se a switch estiver ON
 * @desc Condicao. 0 = ignora.
 * @type switch
 * @default 0
 *
 * @param If From Learned
 * @text Se a forma anterior conhece
 * @desc Condicao. 0 = ignora.
 * @type skill
 * @default 0
 *
 * @param Learn Skill
 * @text Aprende
 * @desc Skill que a nova forma aprende. 0 = nenhuma.
 * @type skill
 * @default 0
 *
 * @param Forget Skill
 * @text Esquece
 * @desc Skill que a nova forma esquece (ex.: versao Lv1). 0 = nenhuma.
 * @type skill
 * @default 0
 *
 * @param Mastery From Skill
 * @text Maestria: copiar da skill
 * @desc Skill da forma anterior cuja maestria sera copiada. 0 = nao copia.
 * @type skill
 * @default 0
 *
 * @param Mastery To Skill
 * @text Maestria: para a skill
 * @desc Skill da nova forma que recebe a maestria. 0 = a mesma skill.
 * @type skill
 * @default 0
 *
 * @param Mastery Variable
 * @text Maestria: variavel do nivel
 * @desc Variavel com o nivel. 0 = nivel real da forma anterior.
 * @type variable
 * @default 0
 *
 * @param Switch ON
 * @text Liga a switch
 * @type switch
 * @default 0
 *
 * @param Switch OFF
 * @text Desliga a switch
 * @type switch
 * @default 0
 *
 * @param Change Class
 * @text Trocar classe
 * @desc Nova classe da nova forma. 0 = nao troca.
 * @type class
 * @default 0
 *
 * @param Keep EXP
 * @text Manter EXP na troca
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param Message
 * @text Mensagem no resumo
 * @desc Texto mostrado no resumo final (ex.: o que a melhoria mudou).
 * @type note
 * @default ""
 */
/*~struct~Upgrade:
 * @param Label
 * @text Label
 * @desc Nome da melhoria (ex.: Cheiro de Medo Lv2). Usado no DTUpgrade Run.
 * @default Nova melhoria
 *
 * @param Actor
 * @text Ator
 * @desc Digimon que melhora a habilidade.
 * @type actor
 * @default 0
 *
 * @param If Switch
 * @text Se a switch estiver ON
 * @desc Condicao (normalmente a switch da versao Lv1). 0 = ignora.
 * @type switch
 * @default 0
 *
 * @param Unless Switch
 * @text Se a switch estiver OFF
 * @desc Condicao extra para nao repetir. 0 = ignora.
 * @type switch
 * @default 0
 *
 * @param Forget Skill
 * @text Esquece
 * @desc Skill Lv1. 0 = nenhuma.
 * @type skill
 * @default 0
 *
 * @param Learn Skill
 * @text Aprende
 * @desc Skill Lv2. 0 = nenhuma.
 * @type skill
 * @default 0
 *
 * @param Switch OFF
 * @text Desliga a switch
 * @type switch
 * @default 0
 *
 * @param Switch ON
 * @text Liga a switch
 * @type switch
 * @default 0
 *
 * @param Change Class
 * @text Trocar classe
 * @desc Nova classe do ator. 0 = nao troca.
 * @type class
 * @default 0
 *
 * @param Keep EXP
 * @text Manter EXP na troca
 * @type boolean
 * @on Sim
 * @off Nao
 * @default true
 *
 * @param Message
 * @text Mensagem
 * @desc O que a melhoria mudou (aparece no banner).
 * @type note
 * @default ""
 */

var DT_UpdateSystem = DT_UpdateSystem || {};

(function() {
    'use strict';

    var params = PluginManager.parameters('DT_UpdateSystem');
    var OPEN_SE = String(params['Open SE'] || 'Sound1');
    var INSTALL_SE = String(params['Install SE'] || 'Sound1');
    var UPGRADE_SE = String(params['Upgrade SE'] || 'Item3');

    var ACCENT = '#4fd8ff';
    var ACCENT_SOFT = 'rgba(79, 216, 255, 0.35)';
    var PANEL_BG = 'rgba(8, 16, 34, 0.88)';
    var CARD_BG = 'rgba(12, 22, 44, 0.92)';
    var MUTED = '#9fb3c8';

    //=========================================================================
    // Leitura dos parametros
    //=========================================================================
    function parseJson(text, fallback) {
        if (text === undefined || text === null || text === '') return fallback;
        try {
            return JSON.parse(text);
        } catch (e) {
            return fallback;
        }
    }

    function parseOption(raw) {
        var o = parseJson(raw, null);
        if (!o) return null;
        var desc = String(parseJson(o['Description'], '') || '');
        var classId = Number(o['Change Class'] || 0);
        return {
            skill: Number(o['Skill'] || 0),
            name: String(o['Name'] || ''),
            icon: Number(o['Icon'] || 0),
            switch: Number(o['Switch'] || 0),
            // Enter no editor = quebra de linha; o resto quebra sozinho (<WordWrap>).
            desc: desc.replace(/\r?\n/g, '<br>'),
            changeClass: classId > 0 ? [classId, o['Keep EXP'] !== 'false'] : null,
            extraSwitches: parseJson(o['Extra Switches'], []).map(Number).filter(Boolean),
            commonEvent: Number(o['Common Event'] || 0)
        };
    }

    function parseUpdates(raw) {
        var list = [];
        parseJson(raw, []).forEach(function(text, i) {
            var u = parseJson(text, null);
            if (!u) return;
            var update = {
                id: String(u['Label'] || 'Update ' + (i + 1)),
                actor: Number(u['Actor'] || 0),
                level: Number(u['Level'] || 1),
                version: String(u['Version'] || '1.0'),
                doneSwitch: Number(u['Done Switch'] || 0),
                migrateIfLearned: u['Migrate If Learned'] === 'true',
                options: [parseOption(u['Option A']), parseOption(u['Option B'])]
            };
            var valid = update.actor > 0 && update.options.every(function(o) {
                return o && o.skill > 0;
            });
            if (!valid) {
                console.warn('DT_UpdateSystem: "' + update.id + '" ignorado (falta ator ou skill).');
                return;
            }
            list.push(update);
        });
        return list;
    }

    var UPDATES = parseUpdates(params['Updates']);
    DT_UpdateSystem.UPDATES = UPDATES;

    function num(value) {
        return Number(value || 0);
    }

    function parseTransferOption(raw) {
        var o = parseJson(raw, null);
        if (!o) return null;
        var desc = String(parseJson(o['Description'], '') || '');
        return {
            skill: num(o['Skill']),
            name: String(o['Name'] || ''),
            icon: num(o['Icon']),
            desc: desc.replace(/\r?\n/g, '<br>'),
            visibleIfLearned: num(o['Visible If Learned']),
            visibleSwitch: num(o['Visible Switch']),
            chosenSwitch: num(o['Chosen Switch']),
            copyMastery: o['Copy Mastery'] !== 'false',
            masteryVariable: num(o['Mastery Variable'])
        };
    }

    function parseTransferRule(raw) {
        var r = parseJson(raw, null);
        if (!r) return null;
        return {
            note: String(r['Note'] || ''),
            ifSwitch: num(r['If Switch']),
            ifFromLearned: num(r['If From Learned']),
            learnSkill: num(r['Learn Skill']),
            forgetSkill: num(r['Forget Skill']),
            masteryFrom: num(r['Mastery From Skill']),
            masteryTo: num(r['Mastery To Skill']),
            masteryVariable: num(r['Mastery Variable']),
            switchOn: num(r['Switch ON']),
            switchOff: num(r['Switch OFF']),
            changeClass: num(r['Change Class']),
            keepExp: r['Keep EXP'] !== 'false',
            message: String(parseJson(r['Message'], '') || '').replace(/\r?\n/g, '<br>')
        };
    }

    function parseTransfers(raw) {
        var list = [];
        parseJson(raw, []).forEach(function(text, i) {
            var t = parseJson(text, null);
            if (!t) return;
            var transfer = {
                kind: 'transfer',
                id: String(t['Label'] || 'Transferencia ' + (i + 1)),
                from: num(t['From Actor']),
                to: num(t['To Actor']),
                picks: Math.max(1, num(t['Picks']) || 1),
                battleId: num(t['Battle ID']),
                counterVariable: num(t['Counter Variable']),
                rewardItem: num(t['Reward Item']),
                options: parseJson(t['Options'], []).map(parseTransferOption).filter(function(o) {
                    return o && o.skill > 0;
                }),
                rules: parseJson(t['Rules'], []).map(parseTransferRule).filter(Boolean),
                inheritAll: t['Inherit All'] === 'true',
                inheritMastery: t['Inherit Mastery'] !== 'false'
            };
            if (!transfer.from || !transfer.to || transfer.options.length === 0) {
                console.warn('DT_UpdateSystem: transferencia "' + transfer.id +
                             '" ignorada (falta ator ou opcoes).');
                return;
            }
            list.push(transfer);
        });
        return list;
    }

    function parseUpgrades(raw) {
        var list = [];
        parseJson(raw, []).forEach(function(text, i) {
            var u = parseJson(text, null);
            if (!u) return;
            var upgrade = {
                kind: 'upgrade',
                id: String(u['Label'] || 'Melhoria ' + (i + 1)),
                actor: num(u['Actor']),
                ifSwitch: num(u['If Switch']),
                unlessSwitch: num(u['Unless Switch']),
                forgetSkill: num(u['Forget Skill']),
                learnSkill: num(u['Learn Skill']),
                switchOff: num(u['Switch OFF']),
                switchOn: num(u['Switch ON']),
                changeClass: num(u['Change Class']),
                keepExp: u['Keep EXP'] !== 'false',
                message: String(parseJson(u['Message'], '') || '').replace(/\r?\n/g, '<br>')
            };
            if (!upgrade.actor) {
                console.warn('DT_UpdateSystem: melhoria "' + upgrade.id + '" ignorada (falta ator).');
                return;
            }
            list.push(upgrade);
        });
        return list;
    }

    var TRANSFERS = parseTransfers(params['Transfers']);
    var UPGRADES = parseUpgrades(params['Upgrades']);
    DT_UpdateSystem.UPGRADES = UPGRADES;
    var BATTLE_ID_VARIABLE = num(params['Battle ID Variable']) || 11;
    DT_UpdateSystem.TRANSFERS = TRANSFERS;

    //=========================================================================
    // Logica
    //=========================================================================
    function findUpdate(id) {
        for (var i = 0; i < UPDATES.length; i++) {
            if (UPDATES[i].id === id) return UPDATES[i];
        }
        return null;
    }

    function actorOf(update) {
        return $dataActors[update.actor] ? $gameActors.actor(update.actor) : null;
    }

    function doneKey(update) {
        return update.actor + ':' + update.version;
    }

    function isDone(update) {
        if (update.doneSwitch > 0) return $gameSwitches.value(update.doneSwitch);
        var done = $gameSystem._dtUpdatesDone;
        return !!(done && done[doneKey(update)]);
    }

    function markDone(update) {
        if (update.doneSwitch > 0) {
            $gameSwitches.setValue(update.doneSwitch, true);
        } else {
            $gameSystem._dtUpdatesDone = $gameSystem._dtUpdatesDone || {};
            $gameSystem._dtUpdatesDone[doneKey(update)] = true;
        }
    }

    function optionName(option) {
        var skill = $dataSkills[option.skill];
        return option.name || (skill ? skill.name : '');
    }

    function optionIcon(option) {
        var skill = $dataSkills[option.skill];
        return option.icon || (skill ? skill.iconIndex : 0);
    }

    function applyMigration(update, actor) {
        if (!update.migrateIfLearned) return;
        for (var i = 0; i < update.options.length; i++) {
            if (actor.isLearnedSkill(update.options[i].skill)) {
                markDone(update);
                return;
            }
        }
    }

    DT_UpdateSystem.pending = function() {
        var list = [];
        UPDATES.forEach(function(update) {
            var actor = actorOf(update);
            if (!actor) return;
            applyMigration(update, actor);
            if (isDone(update)) return;
            if (actor.level < update.level) return;
            list.push(update);
        });
        return list;
    };

    DT_UpdateSystem.open = function(list) {
        if (!list || list.length === 0) return false;
        SceneManager.push(Scene_DigimonUpdate);
        SceneManager.prepareNextScene(list);
        return true;
    };

    DT_UpdateSystem.check = function() {
        return DT_UpdateSystem.open(DT_UpdateSystem.pending());
    };

    DT_UpdateSystem.install = function(update, option) {
        var actor = actorOf(update);
        if (!actor) return;
        actor.learnSkill(option.skill);
        if (option.changeClass) {
            actor.changeClass(option.changeClass[0], !!option.changeClass[1]);
        }
        if (option.switch > 0) $gameSwitches.setValue(option.switch, true);
        option.extraSwitches.forEach(function(id) {
            $gameSwitches.setValue(id, true);
        });
        markDone(update);
        if (option.commonEvent) $gameTemp.reserveCommonEvent(option.commonEvent);
    };

    //-------------------------------------------------------------------------
    // Transferencias
    //-------------------------------------------------------------------------
    function isTransfer(entry) {
        return entry.kind === 'transfer';
    }

    function findTransfer(id) {
        for (var i = 0; i < TRANSFERS.length; i++) {
            if (TRANSFERS[i].id === id) return TRANSFERS[i];
        }
        return null;
    }

    function fromActor(transfer) {
        return $dataActors[transfer.from] ? $gameActors.actor(transfer.from) : null;
    }

    function toActor(transfer) {
        return $dataActors[transfer.to] ? $gameActors.actor(transfer.to) : null;
    }

    function transferKey(transfer) {
        return transfer.from + '>' + transfer.to;
    }

    function isTransferDone(transfer) {
        var done = $gameSystem._dtTransfersDone;
        return !!(done && done[transferKey(transfer)]);
    }

    function isOptionVisible(transfer, option) {
        if (!option.visibleIfLearned && !option.visibleSwitch) return true;
        var from = fromActor(transfer);
        if (option.visibleIfLearned && from && from.hasSkill(option.visibleIfLearned)) return true;
        return option.visibleSwitch > 0 && $gameSwitches.value(option.visibleSwitch);
    }

    function hasMastery(actor) {
        return actor && typeof actor.setSkillMasteryLevel === 'function';
    }

    function masteryLevel(transfer, skillId, variableId) {
        if (variableId > 0) return $gameVariables.value(variableId);
        var from = fromActor(transfer);
        return hasMastery(from) ? from.skillMasteryLevel(skillId) : 0;
    }

    function copyMastery(transfer, fromSkill, toSkill, variableId) {
        var from = fromActor(transfer);
        var to = toActor(transfer);
        if (!hasMastery(from) || !hasMastery(to) || !$dataSkills[toSkill]) return;
        to.setSkillMasteryLevel(toSkill, masteryLevel(transfer, fromSkill, variableId));
        to.setSkillMasteryUses(toSkill, from.skillMasteryUses(fromSkill));
    }

    function ruleApplies(transfer, rule) {
        if (rule.ifSwitch > 0 && !$gameSwitches.value(rule.ifSwitch)) return false;
        if (rule.ifFromLearned > 0) {
            var from = fromActor(transfer);
            if (!from || !from.hasSkill(rule.ifFromLearned)) return false;
        }
        return true;
    }

    DT_UpdateSystem.visibleOptions = function(transfer) {
        return transfer.options.filter(function(option) {
            return isOptionVisible(transfer, option);
        });
    };

    DT_UpdateSystem.picksFor = function(transfer) {
        return Math.min(transfer.picks, DT_UpdateSystem.visibleOptions(transfer).length);
    };

    DT_UpdateSystem.optionMasteryLevel = function(transfer, option) {
        return masteryLevel(transfer, option.skill, option.masteryVariable);
    };

    // Skills que as transferencias anteriores da linha podem ter passado para
    // a forma anterior (opcoes + "Aprende" das regras + o "tudo" delas).
    function lineSkills(transfer, visited) {
        var skills = [];
        TRANSFERS.forEach(function(prev) {
            if (prev.to !== transfer.from || visited.indexOf(prev) >= 0) return;
            visited.push(prev);
            prev.options.forEach(function(o) { skills.push(o.skill); });
            prev.rules.forEach(function(r) { if (r.learnSkill > 0) skills.push(r.learnSkill); });
            if (prev.inheritAll) skills = skills.concat(lineSkills(prev, visited));
        });
        return skills;
    }

    // "Herdar tudo": o que a forma anterior recebeu na linha e ainda conhece.
    // Calculado pelo cadastro, entao funciona tambem em saves antigos.
    function inheritedSkills(transfer) {
        var from = fromActor(transfer);
        if (!transfer.inheritAll || !from) return [];
        var result = [];
        lineSkills(transfer, []).forEach(function(skillId) {
            if (result.indexOf(skillId) < 0 && from.isLearnedSkill(skillId)) result.push(skillId);
        });
        return result;
    }

    // Regras sinteticas para as herdadas que a nova forma ainda nao conhece.
    function inheritedRules(transfer) {
        var to = toActor(transfer);
        return inheritedSkills(transfer).filter(function(skillId) {
            return !to || !to.isLearnedSkill(skillId);
        }).map(function(skillId) {
            return { note: 'Herdada', learnSkill: skillId, forgetSkill: 0, message: '' };
        });
    }

    DT_UpdateSystem.inheritedSkills = inheritedSkills;

    // Skills que as regras vao ensinar, calculadas antes de aplicar (preview).
    DT_UpdateSystem.rulePreview = function(transfer) {
        var list = inheritedRules(transfer);
        transfer.rules.forEach(function(rule) {
            if (rule.learnSkill > 0 && ruleApplies(transfer, rule)) list.push(rule);
        });
        return list;
    };

    DT_UpdateSystem.installTransferOption = function(transfer, option) {
        var to = toActor(transfer);
        if (!to) return;
        if (option.copyMastery) {
            copyMastery(transfer, option.skill, option.skill, option.masteryVariable);
        }
        to.learnSkill(option.skill);
        if (option.chosenSwitch > 0) $gameSwitches.setValue(option.chosenSwitch, true);
    };

    // Acoes comuns de regras de transferencia e melhorias.
    function applyActions(actor, rule) {
        if (rule.forgetSkill > 0) actor.forgetSkill(rule.forgetSkill);
        if (rule.learnSkill > 0) actor.learnSkill(rule.learnSkill);
        if (rule.switchOff > 0) $gameSwitches.setValue(rule.switchOff, false);
        if (rule.switchOn > 0) $gameSwitches.setValue(rule.switchOn, true);
        if (rule.changeClass > 0) actor.changeClass(rule.changeClass, rule.keepExp);
    }

    // Aplica as regras (uma vez, em ordem) e fecha a transferencia.
    // Retorna as regras que ensinaram alguma skill, para o resumo final.
    DT_UpdateSystem.finishTransfer = function(transfer, chosenCount) {
        var to = toActor(transfer);
        // "Herdar tudo" roda antes das regras, para as melhorias Lv1 -> Lv2
        // explicitas poderem esquecer/trocar depois.
        var learned = to ? inheritedRules(transfer) : [];
        learned.forEach(function(rule) {
            if (transfer.inheritMastery) copyMastery(transfer, rule.learnSkill, rule.learnSkill, 0);
            to.learnSkill(rule.learnSkill);
        });
        transfer.rules.forEach(function(rule) {
            if (!to || !ruleApplies(transfer, rule)) return;
            if (rule.masteryFrom > 0) {
                copyMastery(transfer, rule.masteryFrom, rule.masteryTo || rule.masteryFrom,
                            rule.masteryVariable);
            }
            applyActions(to, rule);
            if (rule.learnSkill > 0) learned.push(rule);
        });
        if (transfer.counterVariable > 0) {
            $gameVariables.setValue(transfer.counterVariable, chosenCount);
        }
        if (transfer.rewardItem > 0 && $dataItems[transfer.rewardItem]) {
            $gameParty.gainItem($dataItems[transfer.rewardItem], 1);
        }
        $gameSystem._dtTransfersDone = $gameSystem._dtTransfersDone || {};
        $gameSystem._dtTransfersDone[transferKey(transfer)] = true;
        return learned;
    };

    //-------------------------------------------------------------------------
    // Recuperacao da maestria em saves antigos (v1.4)
    //-------------------------------------------------------------------------
    // Ate a v1.3 algumas transferencias nao copiavam a maestria. A forma
    // anterior continua guardando o nivel e os usos no save; aqui a nova forma
    // sobe ate eles. Nunca diminui e roda uma unica vez por save.
    function masteryPairs(transfer) {
        var pairs = [];
        transfer.options.forEach(function(o) {
            if (o.copyMastery) pairs.push([o.skill, o.skill]);
        });
        transfer.rules.forEach(function(r) {
            if (r.masteryFrom > 0) pairs.push([r.masteryFrom, r.masteryTo || r.masteryFrom]);
        });
        if (transfer.inheritAll && transfer.inheritMastery) {
            lineSkills(transfer, []).forEach(function(id) { pairs.push([id, id]); });
        }
        return pairs;
    }

    function recoverPair(from, to, fromSkill, toSkill) {
        var skill = $dataSkills[toSkill];
        if (!skill || !$dataSkills[fromSkill] || !to.isLearnedSkill(toSkill)) return false;
        var level = Math.min(from.skillMasteryLevel(fromSkill), skill.masteryMaxLevel);
        var uses = from.skillMasteryUses(fromSkill);
        var current = to.skillMasteryLevel(toSkill);
        if (level < current || current >= skill.masteryMaxLevel) return false;
        if (level === current && uses <= to.skillMasteryUses(toSkill)) return false;
        to.setSkillMasteryLevel(toSkill, level);
        to.setSkillMasteryUses(toSkill, uses);
        return true;
    }

    DT_UpdateSystem.recoverMastery = function() {
        if ($gameSystem._dtMasteryRecovered) return 0;
        var count = 0;
        TRANSFERS.forEach(function(transfer) {
            // _data direto: nao cria atores que o save ainda nao tem.
            var from = $gameActors._data[transfer.from];
            var to = $gameActors._data[transfer.to];
            if (!hasMastery(from) || !hasMastery(to)) return;
            masteryPairs(transfer).forEach(function(pair) {
                if (recoverPair(from, to, pair[0], pair[1])) count++;
            });
        });
        $gameSystem._dtMasteryRecovered = true;
        return count;
    };

    var _DataManager_extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _DataManager_extractSaveContents.call(this, contents);
        try {
            DT_UpdateSystem.recoverMastery();
        } catch (e) {
            console.error('DT_UpdateSystem: erro ao recuperar a maestria.', e);
        }
    };

    //-------------------------------------------------------------------------
    // Melhorias (cenas da historia)
    //-------------------------------------------------------------------------
    function findUpgrade(id) {
        for (var i = 0; i < UPGRADES.length; i++) {
            if (UPGRADES[i].id === id) return UPGRADES[i];
        }
        return null;
    }

    function upgradeActor(upgrade) {
        return $dataActors[upgrade.actor] ? $gameActors.actor(upgrade.actor) : null;
    }

    DT_UpdateSystem.canUpgrade = function(upgrade) {
        if (!upgrade || !upgradeActor(upgrade)) return false;
        if (upgrade.ifSwitch > 0 && !$gameSwitches.value(upgrade.ifSwitch)) return false;
        if (upgrade.unlessSwitch > 0 && $gameSwitches.value(upgrade.unlessSwitch)) return false;
        return true;
    };

    // Aplica na hora (o estado nao depende da cena) e mostra o banner.
    DT_UpdateSystem.runUpgrade = function(upgrade) {
        if (!DT_UpdateSystem.canUpgrade(upgrade)) return false;
        applyActions(upgradeActor(upgrade), upgrade);
        return DT_UpdateSystem.open([upgrade]);
    };

    DT_UpdateSystem.runTransfer = function(transfer, force) {
        if (!transfer || !fromActor(transfer) || !toActor(transfer)) return false;
        if (!force && isTransferDone(transfer)) return false;
        return DT_UpdateSystem.open([transfer]);
    };

    DT_UpdateSystem.checkTransfer = function() {
        var battleId = $gameVariables.value(BATTLE_ID_VARIABLE);
        if (!battleId) return false;
        for (var i = 0; i < TRANSFERS.length; i++) {
            if (TRANSFERS[i].battleId === battleId) {
                return DT_UpdateSystem.runTransfer(TRANSFERS[i], false);
            }
        }
        return false;
    };

    var _pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _pluginCommand.call(this, command, args);
        var sub = String(args[0] || '').toLowerCase();
        var label = args.slice(1).join(' ');
        if (command === 'DTUpdate') {
            if (sub === 'check') {
                DT_UpdateSystem.check();
            } else if (sub === 'show') {
                var update = findUpdate(label);
                if (update) DT_UpdateSystem.open([update]);
            }
        } else if (command === 'DTTransfer') {
            if (sub === 'check') {
                DT_UpdateSystem.checkTransfer();
            } else if (sub === 'run' || sub === 'show') {
                var transfer = findTransfer(label);
                if (!transfer) console.warn('DT_UpdateSystem: transferencia "' + label + '" nao encontrada.');
                DT_UpdateSystem.runTransfer(transfer, sub === 'show');
            }
        } else if (command === 'DTUpgrade') {
            if (sub === 'run') {
                var upgrade = findUpgrade(label);
                if (!upgrade) console.warn('DT_UpdateSystem: melhoria "' + label + '" nao encontrada.');
                DT_UpdateSystem.runUpgrade(upgrade);
            }
        }
    };

    //=========================================================================
    // Helpers de desenho
    //=========================================================================
    function roundRectPath(ctx, x, y, w, h, r) {
        // Estilo Digivice (DT_DTerminal): cantos cortados no lugar das curvas.
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice()) {
            dtui.shapePath(ctx, x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
            return;
        }
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function fillRoundRect(bitmap, x, y, w, h, r, fill, stroke, lineWidth) {
        // No Digivice, o do DTUI tambem troca a cor do painel pela de tela.
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice() && dtui.fillRoundRect) {
            dtui.fillRoundRect(bitmap, x, y, w, h, r, fill, stroke, lineWidth);
            return;
        }
        var ctx = bitmap._context;
        ctx.save();
        roundRectPath(ctx, x, y, w, h, r);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth || 2;
            ctx.stroke();
        }
        ctx.restore();
        bitmap._setDirty();
    }

    function drawIconScaled(bitmap, iconIndex, x, y, size) {
        var iconSet = ImageManager.loadSystem('IconSet');
        var pw = Window_Base._iconWidth;
        var ph = Window_Base._iconHeight;
        var sx = iconIndex % 16 * pw;
        var sy = Math.floor(iconIndex / 16) * ph;
        bitmap.blt(iconSet, sx, sy, pw, ph, x, y, size, size);
    }

    //=========================================================================
    // Window_DTUpdatePanel — base transparente com fundo desenhado a mao
    //=========================================================================
    function Window_DTUpdatePanel() {
        this.initialize.apply(this, arguments);
    }

    Window_DTUpdatePanel.prototype = Object.create(Window_Base.prototype);
    Window_DTUpdatePanel.prototype.constructor = Window_DTUpdatePanel;

    Window_DTUpdatePanel.prototype.initialize = function(x, y, w, h) {
        Window_Base.prototype.initialize.call(this, x, y, w, h);
        this.opacity = 0;
    };

    Window_DTUpdatePanel.prototype.standardPadding = function() {
        return 8;
    };

    Window_DTUpdatePanel.prototype.drawPanel = function(fill, stroke) {
        var c = this.contents;
        fillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, fill, stroke, 2);
    };

    //=========================================================================
    // Window_DTUpdateHeader — retratos, titulo e barra de "download"
    //=========================================================================
    function Window_DTUpdateHeader() {
        this.initialize.apply(this, arguments);
    }

    Window_DTUpdateHeader.prototype = Object.create(Window_DTUpdatePanel.prototype);
    Window_DTUpdateHeader.prototype.constructor = Window_DTUpdateHeader;

    Window_DTUpdateHeader.BAR_Y = 100;

    Window_DTUpdateHeader.prototype.setup = function(entry, index, total, picks) {
        this._entry = entry;
        this._index = index;
        this._total = total;
        this._picks = picks;
        this._picked = 0;
        this._progress = 0;
        this._preview = isTransfer(entry) ? DT_UpdateSystem.rulePreview(entry) : [];
        this.refresh();
    };

    Window_DTUpdateHeader.prototype.setPicked = function(picked) {
        this._picked = picked;
        this.refresh();
    };

    Window_DTUpdateHeader.prototype.barX = function() {
        return isTransfer(this._entry) ? 292 : 152;
    };

    Window_DTUpdateHeader.prototype.drawPortrait = function(actor, x, y, size) {
        var c = this.contents;
        fillRoundRect(c, x - 2, y - 2, size + 4, size + 4, 12, 'rgba(79, 216, 255, 0.12)', ACCENT, 2);
        var face = ImageManager.loadFace(actor.faceName());
        var fw = Window_Base._faceWidth;
        var fh = Window_Base._faceHeight;
        var fi = actor.faceIndex();
        c.blt(face, fi % 4 * fw, Math.floor(fi / 4) * fh, fw, fh, x, y, size, size);
    };

    Window_DTUpdateHeader.prototype.drawArrow = function(x, y) {
        var ctx = this.contents._context;
        ctx.save();
        ctx.fillStyle = ACCENT;
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 16, y);
        ctx.lineTo(x, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        this.contents._setDirty();
    };

    Window_DTUpdateHeader.prototype.drawTag = function(text) {
        var c = this.contents;
        c.fontSize = 15;
        c.textColor = ACCENT;
        if (this._total > 1) text += '   ' + (this._index + 1) + ' / ' + this._total;
        c.drawText(text, this.barX(), 6, 440, 22);
    };

    Window_DTUpdateHeader.prototype.refresh = function() {
        var c = this.contents;
        c.clear();
        this.drawPanel(PANEL_BG, ACCENT_SOFT);
        if (isTransfer(this._entry)) {
            this.refreshTransfer();
        } else {
            this.refreshUpdate();
        }
        this.resetFontSettings();
        this.drawBar();
    };

    Window_DTUpdateHeader.prototype.refreshUpdate = function() {
        var c = this.contents;
        var update = this._entry;
        var actor = actorOf(update);
        var x = this.barX();
        this.drawPortrait(actor, 14, 12, 120);
        this.drawTag('UPDATE DISPONÍVEL');

        c.fontSize = 34;
        c.textColor = '#ffffff';
        c.drawText(actor.name(), x, 26, 420, 44);
        var nameW = c.measureTextWidth(actor.name());

        var badge = 'v' + update.version;
        c.fontSize = 18;
        var bw = c.measureTextWidth(badge) + 24;
        var bx = x + nameW + 14;
        fillRoundRect(c, bx, 36, bw, 26, 13, ACCENT, null);
        c.textColor = '#08111f';
        c.drawText(badge, bx, 36, bw, 26, 'center');

        c.fontSize = 17;
        c.textColor = MUTED;
        c.drawText('Escolha um dos updates abaixo:', x, 68, 420, 24);
    };

    Window_DTUpdateHeader.prototype.refreshTransfer = function() {
        var c = this.contents;
        var transfer = this._entry;
        var from = fromActor(transfer);
        var to = toActor(transfer);
        var x = this.barX();
        var w = c.width - x - 16;
        this.drawPortrait(from, 14, 16, 110);
        this.drawArrow(134, 71);
        this.drawPortrait(to, 158, 16, 110);
        this.drawTag('HERANÇA DE HABILIDADE');

        c.fontSize = 28;
        c.textColor = '#ffffff';
        c.drawText(from.name() + ' > ' + to.name(), x, 26, w, 40);

        var skills = this._picks === 1 ? '1 skill' : this._picks + ' skills';
        c.fontSize = 17;
        c.textColor = MUTED;
        c.drawText('Escolha ' + skills + ' para herdar', x, 66, w - 70, 24);
        if (this._picks > 1) {
            var badge = this._picked + ' / ' + this._picks;
            var bw = 60;
            fillRoundRect(c, x + w - bw, 66, bw, 24, 12, ACCENT, null);
            c.fontSize = 16;
            c.textColor = '#08111f';
            c.drawText(badge, x + w - bw, 66, bw, 24, 'center');
        }
    };

    Window_DTUpdateHeader.prototype.setProgress = function(rate) {
        rate = Math.min(1, rate);
        if (rate === this._progress) return;
        this._progress = rate;
        this.drawBar();
    };

    Window_DTUpdateHeader.prototype.drawBar = function() {
        var c = this.contents;
        var x = this.barX();
        var y = Window_DTUpdateHeader.BAR_Y;
        var w = c.width - x - 16;
        c.clearRect(x - 2, y - 2, w + 4, 36);
        if (this._progress >= 1 && this._preview.length > 0) {
            this.drawPreview(x, y, w);
            this.resetFontSettings();
            return;
        }
        var dtui = window.DTUI;
        if (dtui && dtui.isDigivice && dtui.isDigivice()) {
            // Estilo Digivice: barra em blocos.
            dtui.drawSegBar(c, x, y, w, 10, this._progress, '#2a7fff', ACCENT);
        } else {
            fillRoundRect(c, x, y, w, 10, 5, 'rgba(255, 255, 255, 0.12)', null);
            if (this._progress > 0) {
                var fillW = Math.max(10, Math.floor(w * this._progress));
                c.gradientFillRect(x + 2, y + 2, fillW - 4, 6, '#2a7fff', ACCENT);
            }
        }
        c.fontSize = 14;
        c.textColor = MUTED;
        var working = isTransfer(this._entry) ? 'Transferindo dados... ' : 'Recebendo pacote de dados... ';
        var label = this._progress < 1
            ? working + Math.floor(this._progress * 100) + '%'
            : 'Pacote recebido - pronto para instalar';
        c.drawText(label, x, y + 12, w, 18);
        this.resetFontSettings();
    };

    // "Tambem herdado:" + icones das skills que as regras vao ensinar.
    Window_DTUpdateHeader.prototype.drawPreview = function(x, y, w) {
        var c = this.contents;
        c.fontSize = 14;
        c.textColor = MUTED;
        var label = 'Também herdado:';
        c.drawText(label, x, y + 2, w, 24);
        var ix = x + c.measureTextWidth(label) + 10;
        this._preview.forEach(function(rule) {
            if (ix + 26 > x + w) return;
            var skill = $dataSkills[rule.learnSkill];
            if (skill) drawIconScaled(c, skill.iconIndex, ix, y + 1, 26);
            ix += 30;
        });
    };

    //=========================================================================
    // Window_DTUpdateCard — um cartao de opcao
    //=========================================================================
    function Window_DTUpdateCard() {
        this.initialize.apply(this, arguments);
    }

    Window_DTUpdateCard.prototype = Object.create(Window_DTUpdatePanel.prototype);
    Window_DTUpdateCard.prototype.constructor = Window_DTUpdateCard;

    Window_DTUpdateCard.prototype.initialize = function(cx, cy, w, h, label) {
        Window_DTUpdatePanel.prototype.initialize.call(this, 0, 0, w, h);
        this._label = label;
        this._chosen = false;
        this.pivot.x = w / 2;
        this.pivot.y = h / 2;
        this.x = cx;
        this.y = cy;
        this._baseY = cy;
        this._glow = new Sprite(new Bitmap(w, h));
        fillRoundRect(this._glow.bitmap, 6, 6, w - 12, h - 12, 16, null, ACCENT, 4);
        this._glow.opacity = 0;
        this.addChild(this._glow);
    };

    Window_DTUpdateCard.prototype.standardFontSize = function() {
        return this.width < 300 ? 17 : 18;
    };

    Window_DTUpdateCard.prototype.lineHeight = function() {
        return 25;
    };

    Window_DTUpdateCard.prototype.wordwrapWidth = function() {
        return this.contents.width - 14;
    };

    Window_DTUpdateCard.prototype.setup = function(option, entry) {
        this._option = option;
        this._entry = entry;
        this._chosen = false;
        this.refresh();
    };

    Window_DTUpdateCard.prototype.setChosen = function(chosen) {
        this._chosen = chosen;
        this.refresh();
    };

    Window_DTUpdateCard.prototype.isChosen = function() {
        return this._chosen;
    };

    Window_DTUpdateCard.prototype.refresh = function() {
        var c = this.contents;
        var option = this._option;
        var name = optionName(option);
        c.clear();
        this.drawPanel(CARD_BG, this._chosen ? ACCENT : 'rgba(255, 255, 255, 0.10)');

        if (this._chosen) {
            fillRoundRect(c, 10, 8, 92, 22, 11, ACCENT, null);
            c.fontSize = 13;
            c.textColor = '#08111f';
            c.drawText('HERDADA', 10, 8, 92, 22, 'center');
        } else {
            c.fontSize = 13;
            c.textColor = MUTED;
            c.drawText(this._label, 16, 8, 120, 22);
        }
        if (isTransfer(this._entry)) this.drawMasteryBadge();

        var size = 56;
        var ix = (c.width - size) / 2;
        fillRoundRect(c, ix - 8, 34, size + 16, size + 16, 16, 'rgba(79, 216, 255, 0.10)', ACCENT_SOFT, 2);
        drawIconScaled(c, optionIcon(option), ix, 42, size);

        c.fontSize = 23;
        c.textColor = '#ffffff';
        c.drawText(name, 8, 108, c.width - 16, 32, 'center');

        c.fillRect(24, 144, c.width - 48, 1, 'rgba(255, 255, 255, 0.18)');
        this.resetFontSettings();
        this.drawTextEx('<WordWrap>' + option.desc, 14, 152);
    };

    // Selo "Maestria Nv. X" no canto superior direito.
    Window_DTUpdateCard.prototype.drawMasteryBadge = function() {
        var c = this.contents;
        var level = DT_UpdateSystem.optionMasteryLevel(this._entry, this._option);
        var text = 'Maestria Nv. ' + level;
        c.fontSize = 14;
        var bw = c.measureTextWidth(text) + 20;
        var bx = c.width - bw - 10;
        fillRoundRect(c, bx, 8, bw, 22, 11, 'rgba(255, 196, 64, 0.18)', '#ffc440', 1.5);
        c.textColor = '#ffd77a';
        c.drawText(text, bx, 8, bw, 22, 'center');
    };

    Window_DTUpdateCard.prototype.hitTest = function(tx, ty) {
        var w = this.width * this.scale.x;
        var h = this.height * this.scale.y;
        return tx >= this.x - w / 2 && tx < this.x + w / 2 &&
               ty >= this.y - h / 2 && ty < this.y + h / 2;
    };

    //=========================================================================
    // Window_DTUpdateConfirm
    //=========================================================================
    function Window_DTUpdateConfirm() {
        this.initialize.apply(this, arguments);
    }

    Window_DTUpdateConfirm.prototype = Object.create(Window_Command.prototype);
    Window_DTUpdateConfirm.prototype.constructor = Window_DTUpdateConfirm;

    Window_DTUpdateConfirm.prototype.initialize = function() {
        this._okText = 'Instalar update';
        Window_Command.prototype.initialize.call(this, 0, 0);
        this.x = (Graphics.boxWidth - this.width) / 2;
        this.y = (Graphics.boxHeight - this.height) / 2 + 60;
        this.openness = 0;
        this.deactivate();
    };

    Window_DTUpdateConfirm.prototype.setOkText = function(text) {
        if (this._okText === text) return;
        this._okText = text;
        this.refresh();
    };

    Window_DTUpdateConfirm.prototype.windowWidth = function() {
        return 260;
    };

    Window_DTUpdateConfirm.prototype.makeCommandList = function() {
        this.addCommand(this._okText, 'ok');
        this.addCommand('Voltar', 'cancel');
    };

    Window_DTUpdateConfirm.prototype.itemTextAlign = function() {
        return 'center';
    };

    //=========================================================================
    // Window_DTUpdateResult — banner de confirmacao / resumo
    //=========================================================================
    function Window_DTUpdateResult() {
        this.initialize.apply(this, arguments);
    }

    Window_DTUpdateResult.prototype = Object.create(Window_DTUpdatePanel.prototype);
    Window_DTUpdateResult.prototype.constructor = Window_DTUpdateResult;

    Window_DTUpdateResult.WIDTH = 480;

    Window_DTUpdateResult.prototype.resize = function(height) {
        var w = Window_DTUpdateResult.WIDTH;
        this.move((Graphics.boxWidth - w) / 2, (Graphics.boxHeight - height) / 2, w, height);
        this.createContents();
    };

    Window_DTUpdateResult.prototype.drawTitle = function(title, subtitle) {
        var c = this.contents;
        this.drawPanel(PANEL_BG, ACCENT);
        c.fontSize = 30;
        c.textColor = ACCENT;
        c.drawText(title, 0, 14, c.width, 38, 'center');
        c.fontSize = 18;
        c.textColor = MUTED;
        c.drawText(subtitle, 0, 54, c.width, 26, 'center');
    };

    Window_DTUpdateResult.prototype.drawSkillLine = function(iconIndex, text, y) {
        var c = this.contents;
        c.fontSize = 22;
        c.textColor = '#ffffff';
        var textW = Math.min(c.measureTextWidth(text), c.width - 80);
        var nx = (c.width - textW - 44) / 2;
        drawIconScaled(c, iconIndex, nx, y, 36);
        c.drawText(text, nx + 44, y, textW, 36);
    };

    Window_DTUpdateResult.prototype.setupUpdate = function(update, option) {
        this.resize(160);
        this.drawTitle('UPDATE INSTALADO!',
                       actorOf(update).name() + ' agora está na versão ' + update.version);
        this.drawSkillLine(optionIcon(option), optionName(option), 90);
        this.resetFontSettings();
    };

    Window_DTUpdateResult.prototype.setupPick = function(transfer, option, picked, picks) {
        this.resize(160);
        var sub = toActor(transfer).name() + ' herdou uma habilidade';
        if (picks > 1) sub += '  (' + picked + ' / ' + picks + ')';
        this.drawTitle('HABILIDADE HERDADA!', sub);
        this.drawSkillLine(optionIcon(option), optionName(option), 90);
        this.resetFontSettings();
    };

    Window_DTUpdateResult.prototype.standardFontSize = function() {
        return 16;
    };

    Window_DTUpdateResult.prototype.normalColor = function() {
        return this._normalColorOverride || Window_Base.prototype.normalColor.call(this);
    };

    Window_DTUpdateResult.prototype.lineHeight = function() {
        return 22;
    };

    Window_DTUpdateResult.prototype.wordwrapWidth = function() {
        return this.contents.width - 16;
    };

    Window_DTUpdateResult.MESSAGE_X = 64;

    // Estimativa de linhas da mensagem (para dimensionar o banner antes de desenhar).
    Window_DTUpdateResult.prototype.messageLines = function(message) {
        if (!message) return 0;
        var avail = (Window_DTUpdateResult.WIDTH - 16 - 16 - Window_DTUpdateResult.MESSAGE_X) * 0.9;
        var bmp = this.contents;
        bmp.fontSize = this.standardFontSize();
        var lines = 0;
        message.split(/<br>/i).forEach(function(part) {
            var plain = part.replace(/\\[A-Z]+\[\d*\]/gi, '');
            lines += Math.max(1, Math.ceil(bmp.measureTextWidth(plain) / avail));
        });
        return lines;
    };

    // Resumo das regras aplicadas: melhorias em destaque (com mensagem) e as
    // heranças simples numa linha de ícones.
    Window_DTUpdateResult.prototype.setupSummary = function(title, subtitle, rules) {
        var upgrades = rules.filter(function(rule) {
            return rule.forgetSkill > 0 || rule.message;
        }).slice(0, 5);
        var plain = rules.filter(function(rule) {
            return upgrades.indexOf(rule) < 0;
        });
        var heights = upgrades.map(function(rule) {
            return 34 + this.messageLines(rule.message) * 22;
        }, this);
        var height = 96 + heights.reduce(function(a, b) { return a + b; }, 0) +
                     (plain.length > 0 ? 44 : 0);
        this.resize(Math.min(Graphics.boxHeight - 24, height));
        this.drawTitle(title, subtitle);

        var c = this.contents;
        var y = 88;
        upgrades.forEach(function(rule, i) {
            var learn = $dataSkills[rule.learnSkill];
            var forget = $dataSkills[rule.forgetSkill];
            var text = (forget ? forget.name + ' > ' : '') + (learn ? learn.name : '');
            drawIconScaled(c, learn ? learn.iconIndex : 0, 24, y, 30);
            c.fontSize = 20;
            c.textColor = forget ? '#ffd77a' : '#ffffff';
            c.drawText(text, Window_DTUpdateResult.MESSAGE_X, y, c.width - 80, 30);
            if (rule.message) {
                // drawTextEx reinicia a cor para normalColor(); troca-a durante o desenho.
                this._normalColorOverride = MUTED;
                this.drawTextEx('<WordWrap>' + rule.message, Window_DTUpdateResult.MESSAGE_X, y + 32);
                this._normalColorOverride = null;
            }
            y += heights[i];
        }, this);

        if (plain.length > 0) {
            c.fontSize = 15;
            c.textColor = MUTED;
            var label = 'Herdadas:';
            c.drawText(label, 24, y + 6, 120, 30);
            var ix = 24 + c.measureTextWidth(label) + 10;
            plain.forEach(function(rule) {
                var skill = $dataSkills[rule.learnSkill];
                if (!skill || ix + 30 > c.width - 16) return;
                drawIconScaled(c, skill.iconIndex, ix, y + 6, 30);
                ix += 34;
            });
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Scene_DigimonUpdate — mostra updates e transferencias em fila
    //=========================================================================
    function Scene_DigimonUpdate() {
        this.initialize.apply(this, arguments);
    }

    Scene_DigimonUpdate.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DigimonUpdate.prototype.constructor = Scene_DigimonUpdate;

    var INTRO_FRAMES = 55;
    var CARD_MAX_W = 372;
    var CARD_H = 368;
    var CARD_LABELS = ['OPÇÃO A', 'OPÇÃO B', 'OPÇÃO C'];

    Scene_DigimonUpdate.prototype.prepare = function(list) {
        this._queue = list.slice();
    };

    function isUpgrade(entry) {
        return entry.kind === 'upgrade';
    }

    function entryActors(entry) {
        if (isUpgrade(entry)) return [upgradeActor(entry)];
        return isTransfer(entry) ? [fromActor(entry), toActor(entry)] : [actorOf(entry)];
    }

    function entryReady(entry) {
        return entryActors(entry).every(Boolean);
    }

    Scene_DigimonUpdate.prototype.create = function() {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._queue.forEach(function(entry) {
            entryActors(entry).forEach(function(actor) {
                if (actor) ImageManager.reserveFace(actor.faceName());
            });
        });
        this._total = this._queue.length;
        this._index = -1;
        this._cards = [];
        this.createDimmer();
        this.createHeader();
        this.createHint();
        this.createConfirm();
        this.createResult();
        this.createFlash();
    };

    Scene_DigimonUpdate.prototype.createDimmer = function() {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var bmp = new Bitmap(w, h);
        bmp.fillAll('rgba(2, 6, 16, 0.55)');
        bmp.gradientFillRect(0, 0, w, 200, 'rgba(10, 40, 80, 0.55)', 'rgba(10, 40, 80, 0)', true);
        this._dimmer = new Sprite(bmp);
        this.addChild(this._dimmer);
    };

    Scene_DigimonUpdate.prototype.createHeader = function() {
        this._header = new Window_DTUpdateHeader(24, 16, Graphics.boxWidth - 48, 160);
        this.addChild(this._header);
    };

    // Recria os cartoes com a largura certa para 2 ou 3 opcoes.
    Scene_DigimonUpdate.prototype.buildCards = function(count) {
        this._cards.forEach(function(card) {
            this.removeChild(card);
        }, this);
        this._cards = [];
        if (count === 0) return;
        var boxW = Graphics.boxWidth;
        var w = Math.min(CARD_MAX_W, Math.floor((boxW - 16 * (count + 1)) / count));
        var gap = (boxW - w * count) / (count + 1);
        var cy = 188 + CARD_H / 2;
        var index = this.getChildIndex(this._header) + 1;
        this._cards = [];
        for (var i = 0; i < count; i++) {
            var card = new Window_DTUpdateCard(gap + w / 2 + i * (w + gap), cy, w, CARD_H, CARD_LABELS[i]);
            this.addChildAt(card, index + i);
            this._cards.push(card);
        }
    };

    Scene_DigimonUpdate.prototype.createHint = function() {
        var bmp = new Bitmap(Graphics.boxWidth, 28);
        bmp.fontSize = 15;
        bmp.textColor = MUTED;
        bmp.drawText('Esquerda / Direita: escolher      Confirmar: selecionar', 0, 0, bmp.width, 28, 'center');
        this._hint = new Sprite(bmp);
        this._hint.y = Graphics.boxHeight - 36;
        this.addChild(this._hint);
    };

    // menuActor() quebra nas subfases do SRPG e esta cena nao usa ator de menu.
    Scene_DigimonUpdate.prototype.updateActor = function() {
    };

    Scene_DigimonUpdate.prototype.createConfirm = function() {
        // A window layer do Scene_MenuBase fica abaixo dos cartoes; traz para cima.
        this.removeChild(this._windowLayer);
        this.addChild(this._windowLayer);
        this._confirmWindow = new Window_DTUpdateConfirm();
        this._confirmWindow.setHandler('ok', this.onConfirmOk.bind(this));
        this._confirmWindow.setHandler('cancel', this.onConfirmCancel.bind(this));
        this.addWindow(this._confirmWindow);
    };

    Scene_DigimonUpdate.prototype.createResult = function() {
        this._result = new Window_DTUpdateResult(0, 0, Window_DTUpdateResult.WIDTH, 160);
        this._result.visible = false;
        this.addChild(this._result);
        var bmp = new Bitmap(Graphics.boxWidth, 28);
        bmp.fontSize = 16;
        bmp.textColor = ACCENT;
        bmp.drawText('Confirmar para continuar', 0, 0, bmp.width, 28, 'center');
        this._continueHint = new Sprite(bmp);
        this._continueHint.opacity = 0;
        this.addChild(this._continueHint);
    };

    Scene_DigimonUpdate.prototype.createFlash = function() {
        var bmp = new Bitmap(Graphics.boxWidth, Graphics.boxHeight);
        bmp.fillAll('#ffffff');
        this._flash = new Sprite(bmp);
        this._flash.opacity = 0;
        this.addChild(this._flash);
    };

    Scene_DigimonUpdate.prototype.start = function() {
        Scene_MenuBase.prototype.start.call(this);
        this.nextUpdate();
    };

    Scene_DigimonUpdate.prototype.nextUpdate = function() {
        for (;;) {
            this._index++;
            var entry = this._queue[this._index];
            if (!entry) {
                this.popScene();
                return;
            }
            if (!entryReady(entry)) continue;
            if (isUpgrade(entry)) {
                this.setupUpgradeEntry(entry);
                return;
            }
            if (isTransfer(entry) && DT_UpdateSystem.picksFor(entry) === 0) {
                // Nenhuma opcao visivel: aplica so as regras.
                DT_UpdateSystem.finishTransfer(entry, 0);
                continue;
            }
            this.setupEntry(entry);
            return;
        }
    };

    // Melhoria: ja aplicada pelo DTUpgrade Run; so mostra o banner.
    Scene_DigimonUpdate.prototype.setupUpgradeEntry = function(upgrade) {
        this._entry = upgrade;
        this._options = [];
        this._picks = 0;
        this._chosen = [];
        this._finished = true;
        this.buildCards(0);
        this._header.visible = false;
        this._hint.opacity = 0;
        this._result.setupSummary('HABILIDADE MELHORADA!',
                                  upgradeActor(upgrade).name() + ' melhorou uma habilidade', [upgrade]);
        this._result.visible = true;
        this._flash.opacity = 200;
        this._frame = 0;
        this._phase = 'result';
        AudioManager.playSe({ name: UPGRADE_SE, volume: 90, pitch: 100, pan: 0 });
    };

    Scene_DigimonUpdate.prototype.setupEntry = function(entry) {
        var transfer = isTransfer(entry);
        this._header.visible = true;
        this._entry = entry;
        this._options = transfer ? DT_UpdateSystem.visibleOptions(entry) : entry.options;
        this._picks = transfer ? DT_UpdateSystem.picksFor(entry) : 1;
        this._chosen = [];
        this._finished = false;
        this._selected = 0;
        this._frame = 0;
        this._phase = 'intro';
        this.buildCards(this._options.length);
        this._cards.forEach(function(card, i) {
            card.setup(this._options[i], entry);
        }, this);
        this._header.setup(entry, this._index, this._total, this._picks);
        this._confirmWindow.setOkText(transfer ? 'Herdar skill' : 'Instalar update');
        this._result.visible = false;
        this._hint.opacity = 0;
        AudioManager.playSe({ name: OPEN_SE, volume: 90, pitch: 100, pan: 0 });
    };

    Scene_DigimonUpdate.prototype.update = function() {
        Scene_MenuBase.prototype.update.call(this);
        this._frame++;
        if (this._flash.opacity > 0) this._flash.opacity -= 10;
        switch (this._phase) {
        case 'intro':
            this.updateIntro();
            break;
        case 'select':
            this.updateSelect();
            break;
        case 'result':
            this.updateResult();
            break;
        }
        this.updateCards();
        this.updateContinueHint();
    };

    Scene_DigimonUpdate.prototype.updateIntro = function() {
        var t = this._frame / INTRO_FRAMES;
        this._header.setProgress(t);
        if (t >= 1 || Input.isTriggered('ok') || TouchInput.isTriggered()) {
            this._header.setProgress(1);
            this._phase = 'select';
        }
    };

    Scene_DigimonUpdate.prototype.isSelectable = function(index) {
        return !!this._cards[index] && !this._cards[index].isChosen();
    };

    Scene_DigimonUpdate.prototype.moveSelection = function(dir) {
        var n = this._cards.length;
        for (var step = 1; step < n; step++) {
            var i = (this._selected + dir * step + n * step) % n;
            if (this.isSelectable(i)) {
                this._selected = i;
                SoundManager.playCursor();
                return;
            }
        }
    };

    Scene_DigimonUpdate.prototype.updateSelect = function() {
        if (this._hint.opacity < 255) this._hint.opacity += 20;
        if (Input.isRepeated('left')) {
            this.moveSelection(-1);
        } else if (Input.isRepeated('right')) {
            this.moveSelection(1);
        } else if (Input.isTriggered('ok')) {
            if (this.isSelectable(this._selected)) this.openConfirm();
        } else if (TouchInput.isTriggered()) {
            for (var i = 0; i < this._cards.length; i++) {
                if (!this._cards[i].hitTest(TouchInput.x, TouchInput.y)) continue;
                if (!this.isSelectable(i)) break;
                if (this._selected === i) {
                    this.openConfirm();
                } else {
                    this._selected = i;
                    SoundManager.playCursor();
                }
                break;
            }
        }
    };

    // O banner so fecha com Confirmar/clique, para dar tempo de ler.
    // Os primeiros frames sao ignorados para o mesmo toque nao pular o banner.
    Scene_DigimonUpdate.prototype.updateResult = function() {
        if (this._frame <= 20) return;
        if (Input.isTriggered('ok') || TouchInput.isTriggered()) {
            SoundManager.playOk();
            this._continueHint.opacity = 0;
            this.continueAfterResult();
        }
    };

    // "Confirmar para continuar" piscando logo abaixo do banner.
    Scene_DigimonUpdate.prototype.updateContinueHint = function() {
        var hint = this._continueHint;
        if (this._phase !== 'result' || !this._result.visible || this._frame <= 20) {
            hint.opacity = 0;
            return;
        }
        hint.y = Math.min(Graphics.boxHeight - hint.height - 4, this._result.y + this._result.height + 8);
        hint.opacity = 140 + (Math.sin(this._frame / 12) + 1) / 2 * 115;
    };

    Scene_DigimonUpdate.prototype.continueAfterResult = function() {
        var entry = this._entry;
        if (isTransfer(entry) && !this._finished) {
            if (this._chosen.length < this._picks) {
                // Proxima escolha da mesma transferencia.
                this._result.visible = false;
                this._phase = 'select';
                this.moveSelection(1);
                return;
            }
            this._finished = true;
            var learned = DT_UpdateSystem.finishTransfer(entry, this._chosen.length);
            if (learned.length > 0) {
                this._result.setupSummary('HERANÇA COMPLETA!', toActor(entry).name() + ' também recebeu:', learned);
                this._flash.opacity = 120;
                this._frame = 0;
                return;
            }
        }
        this.nextUpdate();
    };

    Scene_DigimonUpdate.prototype.updateCards = function() {
        var t = this._phase === 'intro' ? Math.min(1, this._frame / INTRO_FRAMES) : 1;
        var ease = 1 - Math.pow(1 - t, 3);
        var interactive = this._phase === 'select' || this._phase === 'confirm';
        var pulse = (Math.sin(this._frame / 9) + 1) / 2;
        for (var i = 0; i < this._cards.length; i++) {
            var card = this._cards[i];
            var selected = interactive && this._selected === i && !card.isChosen();
            var targetScale = selected ? 1.04 : 0.96;
            card.scale.x += (targetScale - card.scale.x) * 0.25;
            card.scale.y = card.scale.x;
            card.y = card._baseY + (1 - ease) * (60 + i * 30);
            var alpha = interactive ? (selected ? 1 : 0.55) : ease;
            if (card.isChosen()) alpha = 0.4;
            if (this._phase === 'result') alpha = 0.25;
            card.alpha = alpha;
            card._glow.opacity = selected ? 120 + pulse * 135 : 0;
        }
    };

    Scene_DigimonUpdate.prototype.openConfirm = function() {
        SoundManager.playOk();
        this._phase = 'confirm';
        this._confirmWindow.select(0);
        this._confirmWindow.open();
        this._confirmWindow.activate();
    };

    Scene_DigimonUpdate.prototype.onConfirmCancel = function() {
        this._confirmWindow.close();
        this._confirmWindow.deactivate();
        this._phase = 'select';
    };

    Scene_DigimonUpdate.prototype.onConfirmOk = function() {
        var entry = this._entry;
        var option = this._options[this._selected];
        this._confirmWindow.close();
        this._confirmWindow.deactivate();
        if (isTransfer(entry)) {
            DT_UpdateSystem.installTransferOption(entry, option);
            this._chosen.push(this._selected);
            this._cards[this._selected].setChosen(true);
            this._header.setPicked(this._chosen.length);
            this._result.setupPick(entry, option, this._chosen.length, this._picks);
        } else {
            DT_UpdateSystem.install(entry, option);
            this._result.setupUpdate(entry, option);
        }
        AudioManager.playSe({ name: INSTALL_SE, volume: 90, pitch: 110, pan: 0 });
        this._flash.opacity = 200;
        this._result.visible = true;
        this._hint.opacity = 0;
        this._frame = 0;
        this._phase = 'result';
    };

    window.Scene_DigimonUpdate = Scene_DigimonUpdate;
})();
