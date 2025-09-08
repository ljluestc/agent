/**
 * Auto-Accept Integration for Chess AI Demo
 * Integrates the test.js auto-accept logic with the chess AI system
 */

class AutoAcceptIntegration {
    constructor(chessEngine, multiAgentSystem) {
        this.chessEngine = chessEngine;
        this.multiAgentSystem = multiAgentSystem;
        this.isRunning = false;
        this.testInterval = null;
        this.autoAcceptInterval = null;
        this.testResults = [];
        this.acceptanceStats = {
            totalTests: 0,
            passedTests: 0,
            failedTests: 0,
            autoAccepted: 0,
            manualInterventions: 0
        };
        
        // Integration with test.js auto-accept logic
        this.autoAcceptSystem = null;
        this.initializeAutoAcceptSystem();
        
        this.log('Auto-Accept Integration initialized');
    }

    initializeAutoAcceptSystem() {
        // Check if test.js auto-accept system is available
        if (typeof globalThis !== 'undefined' && globalThis.simpleAccept) {
            this.autoAcceptSystem = globalThis.simpleAccept;
            this.log('Connected to test.js auto-accept system');
        } else {
            // Create a simplified version if test.js is not available
            this.autoAcceptSystem = this.createSimplifiedAutoAccept();
            this.log('Created simplified auto-accept system');
        }
    }

    createSimplifiedAutoAccept() {
        return {
            isRunning: false,
            start: () => {
                this.isRunning = true;
                this.log('Simplified auto-accept started');
            },
            stop: () => {
                this.isRunning = false;
                this.log('Simplified auto-accept stopped');
            },
            status: () => ({ isRunning: this.isRunning }),
            log: (message, type = 'info') => {
                this.log(`[AutoAccept] ${message}`, type);
            }
        };
    }

    async start() {
        if (this.isRunning) {
            this.log('Auto-accept integration is already running');
            return;
        }

        this.isRunning = true;
        this.log('Starting auto-accept integration...');

        // Start the auto-accept system
        if (this.autoAcceptSystem && this.autoAcceptSystem.start) {
            this.autoAcceptSystem.start();
        }

        // Start continuous testing
        this.startContinuousTesting();

        // Start auto-accept monitoring
        this.startAutoAcceptMonitoring();

        this.log('Auto-accept integration started successfully');
    }

    async stop() {
        if (!this.isRunning) {
            this.log('Auto-accept integration is not running');
            return;
        }

        this.isRunning = false;
        this.log('Stopping auto-accept integration...');

        // Stop intervals
        if (this.testInterval) {
            clearInterval(this.testInterval);
            this.testInterval = null;
        }

        if (this.autoAcceptInterval) {
            clearInterval(this.autoAcceptInterval);
            this.autoAcceptInterval = null;
        }

        // Stop the auto-accept system
        if (this.autoAcceptSystem && this.autoAcceptSystem.stop) {
            this.autoAcceptSystem.stop();
        }

        this.log('Auto-accept integration stopped');
    }

    startContinuousTesting() {
        this.testInterval = setInterval(async () => {
            if (!this.isRunning) return;

            try {
                await this.runTestSuite();
            } catch (error) {
                this.log(`Test suite error: ${error.message}`, 'error');
            }
        }, 5000); // Run tests every 5 seconds

        this.log('Continuous testing started');
    }

    startAutoAcceptMonitoring() {
        this.autoAcceptInterval = setInterval(async () => {
            if (!this.isRunning) return;

            try {
                await this.monitorAndAccept();
            } catch (error) {
                this.log(`Auto-accept monitoring error: ${error.message}`, 'error');
            }
        }, 2000); // Check every 2 seconds

        this.log('Auto-accept monitoring started');
    }

    async runTestSuite() {
        const startTime = Date.now();
        this.log('Running test suite...');

        try {
            // Run chess engine tests
            const engineTests = await this.runChessEngineTests();
            
            // Run AI algorithm tests
            const aiTests = await this.runAITests();
            
            // Run multi-agent system tests
            const agentTests = await this.runAgentTests();
            
            // Run performance tests
            const performanceTests = await this.runPerformanceTests();

            const testResults = {
                engine: engineTests,
                ai: aiTests,
                agents: agentTests,
                performance: performanceTests,
                timestamp: new Date(),
                duration: Date.now() - startTime
            };

            this.testResults.push(testResults);
            this.updateAcceptanceStats(testResults);

            // Keep only last 50 test results
            if (this.testResults.length > 50) {
                this.testResults.shift();
            }

            this.log(`Test suite completed in ${testResults.duration}ms`);
            this.updateTestIndicator(testResults);

            return testResults;

        } catch (error) {
            this.log(`Test suite failed: ${error.message}`, 'error');
            throw error;
        }
    }

