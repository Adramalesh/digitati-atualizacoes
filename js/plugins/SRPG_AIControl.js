//-----------------------------------------------------------------------------
// copyright 2020 Doktor_Q all rights reserved.
// Released under the MIT license.
// http://opensource.org/licenses/mit-license.php
//=============================================================================

/*:
 * @plugindesc SRPG advanced AI (v0.9)
 * @author Dr. Q
 * 
 * @param Target Formula
 * @desc Default formula for picking a target
 * The one with the highest value is chosen
 * @default 1
 *
 * @help
 * This plugin is a work in progress!
 *
 * Requires SRPG_RangeControl, place this plugin below it.
 * If you are using SRPG_AoE and/or SRPG_PositionEffects, place this plugin
 * below those as well.
 *
 * Allows the AI to utilize anyTarget and AoE skills, and gives you more control
 * over the behavior of different enemies and actors
 *
 * The formulas in this plugin are meant for advanced users with some knowledge
 * of javascript.
 *
 * New skill tags:
 * <aiIgnoreAiming>     ignores aimingActor and aimingEvent tags
 * <aiIgnoreTgr>        ignores Target Rate parameter
 * <aiFriendRate:X>     multiplier for the target score of friends
 * <aiOpponentRate:X>   multiplier for the target score of opponents
 * <aiTarget: formula>  custom Target Formula for this skill
 *
 * New actor, class, and enemy tags:
 * <aiTarget: formula>  default Target Formula for this unit
 *
 * New event tag:
 * <aiFlag:type>        give the event a flag that AI can use to navigate
 *
 * New actor, class, enemy, weapon, armor, skill, and state tag:
 * <aiIgnore>           this unit is completely invisible to AI units
 *
 * Unlike setting a unit's Target Rate to 0, <aiIgnore> bypasses the
 * <aimingEvent:X> and <aimingActor:X> tags.
 *
 * NOTE (Digimon Tactics): the <aiMove: ...> notetag is handled by
 * SRPG_MoveMethod.js in this project (Game_Event.prototype.aiMove), not by
 * this plugin - see the MOVE FORMULAS note further down.
 *
 * New script call:
 * event.setAiFlag('ABC')   changes the event's flag to ACB
 * event.clearAiFlag()      removes the event's flag
 *
 * ------------------------
 * TARGET FORMULAS
 * ------------------------
 *
 * After choosing a skill the AI will examine all possible targets within range,
 * from all possible positions, and select the one with the highest Target Score.
 * Targets with a score of 0 or less are ignored.
 *
 * Target Score is calculated by multiplying the result of the Target Formula by
 * the Target Rate (tgr) stat. If a unit has a target rate of 0% it will be the
 * ignored by allies and enemies alike. Putting <aiIgnoreTgr> will ignore Target
 * Rate for this skill, including a target rate of 0.
 *
 * AoE skills combine the score of all targets in the area, so they usually
 * choose the option that hits the most targets.
 *
 * If you use the <aiFriendRate> or <aiOpponentRate> notetags on the skill, it
 * applies an additional multiplier to their target score, on top of Target Rate.
 * If set to 0, the AI will ignore units of that team as if they had 0 TGR, but
 * if set to a negative number, the AI will actively avoid hitting them with AoEs.
 * Larger negative values will avoid allies more urgently.
 * An AoE that hits two opponents and one friend would have the score of
 * opponent A + opponent B - friend A.
 *
 * In addition to the default formula in the plugin parameters, you can add
 * a default formula to a class, actor, or enemy, or have a formula specific
 * to that skill.
 *
 * If you use <mode:aimingActor> or <mode:aimingEvent>, then the specified
 * target will take priority over all other targets whenever it is valid.
 *
 * The following values can be used in target formulas:
 * s[n]         value of switch n
 * v[n]         value of variable n
 * user         the user of the skill
 * target       the target of the skill being evaluated
 * a            (same as user)
 * b            (same as target)
 * item         the skill being used
 * distance     distance moved to the destination
 * region       region ID of the destination space
 * terrain      terrain tag of the destination space
 * tag          (same as terrain)
 * damageFloor  = 1 if the destination space is a damage floor, = 0 otherwise
 * range        distance from the destination to the target
 * front        = 1 if the target will be hit from the front, = 0 otherwise
 * back         = 1 if the target will be hit from the back, = 0 otherwise
 * side         = 1 if the target will be hit from the side, = 0 otherwise
 *
 * Examples:
 *
 * <aiTarget: 4 * a.atk - 2 * b.def> chooses the target who takes the most
 * damage from the default damage formula, ignoring targets who take no damage.
 *
 * <aiTarget: a.hp - b.atk> chooses the target with the lowest attack, ignoring
 * targets whose attack is more than your current health.
 *
 * <aiTarget: 1-b.hpRate()> chooses the target with the lowest HP %, ignoring
 * anyone who is unhurt. This is especially useful on healing skills
 *
 * <aiTarget: 1 + back> <aiFriendRate:-1> chooses opponents it can hit from the
 * back, but avoids friends and especially avoids friends it would hit from the
 * back. This is useful for an AoE that can hit friends and opponents alike.
 *
 * <aiTarget: range> chooses the target it can hit at the furthest range.
 *
 * ------------------------
 * MOVE FORMULAS
 * ------------------------
 *
 * NOTE (Digimon Tactics): this project also loads SRPG_MoveMethod.js after
 * this plugin, which completely replaces Scene_Map.prototype.srpgAICommand
 * and Scene_Map.prototype.srpgAIPosition (full reassignment, not an alias).
 * Because of that, the Move Formula system described below - and the
 * Game_CharacterBase.prototype.positionScore function that implemented it -
 * have no effect in this project and were removed. AI movement here is
 * decided by SRPG_MoveMethod.js instead, using battleMode strings such as
 * 'nearestOpponent', 'mostFriends', 'regionUp', 'patrolRegion x y', etc.
 * Targeting (<aiTarget>, <aiFriendRate>, <aiOpponentRate>, <aiIgnore>) is
 * unaffected and still comes from this plugin.
 *
 * Flags are events with an <aiFlag:type> notetag, and can be actors,
 * enemies, objects, or any other kind of event, even ones that have no effect
 * on the battle otherwise. You can use them to give AI units more information
 * about the map, such as good positions for archers to wait, or dangerous
 * chokepoints those units should avoid. Since flags are on events, they can be
 * be moved around the map or erased to represent a changing situation
 */

