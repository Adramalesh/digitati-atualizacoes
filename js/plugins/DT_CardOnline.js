//=============================================================================
// DT_CardOnline.js
//=============================================================================
/*:
 * @plugindesc v1.0 Duelo online do card game (TMCard) pela rede (Radmin VPN,
 * Hamachi ou rede local): deck de 8 Digimon + item, compra 4, monta o time.
 * @author Walter
 *
 * @param Port
 * @text Porta
 * @type number
 * @min 1024
 * @max 65535
 * @desc Porta TCP da sala. Os dois jogadores usam a mesma.
 * @default 7790
 *
 * @param Digimon Slots
 * @text Digimon no deck
 * @type number
 * @min 4
 * @max 10
 * @desc Cartas de Digimon do deck online (fora a carta de item, que é opcional).
 * @default 8
 *
 * @param Hand Size
 * @text Cartas compradas
 * @type number
 * @min 3
 * @max 6
 * @desc Cartas compradas do deck no começo de cada duelo.
 * @default 4
 *
 * @param Swap Limit
 * @text Cartas trocáveis
 * @type number
 * @min 1
 * @max 6
 * @desc Quantas cartas da mão podem ser trocadas (uma vez por duelo).
 * @default 2
 *
 * @param Team Cost
 * @text Pontos do time
 * @type number
 * @min 1
 * @desc Limite de custo do time (até 3 Digimon + a carta de item).
 * @default 15
 *
 * @param Command Name
 * @text Nome no título
 * @default Duelo Online
 *
 * @param Command Icon
 * @text Ícone no título
 * @type number
 * @min 0
 * @default 914
 *
 * @param Command Description
 * @text Descrição no título
 * @default Duele com um amigo pela rede (Radmin VPN, Hamachi ou rede local).
 *
 * @help
 * ============================================================================
 * Duelo online
 * ============================================================================
 * Comando "Duelo Online" na tela de título. O jogador escolhe um save: só as
 * cartas desse save valem (inventário + decks montados). Nada é gravado no
 * save e o duelo online não dá recompensa.
 *
 * Regras:
 *  - Deck online: 8 Digimon diferentes + 1 carta de item opcional (sem cópias).
 *  - No duelo, compra 4 Digimon. Pode trocar até 2 delas, uma vez.
 *  - Time: até 3 Digimon, na ordem escolhida, + a carta de item (se houver),
 *    que está sempre disponível. O item conta nos 15 pontos. Time incompleto vale.
 *  - Os dois montam o time sem ver o do outro; depois o duelo é o mesmo do
 *    jogo, ao vivo: as mensagens passam sozinhas, sem apertar nada.
 *  - Montando o time: Confirmar numa carta põe/tira do time; Baixo leva a
 *    "Trocar cartas" / "Confirmar"; Cima ou Cancelar volta às cartas. Com o
 *    time completo, o cursor vai sozinho para "Confirmar".
 *
 * Conexão: um jogador cria a sala e passa o IP (o do Radmin VPN começa com
 * 26.); o outro escolhe "Entrar numa sala" e digita esse IP. Na primeira vez
 * o Windows pode perguntar se libera o jogo no firewall: libere nas redes
 * privadas. Os dois precisam da MESMA versão do jogo (as cartas são
 * conferidas ao conectar).
 *
 * Como funciona: só os times e uma semente de sorteio passam pela rede. Cada
 * jogo roda o mesmo duelo (espelhado) e no fim os dois resultados são
 * comparados.
 *
 * Nome na sala: começa com o nome do líder do save; "Mudar nome" na sala
 * troca (até 16 letras; vazio volta ao do save).
 *
 * Os decks online e os nomes escolhidos ficam em save/dtOnline.json (um por
 * arquivo de save).
 *
 * Requer TMCard, DT_CardGame, DT_CardEffects, DT_DTerminal, DT_MainMenu e
 * DT_SaveMenu acima. Coloque abaixo do DT_TitleScreen e do DT_SaveImport.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    var TM = window.TMPlugin && window.TMPlugin.Card;
    var CG = window.DTCardGame;
    if (!TM || !CG || !UI || !UI.Window_DTMenuHeader || !UI.createMenuBackdrop) {
        console.error('DT_CardOnline: TMCard, DT_CardGame, DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_CardOnline');

    function paramNumber(name, fallback) {
        var n = Number(params[name]);
        return params[name] === undefined || params[name] === '' || isNaN(n) ? fallback : n;
    }

    function paramText(name, fallback) {
        var v = params[name];
        return v === undefined || v === '' ? fallback : String(v);
    }

    var PROTO = 1;
    var PORT = paramNumber('Port', 7790);
    var DECK_SIZE = paramNumber('Digimon Slots', 8);
    var HAND_SIZE = paramNumber('Hand Size', 4);
    var SWAP_MAX = paramNumber('Swap Limit', 2);
    var TEAM_COST = paramNumber('Team Cost', 15);
    var TEAM_SIZE = 3;
    var COMMAND_NAME = paramText('Command Name', 'Duelo Online');
    var COMMAND_ICON = paramNumber('Command Icon', 914);
    var COMMAND_DESC = paramText('Command Description', 'Duele com um amigo pela rede (Radmin VPN, Hamachi ou rede local).');
    var PING_MS = 4000;
    var TIMEOUT_MS = 25000;
    var CONNECT_TIMEOUT_MS = 10000;

    var _net = null;
    var _os = null;
    var _fs = null;
    var _path = null;
    if (Utils.isNwjs()) {
        try {
            _net = require('net');
            _os = require('os');
            _fs = require('fs');
            _path = require('path');
        } catch (e) {
            console.error('DT_CardOnline: módulos de rede indisponíveis.', e);
            _net = null;
        }
    }

    //=========================================================================
    // Cartas
    //=========================================================================

    function cardItem(id) {
        var item = $dataItems[Number(id)];
        return item && item.meta && item.meta.cardCost !== undefined ? item : null;
    }

    function cardType(id) {
        var item = cardItem(id);
        return item ? Number(item.meta.cardType) || 0 : -1;
    }

    function isDigimonCard(id) {
        var t = cardType(id);
        return t >= 0 && t < 4;
    }

    function isItemCard(id) {
        return cardType(id) === 4;
    }

    function cardCost(id) {
        var item = cardItem(id);
        return item ? Number(item.meta.cardCost) || 0 : 0;
    }

    function cardName(id) {
        var data = CG.cardData(id);
        return data ? data.name : '';
    }

    function teamCost(cards, item) {
        var sum = item ? cardCost(item) : 0;
        cards.forEach(function (id) {
            sum += cardCost(id);
        });
        return sum;
    }

    function cleanName(text, fallback) {
        var name = String(text || '').replace(/[\\\x00-\x1f]/g, '').trim().slice(0, 16);
        return name || fallback;
    }

    // Assinatura das cartas e das regras do duelo: os dois jogos precisam
    // ter os mesmos dados, senao o duelo espelhado diverge.
    var _signature = null;

    function dataSignature() {
        if (_signature) return _signature;
        var parts = [PROTO, DECK_SIZE, HAND_SIZE, TEAM_COST, TM.MaxTurn, TM.MaxCardTurn, TM.MaxAtk, TM.TypeSpeed.join(',')];
        $dataItems.forEach(function (item) {
            if (item && item.meta && item.meta.cardCost !== undefined) parts.push(item.id + ':' + item.name + ':' + item.note);
        });
        $dataSkills.forEach(function (skill) {
            if (skill && /<card/i.test(skill.note || '')) parts.push(skill.id + ':' + skill.note);
        });
        var text = parts.join('|');
        var h = 0x811c9dc5;
        for (var i = 0; i < text.length; i++) {
            h ^= text.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        _signature = ('00000000' + h.toString(16)).slice(-8) + '-' + text.length;
        return _signature;
    }

    function shuffle(list) {
        for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = list[i];
            list[i] = list[j];
            list[j] = t;
        }
        return list;
    }

    // Sorteio com semente (mulberry32), igual nos dois jogos.
    function seededRandom(seed) {
        var a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    //=========================================================================
    // Arquivo dos decks online (save/dtOnline.json)
    //=========================================================================

    function storePath() {
        return _path.join(StorageManager.localFileDirectoryPath(), 'dtOnline.json');
    }

    function loadStore() {
        if (!_fs) return {};
        try {
            var data = JSON.parse(_fs.readFileSync(storePath(), 'utf8'));
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function writeStore(store) {
        if (!_fs) return;
        try {
            var dir = StorageManager.localFileDirectoryPath();
            if (!_fs.existsSync(dir)) _fs.mkdirSync(dir);
            _fs.writeFileSync(storePath(), JSON.stringify(store, null, 1));
        } catch (e) {
            console.error('DT_CardOnline: não foi possível gravar o dtOnline.json.', e);
        }
    }

    function updateStore(fn) {
        var store = loadStore();
        fn(store);
        writeStore(store);
    }

    //=========================================================================
    // Save escolhido: cartas e nome
    //=========================================================================

    function readSaveCards(savefileId) {
        var json;
        try {
            json = StorageManager.load(savefileId);
        } catch (e) {
            json = null;
        }
        if (!json) return { error: 'Não foi possível ler este arquivo.' };
        var contents;
        try {
            contents = JsonEx.parse(json);
        } catch (e2) {
            return { error: 'O arquivo está corrompido.' };
        }
        var party = contents && contents.party;
        if (!party) return { error: 'O arquivo não tem os dados do grupo.' };
        var owned = {};
        var items = party._items || {};
        Object.keys(items).forEach(function (key) {
            if (items[key] > 0 && cardItem(key)) owned[Number(key)] = true;
        });
        (party._deck || []).forEach(function (deck) {
            (deck || []).forEach(function (id) {
                if (cardItem(id)) owned[Number(id)] = true;
            });
        });
        (party._itemCards || []).forEach(function (id) {
            if (cardItem(id)) owned[Number(id)] = true;
        });
        var name = '';
        var actorId = party._actors && party._actors[0];
        var actors = contents.actors && contents.actors._data;
        if (actorId && actors && actors[actorId]) name = actors[actorId]._name;
        if (!name && actorId && $dataActors[actorId]) name = $dataActors[actorId].name;
        var list = Object.keys(owned).map(Number).sort(function (a, b) {
            return a - b;
        });
        return { owned: list, name: cleanName(name, 'Jogador') };
    }

    //=========================================================================
    // Sessao online
    //=========================================================================

    var Online = {
        saveId: 0,
        playerName: '',
        owned: [],
        deck: { cards: [], item: 0 },
        editing: false,
        status: 'idle',        // idle | hosting | connecting | connected
        target: '',
        peer: null,            // { name }
        notice: null,          // { text, bad }
        match: null,
        server: null,
        socket: null,
        isHost: false,
        buffer: '',
        lastRecv: 0,
        pingTimer: null
    };

    Online.isAvailable = function () {
        return !!_net;
    };

    Online.ownsCard = function (id) {
        return this.owned.indexOf(Number(id)) >= 0;
    };

    Online.useSave = function (savefileId, info) {
        this.saveId = savefileId;
        this.owned = info.owned;
        this.saveName = info.name;
        var saved = loadStore();
        // Nome escolhido na sala (por save); sem ele, o do lider do save.
        var custom = saved.names && saved.names[String(savefileId)];
        this.playerName = cleanName(custom, info.name);
        var deck = saved.decks && saved.decks[String(savefileId)];
        this.deck = this.sanitizeDeck(deck || { cards: [], item: 0 });
        updateStore(function (store) {
            store.lastSave = savefileId;
        });
    };

    Online.sanitizeDeck = function (deck) {
        var cards = [];
        (deck.cards || []).forEach(function (id) {
            id = Number(id);
            if (cards.length < DECK_SIZE && isDigimonCard(id) && Online.ownsCard(id) && cards.indexOf(id) < 0) cards.push(id);
        });
        var item = Number(deck.item) || 0;
        if (!isItemCard(item) || !this.ownsCard(item)) item = 0;
        return { cards: cards, item: item };
    };

    Online.saveDeck = function () {
        var id = String(this.saveId);
        var deck = this.deck;
        updateStore(function (store) {
            store.decks = store.decks || {};
            store.decks[id] = { cards: deck.cards.slice(), item: deck.item };
        });
    };

    // Nome que aparece para o outro jogador. Vazio volta ao nome do save.
    Online.setPlayerName = function (text) {
        var id = String(this.saveId);
        var name = cleanName(text, this.saveName || 'Jogador');
        this.playerName = name;
        var custom = name !== this.saveName ? name : null;
        updateStore(function (store) {
            store.names = store.names || {};
            if (custom) store.names[id] = custom;
            else delete store.names[id];
        });
    };

    Online.deckProblems = function () {
        var list = [];
        var missing = DECK_SIZE - this.deck.cards.length;
        if (missing > 0) list.push('Faltam ' + missing + (missing === 1 ? ' Digimon' : ' Digimons') + ' no deck.');
        return list;
    };

    Online.isDeckReady = function () {
        return this.deckProblems().length === 0;
    };

    Online.peerName = function () {
        return this.peer ? this.peer.name : this.lastPeerName || 'Oponente';
    };

    Online.isConnected = function () {
        return this.status === 'connected' && !!this.socket;
    };

    Online.setNotice = function (text, bad) {
        this.notice = text ? { text: text, bad: !!bad } : null;
    };

    //-------------------------------------------------------------------------
    // Rede (TCP, uma mensagem JSON por linha)
    //-------------------------------------------------------------------------

    Online.host = function () {
        if (!_net || this.status !== 'idle') return;
        var self = this;
        this.setNotice(null);
        this.isHost = true;
        this.status = 'hosting';
        var server = _net.createServer(function (socket) {
            if (self.socket || self.server !== server) {
                try {
                    socket.end(JSON.stringify({ t: 'reject', reason: 'A sala já está cheia.' }) + '\n');
                } catch (e) {
                    socket.destroy();
                }
                return;
            }
            self.attach(socket);
        });
        server.on('error', function (e) {
            if (self.server !== server) return;
            var text = e && e.code === 'EADDRINUSE' ?
                'A porta ' + PORT + ' já está em uso (outra sala aberta neste PC?).' :
                'Não foi possível abrir a sala (' + (e && (e.code || e.message)) + ').';
            self.disconnect(text, true);
        });
        this.server = server;
        server.listen(PORT, '0.0.0.0');
    };

    Online.join = function (text) {
        if (!_net || this.status !== 'idle') return;
        var parsed = parseAddress(text);
        if (!parsed) {
            this.setNotice('Endereço inválido: ' + text, true);
            return;
        }
        var self = this;
        this.setNotice(null);
        this.isHost = false;
        this.status = 'connecting';
        this.target = parsed.host + ':' + parsed.port;
        updateStore(function (store) {
            store.lastAddress = String(text).trim();
        });
        var socket = _net.connect({ host: parsed.host, port: parsed.port });
        this.socket = null;
        this._pending = socket;
        socket.setTimeout(CONNECT_TIMEOUT_MS);
        socket.once('connect', function () {
            if (self._pending !== socket) return;
            self._pending = null;
            socket.setTimeout(0);
            self.attach(socket);
        });
        socket.on('timeout', function () {
            if (self._pending !== socket) return;
            socket.destroy();
            self.disconnect('Sem resposta de ' + self.target + '. Confira o IP e se a sala está aberta.', true);
        });
        socket.on('error', function (e) {
            if (self._pending !== socket) return;
            var reason = e && e.code === 'ECONNREFUSED' ?
                'Nenhuma sala aberta em ' + self.target + '.' :
                'Não foi possível conectar a ' + self.target + ' (' + (e && (e.code || e.message)) + ').';
            self.disconnect(reason, true);
        });
    };

    function parseAddress(text) {
        var raw = String(text || '').trim();
        if (!raw) return null;
        var m = /^\[?([^\]\s]+?)\]?(?::(\d+))?$/.exec(raw);
        if (!m) return null;
        var port = m[2] ? Number(m[2]) : PORT;
        if (!(port > 0 && port < 65536)) return null;
        return { host: m[1], port: port };
    }

    Online.attach = function (socket) {
        var self = this;
        this.socket = socket;
        this.buffer = '';
        this.lastRecv = Date.now();
        socket.setEncoding('utf8');
        socket.setNoDelay(true);
        socket.setKeepAlive(true, 3000);
        socket.on('data', function (chunk) {
            if (self.socket !== socket) return;
            self.lastRecv = Date.now();
            self.buffer += chunk;
            var lines = self.buffer.split('\n');
            self.buffer = lines.pop();
            lines.forEach(function (line) {
                if (!line.trim()) return;
                var msg;
                try {
                    msg = JSON.parse(line);
                } catch (e) {
                    return;
                }
                try {
                    self.receive(msg);
                } catch (e2) {
                    console.error('DT_CardOnline: erro ao tratar mensagem.', msg, e2);
                }
            });
        });
        socket.on('error', function () {
            // O 'close' vem logo depois.
        });
        socket.on('close', function () {
            if (self.socket !== socket) return;
            self.onPeerLost(self.peer ? self.peerName() + ' saiu da sala.' : 'A conexão caiu.');
        });
        if (this.pingTimer) clearInterval(this.pingTimer);
        this.pingTimer = setInterval(function () {
            if (self.socket !== socket) return;
            if (Date.now() - self.lastRecv > TIMEOUT_MS) {
                socket.destroy();
                self.onPeerLost('Conexão perdida com ' + self.peerName() + ' (sem resposta).');
                return;
            }
            self.send({ t: 'ping' });
        }, PING_MS);
        this.send({ t: 'hello', proto: PROTO, sig: dataSignature(), name: this.playerName });
    };

    Online.send = function (msg) {
        if (!this.socket) return;
        try {
            this.socket.write(JSON.stringify(msg) + '\n');
        } catch (e) {
            console.error('DT_CardOnline: falha ao enviar.', e);
        }
    };

    // Sai da sala (e avisa o outro jogador).
    Online.leave = function () {
        if (this.socket) this.send({ t: 'leave' });
        this.disconnect(null, false);
    };

    Online.disconnect = function (text, bad) {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
        var socket = this.socket;
        this.socket = null;
        if (socket) {
            try {
                socket.end();
            } catch (e) {
                // ja fechado
            }
            setTimeout(function () {
                try {
                    socket.destroy();
                } catch (e) {
                    // ja fechado
                }
            }, 500);
        }
        if (this._pending) {
            try {
                this._pending.destroy();
            } catch (e) {
                // ja fechado
            }
            this._pending = null;
        }
        if (this.server) {
            try {
                this.server.close();
            } catch (e) {
                // ja fechado
            }
            this.server = null;
        }
        this.status = 'idle';
        this.peer = null;
        if (this.match) this.match.lost = true;
        this.setNotice(text, bad);
    };

    // O outro jogador sumiu: a partida acaba; quem criou a sala sai dela.
    Online.onPeerLost = function (text) {
        this.disconnect(text, true);
    };

    Online.receive = function (msg) {
        var m = this.match;
        switch (msg.t) {
        case 'hello':
            if (msg.proto !== PROTO || msg.sig !== dataSignature()) {
                this.send({ t: 'reject', reason: 'Versões diferentes do jogo: as cartas não batem. Os dois precisam da mesma versão.' });
                this.disconnect('Versões diferentes do jogo: as cartas não batem. Os dois precisam da mesma versão.', true);
                return;
            }
            this.peer = { name: cleanName(msg.name, 'Oponente') };
            this.lastPeerName = this.peer.name;
            this.status = 'connected';
            if (this.server) {
                // Sala ocupada: ninguem mais entra.
                try {
                    this.server.close();
                } catch (e) {
                    // ja fechado
                }
                this.server = null;
            }
            if (this.isHost) this.startMatch();
            break;
        case 'reject':
            this.disconnect(String(msg.reason || 'Conexão recusada.'), true);
            break;
        case 'leave':
            this.onPeerLost(this.peerName() + ' saiu da sala.');
            break;
        case 'start':
            if (!this.isHost) this.beginMatch(Number(msg.seed) >>> 0, Number(msg.round) || 1);
            break;
        case 'team':
            if (m && msg.round === m.round) {
                var team = validTeam(msg);
                if (!team) {
                    this.send({ t: 'reject', reason: 'Time inválido recebido (versões diferentes?).' });
                    this.disconnect('O time de ' + this.peerName() + ' não é válido nesta versão.', true);
                    return;
                }
                m.oppTeam = team;
            }
            break;
        case 'result':
            if (m && msg.round === m.round) m.oppResult = msg;
            break;
        case 'rematch':
            if (m && msg.round === m.round) {
                m.oppRematch = true;
                if (this.isHost && m.myRematch) this.startMatch();
            }
            break;
        }
    };

    function validTeam(msg) {
        if (!msg || !Array.isArray(msg.cards)) return null;
        var cards = [];
        for (var i = 0; i < msg.cards.length; i++) {
            var id = Number(msg.cards[i]);
            if (!isDigimonCard(id) || cards.indexOf(id) >= 0) return null;
            cards.push(id);
        }
        if (cards.length < 1 || cards.length > TEAM_SIZE) return null;
        var item = Number(msg.item) || 0;
        if (item && !isItemCard(item)) return null;
        if (teamCost(cards, item) > TEAM_COST) return null;
        return { cards: cards, item: item };
    }

    //-------------------------------------------------------------------------
    // Partida
    //-------------------------------------------------------------------------

    Online.startMatch = function () {
        var round = this.match && !this.match.lost ? this.match.round + 1 : 1;
        var seed = Math.floor(Math.random() * 4294967296) >>> 0;
        this.send({ t: 'start', seed: seed, round: round });
        this.beginMatch(seed, round);
    };

    Online.beginMatch = function (seed, round) {
        var pile = shuffle(this.deck.cards.slice());
        this.match = {
            seed: seed,
            round: round,
            phase: 'draft',     // draft | wait | reveal | duel | result
            hand: pile.splice(0, HAND_SIZE),
            pile: pile,
            team: [],
            marks: [],
            mulligan: false,
            mulliganUsed: false,
            myTeam: null,
            oppTeam: null,
            myResult: null,
            oppResult: null,
            myRematch: false,
            oppRematch: false,
            lost: false
        };
    };

    Online.currentTeamCost = function () {
        var m = this.match;
        return m ? teamCost(m.team, this.deck.item) : 0;
    };

    // Confirmar numa carta da mao: entra no fim do time ou sai dele.
    // Retorna '' se deu certo, ou o motivo.
    Online.toggleTeam = function (id) {
        var m = this.match;
        var index = m.team.indexOf(id);
        if (index >= 0) {
            m.team.splice(index, 1);
            return '';
        }
        if (m.team.length >= TEAM_SIZE) return 'O time já tem ' + TEAM_SIZE + ' Digimons.';
        if (this.currentTeamCost() + cardCost(id) > TEAM_COST) return 'Passa de ' + TEAM_COST + ' pontos.';
        m.team.push(id);
        return '';
    };

    // Marca/desmarca para trocar. Retorna '' se deu certo, ou o motivo.
    Online.toggleMark = function (id) {
        var m = this.match;
        var index = m.marks.indexOf(id);
        if (index >= 0) {
            m.marks.splice(index, 1);
            return '';
        }
        if (m.marks.length >= SWAP_MAX) return 'Só dá para trocar ' + SWAP_MAX + (SWAP_MAX === 1 ? ' carta.' : ' cartas.');
        m.marks.push(id);
        return '';
    };

    // Troca as marcadas: primeiro as cartas ainda nao vistas do deck; se
    // faltar, as devolvidas completam (sorteadas).
    Online.doMulligan = function () {
        var m = this.match;
        var back = m.hand.filter(function (id) {
            return m.marks.indexOf(id) >= 0;
        });
        if (back.length === 0) return;
        shuffle(m.pile);
        var fresh = m.pile.splice(0, Math.min(back.length, m.pile.length));
        shuffle(back);
        while (fresh.length < back.length) fresh.push(back.shift());
        m.pile = m.pile.concat(back);
        m.hand = m.hand.map(function (id) {
            return m.marks.indexOf(id) >= 0 ? fresh.shift() : id;
        });
        m.team = m.team.filter(function (id) {
            return m.hand.indexOf(id) >= 0;
        });
        m.marks = [];
        m.mulligan = false;
        m.mulliganUsed = true;
    };

    Online.confirmTeam = function () {
        var m = this.match;
        m.myTeam = { cards: m.team.slice(), item: this.deck.item };
        m.phase = 'wait';
        this.send({ t: 'team', round: m.round, cards: m.myTeam.cards, item: m.myTeam.item });
    };

    Online.requestRematch = function () {
        var m = this.match;
        if (!m || m.myRematch) return;
        m.myRematch = true;
        this.send({ t: 'rematch', round: m.round });
        if (this.isHost && m.oppRematch) this.startMatch();
    };

    //=========================================================================
    // Estado do jogo enquanto o modo online esta aberto (sem save carregado)
    //=========================================================================

    function setVar(id, value) {
        if (id > 0) $gameVariables.setValue(id, value);
    }

    function deckNameVariable() {
        var m = /^\\v\[(\d+)\]$/i.exec(String(TM.DeckNames[0] || '').trim());
        return m ? Number(m[1]) : 0;
    }

    function freshGameState() {
        DataManager.setupNewGame();
        $gameSystem._dtDeckNames = {};
    }

    // Grupo temporario com as cartas do save e o deck online na posicao 0,
    // para o editor de deck do DT_CardGame. Uma copia de cada carta: o
    // editor nao deixa repetir.
    function preparePartyForEdit() {
        freshGameState();
        setVar(TM.VNMaxDeck, 1);
        setVar(TM.VNMaxCard, DECK_SIZE);
        setVar(TM.VNMaxCost, 9999);
        var deck = Online.deck;
        var slots = deck.cards.slice();
        while (slots.length < DECK_SIZE) slots.push(0);
        $gameParty._items = {};
        Online.owned.forEach(function (id) {
            if (slots.indexOf(id) < 0 && id !== deck.item) $gameParty._items[id] = 1;
        });
        $gameParty._deck = [slots];
        $gameParty._itemCards = [deck.item];
        $gameParty._activeDeck = 0;
        var nameVar = deckNameVariable();
        if (nameVar) $gameVariables.setValue(nameVar, 'Deck online');
        $gameSystem._dtDeckNames = { 0: 'Deck online' };
    }

    function harvestEdit() {
        var slots = ($gameParty._deck && $gameParty._deck[0]) || [];
        var item = ($gameParty._itemCards && $gameParty._itemCards[0]) || 0;
        Online.deck = Online.sanitizeDeck({
            cards: slots.filter(function (id) {
                return id > 0;
            }),
            item: item
        });
        Online.saveDeck();
    }

    function preparePartyForDuel(team) {
        setVar(TM.VNMaxDeck, 1);
        setVar(TM.VNMaxCard, TEAM_SIZE);
        setVar(TM.VNMaxCost, TEAM_COST);
        var ids = team.cards.slice();
        while (ids.length < TEAM_SIZE) ids.push(0);
        $gameParty._deck = [ids];
        $gameParty._itemCards = [team.item || 0];
        $gameParty._activeDeck = 0;
        setVar(TM.VNResult, -1);
    }

    // Quem comeca: mesmas regras do makeOrders do TMCard (custo, velocidade,
    // HP e ataque da primeira carta). No empate o TMCard da a vez ao
    // inimigo, o que nao e simetrico; aqui decide a semente.
    function orderCompare(p, e) {
        var a = p.cost();
        var b = e.cost();
        if (a !== b) return a < b ? 1 : -1;
        a = TM.TypeSpeed[p.cardType(0)];
        b = TM.TypeSpeed[e.cardType(0)];
        if (a !== b && a !== undefined && b !== undefined) return a > b ? 1 : -1;
        a = p.card(0).hp();
        b = e.card(0).hp();
        if (a !== b) return a < b ? 1 : -1;
        a = p.card(0).atk();
        b = e.card(0).atk();
        if (a !== b) return a < b ? 1 : -1;
        return 0;
    }

    // Durante a logica do duelo (Game_CardBattle.update) o Math.random e o
    // da semente: os dois jogos tiram os mesmos numeros na mesma ordem. Os
    // efeitos visuais continuam com o Math.random normal.
    function installDuelRandom(battle, seed) {
        var base = Object.getPrototypeOf(battle).update;
        var rng = seededRandom(seed);
        battle.update = function () {
            var saved = Math.random;
            Math.random = rng;
            try {
                return base.apply(this, arguments);
            } finally {
                Math.random = saved;
            }
        };
    }

    function removeDuelRandom() {
        var battle = CG.battle;
        if (battle && Object.prototype.hasOwnProperty.call(battle, 'update')) delete battle.update;
    }

    function startDuel() {
        var m = Online.match;
        preparePartyForDuel(m.myTeam);
        m.phase = 'duel';
        var opp = m.oppTeam;
        var interpreter = new Game_Interpreter();
        interpreter.pluginCommand('startCardBattle', [Online.peerName(), String(opp.item || 0), opp.cards.join(',')]);
        var battle = CG.battle;
        if (!battle || !battle._playerDeck || !battle._enemyDeck) {
            console.error('DT_CardOnline: o duelo do DT_CardGame não foi capturado.');
            return;
        }
        applyOnlineDuel(battle, Online.playerName, Online.peerName(), m.seed, Online.isHost);
    }

    // Logo depois do setDecks: nomes, quem comeca e o sorteio com semente.
    function applyOnlineDuel(battle, myName, oppName, seed, isHost) {
        battle._playerDeck._userName = myName;
        battle._enemyDeck._userName = oppName;
        var c = orderCompare(battle._playerDeck, battle._enemyDeck);
        var hostFirst = (seed & 1) === 0;
        var first = c > 0 ? true : c < 0 ? false : hostFirst === isHost;
        battle._turn = first;
        battle._firstAttack = first;
        // Mensagens passam sozinhas (DT_CardGame): os dois assistem ao vivo,
        // no mesmo ritmo, sem apertar nada.
        battle._dtAutoMessages = true;
        installDuelRandom(battle, seed);
    }

    function finishDuel() {
        var m = Online.match;
        var battle = CG.battle;
        removeDuelRandom();
        var p = battle && battle._playerDeck;
        var e = battle && battle._enemyDeck;
        m.myResult = {
            t: 'result',
            round: m.round,
            r: $gameVariables.value(TM.VNResult),
            myLose: p ? p.lose : -1,
            oppLose: e ? e.lose : -1,
            myHp: p ? p.hp : -1,
            oppHp: e ? e.hp : -1,
            turns: battle ? battle._turnCount : -1
        };
        m.phase = 'result';
        Online.send(m.myResult);
        if ($gameTemp) $gameTemp._dtCardFadeIn = false;
        BattleManager.replayBgmAndBgs();
    }

    var MIRROR_RESULT = { '0': 0, '1': 2, '2': 1, '3': 3 };

    function resultsAgree(a, b) {
        return MIRROR_RESULT[String(a.r)] === b.r && a.myLose === b.oppLose && a.oppLose === b.myLose &&
            a.myHp === b.oppHp && a.oppHp === b.myHp && a.turns === b.turns;
    }

    function resultInfo(r) {
        switch (r) {
        case 2: return { title: 'VITÓRIA', color: '#9dffb0' };
        case 1: return { title: 'DERROTA', color: UI.POWER };
        case 0: return { title: 'EMPATE', color: UI.ACCENT };
        case 3: return { title: 'TEMPO ESGOTADO', color: UI.GOLD || '#ffc440' };
        }
        return { title: 'DUELO ENCERRADO', color: UI.MUTED };
    }

    //=========================================================================
    // Enderecos desta maquina (Radmin VPN / Hamachi primeiro)
    //=========================================================================

    function localAddresses() {
        if (!_os) return [];
        var list = [];
        var nets = {};
        try {
            nets = _os.networkInterfaces();
        } catch (e) {
            return [];
        }
        Object.keys(nets).forEach(function (name) {
            (nets[name] || []).forEach(function (a) {
                if (!a || a.internal || (a.family !== 'IPv4' && a.family !== 4)) return;
                var ip = a.address;
                if (/^169\.254\./.test(ip) || /loopback/i.test(name)) return;
                var label = 'Rede local';
                var rank = 3;
                if (/radmin/i.test(name) || /^26\./.test(ip)) {
                    label = 'Radmin VPN';
                    rank = 0;
                } else if (/hamachi/i.test(name) || /^25\./.test(ip)) {
                    label = 'Hamachi';
                    rank = 1;
                } else if (/zerotier|tailscale/i.test(name) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)) {
                    label = /tailscale/i.test(name) ? 'Tailscale' : 'ZeroTier';
                    rank = 2;
                }
                list.push({ ip: ip, label: label, rank: rank });
            });
        });
        list.sort(function (a, b) {
            return a.rank - b.rank;
        });
        return list;
    }

    //=========================================================================
    // Desenho
    //=========================================================================

    var HEADER_H = 84;
    var FOOTER_H = 30;
    var EDGE = 25;
    var GAP = 8;
    var COMMAND_H = 56;
    var INTRO_FRAMES = 32;
    var OUTRO_FRAMES = 18;
    var GOOD = '#9dffb0';
    var CHIP_FILL = 'rgba(255, 255, 255, 0.05)';
    var CHIP_STROKE = 'rgba(255, 255, 255, 0.08)';
    var CHIP_FILL_ON = 'rgba(79, 216, 255, 0.20)';

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    function hexToRgba(hex, alpha) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
        if (!m) return hex;
        var n = parseInt(m[1], 16);
        return 'rgba(' + Math.floor(n / 65536) + ', ' + (Math.floor(n / 256) % 256) + ', ' + (n % 256) + ', ' + alpha + ')';
    }

    function fitFont(bitmap, text, maxWidth, size, min) {
        size = Math.round(size);
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    function wrapLines(bitmap, text, maxWidth) {
        var lines = [];
        var current = '';
        String(text).split(/\s+/).forEach(function (word) {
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
        return lines;
    }

    function drawStylePill(bitmap, text, x, y, h, color, fontSize, alignRight) {
        return UI.drawPill(bitmap, text, x, y, h, hexToRgba(color, 0.16), color, color, fontSize, alignRight);
    }

    function drawCross(bitmap, cx, cy, size, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - size, cy - size);
        ctx.lineTo(cx + size, cy + size);
        ctx.moveTo(cx + size, cy - size);
        ctx.lineTo(cx - size, cy + size);
        ctx.stroke();
        ctx.restore();
        bitmap._setDirty();
    }

    // Faces do DT_CardGame ficam prontas de forma assincrona: a janela
    // guarda as que faltam e se redesenha quando todas carregarem.
    function drawFace(win, cardId, x, y, w, h, emptyLabel) {
        var face = cardItem(cardId) ? CG.faceBitmap(cardId, w, h) : CG.emptyBitmap(w, h, emptyLabel || '');
        if (!face._dtReady) {
            win._dtWaitFaces = win._dtWaitFaces || [];
            if (win._dtWaitFaces.indexOf(face) < 0) win._dtWaitFaces.push(face);
            return;
        }
        win.contents.blt(face, 0, 0, face.width, face.height, Math.round(x), Math.round(y));
    }

    function drawBack(win, x, y, w, h) {
        var back = CG.backBitmap(w, h);
        if (back._dtReady === false) {
            win._dtWaitFaces = win._dtWaitFaces || [];
            if (win._dtWaitFaces.indexOf(back) < 0) win._dtWaitFaces.push(back);
            return;
        }
        win.contents.blt(back, 0, 0, back.width, back.height, Math.round(x), Math.round(y));
    }

    function updateFaceWait(win) {
        var list = win._dtWaitFaces;
        if (!list || list.length === 0) return;
        for (var i = 0; i < list.length; i++) {
            if (!list[i]._dtReady) return;
        }
        win._dtWaitFaces = null;
        win.refresh();
    }

    function attachGlow(win) {
        win._dtGlow = new Sprite();
        win._dtGlow.opacity = 0;
        win.addChild(win._dtGlow);
    }

    function updateGlow(win, inset) {
        var glow = win._dtGlow;
        if (!glow) return;
        var index = win.index();
        if (!win.active || !win.visible || index < 0 || index >= win.maxItems() || !win.isOpen()) {
            glow.opacity = 0;
            return;
        }
        var rect = win.itemRect(index);
        if (!glow.bitmap || glow.bitmap.width !== rect.width || glow.bitmap.height !== rect.height) {
            var bitmap = new Bitmap(rect.width, rect.height);
            UI.fillRoundRect(bitmap, inset, inset, rect.width - inset * 2, rect.height - inset * 2, 10, null, UI.ACCENT, 2.5);
            glow.bitmap = bitmap;
        }
        glow.x = win.padding + rect.x;
        glow.y = win.padding + rect.y;
        glow.opacity = 110 + (Math.sin(Graphics.frameCount / 9) + 1) / 2 * 145;
    }

    function drawTag(c, text, x, y, color) {
        c.fontSize = 12;
        c.textColor = color || UI.ACCENT;
        c.drawText(text, x, y, c.width - x, 16);
    }

    function drawDivider(c, y) {
        c.fillRect(14, y, c.width - 28, 1, 'rgba(255, 255, 255, 0.10)');
    }

    function positionShort(index) {
        return 'P' + (index + 1);
    }

    //=========================================================================
    // Janelas
    //=========================================================================

    // Lista de comandos em "chips" (vertical ou em linha).
    function Window_DTOnlineCommand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOnlineCommand.prototype = Object.create(Window_Command.prototype);
    Window_DTOnlineCommand.prototype.constructor = Window_DTOnlineCommand;

    Window_DTOnlineCommand.prototype.initialize = function (x, y, width, height, horizontal) {
        this._dtW = width;
        this._dtH = height;
        this._horizontal = !!horizontal;
        this._commands = [];
        Window_Command.prototype.initialize.call(this, x, y);
        UI.skinWindow(this);
        attachGlow(this);
    };

    Window_DTOnlineCommand.prototype.windowWidth = function () {
        return this._dtW;
    };

    Window_DTOnlineCommand.prototype.windowHeight = function () {
        return this._dtH;
    };

    Window_DTOnlineCommand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTOnlineCommand.prototype.maxCols = function () {
        return this._horizontal ? Math.max(1, this.maxItems()) : 1;
    };

    Window_DTOnlineCommand.prototype.itemHeight = function () {
        return this._horizontal ? this.contentsHeight() : 44;
    };

    Window_DTOnlineCommand.prototype.spacing = function () {
        return GAP;
    };

    // commands: [{ name, symbol, enabled }]
    Window_DTOnlineCommand.prototype.setCommands = function (commands) {
        var key = JSON.stringify(commands);
        if (key === this._commandsKey) return;
        this._commandsKey = key;
        var symbol = this.currentSymbol();
        this._commands = commands;
        this.refresh();
        var index = this.findSymbol(symbol);
        if (index < 0) index = 0;
        for (var i = 0; i < this.maxItems() && !this.isCommandEnabled(index); i++) index = (index + 1) % this.maxItems();
        this.select(this.maxItems() > 0 ? index : -1);
    };

    Window_DTOnlineCommand.prototype.makeCommandList = function () {
        (this._commands || []).forEach(function (c) {
            this.addCommand(c.name, c.symbol, c.enabled !== false);
        }, this);
    };

    Window_DTOnlineCommand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTOnlineCommand.prototype.update = function () {
        Window_Command.prototype.update.call(this);
        updateGlow(this, 2);
    };

    Window_DTOnlineCommand.prototype.select = function (index) {
        var last = this.index();
        Window_Command.prototype.select.call(this, index);
        if (last === index || !this.contents) return;
        if (last >= 0 && last < this.maxItems()) this.redrawItem(last);
        if (index >= 0 && index < this.maxItems()) this.redrawItem(index);
    };

    Window_DTOnlineCommand.prototype.drawItem = function (index) {
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index() && this.active;
        var enabled = this.isCommandEnabled(index);
        var symbol = this.commandSymbol(index);
        var name = this.commandName(index);
        // "Confirmar time" disponivel fica marcado mesmo com o foco na mao.
        var ready = enabled && symbol === 'confirm';
        UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10,
            selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : ready ? GOOD : CHIP_STROKE, ready && !selected ? 2 : 1.5);
        c.paintOpacity = enabled && (this.active || ready) ? 255 : 120;
        var exit = symbol === 'exit' || symbol === 'leave';
        fitFont(c, name, rect.width - (exit ? 50 : 24), 16, 12);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        var lw = c.measureTextWidth(name);
        if (this._horizontal) {
            var gx = rect.x + Math.floor((rect.width - ((exit ? 22 : 0) + lw)) / 2);
            if (exit) drawCross(c, gx + 6, rect.y + rect.height / 2, 6, UI.MUTED);
            c.drawText(name, gx + (exit ? 22 : 0), rect.y, lw + 4, rect.height);
        } else {
            if (exit) {
                drawCross(c, rect.x + 22, rect.y + rect.height / 2, 6, UI.MUTED);
            } else {
                c.fillRect(rect.x + 18, rect.y + rect.height / 2 - 3, 6, 6, enabled ? UI.ACCENT : UI.MUTED);
            }
            c.drawText(name, rect.x + 40, rect.y, rect.width - 50, rect.height);
        }
        c.paintOpacity = 255;
        this.resetFontSettings();
    };

    // Ativada no meio do update de outra janela, a lista leria a mesma tecla
    // no mesmo frame (ex.: o Cancelar da mao ativava os comandos e eles
    // voltavam para a mao na hora). Por isso ela so responde no frame seguinte.
    Window_DTOnlineCommand.prototype.activate = function () {
        Window_Command.prototype.activate.call(this);
        this._dtActivatedAt = Graphics.frameCount;
        this.refresh();
    };

    // Espera soltar o Confirmar (foco que pula sozinho para os comandos).
    Window_DTOnlineCommand.prototype.waitRelease = function () {
        this._dtWaitRelease = true;
    };

    Window_DTOnlineCommand.prototype.processHandling = function () {
        if (this._dtActivatedAt === Graphics.frameCount) return;
        if (this._dtWaitRelease) {
            if (Input.isPressed('ok') || TouchInput.isPressed()) return;
            this._dtWaitRelease = false;
        }
        Window_Command.prototype.processHandling.call(this);
    };

    // Em linha: Cima devolve o controle (handler 'up'), se houver.
    Window_DTOnlineCommand.prototype.processCursorMove = function () {
        if (this._horizontal && this.isOpenAndActive() && this._dtActivatedAt !== Graphics.frameCount &&
            Input.isTriggered('up') && this.isHandled('up')) {
            SoundManager.playCursor();
            this.callHandler('up');
            return;
        }
        Window_Command.prototype.processCursorMove.call(this);
    };

    Window_DTOnlineCommand.prototype.deactivate = function () {
        Window_Command.prototype.deactivate.call(this);
        if (this.contents) this.refresh();
    };

    //-------------------------------------------------------------------------
    // Painel com texto livre (regras, sala)
    //-------------------------------------------------------------------------

    function Window_DTOnlinePanel() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOnlinePanel.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTOnlinePanel.prototype.constructor = Window_DTOnlinePanel;

    Window_DTOnlinePanel.prototype.initialize = function (x, y, width, height, drawFn) {
        this._drawFn = drawFn;
        this._key = null;
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, width, height);
        this.refresh();
    };

    Window_DTOnlinePanel.prototype.setKey = function (key) {
        if (key === this._key) return;
        this._key = key;
        this.refresh();
    };

    Window_DTOnlinePanel.prototype.refresh = function () {
        var c = this.contents;
        if (!c) return;
        c.clear();
        this.drawPanel();
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        if (this._drawFn) this._drawFn(this, c);
        this.resetFontSettings();
    };

    Window_DTOnlinePanel.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        updateFaceWait(this);
    };

    //-------------------------------------------------------------------------
    // Pergunta com campo de texto (IP da sala)
    //-------------------------------------------------------------------------

    function Window_DTOnlineAsk() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOnlineAsk.prototype = Object.create(UI.Window_DTPanel.prototype);
    Window_DTOnlineAsk.prototype.constructor = Window_DTOnlineAsk;

    var ASK_W = 560;
    var ASK_H = 190;

    Window_DTOnlineAsk.prototype.initialize = function () {
        var x = Math.floor((Graphics.boxWidth - ASK_W) / 2);
        var y = Math.floor((Graphics.boxHeight - ASK_H) / 2) - 20;
        UI.Window_DTPanel.prototype.initialize.call(this, x, y, ASK_W, ASK_H);
        this._input = null;
        this._callback = null;
        this.visible = false;
    };

    Window_DTOnlineAsk.prototype.isAsking = function () {
        return !!this._input;
    };

    Window_DTOnlineAsk.prototype.start = function (title, hint, value, callback, maxLength) {
        this._title = title;
        this._hint = hint;
        this._callback = callback;
        this.visible = true;
        this.refresh();
        var input = document.createElement('input');
        input.type = 'text';
        if (maxLength) input.maxLength = maxLength;
        input.value = value || '';
        input.spellcheck = false;
        input.autocomplete = 'off';
        var s = input.style;
        s.position = 'fixed';
        s.zIndex = 100;
        s.boxSizing = 'border-box';
        s.margin = '0';
        s.padding = '0 12px';
        s.border = '2px solid ' + UI.ACCENT;
        s.borderRadius = '10px';
        s.outline = 'none';
        s.background = 'rgba(8, 16, 34, 0.96)';
        s.color = '#ffffff';
        s.fontFamily = 'GameFont, sans-serif';
        var self = this;
        var stop = function (e) {
            e.stopPropagation();
        };
        input.addEventListener('keydown', function (e) {
            e.stopPropagation();
            if (e.key === 'Enter') {
                e.preventDefault();
                self.finish(true);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                self.finish(false);
            }
        });
        input.addEventListener('mousedown', stop);
        input.addEventListener('touchstart', stop);
        input.addEventListener('wheel', stop);
        document.body.appendChild(input);
        this._input = input;
        this.placeInput();
        setTimeout(function () {
            if (self._input === input) {
                input.focus();
                input.select();
            }
        }, 0);
    };

    Window_DTOnlineAsk.prototype.placeInput = function () {
        var input = this._input;
        var canvas = Graphics._canvas;
        if (!input || !canvas) return;
        var rect = canvas.getBoundingClientRect();
        var k = rect.width / Graphics.width;
        var x = this.x + this.padding + 24;
        var y = this.y + this.padding + 74;
        var w = this.width - this.padding * 2 - 48;
        var h = 44;
        input.style.left = Math.round(rect.left + x * k) + 'px';
        input.style.top = Math.round(rect.top + y * k) + 'px';
        input.style.width = Math.round(w * k) + 'px';
        input.style.height = Math.round(h * k) + 'px';
        input.style.fontSize = Math.round(22 * k) + 'px';
    };

    Window_DTOnlineAsk.prototype.finish = function (accepted) {
        if (!this._input) return;
        var value = this._input.value;
        this.cancelInput();
        this.visible = false;
        Input.clear();
        TouchInput.clear();
        var callback = this._callback;
        this._callback = null;
        if (callback) callback(accepted, value);
    };

    Window_DTOnlineAsk.prototype.cancelInput = function () {
        if (this._input && this._input.parentNode) this._input.parentNode.removeChild(this._input);
        this._input = null;
    };

    Window_DTOnlineAsk.prototype.update = function () {
        UI.Window_DTPanel.prototype.update.call(this);
        if (!this._input) return;
        this.placeInput();
        if (document.activeElement !== this._input) this._input.focus();
    };

    Window_DTOnlineAsk.prototype.refresh = function () {
        var c = this.contents;
        c.clear();
        UI.fillRoundRect(c, 1, 1, c.width - 2, c.height - 2, 14, 'rgba(8, 16, 34, 0.97)', UI.ACCENT, 2);
        UI.drawCorners(c, 4, 4, c.width - 8, c.height - 8, 14, UI.ACCENT);
        drawTag(c, 'DUELO ONLINE', 24, 14);
        c.fontSize = 22;
        c.textColor = '#ffffff';
        c.drawText(this._title || '', 24, 32, c.width - 48, 30);
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText(this._hint || '', 24, 128, c.width - 48, 20);
        c.drawText('Enter: confirmar      Esc: cancelar', 24, 148, c.width - 48, 20);
        this.resetFontSettings();
    };

    //-------------------------------------------------------------------------
    // Mao (cartas compradas)
    //-------------------------------------------------------------------------

    function Window_DTOnlineHand() {
        this.initialize.apply(this, arguments);
    }

    Window_DTOnlineHand.prototype = Object.create(Window_Selectable.prototype);
    Window_DTOnlineHand.prototype.constructor = Window_DTOnlineHand;

    Window_DTOnlineHand.prototype.initialize = function (x, y, width, height) {
        Window_Selectable.prototype.initialize.call(this, x, y, width, height);
        UI.skinWindow(this);
        attachGlow(this);
        this.refresh();
    };

    Window_DTOnlineHand.prototype.standardPadding = function () {
        return 10;
    };

    Window_DTOnlineHand.prototype.hand = function () {
        return Online.match ? Online.match.hand : [];
    };

    Window_DTOnlineHand.prototype.maxItems = function () {
        return this.hand().length;
    };

    Window_DTOnlineHand.prototype.maxCols = function () {
        return Math.max(1, HAND_SIZE);
    };

    Window_DTOnlineHand.prototype.spacing = function () {
        return 10;
    };

    Window_DTOnlineHand.prototype.itemHeight = function () {
        return this.contentsHeight();
    };

    Window_DTOnlineHand.prototype.updateCursor = function () {
        this.setCursorRect(0, 0, 0, 0);
    };

    Window_DTOnlineHand.prototype.update = function () {
        Window_Selectable.prototype.update.call(this);
        updateGlow(this, 2);
        updateFaceWait(this);
    };

    Window_DTOnlineHand.prototype.item = function () {
        return this.hand()[this.index()] || 0;
    };

    Window_DTOnlineHand.prototype.activate = function () {
        Window_Selectable.prototype.activate.call(this);
        this._dtActivatedAt = Graphics.frameCount;
    };

    Window_DTOnlineHand.prototype.processHandling = function () {
        if (this._dtActivatedAt === Graphics.frameCount) return;
        Window_Selectable.prototype.processHandling.call(this);
    };

    // Baixo leva aos comandos (Trocar cartas / Confirmar time).
    Window_DTOnlineHand.prototype.processCursorMove = function () {
        if (this.isOpenAndActive() && this._dtActivatedAt !== Graphics.frameCount &&
            Input.isTriggered('down') && this.isHandled('down')) {
            SoundManager.playCursor();
            this.callHandler('down');
            return;
        }
        Window_Selectable.prototype.processCursorMove.call(this);
    };

    Window_DTOnlineHand.prototype.refresh = function () {
        if (!this.contents) return;
        this.contents.clear();
        this.drawAllItems();
    };

    Window_DTOnlineHand.prototype.drawItem = function (index) {
        var m = Online.match;
        var id = this.hand()[index];
        var rect = this.itemRect(index);
        var c = this.contents;
        var selected = index === this.index() && this.active;
        var pos = m.team.indexOf(id);
        var marked = m.marks.indexOf(id) >= 0;
        var stroke = marked ? UI.POWER : pos >= 0 ? UI.ACCENT : selected ? UI.ACCENT_SOFT : CHIP_STROKE;
        UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 12,
            selected ? CHIP_FILL_ON : CHIP_FILL, stroke, pos >= 0 || marked ? 2 : 1.5);
        var fw = Math.min(rect.width - 12, Math.floor((rect.height - 84) / 1.5));
        var fh = Math.round(fw * 1.5);
        var fx = rect.x + Math.floor((rect.width - fw) / 2);
        var fy = rect.y + 32;
        var tag = pos >= 0 ? 'POSIÇÃO ' + (pos + 1) : marked ? 'TROCAR' : '';
        if (tag) {
            c.fontSize = 12;
            var tw = c.measureTextWidth(tag) + 20;
            drawStylePill(c, tag, rect.x + Math.floor((rect.width - tw) / 2), rect.y + 8, 20, marked ? UI.POWER : UI.ACCENT, 12, false);
        }
        c.paintOpacity = marked ? 120 : 255;
        drawFace(this, id, fx, fy, fw, fh, '');
        c.paintOpacity = 255;
        var name = cardName(id);
        fitFont(c, name, rect.width - 12, 16, 11);
        c.textColor = selected ? '#ffffff' : '#d8e4f0';
        c.drawText(name, rect.x + 6, fy + fh + 6, rect.width - 12, 22, 'center');
        var data = CG.cardData(id);
        var ty = fy + fh + 28;
        var tw2 = rect.width - 12;
        if (data) {
            c.fontSize = 12;
            c.textColor = CG.attributeColor(data);
            c.drawText(CG.attributeName(data), rect.x + 6, ty, tw2, 18, 'center');
        }
        c.fontSize = 13;
        c.textColor = '#ffffff';
        c.drawText(cardCost(id) + (cardCost(id) === 1 ? ' ponto' : ' pontos'), rect.x + 6, ty + 18, tw2, 18, 'center');
        // Nomes das habilidades na area que sobra embaixo.
        var sy = ty + 44;
        if (data && sy + 30 < rect.y + rect.height) {
            c.fillRect(rect.x + 10, sy - 6, rect.width - 20, 1, 'rgba(255, 255, 255, 0.10)');
            [['ATIVA', data.unitSkill], ['PASSIVA', data.partySkill]].forEach(function (pair) {
                if (sy + 30 > rect.y + rect.height - 4) return;
                c.fontSize = 10;
                c.textColor = UI.MUTED;
                c.drawText(pair[0], rect.x + 6, sy, tw2, 14, 'center');
                var skillName = pair[1] && pair[1].name ? pair[1].name : '—';
                fitFont(c, skillName, tw2, 12, 9);
                c.textColor = pair[1] && pair[1].name ? '#d8e4f0' : UI.MUTED;
                c.drawText(skillName, rect.x + 6, sy + 13, tw2, 16, 'center');
                sy += 34;
            });
        }
        this.resetFontSettings();
    };

    //=========================================================================
    // Telas
    //=========================================================================

    function makeLayout(leftRatio) {
        var w = Graphics.boxWidth;
        var h = Graphics.boxHeight;
        var footerY = h - FOOTER_H - 8;
        var bodyY = 12 + HEADER_H - 9 + GAP;
        var bodyH = footerY - 6 - bodyY;
        var innerW = w - EDGE * 2;
        var leftW = Math.floor((innerW - GAP) * leftRatio);
        var rightX = EDGE + leftW + GAP;
        return {
            body: { x: EDGE, y: bodyY, w: innerW, h: bodyH },
            left: { x: EDGE, y: bodyY, w: leftW, h: bodyH },
            right: { x: rightX, y: bodyY, w: w - EDGE - rightX, h: bodyH },
            footer: { x: EDGE, y: footerY, w: innerW, h: FOOTER_H }
        };
    }

    function skinRect(p) {
        return { x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 };
    }

    function panelRect(p) {
        return { x: p.x - 9, y: p.y - 9, w: p.w + 18, h: p.h + 18 };
    }

    function createChrome(scene, info) {
        // A foto da tela anterior (titulo ou duelo) vazava pelo rodape.
        if (scene._backgroundSprite) scene._backgroundSprite.visible = false;
        scene._dtFrame = 0;
        scene._dtFade = 0;
        scene._dtOutro = null;
        scene._dtHintText = null;
        scene._dtHeaderKey = null;
        var index = scene.getChildIndex(scene._windowLayer);
        scene._dtDimmer = UI.createMenuBackdrop();
        scene.addChildAt(scene._dtDimmer, index++);
        scene._dtHeader = new UI.Window_DTMenuHeader(16, 12, Graphics.boxWidth - 32, HEADER_H, info);
        scene._dtHeader.alpha = 0;
        scene.addChildAt(scene._dtHeader, index++);
        var f = scene._dtLayout.footer;
        scene._dtFooter = new Sprite(new Bitmap(f.w, f.h));
        scene._dtFooter.x = f.x;
        scene._dtFooter.y = f.y;
        scene._dtFooter.opacity = 0;
        scene.addChildAt(scene._dtFooter, index++);
        scene._dtFooterDot = UI.createDotSprite(UI.ACCENT);
        scene._dtFooterDot.x = f.x + 18;
        scene._dtFooterDot.y = f.y + f.h / 2;
        scene._dtFooterDot.opacity = 0;
        scene.addChildAt(scene._dtFooterDot, index++);
        var bmp = new Bitmap(Graphics.boxWidth, 24);
        bmp.gradientFillRect(0, 0, bmp.width, 12, 'rgba(79, 216, 255, 0)', 'rgba(79, 216, 255, 0.35)', true);
        bmp.gradientFillRect(0, 12, bmp.width, 12, 'rgba(79, 216, 255, 0.35)', 'rgba(79, 216, 255, 0)', true);
        scene._dtScanline = new Sprite(bmp);
        scene._dtScanline.opacity = 0;
        scene.addChild(scene._dtScanline);
    }

    function addSlide(scene, win, dx, delay) {
        scene._dtSlides = scene._dtSlides || [];
        win._dtOutroDir = dx < 0 ? -1 : 1;
        win.alpha = 0;
        scene._dtSlides.push({ win: win, x: win.x, dx: dx, delay: delay });
    }

    function setHint(scene, text) {
        if (scene._dtHintText === text) return;
        scene._dtHintText = text;
        var bmp = scene._dtFooter.bitmap;
        bmp.clear();
        UI.fillRoundRect(bmp, 1, 1, bmp.width - 2, bmp.height - 2, bmp.height / 2 - 1, 'rgba(8, 16, 34, 0.80)', UI.ACCENT_SOFT, 1.5);
        bmp.fontSize = 13;
        bmp.textColor = UI.ACCENT;
        bmp.drawText('D-TERMINAL OS', 34, 0, 160, bmp.height);
        bmp.fontSize = 14;
        bmp.textColor = UI.MUTED;
        bmp.drawText(text, 150, 0, bmp.width - 170, bmp.height, 'center');
    }

    function updateChrome(scene, hint) {
        if (!scene._dtHeader) return;
        scene._dtFrame++;
        if (scene._dtOutro !== null) {
            updateOutro(scene);
        } else {
            updateIntro(scene);
        }
        var key = scene.dtHeaderKey ? scene.dtHeaderKey() : '';
        if (key !== scene._dtHeaderKey) {
            scene._dtHeaderKey = key;
            scene._dtHeader.refresh();
        }
        setHint(scene, hint);
        scene._dtFooterDot.opacity = (110 + (Math.sin(Graphics.frameCount / 10) + 1) / 2 * 145) * scene._dtFade;
    }

    function updateIntro(scene) {
        var f = scene._dtFrame;
        if (f > INTRO_FRAMES + 20) return;
        var e0 = ease(f / 14);
        scene._dtHeader.alpha = e0;
        scene._dtFooter.opacity = 255 * e0;
        scene._dtFade = e0;
        (scene._dtSlides || []).forEach(function (s) {
            var e = ease((f - s.delay) / 18);
            s.win.x = s.x + Math.round((1 - e) * s.dx);
            s.win.alpha = e;
        });
        var line = scene._dtScanline;
        var t = f / INTRO_FRAMES;
        line.y = -24 + t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function startOutro(scene) {
        if (!scene._dtHeader || scene._dtOutro !== null) return;
        scene._dtOutro = 0;
        var from = { header: scene._dtHeader.alpha, windows: [] };
        scene._windowLayer.children.forEach(function (win) {
            if (win.deactivate) win.deactivate();
            from.windows.push({ win: win, x: win.x, alpha: win.alpha, dir: win._dtOutroDir || 0 });
        });
        scene._dtOutroFrom = from;
    }

    function updateOutro(scene) {
        var f = Math.min(++scene._dtOutro, OUTRO_FRAMES);
        var from = scene._dtOutroFrom;
        var kSide = 1 - ease(f / 11);
        var kAll = 1 - ease((f - 6) / (OUTRO_FRAMES - 6));
        from.windows.forEach(function (e) {
            e.win.x = e.x + Math.round((1 - kSide) * 40 * e.dir);
            e.win.alpha = e.alpha * kSide;
        });
        scene._dtHeader.alpha = from.header * kAll;
        scene._dtFade = kAll;
        scene._dtFooter.opacity = 255 * kAll;
        scene._dtDimmer.opacity = 255 * kAll;
        var line = scene._dtScanline;
        var t = f / OUTRO_FRAMES;
        line.y = Graphics.boxHeight - t * (Graphics.boxHeight + 24);
        line.opacity = t < 1 ? 255 * (1 - t) : 0;
    }

    function chromeBusy(scene) {
        return scene._dtOutro !== null && scene._dtOutro !== undefined && scene._dtOutro < OUTRO_FRAMES;
    }

    //=========================================================================
    // Scene_DTOnlineSave — escolha do save (tela de Carregar do DT_SaveMenu)
    //=========================================================================

    function Scene_DTOnlineSave() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTOnlineSave.prototype = Object.create(Scene_Load.prototype);
    Scene_DTOnlineSave.prototype.constructor = Scene_DTOnlineSave;

    Scene_DTOnlineSave.prototype.create = function () {
        Scene_Load.prototype.create.call(this);
        var header = this._dtHeader;
        if (header && header._info) {
            header._info.tag = 'DUELO ONLINE';
            header._info.title = 'Escolha o save';
            if (COMMAND_ICON) header._info.icon = COMMAND_ICON;
            header.refresh();
        }
        this.limitDTOnlineActions();
    };

    // So "Usar as cartas deste save" no popup do arquivo.
    Scene_DTOnlineSave.prototype.limitDTOnlineActions = function () {
        var win = this._actionWindow;
        if (!win || !win.makeCommandList) return;
        var baseMake = win.makeCommandList;
        win.makeCommandList = function () {
            baseMake.call(this);
            this._list = this._list.filter(function (command) {
                return command.symbol === 'load';
            });
            this._list.forEach(function (command) {
                command.name = 'Usar as cartas deste save';
            });
        };
        win.refresh();
        if (win.windowHeight) win.height = win.windowHeight();
        win.refresh();
    };

    Scene_DTOnlineSave.prototype.firstSavefileIndex = function () {
        var last = Number(loadStore().lastSave) || 0;
        if (last > 0 && last <= DataManager.maxSavefiles() && DataManager.loadSavefileInfo(last)) return last - 1;
        return Scene_Load.prototype.firstSavefileIndex.call(this);
    };

    Scene_DTOnlineSave.prototype.dtHeaderSubtitle = function () {
        return 'Só as cartas do save escolhido valem no duelo online';
    };

    Scene_DTOnlineSave.prototype.onSavefileOk = function () {
        Scene_Load.prototype.onSavefileOk.call(this);
        if (this._actionWindow && this._actionWindow.select) this._actionWindow.select(0);
    };

    Scene_DTOnlineSave.prototype.performActionLoad = function () {
        var id = this.savefileId();
        var info = readSaveCards(id);
        if (info.error) {
            console.warn('DT_CardOnline: ' + info.error);
            this.onLoadFailure();
            return;
        }
        SoundManager.playOk();
        freshGameState();
        Online.useSave(id, info);
        Online.setNotice(null);
        SceneManager.goto(Scene_DTOnlineLobby);
    };

    //=========================================================================
    // Scene_DTOnlineLobby — sala de duelo
    //=========================================================================

    function Scene_DTOnlineLobby() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTOnlineLobby.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTOnlineLobby.prototype.constructor = Scene_DTOnlineLobby;

    var LOBBY_LEFT = 0.36;

    Scene_DTOnlineLobby.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        if (Online.editing) {
            Online.editing = false;
            harvestEdit();
        }
        removeDuelRandom();
        this._dtLayout = makeLayout(LOBBY_LEFT);
        this.createDTWindows();
        var scene = this;
        createChrome(this, {
            icon: COMMAND_ICON,
            tag: 'DUELO ONLINE',
            title: 'Sala de Duelo',
            subtitle: function () {
                return Online.playerName + '  ·  Arquivo ' + (Online.saveId < 10 ? '0' : '') + Online.saveId;
            },
            right: function () {
                return [{ text: scene.statusLabel() }];
            }
        });
    };

    Scene_DTOnlineLobby.prototype.createDTWindows = function () {
        var L = this._dtLayout;
        var cmdH = 6 * 44 + 20;
        var cr = skinRect({ x: L.left.x, y: L.left.y, w: L.left.w, h: cmdH });
        this._commandWindow = new Window_DTOnlineCommand(cr.x, cr.y, cr.w, cr.h, false);
        this._commandWindow.setHandler('edit', this.onEdit.bind(this));
        this._commandWindow.setHandler('host', this.onHost.bind(this));
        this._commandWindow.setHandler('join', this.onJoin.bind(this));
        this._commandWindow.setHandler('name', this.onName.bind(this));
        this._commandWindow.setHandler('save', this.onChangeSave.bind(this));
        this._commandWindow.setHandler('stop', this.onStop.bind(this));
        this._commandWindow.setHandler('exit', this.onExit.bind(this));
        this._commandWindow.setHandler('cancel', this.onCancel.bind(this));
        this.addWindow(this._commandWindow);
        addSlide(this, this._commandWindow, -40, 6);

        var rulesY = L.left.y + cmdH + GAP;
        var rr = panelRect({ x: L.left.x, y: rulesY, w: L.left.w, h: L.left.y + L.left.h - rulesY });
        this._rulesWindow = new Window_DTOnlinePanel(rr.x, rr.y, rr.w, rr.h, drawRules);
        this.addWindow(this._rulesWindow);
        addSlide(this, this._rulesWindow, -40, 8);

        var ir = panelRect(L.right);
        this._infoWindow = new Window_DTOnlinePanel(ir.x, ir.y, ir.w, ir.h, drawLobbyInfo);
        this.addWindow(this._infoWindow);
        addSlide(this, this._infoWindow, 40, 9);

        this._askWindow = new Window_DTOnlineAsk();
        this.addChild(this._askWindow);

        this.refreshCommands();
        this._commandWindow.activate();
    };

    Scene_DTOnlineLobby.prototype.refreshCommands = function () {
        var ready = Online.isDeckReady();
        var commands;
        if (Online.status === 'idle') {
            commands = [
                { name: 'Editar deck online', symbol: 'edit' },
                { name: 'Criar sala', symbol: 'host', enabled: ready && Online.isAvailable() },
                { name: 'Entrar numa sala', symbol: 'join', enabled: ready && Online.isAvailable() },
                { name: 'Mudar nome', symbol: 'name' },
                { name: 'Trocar de save', symbol: 'save' },
                { name: 'Voltar ao título', symbol: 'exit' }
            ];
        } else {
            commands = [
                { name: Online.status === 'hosting' ? 'Fechar a sala' : 'Cancelar', symbol: 'stop' },
                { name: 'Voltar ao título', symbol: 'exit' }
            ];
        }
        this._commandWindow.setCommands(commands);
    };

    Scene_DTOnlineLobby.prototype.statusLabel = function () {
        switch (Online.status) {
        case 'hosting': return 'Sala aberta';
        case 'connecting': return 'Conectando';
        case 'connected': return 'Conectado';
        }
        return Online.isAvailable() ? 'Offline' : 'Rede indisponível';
    };

    Scene_DTOnlineLobby.prototype.onEdit = function () {
        Online.editing = true;
        preparePartyForEdit();
        new Game_Interpreter().pluginCommand('startDeckEdit', []);
    };

    Scene_DTOnlineLobby.prototype.onHost = function () {
        Online.host();
        this.refreshCommands();
        this._commandWindow.activate();
    };

    Scene_DTOnlineLobby.prototype.onJoin = function () {
        var scene = this;
        this._commandWindow.deactivate();
        var last = loadStore().lastAddress || '';
        this._askMode = 'join';
        this._askWindow.start('Entrar numa sala', 'IP de quem criou a sala (ex.: 26.12.34.56). Porta ' + PORT + '.', last, function (ok, value) {
            if (ok && String(value).trim()) {
                Online.join(value);
            } else {
                SoundManager.playCancel();
            }
            scene.refreshCommands();
            scene._commandWindow.activate();
        });
    };

    Scene_DTOnlineLobby.prototype.onName = function () {
        var scene = this;
        this._commandWindow.deactivate();
        this._askMode = 'name';
        var hint = 'Até 16 letras. Vazio volta ao nome do save (' + (Online.saveName || 'Jogador') + ').';
        this._askWindow.start('Seu nome na sala', hint, Online.playerName, function (ok, value) {
            if (ok) {
                Online.setPlayerName(value);
                SoundManager.playOk();
            } else {
                SoundManager.playCancel();
            }
            scene.refreshCommands();
            scene._commandWindow.activate();
        }, 16);
    };

    Scene_DTOnlineLobby.prototype.onStop = function () {
        Online.leave();
        this.refreshCommands();
        this._commandWindow.activate();
    };

    Scene_DTOnlineLobby.prototype.onChangeSave = function () {
        Online.leave();
        SceneManager.goto(Scene_DTOnlineSave);
    };

    Scene_DTOnlineLobby.prototype.onExit = function () {
        Online.leave();
        Online.setNotice(null);
        Online.match = null;
        freshGameState();
        this.popScene();
    };

    Scene_DTOnlineLobby.prototype.onCancel = function () {
        if (Online.status !== 'idle') {
            this.onStop();
        } else {
            this.onExit();
        }
    };

    Scene_DTOnlineLobby.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        if (this._dtOutro === null) {
            this.refreshCommands();
            this._infoWindow.setKey(lobbyKey());
            var m = Online.match;
            if (Online.isConnected() && m && !m.lost && m.phase === 'draft' && !SceneManager.isSceneChanging()) {
                SoundManager.playOk();
                SceneManager.goto(Scene_DTOnlineMatch);
            }
        }
        updateChrome(this, this.dtHint());
    };

    Scene_DTOnlineLobby.prototype.dtHeaderKey = function () {
        return this.statusLabel() + '|' + Online.playerName;
    };

    Scene_DTOnlineLobby.prototype.dtHint = function () {
        if (this._askWindow.isAsking()) {
            if (this._askMode === 'name') return 'Digite o nome      Enter: salvar      Esc: cancelar';
            return 'Digite o IP      Enter: conectar      Esc: cancelar';
        }
        if (Online.status === 'hosting') return 'Aguardando o outro jogador entrar      Cancelar: fechar a sala';
        if (Online.status === 'connecting') return 'Conectando...      Cancelar: desistir';
        return 'Cima / Baixo: escolher      Confirmar: selecionar      Cancelar: voltar ao título';
    };

    Scene_DTOnlineLobby.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        startOutro(this);
    };

    Scene_DTOnlineLobby.prototype.terminate = function () {
        Scene_MenuBase.prototype.terminate.call(this);
        if (this._askWindow) this._askWindow.cancelInput();
    };

    Scene_DTOnlineLobby.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    function lobbyKey() {
        var n = Online.notice;
        // O relogio no fim redesenha a cada ~10 s (enderecos novos de VPN).
        return [Online.status, Online.target, Online.deck.cards.join(','), Online.deck.item, n ? n.text : '', Math.floor(Graphics.frameCount / 300)].join('|');
    }

    function drawRules(win, c) {
        var x = 18;
        var y = 14;
        drawTag(c, 'REGRAS DO DUELO ONLINE', x, y);
        y += 24;
        var lines = [
            'Deck: ' + DECK_SIZE + ' Digimons diferentes + item (opcional).',
            'Você compra ' + HAND_SIZE + ' e pode trocar até ' + SWAP_MAX + (SWAP_MAX === 1 ? ' carta' : ' delas') + ', uma vez.',
            'Time: até ' + TEAM_SIZE + ' Digimons, na ordem que escolher, e o item.',
            'Limite de ' + TEAM_COST + ' pontos (o item conta).',
            'Sem recompensa: o save não muda.'
        ];
        c.fontSize = 13;
        lines.forEach(function (text) {
            wrapLines(c, text, c.width - x * 2 - 14).forEach(function (line, i) {
                if (y > c.height - 20) return;
                if (i === 0) c.fillRect(x, y + 8, 5, 5, UI.ACCENT);
                c.textColor = '#d8e4f0';
                c.drawText(line, x + 14, y, c.width - x * 2 - 14, 18);
                y += 18;
            });
            y += 3;
        });
    }

    function drawLobbyInfo(win, c) {
        var x = 18;
        var w = c.width - x * 2;
        var y = 12;
        // Deck online
        drawTag(c, 'DECK ONLINE', x, y);
        var ready = Online.isDeckReady();
        drawStylePill(c, ready ? 'PRONTO' : 'INCOMPLETO', x + w, y - 2, 20, ready ? GOOD : UI.MUTED, 11, true);
        y += 26;
        var n = DECK_SIZE + 1;
        var gap = 8;
        var fw = Math.min(76, Math.floor((w - gap * (n - 1) - 8) / n));
        var fh = Math.round(fw * 1.5);
        var fx = x + Math.floor((w - (fw * n + gap * (n - 1) + 8)) / 2);
        for (var i = 0; i < n; i++) {
            var itemSlot = i === DECK_SIZE;
            if (itemSlot) fx += 8;
            var id = itemSlot ? Online.deck.item : Online.deck.cards[i] || 0;
            drawFace(win, id, fx, y, fw, fh, '');
            c.fontSize = 11;
            c.textColor = UI.ACCENT;
            c.drawText(itemSlot ? 'Item' : String(i + 1), fx, y + fh + 2, fw, 16, 'center');
            fx += fw + gap;
        }
        y += fh + 24;
        var problems = Online.deckProblems();
        c.fontSize = 14;
        if (problems.length > 0) {
            c.textColor = UI.POWER;
            c.drawText(problems.join(' ') + ' Use "Editar deck online".', x, y, w, 20);
        } else {
            c.textColor = '#d8e4f0';
            var itemCost = cardCost(Online.deck.item);
            c.drawText(Online.deck.item ? 'Pronto para duelar. O item gasta ' + itemCost + (itemCost === 1 ? ' ponto' : ' pontos') + ' do time.' : 'Pronto para duelar (sem carta de item).', x, y, w, 20);
        }
        y += 30;
        drawDivider(c, y);
        y += 12;

        // Conexao
        drawTag(c, 'CONEXÃO', x, y);
        var pill = { idle: ['OFFLINE', UI.MUTED], hosting: ['SALA ABERTA', UI.ACCENT], connecting: ['CONECTANDO', UI.GOLD || '#ffc440'], connected: ['CONECTADO', GOOD] }[Online.status];
        drawStylePill(c, pill[0], x + w, y - 2, 20, pill[1], 11, true);
        y += 26;
        var text;
        if (!Online.isAvailable()) {
            text = 'O duelo online só funciona na versão para PC.';
        } else if (Online.status === 'hosting') {
            text = 'Sala aberta na porta ' + PORT + '. Passe um dos endereços abaixo para o seu amigo e espere ele entrar.';
        } else if (Online.status === 'connecting') {
            text = 'Conectando a ' + Online.target + '...';
        } else if (Online.status === 'connected') {
            text = 'Conectado com ' + Online.peerName() + '. Começando o duelo...';
        } else if (!ready) {
            text = 'Complete o deck online para criar ou entrar numa sala.';
        } else {
            text = 'Crie uma sala e passe o seu IP para o amigo, ou entre na sala dele com o IP que ele passar.';
        }
        c.fontSize = 15;
        c.textColor = '#ffffff';
        wrapLines(c, text, w).slice(0, 3).forEach(function (line) {
            c.drawText(line, x, y, w, 22);
            y += 22;
        });
        y += 8;
        var addresses = localAddresses();
        drawTag(c, 'SEUS ENDEREÇOS', x, y, UI.MUTED);
        y += 20;
        if (addresses.length === 0) {
            c.fontSize = 14;
            c.textColor = UI.MUTED;
            c.drawText('Nenhuma rede encontrada. Abra o Radmin VPN.', x, y, w, 20);
            y += 22;
        }
        addresses.slice(0, 4).forEach(function (a) {
            c.fontSize = 17;
            c.textColor = a.rank === 0 ? UI.ACCENT : '#ffffff';
            c.drawText(a.ip, x, y, 220, 22);
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText(a.label, x + 200, y, w - 200, 22);
            y += 24;
        });
        // Aviso (erro de conexao etc.)
        var notice = Online.notice;
        if (notice) {
            c.fontSize = 14;
            var lines = wrapLines(c, notice.text, w - 24).slice(0, 2);
            var bh = lines.length * 20 + 14;
            var by = c.height - bh - 10;
            var color = notice.bad ? UI.POWER : UI.ACCENT;
            UI.fillRoundRect(c, x - 4, by, w + 8, bh, 10, hexToRgba(color, 0.12), color, 1.5);
            c.textColor = '#ffffff';
            lines.forEach(function (line, i) {
                c.drawText(line, x + 8, by + 7 + i * 20, w - 16, 20);
            });
        }
    }

    //=========================================================================
    // Editor do deck online: o Scene_DTDeckEdit do DT_CardGame, aberto
    // direto nas posicoes (8 Digimon + item)
    //=========================================================================

    function onlineDeckCount() {
        var slots = ($gameParty._deck && $gameParty._deck[0]) || [];
        return slots.filter(function (id) {
            return id > 0;
        }).length;
    }

    function editorMissing() {
        var list = [];
        var missing = DECK_SIZE - onlineDeckCount();
        if (missing > 0) list.push(missing + (missing === 1 ? ' Digimon' : ' Digimons'));
        return list;
    }

    function patchEditor(scene) {
        var slots = scene._slotWindow;
        var header = scene._dtHeader;
        if (header && header._info) {
            header._info.tag = 'DUELO ONLINE';
            header._info.title = 'Deck online';
        }
        scene.dtHeaderSubtitle = function () {
            var missing = editorMissing();
            var item = $gameParty._itemCards && $gameParty._itemCards[0];
            var tail = (item ? 'com item' : 'item opcional') + '  ·  sem cópias';
            if (missing.length === 0) return 'Deck completo: ' + DECK_SIZE + ' Digimons  ·  ' + tail;
            return 'Falta: ' + missing.join(' e ') + '  ·  ' + tail;
        };
        scene.dtHeaderRight = function () {
            return [{ text: Online.owned.length + (Online.owned.length === 1 ? ' carta no save' : ' cartas no save') }];
        };
        scene.dtHeaderKey = function () {
            return this.dtHeaderSubtitle();
        };
        var baseHint = scene.dtHint;
        scene.dtHint = function () {
            if (this._slotWindow.active) return 'Esq. / Dir.: posição      Confirmar: trocar carta      Cancelar: salvar e voltar';
            return baseHint.call(this);
        };
        // O editor liga o Cancelar na criacao da janela (bind): troca o
        // handler, senao o Cancelar cai na lista de decks do jogo normal.
        scene.onSlotCancel = function () {
            this.popScene();
        };
        slots.setHandler('cancel', scene.onSlotCancel.bind(scene));
        // Ha um so deck e o nome e fixo: a lista de decks (escondida) nao
        // pode receber o Confirmar das posicoes e abrir o popup
        // "Editar cartas / Renomear" por cima da escolha das cartas.
        scene.onDeckCommand = function () {
            this.onDeckOk();
        };
        scene.onCommandCancel = function () {
            this.closeDeckCommand();
            this._slotWindow.activate();
        };
        scene._deckWindow.deactivate();
        // 8 posicoes nao cabem com a face de 64 px: a face encolhe.
        slots.drawItem = function (index) {
            var rect = this.itemRect(index);
            var c = this.contents;
            var selected = index === this.index();
            UI.fillRoundRect(c, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10,
                selected ? CHIP_FILL_ON : CHIP_FILL, selected ? UI.ACCENT_SOFT : CHIP_STROKE, 1.5);
            var itemSlot = this.isItemCardSlot(index);
            c.fontSize = 12;
            c.textColor = UI.ACCENT;
            c.drawText(itemSlot ? 'Item' : String(index + 1), rect.x, rect.y + 3, rect.width, 16, 'center');
            var card = this.itemAt(index);
            var fw = Math.min(64, rect.width - 8);
            var fh = Math.min(96, Math.round(fw * 1.5));
            drawFace(this, card ? card.id : 0, rect.x + (rect.width - fw) / 2, rect.y + 21, fw, fh, '');
            this.resetFontSettings();
        };
        slots.drawCost = function () {
            var c = this.contents;
            var y = this.itemHeight() + 4;
            var count = onlineDeckCount();
            var item = $gameParty._itemCards && $gameParty._itemCards[0];
            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText('Time no duelo: até ' + TEAM_COST + ' pontos', 4, y, c.width - 8, 20);
            c.fontSize = 15;
            c.textColor = count === DECK_SIZE ? GOOD : '#ffffff';
            c.drawText(count + ' / ' + DECK_SIZE + (item ? ' + item' : ''), 4, y, c.width - 8, 20, 'right');
            UI.drawBar(c, 4, y + 22, c.width - 8, 8, count / DECK_SIZE);
            this.resetFontSettings();
        };
        scene.onDeckOk();
    }

    var _SceneManager_onSceneCreate = SceneManager.onSceneCreate;
    SceneManager.onSceneCreate = function () {
        _SceneManager_onSceneCreate.call(this);
        var scene = this._scene;
        if (Online.editing && scene && scene._slotWindow && scene._deckWindow && scene.onDeckOk) {
            try {
                patchEditor(scene);
            } catch (e) {
                console.error('DT_CardOnline: não foi possível ajustar o editor de deck.', e);
            }
        }
    };

    //=========================================================================
    // Scene_DTOnlineMatch — montar o time, revelar, duelo e resultado
    //=========================================================================

    function Scene_DTOnlineMatch() {
        this.initialize.apply(this, arguments);
    }

    Scene_DTOnlineMatch.prototype = Object.create(Scene_MenuBase.prototype);
    Scene_DTOnlineMatch.prototype.constructor = Scene_DTOnlineMatch;

    var MATCH_LEFT = 0.5;
    var TEAM_H = 118;
    var REVEAL_FRAMES = 150;

    Scene_DTOnlineMatch.prototype.create = function () {
        Scene_MenuBase.prototype.create.call(this);
        ImageManager.reserveSystem('IconSet');
        this._match = Online.match;
        if (this._match && this._match.phase === 'duel') finishDuel();
        this._revealFrame = 0;
        this._flash = null;
        this._dtLayout = makeLayout(MATCH_LEFT);
        this.createDTWindows();
        var scene = this;
        createChrome(this, {
            icon: COMMAND_ICON,
            tag: 'DUELO ONLINE',
            title: 'Duelo',
            subtitle: function () {
                return scene.headerSubtitle();
            },
            right: function () {
                return [{ text: 'Rodada ' + (scene._match ? scene._match.round : 1) }];
            }
        });
        this.refreshAll();
    };

    Scene_DTOnlineMatch.prototype.createDTWindows = function () {
        var L = this._dtLayout;
        var handH = L.left.h - TEAM_H - COMMAND_H - GAP * 2;
        var hr = skinRect({ x: L.left.x, y: L.left.y, w: L.left.w, h: handH });
        this._handWindow = new Window_DTOnlineHand(hr.x, hr.y, hr.w, hr.h);
        this._handWindow.setHandler('ok', this.onHandOk.bind(this));
        this._handWindow.setHandler('cancel', this.onHandCancel.bind(this));
        this._handWindow.setHandler('down', this.onHandDown.bind(this));
        this.addWindow(this._handWindow);
        addSlide(this, this._handWindow, -40, 6);

        var teamY = L.left.y + handH + GAP;
        var tr = panelRect({ x: L.left.x, y: teamY, w: L.left.w, h: TEAM_H });
        this._teamWindow = new Window_DTOnlinePanel(tr.x, tr.y, tr.w, tr.h, drawTeamStrip);
        this.addWindow(this._teamWindow);
        addSlide(this, this._teamWindow, -40, 7);

        var vr = panelRect({ x: L.left.x, y: L.left.y, w: L.left.w, h: handH + GAP + TEAM_H });
        this._versusWindow = new Window_DTOnlinePanel(vr.x, vr.y, vr.w, vr.h, drawVersus);
        this.addWindow(this._versusWindow);
        addSlide(this, this._versusWindow, -40, 6);

        var cmdY = teamY + TEAM_H + GAP;
        var cr = skinRect({ x: L.left.x, y: cmdY, w: L.left.w, h: COMMAND_H });
        this._commandWindow = new Window_DTOnlineCommand(cr.x, cr.y, cr.w, cr.h, true);
        this._commandWindow.setHandler('mulligan', this.onMulligan.bind(this));
        this._commandWindow.setHandler('swap', this.onSwap.bind(this));
        this._commandWindow.setHandler('swapCancel', this.onSwapCancel.bind(this));
        this._commandWindow.setHandler('confirm', this.onConfirm.bind(this));
        this._commandWindow.setHandler('rematch', this.onRematch.bind(this));
        this._commandWindow.setHandler('leave', this.onLeave.bind(this));
        this._commandWindow.setHandler('cancel', this.onCommandCancel.bind(this));
        this._commandWindow.setHandler('up', this.onCommandCancel.bind(this));
        this._commandWindow.deactivate();
        this.addWindow(this._commandWindow);
        addSlide(this, this._commandWindow, -40, 8);

        var dr = panelRect(L.right);
        this._detailWindow = new CG.Window_DTCardDetail(dr.x, dr.y, dr.w, dr.h);
        this.addWindow(this._detailWindow);
        addSlide(this, this._detailWindow, 40, 9);
        if (CG.linkDetailScroll) CG.linkDetailScroll(this._handWindow, this._detailWindow);
    };

    Scene_DTOnlineMatch.prototype.phase = function () {
        var m = this._match;
        if (!m) return 'none';
        if (m.phase === 'draft' && m.mulligan) return 'mulligan';
        return m.phase;
    };

    Scene_DTOnlineMatch.prototype.isLost = function () {
        return !this._match || this._match.lost || !Online.isConnected();
    };

    // Janelas e comandos de acordo com a fase.
    Scene_DTOnlineMatch.prototype.refreshAll = function () {
        var m = this._match;
        var phase = this.phase();
        var drafting = phase === 'draft' || phase === 'mulligan' || phase === 'wait';
        var lost = this.isLost();
        this._handWindow.visible = drafting && !!m;
        this._teamWindow.visible = drafting && !!m;
        this._versusWindow.visible = !drafting || !m;
        var commands;
        if (!m) {
            commands = [{ name: 'Voltar à sala', symbol: 'leave' }];
        } else if (phase === 'result') {
            commands = [
                { name: m.myRematch ? 'Aguardando...' : 'Revanche', symbol: 'rematch', enabled: !lost && !m.myRematch },
                { name: 'Sair da sala', symbol: 'leave' }
            ];
        } else if (lost) {
            commands = [{ name: 'Voltar à sala', symbol: 'leave' }];
        } else if (phase === 'mulligan') {
            commands = [
                { name: 'Trocar marcadas (' + m.marks.length + '/' + SWAP_MAX + ')', symbol: 'swap', enabled: m.marks.length > 0 },
                { name: 'Cancelar troca', symbol: 'swapCancel' }
            ];
        } else if (phase === 'draft') {
            commands = [
                { name: m.mulliganUsed ? 'Troca usada' : 'Trocar cartas', symbol: 'mulligan', enabled: !m.mulliganUsed },
                { name: 'Confirmar (' + m.team.length + '/' + TEAM_SIZE + ')', symbol: 'confirm', enabled: m.team.length > 0 },
                { name: 'Sair da sala', symbol: 'leave' }
            ];
        } else {
            commands = [{ name: 'Sair da sala', symbol: 'leave' }];
        }
        this._commandWindow.setCommands(commands);
        var handKey = m ? [m.hand.join(','), m.team.join(','), m.marks.join(','), this._handWindow.active, this._handWindow.index()].join('|') : '';
        if (handKey !== this._handKey) {
            this._handKey = handKey;
            this._handWindow.refresh();
        }
        this._teamWindow.setKey(this.teamKey());
        this._versusWindow.setKey(this.versusKey());
        this.updateFocus();
    };

    // Quem recebe o controle: a mao (montando) ou os comandos.
    Scene_DTOnlineMatch.prototype.updateFocus = function () {
        var phase = this.phase();
        var hand = this._handWindow;
        var cmd = this._commandWindow;
        var canHand = (phase === 'draft' || phase === 'mulligan') && !this.isLost();
        if (!canHand && hand.active) {
            hand.deactivate();
            hand.refresh();
        }
        if (!hand.active && !cmd.active && phase !== 'reveal' && phase !== 'duel') {
            if (canHand) {
                if (hand.index() < 0) hand.select(0);
                hand.activate();
                hand.refresh();
            } else {
                cmd.activate();
            }
        }
        if (phase === 'reveal' && cmd.active) cmd.deactivate();
    };

    Scene_DTOnlineMatch.prototype.teamKey = function () {
        var m = this._match;
        if (!m) return '';
        return [this.phase(), m.team.join(','), m.marks.join(','), m.mulliganUsed, this.isLost(), Online.notice ? Online.notice.text : '', this._flash ? this._flash.text : ''].join('|');
    };

    Scene_DTOnlineMatch.prototype.versusKey = function () {
        var m = this._match;
        if (!m) return 'none|' + (Online.notice ? Online.notice.text : '');
        return [this.phase(), !!m.oppTeam, m.myResult ? m.myResult.r : '', !!m.oppResult, m.oppRematch, m.myRematch, this.isLost(), Online.notice ? Online.notice.text : ''].join('|');
    };

    Scene_DTOnlineMatch.prototype.headerSubtitle = function () {
        return Online.playerName + '  vs  ' + Online.peerName();
    };

    Scene_DTOnlineMatch.prototype.dtHeaderKey = function () {
        return this.headerSubtitle() + '|' + (this._match ? this._match.round : 0);
    };

    Scene_DTOnlineMatch.prototype.flash = function (text) {
        SoundManager.playBuzzer();
        this._flash = { text: text, until: Graphics.frameCount + 120 };
    };

    Scene_DTOnlineMatch.prototype.onHandOk = function () {
        var m = this._match;
        var id = this._handWindow.item();
        if (!id) return;
        if (m.mulligan) {
            var why = Online.toggleMark(id);
            if (why) {
                this.flash(why);
                this._handWindow.activate();
                this.refreshAll();
                return;
            }
        } else {
            var before = m.team.length;
            var reason = Online.toggleTeam(id);
            if (reason) {
                this.flash(reason);
                this._handWindow.activate();
                this.refreshAll();
                return;
            }
            // Time completo: o cursor vai direto para "Confirmar time".
            if (m.team.length === TEAM_SIZE && before < TEAM_SIZE) {
                this._flash = null;
                this.focusCommands('confirm');
                this._commandWindow.waitRelease();
                return;
            }
        }
        this._flash = null;
        this._handWindow.activate();
        this.refreshAll();
    };

    // Foco nos comandos, com o cursor no comando indicado (se disponivel).
    Scene_DTOnlineMatch.prototype.focusCommands = function (symbol) {
        var hand = this._handWindow;
        var cmd = this._commandWindow;
        hand.deactivate();
        hand.refresh();
        cmd.activate();
        this.refreshAll();
        var index = cmd.findSymbol(symbol);
        if (index >= 0 && cmd.isCommandEnabled(index)) cmd.select(index);
    };

    Scene_DTOnlineMatch.prototype.preferredCommand = function () {
        var m = this._match;
        if (this.phase() === 'mulligan') return m.marks.length > 0 ? 'swap' : 'swapCancel';
        return m.team.length > 0 ? 'confirm' : m.mulliganUsed ? 'confirm' : 'mulligan';
    };

    Scene_DTOnlineMatch.prototype.onHandDown = function () {
        this.focusCommands(this.preferredCommand());
    };

    // Cancelar na mao: no modo troca, desiste da troca; senao vai aos comandos.
    Scene_DTOnlineMatch.prototype.onHandCancel = function () {
        if (this._match && this._match.mulligan) {
            this._match.mulligan = false;
            this._match.marks = [];
            this.refreshAll();
            this._handWindow.activate();
            this._handWindow.refresh();
            return;
        }
        this.focusCommands(this.preferredCommand());
    };

    Scene_DTOnlineMatch.prototype.onCommandCancel = function () {
        var phase = this.phase();
        if ((phase === 'draft' || phase === 'mulligan') && !this.isLost()) {
            this._commandWindow.deactivate();
            this._handWindow.activate();
            this._handWindow.refresh();
            return;
        }
        this._commandWindow.activate();
    };

    Scene_DTOnlineMatch.prototype.backToHand = function () {
        this._commandWindow.deactivate();
        this.refreshAll();
        this._handWindow.activate();
        this._handWindow.refresh();
    };

    Scene_DTOnlineMatch.prototype.onMulligan = function () {
        this._match.mulligan = true;
        this._match.marks = [];
        this.backToHand();
    };

    Scene_DTOnlineMatch.prototype.onSwap = function () {
        Online.doMulligan();
        SoundManager.playEquip();
        this.backToHand();
    };

    Scene_DTOnlineMatch.prototype.onSwapCancel = function () {
        this._match.mulligan = false;
        this._match.marks = [];
        this.backToHand();
    };

    Scene_DTOnlineMatch.prototype.onConfirm = function () {
        Online.confirmTeam();
        SoundManager.playEquip();
        this._commandWindow.deactivate();
        this.refreshAll();
        this._commandWindow.activate();
    };

    Scene_DTOnlineMatch.prototype.onRematch = function () {
        Online.requestRematch();
        this.refreshAll();
        this._commandWindow.activate();
    };

    Scene_DTOnlineMatch.prototype.onLeave = function () {
        if (Online.socket) Online.leave();
        Online.match = null;
        Online.setNotice(null);
        SceneManager.goto(Scene_DTOnlineLobby);
    };

    Scene_DTOnlineMatch.prototype.update = function () {
        Scene_MenuBase.prototype.update.call(this);
        if (this._dtOutro === null) this.updateMatch();
        updateChrome(this, this.dtHint());
    };

    Scene_DTOnlineMatch.prototype.updateMatch = function () {
        var m = this._match;
        // Nova rodada (revanche): a tela recomeca.
        if (Online.match && Online.match !== m && Online.match.phase === 'draft') {
            SceneManager.goto(Scene_DTOnlineMatch);
            return;
        }
        if (!m) return;
        if (this._flash && Graphics.frameCount > this._flash.until) this._flash = null;
        if (m.phase === 'wait' && m.oppTeam && !this.isLost()) {
            m.phase = 'reveal';
            this._revealFrame = 0;
            SoundManager.playOk();
        }
        if (m.phase === 'reveal') {
            // Sem pular: os dois jogos comecam o duelo juntos (ao vivo).
            this._revealFrame++;
            if (this.isLost()) {
                m.phase = 'wait';
            } else if (this._revealFrame >= REVEAL_FRAMES) {
                startDuel();
                return;
            }
        }
        this.updateTouchFocus();
        this.refreshAll();
        this.updateDetail();
    };

    // Clique na outra janela (mao ou comandos) passa o foco para ela e
    // seleciona o que foi clicado; o clique seguinte confirma.
    Scene_DTOnlineMatch.prototype.updateTouchFocus = function () {
        if (!TouchInput.isTriggered()) return;
        var phase = this.phase();
        if ((phase !== 'draft' && phase !== 'mulligan') || this.isLost()) return;
        var hand = this._handWindow;
        var cmd = this._commandWindow;
        var from = hand.active ? hand : cmd.active ? cmd : null;
        var to = from === hand ? cmd : from === cmd ? hand : null;
        if (!to || !to.visible) return;
        var index = to.hitTest(to.canvasToLocalX(TouchInput.x), to.canvasToLocalY(TouchInput.y));
        if (index < 0) return;
        from.deactivate();
        if (from.refresh) from.refresh();
        to.activate();
        to.select(index);
        if (to.refresh) to.refresh();
        SoundManager.playCursor();
    };

    Scene_DTOnlineMatch.prototype.updateDetail = function () {
        var m = this._match;
        var id = 0;
        var phase = this.phase();
        if (phase === 'draft' || phase === 'mulligan' || phase === 'wait') {
            id = this._handWindow.item();
        } else if (m && m.oppTeam) {
            id = m.oppTeam.cards[0];
        }
        if (id) this._detailWindow.setCard(id, 'card');
    };

    Scene_DTOnlineMatch.prototype.dtHint = function () {
        var phase = this.phase();
        if (this.isLost() && phase !== 'result') return 'Confirmar: voltar à sala';
        if (this._commandWindow.active) {
            if (phase === 'draft' || phase === 'mulligan') return 'Esq. / Dir.: escolher      Confirmar: selecionar      Cima / Cancelar: voltar às cartas';
            return 'Esq. / Dir.: escolher      Confirmar: selecionar';
        }
        switch (phase) {
        case 'mulligan': return 'Confirmar: marcar / desmarcar      Baixo: trocar marcadas      Cancelar: desistir da troca';
        case 'draft': return 'Confirmar: pôr / tirar do time      Baixo: Confirmar / Trocar cartas';
        case 'reveal': return 'O duelo começa em instantes...';
        }
        return '';
    };

    Scene_DTOnlineMatch.prototype.stop = function () {
        Scene_MenuBase.prototype.stop.call(this);
        startOutro(this);
    };

    Scene_DTOnlineMatch.prototype.isBusy = function () {
        return chromeBusy(this) || Scene_MenuBase.prototype.isBusy.call(this);
    };

    // Faixa do time: P1-P3 + item, custo e situacao.
    function drawTeamStrip(win, c) {
        var scene = SceneManager._scene;
        var m = Online.match;
        if (!m) return;
        var x = 16;
        var fw = 44;
        var fh = 66;
        var y = c.height - fh - 8;
        drawTag(c, 'SEU TIME', x, 8);
        var fx = x;
        for (var i = 0; i <= TEAM_SIZE; i++) {
            var itemSlot = i === TEAM_SIZE;
            if (itemSlot) fx += 8;
            var id = itemSlot ? Online.deck.item : m.team[i] || 0;
            drawFace(win, id, fx, y, fw, fh, '');
            c.fontSize = 10;
            c.textColor = UI.ACCENT;
            c.drawText(itemSlot ? 'Item' : positionShort(i), fx, y - 14, fw, 14, 'center');
            fx += fw + 8;
        }
        var bx = fx + 14;
        var bw = c.width - bx - 16;
        var cost = Online.currentTeamCost();
        c.fontSize = 13;
        c.textColor = UI.MUTED;
        c.drawText('Pontos', bx, 10, bw, 20);
        c.fontSize = 18;
        c.textColor = cost > TEAM_COST ? UI.POWER : '#ffffff';
        c.drawText(cost + ' / ' + TEAM_COST, bx, 8, bw, 24, 'right');
        UI.drawBar(c, bx, 36, bw, 8, cost / TEAM_COST);
        var text;
        var color = UI.MUTED;
        var flash = scene && scene._flash;
        if (flash) {
            text = flash.text;
            color = UI.POWER;
        } else if (scene && scene.isLost && scene.isLost()) {
            text = Online.notice ? Online.notice.text : 'A conexão caiu.';
            color = UI.POWER;
        } else if (m.phase === 'wait') {
            text = 'Time confirmado. Aguardando ' + Online.peerName() + '.';
            color = UI.ACCENT;
        } else if (m.mulligan) {
            text = 'Marque até ' + SWAP_MAX + ' e desça em "Trocar marcadas".';
            color = UI.POWER;
        } else if (m.team.length === 0) {
            text = 'Confirmar numa carta põe ela no time (até ' + TEAM_SIZE + ', em ordem).';
        } else if (m.team.length >= TEAM_SIZE) {
            text = 'Time completo! Desça e confirme.';
            color = GOOD;
        } else {
            text = 'Ponha mais ou desça e confirme.';
        }
        c.fontSize = 12;
        c.textColor = color;
        wrapLines(c, text, bw).slice(0, 4).forEach(function (line, k) {
            c.drawText(line, bx, 50 + k * 16, bw, 16);
        });
    }

    function drawTeamRow(win, c, label, team, y, color) {
        var x = 20;
        var w = c.width - 40;
        drawTag(c, label, x, y, color);
        y += 20;
        var fw = 74;
        var fh = 111;
        var gap = 12;
        var total = fw * (TEAM_SIZE + 1) + gap * TEAM_SIZE + 10;
        var fx = x + Math.floor((w - total) / 2);
        for (var i = 0; i <= TEAM_SIZE; i++) {
            var itemSlot = i === TEAM_SIZE;
            if (itemSlot) fx += 10;
            var id = team ? (itemSlot ? team.item : team.cards[i] || 0) : -1;
            if (id < 0) {
                drawBack(win, fx, y, fw, fh);
            } else {
                drawFace(win, id, fx, y, fw, fh, '');
            }
            c.fontSize = 11;
            c.textColor = UI.ACCENT;
            c.drawText(itemSlot ? 'Item' : positionShort(i), fx, y + fh + 2, fw, 16, 'center');
            fx += fw + gap;
        }
        return y + fh + 22;
    }

    // Times lado a lado (revelacao e resultado).
    function drawVersus(win, c) {
        var m = Online.match;
        var scene = SceneManager._scene;
        var x = 20;
        var w = c.width - 40;
        if (!m) {
            c.fontSize = 18;
            c.textColor = '#ffffff';
            c.drawText(Online.notice ? Online.notice.text : 'A partida acabou.', x, c.height / 2 - 14, w, 28, 'center');
            return;
        }
        var y = 12;
        if (m.phase === 'result' && m.myResult) {
            var info = resultInfo(m.myResult.r);
            c.fontSize = 30;
            c.textColor = info.color;
            c.drawText(info.title, x, y, w, 36, 'center');
            y += 38;
            var check;
            var checkColor = UI.MUTED;
            if (m.oppResult) {
                if (resultsAgree(m.myResult, m.oppResult)) {
                    check = 'Resultado conferido com ' + Online.peerName() + '.';
                    checkColor = GOOD;
                } else {
                    check = 'Os resultados dos dois jogos não bateram (versões diferentes?).';
                    checkColor = UI.POWER;
                }
            } else if (scene && scene.isLost && scene.isLost()) {
                check = Online.notice ? Online.notice.text : 'A conexão caiu.';
                checkColor = UI.POWER;
            } else {
                check = 'Aguardando ' + Online.peerName() + ' terminar o duelo...';
            }
            if (m.oppRematch && !m.myRematch && !(scene && scene.isLost && scene.isLost())) check += '  ' + Online.peerName() + ' quer revanche!';
            fitFont(c, check, w, 14, 11);
            c.textColor = checkColor;
            c.drawText(check, x, y, w, 20, 'center');
            y += 26;
        } else {
            c.fontSize = 22;
            c.textColor = '#ffffff';
            var title = m.phase === 'reveal' ? 'Times revelados!' : 'Aguardando ' + Online.peerName() + '...';
            if (scene && scene.isLost && scene.isLost()) title = Online.notice ? Online.notice.text : 'A conexão caiu.';
            fitFont(c, title, w, 22, 13);
            c.drawText(title, x, y, w, 30, 'center');
            y += 40;
        }
        y = drawTeamRow(win, c, Online.playerName.toUpperCase(), m.myTeam, y, UI.ACCENT);
        drawTeamRow(win, c, Online.peerName().toUpperCase(), m.phase === 'reveal' || m.phase === 'result' || m.phase === 'duel' ? m.oppTeam : null, y, UI.POWER);
    }

    //=========================================================================
    // Tela de titulo
    //=========================================================================

    if (window.DT_TitleScreen) {
        var title = window.DT_TitleScreen;
        if (title.commandIcons && title.commandIcons.dtOnline === undefined) title.commandIcons.dtOnline = String(COMMAND_ICON);
        if (title.commandDescriptions && title.commandDescriptions.dtOnline === undefined) {
            title.commandDescriptions.dtOnline = _net ? COMMAND_DESC : 'Disponível só na versão para PC.';
        }
        if (title.quickReturnScenes) title.quickReturnScenes.push(Scene_DTOnlineLobby, Scene_DTOnlineSave);
    }

    var _Window_TitleCommand_makeCommandList = Window_TitleCommand.prototype.makeCommandList;
    Window_TitleCommand.prototype.makeCommandList = function () {
        _Window_TitleCommand_makeCommandList.call(this);
        var index = this.findSymbol('dtImport');
        if (index < 0) index = this.findSymbol('continue');
        var enabled = !!_net && DataManager.isAnySavefileExists();
        var command = { name: COMMAND_NAME, symbol: 'dtOnline', enabled: enabled, ext: null };
        this._list.splice(index >= 0 ? index + 1 : this._list.length, 0, command);
    };

    var _Scene_Title_createCommandWindow = Scene_Title.prototype.createCommandWindow;
    Scene_Title.prototype.createCommandWindow = function () {
        _Scene_Title_createCommandWindow.call(this);
        this._commandWindow.setHandler('dtOnline', this.commandDTOnline.bind(this));
    };

    Scene_Title.prototype.commandDTOnline = function () {
        this._commandWindow.close();
        SceneManager.push(Scene_DTOnlineSave);
    };

    //=========================================================================
    // API
    //=========================================================================

    window.DTCardOnline = {
        session: Online,
        signature: dataSignature,
        seededRandom: seededRandom,
        orderCompare: orderCompare,
        resultsAgree: resultsAgree,
        localAddresses: localAddresses,
        // Para testes: o mesmo caminho do duelo de verdade.
        _internal: {
            preparePartyForDuel: preparePartyForDuel,
            applyOnlineDuel: applyOnlineDuel,
            removeDuelRandom: removeDuelRandom,
            validTeam: validTeam,
            teamCost: teamCost
        },
        Scene_DTOnlineSave: Scene_DTOnlineSave,
        Scene_DTOnlineLobby: Scene_DTOnlineLobby,
        Scene_DTOnlineMatch: Scene_DTOnlineMatch
    };
})();
