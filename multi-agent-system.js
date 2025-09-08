/**
 * Multi-Agent System for Chess AI Development
 * Coordinates multiple specialized agents for chess AI development and testing
 */

class MultiAgentSystem {
    constructor(chessEngine) {
        this.chessEngine = chessEngine;
        this.agents = {};
        this.communicationHub = new CommunicationHub();
        this.taskQueue = [];
        this.isRunning = false;
        this.performanceMetrics = {
            totalTasks: 0,
            completedTasks: 0,
            failedTasks: 0,
            averageResponseTime: 0
        };
        
        this.initializeAgents();
        this.setupEventListeners();
        
        this.log('Multi-Agent System initialized');
    }

    initializeAgents() {
        // Move Generator Agent - Generates possible moves
        this.agents.moveGenerator = new MoveGeneratorAgent(this.chessEngine, this.communicationHub);
        
        // Position Evaluator Agent - Evaluates board positions
        this.agents.positionEvaluator = new PositionEvaluatorAgent(this.chessEngine, this.communicationHub);
        
        // Strategy Planner Agent - Plans long-term strategy
        this.agents.strategyPlanner = new StrategyPlannerAgent(this.chessEngine, this.communicationHub);
        
        // Test Runner Agent - Runs and manages tests
        this.agents.testRunner = new TestRunnerAgent(this.chessEngine, this.communicationHub);
        
        // Code Generator Agent - Generates code improvements
        this.agents.codeGenerator = new CodeGeneratorAgent(this.chessEngine, this.communicationHub);
        
        // Performance Monitor Agent - Monitors system performance
        this.agents.performanceMonitor = new PerformanceMonitorAgent(this.chessEngine, this.communicationHub);
        
        this.log(`Initialized ${Object.keys(this.agents).length} agents`);
    }

    setupEventListeners() {
        // Listen for agent communications
        this.communicationHub.on('agent:request', (data) => {
            this.handleAgentRequest(data);
        });
        
        this.communicationHub.on('agent:response', (data) => {
            this.handleAgentResponse(data);
        });
        
        this.communicationHub.on('agent:error', (data) => {
            this.handleAgentError(data);
        });
        
        // Listen for task completion
        this.communicationHub.on('task:completed', (data) => {
            this.handleTaskCompletion(data);
        });
    }

    async start() {
        if (this.isRunning) {
            this.log('Multi-Agent System is already running');
            return;
        }
        
        this.isRunning = true;
        this.log('Starting Multi-Agent System...');
        
        // Start all agents
        for (const [name, agent] of Object.entries(this.agents)) {
            try {
                await agent.start();
                this.log(`Agent ${name} started successfully`);
            } catch (error) {
                this.log(`Failed to start agent ${name}: ${error.message}`, 'error');
            }
        }
        
        // Start task processing
        this.startTaskProcessing();
        
        this.log('Multi-Agent System started successfully');
    }

    async stop() {
        if (!this.isRunning) {
            this.log('Multi-Agent System is not running');
            return;
        }
        
        this.isRunning = false;
        this.log('Stopping Multi-Agent System...');
        
        // Stop all agents
        for (const [name, agent] of Object.entries(this.agents)) {
            try {
                await agent.stop();
                this.log(`Agent ${name} stopped successfully`);
            } catch (error) {
                this.log(`Failed to stop agent ${name}: ${error.message}`, 'error');
            }
        }
        
        this.log('Multi-Agent System stopped');
    }

    async processChessMove() {
        const startTime = Date.now();
        
        try {
            // Create a complex task that involves multiple agents
            const task = {
                id: `chess-move-${Date.now()}`,
                type: 'chess-move',
                priority: 'high',
                data: {
                    currentPosition: this.chessEngine.getFEN(),
                    currentPlayer: this.chessEngine.getCurrentPlayer(),
                    gameState: this.chessEngine.getGameState()
                },
                agents: ['moveGenerator', 'positionEvaluator', 'strategyPlanner'],
                createdAt: new Date()
            };
            
            this.taskQueue.push(task);
            this.performanceMetrics.totalTasks++;
            
            // Process the task
            const result = await this.executeTask(task);
            
            const responseTime = Date.now() - startTime;
            this.updatePerformanceMetrics(responseTime, true);
            
            return result;
            
        } catch (error) {
            this.log(`Error processing chess move: ${error.message}`, 'error');
            this.updatePerformanceMetrics(Date.now() - startTime, false);
            throw error;
        }
    }

