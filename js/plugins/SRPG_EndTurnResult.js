/*:
 * @plugindesc Adiciona a janela de resultados de turno no SRPG ao jogo.
 * @author Adra
 *
 * @help
 * Este plugin adiciona a janela SRPG_EndTurnResult, que exibe
 * informações sobre experiência, ouro e itens ganhos ao final de um turno SRPG.
 *
 * O SRPG_TurnEndEffects chama este plugin automaticamente ao processar
 * efeitos do tipo _ExpDisplay. O jogo aguarda o jogador apertar OK em
 * cada janela antes de prosseguir.
 *
 * -----------------------------------------------------------------------
 * USO MANUAL EM SCRIPT DE EVENTO (opcional):
 *
 *   showSRPGEndTurnResult($gameActors.actor(x), { exp: x, gold: x, items: [$dataItems[x]] });
 *
 * Retorna uma Promise que resolve quando o jogador fecha a janela.
 * Múltiplas chamadas são exibidas sequencialmente (fila interna).
 *
 * -----------------------------------------------------------------------
 *
 * @param Default SE
 * @type file
 * @dir audio/se/
 * @desc Som padrão para o ganho de experiência.
 * @default Applause1
 */

var _expSe = PluginManager.parameters('SRPG_EndTurnResult')["Default SE"] || "Up4";

