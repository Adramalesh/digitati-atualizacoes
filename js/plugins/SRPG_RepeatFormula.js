/*:
 * @plugindesc Permite fórmulas de dano diferentes para cada repetição (Repeat) de uma habilidade. v1.0
 * @author ChatGPT
 *
 * @help
 * ============================================================================
 * NOTETAGS
 * ============================================================================
 *
 * Exemplo:
 *
 * <Repeat Formula 2>
 * a.mat * 4 - b.mdf * 2
 * </Repeat Formula 2>
 *
 * <Repeat Formula 3>
 * a.atk * 8 - b.def * 4
 * </Repeat Formula 3>
 *
 * O hit 1 usa a fórmula normal da habilidade.
 * O hit 2 usa Repeat Formula 2.
 * O hit 3 usa Repeat Formula 3.
 *
 * Funciona em habilidades e itens.
 */

(function() {

    //--------------------------------------------------------------------------
    // Carrega as fórmulas das notas
    //--------------------------------------------------------------------------

    function loadRepeatFormulas(obj) {
        if (!obj || obj._repeatFormulaLoaded) return;

        obj._repeatFormulaLoaded = true;
        obj._repeatFormulas = {};

        var note = obj.note || "";

        var regex = /<Repeat Formula (\d+)>([\s\S]*?)<\/Repeat Formula \1>/gi;
        var match;

        while ((match = regex.exec(note)) !== null) {
            var hit = Number(match[1]);
            var formula = match[2].trim();
            obj._repeatFormulas[hit] = formula;
        }
    }

    //--------------------------------------------------------------------------
    // Contador de hits
    //--------------------------------------------------------------------------

    var _Game_Action_apply = Game_Action.prototype.apply;
    Game_Action.prototype.apply = function(target) {

        if (!this._repeatHitCount) {
            this._repeatHitCount = 0;
        }

        this._repeatHitCount++;

        _Game_Action_apply.call(this, target);
    };

    //--------------------------------------------------------------------------
    // Reset ao iniciar ação
    //--------------------------------------------------------------------------

    var _BattleManager_startAction = BattleManager.startAction;
    BattleManager.startAction = function() {

        if (this._subject && this._action) {
            this._action._repeatHitCount = 0;
        }

        _BattleManager_startAction.call(this);
    };

    //--------------------------------------------------------------------------
    // Fórmula personalizada
    //--------------------------------------------------------------------------

    var _Game_Action_evalDamageFormula =
        Game_Action.prototype.evalDamageFormula;

    Game_Action.prototype.evalDamageFormula = function(target) {

        var item = this.item();

        loadRepeatFormulas(item);

        var hitNumber = this._repeatHitCount || 1;
        var customFormula = item._repeatFormulas[hitNumber];

        if (!customFormula) {
            return _Game_Action_evalDamageFormula.call(this, target);
        }

        try {

            var a = this.subject();
            var b = target;
            var v = $gameVariables._data;

            var value = eval(customFormula);

            if (isNaN(value)) value = 0;

            return value;

        } catch (e) {

            console.error(
                "Erro na fórmula do hit " +
                hitNumber +
                " da habilidade " +
                item.name
            );

            console.error(e);

            return 0;
        }
    };

})();