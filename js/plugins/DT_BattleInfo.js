//=============================================================================
// DT_BattleInfo.js
//=============================================================================
/*:
 * @plugindesc v1.1 Janelas de informacao do combate SRPG no Visual
 * DigiTati: inspecao de aliado, condicoes de vitoria/derrota, zonas de
 * campo e o aviso com o nome da habilidade.
 * @author Walter
 *
 * @param Conditions Icon
 * @text Icone das condicoes
 * @type number
 * @desc Icone do painel de condicoes (o mesmo do comando no menu).
 * @default 93
 *
 * @help
 * ============================================================================
 * Informacoes do combate
 * ============================================================================
 *
 * So muda o visual.
 *
 *   Inspecao de aliado   Ao escolher um aliado que nao pode agir agora
 *                        (impedido por um estado), a janela antiga do
 *                        SRPG_StatusWindow da lugar a barra da unidade
 *                        (DT_UnitHud), com o selo IMPEDIDO. Confirmar ou
 *                        Cancelar fecham. Inimigos continuam no
 *                        DT_OpponentInfo; quem ja agiu continua abrindo o
 *                        menu com "Estado".
 *   Vitoria / Derrota    Comando do menu na batalha e no preparo (logo
 *                        abaixo de "Fim do Turno" / "Equipe"), com um
 *                        painel das condicoes. Confirmar ou Cancelar
 *                        fecham.
 *
 *                        As condicoes saem do proprio texto do mapa: o
 *                        "Mostrar Texto" do evento <type:battleStart> no
 *                        formato
 *
 *                          Condição de Vitória：\c[9]Derrotar X\c[0]
 *                          <br><br>
 *                          Condição de Derrota：\c[10]Senji ser derrotado
 *
 *                        e lido no inicio da batalha. Quando o evento chega
 *                        nesse texto, ele aparece no mesmo painel do menu
 *                        (Confirmar continua o evento), no lugar da caixa de
 *                        mensagem. Fica a mensagem normal se houver outro
 *                        texto antes da primeira "Condição de ..." ou uma
 *                        escolha logo depois. Se outro texto nesse formato
 *                        aparecer no meio da batalha (qualquer evento), ele
 *                        passa a valer. Um <br> dentro da mesma secao separa
 *                        duas condicoes. Os dois-pontos podem ser ":" ou
 *                        "："; codigos como \c[n] sao ignorados no painel e
 *                        \V[n] mostra o valor da variavel.
 *
 *                        Ainda vale definir por script (depois do texto):
 *                        $gameSystem.clearSrpgWinLoseCondition();
 *                        $gameSystem.setSrpgWinCondition('texto');
 *                        $gameSystem.setSrpgLoseCondition('texto');
 *   Zonas de campo       Painel ao passar o cursor sobre uma zona
 *                        (SRPG_FieldZones): nome, turnos e descricao.
 *   Nome da habilidade   Os avisos no topo da tela durante a batalha
 *                        (GALV_TimedMessagePopups: nome da habilidade,
 *                        "Executado!", efeitos de fim de turno, vinculos)
 *                        viram um selo no topo.
 *
 * Deve ficar abaixo do DT_DTerminal, DT_MainMenu, DT_UnitHud e dos
 * plugins SRPG e GALV citados.
 */