(function() {

    // -----------------------------------------------------------------------
    // Fila sequencial: uma janela de cada vez, cada uma espera OK do jogador
    // -----------------------------------------------------------------------
    var _srpgResultQueue = [];
    var _srpgResultActive = false;

    function _srpgProcessQueue() {
        if (_srpgResultQueue.length === 0) {
            _srpgResultActive = false;
            return;
        }
        var item = _srpgResultQueue.shift();
        try {
            var resultWindow = new SRPG_EndTurnResult(item.battler);
            resultWindow.setRewards(item.rewards);
            item.battler.changeExp(item.battler.currentExp() + Math.round(item.rewards.exp), false);
            item.battler.refresh();
            resultWindow._onCloseCallback = function() {
                item.resolve();
                _srpgProcessQueue();
            };
            SceneManager._scene.addChild(resultWindow);
        } catch (ex) {
            // Nunca deixar a fila travada: se a janela falhar ao montar, resolve
            // o item e segue para o próximo em vez de travar _state para sempre.
            console.error('SRPG_EndTurnResult: erro ao processar item da fila', item, ex);
            item.resolve();
            _srpgProcessQueue();
        }
    }

    // -----------------------------------------------------------------------
    // Espera do intérprete de eventos (padrão RPG Maker MV)
    // -----------------------------------------------------------------------
    var _SRPG_ETR_updateWaitMode = Game_Interpreter.prototype.updateWaitMode;
    Game_Interpreter.prototype.updateWaitMode = function() {
        if (this._waitMode === 'srpgEndTurnResult') {
            if (_srpgResultActive || _srpgResultQueue.length > 0) {
                return true;
            }
            this._waitMode = '';
            return false;
        }
        return _SRPG_ETR_updateWaitMode.call(this);
    };

    // -----------------------------------------------------------------------
    // Classe da Janela de Resultados de Turno
    // -----------------------------------------------------------------------
    window.SRPG_EndTurnResult = function() {
        this.initialize.apply(this, arguments);
    };

    SRPG_EndTurnResult.prototype = Object.create(Window_Base.prototype);
    SRPG_EndTurnResult.prototype.constructor = SRPG_EndTurnResult;

    SRPG_EndTurnResult.prototype.initialize = function(battler) {
        var width = this.windowWidth();
        var height = this.windowHeight();
        var x = (Graphics.boxWidth - width) / 2;
        var y = Graphics.boxHeight / 2 - height;
        this._battler = battler;
        ImageManager.loadFace(this._battler.faceName());
        this._reserveExp = this._battler.currentExp();
        this._level = this._battler.level;
        this._rewards = null;
        this._changeExp = 0;
        this._waitingForInput = false;
        this._onCloseCallback = null;
        Window_Base.prototype.initialize.call(this, x, y, width, height);
    };

    SRPG_EndTurnResult.prototype.windowWidth = function() {
        return Graphics.boxWidth - 300;
    };

    SRPG_EndTurnResult.prototype.windowHeight = function() {
        return this.fittingHeight(5);
    };

    SRPG_EndTurnResult.prototype.isChangeExp = function() {
        return this._changeExp > 0;
    };

    SRPG_EndTurnResult.prototype.update = function() {
        var wasClosing = this._closing;
        Window_Base.prototype.update.call(this);
        this.updateData();

        if (this._changeExp <= 0 && !this._waitingForInput && !this._closing && !wasClosing) {
            this._waitingForInput = true;
        }

        if (this._waitingForInput && (Input.isTriggered('ok') || Input.isTriggered('cancel'))) {
            this._waitingForInput = false;
            Window_Base.prototype.close.call(this);
        }

        if (wasClosing && this.isClosed() && this.parent) {
            this.parent.removeChild(this);
            if (this._onCloseCallback) {
                this._onCloseCallback();
            }
        }
    };

    SRPG_EndTurnResult.prototype.updateData = function() {
        if (!this._battler) {
            return;
        }
        if (this._changeExp > 0) {
            this.refresh();
        }
    };

    SRPG_EndTurnResult.prototype.setRewards = function(rewards) {
        this._rewards = rewards;
        this._changeExp = 30;
    };

    SRPG_EndTurnResult.prototype.refresh = function() {
        this.contents.clear();
        this.drawContents();
    };

    SRPG_EndTurnResult.prototype.drawContents = function() {
        var lineHeight = this.lineHeight();
        var faceOffset = Window_Base._faceWidth + 12;
        this.drawActorFaceResult(0, 0);
        this.drawGainExp(6 + faceOffset, lineHeight * 0);  // ocupa linhas 0, 1, 2
        this.drawGainGold(6 + faceOffset, lineHeight * 3);
        this.drawGainItem(0 + faceOffset, lineHeight * 4);
    };

    SRPG_EndTurnResult.prototype.drawActorFaceResult = function(x, y) {
        this.drawActorFace(this._battler, x, y, Window_Base._faceWidth, Window_Base._faceHeight);
    };

    SRPG_EndTurnResult.prototype.drawGainExp = function(x, y) {
        var lineHeight = this.lineHeight();
        var exp = Math.round(this._rewards.exp);
        var width = this.windowWidth() - this.padding * 2 - x;
        if (exp > 0) {
            var text = TextManager.obtainExp.format(exp, TextManager.exp);
            this.resetTextColor();
            this.drawText(text, x, y, width);
        }
        var color1 = this.hpGaugeColor1();
        var color2 = this.hpGaugeColor2();
        var nowExp = Math.floor(this._reserveExp + exp / 30 * (31 - this._changeExp));
        if (nowExp >= this._battler.expForLevel(this._level + 1)) {
            this._level += 1;
            var se = {};
            se.name = _expSe;
            se.pan = 0;
            se.pitch = 100;
            se.volume = 90;
            AudioManager.playSe(se);
        }
        if (this._level >= this._battler.maxLevel()) {
            var rate = 1.0;
            var nextExp = '-------';
        } else {
            var rate = (nowExp - this._battler.expForLevel(this._level)) /
                       (this._battler.expForLevel(this._level + 1) - this._battler.expForLevel(this._level));
            var nextExp = this._battler.expForLevel(this._level + 1) - nowExp;
        }
        // Linha 1: nível + barra de exp
        this.drawGauge(x + 100, y + lineHeight, width - 100, rate, color1, color2);
        this.changeTextColor(this.systemColor());
        this.drawText(TextManager.levelA, x, y + lineHeight, 48);
        this.resetTextColor();
        this.drawText(this._level, x + 48, y + lineHeight, 36, 'right');
        // Linha 2: próximo nível (abaixo da barra, sem sobrepor face)
        var expNext = TextManager.expNext.format(TextManager.level);
        this.drawText(expNext, x, y + lineHeight * 2, width);
        this.drawText(nextExp, x, y + lineHeight * 2, width, 'right');
        this._changeExp -= 1;
    };

    SRPG_EndTurnResult.prototype.drawGainGold = function(x, y) {
        var gold = Math.floor(this._rewards.gold);
        var width = (this.windowWidth() - this.padding * 2 - (Window_Base._faceWidth + 12)) / 2;
        if (gold > 0) {
            var unitWidth = Math.min(80, this.textWidth(TextManager.currencyUnit));
            this.resetTextColor();
            this.drawText(gold, x, y, width - unitWidth - 6);
            this.changeTextColor(this.systemColor());
            this.drawText(TextManager.currencyUnit, x + this.textWidth(gold) + 6, y, unitWidth);
        }
    };

    SRPG_EndTurnResult.prototype.drawGainItem = function(x, y) {
        var items = this._rewards.items;
        var faceOffset = Window_Base._faceWidth + 12;
        if (items.length > 1) {
            var width = (this.windowWidth() - this.padding * 2 - faceOffset) / 2;
        } else {
            var width = this.windowWidth() - this.padding * 2 - faceOffset;
        }
        if (items.length > 0) {
            for (var i = 0; i < items.length; i++) {
                this.drawItemName(items[i], x + width * (i % 2), y, width);
            }
        }
    };

    // -----------------------------------------------------------------------
    // API pública
    // -----------------------------------------------------------------------
    window.showSRPGEndTurnResult = function(battler, rewards) {
        return new Promise(function(resolve) {
            _srpgResultQueue.push({ battler: battler, rewards: rewards, resolve: resolve });
            if (!_srpgResultActive) {
                _srpgResultActive = true;
                _srpgProcessQueue();
            }
        });
    };

})();
