//=============================================================================
// SRPG_Passiva_Range.js
//=============================================================================
/*:
 * @plugindesc v1.0 <SRPG_Passiva_Range> Pluguin para passivas de distância. Nessa versão, as duas passivas do Hanumon.
 * @author Adra
 *
 *
 * @param Id_dos_Digimons_Agilidade
 * @desc Insere a ID dos Digimons que se beneficiam do range dmg.
 * @default 0
 * 
 * @param Buff_Agilidade_do_Macaco
 * @desc Status ao ativar a Agilidade do Macaco.
 * @type state
 * @default 0
 * 
 * @param Distancia_Agilidade_do_Macaco
 * @desc Distância minima para ativar a Agilidade do Macaco. Lembrando que será desse valor para mais.
 * @default 3
 *
 * @param Id_dos_Digimons_Vigor
 * @desc Insere a ID dos Digimons que se beneficiam do range dmg.
 * @default 0
 * 
 * @param Buff_Vigor_do_Macaco
 * @desc Status ao ativar a Agilidade do Macaco.
 * @type state
 * @default 0
 * 
 * @param Distancia_Vigor_do_Macaco
 * @desc Distância minima para ativar a Agilidade do Macaco. Lembrando que será desse valor para menos.
 * @default 2
 *
 * @param Id_dos_Agentes_Botas_ao_Vento
 * @desc Insere a ID dos Agentes que se beneficiam do range dmg.
 * @default 0
 * 
 * @param Buff_Botas_ao_Vento
 * @desc Status ao ativar o Botas ao Vento.
 * @type state
 * @default 0
 * 
 * @param Distancia_Botas_ao_Vento
 * @desc Distância minima para ativar o Botas ao Vento. Lembrando que será desse valor para mais.
 * @default 3
 * 
 * @help  
 *
 * Este plugin é usado para as duas passivas do Sistema Update do Hanumon
 *
 * A Agilidade do Macaco funciona assim:
 * Aumenta a evasão em 10% se o inimigo ataca com 3 de alcance ou mais.
 * 
 * O Vigor do Macaco funciona assim:
 * Aumenta a defesa em 10% se o inimigo ataca com 2 de alcance ou menos.
 * 
 * Atualização:
 * 
 * Botas ao Vento: 15% de evasão se o alcance for 3 ou mais.
 * 
 * Plugin Scriptcalls:
 *---------------------
 *
 * - "this.srpgPassiva_Range(true/false);
 */
 