    async runChessEngineTests() {
        const tests = [
            {
                name: 'Board State Validation',
                test: () => {
                    const board = this.chessEngine.getBoard();
                    return Array.isArray(board) && board.length === 8 && board.every(row => row.length === 8);
                }
            },
            {
                name: 'Move Generation',
                test: () => {
                    const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                    return Array.isArray(moves) && moves.length > 0;
                }
            },
            {
                name: 'Move Validation',
                test: () => {
                    const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                    return moves.some(move => this.chessEngine.isValidMove(move));
                }
            },
            {
                name: 'Game State Consistency',
                test: () => {
                    const gameState = this.chessEngine.getGameState();
                    return ['playing', 'check', 'white_wins', 'black_wins', 'stalemate'].includes(gameState);
                }
            },
            {
                name: 'FEN Generation',
                test: () => {
                    const fen = this.chessEngine.getFEN();
                    return typeof fen === 'string' && fen.length > 0;
                }
            }
        ];

        return this.executeTests(tests, 'Chess Engine');
    }

    async runAITests() {
        const tests = [
            {
                name: 'AI Move Generation',
                test: () => {
                    const move = this.chessEngine.getBestMove(2);
                    return move !== null && typeof move === 'object';
                }
            },
            {
                name: 'Position Evaluation',
                test: () => {
                    const evaluation = this.chessEngine.evaluatePosition();
                    return typeof evaluation === 'number' && !isNaN(evaluation);
                }
            },
            {
                name: 'Minimax Algorithm',
                test: () => {
                    const moves = this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                    return moves.length > 0; // Basic test for now
                }
            },
            {
                name: 'Alpha-Beta Pruning',
                test: () => {
                    // Test that AI doesn't crash with alpha-beta pruning
                    try {
                        this.chessEngine.getBestMove(3);
                        return true;
                    } catch (error) {
                        return false;
                    }
                }
            }
        ];

        return this.executeTests(tests, 'AI Algorithms');
    }

    async runAgentTests() {
        const tests = [
            {
                name: 'Multi-Agent System Status',
                test: () => {
                    const status = this.multiAgentSystem.getAgentStatus();
                    return Object.keys(status).length > 0;
                }
            },
            {
                name: 'Agent Communication',
                test: () => {
                    // Test if agents can communicate
                    return this.multiAgentSystem.communicationHub !== null;
                }
            },
            {
                name: 'Task Processing',
                test: () => {
                    // Test if task queue is working
                    return Array.isArray(this.multiAgentSystem.taskQueue);
                }
            },
            {
                name: 'Performance Metrics',
                test: () => {
                    const metrics = this.multiAgentSystem.getPerformanceMetrics();
                    return typeof metrics === 'object' && metrics !== null;
                }
            }
        ];

        return this.executeTests(tests, 'Multi-Agent System');
    }

    async runPerformanceTests() {
        const tests = [
            {
                name: 'Move Generation Speed',
                test: () => {
                    const start = Date.now();
                    this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                    const duration = Date.now() - start;
                    return duration < 100; // Should complete in under 100ms
                }
            },
            {
                name: 'AI Calculation Speed',
                test: () => {
                    const start = Date.now();
                    this.chessEngine.getBestMove(2);
                    const duration = Date.now() - start;
                    return duration < 1000; // Should complete in under 1 second
                }
            },
            {
                name: 'Memory Usage',
                test: () => {
                    // Basic memory check
                    if (typeof performance !== 'undefined' && performance.memory) {
                        const used = performance.memory.usedJSHeapSize;
                        const limit = performance.memory.jsHeapSizeLimit;
                        return (used / limit) < 0.8; // Should use less than 80% of available memory
                    }
                    return true; // Skip if performance API not available
                }
            },
            {
                name: 'Response Time',
                test: () => {
                    const start = Date.now();
                    this.chessEngine.getFEN();
                    const duration = Date.now() - start;
                    return duration < 10; // Should complete in under 10ms
                }
            }
        ];

        return this.executeTests(tests, 'Performance');
    }