    async executeTask(task) {
        this.log(`Executing task: ${task.type} (ID: ${task.id})`);
        
        const results = {};
        
        // Execute task with each assigned agent
        for (const agentName of task.agents) {
            const agent = this.agents[agentName];
            if (agent) {
                try {
                    const result = await agent.processTask(task);
                    results[agentName] = result;
                    this.log(`Agent ${agentName} completed task ${task.id}`);
                } catch (error) {
                    this.log(`Agent ${agentName} failed task ${task.id}: ${error.message}`, 'error');
                    results[agentName] = { error: error.message };
                }
            }
        }
        
        // Combine results from all agents
        const combinedResult = this.combineAgentResults(results, task);
        
        // Notify task completion
        this.communicationHub.emit('task:completed', {
            taskId: task.id,
            results: combinedResult,
            timestamp: new Date()
        });
        
        return combinedResult;
    }

    combineAgentResults(results, task) {
        switch (task.type) {
            case 'chess-move':
                return this.combineChessMoveResults(results);
            case 'code-generation':
                return this.combineCodeGenerationResults(results);
            case 'testing':
                return this.combineTestingResults(results);
            default:
                return results;
        }
    }

    combineChessMoveResults(results) {
        const moveGenerator = results.moveGenerator;
        const positionEvaluator = results.positionEvaluator;
        const strategyPlanner = results.strategyPlanner;
        
        if (!moveGenerator || moveGenerator.error) {
            return { error: 'Move generation failed' };
        }
        
        // Combine move generation with position evaluation
        const evaluatedMoves = moveGenerator.moves.map(move => {
            const evaluation = positionEvaluator.evaluations?.[`${move.from.row}-${move.from.col}-${move.to.row}-${move.to.col}`] || 0;
            return {
                ...move,
                evaluation,
                confidence: Math.abs(evaluation) / 1000 // Normalize to 0-1
            };
        });
        
        // Apply strategy planning
        const strategicMoves = strategyPlanner.strategicAdjustments ? 
            this.applyStrategicAdjustments(evaluatedMoves, strategyPlanner.strategicAdjustments) :
            evaluatedMoves;
        
        // Sort by evaluation score
        strategicMoves.sort((a, b) => b.evaluation - a.evaluation);
        
        return {
            bestMove: strategicMoves[0],
            allMoves: strategicMoves,
            confidence: strategicMoves[0]?.confidence || 0,
            reasoning: {
                moveGenerator: moveGenerator.reasoning,
                positionEvaluator: positionEvaluator.reasoning,
                strategyPlanner: strategyPlanner.reasoning
            }
        };
    }

    applyStrategicAdjustments(moves, adjustments) {
        return moves.map(move => {
            let adjustedEvaluation = move.evaluation;
            
            // Apply strategic bonuses/penalties
            if (adjustments.centerControl && this.isCenterMove(move)) {
                adjustedEvaluation += adjustments.centerControl * 50;
            }
            
            if (adjustments.kingSafety && this.affectsKingSafety(move)) {
                adjustedEvaluation += adjustments.kingSafety * 30;
            }
            
            if (adjustments.pawnStructure && this.affectsPawnStructure(move)) {
                adjustedEvaluation += adjustments.pawnStructure * 20;
            }
            
            return {
                ...move,
                evaluation: adjustedEvaluation,
                strategicAdjustments: adjustments
            };
        });
    }

    isCenterMove(move) {
        const centerSquares = [[3, 3], [3, 4], [4, 3], [4, 4]];
        return centerSquares.some(([row, col]) => 
            (move.to.row === row && move.to.col === col) ||
            (move.from.row === row && move.from.col === col)
        );
    }

