//=============================================================================
// DT_Email.js
//=============================================================================
/*:
 * @plugindesc v1.0 E-mails do D-Terminal sem Eventos Comuns: caixa de
 * entrada, popup de chegada e aviso de nao lidos no menu.
 * @author Walter
 *
 * @param Mails
 * @text E-mails
 * @type struct<DTMail>[]
 * @desc Todos os e-mails do jogo. Cada um chega quando a condicao fica
 * verdadeira (ou pelo comando DTEmail Enviar).
 * @default ["{\"id\":\"surpresa\",\"subject\":\"Surpresa\",\"sender\":\"Vendedora de Dufty City\",\"icon\":\"2491\",\"body\":\"\\\"\\\\\\\"Oi, Senji! Seu pai me passou seu número. Vem aqui na \\\\\\\\c[31]Loja de Mantimentos\\\\\\\\c[0] quando puder. Se não lembra, fica a direita do QG.\\\"\",\"condition\":\"$gameSwitches.value(604)\"}","{\"id\":\"ddb\",\"subject\":\"DDB!\",\"sender\":\"\",\"icon\":\"2491\",\"body\":\"\\\"*Esta mensagem está sendo enviada para todos os cadetes e estudantes*\\\\n\\\\nFinalmente chegou ao servidor Yamato o mais esperado card game do Digimundo! Isso mesmo, o Digimon Digital Battle (DDB) já está disponível para ser jogado! Venha até o Bar do Goburimon e procure por nosso representante. Nesta semana estaremos entregando um deck completo em comemoração ao lançamento do jogo em Yamato!\\\"\",\"condition\":\"$gameSwitches.value(604)\"}","{\"id\":\"hora-do-show\",\"subject\":\"Hora do Show\",\"sender\":\"Nagamasa\",\"icon\":\"2491\",\"body\":\"\\\"Entrada da \\\\\\\\c[31]DataBase Forest\\\\\\\\c[0] em meia hora.\\\"\",\"condition\":\"$gameSwitches.value(605)\"}","{\"id\":\"parabens\",\"subject\":\"Parabéns\",\"sender\":\"Modoka\",\"icon\":\"2491\",\"body\":\"\\\"Parabéns, Senji! Apesar das circunstâncias, você passou no teste! Preciso que venha no \\\\\\\\c[31]Departamento de Digivices\\\\\\\\c[0] antes da sua próxima missão!\\\"\",\"condition\":\"$gameSwitches.value(608)\"}","{\"id\":\"revanche\",\"subject\":\"Revanche\",\"sender\":\"Ichibara\",\"icon\":\"2491\",\"body\":\"\\\"E aí, meu grande pupilo! Queria muito poder beber para poder comemorar sua aprovação, mas devido aos últimos acontecimentos, infelizmente terei que adiar. De qualquer forma, preciso que venha me ver novamente, imagino que não precise dizer aonde estou. Sim, naquele lugar.\\\"\",\"condition\":\"$gameSwitches.value(613)\"}","{\"id\":\"novidades\",\"subject\":\"Novidades!\",\"sender\":\"Moderação do Site Desapega\",\"icon\":\"2491\",\"body\":\"\\\"Chegaram novos itens no Site Desapega! Uma infinidade de opções para você e seu parceiro Digimon!\\\"\",\"condition\":\"$gameSwitches.value(619)\"}","{\"id\":\"desculpa\",\"subject\":\"Desculpa.\",\"sender\":\"Nagamasa\",\"icon\":\"2491\",\"body\":\"\\\"Desculpe não poder falar com você depois da reunião, tenho muita coisa para preparar. Sei que vai conseguir cumprir. Confie em si mesmo e no treinamento que teve. Por sinal, recomendo que dê uma passadinha em uma casa que fica na região sul da cidade. Vai entender quando chegar lá.\\\\n\\\\nAt.te.,\\\\nNagamasa\\\"\",\"condition\":\"$gameSwitches.value(637)\"}","{\"id\":\"atualizacao\",\"subject\":\"Atualização!\",\"sender\":\"Moderação do Site Desapega\",\"icon\":\"2491\",\"body\":\"\\\"O Site Desapega atualizou! Opções legais para o dia a dia ou uma crise mundial!\\\"\",\"condition\":\"$gameSwitches.value(1411)\"}","{\"id\":\"finalmente-chegou\",\"subject\":\"Finalmente Chegou!\",\"sender\":\"Vendedora de Dufty City\",\"icon\":\"2491\",\"body\":\"\\\"E ai, Senji! Como te falei outro dia, as mercadorias novas finalmente chegaram! Vem aqui dar uma conferida, aposto que vai gostar de alguma coisa.\\\"\",\"condition\":\"$gameSwitches.value(1412)\"}"]
 *
 * @param Mail Icon
 * @text Icone do E-mail
 * @desc Pisca ao lado do D-Terminal no menu principal enquanto houver
 * e-mail nao lido. Tambem aparece no topo do popup.
 * @type number
 * @default 2491
 *
 * @param Unread Variable
 * @text Variavel de nao lidos
 * @desc Recebe o numero de e-mails nao lidos (o plugin atualiza sozinho).
 * 0 = nenhuma.
 * @type variable
 * @default 273
 *
 * @param Popup SE
 * @text Popup: SE
 * @type file
 * @dir audio/se/
 * @require 1
 * @default Popup
 *
 * @param Popup Duration
 * @text Popup: duracao (frames)
 * @desc Tempo parado na tela, sem contar a entrada e a saida (60 = 1 s).
 * @type number
 * @min 30
 * @default 240
 *
 * @param Popup Title
 * @text Popup: titulo
 * @default Novo e-mail!
 *
 * @param Popup Sender
 * @text Popup: remetente
 * @desc Ultima linha do popup. %1 = remetente.
 * @default De: %1
 *
 * @param Popup No Sender
 * @text Popup: sem remetente
 * @desc Ultima linha do popup quando o e-mail nao tem remetente.
 * @default Leia no D-Terminal.
 *
 * @help
 * ============================================================================
 * E-mail
 * ============================================================================
 *
 * Os e-mails ficam todos neste plugin, sem Evento Comum. A tela continua
 * sendo a do DT_DTerminal (app "E-mail"). Fica abaixo do DT_DTerminal.
 *
 * E-mails: cadastrados em "E-mails". O "ID" vai no save, entao nao mude o
 * ID de um e-mail depois de lancar o jogo (o assunto e o texto podem mudar
 * a vontade). No texto valem os codigos de mensagem (\c[n], \i[n]...);
 * quebra de linha = nova linha, linha vazia = novo paragrafo.
 *
 * Chegada: quando a "Condicao para chegar" fica verdadeira (ex.:
 * $gameSwitches.value(604)), o e-mail entra na caixa de entrada como nao
 * lido, toca o SE e aparece o popup no canto inferior direito (mapa e
 * batalha; se chegar num menu, aparece ao voltar ao mapa). O popup e o
 * mesmo da Desapega (DT_DTerminal): e-mail e encomenda chegando juntos
 * ficam empilhados. Depois de chegar, o e-mail fica na caixa mesmo que a
 * condicao volte a ser falsa.
 *
 * Nao lidos: o icone do E-mail pisca ao lado do D-Terminal no menu
 * principal e o app mostra a contagem ate o jogador abrir cada e-mail. A
 * "Variavel de nao lidos" recebe essa contagem (para HUD, condicoes...);
 * nao precisa mais somar nela pelos eventos.
 *
 * Comandos de plugin:
 *   DTEmail Enviar <ID>
 *     Faz o e-mail chegar na hora, sem olhar a condicao (para e-mails sem
 *     condicao ou para testes). Ex.: DTEmail Enviar ddb
 *
 * Saves antigos: na primeira carga, os e-mails cuja condicao ja e
 * verdadeira entram na caixa sem popup. Os que ja tinham sido abertos no
 * D-Terminal ficam lidos; em saves de antes do D-Terminal novo, os ultimos
 * da lista ficam nao lidos conforme a variavel de nao lidos.
 *
 * Script: DTEmail.unreadCount(), DTEmail.hasReceived('ID'),
 *         DTEmail.send('ID')  (= DTEmail Enviar)
 */