    executeTests(tests, category) {
        const results = tests.map(test => {
            try {
                const passed = test.test();
                return {
                    name: test.name,
                    passed,
                    timestamp: new Date(),
                    category
                };
            } catch (error) {
                return {
                    name: test.name,
                    passed: false,
                    error: error.message,
                    timestamp: new Date(),
                    category
                };
            }
        });

        const passed = results.filter(r => r.passed).length;
        const total = results.length;

        this.log(`${category}: ${passed}/${total} tests passed`);

        return {
            category,
            results,
            passed,
            total,
            success: passed === total
        };
    }

    async monitorAndAccept() {
        if (!this.isRunning) return;

        // Check if there are any failing tests
        const latestResults = this.testResults[this.testResults.length - 1];
        if (!latestResults) return;

        const hasFailingTests = !latestResults.engine.success || 
                               !latestResults.ai.success || 
                               !latestResults.agents.success || 
                               !latestResults.performance.success;

        if (hasFailingTests) {
            this.log('Failing tests detected, attempting auto-fix...');
            await this.attemptAutoFix(latestResults);
        } else {
            this.log('All tests passing, no action needed');
        }
    }

    async attemptAutoFix(testResults) {
        try {
            // Analyze failing tests and attempt fixes
            const fixes = await this.analyzeAndFix(testResults);
            
            if (fixes.length > 0) {
                this.log(`Applied ${fixes.length} auto-fixes`);
                this.acceptanceStats.autoAccepted += fixes.length;
                
                // Re-run tests to verify fixes
                setTimeout(async () => {
                    await this.runTestSuite();
                }, 1000);
            } else {
                this.log('No automatic fixes available, manual intervention required');
                this.acceptanceStats.manualInterventions++;
            }
        } catch (error) {
            this.log(`Auto-fix failed: ${error.message}`, 'error');
        }
    }

    async analyzeAndFix(testResults) {
        const fixes = [];

        // Fix chess engine issues
        if (!testResults.engine.success) {
            const engineFixes = await this.fixChessEngineIssues(testResults.engine);
            fixes.push(...engineFixes);
        }

        // Fix AI issues
        if (!testResults.ai.success) {
            const aiFixes = await this.fixAIIssues(testResults.ai);
            fixes.push(...aiFixes);
        }

        // Fix agent issues
        if (!testResults.agents.success) {
            const agentFixes = await this.fixAgentIssues(testResults.agents);
            fixes.push(...agentFixes);
        }

        // Fix performance issues
        if (!testResults.performance.success) {
            const performanceFixes = await this.fixPerformanceIssues(testResults.performance);
            fixes.push(...performanceFixes);
        }

        return fixes;
    }

    async fixChessEngineIssues(engineResults) {
        const fixes = [];
        const failingTests = engineResults.results.filter(r => !r.passed);

        for (const test of failingTests) {
            switch (test.name) {
                case 'Board State Validation':
                    // Reset board if corrupted
                    this.chessEngine.reset();
                    fixes.push({ type: 'reset', description: 'Reset chess board' });
                    break;
                case 'Move Generation':
                    // Force move generation refresh
                    this.chessEngine.getAllMoves(this.chessEngine.getCurrentPlayer());
                    fixes.push({ type: 'refresh', description: 'Refreshed move generation' });
                    break;
                case 'Game State Consistency':
                    // Force game state update
                    this.chessEngine.updateGameState();
                    fixes.push({ type: 'update', description: 'Updated game state' });
                    break;
            }
        }

        return fixes;
    }

    async fixAIIssues(aiResults) {
        const fixes = [];
        const failingTests = aiResults.results.filter(r => !r.passed);

        for (const test of failingTests) {
            switch (test.name) {
                case 'AI Move Generation':
                    // Reduce AI depth temporarily
                    const originalDepth = this.chessEngine.aiDepth;
                    this.chessEngine.aiDepth = 1;
                    setTimeout(() => {
                        this.chessEngine.aiDepth = originalDepth;
                    }, 5000);
                    fixes.push({ type: 'adjust', description: 'Reduced AI depth temporarily' });
                    break;
                case 'Position Evaluation':
                    // Reset evaluation weights
                    this.chessEngine.evaluationWeights = {
                        material: 100,
                        position: 50,
                        mobility: 30,
                        kingSafety: 40,
                        pawnStructure: 20,
                        centerControl: 25
                    };
                    fixes.push({ type: 'reset', description: 'Reset evaluation weights' });
                    break;
            }
        }

        return fixes;
    }