    affectsKingSafety(move) {
        // Check if move affects king safety
        const piece = this.chessEngine.getPieceAt(move.from.row, move.from.col);
        return piece && (piece.type === 'king' || piece.type === 'queen' || piece.type === 'rook');
    }

    affectsPawnStructure(move) {
        const piece = this.chessEngine.getPieceAt(move.from.row, move.from.col);
        return piece && piece.type === 'pawn';
    }

    startTaskProcessing() {
        const processTasks = async () => {
            if (!this.isRunning) return;
            
            if (this.taskQueue.length > 0) {
                const task = this.taskQueue.shift();
                try {
                    await this.executeTask(task);
                } catch (error) {
                    this.log(`Task processing error: ${error.message}`, 'error');
                }
            }
            
            // Continue processing
            setTimeout(processTasks, 100);
        };
        
        processTasks();
    }

    handleAgentRequest(data) {
        this.log(`Agent request from ${data.from}: ${data.type}`);
    }

    handleAgentResponse(data) {
        this.log(`Agent response from ${data.from}: ${data.type}`);
    }

    handleAgentError(data) {
        this.log(`Agent error from ${data.from}: ${data.error}`, 'error');
    }

    handleTaskCompletion(data) {
        this.performanceMetrics.completedTasks++;
        this.log(`Task ${data.taskId} completed successfully`);
    }

    updatePerformanceMetrics(responseTime, success) {
        if (success) {
            this.performanceMetrics.completedTasks++;
        } else {
            this.performanceMetrics.failedTasks++;
        }
        
        // Update average response time
        const totalTasks = this.performanceMetrics.completedTasks + this.performanceMetrics.failedTasks;
        this.performanceMetrics.averageResponseTime = 
            (this.performanceMetrics.averageResponseTime * (totalTasks - 1) + responseTime) / totalTasks;
    }

    getPerformanceMetrics() {
        return { ...this.performanceMetrics };
    }

    getAgentStatus() {
        const status = {};
        for (const [name, agent] of Object.entries(this.agents)) {
            status[name] = {
                isActive: agent.isActive,
                lastActivity: agent.lastActivity,
                tasksProcessed: agent.tasksProcessed || 0,
                errors: agent.errors || 0
            };
        }
        return status;
    }

    log(message, level = 'info') {
        const timestamp = new Date().toISOString();
        console.log(`[MultiAgentSystem] ${timestamp} - ${message}`);
        
        // Emit to UI
        if (typeof window !== 'undefined' && window.updateLog) {
            window.updateLog(message, level);
        }
    }
}