/*~struct~DTMail:
 * @param id
 * @text ID
 * @desc Unico. Vai no save: nao mude depois de lancar o jogo. Usado no
 * comando DTEmail Enviar.
 *
 * @param subject
 * @text Assunto
 *
 * @param sender
 * @text Remetente
 * @desc Vazio = "Remetente desconhecido".
 *
 * @param icon
 * @text Icone
 * @type number
 * @default 2491
 *
 * @param body
 * @text Texto
 * @desc Aceita codigos de mensagem (\c[n], \i[n]...). Quebra de linha =
 * nova linha; linha vazia = novo paragrafo.
 * @type note
 * @default ""
 *
 * @param condition
 * @text Condicao para chegar
 * @desc Codigo JS, ex.: $gameSwitches.value(604). Vazio = so chega pelo
 * comando DTEmail Enviar.
 */

window.Imported = window.Imported || {};
window.Imported.DT_Email = true;

(function () {
    'use strict';

    var params = PluginManager.parameters('DT_Email');

    function paramNumber(name, fallback) {
        var value = params[name];
        return value === undefined || value === '' ? fallback : Number(value);
    }

    function paramText(name, fallback) {
        var value = params[name];
        return value === undefined ? fallback : String(value);
    }

    // Campos "note" chegam como string JSON ("texto\ncom quebras").
    function parseNote(raw) {
        if (!raw) return '';
        try {
            var value = JSON.parse(raw);
            return typeof value === 'string' ? value : String(raw);
        } catch (e) {
            return String(raw);
        }
    }

    function parseStructList(raw, label) {
        if (!raw) return [];
        try {
            return JSON.parse(raw).map(function (json) {
                return JSON.parse(json);
            });
        } catch (e) {
            console.error('DT_Email: parametro "' + label + '" invalido', e);
            return [];
        }
    }

    var _mails = [];
    parseStructList(params['Mails'], 'E-mails').forEach(function (raw) {
        var mail = {
            id: String(raw.id || '').trim(),
            subject: String(raw.subject || ''),
            sender: String(raw.sender || '').trim(),
            icon: Number(raw.icon || 0),
            body: parseNote(raw.body).replace(/\r/g, '').trim(),
            condition: String(raw.condition || '').trim()
        };
        if (!mail.id) {
            console.error('DT_Email: o e-mail "' + mail.subject + '" esta sem ID e foi ignorado');
        } else if (findMail(mail.id)) {
            console.error('DT_Email: ID repetido "' + mail.id + '"; so o primeiro vale');
        } else {
            _mails.push(mail);
        }
    });

    var _mailIcon = paramNumber('Mail Icon', 2491);
    var _unreadVar = paramNumber('Unread Variable', 273);
    var _popupSe = paramText('Popup SE', 'Popup');
    var _popupDuration = Math.max(30, paramNumber('Popup Duration', 240));
    var _popupTitle = paramText('Popup Title', 'Novo e-mail!');
    var _popupSender = paramText('Popup Sender', 'De: %1');
    var _popupNoSender = paramText('Popup No Sender', 'Leia no D-Terminal.');

    // Sistema antigo: cada e-mail era um Evento Comum (notas do
    // YEP_CommonEventMenu) e o DT_DTerminal marcava os abertos em
    // $gameSystem._dtMailRead[id do Evento Comum].
    var LEGACY_COMMON_EVENTS = {
        'surpresa': 950,
        'ddb': 956,
        'hora-do-show': 951,
        'parabens': 952,
        'revanche': 953,
        'novidades': 954,
        'desculpa': 955,
        'atualizacao': 957,
        'finalmente-chegou': 958
    };

    //=========================================================================
    // E-mails
    //=========================================================================

    function findMail(id) {
        for (var i = 0; i < _mails.length; i++) {
            if (_mails[i].id === id) return _mails[i];
        }
        return null;
    }

    // A condicao e checada todo frame (inclusive na tela de titulo): erro
    // conta como false e so e avisado uma vez no console.
    function reportConditionError(mail, error) {
        if (mail._conditionWarned) return;
        mail._conditionWarned = true;
        console.error('DT_Email: erro na condicao do e-mail "' + mail.id + '"', error);
    }

    function conditionMet(mail) {
        if (!mail.condition) return false;
        if (!mail._conditionFn) {
            try {
                mail._conditionFn = new Function('return (' + mail.condition + ');');
            } catch (e) {
                reportConditionError(mail, e);
                mail._conditionFn = function () {
                    return false;
                };
            }
        }
        try {
            return !!mail._conditionFn();
        } catch (e) {
            reportConditionError(mail, e);
            return false;
        }
    }

    // Quebra de linha do parametro = nova linha na tela (<WordWrap> do
    // YEP_MessageCore ignora "\n").
    function bodyText(mail) {
        return mail.body.split('\n').join('<br>');
    }

    //=========================================================================
    // Estado (vai no save, dentro do $gameSystem)
    // received[id] = ordem de chegada; read[id] = aberto no D-Terminal.
    //=========================================================================

    function newState() {
        return { received: {}, read: {}, count: 0 };
    }

    function state() {
        if (!$gameSystem._dtEmail) migrateLegacy($gameSystem);
        return $gameSystem._dtEmail;
    }

    var _Game_System_initialize = Game_System.prototype.initialize;
    Game_System.prototype.initialize = function () {
        _Game_System_initialize.call(this);
        this._dtEmail = newState();
    };

    // Save sem o estado novo = save do sistema antigo.
    var _Game_System_onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function () {
        _Game_System_onAfterLoad.call(this);
        if (!this._dtEmail) migrateLegacy(this);
        syncVariable();
    };

    // E-mails que ja tinham chegado entram sem popup.
    function migrateLegacy(system) {
        var st = newState();
        system._dtEmail = st;
        var arrived = _mails.filter(conditionMet);
        arrived.forEach(function (mail) {
            st.count++;
            st.received[mail.id] = st.count;
        });
        var legacyRead = system._dtMailRead;
        if (legacyRead) {
            arrived.forEach(function (mail) {
                var ce = LEGACY_COMMON_EVENTS[mail.id];
                if (ce && legacyRead[ce]) st.read[mail.id] = true;
            });
        } else {
            // Antes do D-Terminal novo so havia o contador: os ultimos que
            // chegaram ficam como nao lidos.
            var unread = _unreadVar > 0 ? Math.max(0, Number($gameVariables.value(_unreadVar)) || 0) : 0;
            arrived.forEach(function (mail, index) {
                if (index < arrived.length - unread) st.read[mail.id] = true;
            });
        }
    }

    function unreadCount() {
        var st = state();
        var count = 0;
        _mails.forEach(function (mail) {
            if (st.received[mail.id] && !st.read[mail.id]) count++;
        });
        return count;
    }

    function syncVariable() {
        if (_unreadVar <= 0) return;
        var count = unreadCount();
        if ($gameVariables.value(_unreadVar) !== count) $gameVariables.setValue(_unreadVar, count);
    }

    //=========================================================================
    // Chegada
    //=========================================================================

    function popupInfo(mail) {
        return {
            appIcon: _mailIcon,
            appName: 'E-mail',
            icon: mail.icon || _mailIcon,
            title: _popupTitle,
            name: mail.subject,
            text: mail.sender ? _popupSender.replace('%1', mail.sender) : _popupNoSender,
            se: _popupSe,
            duration: _popupDuration
        };
    }

    function receive(mail) {
        var st = state();
        if (st.received[mail.id]) return false;
        st.count++;
        st.received[mail.id] = st.count;
        delete st.read[mail.id];
        syncVariable();
        if (window.DTUI && window.DTUI.pushToast) window.DTUI.pushToast(popupInfo(mail));
        return true;
    }

    function checkArrivals() {
        if (!$gameSystem) return;
        var st = state();
        _mails.forEach(function (mail) {
            if (!st.received[mail.id] && conditionMet(mail)) receive(mail);
        });
        // Mantem a variavel certa mesmo se algum evento antigo mexer nela.
        syncVariable();
    }

    function markRead(id) {
        var st = state();
        if (!st.received[id] || st.read[id]) return;
        st.read[id] = true;
        syncVariable();
    }

    // Mais recente primeiro.
    function inbox() {
        var st = state();
        return _mails.filter(function (mail) {
            return !!st.received[mail.id];
        }).sort(function (a, b) {
            return st.received[b.id] - st.received[a.id];
        }).map(function (mail) {
            return {
                id: mail.id,
                subject: mail.subject,
                sender: mail.sender,
                icon: mail.icon,
                body: bodyText(mail),
                read: !!st.read[mail.id]
            };
        });
    }

    function send(id) {
        var mail = findMail(String(id || '').trim());
        if (!mail) {
            console.error('DT_Email: nao existe e-mail com o ID "' + id + '"');
            return false;
        }
        return receive(mail);
    }

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function (command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (String(command).toUpperCase() !== 'DTEMAIL') return;
        if (String(args[0] || '').toUpperCase() === 'ENVIAR') send(args.slice(1).join(' '));
    };

    //=========================================================================
    // A condicao e checada em qualquer cena do jogo; o popup (DT_DTerminal)
    // so aparece no mapa (inclusive batalha SRPG) e na batalha.
    //=========================================================================

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        _Scene_Map_update.call(this);
        checkArrivals();
    };

    var _Scene_Battle_update = Scene_Battle.prototype.update;
    Scene_Battle.prototype.update = function () {
        _Scene_Battle_update.call(this);
        checkArrivals();
    };

    var _Scene_MenuBase_update = Scene_MenuBase.prototype.update;
    Scene_MenuBase.prototype.update = function () {
        _Scene_MenuBase_update.call(this);
        checkArrivals();
    };

    //=========================================================================
    // API usada pelo DT_DTerminal (caixa de entrada) e pelo DT_MainMenu
    //=========================================================================

    window.DTEmail = {
        mailIcon: function () {
            return _mailIcon;
        },
        inbox: inbox,
        unreadCount: unreadCount,
        markRead: markRead,
        hasReceived: function (id) {
            return !!state().received[id];
        },
        send: send
    };
})();