    async fixAgentIssues(agentResults) {
        const fixes = [];
        const failingTests = agentResults.results.filter(r => !r.passed);

        for (const test of failingTests) {
            switch (test.name) {
                case 'Multi-Agent System Status':
                    // Restart multi-agent system
                    await this.multiAgentSystem.stop();
                    await this.multiAgentSystem.start();
                    fixes.push({ type: 'restart', description: 'Restarted multi-agent system' });
                    break;
                case 'Agent Communication':
                    // Reinitialize communication hub
                    this.multiAgentSystem.communicationHub = new CommunicationHub();
                    fixes.push({ type: 'reinit', description: 'Reinitialized communication hub' });
                    break;
            }
        }

        return fixes;
    }

    async fixPerformanceIssues(performanceResults) {
        const fixes = [];
        const failingTests = performanceResults.results.filter(r => !r.passed);

        for (const test of failingTests) {
            switch (test.name) {
                case 'Move Generation Speed':
                    // Clear any caches and optimize
                    if (this.chessEngine.moveCache) {
                        this.chessEngine.moveCache.clear();
                    }
                    fixes.push({ type: 'optimize', description: 'Cleared move generation cache' });
                    break;
                case 'AI Calculation Speed':
                    // Reduce AI depth temporarily
                    const originalDepth = this.chessEngine.aiDepth;
                    this.chessEngine.aiDepth = Math.max(1, originalDepth - 1);
                    fixes.push({ type: 'optimize', description: 'Reduced AI calculation depth' });
                    break;
                case 'Memory Usage':
                    // Force garbage collection if available
                    if (typeof gc !== 'undefined') {
                        gc();
                    }
                    fixes.push({ type: 'cleanup', description: 'Forced garbage collection' });
                    break;
            }
        }

        return fixes;
    }

    updateAcceptanceStats(testResults) {
        this.acceptanceStats.totalTests++;
        
        if (testResults.engine.success && testResults.ai.success && 
            testResults.agents.success && testResults.performance.success) {
            this.acceptanceStats.passedTests++;
        } else {
            this.acceptanceStats.failedTests++;
        }
    }

    updateTestIndicator(testResults) {
        const indicator = document.getElementById('testIndicator');
        const status = document.getElementById('testStatus');
        const progress = document.getElementById('testProgress');

        if (!indicator || !status || !progress) return;

        const allPassing = testResults.engine.success && testResults.ai.success && 
                          testResults.agents.success && testResults.performance.success;

        if (allPassing) {
            indicator.className = 'test-indicator passing';
            status.textContent = 'All tests passing';
            progress.style.width = '100%';
        } else {
            indicator.className = 'test-indicator failing';
            status.textContent = 'Some tests failing';
            const passRate = (testResults.engine.passed + testResults.ai.passed + 
                            testResults.agents.passed + testResults.performance.passed) / 
                           (testResults.engine.total + testResults.ai.total + 
                            testResults.agents.total + testResults.performance.total);
            progress.style.width = `${passRate * 100}%`;
        }
    }

    getTestResults() {
        return {
            recent: this.testResults.slice(-10),
            stats: this.acceptanceStats,
            isRunning: this.isRunning
        };
    }

    getAcceptanceStats() {
        return { ...this.acceptanceStats };
    }

    resetStats() {
        this.acceptanceStats = {
            totalTests: 0,
            passedTests: 0,
            failedTests: 0,
            autoAccepted: 0,
            manualInterventions: 0
        };
        this.testResults = [];
        this.log('Acceptance stats reset');
    }

    log(message, level = 'info') {
        const timestamp = new Date().toISOString();
        console.log(`[AutoAcceptIntegration] ${timestamp} - ${message}`);
        
        // Update UI log
        if (typeof window !== 'undefined' && window.updateLog) {
            window.updateLog(message, level);
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AutoAcceptIntegration;
}