// Communication Hub for inter-agent communication
class CommunicationHub {
    constructor() {
        this.listeners = new Map();
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        const callbacks = this.listeners.get(event) || [];
        callbacks.forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in event listener for ${event}:`, error);
            }
        });
    }

    off(event, callback) {
        const callbacks = this.listeners.get(event) || [];
        const index = callbacks.indexOf(callback);
        if (index > -1) {
            callbacks.splice(index, 1);
        }
    }
}

// Base Agent Class
class BaseAgent {
    constructor(chessEngine, communicationHub) {
        this.chessEngine = chessEngine;
        this.communicationHub = communicationHub;
        this.isActive = false;
        this.lastActivity = null;
        this.tasksProcessed = 0;
        this.errors = 0;
        this.name = this.constructor.name;
    }

    async start() {
        this.isActive = true;
        this.lastActivity = new Date();
        this.log('Agent started');
    }

    async stop() {
        this.isActive = false;
        this.log('Agent stopped');
    }

    async processTask(task) {
        this.lastActivity = new Date();
        this.tasksProcessed++;
        
        try {
            const result = await this.executeTask(task);
            return result;
        } catch (error) {
            this.errors++;
            this.log(`Task processing error: ${error.message}`, 'error');
            throw error;
        }
    }

    log(message, level = 'info') {
        const timestamp = new Date().toISOString();
        console.log(`[${this.name}] ${timestamp} - ${message}`);
    }
}

// Move Generator Agent
class MoveGeneratorAgent extends BaseAgent {
    async executeTask(task) {
        if (task.type !== 'chess-move') {
            throw new Error('Invalid task type for MoveGeneratorAgent');
        }
        
        const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer())
            .filter(move => this.chessEngine.isValidMove(move));
        
        // Categorize moves
        const categorizedMoves = this.categorizeMoves(moves);
        
        return {
            moves: categorizedMoves,
            totalMoves: moves.length,
            reasoning: `Generated ${moves.length} legal moves for ${this.chessEngine.getCurrentPlayer()}`
        };
    }

    categorizeMoves(moves) {
        const categories = {
            captures: [],
            checks: [],
            center: [],
            development: [],
            castling: [],
            other: []
        };
        
        moves.forEach(move => {
            if (move.type === 'capture') {
                categories.captures.push(move);
            } else if (move.type === 'castling') {
                categories.castling.push(move);
            } else if (this.isCenterMove(move)) {
                categories.center.push(move);
            } else if (this.isDevelopmentMove(move)) {
                categories.development.push(move);
            } else if (this.isCheckMove(move)) {
                categories.checks.push(move);
            } else {
                categories.other.push(move);
            }
        });
        
        return Object.values(categories).flat();
    }

    isCenterMove(move) {
        const centerSquares = [[3, 3], [3, 4], [4, 3], [4, 4]];
        return centerSquares.some(([row, col]) => 
            move.to.row === row && move.to.col === col
        );
    }

    isDevelopmentMove(move) {
        const piece = this.chessEngine.getPieceAt(move.from.row, move.from.col);
        return piece && (piece.type === 'knight' || piece.type === 'bishop') && !piece.hasMoved;
    }

    isCheckMove(move) {
        // Make temporary move to check if it results in check
        const originalBoard = this.chessEngine.board.map(row => row.map(cell => cell ? { ...cell } : null));
        this.chessEngine.makeMove(move);
        const isCheck = this.chessEngine.isInCheck(this.chessEngine.getCurrentPlayer() === 'white' ? 'black' : 'white');
        this.chessEngine.board = originalBoard;
        return isCheck;
    }
}

// Position Evaluator Agent
class PositionEvaluatorAgent extends BaseAgent {
    async executeTask(task) {
        if (task.type !== 'chess-move') {
            throw new Error('Invalid task type for PositionEvaluatorAgent');
        }
        
        const evaluations = {};
        const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer())
            .filter(move => this.chessEngine.isValidMove(move));
        
        // Evaluate each move
        for (const move of moves) {
            const key = `${move.from.row}-${move.from.col}-${move.to.row}-${move.to.col}`;
            evaluations[key] = this.evaluateMove(move);
        }
        
        return {
            evaluations,
            reasoning: `Evaluated ${Object.keys(evaluations).length} moves using advanced position analysis`
        };
    }

    evaluateMove(move) {
        // Make temporary move
        const originalBoard = this.chessEngine.board.map(row => row.map(cell => cell ? { ...cell } : null));
        this.chessEngine.makeMove(move);
        
        // Evaluate resulting position
        const evaluation = this.chessEngine.evaluatePosition();
        
        // Restore board
        this.chessEngine.board = originalBoard;
        
        return evaluation;
    }
}

// Strategy Planner Agent
class StrategyPlannerAgent extends BaseAgent {
    async executeTask(task) {
        if (task.type !== 'chess-move') {
            throw new Error('Invalid task type for StrategyPlannerAgent');
        }
        
        const gamePhase = this.determineGamePhase();
        const strategicAdjustments = this.getStrategicAdjustments(gamePhase);
        
        return {
            gamePhase,
            strategicAdjustments,
            reasoning: `Applied ${gamePhase} strategy with ${Object.keys(strategicAdjustments).length} adjustments`
        };
    }

    determineGamePhase() {
        const moveCount = this.chessEngine.getMoveCount();
        const materialCount = this.countMaterial();
        
        if (moveCount < 20) return 'opening';
        if (materialCount > 20) return 'middlegame';
        return 'endgame';
    }

    countMaterial() {
        let count = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.chessEngine.getPieceAt(row, col);
                if (piece && piece.type !== 'king') {
                    count++;
                }
            }
        }
        return count;
    }

    getStrategicAdjustments(gamePhase) {
        const adjustments = {
            centerControl: 0,
            kingSafety: 0,
            pawnStructure: 0,
            pieceActivity: 0
        };
        
        switch (gamePhase) {
            case 'opening':
                adjustments.centerControl = 1.2;
                adjustments.pieceActivity = 1.1;
                break;
            case 'middlegame':
                adjustments.kingSafety = 1.3;
                adjustments.centerControl = 1.1;
                break;
            case 'endgame':
                adjustments.pawnStructure = 1.4;
                adjustments.pieceActivity = 1.2;
                break;
        }
        
        return adjustments;
    }
}

// Test Runner Agent
class TestRunnerAgent extends BaseAgent {
    constructor(chessEngine, communicationHub) {
        super(chessEngine, communicationHub);
        this.testResults = [];
        this.isRunningTests = false;
    }

    async executeTask(task) {
        if (task.type === 'testing') {
            return await this.runTests(task);
        } else if (task.type === 'chess-move') {
            return await this.validateMove(task);
        }
        
        throw new Error('Invalid task type for TestRunnerAgent');
    }

    async runTests(task) {
        this.isRunningTests = true;
        const testResults = [];
        
        try {
            // Run chess engine tests
            testResults.push(await this.testChessEngine());
            
            // Run AI algorithm tests
            testResults.push(await this.testAIAlgorithms());
            
            // Run performance tests
            testResults.push(await this.testPerformance());
            
            this.testResults = testResults;
            
            return {
                testResults,
                passed: testResults.filter(t => t.passed).length,
                failed: testResults.filter(t => !t.passed).length,
                reasoning: `Ran ${testResults.length} test suites with ${testResults.filter(t => t.passed).length} passing`
            };
            
        } finally {
            this.isRunningTests = false;
        }
    }

    async testChessEngine() {
        const tests = [
            { name: 'Board Initialization', test: () => this.chessEngine.getBoard().length === 8 },
            { name: 'Move Generation', test: () => this.chessEngine.getAllMoves('white').length > 0 },
            { name: 'Move Validation', test: () => {
                const moves = this.chessEngine.getAllMoves('white');
                return moves.some(move => this.chessEngine.isValidMove(move));
            }},
            { name: 'Game State', test: () => this.chessEngine.getGameState() !== null }
        ];
        
        const results = tests.map(test => ({
            name: test.name,
            passed: test.test(),
            timestamp: new Date()
        }));
        
        return {
            suite: 'Chess Engine',
            results,
            passed: results.every(r => r.passed)
        };
    }

    async testAIAlgorithms() {
        const tests = [
            { name: 'Minimax Algorithm', test: () => {
                const move = this.chessEngine.getBestMove(2);
                return move !== null;
            }},
            { name: 'Position Evaluation', test: () => {
                const evaluation = this.chessEngine.evaluatePosition();
                return typeof evaluation === 'number' && !isNaN(evaluation);
            }},
            { name: 'Move Ordering', test: () => {
                const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                return moves.length > 0;
            }}
        ];
        
        const results = tests.map(test => ({
            name: test.name,
            passed: test.test(),
            timestamp: new Date()
        }));
        
        return {
            suite: 'AI Algorithms',
            results,
            passed: results.every(r => r.passed)
        };
    }

    async testPerformance() {
        const startTime = Date.now();
        
        // Test move generation performance
        const moveGenStart = Date.now();
        this.chessEngine.getAllMoves('white');
        const moveGenTime = Date.now() - moveGenStart;
        
        // Test AI move calculation performance
        const aiStart = Date.now();
        this.chessEngine.getBestMove(3);
        const aiTime = Date.now() - aiStart;
        
        const totalTime = Date.now() - startTime;
        
        const results = [
            { name: 'Move Generation Speed', passed: moveGenTime < 100, value: `${moveGenTime}ms` },
            { name: 'AI Calculation Speed', passed: aiTime < 1000, value: `${aiTime}ms` },
            { name: 'Total Performance', passed: totalTime < 2000, value: `${totalTime}ms` }
        ];
        
        return {
            suite: 'Performance',
            results,
            passed: results.every(r => r.passed)
        };
    }

    async validateMove(task) {
        const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
        const validMoves = moves.filter(move => this.chessEngine.isValidMove(move));
        
        return {
            totalMoves: moves.length,
            validMoves: validMoves.length,
            invalidMoves: moves.length - validMoves.length,
            reasoning: `Validated ${moves.length} moves, ${validMoves.length} are legal`
        };
    }
}

// Code Generator Agent
class CodeGeneratorAgent extends BaseAgent {
    async executeTask(task) {
        if (task.type !== 'code-generation') {
            throw new Error('Invalid task type for CodeGeneratorAgent');
        }
        
        const improvements = await this.generateCodeImprovements(task.data);
        
        return {
            improvements,
            reasoning: `Generated ${improvements.length} code improvement suggestions`
        };
    }

    async generateCodeImprovements(data) {
        const improvements = [];
        
        // Analyze current code and suggest improvements
        if (data.performanceIssues) {
            improvements.push({
                type: 'performance',
                description: 'Optimize move generation algorithm',
                priority: 'high',
                code: this.generateOptimizedMoveGeneration()
            });
        }
        
        if (data.bugReports) {
            improvements.push({
                type: 'bugfix',
                description: 'Fix castling validation bug',
                priority: 'medium',
                code: this.generateCastlingFix()
            });
        }
        
        return improvements;
    }

    generateOptimizedMoveGeneration() {
        return `
// Optimized move generation with caching
const moveCache = new Map();

function getCachedMoves(position, color) {
    const key = \`\${position}-\${color}\`;
    if (moveCache.has(key)) {
        return moveCache.get(key);
    }
    
    const moves = generateMoves(position, color);
    moveCache.set(key, moves);
    return moves;
}`;
    }

    generateCastlingFix() {
        return `
// Fixed castling validation
function validateCastling(move) {
    // Check if king and rook haven't moved
    if (king.hasMoved || rook.hasMoved) return false;
    
    // Check if squares between king and rook are empty
    const squares = getSquaresBetween(king.position, rook.position);
    return squares.every(square => !getPieceAt(square));
}`;
    }
}

// Performance Monitor Agent
class PerformanceMonitorAgent extends BaseAgent {
    constructor(chessEngine, communicationHub) {
        super(chessEngine, communicationHub);
        this.metrics = {
            moveGenerationTime: [],
            aiCalculationTime: [],
            memoryUsage: [],
            errorRate: 0
        };
    }