(function() {

  // Plugin param Variables:

  var parameters = PluginManager.parameters("SRPG_Passiva_Range") || $plugins.filter(function (plugin) { return plugin.description.contains('<SRPG_Passiva_Range>'); });
  
  var _Id_dos_Digimons_Agilidade = parameters['Id_dos_Digimons_Agilidade'];//Digimons que ativam a habilidade Agilidade do Macaco
  var _Distancia_Agilidade_do_Macaco = parameters['Distancia_Agilidade_do_Macaco'];//Distância mínima para ativar a Agilidade do Macaco
  var _Buff_Agilidade_do_Macaco = parameters['Buff_Agilidade_do_Macaco'] || 0;
  
  var _Id_dos_Digimons_Vigor = parameters['Id_dos_Digimons_Vigor'];//Digimons que ativam a habilidade Vigor do Macaco
  var _Distancia_Vigor_do_Macaco = parameters['Distancia_Vigor_do_Macaco'];//Distância mínima para ativar a Vigor do Macaco
  var _Buff_Vigor_do_Macaco = parameters['Buff_Vigor_do_Macaco'] || 0;

  var _Id_dos_Agentes_Botas_ao_Vento = parameters['Id_dos_Agentes_Botas_ao_Vento'];//Digimons que ativam a habilidade Botas ao Vento
  var _Distancia_Botas_ao_Vento = parameters['Distancia_Botas_ao_Vento'];//Distância mínima para ativar a Botas ao Vento
  var _Buff_Botas_ao_Vento = parameters['Buff_Botas_ao_Vento'] || 0;
  
  var passiva_ativada = false || true;
  var _srpgRangeDmgCheck = false || true;

  
  
//-----------------------------------------------------------------------------------------



	var _srpgAfterAction = Scene_Map.prototype.srpgAfterAction;
	Scene_Map.prototype.srpgAfterAction = function() {
             _srpgAfterAction.call(this);
             if (_srpgRangeDmgCheck == true) {
                _srpgRangeDmgCheck = false;
                for (var i = 1; i <= $gameMap.events().length; i++) {
                var battleunit = $gameSystem.EventToUnit([i]);
                var eventunit = $gameMap.event([i]);
                if (battleunit && eventunit && (battleunit[0] === 'actor' || battleunit[0] === 'enemy') && (!battleunit[1].isDead())) {  
                    // check HitRate States and remove them if Affected
                    if (battleunit[1].isStateAffected(_Buff_Agilidade_do_Macaco)) {
                        battleunit[1].removeState(_Buff_Agilidade_do_Macaco);
                    };  
                    if (battleunit[1].isStateAffected(_Buff_Vigor_do_Macaco)) {
                        battleunit[1].removeState(_Buff_Vigor_do_Macaco);
                    }; 
                }
                       
                }
	     
             };
	};


//Plugin ScriptCall:

        // ScriptCall:  "this.srpgPassiva_Range(true/false);"
	Game_Interpreter.prototype.srpgPassiva_Range = function(passiva_ativada) {
            if (!$gameTemp.targetEvent()) return;
            var activeActorID = $gameSystem.EventToUnit($gameTemp.targetEvent().eventId())[1]._actorId;
            //Agilidade do Macaco
            if (_Id_dos_Digimons_Agilidade.includes(activeActorID) && $gameSystem.EventToUnit($gameSystem.ActorToEvent(activeActorID))[1].isStateAffected(88)) { 
                var activeEventID = $gameTemp.targetEvent().eventId();  
                var activeUnit = $gameSystem.EventToUnit(activeEventID)[1];
                var distance = $gameMap.distance($gameMap.event(activeEventID).x, $gameMap.event(activeEventID).y, $gamePlayer.x, $gamePlayer.y );
                if (distance > 0) {
                    if (distance >= _Distancia_Agilidade_do_Macaco) {
                        if (passiva_ativada == true) {
                            activeUnit.addState(_Buff_Agilidade_do_Macaco);
                            _srpgRangeDmgCheck = true; 
                        }; 
                    }; 
                };
            };
            //Vigor Do Macaco
            if (_Id_dos_Digimons_Vigor.includes(activeActorID) && $gameSystem.EventToUnit($gameSystem.ActorToEvent(activeActorID))[1].isStateAffected(90)) { 
                var activeEventID = $gameTemp.targetEvent().eventId();  
                var activeUnit = $gameSystem.EventToUnit(activeEventID)[1];
                var distance = $gameMap.distance($gameMap.event(activeEventID).x, $gameMap.event(activeEventID).y, $gamePlayer.x, $gamePlayer.y );
                if (distance > 0) {
                    if (distance <= _Distancia_Vigor_do_Macaco) {
                        if (passiva_ativada == true) {
                            activeUnit.addState(_Buff_Vigor_do_Macaco);
                            _srpgRangeDmgCheck = true; 
                        }; 
                    }; 
                };    
            };
            //Botas ao Vento
            if (_Id_dos_Agentes_Botas_ao_Vento.includes(activeActorID) && $gameSystem.EventToUnit($gameSystem.ActorToEvent(activeActorID))[1].isStateAffected(135)) { 
                var activeEventID = $gameTemp.targetEvent().eventId();  
                var activeUnit = $gameSystem.EventToUnit(activeEventID)[1];
                var distance = $gameMap.distance($gameMap.event(activeEventID).x, $gameMap.event(activeEventID).y, $gamePlayer.x, $gamePlayer.y );
                if (distance > 0) {
                    if (distance >= _Distancia_Botas_ao_Vento) {
                        if (passiva_ativada == true) {
                            activeUnit.addState(_Buff_Botas_ao_Vento);
                            _srpgRangeDmgCheck = true; 
                        }; 
                    }; 
                };    
            };  
	}; 


//-----------------------------------------------------------------------------------------


//--End:

})();