(function(){

	var parameters = PluginManager.parameters('SRPG_AIControl');
	var _targetFormula = parameters['Target Formula'] || '1';

	var coreParameters = PluginManager.parameters('SRPG_core');

//====================================================================
// Utility functions
//====================================================================

	// (utility) find the direction to a fixed point, discounting obstacles
	Game_Character.prototype.dirTo = function(x, y) {
		return $gameMap.dirBetween(this.posX(), this.posY(), x, y);
	};

	// (utility) find the direction from one point to another, discounting obstacles
	Game_Map.prototype.dirBetween = function(x1, y1, x2, y2) {
		var dir = 5;
		var dx = x1 - x2;
		var dy = y1 - y2;

		// account for looping maps
		if (this.isLoopHorizontal()) {
			if (dx > this.width() / 2) dx -= this.width();
			if (dx < -this.width() / 2) dx += this.width();
		}
		if (this.isLoopVertical()) {
			if (dy > this.height() / 2) dy -= this.height();
			if (dy < -this.height() / 2) dy += this.height();
		}

		if (Math.abs(dx) > Math.abs(dy)) {
			dir = dx > 0 ? 4 : 6;
		} else if (dy !== 0) {
			dir = dy > 0 ? 8 : 2;
		}
		return dir;
	};

	// (utility) find the distance to a fixed point, discounting obstacles
	Game_Character.prototype.distTo = function(x, y) {
		var dx = Math.abs(this.posX() - x);
		var dy = Math.abs(this.posY() - y);

		// account for looping maps
		if ($gameMap.isLoopHorizontal()) dx = Math.min(dx, $gameMap.width() - dx);
		if ($gameMap.isLoopVertical()) dy = Math.min(dy, $gameMap.height() - dy);
		
		return  dx + dy;
	};

//====================================================================
// Store target position for AI movement
//====================================================================

	// movement target
	Game_Temp.prototype.setAIPos = function(pos) {
		this._aiPos = pos;
	};
	Game_Temp.prototype.clearAIPos = function() {
		this._aiPos = null;
	};
	Game_Temp.prototype.AIPos = function() {
		return this._aiPos || null;
	};

	// cell target (AoE, etc)
	Game_Temp.prototype.setAITargetPos = function(pos) {
		this._aiTargetPos = pos;
	};
	Game_Temp.prototype.clearAITargetPos = function() {
		this._aiTargetPos = null;
	};
	Game_Temp.prototype.AITargetPos = function() {
		return this._aiTargetPos || null;
	};

//====================================================================
// New decision-making functions
//====================================================================

	// enemy commands
	Scene_Map.prototype.srpgInvokeEnemyCommand = function() {
		// select unit
		if (!this.srpgGetAIUnit('enemy')) {
			$gameSystem.srpgTurnEnd();
			return;
		}

		// select action
		if (this.srpgAICommand()) {
			$gameTemp.setAutoMoveDestinationValid(true);
			$gameTemp.setAutoMoveDestination($gameTemp.activeEvent().posX(), $gameTemp.activeEvent().posY());
			$gameSystem.setSubBattlePhase('enemy_move');
		} else {
			this.srpgAfterAction();
		}
	};

	// auto-actor command
	Scene_Map.prototype.srpgInvokeAutoActorCommand = function() {
		// select unit
		if (!this.srpgGetAIUnit('actor')) {
			$gameSystem.srpgStartEnemyTurn();
			return;
		}
		// select action
		if (this.srpgAICommand()) {
			$gameTemp.setAutoMoveDestinationValid(true);
			$gameTemp.setAutoMoveDestination($gameTemp.activeEvent().posX(), $gameTemp.activeEvent().posY());
			$gameSystem.setSubBattlePhase('auto_actor_move');
		} else {
			this.srpgAfterAction();
		}
	};

	// enemy movement
	Scene_Map.prototype.srpgInvokeEnemyMove = function() {
		if (!$gamePlayer.isStopping()) return;

		// path to destination
		var pos = $gameTemp.AIPos();
		if (pos) {
			var route = $gameTemp.MoveTable(pos.x, pos.y)[1];
			$gameSystem.setSrpgWaitMoving(true);
			$gameTemp.activeEvent().srpgMoveRouteForce(route);
		}
		$gameSystem.setSubBattlePhase('enemy_action');
	};

	// auto-actor movement
	Scene_Map.prototype.srpgInvokeAutoActorMove = function() {
		if (!$gamePlayer.isStopping()) return;

		// path to destination
		var pos = $gameTemp.AIPos();
		if (pos) {
			var route = $gameTemp.MoveTable(pos.x, pos.y)[1];
			if (route) {
				$gameSystem.setSrpgWaitMoving(true);
				$gameTemp.activeEvent().srpgMoveRouteForce(route);
			}
		}
		$gameSystem.setSubBattlePhase('auto_actor_action');
	};

	// standardize the APIs for choosing actions
	Game_Actor.prototype.makeSrpgActions = function() {
		this.makeActions();
		if (this.isConfused()) {
			this.makeConfusionActions();
		}
	};


	// handle cell targeting
	var _srpgInvokeAutoUnitAction = Scene_Map.prototype.srpgInvokeAutoUnitAction;
	Scene_Map.prototype.srpgInvokeAutoUnitAction = function() {
		// set up AoE around the target position
		var pos = $gameTemp.AITargetPos();
		if (pos) {
			$gameTemp.showArea(pos.x, pos.y);
		}

		// invoke the skill as normal
		_srpgInvokeAutoUnitAction.call(this);

		// correctly move the cursor to target position
		if (pos) {
			$gameTemp.setAutoMoveDestinationValid(true);
			$gameTemp.setAutoMoveDestination(pos.x, pos.y);
		}

		// clear the target position, just to be sure
		$gameTemp.clearAITargetPos();
	};

//====================================================================
// Primary AI logic
//====================================================================

	// find an AI unit
	Scene_Map.prototype.srpgGetAIUnit = function(type) {
		var selection = null;
		$gameMap.events().some(function (event) {
			if (event && !event.isErased() && event.isType() === type) {
				var unit = $gameSystem.EventToUnit(event.eventId())[1];
				if (unit && unit.canMove() && !unit.srpgTurnEnd()) {
					selection = event;
					return true;
				}
			}
			return false;
		});

		if (!selection) return false;
		$gameTemp.setActiveEvent(selection);
		return true;
	};

	// decide a unit's action, target, and movement
	Scene_Map.prototype.srpgAICommand = function() {
		var event = $gameTemp.activeEvent();
		var user = $gameSystem.EventToUnit(event.eventId())[1];
		if (!event || !user) return false;

		// choose action and target
		var target = null;
		while (true) { // dangerous! limit loops to # of skills the user has?
			user.makeSrpgActions();
			$gameSystem.srpgMakeMoveTable(event);
			$gameTemp.clearAIPos();
			$gameTemp.clearAITargetPos();
			target = this.srpgAITarget(user, event, user.action(0));

			var item = user.currentAction().item();
			if (target || !item || $gameTemp.noTarget(item.id)) break;
			$gameTemp.setNoTarget(item.id);
		}
		$gameTemp.clearNoTarget();

		// standing units skip their turn entirely
		var user = $gameSystem.EventToUnit(event.eventId())[1];
		if (user.battleMode() === 'stand') {
			if (user.hpRate() < 1.0 || (target && target.isType() != event.isType())) {
				user.setBattleMode('normal');
			} else {
				$gameTemp.clearMoveTable();
				user.onAllActionsEnd();
				return false;
			}
		}

		// decide movement, if not decided by target
		if (!$gameTemp.AIPos()) {
			this.srpgAIPosition(user, event, user.action(0));
		}

		return true;
	};

//====================================================================
// Don't select skills we know have no targets
//====================================================================

	// initialize the no-target table
	var _Game_Temp_initialize = Game_Temp.prototype.initialize;
	Game_Temp.prototype.initialize = function() {
		_Game_Temp_initialize.call(this);
		this.clearNoTarget();
	};

	// check if the skill had no targets before
	Game_Temp.prototype.noTarget = function(skillId) {
		return (skillId > 0 && !!this._noTargetList[skillId]);
	};

	// track that this skill had no targets
	Game_Temp.prototype.setNoTarget = function(skillId) {
		if (skillId > 0) this._noTargetList[skillId] = true;
	};

	// clear the list of skills with no target
	Game_Temp.prototype.clearNoTarget = function() {
		this._noTargetList = [];
	};

	// we've already confirmed there are no valid targets for this skill
	var _canUse = Game_BattlerBase.prototype.canUse;
	Game_BattlerBase.prototype.canUse = function(item) {
		if ($gameSystem.isSRPGMode() && $gameSystem.isBattlePhase() !== "actor_phase" &&
		DataManager.isSkill(item) && $gameTemp.noTarget(item.id)) {
			return false;
		}
		return _canUse.call(this, item);
	}

//====================================================================
// Target-finding
//====================================================================

	// new AI knows how to use AoEs, even with holes
	Game_System.prototype.srpgAIUnderstandsAoE = true;

	// decide what target to go after
	Scene_Map.prototype.srpgAITarget = function(user, event, action) {

		// no action, no target
		if (!user || !event || !action || !action.item()) return null;

		// track whether this is an AoE effect or not
		var isAoE = (action.area && action.area() > 0);

		// skills that can only affect yourself
		if (user.srpgSkillRange(action.item()) <= 0 && !isAoE) {
			if (action.isForFriend()) {
				$gameTemp.setTargetEvent(event);
				if (action.item().meta.notUseAfterMove) { // can't move, set the position
					$gameTemp.setAIPos({x: event.posX(), y: event.posY()});
				}
				return event;
			}
			return null;
		}

		// notetag to ignore priority targets
		if (action.item().meta.aiIgnoreAiming || user.confusionLevel() > 0) {
			$gameTemp.setSrpgPriorityTarget(null);
		} else {
			this.srpgPriorityTarget(user);
		}

		var bestScore = 0;
		var bestPriority = false;
		var bestTarget = null;
		var bestTargetPos = null;
		var bestPos = null;
		
		var bestTargetArray = [];
		var bestTargetPosArray = [];
		var bestPosArray = [];

		if (!isAoE) { // targeting a single unit
			$gameMap.events().forEach(function(target) {
				if (!target) return;

				var posList = $gameTemp.RangeMoveTable(target.posX(), target.posY());
				for (var i = 0; i < posList.length; i++) {
					var pos = posList[i];
					var priority = false;
					var score = target.targetScore(user, action, pos);
					// check priority target
					if (score >= 0 && $gameTemp.isSrpgPriorityTarget() == target) {
						priority = true;
					}
					if ( (priority && !bestPriority) || (score > bestScore && priority == bestPriority) ) {
						bestTargetArray = []; bestPosArray = []; //clear options (as there is a better one)
						bestScore = score;
						bestPriority = priority;
						bestTargetArray.push(target);
						bestPosArray.push(pos);
					} //target has same score as the last ones
					else if (score == bestScore && score > 0 && priority == bestPriority) {
						bestTargetArray.push(target);
						bestPosArray.push(pos);
					}
				}
			});
			if (bestTargetArray.length != 0){
				//choose an option from the arrays randomly
				var randomIndex = Math.floor(Math.random()*bestTargetArray.length);
				bestTarget = bestTargetArray[randomIndex];
				bestPos = bestPosArray[randomIndex];
				bestTargetArray = []; bestPosArray = []; //clear options (as to not leave junk)
			}
		} else { // targeting an AoE effect
			$gameTemp.moveList().forEach(function (targetPos) {
				if (!targetPos) return;
				var x = targetPos[0];
				var y = targetPos[1];

				var posList = $gameTemp.RangeMoveTable(x, y);
				for (var i = 0; i < posList.length; i++) {
					var pos = posList[i];
					var r = action.area();
					var mr = action.minArea();
					var t = $gameTemp.correctShape(user, action.areaType());
					var d = $gameMap.dirBetween(pos.x, pos.y, x, y);
					var priority = false;

					var score = $gameMap.events().reduce(function(value, target) {
						if (target && target != event && target.inArea(x, y, r, mr, t, d)) {
							var bonus = target.targetScore(user, action, pos);
							if (!isNaN(bonus)) {
								value += bonus;
								if (bonus > 0 && target == $gameTemp.isSrpgPriorityTarget()) {
									priority = true;
								}
							}
						}
						return value;
					}, 0);

					// check if the user is in the AoE
					if ($gameMap.inArea(pos.x - x, pos.y - y, r, mr, t, d)) {
						var bonus = event.targetScore(user, action, pos);
						if (!isNaN(bonus)) {
							score += bonus;
						}
					}

					// pick the best target position
					if ((priority && !bestPriority) || (score > bestScore && priority == bestPriority)) {
						bestTargetArray = []; bestPosArray = [];
						bestScore = score;
						bestPriority = priority;
						bestTargetArray.push({x: targetPos[0], y: targetPos[1], dir: d});
						bestPosArray.push(pos);
					}
					else if (score == bestScore && score > 0 && priority == bestPriority) {
						bestTargetArray.push({x: targetPos[0], y: targetPos[1], dir: d});
						bestPosArray.push(pos);
					}
				}
			});
			if (bestTargetArray.length != 0){
				//choose an option from the arrays randomly
				var randomIndex = Math.floor(Math.random()*bestTargetArray.length);
				bestTargetPos = bestTargetArray[randomIndex]; //AoE uses BestTargetPos instead of BestTarget
				bestPos = bestPosArray[randomIndex];
				bestTargetArray = []; bestPosArray = []; //clear options (as to not leave junk)
			}
		}

		// set up AoE targets
		if (bestTargetPos) {
			$gameTemp.showArea(bestTargetPos.x, bestTargetPos.y, bestTargetPos.dir);
			$gameTemp.setAITargetPos(bestTargetPos);
			$gameTemp.selectArea(user, action);
			if ($gameTemp.areaTargets().length > 0) {
				bestTarget = $gameTemp.areaTargets().shift().event;
			}
			$gameTemp.clearArea();
		}
		// set the optimal target and position
		$gameTemp.setTargetEvent(bestTarget);
		if (bestTarget != event || isAoE || action.item().meta.notUseAfterMove) {
			$gameTemp.setAIPos(bestPos);
		} else {
			$gameTemp.clearAIPos(); // self-target can go wherever
		}
		return bestTarget;
	};

	// Obtém a pontuação do alvo
Game_CharacterBase.prototype.targetScore = function(user, action, pos) {
    if (this.isErased()) return 0; // Se o alvo foi apagado, retorna 0
    var targetAry = $gameSystem.EventToUnit(this.eventId());
    if (!targetAry) return 0; // Se não é um alvo válido, retorna 0
    var target = targetAry[1];

    // Inicializa a pontuação básica com base na taxa de ameaça do alvo
    var score = target.tgr;

    // Ignora alvos que a IA deve evitar
    if (target.priorityTag('aiIgnore') && target != user) return 0;

    // Verifica se o alvo é amigo ou inimigo e aplica modificadores
    if (user.confusionLevel() != 2) {
        if ((target.isActor() == user.isActor()) == (user.confusionLevel() < 3)) {
            if (!action.isForFriend()) score = 0;
            else score *= action.aiFriendRate();
        } else {
            if (!action.isForOpponent()) score = 0;
            else score *= action.aiOpponentRate();
        }
    }

    // Verifica se a pontuação já está em zero
    if (score == 0) return 0;

     // Agora aplicamos a lógica de chance para priorizar o alvo
	 if (target.isActor() && target.actor().meta.aiPriorityTarget) {
        var baseChanceToPrioritize = 0.2; // Chance base de 20%
        var incrementPerCounter = 0.02; // Incremento de 2% por contador de estado
        

        // Obtém o valor do contador de estado e calcula o bônus de chance
        var stateCounterValue = target.getStateCounter(155) || 0;
        var chanceToPrioritize = baseChanceToPrioritize + (stateCounterValue * incrementPerCounter);

        // Garante que a chance de priorização não exceda 100%
        chanceToPrioritize = Math.min(chanceToPrioritize, 1.0);

        // Se a chance for bem-sucedida, aplica um bônus à pontuação
        if (Math.random() < chanceToPrioritize) {
            score *= 2; // Aumenta a pontuação para priorizar esse alvo
        }
    }

    // Outras variáveis para o cálculo (stats e switches)
    var s = $gameSwitches._data;
    var v = $gameVariables._data;
    var a = user;
    var b = target;
    var item = action.item();

    // Valores de posição
    var _x = pos.x;
    var _y = pos.y;
    var _d = (target != user) ? this.dirTo(_x, _y) : this.direction();

    var range = (target != user) ? this.distTo(_x, _y) : 0;
	var distance = $gameTemp.MoveTable(_x, _y)[1].length - 1;
    var front = this.direction() == _d ? 1 : 0;
    var back = this.direction() == 10 - _d ? 1 : 0;
    var side = (!front && !back) ? 1 : 0;
    var damageFloor = $gameMap.isDamageFloor(_x, _y) ? 1 : 0;
    var region = $gameMap.regionId(_x, _y) || 0;
    var terrain = $gameMap.terrainTag(_x, _y) || 0;
    var tag = terrain;

    // Aplica a fórmula para a pontuação final
    if (item.meta.aiTarget) {
        score *= eval(item.meta.aiTarget);
    } else if (user.isActor() && user.currentClass().meta.aiTarget) {
        score *= eval(user.currentClass().meta.aiTarget);
    } else if (user.isActor() && user.actor().meta.aiTarget) {
        score *= eval(user.actor().meta.aiTarget);
    } else if (user.isEnemy() && user.enemy().meta.aiTarget) {
        score *= eval(user.enemy().meta.aiTarget);
    } else {
        score *= eval(_targetFormula);
    }

    return Number(score);
};
	// Check if the AI should avoid targeting friends
	Game_Action.prototype.aiFriendRate = function() {
		if (!this.item() || !this.item().meta.aiFriendRate) return 1;
		else return Number(this.item().meta.aiFriendRate);
	};
	// Check if the AI should avoid targeting opponents
	Game_Action.prototype.aiOpponentRate = function() {
		if (!this.item() || !this.item().meta.aiOpponentRate) return 1;
		else return Number(this.item().meta.aiOpponentRate);
	};


//====================================================================
// Position-finding
//====================================================================
// NOTE (Digimon Tactics): srpgAIPosition and positionScore used to live
// here, but SRPG_MoveMethod.js (loaded after this plugin) completely
// reassigns Scene_Map.prototype.srpgAIPosition, so this plugin's version
// never ran. Removed to avoid confusion - see the MOVE FORMULAS note in
// the help text above. AI movement is decided by SRPG_MoveMethod.js.

//====================================================================
// Event flags
//====================================================================

	// track the event's flag
	Game_Event.prototype.setAiFlag = function(type) {
		this._aiFlag = type;
	};
	Game_Event.prototype.clearAiFlag = function() {
		this._aiFlag = null;
	};
	Game_Event.prototype.aiFlag = function() {
		return this._aiFlag;
	};

	// set up default flags from events
	var _setAllEventType = Game_System.prototype.setAllEventType;
	Game_System.prototype.setAllEventType = function() {
		_setAllEventType.call(this);
		$gameMap.events().forEach(function(event) {
			if (event.event().meta.aiFlag) {
				event.setAiFlag(event.event().meta.aiFlag);
			} else {
				event.clearAiFlag();
			}
		});
	};

})();