    async executeTask(task) {
        if (task.type !== 'monitoring') {
            throw new Error('Invalid task type for PerformanceMonitorAgent');
        }
        
        const performanceData = await this.collectPerformanceData();
        
        return {
            performanceData,
            reasoning: `Collected performance metrics: ${Object.keys(performanceData).join(', ')}`
        };
    }

    async collectPerformanceData() {
        return {
            moveGenerationTime: this.metrics.moveGenerationTime.slice(-10),
            aiCalculationTime: this.metrics.aiCalculationTime.slice(-10),
            memoryUsage: this.getMemoryUsage(),
            errorRate: this.metrics.errorRate,
            timestamp: new Date()
        };
    }

    getMemoryUsage() {
        if (typeof performance !== 'undefined' && performance.memory) {
            return {
                used: performance.memory.usedJSHeapSize,
                total: performance.memory.totalJSHeapSize,
                limit: performance.memory.jsHeapSizeLimit
            };
        }
        return { used: 0, total: 0, limit: 0 };
    }

    recordMoveGenerationTime(time) {
        this.metrics.moveGenerationTime.push(time);
        if (this.metrics.moveGenerationTime.length > 100) {
            this.metrics.moveGenerationTime.shift();
        }
    }

    recordAICalculationTime(time) {
        this.metrics.aiCalculationTime.push(time);
        if (this.metrics.aiCalculationTime.length > 100) {
            this.metrics.aiCalculationTime.shift();
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MultiAgentSystem, CommunicationHub, BaseAgent };
}