(function () {
    'use strict';

    var UI = window.DTUI;
    if (!UI || !UI.drawCorners) {
        console.error('DT_BattleInfo: DT_DTerminal e DT_MainMenu precisam estar acima deste plugin.');
        return;
    }

    var params = PluginManager.parameters('DT_BattleInfo');
    var _conditionsIcon = Number(params['Conditions Icon'] || 93);
    var coreParams = PluginManager.parameters('SRPG_core');
    var _textWin = String(coreParams.textSrpgWinCondition || 'Condições de Vitória');
    var _textLose = String(coreParams.textSrpgLoseCondition || 'Condições de Derrota');
    var _textCommand = String(coreParams.textSrpgWinLoseCondition || 'Vitória / Derrota');
    var zoneParams = PluginManager.parameters('SRPG_FieldZones');

    var PANEL_BG = 'rgba(8, 16, 34, 0.96)';
    var GOOD = '#9dffb0';
    var BAD = '#ff9a9a';
    var ENTER_FRAMES = 12;

    function ease(t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - Math.pow(1 - t, 3);
    }

    // Reduz a fonte ate o texto caber (sem passar de min).
    function fitFont(bitmap, text, maxWidth, size, min) {
        bitmap.fontSize = size;
        while (size > min && bitmap.measureTextWidth(text) > maxWidth) {
            size--;
            bitmap.fontSize = size;
        }
    }

    var _measure = null;

    function measureText(text, size) {
        if (!_measure) _measure = new Bitmap(1, 1);
        _measure.fontSize = size;
        return _measure.measureTextWidth(text);
    }

    // Quebra o texto em linhas que cabem em maxWidth.
    function wrapLines(text, size, maxWidth) {
        var lines = [];
        var current = '';
        String(text || '').split(/\s+/).forEach(function (word) {
            if (!word) return;
            var candidate = current ? current + ' ' + word : word;
            if (current && measureText(candidate, size) > maxWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        });
        if (current) lines.push(current);
        return lines;
    }

    // Codigos de texto (\c[2], \i[5], \n<Nome>...) nao entram nos paineis.
    function plainText(text) {
        return String(text || '').replace(/\\n<[^>]*>/gi, '').replace(/\\[A-Za-z]+\[[^\]]*\]/g, '')
            .replace(/\\[{}.|!<>^]/g, '').trim();
    }

    function drawDot(bitmap, cx, cy, r, color) {
        var ctx = bitmap._context;
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bitmap._setDirty();
    }

    // Abre na hora; o conteudo entra com fade e deslize (o MV so mostra o
    // conteudo com a janela totalmente aberta).
    function instantOpen() {
        if (this._opening) {
            this.openness = 255;
            this._opening = false;
            this._dtEnter = 0;
        }
    }

    function updateContentsEnter(win, slide) {
        if (win._dtEnter === undefined || win._dtEnter > ENTER_FRAMES) return;
        var e = ease(win._dtEnter / ENTER_FRAMES);
        win._dtEnter++;
        win.contentsOpacity = 255 * e;
        if (win._windowContentsSprite) {
            win._windowContentsSprite.y = win.padding + Math.round(slide * (1 - e));
        }
    }

    //=========================================================================
    // Inspecao de aliado — a barra da unidade no lugar da janela antiga
    //=========================================================================

    // Aliado inspecionado na batalha (o preparo fica com o DT_UnitHud).
    function inspectedAlly() {
        if (!$gameSystem.isSRPGMode() || $gameSystem.isBattlePhase() === 'battle_prepare') return null;
        if ($gameSystem.isSubBattlePhase() !== 'status_window') return null;
        var event = $gameTemp.activeEvent();
        var unit = event ? $gameSystem.EventToUnit(event.eventId()) : null;
        return unit && unit[0] === 'actor' && unit[1] ? unit : null;
    }

    // Pede a barra pelo flag do SRPG_core (que abre e fecha a janela) e
    // limpa o da janela antiga antes de ela abrir.
    Scene_Map.prototype.dtSyncAllyInspection = function () {
        var unit = inspectedAlly();
        if (unit) {
            $gameSystem.clearSrpgStatusWindowNeedRefresh();
            var flag = $gameSystem.srpgActorCommandStatusWindowNeedRefresh();
            if (!flag || !flag[0] || !flag[1] || flag[1][1] !== unit[1]) {
                $gameSystem.setSrpgActorCommandStatusWindowNeedRefresh(unit);
            }
            this._dtAllyInspect = true;
        } else if (this._dtAllyInspect) {
            this._dtAllyInspect = false;
            // Voltando ao menu da unidade (comando "Estado"), a barra fica.
            if ($gameSystem.isSubBattlePhase() !== 'actor_command_window') {
                $gameSystem.clearSrpgActorCommandStatusWindowNeedRefresh();
            }
        }
    };

    var _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function () {
        this.dtSyncAllyInspection();
        _Scene_Map_update.call(this);
    };

    // Troca no mesmo frame do clique, antes de a janela antiga abrir.
    var _Game_Player_startMapEvent = Game_Player.prototype.startMapEvent;
    Game_Player.prototype.startMapEvent = function (x, y, triggers, normal) {
        _Game_Player_startMapEvent.call(this, x, y, triggers, normal);
        var scene = SceneManager._scene;
        if (scene instanceof Scene_Map && inspectedAlly()) scene.dtSyncAllyInspection();
    };

    // Confirmar passava a pagina da janela antiga; agora fecha, como o
    // Cancelar (SRPG_StatusWindow.updateCallMenu).
    var _Game_Player_triggerAction = Game_Player.prototype.triggerAction;
    Game_Player.prototype.triggerAction = function () {
        if (inspectedAlly() && (Input.isTriggered('ok') || TouchInput.isTriggered())) {
            SoundManager.playCancel();
            $gameSystem.clearSrpgStatusWindowNeedRefresh();
            var scene = SceneManager._scene;
            if ($gameSystem.isActorCommandStatus && $gameSystem.isActorCommandStatus() &&
                    scene && scene._mapSrpgActorCommandWindow) {
                $gameSystem.setSubBattlePhase('actor_command_window');
                scene._mapSrpgActorCommandWindow.activate();
            } else {
                $gameTemp.clearActiveEvent();
                $gameSystem.setSubBattlePhase('normal');
                $gameTemp.clearMoveTable();
            }
            return true;
        }
        return _Game_Player_triggerAction.call(this);
    };

    //=========================================================================
    // Vitoria / Derrota (Window_WinLoseCondition, menu de batalha)
    //=========================================================================

    var COND_W = 560;
    var COND_PAD = 14;
    var COND_HEAD_H = 52;
    var COND_ROW_H = 34;
    var COND_LINE_H = 20;
    var COND_SECTION_H = 30;
    var COND_FONT = 16;
    var COND_TEXT_X = 34;
    var COND_HINT = 'Confirmar / Cancelar: fechar';
    var COND_HINT_MAP = 'Confirmar: continuar';

    // "Condição de Vitória：" / "Condição de Derrota:" (tambem no plural).
    var COND_MARK = /condi(?:ç|c)(?:ão|ao|ões|oes)\s+de\s+(vit(?:ó|o)ria|derrota)\s*[:：]/gi;

    // Texto de um "Mostrar Texto" -> [['win', texto], ['lose', texto]], ou
    // null se ele nao traz condicoes. Um <br> dentro da secao separa duas
    // condicoes; os codigos (\c[n]) ficam guardados como o SRPG_core espera.
    function parseConditions(text) {
        text = String(text || '').replace(/\n/g, ' ');
        var re = new RegExp(COND_MARK.source, 'gi');
        var marks = [];
        var match;
        while ((match = re.exec(text))) {
            marks.push({ type: /^d/i.test(match[1]) ? 'lose' : 'win', start: match.index, end: re.lastIndex });
        }
        if (marks.length === 0) return null;
        var list = [];
        marks.forEach(function (mark, i) {
            var end = i + 1 < marks.length ? marks[i + 1].start : text.length;
            text.slice(mark.end, end).split(/<br>/i).forEach(function (part) {
                part = part.replace(/\s+/g, ' ').trim();
                if (plainText(part)) list.push([mark.type, part]);
            });
        });
        return list;
    }

    // O texto e so de condicoes (nada antes do primeiro "Condição de ...").
    function onlyConditions(text) {
        text = String(text || '').replace(/\n/g, ' ');
        var match = new RegExp(COND_MARK.source, 'i').exec(text);
        return !!match && plainText(text.slice(0, match.index).replace(/<[^>]*>/g, '')) === '';
    }

    // Linhas (401) do "Mostrar Texto" (101) em list[index].
    function messageText(list, index) {
        var lines = [];
        for (var i = index + 1; i < list.length && list[i].code === 401; i++) {
            lines.push(list[i].parameters[0]);
        }
        return lines.join('\n');
    }

    function conditionsInList(list) {
        for (var i = 0; list && i < list.length; i++) {
            if (list[i].code !== 101) continue;
            var parsed = parseConditions(messageText(list, i));
            if (parsed) return parsed;
        }
        return null;
    }

    // Condicoes escritas no evento de inicio de batalha do mapa atual.
    function conditionsFromMap() {
        var events = $gameMap.events();
        for (var i = 0; i < events.length; i++) {
            var data = events[i].event();
            if (!data || String(data.meta.type || '').trim() !== 'battleStart') continue;
            if (events[i].pageIndex() < 0) continue;
            var parsed = conditionsInList(events[i].list());
            if (parsed) return parsed;
        }
        return [];
    }

    function setConditions(system, list) {
        system.clearSrpgWinLoseCondition();
        list.forEach(function (entry) {
            if (entry[0] === 'win') {
                system.setSrpgWinCondition(entry[1]);
            } else {
                system.setSrpgLoseCondition(entry[1]);
            }
        });
    }

    // Saves feitos no meio de uma batalha antes desta versao nao tem a lista.
    function currentConditions() {
        if (!$gameSystem.srpgWinLoseCondition) return [];
        if (!$gameSystem.srpgWinLoseCondition() && $gameSystem.isSRPGMode()) {
            setConditions($gameSystem, conditionsFromMap());
        }
        return $gameSystem.srpgWinLoseCondition() || [];
    }

    // \V[n] e \N[n] viram o valor; o resto dos codigos sai.
    function conditionText(text) {
        text = String(text || '').replace(/\\v\[(\d+)\]/gi, function (all, id) {
            return String($gameVariables.value(Number(id)));
        }).replace(/\\n\[(\d+)\]/gi, function (all, id) {
            var actor = $gameActors.actor(Number(id));
            return actor ? actor.name() : '';
        });
        return plainText(text);
    }

    // Uma condicao longa quebra em mais linhas em vez de encolher a fonte.
    function conditionRowHeight(lines) {
        return COND_ROW_H + (Math.max(1, lines.length) - 1) * COND_LINE_H;
    }

    function conditionSectionHeight(rows) {
        return COND_SECTION_H + rows.reduce(function (sum, lines) {
            return sum + conditionRowHeight(lines);
        }, 0);
    }

    function drawConditionMark(c, x, cy, win) {
        var ctx = c._context;
        ctx.save();
        ctx.strokeStyle = win ? GOOD : BAD;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        if (win) {
            ctx.moveTo(x, cy);
            ctx.lineTo(x + 4, cy + 4);
            ctx.lineTo(x + 11, cy - 5);
        } else {
            ctx.moveTo(x + 1, cy - 5);
            ctx.lineTo(x + 11, cy + 5);
            ctx.moveTo(x + 11, cy - 5);
            ctx.lineTo(x + 1, cy + 5);
        }
        ctx.stroke();
        ctx.restore();
        c._setDirty();
    }

    if (typeof Window_WinLoseCondition !== 'undefined') {
        var WL = Window_WinLoseCondition.prototype;

        WL.standardPadding = function () {
            return COND_PAD;
        };

        WL.dtConditions = function (type) {
            return currentConditions().filter(function (entry) {
                return entry && entry[0] === type;
            }).map(function (entry) {
                return conditionText(entry[1]);
            }).filter(function (text) {
                return text !== '';
            });
        };

        // Cada condicao em linhas que cabem na faixa ('—' se a secao vazia).
        WL.dtRows = function (type) {
            var textW = COND_W - COND_PAD * 2 - COND_TEXT_X - 10;
            var rows = this.dtConditions(type).map(function (text) {
                return wrapLines(text, COND_FONT, textW);
            });
            return rows.length > 0 ? rows : [['—']];
        };

        WL.refresh = function () {
            var wins = this.dtConditions('win');
            var loses = this.dtConditions('lose');
            var empty = wins.length === 0 && loses.length === 0;
            var winRows = this.dtRows('win');
            var loseRows = this.dtRows('lose');
            var bodyH = empty
                ? COND_ROW_H + 8
                : conditionSectionHeight(winRows) + 10 + conditionSectionHeight(loseRows);
            var h = COND_HEAD_H + bodyH + 34 + COND_PAD * 2;
            this.move(Math.floor((Graphics.boxWidth - COND_W) / 2), Math.floor((Graphics.boxHeight - h) / 2), COND_W, h);
            this.createContents();
            var c = this.contents;
            var w = c.width;
            c.clear();

            // Cabecalho: icone do comando + titulo.
            UI.fillRoundRect(c, 0, 0, 40, 40, 10, 'rgba(79, 216, 255, 0.10)', UI.ACCENT_SOFT, 1.5);
            UI.drawIconScaled(c, _conditionsIcon, 4, 4, 32);
            c.fontSize = 12;
            c.textColor = UI.ACCENT;
            c.drawText('D-TERMINAL · BATALHA', 52, -2, w - 52, 20);
            c.fontSize = 22;
            c.textColor = '#ffffff';
            c.drawText('Vitória / Derrota', 52, 14, w - 52, 30);
            c.fillRect(0, COND_HEAD_H - 6, w, 1, UI.ACCENT_SOFT);

            var y = COND_HEAD_H;
            if (empty) {
                c.fontSize = 15;
                c.textColor = UI.MUTED;
                c.drawText('Nenhuma condição definida para esta batalha.', 0, y + 4, w, COND_ROW_H, 'center');
                y += COND_ROW_H + 8;
            } else {
                y = this.dtDrawSection(_textWin, winRows, true, y);
                y = this.dtDrawSection(_textLose, loseRows, false, y + 10);
            }

            c.fontSize = 13;
            c.textColor = UI.MUTED;
            c.drawText(this._dtHint || COND_HINT, 0, c.height - 26, w, 24, 'center');
            this.resetFontSettings();
        };

        WL.dtDrawSection = function (title, rows, win, y) {
            var c = this.contents;
            var w = c.width;
            var textW = w - COND_TEXT_X - 10;
            var color = win ? GOOD : BAD;
            UI.drawPill(c, title.toUpperCase(), 0, y + 2, 22,
                win ? 'rgba(157, 255, 176, 0.14)' : 'rgba(255, 154, 154, 0.14)', color, color, 12, false);
            y += COND_SECTION_H;
            rows.forEach(function (lines) {
                var h = conditionRowHeight(lines) - 4;
                var ty = y + Math.floor((h - lines.length * COND_LINE_H) / 2);
                UI.fillRoundRect(c, 0, y, w, h, 8, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.10)', 1);
                drawConditionMark(c, 12, ty + COND_LINE_H / 2, win);
                c.textColor = '#ffffff';
                lines.forEach(function (line, i) {
                    fitFont(c, line, textW, COND_FONT, 11);
                    c.drawText(line, COND_TEXT_X, ty + i * COND_LINE_H, textW, COND_LINE_H);
                });
                y += conditionRowHeight(lines);
            });
            return y;
        };

        // Painel do DT_MainMenu (skinWindow), mais opaco por ficar sobre o
        // menu, + cantoneiras.
        var _WL_update = WL.update;
        WL.update = function () {
            if (this._dtPanel && this._dtSkinFill !== PANEL_BG) {
                this._dtSkinFill = PANEL_BG;
                this._dtSkinStroke = UI.ACCENT_SOFT;
                this._dtPanel._w = -1;
            }
            _WL_update.call(this);
            if (!this._dtCorners) {
                this._dtCorners = new Sprite();
                this.addChild(this._dtCorners);
            }
            var sprite = this._dtCorners;
            sprite.visible = this.isOpen();
            if (sprite._w !== this.width || sprite._h !== this.height) {
                sprite._w = this.width;
                sprite._h = this.height;
                sprite.bitmap = new Bitmap(this.width, this.height);
                UI.drawCorners(sprite.bitmap, 4, 4, this.width - 8, this.height - 8, 12, UI.ACCENT);
            }
        };

        // Condicoes: lidas do texto do mapa no inicio da batalha (o evento
        // battleStart so roda depois, pelo interpretador) e limpas no fim.
        var _Game_System_startSRPG = Game_System.prototype.startSRPG;
        Game_System.prototype.startSRPG = function () {
            _Game_System_startSRPG.apply(this, arguments);
            setConditions(this, conditionsFromMap());
        };

        var _Game_System_endSRPG = Game_System.prototype.endSRPG;
        Game_System.prototype.endSRPG = function () {
            _Game_System_endSRPG.apply(this, arguments);
            this.clearSrpgWinLoseCondition();
        };

        // Texto de condicoes mostrado durante a batalha passa a valer e
        // aparece no painel, em vez da caixa de mensagem.
        var _Game_Interpreter_command101 = Game_Interpreter.prototype.command101;
        Game_Interpreter.prototype.command101 = function () {
            if ($gameSystem.isSRPGMode() && !$gameMessage.isBusy()) {
                var text = messageText(this._list, this._index);
                var parsed = parseConditions(text);
                if (parsed) {
                    setConditions($gameSystem, parsed);
                    if (this.dtShowConditionPanel(text)) return false;
                }
            }
            return _Game_Interpreter_command101.apply(this, arguments);
        };

        // So no mapa e so com texto de condicoes; com escolha, numero ou item
        // logo depois, fica a mensagem normal.
        Game_Interpreter.prototype.dtShowConditionPanel = function (text) {
            if (!(SceneManager._scene instanceof Scene_Map) || !onlyConditions(text)) return false;
            var next = this._index + 1;
            while (this._list[next] && this._list[next].code === 401) next++;
            var after = this._list[next] ? this._list[next].code : 0;
            if (after === 102 || after === 103 || after === 104) return false;
            this._index = next;
            $gameTemp._dtConditionPanel = 'request';
            this.setWaitMode('dtConditions');
            return true;
        };

        var _Game_Interpreter_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
        Game_Interpreter.prototype.updateWaitMode = function () {
            if (this._waitMode === 'dtConditions') {
                if ($gameTemp._dtConditionPanel) return true;
                this._waitMode = '';
                return false;
            }
            return _Game_Interpreter_updateWaitMode.call(this);
        };

        // Painel no mapa: criado na primeira vez que o evento pede.
        Scene_Map.prototype.dtConditionWindow = function () {
            if (!this._dtConditionWindow) {
                var win = new Window_WinLoseCondition(0, 0);
                win._dtHint = COND_HINT_MAP;
                if (UI.skinWindow) UI.skinWindow(win);
                this.addWindow(win);
                this._dtConditionWindow = win;
            }
            return this._dtConditionWindow;
        };

        Scene_Map.prototype.dtUpdateConditionPanel = function () {
            var state = $gameTemp._dtConditionPanel;
            if (!state) return;
            // Cena nova com o evento ainda esperando: abre de novo.
            if (!this._dtConditionWindow && state !== 'request') state = 'request';
            var win = this.dtConditionWindow();
            if (state === 'request') {
                win.refresh();
                win.open();
                state = 'open';
            } else if (state === 'open') {
                if (win.isOpen() && (Input.isTriggered('ok') || Input.isTriggered('cancel') ||
                        TouchInput.isTriggered() || TouchInput.isCancelled())) {
                    win.close();
                    state = 'closing';
                }
            } else if (win.isClosed()) {
                state = null;
            }
            $gameTemp._dtConditionPanel = state;
        };

        var _WL_Scene_Map_update = Scene_Map.prototype.update;
        Scene_Map.prototype.update = function () {
            _WL_Scene_Map_update.call(this);
            this.dtUpdateConditionPanel();
        };

        // O YEP_MainMenuManager monta a lista sem o comando do SRPG_core e
        // troca o createCommandWindow (o handler do core se perdia).
        var _Window_MenuCommand_makeCommandList = Window_MenuCommand.prototype.makeCommandList;
        Window_MenuCommand.prototype.makeCommandList = function () {
            _Window_MenuCommand_makeCommandList.apply(this, arguments);
            if (!$gameSystem.isSRPGMode() || this.findSymbol('winLoseCondition') >= 0) return;
            var index = this.findSymbol('turnEnd');
            if (index < 0) index = this.findSymbol('equipe');
            if (index < 0) index = this.findSymbol('finish prepare');
            this._list.splice(index + 1, 0, { name: _textCommand, symbol: 'winLoseCondition', enabled: true, ext: null });
        };

        var _Scene_Menu_createCommandWindow = Scene_Menu.prototype.createCommandWindow;
        Scene_Menu.prototype.createCommandWindow = function () {
            _Scene_Menu_createCommandWindow.apply(this, arguments);
            this._commandWindow.setHandler('winLoseCondition', this.commandWinLoseCondition.bind(this));
        };

        // Fecha tambem com Cancelar (o core so aceitava Confirmar).
        Scene_Menu.prototype.updateWinLoseCondition = function () {
            if (Input.isTriggered('ok') || Input.isTriggered('cancel') ||
                    TouchInput.isTriggered() || TouchInput.isCancelled()) {
                SoundManager.playCancel();
                this._winLoseConditionWindow.close();
                this._commandWindow.activate();
            }
        };

        // Dica do rodape do DT_MainMenu enquanto o painel esta aberto.
        if (Scene_Menu.prototype.setDTHint) {
            var _Scene_Menu_setDTHint = Scene_Menu.prototype.setDTHint;
            Scene_Menu.prototype.setDTHint = function (text) {
                var win = this._winLoseConditionWindow;
                if (win && (win.isOpen() || win.isOpening())) text = COND_HINT;
                _Scene_Menu_setDTHint.call(this, text);
            };
        }
    }

    //=========================================================================
    // Zonas de campo (SRPG_FieldZones) — a janela fica na IIFE do plugin;
    // estilizada ao ser criada no mapa.
    //=========================================================================

    var ZONE_W = 300;
    var ZONE_PAD = 12;
    var ZONE_HEAD_H = 32;
    var ZONE_LINE_H = 20;
    var ZONE_NAMES = {
        firewall: 'Firewall Zone',
        corrupt: 'Corrupt Zone',
        datastream: 'Data Stream Zone',
        'null': 'Null Zone',
        overdrive: 'Overdrive Zone'
    };

    function zoneInfo(type) {
        return {
            name: String(zoneParams[type + '_name'] || ZONE_NAMES[type] || type),
            desc: plainText(zoneParams[type + '_desc'] || '')
        };
    }

    function turnsText(n) {
        return n === 1 ? '1 turno' : n + ' turnos';
    }

    function styleZoneWindowClass(proto) {
        if (proto._dtStyled) return;
        proto._dtStyled = true;
        proto.standardPadding = function () {
            return 0;
        };
        proto.updateOpen = instantOpen;
        var _update = proto.update;
        proto.update = function () {
            _update.call(this);
            this.opacity = 0;
            updateContentsEnter(this, 10);
        };
        proto.setZones = function (zones) {
            this._zones = zones || [];
            var textW = ZONE_W - ZONE_PAD * 2;
            this._dtZones = this._zones.map(function (zone) {
                var info = zoneInfo(zone.type);
                return { name: info.name, turns: zone.turnsLeft, lines: wrapLines(info.desc, 14, textW) };
            });
            var h = ZONE_PAD;
            this._dtZones.forEach(function (zone, i) {
                if (i > 0) h += 10;
                h += ZONE_HEAD_H + zone.lines.length * ZONE_LINE_H;
            });
            h += ZONE_PAD;
            this.move(this.x, this.y, ZONE_W, Math.max(ZONE_HEAD_H + ZONE_PAD * 2, h));
            this.createContents();
            this.refresh();
        };
        proto.refresh = function () {
            var c = this.contents;
            c.clear();
            var w = c.width;
            UI.fillRoundRect(c, 2, 2, w - 4, c.height - 4, 12, PANEL_BG, UI.ACCENT_SOFT, 2);
            UI.drawCorners(c, 6, 6, w - 12, c.height - 12, 10, UI.ACCENT);
            var y = ZONE_PAD;
            (this._dtZones || []).forEach(function (zone, i) {
                if (i > 0) {
                    c.fillRect(ZONE_PAD, y + 4, w - ZONE_PAD * 2, 1, UI.ACCENT_SOFT);
                    y += 10;
                }
                var pill = turnsText(zone.turns);
                var pillW = measureText(pill, 12) + 20;
                UI.drawPill(c, pill, w - ZONE_PAD, y + 4, 20, 'rgba(79, 216, 255, 0.22)', UI.ACCENT, '#ffffff', 12, true);
                drawDot(c, ZONE_PAD + 4, y + 14, 4, UI.ACCENT);
                var nameW = w - ZONE_PAD * 2 - 16 - pillW - 8;
                fitFont(c, zone.name, nameW, 17, 12);
                c.textColor = UI.ACCENT;
                c.drawText(zone.name, ZONE_PAD + 14, y, nameW, 28);
                y += ZONE_HEAD_H;
                c.fontSize = 14;
                c.textColor = '#d8e4f0';
                zone.lines.forEach(function (line) {
                    c.drawText(line, ZONE_PAD, y, w - ZONE_PAD * 2, ZONE_LINE_H);
                    y += ZONE_LINE_H;
                });
            });
            this.resetFontSettings();
        };
    }

    var _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function () {
        _Scene_Map_createAllWindows.call(this);
        var zoneWindow = this._fieldZoneInfoWindow;
        if (zoneWindow) {
            styleZoneWindowClass(zoneWindow.constructor.prototype);
            zoneWindow.updatePadding();
            zoneWindow.move(zoneWindow.x, zoneWindow.y, ZONE_W, zoneWindow.height);
            zoneWindow.createContents();
            zoneWindow.opacity = 0;
        }
    };

    // O SRPG_FieldZones encosta o painel na borda da tela (lado oposto ao
    // cursor); aqui fica 12 px para dentro, como os outros paineis.
    var _updateFieldZoneInfo = Scene_Map.prototype._updateFieldZoneInfo;
    if (_updateFieldZoneInfo) {
        Scene_Map.prototype._updateFieldZoneInfo = function () {
            _updateFieldZoneInfo.call(this);
            var win = this._fieldZoneInfoWindow;
            if (!win || !win.constructor.prototype._dtStyled) return;
            if (win.x <= 0) {
                win.x = 12;
            } else if (win.x >= Graphics.boxWidth - win.width) {
                win.x = Graphics.boxWidth - win.width - 12;
            }
        };
    }

    //=========================================================================
    // Avisos no topo da tela (GALV_TimedMessagePopups) durante a batalha
    //=========================================================================

    var CAPTION_H = 46;
    var CAPTION_ICON = 28;

    // "\i[12] Nome" -> icone + texto.
    function parseCaption(textArray) {
        var text = String((textArray || []).join(' '));
        var icon = 0;
        var match = text.match(/\\i\[(\d+)\]/i);
        if (match) icon = Number(match[1]);
        return { icon: icon, text: plainText(text) };
    }

    function layoutCaption() {
        var info = parseCaption(this._txtArray);
        this._dtCaption = info;
        var textW = Math.ceil(measureText(info.text, 18));
        var w = 18 + (info.icon ? CAPTION_ICON + 12 : 0) + textW + 22;
        w = Math.min(Graphics.boxWidth - 24, Math.max(160, w));
        var x = this.toScreen ? Math.floor(this.targetX - w / 2) : this.x;
        x = Math.max(12, Math.min(Graphics.boxWidth - 12 - w, x));
        this.standardPadding = function () {
            return 0;
        };
        this.updatePadding();
        var y = 10 + (this.toScreen ? Number(this.targetY) || 0 : 0) + (this._dtSlot || 0) * (CAPTION_H + 6);
        this.move(x, y, w, CAPTION_H);
        this.createContents();
        this.opacity = 0;
        var c = this.contents;
        c.clear();
        UI.fillRoundRect(c, 2, 2, w - 4, CAPTION_H - 4, 12, PANEL_BG, UI.ACCENT, 2);
        UI.drawCorners(c, 5, 5, w - 10, CAPTION_H - 10, 8, UI.ACCENT);
        var tx = 16;
        if (info.icon) {
            var by = Math.floor((CAPTION_H - CAPTION_ICON - 4) / 2);
            UI.fillRoundRect(c, 12, by, CAPTION_ICON + 4, CAPTION_ICON + 4, 8, 'rgba(79, 216, 255, 0.12)', UI.ACCENT_SOFT, 1.5);
            UI.drawIconScaled(c, info.icon, 14, by + 2, CAPTION_ICON);
            tx = 12 + CAPTION_ICON + 4 + 10;
        }
        fitFont(c, info.text, w - tx - 16, 18, 12);
        c.textColor = '#ffffff';
        c.drawText(info.text, tx, 0, w - tx - 16, CAPTION_H, 'left');
        this.resetFontSettings();
        this._offsetY = 0;
    }

    // Some com fade antes de fechar (o GALV remove a janela com openness 0).
    function fadeClose() {
        if (!this._closing) return;
        this._dtFade = (this._dtFade === undefined ? 255 : this._dtFade) - 32;
        this.contentsOpacity = Math.max(0, this._dtFade);
        if (this._dtFade <= 0) {
            this.openness = 0;
            this._closing = false;
        }
    }

    // Avisos que aparecem juntos (nome da habilidade + "Executado!") ficam
    // empilhados: o novo pega a primeira vaga livre.
    function freeCaptionSlot(list, win) {
        var used = list.filter(function (other) {
            return other && other !== win && other.active && other._dtSlot !== undefined;
        }).map(function (other) {
            return other._dtSlot;
        });
        var slot = 0;
        while (used.indexOf(slot) >= 0) slot++;
        return slot;
    }

    function styleCaption(win, slot) {
        win._dtSlot = slot;
        win.setWindowDimensions = layoutCaption;
        win.updateOpen = instantOpen;
        win.updateClose = fadeClose;
        win._updateArrows = function () {
            this.downArrowVisible = false;
            this.upArrowVisible = false;
        };
        var update = win.update;
        win.update = function () {
            update.call(this);
            updateContentsEnter(this, -8);
        };
        win.contentsOpacity = 0;
        if (win.imagesLoaded) win.setWindowDimensions();
    }

    if (Scene_Map.prototype.createCaptionWindow) {
        var _createCaptionWindow = Scene_Map.prototype.createCaptionWindow;
        Scene_Map.prototype.createCaptionWindow = function (target) {
            _createCaptionWindow.apply(this, arguments);
            if (!Array.isArray(target) || !$gameSystem.isSRPGMode()) return;
            var list = this._captionWindows || [];
            var win = list[list.length - 1];
            if (win) styleCaption(win, freeCaptionSlot(list, win));
        };
    }
})();
